/**
 * SCEAU — le moteur d'un combat de sorciers (duel, boss, bac à sable).
 *
 * Les touches de chaque joueur, à chaque image : un nombre (regles.js, T).
 * Les déplacements sont relatifs à l'adversaire (on le vise toujours : h avance
 * vers lui, g et d tournent autour). Les sorts visent l'adversaire tout seuls.
 *
 *   Éclair (E) : instantané, peu de dégâts, casse un sort en préparation (boule de feu, signe).
 *   Boule de feu (F) : tenir pour charger, lâcher pour lancer.
 *   Bouclier (B) : tenir ; levé au dernier moment (PARADE), il renvoie le projectile.
 *   Mur (M), mine (N), givre (I) : un mur de pierre, une mine à ses pieds, un trait qui ralentit.
 *   Frappe (A) : trois coups ; relancée pile quand la précédente touche, c'est une FÊLURE.
 *   Territoire (U) : la jauge pleine, un signe des mains (que l'éclair peut briser), puis le dôme
 *   se referme sur l'arène et les règles changent (ses coups touchent forcément, et l'effet propre
 *   à chaque sorcier). Deux Territoires en même temps : le Choc (celui qui tape le plus vite gagne).
 *
 * Modes : 'duel' (au meilleur des 3 manches), 'boss' (un géant à phases, chronométré),
 * 'bac' (bac à sable : un mannequin, des décors à casser, des sorts qui se rechargent vite).
 *
 * Déterministe : même graine, mêmes touches → même combat, image par image
 * (c'est ce qui permet le jeu en ligne par rollback). Aucune fonction
 * trigonométrique ici : seulement + − × ÷ et des racines carrées.
 */

import { ARENES, areneValide } from './arenes.js';
import { FPS, T, MASQUE, ARENE, CORPS, MOUV, DASH, FRAPPE, FELURE, SORTS, TERRITOIRE, BATAILLE, MANCHE, CHUTE, ULTI, PASSIFS, REGLES_T, COMBO, dureeIntro, hasard, clamp, dist2 } from './regles.js';
import { SORCIER, BOSS, DIFFICULTES } from './sorciers.js';
import { sortsDe, eveiller, SECRETS, ROCHER_BOSS, PERLE_BOSS } from './sorts.js';
import { decider, deciderBoss } from './ia.js';

export { FPS, T, SORTS, TERRITOIRE, BATAILLE, MANCHE, ULTI };

/** Les touches des quatre sorts propres à chaque sorcier (Sort 1 à Sort 4). */
export const SLOTS = [T.E, T.F, T.I, T.M];
const nouvelId = (m) => ++m.id;
const rec0 = () => ({ bouclier: 0, s0: 0, s1: 0, s2: 0, s3: 0 });
// Les sorts de chacun, gardés par fiche de sorcier (le héros du Voyage change de fiche quand il s'équipe).
const KITS = new WeakMap(), KITS_EV = new WeakMap();
const kitDe = (s) => { let k = KITS.get(s); if (!k) KITS.set(s, (k = sortsDe(s))); return k; };
/** Le sort n° i (0 à 3) du sorcier c. */
export const sortDe = (c, i) => kitDe(SORCIER[c.id])[i];
/** Le sort éveillé (dans son propre Territoire). */
export const sortEveille = (c, i) => { const s = SORCIER[c.id]; let k = KITS_EV.get(s); if (!k) KITS_EV.set(s, (k = kitDe(s).map((sp) => (sp.vide ? sp : eveiller(sp))))); return k[i]; };
const multSort = (c) => (c.kind === 'sorcier' ? SORCIER[c.id].mult.sorts ?? 1 : 1);

function creerSorcier(id, e, ctrl, niveau) {
  const s = SORCIER[id];
  const pv = Math.round(100 * s.mult.pv);
  return {
    kind: 'sorcier', id, e, ctrl, niveau, r: CORPS.r, h: CORPS.h,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: 1, sol: true, sauts: 0,
    pv, pvMax: pv, dash: DASH.charges + s.mult.dash, dashMax: DASH.charges + s.mult.dash, dashT: 0, iframe: 0,
    action: null, rec: rec0(), lent: 0, lentK: 0, etourdi: 0, jauge: 0, ulti: 0, eveil: 0, bataT: 0,
    derImpact: -99, preFelure: -99, suite: 0, suiteFelure: false, chaine: 0, combo: 0, comboT: -999, comboK: '', reso: 0, resoT: 0, orbite: null, capture: 0,
    prec: 0, ia: { t: 0, vu: 0, plan: null, strafe: 1, feuT: 0, boucT: 0, saut: 0, vuAction: 0 },
    stats: { degats: 0, felures: 0, territoires: 0, parades: 0, sorts: 0 },
  };
}

function creerBoss(id, diff) {
  const b = BOSS[id];
  return {
    kind: 'boss', id, e: 1, ctrl: 'boss', r: b.r, h: b.h,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: -1, sol: true,
    pv: b.pv[diff], pvMax: b.pv[diff], action: null, attente: 90, phaseB: 1, diff,
    lent: 0, lentK: 0, etourdi: 0, iframe: 0, jauge: 0, eveil: 0, rec: rec0(), dashT: 0, compte: 0,
    stats: { degats: 0, felures: 0, territoires: 0, parades: 0, sorts: 0 },
  };
}

function creerMannequin() {
  return {
    kind: 'mannequin', id: 'mannequin', e: 1, ctrl: 'aucun', r: CORPS.r, h: CORPS.h,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: -1, sol: true,
    pv: 300, pvMax: 300, action: null, lent: 0, lentK: 0, etourdi: 0, iframe: 0, jauge: 0, eveil: 0, rec: rec0(), dashT: 0, releve: 0,
    stats: { degats: 0, felures: 0, territoires: 0, parades: 0, sorts: 0 },
  };
}

/** Les décors : des piliers autour de l'arène ; au bac à sable, une forêt de choses à casser. */
function decorDe(m) {
  const d = [];
  const ajouter = (k, x, y) => {
    const g = { pilier: [0.8, 5, 70], caisse: [0.6, 1.2, 25], stele: [0.7, 2.6, 45] }[k];
    d.push({ id: nouvelId(m), k, x, y, r: g[0], h: g[1], pv: g[2], pvMax: g[2], casse: 0 });
  };
  // Six piliers à 9 m (des coordonnées fixes : pas de trigonométrie dans le moteur).
  const hex = [[0, 1], [0.866, 0.5], [0.866, -0.5], [0, -1], [-0.866, -0.5], [-0.866, 0.5]];
  if (m.mode === 'duel') for (const [k, x, y] of ARENES[m.arene].decor) ajouter(k, x, y);
  else if (m.mode === 'boss') for (const [a, b] of hex) ajouter('pilier', b * 12, a * 12);
  else {
    for (const [a, b] of hex) { ajouter('pilier', a * 8, b * 8); ajouter('pilier', b * 15, a * 15); }
    for (const [a, b] of hex) { ajouter('stele', a * 12, b * 12); ajouter('caisse', b * 5, a * 5 + 2); ajouter('caisse', b * 5 + 0.9, a * 5 + 2.4); }
  }
  return d;
}

/**
 * Un combat.
 * @param {object} o
 * @param {'duel'|'boss'|'bac'} [o.mode]
 * @param {[string, string]} [o.sorciers]   les deux sorciers (le second ignoré contre un boss ou le mannequin)
 * @param {[string, string]} [o.controles]  'humain' ou 'ia'
 * @param {[number, number]} [o.niveaux]    0 facile, 1 normal, 2 difficile (l'ordinateur)
 * @param {string} [o.boss]                 l'identifiant du boss (sorciers.js, BOSS)
 * @param {number} [o.difficulte]           0, 1 ou 2 (le boss)
 * @param {'mannequin'|'sorcier'} [o.adversaire]  au bac à sable
 * @param {string} [o.arene]               l'arène (arenes.js) ; ses obstacles en duel, son décor partout
 */
export function creerCombat({ mode = 'duel', sorciers = ['ysolde', 'corentin'], graine = 1, controles = ['humain', 'ia'], niveaux = [1, 1], boss = 'megalithe', difficulte = 1, adversaire = 'mannequin', arene = 'cirque', regles = null } = {}) {
  const m = {
    f: 0, tj: 0, alea: (graine >>> 0) || 1, id: 0, mode, arene: areneValide(arene), phase: 'intro', t: 0,
    manche: 1, victoires: [0, 0], chrono: 0, duree: MANCHE.duree, gel: 0, R: ARENE[mode] || 15,
    c: [], proj: [], murs: [], mines: [], runes: [], ondes: [], echos: [], zones: [], decor: [], territoire: null,
    gagnant: -1, resultat: null, reparer: 0, evs: [],
    // Les règles d'un chapitre de l'histoire : victoires (manches à gagner), choc (images de combat avant le Choc des Territoires forcé), jauges [j0, j1] au début de chaque manche, pv [×j0, ×j1].
    regles: regles || {},
  };
  m.c[0] = creerSorcier(sorciers[0], 0, controles[0], niveaux[0]);
  if (mode === 'boss') m.c[1] = creerBoss(boss, clamp(difficulte | 0, 0, 2));
  else if (mode === 'bac' && adversaire !== 'sorcier') m.c[1] = creerMannequin();
  else m.c[1] = creerSorcier(sorciers[1], 1, controles[1], niveaux[1]);
  m.decor = decorDe(m);
  if (m.regles.pv) m.c.forEach((c, e) => { c.pvMax = Math.round(c.pvMax * (m.regles.pv[e] ?? 1)); });
  placer(m);
  return m;
}

/** Les deux combattants à leur place, la manche (re)commence. */
function placer(m) {
  const d = m.mode === 'boss' ? 9 : 7;
  m.c.forEach((c, e) => {
    Object.assign(c, { x: 0, y: e === 0 ? -d : d, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: e === 0 ? 1 : -1, sol: true, action: null, etourdi: 0, lent: 0, iframe: 0, dashT: 0, saigne: null });
    c.pv = c.pvMax;
    if (c.kind === 'sorcier') { c.rec = rec0(); c.dash = c.dashMax; c.eveil = 0; c.suite = 0; c.suiteFelure = false; c.derImpact = -99; c.combo = 0; c.comboT = -999; c.comboK = ''; c.salve = null; c.sauts = 0; c.reso = 0; c.resoT = 0; c.orbite = null; c.capture = 0; c.bataT = 0; }
  });
  m.proj = []; m.murs = []; m.mines = []; m.runes = []; m.ondes = []; m.echos = []; m.zones = [];
  m.territoire = null;
  m.chrono = 0; m.chocFait = false;
  if (m.regles?.jauges) m.c.forEach((c, e) => { if (c.kind === 'sorcier') c.jauge = m.regles.jauges[e] ?? 0; });
  if (m.regles?.ultis) m.c.forEach((c, e) => { if (c.kind === 'sorcier') c.ulti = m.regles.ultis[e] ?? 0; });
  for (const o of m.decor) { o.pv = o.pvMax; o.casse = 0; }
}

/** Au bac à sable : le décor revient, le mannequin aussi (le menu pause). */
export function reparerDecor(m) {
  for (const o of m.decor) { o.pv = o.pvMax; o.casse = 0; }
  m.murs = [];
  m.mines = [];
}

const ev = (m, type, o = {}) => { m.evs.push({ type, ...o }); };
const vivant = (c) => c && c.pv > 0 && !(c.renfort > 0);
/** Le camp d'un combattant. En duel, camp = e ; au Cinéma, des alliés et des sbires s'ajoutent (ajouter). */
export const camp = (c) => c.camp ?? c.e;
const allie = (m, c, e) => camp(c) === camp(m.c[e]);
/** L'adversaire de c : en duel, l'autre ; à plusieurs, l'ennemi debout le plus proche. */
function adv(m, c) {
  if (m.c.length === 2) return m.c[1 - c.e];
  let best = null, bd = Infinity;
  for (const o of m.c) {
    if (camp(o) === camp(c) || o.hors || o.renfort > 0) continue;
    const d = (o.x - c.x) ** 2 + (o.y - c.y) ** 2 + (o.pv > 0 ? 0 : 1e6);
    if (d < bd) { bd = d; best = o; }
  }
  return best || m.c[1 - camp(c)];
}
/** Au Cinéma : un combattant de plus (allié ou sbire). sbire : il reste à terre une fois K.O. (tant qu'un des siens tient debout).
 *  attente : il arrive en renfort après ce nombre d'images, depuis le bord. */
export function ajouter(m, id, { camp: cp = 1, niveau = 0, pv = 1, sbire = true, attente = 0, angle = null } = {}) {
  const e = m.c.length, c = creerSorcier(id, e, 'ia', niveau);
  c.camp = cp; c.sbire = sbire;
  c.pvMax = Math.round(c.pvMax * pv); c.pv = c.pvMax;
  const a = angle ?? (cp === 0 ? -1.2 : 1.2) + (e % 3 - 1) * 0.55, d = attente > 0 ? m.R - 0.8 : 6.5;
  Object.assign(c, { x: Math.sin(a) * d, y: Math.cos(a) * d * (cp === 0 ? -1 : 1), z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: cp === 0 ? 1 : -1, sol: true, renfort: attente, cache: attente > 0 });
  m.c.push(c);
  return c;
}
const sorcierDe = (c) => (c.kind === 'sorcier' ? SORCIER[c.id] : null);
/** La clé du Territoire de c : celle de sa fiche, ou sa forme éveillée (c.terrK, Cinéma). */
export const cleTerritoire = (c) => c?.terrK || SORCIER[c?.id]?.territoire.k;
const multDe = (c, k, defaut = 1) => (c.kind === 'sorcier' ? SORCIER[c.id].mult[k] ?? defaut : defaut);
const terrActif = (m) => (m.territoire && m.territoire.phase === 'actif' ? m.territoire : null);
/** Le Territoire de l'autre (on en est la victime) : sa clé, sinon null. */
const subit = (m, c) => { const t = terrActif(m); return t && t.e !== c.e ? t.k : null; };
const enBataille = (m) => !!(m.territoire && m.territoire.phase === 'bataille');
/** En bataille, celui qui est en retard pousse plus fort (jusqu'à ×BATAILLE.retour) : rien n'est joué d'avance. */
const retard = (tr, e) => { const part = e === 0 ? tr.em : 1 - tr.em; return part < 0.5 ? 1 + (0.5 - part) * 2 * (BATAILLE.retour - 1) : 1; };
const possede = (m, c) => { const t = terrActif(m); return t && t.e === c.e ? t.k : null; };
/** La règle commune du Territoire que ce sorcier a ouvert (sorciers 15 à 30), sinon un objet vide. */
const regleDe = (m, c) => REGLES_T[possede(m, c)] || VIDE;
const VIDE = {};

/* ------------------------------------------------------------------ */
/* Une image                                                            */
/* ------------------------------------------------------------------ */

/** Joue une image. entrees : les touches des deux joueurs. Rend les événements de l'image. */
export function pas(m, entrees = [0, 0]) {
  m.evs = [];
  m.f += 1;
  const k = m.c.map((_, e) => e < 2 ? (entrees[e] | 0) & MASQUE : 0);
  for (let e = 0; e < m.c.length; e++) {
    const c = m.c[e];
    if (c.kind !== 'sorcier') k[e] = 0;
    else if (c.ctrl === 'ia') k[e] = decider(m, c);
  }

  if (m.phase === 'fin') return m.evs;
  if (m.gel > 0) { m.gel -= 1; return m.evs; }

  // Le Territoire en cinématique (le dôme se referme) ou le Choc : le monde attend.
  const tr = m.territoire;
  if (tr && tr.phase === 'dome') {
    tr.t += 1;
    if (tr.t >= TERRITOIRE.dome) { tr.phase = 'actif'; tr.t = 0; ev(m, 'territoire-actif', { joueur: tr.e, nom: tr.k }); }
    finImage(m, k);
    return m.evs;
  }
  if (tr && tr.phase === 'choc') { choc(m, k); finImage(m, k); return m.evs; }

  if (m.phase === 'intro') {
    m.t += 1;
    if (m.t === 1) ev(m, 'manche', { n: m.manche });
    // L'entrée en scène : chacun son tour, en première manche d'un duel.
    if (dureeIntro(m) > MANCHE.intro && (m.t === 2 || m.t === Math.round(dureeIntro(m) * 0.48))) ev(m, 'entree', { joueur: m.t === 2 ? 0 : 1 });
    if (m.t >= dureeIntro(m)) { m.phase = 'combat'; m.t = 0; ev(m, 'combat', { n: m.manche }); }
    for (const c of m.c) { viser(m, c); physique(m, c, 0); }
    finImage(m, k);
    return m.evs;
  }

  if (m.phase === 'fin-manche') {
    m.t += 1;
    for (const c of m.c) physique(m, c, 0);
    majProjectiles(m);
    if (m.t >= MANCHE.fin) {
      const V = m.regles.victoires ?? MANCHE.victoires;
      if (m.victoires[0] >= V || m.victoires[1] >= V) finir(m, m.victoires[0] > m.victoires[1] ? 0 : 1);
      else { m.manche += 1; placer(m); m.phase = 'intro'; m.t = 0; }
    }
    finImage(m, k);
    return m.evs;
  }

  // Le combat.
  m.tj += 1;
  m.chrono += 1;
  if (m.regles.choc && !m.chocFait && m.chrono >= m.regles.choc && !m.territoire) forcerChoc(m);
  if (m.mode === 'duel' && m.chrono >= m.duree) { finTemps(m); finImage(m, k); return m.evs; }

  for (const c of m.c) viser(m, c);
  for (let e = 0; e < m.c.length; e++) {
    const c = m.c[e];
    if (c.renfort > 0 || c.hors) continue;
    if (m.mode === 'bac' || c.releve > 0) relever(m, c);
    if (c.kind === 'sorcier') controler(m, c, k[e]);
    else if (c.kind === 'boss') boss(m, c);
    else mannequin(m, c);
  }
  for (const c of m.c) physique(m, c, 1);
  separer(m);
  for (const c of m.c) if (c.kind === 'sorcier' && !(c.renfort > 0) && !c.hors) { actions(m, c, k[c.e]); majRuee(m, c); }
  majProjectiles(m);
  majMines(m);
  majOndes(m);
  majZones(m);
  majBossObjets(m);
  majMurs(m);
  majEchos(m);
  majTerritoire(m);
  for (const c of m.c) chronos(m, c);
  if (m.mode === 'bac') {
    if (m.decor.some((o) => o.pv <= 0) && ++m.reparer >= 900) { reparerDecor(m); m.reparer = 0; ev(m, 'repare'); }
  }
  finImage(m, k);
  return m.evs;
}

function finImage(m, k) {
  for (let e = 0; e < m.c.length; e++) if (m.c[e].kind === 'sorcier') m.c[e].prec = k[e];
}

/** Chacun regarde l'autre. */
function viser(m, c) {
  const o = adv(m, c);
  if (c.kind === 'mannequin') return;
  if (c.kind === 'boss' && c.action && c.action.k === 'charge' && c.action.t > c.action.armer) return;
  const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d > 0.01) { c.fx = dx / d; c.fy = dy / d; }
}

/* ------------------------------------------------------------------ */
/* Les commandes d'un sorcier                                           */
/* ------------------------------------------------------------------ */

function controler(m, c, k) {
  const appui = (b) => (k & b) && !(c.prec & b);
  if (!vivant(c)) return;
  if (m.rafale && (c.e === m.rafale.a || c.e === m.rafale.b)) return;   // (au Cinéma, l'échange de coups mène la danse)
  const s = SORCIER[c.id];
  const victime = subit(m, c);

  // Les salves d'une technique secrète.
  if (c.salve && --c.salve.t <= 0) {
    executer(m, c, c.salve.sp, 1, -1);
    c.salve = --c.salve.reste > 0 ? { ...c.salve, t: c.salve.pas } : null;
  }
  // L'ulti : sa jauge pleine, sa touche.
  if (appui(T.R) && c.ulti >= 100 && c.etourdi <= 0 && SECRETS[c.id] && !(c.action && c.action.k === 'signe')) { lancerUlti(m, c); return; }

  // La bataille de Territoires : la touche Territoire pousse le sien.
  { const tr = m.territoire;
    if (tr && tr.phase === 'bataille' && appui(T.U) && c.bataT <= 0 && c.etourdi <= 0) {
      c.bataT = BATAILLE.recharge;
      if (!tr.fige) tr.em = clamp(tr.em + (c.e === 0 ? 1 : -1) * BATAILLE.appui * retard(tr, c.e), 0, 1);   // (fige : le Cinéma mène le front)
      ev(m, 'pousse', { joueur: c.e, x: c.x, y: c.y });
    } }
  // Le Territoire : lancer le sien, ou répondre à celui de l'autre (le Choc).
  if (appui(T.U) && c.jauge >= 100 && c.etourdi <= 0) {
    const tr = m.territoire;
    if (!tr) { signe(m, c); return; }
    if (tr.e !== c.e && (tr.phase === 'signe' || tr.phase === 'actif')) { lancerChoc(m, tr.e, c.e); return; }
  }
  if (c.etourdi > 0 || (c.action && c.action.k === 'signe')) return;

  // Se déplacer, relativement à l'adversaire.
  const av = ((k & T.h) ? 1 : 0) - ((k & T.b) ? 1 : 0);
  const dr = ((k & T.d) ? 1 : 0) - ((k & T.g) ? 1 : 0);
  let dx = av * c.fx + dr * -c.fy, dy = av * c.fy + dr * c.fx;
  const n = Math.sqrt(dx * dx + dy * dy);
  if (n > 0) { dx /= n; dy /= n; }

  // L'esquive.
  // Le Puits des Étoiles : l'esquive d'Isaure devient un saut d'étoile (vers sa plus vieille mine, sinon dans le dos de l'autre).
  if (appui(T.D) && c.dash >= 1 && possede(m, c) === 'puits') {
    const o = adv(m, c);
    const mi = m.mines.find((x) => x.e === c.e);
    let x, y;
    if (mi) { x = mi.x; y = mi.y; } else {
      const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      x = o.x + (dx / d) * 2; y = o.y + (dy / d) * 2;
    }
    const d = Math.sqrt(x * x + y * y), lim = m.R - c.r - 0.2;
    if (d > lim) { x *= lim / d; y *= lim / d; }
    ev(m, 'teleport', { joueur: c.e, x: c.x, y: c.y, x2: x, y2: y });
    c.dash -= 1;
    c.x = x; c.y = y; c.vx = 0; c.vy = 0;
    c.iframe = DASH.iframe;
    if (c.action && c.action.k !== 'bouclier') c.action = null;
    return;
  }
  if (appui(T.D) && c.dash >= 1 && c.dashT <= 0 && victime !== 'lac') {
    c.dash -= 1;
    c.dashT = DASH.duree;
    c.iframe = DASH.iframe;
    if (!n) { dx = -c.fx; dy = -c.fy; }
    c.vx = dx * DASH.vitesse; c.vy = dy * DASH.vitesse; c.vz = 0;
    if (c.action && c.action.k !== 'bouclier') { if (c.action.k === 'charge') c.rec['s' + c.action.slot] = 30; c.action = null; }
    ev(m, 'dash', { joueur: c.e, x: c.x, y: c.y });
    return;
  }
  if (c.dashT > 0) return;

  let v = MOUV.vitesse * s.mult.vitesse;
  if (c.lent > 0) v *= 1 - c.lentK;
  if (victime === 'lac') v *= 0.45;
  if (possede(m, c) === 'meute') v *= PASSIFS.meute.vitesse;
  v *= regleDe(m, c).vitesse || 1;
  const a = c.action;
  if (a) v *= a.k === 'charge' ? 0.5 : a.k === 'bouclier' ? 0.4 : a.k === 'garde' ? 0.3 : a.k === 'frappe' ? 0.25 : a.k === 'lance' ? 0.5 : 1;
  c.dirx = dx; c.diry = dy;
  const lisse = c.sol ? MOUV.sol : MOUV.air;
  c.vx += (dx * v - c.vx) * lisse;
  c.vy += (dy * v - c.vy) * lisse;

  // Sauter, et sauter encore en l'air.
  if (appui(T.J) && victime !== 'menhirs') {
    if (c.sol) { c.vz = MOUV.saut; c.sol = false; c.sauts = 1; ev(m, 'saut', { joueur: c.e }); }
    else if (c.sauts < 2) { c.vz = MOUV.saut2; c.sauts = 2; ev(m, 'saut2', { joueur: c.e, x: c.x, y: c.y }); }
  }

  const libre = !a || (a.k === 'frappe' && a.t > a.impact);
  const rapide = m.mode === 'bac' ? 0.3 : 1;

  // La frappe (et la Fêlure).
  if (appui(T.A)) {
    // Un seul appui compte par coup : pile au moment où il touche, le suivant est une Fêlure.
    const fen = FELURE.fenetre + (c.eveil > 0 ? 1 : 0);
    if (!a) debuterFrappe(m, c, 1, false);
    else if (a.k === 'frappe' && !c.suite) {
      c.suite = a.n >= 3 ? 1 : a.n + 1;
      if (a.t < a.impact) c.suiteFelure = a.impact - a.t <= fen ? 'si' : false;
      else c.suiteFelure = a.touche && m.tj - c.derImpact <= fen;
    }
  }
  // Les quatre sorts propres au sorcier.
  for (let i = 0; i < 4; i++) {
    if (!appui(SLOTS[i])) continue;
    // Isaure : Sort 1 relance d'abord ce qui tourne autour d'elle.
    if (i === 0 && c.orbite && libre) { relancer(m, c); continue; }
    const sp = sortDe(c, i);
    if (sp.vide) continue;
    if (c.rec['s' + i] > 0 || !(libre || sp.genre === 'mine') || (c.action && c.action.k !== 'frappe')) continue;
    if (sp.charge) { c.action = { k: 'charge', t: 0, slot: i }; ev(m, 'charge', { joueur: c.e, nom: sp.look, n: i }); continue; }
    c.action = null;
    lancerSort(m, c, i, 0);
  }
  if (appui(T.B) && c.rec.bouclier <= 0 && (libre || (c.action && c.action.k === 'charge'))) { c.action = { k: 'bouclier', t: 0 }; ev(m, 'bouclier', { joueur: c.e }); }
}

/** Le sort n° i part (charge : de 0 à 1, pour ceux qui se chargent). */
function lancerSort(m, c, i, charge) {
  const sp = possede(m, c) || enBataille(m) ? sortEveille(c, i) : sortDe(c, i);
  c.stats.sorts += 1;
  executer(m, c, sp, charge, i);
  const rapide = m.mode === 'bac' ? 0.3 : 1;
  c.rec['s' + i] = possede(m, c) === 'ciel' && sp.genre === 'rayon' ? 20 : Math.round(sp.rec * rapide * (possede(m, c) === 'clepsydre' ? PASSIFS.clepsydre.rec : 1) * (regleDe(m, c).rec || 1) * (SORCIER[c.id].mult.rec ?? 1));
}

/** Ce que fait un sort, selon son genre (les sorts des touches et les techniques secrètes). */
function executer(m, c, sp, charge, i) {
  switch (sp.genre) {
    case 'rayon': rayon(m, c, sp); break;
    case 'projectile': projectile(m, c, sp, charge); c.action = { k: 'lance', t: 0, fin: 10 }; break;
    case 'mur': poserMur(m, c, sp); break;
    case 'mine': poserMine(m, c, sp); break;
    case 'onde': onde(m, c, sp); c.action = { k: 'lance', t: 0, fin: 14 }; break;
    case 'souffle': souffle(m, c, sp, charge); c.action = { k: 'lance', t: 0, fin: 12 }; break;
    case 'bond': bond(m, c, sp); break;
    case 'attire': attire(m, c, sp); c.action = { k: 'lance', t: 0, fin: 12 }; break;
    case 'zone': poserZone(m, c, sp); c.action = { k: 'lance', t: 0, fin: 10 }; break;
    case 'garde': c.action = { k: 'garde', t: 0, fin: sp.duree, slot: i }; ev(m, 'garde', { joueur: c.e, x: c.x, y: c.y }); break;
    default:
  }
}

const OFFENSIFS = ['projectile', 'rayon', 'onde', 'souffle', 'attire', 'zone'];
const sans = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Le Cinéma : ce que dit le narrateur se passe. e lance le sort dont le texte parle (son nom, sinon son premier sort d'attaque).
 *  touche : l'adversaire ne l'évite pas. Rend les événements, ou null si e n'est pas en état (à terre, sonné) : on réessaiera. */
export function forcerSort(m, e, texte = '', touche = false) {
  const c = m.c[e];
  if (!c || c.kind !== 'sorcier' || c.hors || c.renfort > 0) return [];
  if (!vivant(c) || m.phase !== 'combat' || c.etourdi > 0 || c.releve > 0 || (c.action && c.action.k === 'signe')) return null;
  const t = sans(texte);
  let best = -1, note = -1;
  for (let i = 0; i < 4; i++) {
    const sp = sortDe(c, i);
    if (!sp || sp.vide) continue;
    const nomme = sans(sp.nom).split(/[^a-z]+/).some((w) => w.length >= 4 && t.includes(w.slice(0, 5)));
    const n = (nomme ? 2 : 0) + (OFFENSIFS.includes(sp.genre) ? 1 : 0);
    if (n > note) { note = n; best = i; }
  }
  if (best < 0 || note < 1) return [];
  const o = adv(m, c);
  if (touche && vivant(o) && !o.intouchable) o.etourdi = Math.max(o.etourdi, 12);
  const n = m.evs.length;
  c.action = null; c.rec['s' + best] = 0;
  lancerSort(m, c, best, sortDe(c, best).charge ? 1 : 0);
  return m.evs.splice(n);
}

/** Le Cinéma : un échange de coups façon combat d'anime. a et b se ruent l'un sur l'autre, enchaînent les coups de poing
 *  (certains esquivés au dernier moment), puis g place un gros coup qui les sépare. Une image ; false quand c'est fini. */
export function echanger(m, r) {
  const A = m.c[r.a], B = m.c[r.b];
  if (!vivant(A) || !vivant(B) || m.phase !== 'combat' || r.t >= r.fin) return false;
  r.t += 1;
  if (r.t === 1) ev(m, 'rafale', { joueur: r.a, cible: r.b, x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 });
  if (!r.final) {
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    let dx = B.x - A.x, dy = B.y - A.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const ecart = Math.max(0.8, d / 2 - 0.5);
    for (const [c, s] of [[A, -1], [B, 1]]) {
      c.x += (mx + dx * s * ecart - c.x) * 0.3; c.y += (my + dy * s * ecart - c.y) * 0.3;
      c.vx = 0; c.vy = 0; c.fx = -s * dx; c.fy = -s * dy; c.etourdi = 0;
      if (c.action && c.action.k !== 'frappe') c.action = null;
    }
  }
  if (r.pend && r.t === r.pend.f && r.pend.esq) r.pend.def.iframe = Math.max(r.pend.def.iframe, 3);
  if (r.t === r.fin - 16) {   // le gros coup qui les sépare
    const W = m.c[r.g] || A, L = W === A ? B : A;
    r.final = true; r.pend = null;
    L.iframe = 0; W.action = null; debuterFrappe(m, W, 3, true);
  } else if (!r.final && r.t >= 16 && (r.t - 16) % 9 === 0) {
    const att = hasard(m) < 0.5 ? A : B, def = att === A ? B : A;
    att.action = null; debuterFrappe(m, att, 1 + (r.n++ % 2), false);
    r.pend = { def, f: r.t + FRAPPE.impact[0] - 2, esq: hasard(m) < 0.35 };
  }
  return r.t < r.fin;
}

/** Le Cinéma : « ils tombent » : n sbires du camp adverse de e tombent sous ses coups. */
export function abattreSbires(m, e, n = 2) {
  const c = m.c[e], evs0 = m.evs.length;
  if (!c || m.phase !== 'combat') return [];
  const cibles = m.c.filter((o) => o.sbire && camp(o) !== camp(c) && vivant(o)).sort((p, q) => ((p.x - c.x) ** 2 + (p.y - c.y) ** 2) - ((q.x - c.x) ** 2 + (q.y - c.y) ** 2));
  for (const o of cibles.slice(0, n)) toucher(m, c, o, o.pv + 1, { imparable: true });
  return m.evs.splice(evs0);
}

/** Le Cinéma : le scénario fait lancer son ulti à e (sans jauge). Rend les événements. */
export function forcerUlti(m, e) {
  const c = m.c[e];
  if (!vivant(c) || c.kind !== 'sorcier' || !SECRETS[c.id] || m.phase !== 'combat') return [];
  const n = m.evs.length;
  c.etourdi = 0; c.action = null;
  lancerUlti(m, c);
  return m.evs.splice(n);
}

/** L'ulti (la technique secrète) : jauge pleine, quand on veut. Mêmes dégâts pour tous. */
function lancerUlti(m, c) {
  const base = SECRETS[c.id];
  if (!base) return;
  c.ulti = 0;
  m.gel = Math.max(m.gel, ULTI.gel);
  const k = 1 / multSort(c);
  const sp = { ...base, dg: base.dg != null ? base.dg * k : base.dg, ...(base.etourdi ? { etourdi: Math.round(base.etourdi * ULTI.etourdi) } : {}), ...(base.explose ? { explose: { ...base.explose, dg: base.explose.dg * k } } : {}) };
  c.stats.sorts += 1;
  c.iframe = Math.max(c.iframe, 12);
  ev(m, 'secret', { joueur: c.e, nom: c.id, texte: sp.nom, x: c.x, y: c.y });
  executer(m, c, sp, 1, -1);
  c.salve = sp.salves && sp.salves[0] > 1 ? { sp, reste: sp.salves[0] - 1, t: sp.salves[1], pas: sp.salves[1] } : null;
}

function debuterFrappe(m, c, n, felure) {
  c.action = { k: 'frappe', t: 0, n, impact: FRAPPE.impact[n - 1], fin: FRAPPE.fin[n - 1], felure: !!felure, touche: false };
  c.suite = 0;
  c.suiteFelure = false;
  ev(m, 'frappe', { joueur: c.e, n, visuel: felure ? 'felure' : '' });
}

/** Ce qui avance d'une image : la frappe, la charge du feu, le bouclier, le signe. */
function actions(m, c, k) {
  const a = c.action;
  if (!a || !vivant(c)) return;
  a.t += 1;
  if (c.etourdi > 0 && a.k !== 'signe') { c.action = null; return; }
  switch (a.k) {
    case 'frappe': {
      const o = adv(m, c);
      const d = dist2(c.x, c.y, o.x, o.y);
      if (a.t < a.impact && d > 1.6 + o.r && d < FRAPPE.elan + o.r && c.dashT <= 0) {
        c.vx = c.fx * FRAPPE.vElan; c.vy = c.fy * FRAPPE.vElan;
      }
      if (a.t === a.impact) impactFrappe(m, c, a);
      if (a.t >= a.fin) {
        c.action = null;
        if (c.suite) debuterFrappe(m, c, c.suite, c.suiteFelure === true);
      }
      break;
    }
    case 'charge': {
      // On tient la touche pour charger ; on la lâche (ou c'est plein) : ça part.
      const sp = sortDe(c, a.slot);
      const forge = possede(m, c) === 'forge';
      if (!(k & SLOTS[a.slot]) || a.t >= (forge ? 0 : sp.charge.max)) {
        c.action = null;
        lancerSort(m, c, a.slot, forge ? 1 : clamp(a.t / sp.charge.duree, 0, 1));
      }
      break;
    }
    case 'garde':
      if (a.t >= a.fin) c.action = null;
      break;
    case 'bouclier':
      if (!(k & T.B) || a.t >= SORTS.bouclier.max) { c.action = null; c.rec.bouclier = SORTS.bouclier.rec; }
      break;
    case 'lance':
      if (a.t >= a.fin) c.action = null;
      break;
    default:
  }
}

function impactFrappe(m, c, a) {
  const o = adv(m, c);
  const i = a.n - 1;
  // Le coup au décor, s'il n'y a personne.
  const px = c.x + c.fx * 1.2, py = c.y + c.fy * 1.2;
  const d = dist2(c.x, c.y, o.x, o.y);
  const zOk = c.z < o.z + o.h && o.z < c.z + c.h;
  if (!vivant(o) || d > FRAPPE.portee + o.r + (possede(m, c) === 'atelier' ? PASSIFS.atelier.portee : 0) || !zOk) {
    for (const ob of m.decor) if (ob.pv > 0 && dist2(px, py, ob.x, ob.y) < ob.r + 0.9) abimerDecor(m, ob, FRAPPE.dg[i] * 1.5, c.e);
    if (c.suiteFelure === 'si') c.suiteFelure = false;
    return;
  }
  const s = SORCIER[c.id];
  const felure = a.felure;
  let dg = FRAPPE.dg[i] * s.mult.frappe;
  let recul = FRAPPE.recul[i] * (possede(m, c) === 'menhirs' ? 2 : 1);
  if (felure) { dg *= FELURE.mult; recul = FELURE.recul; }
  if (m.rafale && !m.rafale.final) { dg *= 0.3; recul *= 0.1; }   // l'échange de coups : des coups légers, on reste au contact
  // Bastien : chaque coup qui touche fait vibrer le suivant.
  const resonance = s.passif === 'resonance';
  if (resonance) dg *= 1 + PASSIFS.resonance.pas * c.reso;
  const r = toucher(m, c, o, dg, {
    type: 'frappe', kbx: c.fx * recul, kby: c.fy * recul, kbz: felure || i === 2 ? 4 : 0,
    etourdi: felure ? 34 : FRAPPE.etourdi[i], parable: true, interrompt: true, felure,
  });
  if (c.suiteFelure === 'si') c.suiteFelure = r === 'touche';
  if (r === 'touche') {
    a.touche = true;
    c.derImpact = m.tj;
    if (resonance) {
      c.reso = Math.min(PASSIFS.resonance.max, c.reso + 1);
      c.resoT = PASSIFS.resonance.tient;
      ev(m, 'resonance', { joueur: c.e, n: c.reso, x: o.x, y: o.y, z: o.z + 1.1 });
      // Sa Fêlure fait sonner le gong : l'onde repousse et sonne autour de lui.
      if (felure) ev(m, 'gong', { joueur: c.e, x: c.x, y: c.y });
    }
    if (felure) {
      c.stats.felures += 1;
      c.chaine += 1;
      c.eveil = Math.max(c.eveil, FELURE.eveil);   // une colère du Cinéma (bien plus longue) ne raccourcit pas
      gagnerJauge(m, c, FELURE.jauge);
      m.gel = FELURE.gel;
      ev(m, 'felure', { joueur: c.e, n: c.chaine, x: o.x, y: o.y, z: o.z + o.h * 0.6, dg: Math.round(dg) });
    } else c.chaine = 0;
  } else if (r === 'parade') {
    c.etourdi = 40;
    c.action = null;
    c.chaine = 0;
    c.reso = 0;
  }
}

/* ------------------------------------------------------------------ */
/* Toucher                                                              */
/* ------------------------------------------------------------------ */

/** Ce que donnent les coups à la jauge de l'ulti (plus vite pour ceux qui n'ont pas de Territoire). */
function gagnerUlti(m, c, n) {
  if (c.kind !== 'sorcier' || c.e >= 2 || !SECRETS[c.id] || m.sansUlti) return;
  c.ulti = Math.min(100, c.ulti + n * (SORCIER[c.id].territoire.ferme ? ULTI.sansTerr : 1) * (m.mode === 'bac' ? 4 : 1));
}

function gagnerJauge(m, c, n) {
  if (c.kind !== 'sorcier' || c.e >= 2 || SORCIER[c.id].territoire.ferme) return;   // (au Cinéma, alliés et sbires n'ont pas de Territoire)
  if (m.territoire && m.territoire.e === c.e) return;
  c.jauge = Math.min(100, c.jauge + n * (m.mode === 'bac' ? 4 : 1));
}

/**
 * src frappe cible. Rend 'touche', 'esquive', 'bloque', 'parade' ou 'rien'.
 * o : { type, kbx, kby, kbz, etourdi, lent, lentK, parable, interrompt, felure, imparable }
 */
function toucher(m, src, cible, dg, o = {}) {
  if (!vivant(cible)) return 'rien';
  const imparable = o.imparable || possede(m, src);
  // c.intouchable (Cinéma : un sorcier bien au-dessus de l'autre) : il esquive tout, même l'imparable.
  if ((cible.iframe > 0 && !imparable) || cible.intouchable) { ev(m, 'esquive', { joueur: cible.e, x: cible.x, y: cible.y, coup: o.type, src: src.e }); return 'esquive'; }
  // La garde de Bastien : le coup reçu est rendu (s'il est assez près).
  if (cible.action && cible.action.k === 'garde' && !imparable && !o.echo) {
    const sp = sortDe(cible, cible.action.slot);
    cible.action = null;
    gagnerJauge(m, cible, TERRITOIRE.parade);
    ev(m, 'contre', { joueur: cible.e, x: cible.x, y: cible.y, z: cible.z + 1.1 });
    if (src.kind !== 'mannequin' && dist2(src.x, src.y, cible.x, cible.y) < 4 + src.r) {
      toucher(m, cible, src, sp.contre * multSort(cible), { type: 'contre', kbx: cible.fx * 9, kby: cible.fy * 9, kbz: 3, etourdi: sp.etourdi, imparable: true, interrompt: true });
    }
    return 'contre';
  }
  const bouc = cible.action && cible.action.k === 'bouclier';
  if (bouc && !imparable) {
    if (o.parable && cible.action.t <= SORTS.bouclier.parade) {
      cible.stats.parades += 1;
      gagnerJauge(m, cible, TERRITOIRE.parade);
      ev(m, 'parade', { joueur: cible.e, x: cible.x, y: cible.y, z: cible.z + 1.1, texte: o.type });
      return 'parade';
    }
    dg *= o.type === 'frappe' || o.type === 'boss' ? SORTS.bouclier.frappe : 0;
    ev(m, 'bloque', { joueur: cible.e, x: cible.x, y: cible.y, z: cible.z + 1.1 });
    if (dg <= 0) return 'bloque';
  }
  if (src.eveil > 0) dg *= FELURE.eveilDg;
  if (possede(m, cible) === 'menhirs') dg *= 0.4;
  if (possede(m, cible) === 'atelier') dg *= PASSIFS.atelier.recu;
  dg *= (regleDe(m, cible).recu || 1) * (regleDe(m, src).dg || 1) * (sorcierDe(cible)?.mult.recu ?? 1);
  if (src.kind === 'boss') dg *= DIFFICULTES[src.diff].dg;
  // Le combo : une autre attaque que la précédente, assez vite, monte d'un cran.
  if (src.kind === 'sorcier' && dg > 0 && !o.echo) {
    const k = o.type || 'coup', vite = m.tj - src.comboT <= COMBO.fenetre;
    if (!vite) src.combo = 0;
    else if (k !== src.comboK && src.combo < COMBO.max) { src.combo += 1; ev(m, 'combo', { joueur: src.e, n: src.combo + 1, x: cible.x, y: cible.y, z: cible.z + cible.h + 0.4 }); }
    src.comboT = m.tj; src.comboK = k;
    dg *= 1 + src.combo * COMBO.bonus;
  }
  if (cible.combo && dg >= COMBO.casse) cible.combo = 0;
  dg = Math.round(dg * 10) / 10;
  cible.pv = Math.max(0, cible.pv - dg);
  src.stats.degats += dg;
  if (enBataille(m) && !m.territoire.fige) { const tr = m.territoire; tr.em = clamp(tr.em + (src.e === 0 ? 1 : -1) * dg * BATAILLE.degat * retard(tr, src.e), 0, 1); }
  else { gagnerJauge(m, src, dg * TERRITOIRE.donne); gagnerJauge(m, cible, dg * TERRITOIRE.recu); }
  gagnerUlti(m, src, dg * ULTI.donne); gagnerUlti(m, cible, dg * ULTI.recu);
  if (possede(m, src) === 'encre') src.pv = Math.min(src.pvMax, src.pv + dg * 0.3);
  { const vol = regleDe(m, src).vol; if (vol) src.pv = Math.min(src.pvMax, src.pv + dg * vol); }
  // Lysandre : l'entaille saigne (ses frappes et ses lames ; tous ses coups dans son Champ).
  const champ = possede(m, src) === 'epees';
  if (dg > 0 && !o.echo && (champ || (src.kind === 'sorcier' && SORCIER[src.id].passif === 'entaille' && (o.type === 'frappe' || o.type === 'lame')))) {
    const P = PASSIFS.entaille;
    cible.saigne = { t: champ ? P.tTerr : P.t, dg: champ ? P.dgTerr : P.dg, src: src.e };
  }
  // L'Arène des Échos : le coup refrappe un peu plus tard (un écho ne fait pas d'écho).
  if (possede(m, src) === 'echos' && !o.echo && dg > 0) m.echos.push({ t: PASSIFS.echos.delai, src: src.e, cible: cible.e, dg: dg * PASSIFS.echos.part, type: o.type });

  const lourd = cible.kind === 'boss';
  if (!lourd) {
    if (o.kbx || o.kby) { cible.vx = o.kbx || 0; cible.vy = o.kby || 0; }
    if (o.kbz) { cible.vz = o.kbz; cible.sol = false; }
    if (o.etourdi) cible.etourdi = Math.max(cible.etourdi, o.etourdi);
  } else if (o.felure) cible.etourdi = Math.max(cible.etourdi, 20);
  if (o.lent) { cible.lent = Math.max(cible.lent, lourd ? o.lent >> 1 : o.lent); cible.lentK = o.lentK || SORTS.givre.k; }
  // Un sort en préparation se brise.
  if ((o.interrompt || dg >= 8) && cible.action) {
    if (cible.action.k === 'charge') { cible.rec['s' + cible.action.slot] = SORTS.feu.interrompu; cible.action = null; ev(m, 'interrompu', { joueur: cible.e, nom: 'charge' }); }
    else if (cible.action.k === 'signe' && o.interrompt) briserSigne(m, cible);
  }
  ev(m, 'touche', { joueur: cible.e, src: src.e, dg, nom: o.type, x: cible.x, y: cible.y, z: cible.z + cible.h * 0.6, visuel: o.felure ? 'felure' : '' });
  if (cible.pv <= 0) ko(m, cible, src);
  return 'touche';
}

function ko(m, cible, src) {
  if (cible.releve > 0 && m.mode !== 'bac') return;   // déjà à terre
  // Le Cinéma : celui que le scénario garde debout tombe, puis se relève sur place (regles.tenir, voir arbitre dans cinema.js).
  const tient = !!(m.regles.tenir?.[cible.e] ?? m.regles.tenir?.[camp(cible)]);
  const reste = m.c.length > 2 && m.c.some((x) => x !== cible && camp(x) === camp(cible) && vivant(x) && !x.hors);
  if (reste && (cible.sbire || !tient)) {   // à plusieurs : il reste à terre, les siens continuent
    ev(m, 'ko', { joueur: cible.e, src: src.e, x: cible.x, y: cible.y, hors: true });
    Object.assign(cible, { pv: 0, hors: true, action: null, salve: null, saigne: null });
    return;
  }
  const chute = tient;
  ev(m, 'ko', { joueur: cible.e, src: src.e, x: cible.x, y: cible.y, chute });
  if (chute) { mettreATerre(m, cible); return; }
  if (m.mode === 'bac') { cible.releve = 90; return; }
  if (m.mode === 'boss') { finir(m, cible.e === 1 ? 0 : 1); return; }
  if (m.phase !== 'combat') return;
  m.victoires[camp(src)] += 1;
  m.phase = 'fin-manche';
  m.t = 0;
  if (m.territoire) { ev(m, 'territoire-fin', { joueur: m.territoire.e }); m.territoire = null; }
  ev(m, 'fin-manche', { joueur: camp(src), n: m.manche, texte: 'ko' });
}

function finTemps(m) {
  const [a, b] = m.c.map((c) => c.pv / c.pvMax);
  m.phase = 'fin-manche';
  m.t = 0;
  if (m.territoire) { ev(m, 'territoire-fin', { joueur: m.territoire.e }); m.territoire = null; }
  if (a === b) { ev(m, 'fin-manche', { joueur: -1, n: m.manche, texte: 'nul' }); return; }
  const g = a > b ? 0 : 1;
  m.victoires[g] += 1;
  ev(m, 'fin-manche', { joueur: g, n: m.manche, texte: 'temps' });
}

function finir(m, g) {
  m.phase = 'fin';
  m.gagnant = g;
  m.resultat = { gagnant: g, temps: m.chrono, victoires: [...m.victoires] };
  if (m.territoire) m.territoire = null;
  ev(m, 'fin', { joueur: g });
}

/* ------------------------------------------------------------------ */
/* Les sorts                                                            */
/* ------------------------------------------------------------------ */

/** Un rayon : instantané, de la main à l'adversaire. Arrêté par murs et piliers (sauf traverse), il brise ce qui se prépare. */
function rayon(m, c, sp, reflet = false) {
  const o = adv(m, c);
  if (!vivant(o)) return;
  let x1 = c.x + c.fx * 0.5, y1 = c.y + c.fy * 0.5, z1 = c.z + 1.35;
  if (reflet) { [x1, y1] = pointReflet(m, c); z1 = 1.35; }
  const x2 = o.x, y2 = o.y, z2 = o.z + Math.min(o.h * 0.6, 3);
  const L = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2 + (z2 - z1) ** 2) || 1;
  const portee = Math.min(L, sp.portee);
  const libre = !!possede(m, c) || sp.traverse || reflet;
  // On suit le trait par pas de 25 cm : le premier obstacle l'arrête.
  const n = Math.max(1, Math.ceil(portee / 0.25));
  let fin = 1, obstacle = null;
  for (let i = 1; i <= n && !obstacle && !libre; i++) {
    const u = (i / n) * (portee / L);
    const px = x1 + (x2 - x1) * u, py = y1 + (y2 - y1) * u, pz = z1 + (z2 - z1) * u;
    for (const ob of m.decor) if (ob.pv > 0 && pz < ob.h && dist2(px, py, ob.x, ob.y) < ob.r) { obstacle = { ob, decor: true }; break; }
    if (!obstacle) for (const w of m.murs) if (!allie(m, c, w.e) && pz < w.h * Math.min(1, w.t / SORTS.mur.monte) && distMur(w, px, py) < w.ep) { obstacle = { ob: w }; break; }
    if (obstacle) fin = u;
  }
  const atteint = !obstacle && L <= sp.portee;
  const bout = obstacle || atteint ? fin : sp.portee / L;
  const dg = sp.dg * multSort(c) * (reflet ? PASSIFS.miroirs.part : 1);
  ev(m, 'eclair', { joueur: c.e, nom: sp.look, x: x1, y: y1, z: z1, x2: x1 + (x2 - x1) * bout, y2: y1 + (y2 - y1) * bout, z2: z1 + (z2 - z1) * bout, texte: reflet ? 'reflet' : atteint ? 'touche' : 'rate' });
  if (obstacle) {
    if (obstacle.decor) abimerDecor(m, obstacle.ob, dg * 2, c.e);
    else abimerMur(m, obstacle.ob, dg * 2);
  } else if (atteint) {
    if (possede(m, o) === 'horizon') {
      // L'Horizon Plié : le rayon entre dans un portail et ressort derrière son lanceur.
      const [bx, by] = pointDerriere(m, o, c, PASSIFS.horizon.distance);
      ev(m, 'portail', { joueur: o.e, x: x2, y: y2, z: z2, x2: bx, y2: by });
      ev(m, 'eclair', { joueur: o.e, nom: sp.look, x: bx, y: by, z: 1.35, x2: c.x, y2: c.y, z2: c.z + 1, texte: 'renvoi' });
      toucher(m, o, c, dg, { type: 'eclair', etourdi: sp.etourdi || 0, imparable: true, interrompt: true });
      return;
    }
    const ciel = possede(m, c) === 'ciel';
    const r = toucher(m, c, o, dg, { type: 'eclair', etourdi: (sp.etourdi || 0) + (ciel ? 25 : 0), kbz: sp.kbz || 0, parable: !reflet, interrompt: true });
    if (r === 'parade') {
      // Renvoyé : le rayon repart vers son lanceur.
      ev(m, 'eclair', { joueur: o.e, nom: sp.look, x: x2, y: y2, z: z2, x2: x1, y2: y1, z2: z1, texte: 'renvoi' });
      toucher(m, o, c, dg * 2, { type: 'eclair', etourdi: 20, imparable: true, interrompt: true });
    } else if (r === 'touche' && sp.double) m.echos.push({ t: sp.double, src: c.e, cible: o.e, dg, type: 'eclair', foudre: true });
  }
  // Le Palais des Miroirs : le reflet relance le même sort depuis le dos de l'adversaire.
  if (!reflet && possede(m, c) === 'miroirs') rayon(m, c, sp, true);
}

/** Un projectile (ou plusieurs en éventail). charge : de 0 à 1 pour ceux qui se chargent. */
function projectile(m, c, sp, charge = 0, reflet = false) {
  const o = adv(m, c);
  const s = sorcierDe(c);
  const ch = sp.charge;
  const dg = (ch ? ch.dgMin + (ch.dgMax - ch.dgMin) * charge : sp.dg) * multSort(c) * (reflet ? PASSIFS.miroirs.part : 1);
  const r = ch ? ch.rMin + (ch.rMax - ch.rMin) * charge : sp.r;
  const ex = sp.ex ? sp.ex + ((sp.exMax || sp.ex) - sp.ex) * charge : 0;
  const v = sp.v - (ch ? 4 * charge : 0);
  const hauteur = c.kind === 'boss' ? 5 : 1.3;
  let x = c.x + c.fx * (c.r + 0.4), y = c.y + c.fy * (c.r + 0.4), z = c.z + hauteur;
  const parPortail = !reflet && (sp.dos || possede(m, c) === 'horizon');
  if (reflet || parPortail) { [x, y] = pointReflet(m, c); z = 1.3; }
  const rebonds = (sp.rebonds || 0) + (s && s.passif === 'prisme' ? PASSIFS.prisme.rebonds : 0);
  const nb = sp.nombre || 1;
  let premier = 0;
  for (let j = 0; j < nb; j++) {
    let tx = o.x - x, ty = o.y - y;
    const tz = o.z + Math.min(o.h * 0.55, 3) - z;
    // En éventail : on décale la visée sur le côté (sans trigonométrie).
    const dec = nb > 1 ? (j - (nb - 1) / 2) * sp.ecart : 0;
    if (dec) { const px = -ty, py = tx; tx += px * dec; ty += py * dec; }
    const L = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    const p = {
      id: nouvelId(m), k: sp.look, e: c.e, x, y, z, vx: (tx / L) * v, vy: (ty / L) * v, vz: (tz / L) * v,
      dg, r, v, guide: sp.guide ?? 0.02, ex, vie: sp.vie || 120, charge, lent: sp.lent || 0, lentK: sp.lentK || 0,
      etourdi: sp.etourdi ?? null, kb: sp.kb ?? null, rebonds, renvoye: false, reflet,
    };
    if (!premier) premier = p.id;
    m.proj.push(p);
  }
  ev(m, 'tir', { joueur: c.e, nom: sp.look, n: premier, x, y, z, texte: reflet ? 'reflet' : parPortail ? 'portail' : charge > 0.95 ? 'max' : '' });
  if (!reflet && possede(m, c) === 'miroirs') projectile(m, c, sp, charge, true);
}

/** Le point d'où part le reflet d'Aldric : derrière l'adversaire, dans l'arène. */
function pointReflet(m, c) { return pointDerriere(m, c, adv(m, c), PASSIFS.miroirs.distance); }

/** Le point derrière o, vu depuis c, à distance mètres (dans l'arène). */
function pointDerriere(m, c, o, distance) {
  const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
  let x = o.x + (dx / d) * distance, y = o.y + (dy / d) * distance;
  const L = Math.sqrt(x * x + y * y), lim = m.R - 0.8;
  if (L > lim) { x *= lim / L; y *= lim / L; }
  return [x, y];
}

/** Un mur devant soi (brule, lent : au contact ; renvoie : les projectiles repartent). */
function poserMur(m, c, sp) {
  const W = SORTS.mur;
  const mes = m.murs.filter((w) => w.e === c.e);
  if (mes.length >= W.max) { const vieux = mes[0]; m.murs = m.murs.filter((w) => w !== vieux); ev(m, 'mur-brise', { n: vieux.id, x: vieux.x, y: vieux.y }); }
  const pv = sp.pv * multSort(c);
  const w = {
    id: nouvelId(m), e: c.e, x: c.x + c.fx * W.distance, y: c.y + c.fy * W.distance, ux: -c.fy, uy: c.fx,
    demi: sp.demi || W.demi, ep: W.ep, h: W.h, pv, pvMax: pv, vie: sp.vie || W.vie, t: 0,
    look: sp.look, brule: sp.brule || 0, lent: sp.lent || 0, renvoie: !!sp.renvoie,
  };
  m.murs.push(w);
  ev(m, 'mur', { joueur: c.e, n: w.id, nom: sp.look, x: w.x, y: w.y });
}

/** Une mine sous soi. */
function poserMine(m, c, sp) {
  const mes = m.mines.filter((x) => x.e === c.e);
  if (mes.length >= (sp.max || SORTS.mine.max)) m.mines = m.mines.filter((x) => x !== mes[0]);
  const mi = { id: nouvelId(m), e: c.e, x: c.x, y: c.y, arme: SORTS.mine.arme, vie: SORTS.mine.vie, dg: sp.dg * multSort(c), rayon: sp.rayon, etourdi: sp.etourdi, kbz: sp.kbz, look: sp.look };
  m.mines.push(mi);
  ev(m, 'mine', { joueur: c.e, n: mi.id, nom: sp.look, x: mi.x, y: mi.y });
}

/** Une onde qui court au sol depuis soi : on la saute. */
function onde(m, c, sp) {
  m.ondes.push({ id: nouvelId(m), e: c.e, x: c.x, y: c.y, r: c.r, v: sp.v, dg: sp.dg * multSort(c), portee: sp.portee, kbz: sp.kbz, etourdi: sp.etourdi, look: sp.look, touche: false });
  ev(m, 'onde', { joueur: c.e, x: c.x, y: c.y });
}

/** Un coup de zone, tout de suite : en cône devant soi, ou tout autour (angle -1). */
function souffle(m, c, sp, charge = 0) {
  const ch = sp.charge;
  const portee = ch ? ch.rMin + (ch.rMax - ch.rMin) * charge : sp.portee;
  const dg = (ch ? ch.dgMin + (ch.dgMax - ch.dgMin) * charge : sp.dg) * multSort(c);
  const rond = sp.angle < 0;
  ev(m, 'souffle', { joueur: c.e, nom: sp.look, x: c.x, y: c.y, fx: c.fx, fy: c.fy, n: portee, texte: rond ? 'rond' : '' });
  const o = adv(m, c);
  const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
  if (vivant(o) && d < portee + o.r && Math.abs(o.z - c.z) < 2.5 && (rond || (dx * c.fx + dy * c.fy) / d >= sp.angle)) {
    toucher(m, c, o, dg, { type: 'souffle', kbx: (dx / d) * (sp.kb || 0), kby: (dy / d) * (sp.kb || 0), kbz: sp.kbz || 0, etourdi: sp.etourdi || 0, parable: true, interrompt: true });
  }
  // Tout autour : les projectiles ennemis proches tombent.
  if (rond) m.proj = m.proj.filter((p) => { if (p.e === c.e || dist2(p.x, p.y, c.x, c.y) > portee) return true; ev(m, 'proj-fin', { n: p.id, x: p.x, y: p.y }); return false; });
  for (const ob of m.decor) {
    const ddx = ob.x - c.x, ddy = ob.y - c.y, dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
    if (ob.pv > 0 && dd < portee + ob.r && (rond || (ddx * c.fx + ddy * c.fy) / dd >= sp.angle)) abimerDecor(m, ob, dg, c.e);
  }
}

/** Se déplacer d'un coup : foncer en frappant (ruee), ou apparaître ailleurs. */
function bond(m, c, sp) {
  const o = adv(m, c);
  c.action = null;
  if (sp.vers === 'ruee') {
    const n = 12;
    c.dashT = n;
    c.vx = c.fx * (sp.distance * FPS) / n; c.vy = c.fy * (sp.distance * FPS) / n; c.vz = 0;
    c.iframe = sp.iframe || 0;
    c.ruee = { dg: sp.dg * multSort(c), kb: sp.kb, etourdi: sp.etourdi, fait: false };
    ev(m, 'ruee', { joueur: c.e, x: c.x, y: c.y });
    return;
  }
  let x, y;
  const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
  if (sp.vers === 'dos') { x = o.x + (dx / d) * sp.distance; y = o.y + (dy / d) * sp.distance; }
  else if (sp.vers === 'mine') {
    const mes = m.mines.filter((mi) => mi.e === c.e);
    const mi = mes[mes.length - 1];
    if (mi) { x = mi.x; y = mi.y; } else { x = c.x - c.fx * sp.distance; y = c.y - c.fy * sp.distance; }
  } else if (sp.vers === 'cote') {
    const s = (c.dirx * -c.fy + c.diry * c.fx) < 0 ? -1 : 1;
    x = c.x - c.fy * sp.distance * s; y = c.y + c.fx * sp.distance * s;
  } else if (sp.vers === 'arriere') { x = c.x - c.fx * sp.distance; y = c.y - c.fy * sp.distance; }
  else if (sp.vers === 'mouvement' && (c.dirx || c.diry)) { x = c.x + c.dirx * sp.distance; y = c.y + c.diry * sp.distance; }
  else { x = c.x + c.fx * sp.distance; y = c.y + c.fy * sp.distance; }
  const L = Math.sqrt(x * x + y * y), lim = m.R - c.r - 0.2;
  if (L > lim) { x *= lim / L; y *= lim / L; }
  if (sp.explose) eclatement(m, c, c.x, c.y, sp.explose);
  ev(m, 'teleport', { joueur: c.e, nom: sp.vers, x: c.x, y: c.y, x2: x, y2: y });
  c.x = x; c.y = y; c.vx = 0; c.vy = 0;
  c.iframe = sp.iframe || 0;
  if (sp.explose) eclatement(m, c, x, y, sp.explose);
}

/** Une petite explosion posée (le bond de braise). */
function eclatement(m, c, x, y, ex) {
  ev(m, 'explosion', { joueur: c.e, nom: 'braise', x, y, z: 0.6, texte: '' });
  const o = adv(m, c);
  const d = dist2(x, y, o.x, o.y);
  if (vivant(o) && d < ex.rayon + o.r && o.z < 2.5) {
    const L = d || 1;
    toucher(m, c, o, ex.dg * multSort(c), { type: 'souffle', kbx: ((o.x - x) / L) * 5, kby: ((o.y - y) / L) * 5, kbz: 4, interrompt: true });
  }
  for (const ob of m.decor) if (ob.pv > 0 && dist2(x, y, ob.x, ob.y) < ex.rayon + ob.r) abimerDecor(m, ob, ex.dg, c.e);
}

/** La ruée de Bastien : il frappe ce qu'il croise. */
function majRuee(m, c) {
  if (!c.ruee) return;
  if (c.dashT <= 0) { c.ruee = null; return; }
  const o = adv(m, c);
  if (!c.ruee.fait && vivant(o) && dist2(c.x, c.y, o.x, o.y) < c.r + o.r + 0.6 && Math.abs(o.z - c.z) < 2) {
    c.ruee.fait = true;
    toucher(m, c, o, c.ruee.dg, { type: 'frappe', kbx: c.fx * c.ruee.kb, kby: c.fy * c.ruee.kb, kbz: 3, etourdi: c.ruee.etourdi, parable: true, interrompt: true });
    c.dashT = Math.min(c.dashT, 2);
  }
}

/** Le fil : tire l'adversaire jusqu'à soi. */
function attire(m, c, sp) {
  const o = adv(m, c);
  if (!vivant(o)) return;
  const d = dist2(c.x, c.y, o.x, o.y);
  const touche = d <= sp.portee;
  ev(m, 'attire', { joueur: c.e, nom: sp.look, x: c.x, y: c.y, z: c.z + 1.3, x2: o.x, y2: o.y, z2: o.z + 1, texte: touche ? 'touche' : 'rate' });
  if (!touche) return;
  const r = toucher(m, c, o, sp.dg * multSort(c), { type: 'attire', etourdi: sp.etourdi, parable: true, interrompt: true });
  if (r === 'touche' && o.kind !== 'boss') { o.x = c.x + c.fx * 1.8; o.y = c.y + c.fy * 1.8; o.vx = 0; o.vy = 0; }
}

/** Une flaque qui reste : sous soi, ou sous l'adversaire. */
function poserZone(m, c, sp) {
  const o = adv(m, c);
  const ici = sp.ou === 'cible' ? o : c;
  const z = { id: nouvelId(m), e: c.e, x: ici.x, y: ici.y, rayon: sp.rayon, vie: sp.vie, vieMax: sp.vie, lent: sp.lent || 0, attire: sp.attire || 0, dg: (sp.dg || 0) * multSort(c), look: sp.look };
  m.zones.push(z);
  ev(m, 'zone', { joueur: c.e, n: z.id, nom: sp.look, x: z.x, y: z.y });
}

function majZones(m) {
  if (!m.zones.length) return;
  for (const z of m.zones) {
    z.vie -= 1;
    for (const v of m.c) {
    if (allie(m, v, z.e) || !vivant(v) || v.z > 1.5) continue;
    const dx = z.x - v.x, dy = z.y - v.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > z.rayon + v.r) continue;
    if (z.dg && z.vie % 30 === 0) toucher(m, m.c[z.e], v, z.dg, { type: 'zone' });
    if (z.lent) { v.lent = Math.max(v.lent, 8); v.lentK = Math.max(v.lent > 8 ? v.lentK : 0, z.lent); }
    if (z.attire && d > 0.3 && v.kind !== 'boss') { v.x += (dx / d) * z.attire / FPS; v.y += (dy / d) * z.attire / FPS; }
    }
  }
  m.zones = m.zones.filter((z) => z.vie > 0);
}

/* ------------------------------------------------------------------ */
/* Les projectiles, les mines, les murs, le décor                       */
/* ------------------------------------------------------------------ */

const distMur = (w, px, py) => {
  const s = clamp((px - w.x) * w.ux + (py - w.y) * w.uy, -w.demi, w.demi);
  return dist2(px, py, w.x + w.ux * s, w.y + w.uy * s);
};

function abimerDecor(m, ob, dg, e) {
  if (ob.pv <= 0) return;
  ob.pv -= dg;
  if (ob.pv <= 0) { ob.pv = 0; ob.casse = m.f; ev(m, 'decor-brise', { joueur: e, n: ob.id, nom: ob.k, x: ob.x, y: ob.y }); }
  else ev(m, 'decor-touche', { n: ob.id, x: ob.x, y: ob.y });
}

function abimerMur(m, w, dg) {
  w.pv -= dg;
  if (w.pv <= 0) { m.murs = m.murs.filter((x) => x !== w); ev(m, 'mur-brise', { n: w.id, x: w.x, y: w.y }); }
}

/** Isaure : un sort ennemi qui passe trop près d'elle se met en orbite. Rend vrai s'il est capturé. */
function capturer(m, p) {
  const c = adv(m, m.c[p.e]);
  if (!c || c.kind !== 'sorcier' || SORCIER[c.id].passif !== 'orbite' || !vivant(c)) return false;
  if (c.orbite || c.capture > 0 || c.etourdi > 0) return false;
  if (dist2(p.x, p.y, c.x, c.y) > PASSIFS.orbite.rayon || Math.abs(p.z - (c.z + 1.2)) > 2.5) return false;
  c.orbite = { k: p.k, dg: p.dg, charge: p.charge, r: Math.min(p.r, 0.6), ex: p.ex, lent: p.lent, lentK: p.lentK, t: PASSIFS.orbite.vie };
  c.capture = PASSIFS.orbite.rec;
  ev(m, 'capture', { joueur: c.e, n: p.id, nom: p.k, x: p.x, y: p.y, z: p.z });
  return true;
}

/** Isaure relance ce qui tourne autour d'elle, plus vite et plus fort. */
function relancer(m, c) {
  const ob = c.orbite;
  c.orbite = null;
  const o = adv(m, c);
  const x = c.x + c.fx * (c.r + 0.5), y = c.y + c.fy * (c.r + 0.5), z = c.z + 1.4;
  const tx = o.x - x, ty = o.y - y, tz = o.z + Math.min(o.h * 0.55, 3) - z;
  const L = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
  const v = 22;
  const p = { k: ob.k, dg: ob.dg * PASSIFS.orbite.mult, r: Math.max(0.35, ob.r), v, guide: 0.05, ex: ob.ex || 0, lent: ob.lent || 0, lentK: ob.lentK || 0, etourdi: null, kb: null, rebonds: 0, vie: 150, charge: ob.charge,
    id: nouvelId(m), e: c.e, x, y, z, vx: (tx / L) * v, vy: (ty / L) * v, vz: (tz / L) * v, renvoye: false, orbite: true };
  m.proj.push(p);
  c.action = { k: 'lance', t: 0, fin: 10 };
  c.stats.sorts += 1;
  ev(m, 'relance', { joueur: c.e, n: p.id, nom: p.k, x, y, z });
}

/** Aldric : le projectile rebondit sur la normale (nx, ny, nz), poussé de « sortir » mètres hors de l'obstacle, et repart un peu vers sa cible. */
function ricocher(m, p, nx, ny, nz, sortir) {
  const dot = p.vx * nx + p.vy * ny + p.vz * nz;
  if (dot < 0) { p.vx -= 2 * dot * nx; p.vy -= 2 * dot * ny; p.vz -= 2 * dot * nz; }
  if (sortir > 0) { p.x += nx * sortir; p.y += ny * sortir; p.z += nz * sortir; }
  p.rebonds -= 1;
  p.guide = Math.max(p.guide, 0.08);
  p.vie = Math.max(p.vie, 70);
  ev(m, 'ricochet', { joueur: p.e, n: p.id, nom: p.k, x: p.x, y: p.y, z: p.z });
}

function majProjectiles(m) {
  const garder = [];
  const hz = m.territoire && m.territoire.phase === 'actif' && m.territoire.k === 'horizon' ? m.c[m.territoire.e] : null;
  for (const p of m.proj) {
    if (capturer(m, p)) continue;
    if (hz && p.e !== hz.e && !p.avale && vivant(m.c[p.e]) && dist2(p.x, p.y, hz.x, hz.y) < PASSIFS.horizon.rayon) {
      // L'Horizon Plié : avalé par un portail, il ressort derrière son lanceur et lui revient dessus.
      const L = m.c[p.e];
      const [bx, by] = pointDerriere(m, hz, L, PASSIFS.horizon.distance);
      ev(m, 'portail', { joueur: hz.e, n: p.id, x: p.x, y: p.y, z: p.z, x2: bx, y2: by });
      p.x = bx; p.y = by; p.z = 1.3; p.e = hz.e; p.renvoye = true; p.avale = true; p.guide = 0.12; p.vie = 120;
      const tx = L.x - p.x, ty = L.y - p.y, tz = L.z + 1 - p.z, D = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      p.vx = (tx / D) * p.v; p.vy = (ty / D) * p.v; p.vz = (tz / D) * p.v;
    }
    let fini = false;
    const cible = adv(m, m.c[p.e]);
    const sienne = possede(m, m.c[p.e]);
    const guide = p.chute ? 0 : sienne ? 0.3 : p.guide;
    if (guide > 0 && vivant(cible)) {
      const tx = cible.x - p.x, ty = cible.y - p.y, tz = cible.z + Math.min(cible.h * 0.55, 3) - p.z;
      const L = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      p.vx += ((tx / L) * p.v - p.vx) * guide;
      p.vy += ((ty / L) * p.v - p.vy) * guide;
      p.vz += ((tz / L) * p.v - p.vz) * guide;
    }
    // Deux sous-pas : un projectile rapide ne traverse pas un mur.
    for (let s = 0; s < 2 && !fini; s++) {
      p.x += (p.vx / FPS) / 2; p.y += (p.vy / FPS) / 2; p.z += (p.vz / FPS) / 2;
      // Les combattants (le lanceur aussi, si son projectile lui est renvoyé : il n'est plus à lui).
      for (const c of m.c) {
        if (allie(m, c, p.e) || !vivant(c)) continue;
        if (dist2(p.x, p.y, c.x, c.y) < p.r + c.r && p.z > c.z - p.r && p.z < c.z + c.h + p.r) {
          fini = impactProj(m, p, c);
          break;
        }
      }
      if (fini) break;
      let rebond = false;
      for (const ob of m.decor) {
        if (ob.pv > 0 && p.z < ob.h && dist2(p.x, p.y, ob.x, ob.y) < ob.r + p.r) {
          if (p.rebonds > 0) { abimerDecor(m, ob, p.dg * 0.5, p.e); const d = dist2(p.x, p.y, ob.x, ob.y) || 1; ricocher(m, p, (p.x - ob.x) / d, (p.y - ob.y) / d, 0, ob.r + p.r + 0.05 - d); rebond = true; break; }
          abimerDecor(m, ob, p.dg, p.e); exploser(m, p, null); fini = true; break;
        }
      }
      if (fini) break;
      if (!rebond) for (const w of m.murs) {
        if (!allie(m, m.c[w.e], p.e) && p.z < w.h * Math.min(1, w.t / SORTS.mur.monte) && distMur(w, p.x, p.y) < w.ep + p.r) {
          // Le mur miroir d'Aldric : le projectile ennemi repart vers son lanceur.
          if (w.renvoie && p.e !== w.e) {
            const cote = ((p.x - w.x) * -w.uy + (p.y - w.y) * w.ux) >= 0 ? 1 : -1;
            p.e = w.e; p.renvoye = true; p.rebonds = Math.max(p.rebonds, 1);
            ricocher(m, p, -w.uy * cote, w.ux * cote, 0, w.ep + p.r + 0.05 - distMur(w, p.x, p.y));
            ev(m, 'renvoi', { joueur: w.e, n: p.id, x: p.x, y: p.y, z: p.z });
            abimerMur(m, w, p.dg * 0.3); rebond = true; break;
          }
          if (p.rebonds > 0) { abimerMur(m, w, p.dg * 0.5); const cote = ((p.x - w.x) * -w.uy + (p.y - w.y) * w.ux) >= 0 ? 1 : -1; ricocher(m, p, -w.uy * cote, w.ux * cote, 0, w.ep + p.r + 0.05 - distMur(w, p.x, p.y)); rebond = true; break; }
          abimerMur(m, w, p.dg); exploser(m, p, null); fini = true; break;
        }
      }
      if (fini) break;
      if (!rebond && p.rebonds > 0) {
        const d = dist2(p.x, p.y, 0, 0);
        if (p.z <= 0) { p.z = 0.05; ricocher(m, p, 0, 0, 1, 0); }
        else if (d > m.R - 0.3) ricocher(m, p, -p.x / d, -p.y / d, 0, d - (m.R - 0.35));
      }
      if (p.z <= 0) { exploser(m, p, null); fini = true; }
    }
    p.vie -= 1;
    if (!fini && (p.vie <= 0 || dist2(p.x, p.y, 0, 0) > m.R + 2)) { if (p.ex) exploser(m, p, null); else ev(m, 'proj-fin', { n: p.id, x: p.x, y: p.y }); fini = true; }
    if (!fini) garder.push(p);
  }
  m.proj = garder;
}

/** Le projectile atteint c. Rend vrai s'il disparaît (faux : renvoyé). */
function impactProj(m, p, c) {
  const src = m.c[p.e];
  const ralentit = p.lent > 0;
  const lac = possede(m, src) === 'lac';
  const lentMult = ralentit && src.kind === 'sorcier' ? SORCIER[src.id].mult.lent || 1 : 1;
  const kb = p.kb ?? (p.ex ? 3 + 4 * p.charge : 0.5);
  const r = toucher(m, src, c, p.dg, {
    type: p.k, parable: true, interrompt: !ralentit || lac,
    kbx: (p.vx / p.v) * kb, kby: (p.vy / p.v) * kb, kbz: p.ex && p.charge > 0.6 ? 5 : 0,
    etourdi: ralentit ? (lac ? 40 : 0) : p.etourdi ?? (p.ex ? 12 + 14 * p.charge : 6),
    lent: ralentit ? Math.round(p.lent * lentMult) : 0, lentK: ralentit ? Math.min(0.7, p.lentK * lentMult) : 0,
  });
  if (r === 'parade') {
    // Renvoyé à son lanceur, plus vite et plus fort.
    p.e = c.e;
    p.renvoye = true;
    p.dg *= src.kind === 'boss' ? 3 : 1.4;
    p.v *= 1.15;
    p.guide = 0.12;
    p.vie = 150;
    const t = src;
    const tx = t.x - p.x, ty = t.y - p.y, tz = t.z + Math.min(t.h * 0.55, 3) - p.z;
    const L = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    p.vx = (tx / L) * p.v; p.vy = (ty / L) * p.v; p.vz = (tz / L) * p.v;
    ev(m, 'renvoi', { joueur: c.e, n: p.id, x: p.x, y: p.y, z: p.z });
    if (src.kind === 'boss' && c.kind === 'sorcier') ev(m, 'renvoi-rocher', { joueur: c.e });
    return false;
  }
  if (p.renvoye && c.kind === 'boss' && r === 'touche') { c.etourdi = 50; ev(m, 'boss-sonne', { x: c.x, y: c.y }); }
  exploser(m, p, c);
  return true;
}

/** L'explosion d'une boule de feu ou d'un rocher : le souffle touche autour (pas la cible déjà touchée). */
function exploser(m, p, deja) {
  ev(m, 'explosion', { joueur: p.e, n: p.id, nom: p.k, x: p.x, y: p.y, z: Math.max(0, p.z), texte: p.charge > 0.95 ? 'max' : '' });
  if (!p.ex) return;
  const src = m.c[p.e];
  for (const c of m.c) {
    if (c === deja || allie(m, c, p.e) || !vivant(c)) continue;
    const d = dist2(p.x, p.y, c.x, c.y) - c.r;
    if (d < p.ex && Math.abs(c.z - p.z) < 2.5) toucher(m, src, c, p.dg * 0.5 * (1 - d / (p.ex * 2)), { type: 'souffle', kbx: 0, kby: 0, kbz: 3 });
  }
  for (const ob of m.decor) if (ob.pv > 0 && dist2(p.x, p.y, ob.x, ob.y) < p.ex + ob.r) abimerDecor(m, ob, p.dg, p.e);
  for (const w of [...m.murs]) if (distMur(w, p.x, p.y) < p.ex * 0.6) abimerMur(m, w, p.dg * 0.5);
}

function majMines(m) {
  const garder = [];
  for (const mi of m.mines) {
    if (mi.arme > 0) mi.arme -= 1;
    mi.vie -= 1;
    let boum = false;
    if (mi.arme <= 0) {
      for (const c of m.c) {
        if (allie(m, c, mi.e) || !vivant(c)) continue;
        if (dist2(mi.x, mi.y, c.x, c.y) < (mi.rayon || SORTS.mine.rayon) + c.r && c.z < 1.2) {
          toucher(m, m.c[mi.e], c, mi.dg, { type: 'mine', kbz: mi.kbz ?? 7, etourdi: mi.etourdi ?? 20, interrompt: true });
          boum = true;
        }
      }
    }
    if (boum) {
      ev(m, 'mine-boom', { joueur: mi.e, n: mi.id, x: mi.x, y: mi.y });
      for (const ob of m.decor) if (ob.pv > 0 && dist2(mi.x, mi.y, ob.x, ob.y) < SORTS.mine.souffle + ob.r) abimerDecor(m, ob, mi.dg, mi.e);
    } else if (mi.vie > 0) garder.push(mi);
  }
  m.mines = garder;
}

/** Les échos en attente (Arène des Échos) : chacun refrappe sa cible, sans parade possible. */
function majEchos(m) {
  if (!m.echos.length) return;
  const garder = [];
  for (const x of m.echos) {
    if (--x.t > 0) { garder.push(x); continue; }
    const src = m.c[x.src], cible = m.c[x.cible];
    if (!vivant(cible) || m.phase !== 'combat') continue;
    if (x.foudre) ev(m, 'eclair', { joueur: x.src, nom: 'foudre', x: cible.x + 0.6, y: cible.y, z: 9, x2: cible.x, y2: cible.y, z2: cible.z + 1, texte: 'chaine' });
    else ev(m, 'echo', { joueur: x.src, x: cible.x, y: cible.y, z: cible.z + cible.h * 0.6 });
    toucher(m, src, cible, x.dg, { type: x.foudre ? 'eclair' : 'echo', echo: true, imparable: true, etourdi: 8, interrompt: !!x.foudre });
  }
  m.echos = garder;
}

function majMurs(m) {
  for (const w of m.murs) {
    w.t += 1; w.vie -= 1;
    // Au contact : le mur de flammes brûle, le mur de glace ralentit.
    if (!w.brule && !w.lent) continue;
    for (const v of m.c) {
      if (allie(m, v, w.e) || !vivant(v) || v.z >= w.h || distMur(w, v.x, v.y) > w.ep + v.r + 0.35) continue;
      if (w.lent) { v.lent = Math.max(v.lent, w.lent); v.lentK = Math.max(v.lentK, 0.4); }
      if (w.brule && m.tj % 15 === 0) toucher(m, m.c[w.e], v, w.brule, { type: 'brule', echo: true });
    }
  }
  const fins = m.murs.filter((w) => w.vie <= 0);
  for (const w of fins) ev(m, 'mur-brise', { n: w.id, x: w.x, y: w.y });
  if (fins.length) m.murs = m.murs.filter((w) => w.vie > 0);
}

/* ------------------------------------------------------------------ */
/* Bouger                                                               */
/* ------------------------------------------------------------------ */

function physique(m, c, actif) {
  const victime = subit(m, c);
  if (c.dashT > 0) {
    c.dashT -= 1;
    if (c.dashT <= 0) { c.vx *= 0.3; c.vy *= 0.3; }
  } else if (c.kind !== 'sorcier' || c.etourdi > 0 || !actif || c.pv <= 0) {
    if (c.sol) { c.vx *= 0.86; c.vy *= 0.86; }
  }
  if (!c.sol && c.dashT <= 0) c.vz -= MOUV.gravite * (victime === 'menhirs' ? 2.5 : victime === 'puits' ? PASSIFS.puits.grav : 1) / FPS;
  c.x += c.vx / FPS;
  c.y += c.vy / FPS;
  c.z += c.vz / FPS;
  if (c.z <= 0) {
    if (!c.sol && c.vz < -9) ev(m, 'atterrit', { joueur: c.e, x: c.x, y: c.y });
    c.z = 0; c.vz = 0; c.sauts = 0;
    c.sol = true;
  } else c.sol = false;
  // L'arène.
  const d = Math.sqrt(c.x * c.x + c.y * c.y), lim = m.R - c.r;
  if (d > lim) { c.x *= lim / d; c.y *= lim / d; }
  // Les piliers et les murs.
  for (const ob of m.decor) {
    if (ob.pv <= 0 || c.z >= ob.h) continue;
    const dx = c.x - ob.x, dy = c.y - ob.y, dd = Math.sqrt(dx * dx + dy * dy), min = ob.r + c.r;
    if (dd < min && dd > 0.0001) {
      if (c.kind === 'boss' && c.action && c.action.k === 'charge') { abimerDecor(m, ob, 999, 1); continue; }
      c.x = ob.x + (dx / dd) * min; c.y = ob.y + (dy / dd) * min;
    }
  }
  for (const w of m.murs) {
    if (c.z >= w.h) continue;
    const s = clamp((c.x - w.x) * w.ux + (c.y - w.y) * w.uy, -w.demi, w.demi);
    const cx = w.x + w.ux * s, cy = w.y + w.uy * s;
    const dx = c.x - cx, dy = c.y - cy, dd = Math.sqrt(dx * dx + dy * dy), min = w.ep + c.r;
    if (dd < min) {
      if (c.kind === 'boss') { abimerMur(m, w, 999); continue; }
      const nx = dd > 0.0001 ? dx / dd : -w.uy, ny = dd > 0.0001 ? dy / dd : w.ux;
      c.x = cx + nx * min; c.y = cy + ny * min;
    }
  }
}

function separer(m) {
  const [a, b] = m.c;
  if (!vivant(a) || !vivant(b)) return;
  if (a.z > b.z + b.h || b.z > a.z + a.h) return;
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy), min = a.r + b.r;
  if (d >= min) return;
  const nx = d > 0.0001 ? dx / d : 0, ny = d > 0.0001 ? dy / d : 1;
  const pousse = min - d;
  const ka = b.kind === 'boss' ? 1 : a.kind === 'boss' ? 0 : 0.5;
  a.x -= nx * pousse * ka; a.y -= ny * pousse * ka;
  b.x += nx * pousse * (1 - ka); b.y += ny * pousse * (1 - ka);
}

function chronos(m, c) {
  if (c.renfort > 0) {   // un renfort : il apparaît au bord de l'arène
    if (m.phase !== 'combat' || --c.renfort > 0) return;
    c.cache = false;
    ev(m, 'arrivee', { joueur: c.e, x: c.x, y: c.y });
  }
  if (c.iframe > 0) c.iframe -= 1;
  if (c.bataT > 0) c.bataT -= 1;
  if (c.etourdi > 0) c.etourdi -= 1;
  if (c.lent > 0) c.lent -= 1;
  if (c.saigne) {
    c.saigne.t -= 1;
    if (c.saigne.t % 30 === 0 && vivant(c)) {
      const s = m.c[c.saigne.src];
      c.pv = Math.max(0, c.pv - c.saigne.dg);
      if (s) s.stats.degats += c.saigne.dg;
      ev(m, 'saigne', { joueur: c.e, x: c.x, y: c.y, z: c.z + 1.2 });
      if (c.pv <= 0 && s) ko(m, c, s);
    }
    if (c.saigne && c.saigne.t <= 0) c.saigne = null;
  }
  if (c.kind !== 'sorcier') return;
  const vite = c.eveil > 0 ? 1.5 : 1;
  for (const k in c.rec) if (c.rec[k] > 0) c.rec[k] = Math.max(0, c.rec[k] - vite);
  if (c.dash < c.dashMax) c.dash = Math.min(c.dashMax, c.dash + (vite * (m.mode === 'bac' ? 3 : 1)) / DASH.recharge);
  if (c.eveil > 0) { c.eveil -= 1; if (c.eveil === 0) ev(m, 'eveil-fin', { joueur: c.e }); }
  if (c.resoT > 0 && --c.resoT === 0) c.reso = 0;
  if (c.capture > 0) c.capture -= 1;
  if (c.orbite && --c.orbite.t <= 0) { c.orbite = null; ev(m, 'orbite-fin', { joueur: c.e, x: c.x, y: c.y }); }
}

/* ------------------------------------------------------------------ */
/* Le Territoire                                                        */
/* ------------------------------------------------------------------ */

function signe(m, c) {
  const s = SORCIER[c.id];
  c.action = { k: 'signe', t: 0 };
  c.vx = 0; c.vy = 0;
  m.territoire = { e: c.e, k: cleTerritoire(c), phase: 'signe', t: 0, ticks: 0 };
  ev(m, 'signe', { joueur: c.e, nom: m.territoire.k });
  // L'histoire : le premier Territoire de la manche rencontre toujours celui de l'autre.
  if (m.regles.choc && !m.chocFait && m.c.every((x) => x.kind === 'sorcier' && x.pv > 0)) { m.chocFait = true; lancerChoc(m, c.e, 1 - c.e); }
}

function briserSigne(m, c) {
  if (!m.territoire || m.territoire.e !== c.e || m.territoire.phase !== 'signe') return;
  m.territoire = null;
  c.action = null;
  c.jauge = TERRITOIRE.brise;
  c.etourdi = Math.max(c.etourdi, 30);
  ev(m, 'sceau-brise', { joueur: c.e });
}

function lancerChoc(m, a, b) {
  const tr = m.territoire;
  for (const c of m.c) if (c.action && c.action.k === 'signe') c.action = null;
  m.territoire = { phase: 'choc', t: 0, e: a, k: tr.k, a, b, ka: tr.k, kb: cleTerritoire(m.c[b]), appuis: [0, 0] };
  m.proj = [];
  ev(m, 'choc', { joueur: a, nom: tr.k, texte: m.territoire.kb });
}

/** L'histoire : les deux sorciers ouvrent leur Territoire au même instant, le Choc commence. */
export function forcerChoc(m) {
  if (m.c.some((c) => c.kind !== 'sorcier' || c.pv <= 0)) return; m.chocFait = true;
  m.territoire = { k: SORCIER[m.c[1].id].territoire.k };
  lancerChoc(m, 1, 0);
}

/** Le Choc des Territoires : chacun tape (n'importe quel sort) ; le plus rapide gagne. */
function choc(m, k) {
  const tr = m.territoire;
  tr.t += 1;
  const force = tr.force === 0 || tr.force === 1 ? tr.force : -1;   // Cinéma : le scénario décide
  for (let e = 0; e < 2; e++) {
    const c = m.c[e];
    if (force >= 0) { if (tr.t % (e === force ? 4 : 5) === 0) tr.appuis[e] += 1; }
    else if ((k[e] & T.J) & ~c.prec) tr.appuis[e] += 1;
  }
  if (tr.t < TERRITOIRE.choc) return;
  let g;
  if (force >= 0) g = force;
  else if (tr.appuis[0] !== tr.appuis[1]) g = tr.appuis[0] > tr.appuis[1] ? 0 : 1;
  else g = m.c[0].pv / m.c[0].pvMax >= m.c[1].pv / m.c[1].pvMax ? tr.a : tr.b;
  // Seul le gagnant ouvre son Territoire : celui du perdant se brise, il reste sonné un moment.
  for (const c of m.c) { c.jauge = 0; c.action = null; c.bataT = 0; }
  const gagnant = m.c[g], perdant = m.c[1 - g], kg = cleTerritoire(gagnant);
  perdant.etourdi = Math.max(perdant.etourdi, BATAILLE.etourdi);
  gagnant.stats.territoires += 1;
  m.territoire = { e: g, k: kg, phase: 'dome', t: 0, ticks: 0, gagnee: true };
  m.proj = [];
  ev(m, 'choc-fin', { joueur: g, nom: kg, n: tr.appuis[g], texte: `${tr.appuis[0]}-${tr.appuis[1]}` });
  ev(m, 'sceau-brise', { joueur: perdant.e });
  ev(m, 'territoire', { joueur: g, nom: kg });
}

/** Le Cinéma : le Choc des Territoires de a et b, gagné d'avance par `force` (sans martèlement). Pas d'événement : le scénario le montre. */
export function ouvrirChoc(m, a, b, force) {
  for (const c of m.c) if (c.action && c.action.k === 'signe') c.action = null;
  const ka = cleTerritoire(m.c[0]), kb = cleTerritoire(m.c[1]);
  m.territoire = { phase: 'choc', t: 0, e: a, k: cleTerritoire(m.c[a]), a, b, ka, kb, appuis: [0, 0], force };
  m.proj = [];
}

/** La bataille de Territoires : les deux restent ouverts ; g (le vainqueur du Choc) part avec un peu d'avance. */
export function ouvrirBataille(m, g = 0, em = null) {
  const ka = cleTerritoire(m.c[0]), kb = cleTerritoire(m.c[1]);
  m.territoire = { phase: 'bataille', t: 0, e: g, k: g === 0 ? ka : kb, ka, kb, em: em ?? 0.5 + (g === 0 ? 1 : -1) * BATAILLE.depart, ticks: 0 };
  m.proj = [];
  ev(m, 'bataille', { joueur: g, nom: ka, texte: kb });
}

function majBataille(m, tr) {
  tr.t += 1;
  tr.e = tr.em >= 0.5 ? 0 : 1;
  tr.k = tr.e === 0 ? tr.ka : tr.kb;
  let g = -1;
  if (tr.em >= 1) g = 0;
  else if (tr.em <= 0) g = 1;
  else if (tr.t >= BATAILLE.duree) g = tr.em !== 0.5 ? (tr.em > 0.5 ? 0 : 1) : (m.c[0].pv / m.c[0].pvMax >= m.c[1].pv / m.c[1].pvMax ? 0 : 1);
  if (g < 0) return;
  const gagnant = m.c[g], perdant = m.c[1 - g];
  const kg = g === 0 ? tr.ka : tr.kb, kp = g === 0 ? tr.kb : tr.ka;
  for (const c of m.c) { c.jauge = 0; c.action = null; }
  perdant.etourdi = Math.max(perdant.etourdi, BATAILLE.etourdi);
  gagnant.stats.territoires += 1;
  m.territoire = { e: g, k: kg, phase: 'actif', t: 0, ticks: 0, gagnee: true };
  ev(m, 'bataille-fin', { joueur: g, nom: kg, texte: kp, x: perdant.x, y: perdant.y });
  ev(m, 'territoire-actif', { joueur: g, nom: kg });
}

function majTerritoire(m) {
  const tr = m.territoire;
  if (!tr) return;
  if (tr.phase === 'bataille') { majBataille(m, tr); return; }
  const c = m.c[tr.e];
  if (tr.phase === 'signe') {
    tr.t += 1;
    if (tr.t >= TERRITOIRE.signe) {
      tr.phase = 'dome';
      tr.t = 0;
      c.action = null;
      c.jauge = 0;
      c.stats.territoires += 1;
      m.proj = [];
      ev(m, 'territoire', { joueur: tr.e, nom: tr.k });
    }
    return;
  }
  if (tr.phase !== 'actif') return;
  tr.t += 1;
  const v = m.c[1 - tr.e];
  if (vivant(v)) {
    if (tr.k === 'forge' && tr.t % 30 === 0) {
      v.pv = Math.max(0, v.pv - 1.5);
      c.stats.degats += 1.5;
      ev(m, 'brule', { joueur: v.e, x: v.x, y: v.y });
      if (v.pv <= 0) ko(m, v, c);
    }
    if (tr.k === 'puits') {
      // L'adversaire glisse vers Isaure, comme vers un astre.
      const dx = c.x - v.x, dy = c.y - v.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1.6) { v.x += (dx / d) * PASSIFS.puits.attire / FPS; v.y += (dy / d) * PASSIFS.puits.attire / FPS; }
    }
    if (tr.k === 'epees' && tr.t % PASSIFS.epees.toutes === 20) {
      // Une épée tombe du ciel, un peu devant l'adversaire (on l'évite en changeant de direction).
      const E = PASSIFS.epees;
      const x = v.x + v.vx * E.avance, y = v.y + v.vy * E.avance;
      const p = { id: nouvelId(m), k: 'epee', e: c.e, x, y, z: E.hauteur, vx: 0, vy: 0, vz: -E.v, dg: E.dg * multSort(c), r: 0.45, v: E.v, guide: 0, chute: true, ex: 0, vie: 60, charge: 0, lent: 0, lentK: 0, etourdi: 16, kb: 2, rebonds: 0, renvoye: false, reflet: false };
      m.proj.push(p);
      ev(m, 'tir', { joueur: c.e, nom: 'epee', n: p.id, x, y, z: E.hauteur, texte: 'ciel' });
    }
    if (tr.k === 'atelier') {
      // L'adversaire se fige peu à peu dans la glaise.
      const A = PASSIFS.atelier;
      v.lent = Math.max(v.lent, 4);
      v.lentK = Math.max(v.lentK, A.lentMin + (A.lentMax - A.lentMin) * Math.min(1, tr.t / TERRITOIRE.duree));
    }
    if (tr.k === 'clepsydre') {
      // Le temps de l'adversaire s'écoule au ralenti.
      v.lent = Math.max(v.lent, 4);
      v.lentK = Math.max(v.lentK, PASSIFS.clepsydre.lentK);
    }
    if (tr.k === 'jardin') {
      const J = PASSIFS.jardin;
      c.pv = Math.min(c.pvMax, c.pv + J.soin / FPS);
      if (tr.t % J.toutes === 20) {
        // Une ronce pousse un peu devant lui (on la voit sortir de terre) : il a `delai` images pour s'écarter.
        tr.ronce = { x: v.x + v.vx * J.avance, y: v.y + v.vy * J.avance, t: J.delai };
        ev(m, 'ronce', { joueur: c.e, x: tr.ronce.x, y: tr.ronce.y, texte: 'pousse' });
      }
      if (tr.ronce && --tr.ronce.t <= 0) {
        const r = tr.ronce; tr.ronce = null;
        ev(m, 'ronce', { joueur: c.e, x: r.x, y: r.y, texte: 'jaillit' });
        if (dist2(v.x, v.y, r.x, r.y) < J.rayon && v.z < 0.8) toucher(m, c, v, J.dg * multSort(c), { type: 'ronce', lent: J.pris, lentK: J.lentK, kbz: 5, etourdi: 12 });
      }
    }
    if (tr.k === 'meute' && tr.t % PASSIFS.meute.toutes === 30) {
      // Un loup-esprit sort de la nuit, au bord, et file vers l'adversaire.
      const M = PASSIFS.meute;
      let dx = hasard(m) - 0.5, dy = hasard(m) - 0.5; const L = Math.sqrt(dx * dx + dy * dy) || 1; dx /= L; dy /= L;
      let x = v.x + dx * M.distance, y = v.y + dy * M.distance;
      const D0 = Math.sqrt(x * x + y * y), lim = m.R - 1;
      if (D0 > lim) { x *= lim / D0; y *= lim / D0; }
      const tx = v.x - x, ty = v.y - y, T2 = Math.sqrt(tx * tx + ty * ty) || 1;
      const p = { id: nouvelId(m), k: 'loup', e: c.e, x, y, z: 0.7, vx: (tx / T2) * M.v, vy: (ty / T2) * M.v, vz: 0, dg: M.dg * multSort(c), r: 0.4, v: M.v, guide: M.guide, ex: 0, vie: 90, charge: 0, lent: 0, lentK: 0, etourdi: 14, kb: 5, rebonds: 0, renvoye: false, reflet: false };
      m.proj.push(p);
      ev(m, 'tir', { joueur: c.e, nom: 'loup', n: p.id, x, y, z: 0.7, texte: 'meute' });
    }
    const rt = REGLES_T[tr.k];
    if (rt) regleTerritoire(m, tr, c, v, rt);
    if (tr.k === 'encre' && tr.t % 80 === 40) {
      const mi = { id: nouvelId(m), e: c.e, x: v.x + (hasard(m) - 0.5) * 1.2, y: v.y + (hasard(m) - 0.5) * 1.2, arme: 30, vie: 400, dg: 10 };
      m.mines.push(mi);
      ev(m, 'mine', { joueur: c.e, n: mi.id, x: mi.x, y: mi.y, texte: 'encre' });
    }
  }
  // (Au Cinéma, m.terrScenario : un Territoire ne s'use pas, il tient jusqu'à ce que le scénario le referme ou qu'un autre le recouvre.)
  if (m.territoire && !m.terrScenario && tr.t >= (m.c[tr.e]?.dureeT || sorcierDe(m.c[tr.e])?.territoire.duree || TERRITOIRE.duree)) { m.territoire = null; ev(m, 'territoire-fin', { joueur: tr.e, nom: tr.k }); }
}

/** Les Territoires faits de briques communes (REGLES_T) : une image de leur règle. */
function regleTerritoire(m, tr, c, v, rt) {
  if (rt.lentK) { v.lent = Math.max(v.lent, 4); v.lentK = Math.max(v.lentK, rt.lentK); }
  if (rt.soin) c.pv = Math.min(c.pvMax, c.pv + rt.soin / FPS);
  if (rt.attire) {
    const dx = c.x - v.x, dy = c.y - v.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1.6) {
      v.x += (dx / d) * rt.attire / FPS; v.y += (dy / d) * rt.attire / FPS;
      const D = Math.sqrt(v.x * v.x + v.y * v.y), lim = m.R - v.r - 0.1;
      if (D > lim) { v.x *= lim / D; v.y *= lim / D; }
    }
  }
  if (rt.brule && tr.t % rt.brule.toutes === 0) {
    const dg = rt.brule.dg;
    v.pv = Math.max(0, v.pv - dg);
    c.stats.degats += dg;
    ev(m, 'brule', { joueur: v.e, x: v.x, y: v.y, texte: tr.k });
    if (v.pv <= 0) { ko(m, v, c); return; }
  }
  if (rt.piege && tr.t % rt.piege.toutes === 40) {
    const mi = { id: nouvelId(m), e: c.e, x: v.x + (hasard(m) - 0.5) * 1.2, y: v.y + (hasard(m) - 0.5) * 1.2, arme: 30, vie: 400, dg: rt.piege.dg * multSort(c), look: rt.piege.look };
    m.mines.push(mi);
    ev(m, 'mine', { joueur: c.e, n: mi.id, nom: rt.piege.look, x: mi.x, y: mi.y, texte: rt.piege.look });
  }
  const P = rt.pluie;
  if (P && tr.t % P.toutes === 25) {
    let p;
    if (P.bord) {
      // Elle sort du bord, à 9 m de l'adversaire, et file vers lui.
      let dx = hasard(m) - 0.5, dy = hasard(m) - 0.5; const L = Math.sqrt(dx * dx + dy * dy) || 1; dx /= L; dy /= L;
      let x = v.x + dx * 9, y = v.y + dy * 9;
      const D0 = Math.sqrt(x * x + y * y), lim = m.R - 1;
      if (D0 > lim) { x *= lim / D0; y *= lim / D0; }
      const tx = v.x - x, ty = v.y - y, T2 = Math.sqrt(tx * tx + ty * ty) || 1;
      p = { x, y, z: 0.9, vx: (tx / T2) * P.v, vy: (ty / T2) * P.v, vz: 0, guide: P.guide || 0, vie: 90 };
    } else {
      // Elle tombe du ciel, un peu devant l'adversaire.
      p = { x: v.x + v.vx * 0.35, y: v.y + v.vy * 0.35, z: 9, vx: 0, vy: 0, vz: -P.v, guide: 0, chute: true, vie: 60 };
    }
    Object.assign(p, { id: nouvelId(m), k: P.look, e: c.e, dg: P.dg * multSort(c), r: P.r || 0.35, v: P.v, ex: 0, charge: 0, lent: P.lent || 0, lentK: P.lentK || 0, etourdi: P.etourdi || 0, kb: P.kb || 0, rebonds: 0, renvoye: false, reflet: false });
    m.proj.push(p);
    ev(m, 'tir', { joueur: c.e, nom: P.look, n: p.id, x: p.x, y: p.y, z: p.z, texte: tr.k });
  }
}

/* ------------------------------------------------------------------ */
/* Le mannequin du bac à sable                                          */
/* ------------------------------------------------------------------ */

function mannequin(m, c) {
  // Il se relève avec relever().
}

/* ------------------------------------------------------------------ */
/* Le boss                                                              */
/* ------------------------------------------------------------------ */

const ATTAQUES = {
  poing: { armer: 48, fin: 40 },
  onde: { armer: 40, fin: 34 },
  rocher: { armer: 34, fin: 26 },
  pluie: { armer: 30, fin: 30 },
  charge: { armer: 40, fin: 40 },
  rugir: { armer: 60, fin: 10 },
  fouet: { armer: 36, fin: 30 },
  perles: { armer: 32, fin: 30 },
  foudre: { armer: 34, fin: 34 },
  aspire: { armer: 30, fin: 80 },
  plonge: { armer: 54, fin: 40 },
};

/** Les éventails de perles : des rotations toutes faites (cos, sin), pas de trigonométrie dans le moteur. */
const EVENTAIL = [[1, 0], [0.9394, 0.3429], [0.9394, -0.3429], [0.7648, 0.6442], [0.7648, -0.6442]];

function boss(m, b) {
  if (!vivant(b)) return;
  const p = m.c[0];
  const W = DIFFICULTES[b.diff].W / (1 + (b.phaseB - 1) * 0.22);
  const ralenti = b.lent > 0 ? 1 - b.lentK * 0.5 : 1;
  const victime = subit(m, b);
  // Les phases : il accélère quand sa vie baisse.
  const ph = b.pv / b.pvMax <= 0.33 ? 3 : b.pv / b.pvMax <= 0.66 ? 2 : 1;
  if (ph > b.phaseB) {
    b.phaseB = ph;
    b.action = { k: 'rugir', t: 0, armer: ATTAQUES.rugir.armer, fin: ATTAQUES.rugir.fin };
    ev(m, 'phase', { n: ph, x: b.x, y: b.y });
    return;
  }
  if (b.etourdi > 0) { b.action = null; return; }
  const d = dist2(b.x, b.y, p.x, p.y);
  const a = b.action;
  if (!a) {
    // Marcher vers le sorcier.
    const v = BOSS[b.id].vitesse * (1 + (b.phaseB - 1) * 0.25) * ralenti * (victime === 'lac' ? 0.6 : 1);
    if (d > 5) { b.vx = b.fx * v; b.vy = b.fy * v; } else { b.vx *= 0.8; b.vy *= 0.8; }
    if (b.attente > 0) { b.attente -= ralenti; return; }
    const k = deciderBoss(m, b, d);
    const A = ATTAQUES[k];
    b.action = { k, t: 0, armer: Math.round(A.armer * W / ralenti), fin: A.fin, n: 0 };
    if (k === 'charge') { b.action.dx = b.fx; b.action.dy = b.fy; }
    if (k === 'plonge') {
      // Elle s'élève, un cercle marque où elle va retomber : là où est le sorcier.
      const L = Math.sqrt(p.x * p.x + p.y * p.y), lim = m.R - b.r - 0.5, s = L > lim ? lim / L : 1;
      b.action.cx = p.x * s; b.action.cy = p.y * s;
      m.runes.push({ id: nouvelId(m), x: b.action.cx, y: b.action.cy, r: 3, t: b.action.armer, dg: 0, genre: 'plonge' });
    }
    ev(m, 'boss-arme', { nom: k, x: b.x, y: b.y });
    return;
  }
  a.t += 1;
  b.vx *= 0.8; b.vy *= 0.8;
  const coup = a.t === a.armer;
  switch (a.k) {
    case 'poing':
      if (coup) {
        const px = b.x + b.fx * 2.4, py = b.y + b.fy * 2.4;
        ev(m, 'boss-poing', { x: px, y: py });
        if (dist2(px, py, p.x, p.y) < 3 + p.r && p.z < 3) {
          const dx = p.x - b.x, dy = p.y - b.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
          toucher(m, b, p, 18, { type: 'boss', kbx: (dx / L) * 9, kby: (dy / L) * 9, kbz: 5, etourdi: 22, parable: true });
        }
        for (const ob of m.decor) if (ob.pv > 0 && dist2(px, py, ob.x, ob.y) < 3 + ob.r) abimerDecor(m, ob, 60, 1);
      }
      break;
    case 'onde':
    case 'rugir':
      if (coup || (a.k === 'onde' && b.phaseB >= 3 && a.t === a.armer + 24)) {
        m.ondes.push({ id: nouvelId(m), e: 1, x: b.x, y: b.y, r: b.r, v: 10 + b.phaseB, dg: 14, touche: false });
        ev(m, 'onde', { x: b.x, y: b.y });
      }
      break;
    case 'rocher':
      if (coup || (b.phaseB >= 2 && a.t === a.armer + 22)) projectile(m, b, ROCHER_BOSS, 1);
      break;
    case 'fouet':
      // Un fouet de tentacules au ras du sol, devant elle : on le saute. Phase III : un revers.
      if (coup || (b.phaseB >= 3 && a.t === a.armer + 16)) {
        ev(m, 'boss-fouet', { x: b.x, y: b.y, n: a.t === a.armer ? 1 : 2 });
        const dx = p.x - b.x, dy = p.y - b.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
        if (L < 5 + p.r && (dx * b.fx + dy * b.fy) / L > -0.3 && p.z < 0.8) {
          toucher(m, b, p, 16, { type: 'boss', kbx: (dx / L) * 10, kby: (dy / L) * 10, kbz: 4, etourdi: 20, parable: true });
        }
        for (const ob of m.decor) if (ob.pv > 0 && dist2(b.x, b.y, ob.x, ob.y) < 5 + ob.r) abimerDecor(m, ob, 30, 1);
      }
      break;
    case 'perles':
      // Un éventail de perles d'orage qui suivent : on les renvoie au bouclier.
      if (coup || (b.phaseB >= 3 && a.t === a.armer + 18)) {
        const n = b.phaseB >= 2 ? 5 : 3, fx = b.fx, fy = b.fy;
        for (let i = 0; i < n; i++) {
          const [co, si] = EVENTAIL[i];
          b.fx = fx * co - fy * si; b.fy = fx * si + fy * co;
          projectile(m, b, PERLE_BOSS, 0);
        }
        b.fx = fx; b.fy = fy;
        ev(m, 'boss-perles', { x: b.x, y: b.y, n });
      }
      break;
    case 'foudre':
      // La foudre tombe en ligne, d'elle vers le sorcier et au-delà ; phase III : un cercle autour de lui.
      if (coup) {
        const dx = p.x - b.x, dy = p.y - b.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
        for (let i = 1; i <= 7; i++) {
          const x = b.x + (dx / L) * (b.r + i * 2.2), y = b.y + (dy / L) * (b.r + i * 2.2);
          if (x * x + y * y > (m.R - 0.5) * (m.R - 0.5)) break;
          m.runes.push({ id: nouvelId(m), x, y, r: 1.5, t: Math.round(36 * W) + i * 5, dg: 14, genre: 'foudre' });
        }
        if (b.phaseB >= 3) for (const [ox, oy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) m.runes.push({ id: nouvelId(m), x: p.x + ox, y: p.y + oy, r: 1.5, t: Math.round(60 * W), dg: 14, genre: 'foudre' });
        ev(m, 'pluie', { n: 7, genre: 'foudre' });
      }
      break;
    case 'aspire':
      // Elle aspire le sorcier vers elle, puis tout éclate autour d'elle : s'éloigner ou esquiver au bon moment.
      if (a.t > a.armer && a.t < a.armer + 60 && vivant(p)) {
        const dx = b.x - p.x, dy = b.y - p.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
        if (L > b.r + p.r + 0.5) { p.x += (dx / L) * (3 + b.phaseB * 0.6) / FPS; p.y += (dy / L) * (3 + b.phaseB * 0.6) / FPS; }
        if (a.t === a.armer + 1) ev(m, 'boss-aspire', { x: b.x, y: b.y });
      }
      if (a.t === a.armer + 60) {
        ev(m, 'boss-eclate', { x: b.x, y: b.y });
        const dx = p.x - b.x, dy = p.y - b.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
        if (L < 5.5 + p.r) toucher(m, b, p, 24, { type: 'boss', kbx: (dx / L) * 12, kby: (dy / L) * 12, kbz: 6, etourdi: 26 });
        for (const ob of m.decor) if (ob.pv > 0 && dist2(b.x, b.y, ob.x, ob.y) < 5.5 + ob.r) abimerDecor(m, ob, 50, 1);
      }
      break;
    case 'plonge':
      if (coup) {
        b.x = a.cx; b.y = a.cy; b.vx = 0; b.vy = 0;
        ev(m, 'boss-plonge', { x: b.x, y: b.y });
        const dx = p.x - b.x, dy = p.y - b.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
        if (L < 3 + p.r && p.z < 2) toucher(m, b, p, 24, { type: 'boss', kbx: (dx / L) * 11, kby: (dy / L) * 11, kbz: 6, etourdi: 26 });
        m.ondes.push({ id: nouvelId(m), e: 1, x: b.x, y: b.y, r: 3, v: 11, dg: 10, touche: false, portee: 12 });
        for (const ob of m.decor) if (ob.pv > 0 && dist2(b.x, b.y, ob.x, ob.y) < 3 + ob.r) abimerDecor(m, ob, 60, 1);
      }
      break;
    case 'pluie':
      if (coup) {
        const n = 3 + b.phaseB;
        for (let i = 0; i < n; i++) {
          const x = i === 0 ? p.x : (hasard(m) - 0.5) * m.R * 1.4, y = i === 0 ? p.y : (hasard(m) - 0.5) * m.R * 1.4;
          m.runes.push({ id: nouvelId(m), x, y, r: 2.2, t: Math.round(70 * W) + i * 6, dg: 16 });
        }
        ev(m, 'pluie', { n });
      }
      break;
    case 'charge':
      if (a.t > a.armer) {
        b.vx = a.dx * 16; b.vy = a.dy * 16;
        if (!a.touche && dist2(b.x, b.y, p.x, p.y) < b.r + p.r + 0.3 && p.z < 3) {
          a.touche = true;
          toucher(m, b, p, 22, { type: 'boss', kbx: a.dx * 12, kby: a.dy * 12, kbz: 6, etourdi: 26, parable: true });
        }
        const bord = Math.sqrt(b.x * b.x + b.y * b.y) > m.R - b.r - 0.3;
        if (bord || a.t > a.armer + 60) {
          b.action = null;
          b.vx = 0; b.vy = 0;
          b.etourdi = 40;
          b.attente = Math.round(30 * W);
          ev(m, 'boss-mur', { x: b.x, y: b.y });
        }
        return;
      }
      break;
    default:
  }
  if (a.t >= a.armer + a.fin + (a.k === 'onde' && b.phaseB >= 3 ? 24 : 0) + (a.k === 'rocher' && b.phaseB >= 2 ? 22 : 0) + ((a.k === 'fouet' || a.k === 'perles') && b.phaseB >= 3 ? 18 : 0)) {
    b.action = null;
    b.attente = Math.round((50 - b.phaseB * 8) * W);
  }
}

/** Les ondes au sol (le séisme de Tobias, celles du boss) : on les saute. */
function majOndes(m) {
  if (!m.ondes.length) return;
  for (const o of m.ondes) {
    o.r += o.v / FPS;
    const src = m.c[o.e ?? 1];
    for (const p of m.c.length === 2 ? [m.c[1 - (o.e ?? 1)]] : m.c.filter((x) => !allie(m, x, o.e ?? 1))) {
    o.deja ??= [];
    if (!o.touche && !o.deja.includes(p.e) && vivant(p) && p.z < 0.35 && Math.abs(dist2(o.x, o.y, p.x, p.y) - o.r) < 0.7) {
      if (m.c.length === 2) o.touche = true; else o.deja.push(p.e);
      const dx = p.x - o.x, dy = p.y - o.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
      toucher(m, src, p, o.dg, { type: src.kind === 'boss' ? 'boss' : 'onde', kbx: (dx / L) * 7, kby: (dy / L) * 7, kbz: o.kbz ?? 6, etourdi: o.etourdi ?? 18, interrompt: true });
    }
    }
    for (const ob of m.decor) if (ob.pv > 0 && Math.abs(dist2(o.x, o.y, ob.x, ob.y) - o.r) < 0.5) abimerDecor(m, ob, 3, o.e ?? 1);
  }
  m.ondes = m.ondes.filter((o) => o.r < Math.min(o.portee ?? 99, m.R + 1));
}

function majBossObjets(m) {
  if (m.mode !== 'boss') return;
  const p = m.c[0], b = m.c[1];
  const garder = [];
  for (const r of m.runes) {
    r.t -= 1;
    if (r.t > 0) { garder.push(r); continue; }
    ev(m, 'rune-boom', { n: r.id, x: r.x, y: r.y, genre: r.genre || '' });
    if (r.dg > 0 && vivant(p) && dist2(r.x, r.y, p.x, p.y) < r.r + p.r && p.z < 2) toucher(m, b, p, r.dg, { type: 'boss', kbz: 6, etourdi: 16 });
    if (r.dg > 0) for (const ob of m.decor) if (ob.pv > 0 && dist2(r.x, r.y, ob.x, ob.y) < r.r + ob.r) abimerDecor(m, ob, 30, 1);
  }
  m.runes = garder;
}

/* ------------------------------------------------------------------ */
/* Outils                                                               */
/* ------------------------------------------------------------------ */

/** Le temps restant (duel) ou écoulé (boss), en texte. */
export function chronoTexte(m) {
  if (m.mode === 'bac') return '∞';
  if (m.mode === 'boss') return tempsTexte(m.chrono);
  return String(Math.max(0, Math.ceil((m.duree - m.chrono) / FPS)));
}
export const tempsTexte = (f) => {
  const s = f / FPS;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s * 10) % 10))}`;
};

/** L'empreinte d'un combat : de quoi voir si deux appareils jouent toujours la même chose. */
export function empreinte(m) {
  let h = m.f | 0;
  const mix = (v) => { h = (Math.imul(h, 31) + (v | 0)) | 0; };
  for (const v of [m.alea, m.manche, m.chrono, m.proj.length, m.murs.length, m.mines.length]) mix(v);
  for (const c of m.c) for (const v of [c.x, c.y, c.z, c.pv, c.jauge, c.ulti || 0]) mix(Math.round(v * 100));
  return String(h >>> 0);
}

/** Joue un combat entier sans humain (pour les tests et l'équilibrage). */
export function simuler(opts) {
  const m = creerCombat({ ...opts, controles: ['ia', 'ia'] });
  let garde = 0;
  while (m.phase !== 'fin' && garde++ < 200000) pas(m, [0, 0]);
  return m;
}

/** Au bac à sable, celui qui tombe (sorcier ou mannequin) se relève 1,5 s plus tard à sa place de départ. */
/** Une chute (Cinéma) : à terre, intouchable, il se relèvera sur place. */
export function mettreATerre(m, c) {
  if (c.action?.k === 'signe') briserSigne(m, c);
  Object.assign(c, { pv: 0, releve: CHUTE.releve, iframe: CHUTE.releve + 45, action: null, salve: null });
}

function relever(m, c) {
  if (!(c.pv <= 0 && c.releve > 0 && --c.releve === 0)) return;
  if (m.mode !== 'bac') { Object.assign(c, { pv: c.pvMax * CHUTE.pv, etourdi: 0, iframe: 45 }); ev(m, 'releve', { joueur: c.e }); return; }
  Object.assign(c, { pv: c.pvMax, x: 0, y: c.e === 0 ? -7 : 7, z: 0, vx: 0, vy: 0, vz: 0, action: null, etourdi: 0, lent: 0, saigne: null, iframe: 60 });
  ev(m, 'releve', { joueur: c.e });
}

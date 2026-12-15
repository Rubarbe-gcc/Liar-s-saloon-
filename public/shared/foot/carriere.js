/**
 * PETIT PONT — la Carrière : on devient l'entraîneur d'un club, saison après
 * saison.
 *
 *  - Chaque saison : le Championnat (les 16 clubs, aller simple = 15 journées
 *    ou aller-retour = 30) et la Coupe (16 clubs, élimination directe, tirs au
 *    but), dont les tours tombent entre deux journées (`COUPE_APRES`).
 *  - Le joueur joue ses matchs (ou les simule) ; les autres sont simulés vite
 *    (`rapide` : des buts tirés d'après la force des deux équipes, buteurs et
 *    passeurs compris, pour les statistiques).
 *  - L'argent (en milliers d'euros) : chaque match rapporte (`GAINS`), la
 *    place finale et la Coupe aussi, la direction verse une dotation. On le
 *    dépense pour entraîner un joueur (+2 à une note, deux fois par saison et
 *    par joueur) ou, entre deux saisons, pour recruter (le mercato : un
 *    joueur d'un autre club prend la place du nôtre au même poste, le nôtre
 *    part chez lui).
 *  - Chaque joueur a ses notes, son âge et un potentiel : les jeunes
 *    progressent, les anciens baissent, puis prennent leur retraite ; un jeune
 *    du centre de formation les remplace.
 *  - La direction fixe un objectif (une place au classement) d'après la force
 *    du club. Sa confiance monte ou baisse au bilan ; trop basse, l'entraîneur
 *    est renvoyé et choisit un club parmi ceux qui le veulent. Une bonne
 *    saison attire les offres de clubs plus forts.
 *
 * Les clubs de la Carrière sont des copies (`car-<id>`) prêtées au moteur
 * (`preter`) : les modes habituels gardent les équipes d'origine.
 * Tout tient dans un objet JSON (gardé sur l'appareil). Déterministe : même
 * graine, mêmes choix, même carrière.
 *
 * Module partagé, sans DOM.
 */

import { EQUIPES, EQUIPE, POSTES, MOD_POSTE, notesJoueur } from './equipes.js';
import { PRENOMS, NOMS } from './clubs.js';
import { creerStats, cumuler, hommeDuMatch, PERF } from './stats.js';

export const FORMATS = { simple: 'Aller simple (15 journées)', retour: 'Aller-retour (30 journées)' };
/** Les tours de Coupe se jouent après ces journées (nombre de journées déjà jouées). */
export const COUPE_APRES = { simple: [3, 7, 11, 14], retour: [6, 14, 22, 28] };
export const TOURS_COUPE = ['Huitièmes de finale', 'Quarts de finale', 'Demi-finales', 'Finale'];
export const GAINS = { victoire: 60, nul: 25, defaite: 10 };
/** La prime de la Coupe : par tour gagné (le dernier = la Coupe soulevée). */
export const PRIME_COUPE = [40, 70, 120, 300];
export const prime = (rang) => (17 - rang) * 40;
export const ENTRAINEMENTS_MAX = 2;
export const TRANSFERTS_MAX = 2;
export const ANNEE_DEPART = 2027;
const NOTES = ['vitesse', 'tir', 'passe', 'defense', 'gardien'];

/* ------------------------------------------------------------------ */
/* Le hasard (dans l'état, pour rester déterministe)                    */
/* ------------------------------------------------------------------ */

function hasard(c) {
  let s = c.alea >>> 0;
  s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
  s = (s ^ (s >>> 13)) >>> 0;
  c.alea = s || 1;
  return s / 4294967296;
}
const entre = (c, a, b) => a + Math.floor(hasard(c) * (b - a + 1));
const piocher = (c, l) => l[Math.floor(hasard(c) * l.length)];
function melanger(c, liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(hasard(c) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
/** Une loi de Poisson (le nombre de buts). */
function poisson(c, lambda) {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k += 1; p *= hasard(c); } while (p > L && k < 30);
  return k - 1;
}

/* ------------------------------------------------------------------ */
/* Les joueurs et les clubs                                             */
/* ------------------------------------------------------------------ */

/** La note d'un joueur à son poste (ce que l'on affiche, et ce qui compte pour sa valeur). */
export function noteJoueur(p, i) {
  const n = p.notes;
  const poste = POSTES[i];
  const v = poste === 'G' ? 0.7 * n.gardien + 0.15 * n.passe + 0.15 * n.vitesse
    : poste === 'D' ? 0.5 * n.defense + 0.25 * n.vitesse + 0.25 * n.passe
      : poste === 'M' ? 0.35 * n.passe + 0.25 * n.vitesse + 0.2 * n.tir + 0.2 * n.defense
        : 0.45 * n.tir + 0.3 * n.vitesse + 0.25 * n.passe;
  return Math.round(v);
}
/** La force d'un club : la moyenne de ses cinq joueurs à leur poste. */
export const force = (club) => Math.round(club.joueurs.reduce((s, p, i) => s + noteJoueur(p, i), 0) / club.joueurs.length);

/** Ce que vaut un joueur sur le marché (en milliers d'euros). */
export function valeur(p, i) {
  const n = Math.max(0, noteJoueur(p, i) - 55);
  const age = p.age <= 23 ? 1.3 : p.age <= 29 ? 1 : p.age <= 32 ? 0.7 : 0.4;
  return Math.max(20, Math.round((n * n * 0.6 * age) / 5) * 5);
}
/** Le prix d'un entraînement (+2) d'une note. */
export const prixEntrainement = (note) => Math.round(15 + Math.max(0, note - 50) ** 2 / 12);

/** Les notes de l'équipe (pour l'affichage) d'après celles des joueurs. */
function majNotesClub(club) {
  for (const k of NOTES) {
    if (k === 'gardien') { club.notes.gardien = club.joueurs[0].notes.gardien; continue; }
    let s = 0;
    club.joueurs.forEach((p, i) => { s += p.notes[k] - (MOD_POSTE[POSTES[i]][k] || 0) - (p.vedette === k ? 7 : 0); });
    club.notes[k] = Math.round(s / club.joueurs.length);
  }
}

function nouveauJoueur(c, club, i, age) {
  const base = force(club) - entre(c, 6, 12);
  const n = {};
  for (const k of NOTES) n[k] = base + entre(c, -4, 4);
  for (const [k, v] of Object.entries(MOD_POSTE[POSTES[i]])) n[k] += v;
  if (i === 0) n.gardien = base + entre(c, 0, 6); else n.gardien = 40 + entre(c, 0, 10);
  const pris = new Set(club.joueurs.map((p) => p.numero));
  let numero = entre(c, 12, 39);
  while (pris.has(numero)) numero += 1;
  return { nom: `${piocher(c, PRENOMS)} ${piocher(c, NOMS)}`, numero, vedette: null, age, pot: entre(c, 6, 18), notes: n, jeune: true };
}

/** Une copie du club d'origine, avec des joueurs qui ont leurs propres notes, un âge et un potentiel. */
function copierClub(c, eq) {
  const club = JSON.parse(JSON.stringify(eq));
  club.origine = eq.id;
  club.id = `car-${eq.id}`;
  club.joueurs = eq.joueurs.map((j, i) => {
    const age = j.vedette ? entre(c, 23, 29) : i === 0 ? entre(c, 23, 33) : entre(c, 19, 32);
    return { nom: j.nom, numero: j.numero, vedette: j.vedette, age, pot: age <= 23 ? entre(c, 4, 14) : age <= 26 ? entre(c, 1, 6) : 0, notes: notesJoueur(eq, i) };
  });
  majNotesClub(club);
  return club;
}

/** Rend les clubs de la Carrière connus du moteur (à refaire après avoir relu une carrière gardée). */
export function preter(c) {
  for (const club of Object.values(c.clubs)) EQUIPE[club.id] = club;
  return c;
}
export const restaurer = (c) => (c && c.v === 1 ? preter(c) : null);
export const club = (c, id = c.moi) => c.clubs[id];
export const monClub = (c) => c.clubs[c.moi];

/* ------------------------------------------------------------------ */
/* Le début                                                             */
/* ------------------------------------------------------------------ */

/** Ce que la direction donne en début de saison (plus le club est fort, plus il est riche). */
const dotation = (cl) => Math.max(150, Math.round((250 + (force(cl) - 72) * 35) / 10) * 10);

/**
 * @param {{ moi: string, graine?: number, niveau?: number, minutes?: number, format?: 'simple'|'retour', stade?: string }} o
 *   moi : l'id d'un club d'origine (equipes.js)
 */
export function creerCarriere({ moi, graine = 1, niveau = 1, minutes = 3, format = 'simple', stade = 'chaudron' }) {
  const c = { v: 1, graine, alea: (graine >>> 0) || 1, niveau, minutes, format, stade, saison: 0, clubs: {}, moi: `car-${moi}`, budget: 0, confiance: 60, reputation: 30, histoire: [], palmares: [], phase: 'saison', bilan: null, transferts: 0, offres: [], journal: [] };
  for (const eq of EQUIPES) c.clubs[`car-${eq.id}`] = copierClub(c, eq);
  if (!c.clubs[c.moi]) throw new Error(`club inconnu : ${moi}`);
  c.budget = dotation(monClub(c));
  preter(c);
  commencerSaison(c);
  return c;
}

/** Les journées d'un championnat (méthode du cercle), en alternant domicile et extérieur. */
function calendrier(c, ids) {
  const l = melanger(c, ids);
  const n = l.length;
  const tours = [];
  for (let r = 0; r < n - 1; r++) {
    const t = [];
    for (let k = 0; k < n / 2; k++) {
      const a = l[k], b = l[n - 1 - k];
      t.push((r + k) % 2 === 0 ? { a, b, score: null } : { a: b, b: a, score: null });
    }
    tours.push(t);
    l.splice(1, 0, l.pop());
  }
  if (c.format === 'retour') for (const t of tours.slice()) tours.push(t.map((m) => ({ a: m.b, b: m.a, score: null })));
  return tours;
}

/** La place que la direction attend (d'après la force du club parmi les seize). */
export function objectifDe(c, id = c.moi) {
  const f = force(c.clubs[id]);
  const devant = Object.values(c.clubs).filter((x) => x.id !== id && force(x) > f).length;
  const attendu = devant + 1;
  if (attendu === 1) { const second = Math.max(...Object.values(c.clubs).filter((x) => x.id !== id).map(force)); return f - second >= 3 ? 1 : 2; }
  return attendu === 2 ? 3 : Math.min(13, attendu + 2);
}
export const texteObjectif = (o) => (o === 1 ? 'Être champion' : `Finir dans les ${o} premiers`);

function commencerSaison(c) {
  c.saison += 1;
  c.annee = ANNEE_DEPART + c.saison - 1;
  const ids = Object.keys(c.clubs);
  c.journees = calendrier(c, ids);
  c.journee = 0;
  const tirage = melanger(c, ids);
  c.coupe = { tour: 0, tours: [Array.from({ length: 8 }, (_, k) => ({ a: tirage[2 * k], b: tirage[2 * k + 1], score: null, tab: null, v: null }))], vainqueur: null };
  c.objectif = objectifDe(c);
  c.stats = creerStats();
  c.entr = {};
  c.mesMatchs = [];
  c.phase = 'saison';
  c.bilan = null;
  c.transferts = 0;
  c.offres = [];
  c.journal.unshift(`Saison ${c.annee}-${c.annee + 1} : ${texteObjectif(c.objectif).toLowerCase()}.`);
  c.journal.length = Math.min(c.journal.length, 30);
  sauterSansMoi(c);
}

/* ------------------------------------------------------------------ */
/* Le calendrier : ce qui vient                                         */
/* ------------------------------------------------------------------ */

export const nbJournees = (c) => c.journees.length;
const apres = (c) => COUPE_APRES[c.format] || COUPE_APRES.simple;

/** La prochaine étape : une journée de championnat, un tour de Coupe, ou la fin. */
export function etape(c) {
  if (c.phase !== 'saison') return { type: 'fin' };
  if (!c.coupe.vainqueur && c.journee >= apres(c)[c.coupe.tour]) return { type: 'coupe', tour: c.coupe.tour };
  if (c.journee < nbJournees(c)) return { type: 'champ', j: c.journee };
  return { type: 'fin' };
}

/** Le prochain match du joueur : { type, adv, domicile, titre, finale, stade, rencontre }, ou null. */
export function matchDuJoueur(c) {
  const e = etape(c);
  if (e.type === 'fin') return null;
  const liste = e.type === 'champ' ? c.journees[e.j] : c.coupe.tours[e.tour];
  const r = liste.find((x) => x.a === c.moi || x.b === c.moi);
  if (!r) return null;
  const domicile = r.a === c.moi;
  const finale = e.type === 'coupe' && e.tour === 3;
  const autres = ['toit', 'halle', 'plage'].filter((s) => s !== c.stade);
  const stade = finale ? 'chaudron' : domicile ? c.stade : autres[(e.type === 'champ' ? e.j : e.tour + 1) % autres.length];
  const titre = e.type === 'champ' ? `Championnat · journée ${e.j + 1}/${nbJournees(c)}` : `Coupe · ${TOURS_COUPE[e.tour].toLowerCase()}`;
  return { type: e.type, adv: domicile ? r.b : r.a, domicile, titre, finale, stade, tab: e.type === 'coupe', rencontre: r };
}

/* ------------------------------------------------------------------ */
/* Les matchs simulés                                                   */
/* ------------------------------------------------------------------ */

const POIDS_BUT = [0, 0.8, 2, 2, 3.4];
const POIDS_PASSE = [0.2, 1, 2, 2, 1.3];

/** Un match simulé vite : le score d'après la force des deux clubs (avantage à domicile), puis qui a marqué. */
export function rapide(c, a, b, tab = false) {
  const A = c.clubs[a], B = c.clubs[b];
  const ecart = force(A) - force(B) + 1.5;
  const score = [poisson(c, 3.4 * Math.exp(ecart / 30)), poisson(c, 3.4 * Math.exp(-ecart / 30))];
  const res = { score, tab: null, vainqueur: score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -1 };
  if (tab && res.vainqueur < 0) {
    const t = [entre(c, 2, 5), 0];
    t[1] = hasard(c) < 0.5 + (force(B) - force(A)) / 60 ? t[0] + 1 : Math.max(0, t[0] - entre(c, 1, 2));
    if (t[1] === t[0]) t[1] -= 1;
    res.tab = t;
    res.vainqueur = t[0] > t[1] ? 0 : 1;
  }
  res.resume = resumeRapide(c, [a, b], res);
  return res;
}

/** Un résumé du match simulé, au format de stats.js (pour les buteurs et les passeurs de la saison). */
function resumeRapide(c, ids, res) {
  const joueurs = [];
  for (let e = 0; e < 2; e++) for (let i = 0; i < 5; i++) joueurs.push({ id: e * 5 + i, e, i, club: ids[e], buts: 0, passes: 0, arrets: 0, sansEncaisser: 0, perf: 0 });
  const tirer = (e, poids, sauf = -1) => {
    const cl = c.clubs[ids[e]];
    const w = poids.map((p, i) => (i === sauf ? 0 : p * (cl.joueurs[i].notes.tir / 80) ** 2));
    let x = hasard(c) * w.reduce((s, v) => s + v, 0);
    for (let i = 0; i < 5; i++) { x -= w[i]; if (x <= 0) return i; }
    return 4;
  };
  for (let e = 0; e < 2; e++) {
    for (let k = 0; k < res.score[e]; k++) {
      const i = tirer(e, POIDS_BUT);
      joueurs[e * 5 + i].buts += 1;
      if (hasard(c) < 0.65) joueurs[e * 5 + tirer(e, POIDS_PASSE, i)].passes += 1;
    }
    joueurs[e * 5].arrets = entre(c, 1, 5);
    if (res.score[1 - e] === 0) joueurs[e * 5].sansEncaisser = 1;
  }
  for (const p of joueurs) p.perf = p.buts * PERF.but + p.passes * PERF.passe + p.arrets * PERF.arret + p.sansEncaisser * PERF.sansEncaisser;
  const r = { equipes: ids, score: [...res.score], vainqueur: res.vainqueur, joueurs, hdm: -1 };
  r.hdm = hommeDuMatch(r);
  return r;
}

/** Joue (vite) ce qui reste de l'étape, sauf le match du joueur. */
function jouerLesAutres(c, e) {
  const liste = e.type === 'champ' ? c.journees[e.j] : c.coupe.tours[e.tour];
  for (const r of liste) {
    if (r.score || r.a === c.moi || r.b === c.moi) continue;
    const res = rapide(c, r.a, r.b, e.type === 'coupe');
    r.score = res.score;
    if (e.type === 'coupe') { r.tab = res.tab; r.v = res.vainqueur === 0 ? r.a : r.b; }
    cumuler(c.stats, res.resume);
  }
}

/** L'étape est jouée : on passe à la suivante (et la Coupe tire son tour suivant). */
function finirEtape(c, e) {
  if (e.type === 'champ') { c.journee += 1; return; }
  const tour = c.coupe.tours[e.tour];
  if (tour.length === 1) { c.coupe.vainqueur = tour[0].v; c.coupe.tour = 4; return; }
  const v = tour.map((r) => r.v);
  c.coupe.tours.push(Array.from({ length: v.length / 2 }, (_, k) => ({ a: v[2 * k], b: v[2 * k + 1], score: null, tab: null, v: null })));
  c.coupe.tour += 1;
}

/** Les étapes où le joueur n'a pas de match (Coupe perdue) se jouent seules. */
function sauterSansMoi(c) {
  for (let garde = 0; garde < 99; garde++) {
    const e = etape(c);
    if (e.type === 'fin') { if (c.phase === 'saison') finirSaison(c); return; }
    if (matchDuJoueur(c)) return;
    jouerLesAutres(c, e);
    finirEtape(c, e);
  }
}

/**
 * Le match du joueur est fini.
 * @param {{ score: number[], tab?: number[]|null, vainqueur?: number, resume?: object }} res
 *   dans le sens « mon club contre l'adversaire » ; resume : celui du moteur (stats.js), sinon on en invente un
 */
export function enregistrer(c, res) {
  const m = matchDuJoueur(c);
  if (!m) return null;
  const e = etape(c);
  const r = m.rencontre;
  const sw = (x) => (x && !m.domicile ? [x[1], x[0]] : x);
  r.score = sw(res.score);
  let gagne = res.score[0] > res.score[1];
  if (m.tab) {
    r.tab = res.score[0] === res.score[1] ? sw(res.tab) : null;
    gagne = res.vainqueur !== undefined ? res.vainqueur === 0 : res.score[0] > res.score[1] || (!!res.tab && res.tab[0] > res.tab[1]);
    r.v = gagne ? c.moi : m.adv;
  }
  const nul = !m.tab && res.score[0] === res.score[1];
  let gain = m.tab ? (gagne ? PRIME_COUPE[e.tour] : 0) : nul ? GAINS.nul : gagne ? GAINS.victoire : GAINS.defaite;
  c.budget += gain;
  const resume = res.resume || resumeRapide(c, [c.moi, m.adv], { score: res.score, vainqueur: gagne ? 0 : nul ? -1 : 1 });
  cumuler(c.stats, resume);
  c.mesMatchs.push({ titre: m.titre, adv: m.adv, domicile: m.domicile, score: [...res.score], tab: m.tab && r.tab ? sw(r.tab) : null, issue: gagne ? 'v' : nul ? 'n' : 'd', gain });
  if (m.tab && gagne && e.tour === 3) c.journal.unshift(`${c.annee}-${c.annee + 1} : la Coupe est à nous !`);
  jouerLesAutres(c, e);
  finirEtape(c, e);
  sauterSansMoi(c);
  return { gain, gagne, nul };
}

/** Le match du joueur, simulé (le bouton « Simuler »). */
export function simulerMonMatch(c) {
  const m = matchDuJoueur(c);
  if (!m) return null;
  const res = rapide(c, c.moi, m.adv, m.tab);
  return enregistrer(c, { score: res.score, tab: res.tab, vainqueur: res.vainqueur, resume: res.resume });
}

/* ------------------------------------------------------------------ */
/* Le classement                                                        */
/* ------------------------------------------------------------------ */

export function classement(c) {
  const t = {};
  for (const id of Object.keys(c.clubs)) t[id] = { id, j: 0, v: 0, n: 0, d: 0, bp: 0, bc: 0, pts: 0 };
  for (const jr of c.journees) for (const m of jr) {
    if (!m.score) continue;
    const [x, y] = m.score;
    const A = t[m.a], B = t[m.b];
    A.j++; B.j++; A.bp += x; A.bc += y; B.bp += y; B.bc += x;
    if (x > y) { A.v++; B.d++; A.pts += 3; } else if (x < y) { B.v++; A.d++; B.pts += 3; } else { A.n++; B.n++; A.pts++; B.pts++; }
  }
  const l = Object.values(t).map((x) => ({ ...x, diff: x.bp - x.bc }));
  l.sort((a, b) => b.pts - a.pts || b.diff - a.diff || b.bp - a.bp || (a.id < b.id ? -1 : 1));
  l.forEach((x, k) => { x.rang = k + 1; });
  return l;
}
export const monRang = (c) => classement(c).find((x) => x.id === c.moi).rang;

/** Jusqu'où le club est allé en Coupe. */
export function parcoursCoupe(c, id = c.moi) {
  if (c.coupe.vainqueur === id) return 'Vainqueur';
  for (let t = c.coupe.tours.length - 1; t >= 0; t--) {
    const r = c.coupe.tours[t].find((x) => x.a === id || x.b === id);
    if (!r) continue;
    if (!r.v) return `En course (${TOURS_COUPE[t].toLowerCase()})`;
    return t === 3 ? 'Finaliste' : `Éliminé en ${TOURS_COUPE[t].toLowerCase()}`;
  }
  return '—';
}

/* ------------------------------------------------------------------ */
/* Entre les matchs : l'entraînement                                    */
/* ------------------------------------------------------------------ */

export function peutEntrainer(c, i, k) {
  const p = monClub(c).joueurs[i];
  if (!p || !NOTES.includes(k)) return { ok: false, raison: 'inconnu' };
  if ((c.entr[i] || 0) >= ENTRAINEMENTS_MAX) return { ok: false, raison: 'Déjà entraîné deux fois cette saison' };
  if (p.notes[k] >= 99) return { ok: false, raison: 'Déjà au maximum' };
  const prix = prixEntrainement(p.notes[k]);
  if (c.budget < prix) return { ok: false, raison: 'Pas assez d’argent', prix };
  return { ok: true, prix };
}

/** +2 à une note d'un de nos joueurs (contre de l'argent). */
export function entrainer(c, i, k) {
  const v = peutEntrainer(c, i, k);
  if (!v.ok) return v;
  const cl = monClub(c);
  c.budget -= v.prix;
  cl.joueurs[i].notes[k] = Math.min(99, cl.joueurs[i].notes[k] + 2);
  c.entr[i] = (c.entr[i] || 0) + 1;
  majNotesClub(cl);
  return { ok: true, prix: v.prix };
}

/* ------------------------------------------------------------------ */
/* La fin de saison                                                     */
/* ------------------------------------------------------------------ */

/** Un an de plus : les jeunes progressent, les anciens baissent, certains s'arrêtent. */
function vieillir(c, cl, mien, bilan) {
  cl.joueurs.forEach((p, i) => {
    const avant = noteJoueur(p, i);
    p.age += 1;
    let d;
    if (p.age <= 23) d = () => entre(c, 1, 3) + (p.pot > 0 ? 1 : 0);
    else if (p.age <= 27) d = () => entre(c, 0, 2) - (p.pot > 0 ? 0 : 1);
    else if (p.age <= 30) d = () => entre(c, -1, 1);
    else if (p.age <= 32) d = () => entre(c, -2, 0);
    else d = () => entre(c, -3, -1);
    let total = 0;
    for (const k of NOTES) {
      if (k === 'gardien' && i !== 0) continue;
      const x = d();
      p.notes[k] = Math.max(35, Math.min(99, p.notes[k] + x));
      total += x;
    }
    if (p.pot > 0) p.pot = Math.max(0, p.pot - Math.max(1, Math.round(total / 4)));
    const fin = p.age >= 36 || (p.age >= 33 && hasard(c) < (p.age - 32) * 0.3);
    if (fin) {
      const neuf = nouveauJoueur(c, cl, i, entre(c, 17, 19));
      if (mien) bilan.retraites.push({ nom: p.nom, age: p.age, remplace: neuf.nom });
      cl.joueurs[i] = neuf;
    } else if (mien) {
      const apres = noteJoueur(p, i);
      if (apres !== avant) bilan.progres.push({ nom: p.nom, i, avant, apres });
    }
    delete p.jeune;
  });
  majNotesClub(cl);
}

function finirSaison(c) {
  const cl = classement(c);
  const rang = cl.find((x) => x.id === c.moi).rang;
  const coupe = parcoursCoupe(c);
  const atteint = rang <= c.objectif;
  const primeRang = prime(rang);
  c.budget += primeRang;
  const ecart = c.objectif - rang;
  const avant = c.confiance;
  c.confiance = Math.max(0, Math.min(100, c.confiance + (atteint ? 12 + ecart * 3 : Math.max(-30, ecart * 6)) + (coupe === 'Vainqueur' ? 10 : coupe === 'Finaliste' ? 4 : 0)));
  c.reputation = Math.max(0, Math.min(100, c.reputation + (atteint ? 5 + ecart * 2 : ecart * 2) + (rang === 1 ? 10 : 0) + (coupe === 'Vainqueur' ? 8 : 0)));
  const champion = cl[0].id;
  const titres = [];
  if (rang === 1) titres.push('Championnat');
  if (coupe === 'Vainqueur') titres.push('Coupe');
  for (const t of titres) c.palmares.push({ annee: c.annee, titre: t, club: c.moi });
  c.histoire.push({ annee: c.annee, club: c.moi, rang, objectif: c.objectif, coupe, champion, vainqueurCoupe: c.coupe.vainqueur });
  if (rang === 1) c.journal.unshift(`${c.annee}-${c.annee + 1} : CHAMPIONS !`);
  const bilan = { annee: c.annee, rang, objectif: c.objectif, atteint, coupe, prime: primeRang, confiance: [avant, c.confiance], reputation: c.reputation, champion, vainqueurCoupe: c.coupe.vainqueur, titres, retraites: [], progres: [], renvoye: c.confiance < 20 };
  for (const x of Object.values(c.clubs)) vieillir(c, x, x.id === c.moi, bilan);
  c.offres = offres(c, bilan.renvoye);
  if (bilan.renvoye) c.journal.unshift(`${c.annee}-${c.annee + 1} : renvoyé par ${monClub(c).court}.`);
  c.bilan = bilan;
  c.phase = 'mercato';
}

/** Les clubs qui veulent l'entraîneur : plus forts après une bonne saison, plus faibles s'il est renvoyé. */
function offres(c, renvoye) {
  const f = force(monClub(c));
  const autres = Object.values(c.clubs).filter((x) => x.id !== c.moi);
  let l;
  if (renvoye) l = autres.filter((x) => force(x) <= f).sort((a, b) => force(b) - force(a));
  else {
    const seuil = 60 - c.reputation / 2;   // plus de réputation, plus d'offres
    l = autres.filter((x) => force(x) > f && force(x) <= f + 3 + c.reputation / 15 && hasard(c) * 100 > seuil);
  }
  l = melanger(c, l).slice(0, renvoye ? 3 : 2);
  if (renvoye && l.length < 2) l = melanger(c, autres).slice(0, 2);
  return l.map((x) => x.id);
}

/* ------------------------------------------------------------------ */
/* Le mercato (entre deux saisons)                                     */
/* ------------------------------------------------------------------ */

/** Les joueurs qu'on peut recruter au poste i (les cinq meilleurs des autres clubs à ce poste). */
export function marche(c, i) {
  return Object.values(c.clubs).filter((x) => x.id !== c.moi)
    .map((x) => ({ club: x.id, i, p: x.joueurs[i], note: noteJoueur(x.joueurs[i], i), prix: prixTransfert(c, x.id, i) }))
    .sort((a, b) => b.note - a.note || a.prix - b.prix);
}

/** Ce que coûte un transfert : la valeur du joueur, moins la moitié de celle du nôtre qui part en échange. */
export function prixTransfert(c, id, i) {
  return Math.max(10, Math.round((valeur(c.clubs[id].joueurs[i], i) - valeur(monClub(c).joueurs[i], i) / 2) / 5) * 5);
}

export function recruter(c, id, i) {
  if (c.phase !== 'mercato' || c.bilan?.renvoye && c.offres.length) return { ok: false, raison: 'Pas maintenant' };
  if (c.transferts >= TRANSFERTS_MAX) return { ok: false, raison: 'Deux transferts au plus par mercato' };
  if (id === c.moi || !c.clubs[id]) return { ok: false, raison: 'inconnu' };
  const prix = prixTransfert(c, id, i);
  if (c.budget < prix) return { ok: false, raison: 'Pas assez d’argent', prix };
  const moi = monClub(c), lui = c.clubs[id];
  const arrive = lui.joueurs[i], part = moi.joueurs[i];
  moi.joueurs[i] = arrive; lui.joueurs[i] = part;
  // Pas deux fois le même numéro dans un club.
  for (const [cl, p] of [[moi, arrive], [lui, part]]) {
    const pris = new Set(cl.joueurs.filter((x) => x !== p).map((x) => x.numero));
    while (pris.has(p.numero)) p.numero = (p.numero % 98) + 1;
  }
  majNotesClub(moi); majNotesClub(lui);
  c.budget -= prix;
  c.transferts += 1;
  c.journal.unshift(`Mercato ${c.annee + 1} : ${arrive.nom} arrive de ${lui.court}, ${part.nom} part.`);
  return { ok: true, prix, arrive: arrive.nom, part: part.nom };
}

/** Accepter l'offre d'un club : on change de banc (et de budget). */
export function signer(c, id) {
  if (c.phase !== 'mercato' || !c.offres.includes(id)) return { ok: false };
  const ancien = monClub(c).court;
  c.moi = id;
  c.budget = Math.max(c.budget, dotation(monClub(c)));
  c.confiance = 60;
  c.offres = [];
  if (c.bilan) c.bilan.renvoye = false;
  c.transferts = 0;
  c.journal.unshift(`${c.annee + 1} : départ de ${ancien}, arrivée à ${monClub(c).court}.`);
  return { ok: true };
}

/** Passer à la saison suivante (impossible tant qu'un entraîneur renvoyé n'a pas choisi de club). */
export function saisonSuivante(c) {
  if (c.phase !== 'mercato') return { ok: false };
  if (c.bilan?.renvoye) return { ok: false, raison: 'Choisis d’abord un nouveau club' };
  c.budget += dotation(monClub(c));
  commencerSaison(c);
  return { ok: true };
}

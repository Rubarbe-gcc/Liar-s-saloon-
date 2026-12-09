/**
 * ROQUE — les écrans et le déroulement d'une partie (ordinateur, à deux,
 * en ligne). Les règles sont dans shared/roque/ ; l'ordinateur calcule dans
 * un Web Worker (cerveau.js) ; l'analyse a son écran (bilan.js).
 */

import * as G from '../../../shared/roque/partie.js';
import { BLANC, NOIR, deDe, aDe, promoDe, drapDe, ROQUE as F_ROQUE, sansMat, PION } from '../../../shared/roque/plateau.js';
import { VARIANTES, variante } from '../../../shared/roque/variantes.js';
import { NIVEAUX } from '../../../shared/roque/ia.js';
import { creerEchiquier, THEMES } from './echiquier.js';
import { svgPiece } from './pieces.js';
import { son, basculerSon, sonActif } from './sons.js';
import * as ordi from './ordi.js';
import * as vueAnalyse from './bilan.js';
import * as enligne from './enligne.js';

const $ = (id) => document.getElementById(id);
const COUL = ['Blancs', 'Noirs'];
const TYPES = ' pnbrqk';

/* ------------------------------------------------------------------ */
/* Réglages                                                            */
/* ------------------------------------------------------------------ */

const DEFAUT = { niveau: 2, couleur: 'blanc', pendule: '0', retourner: '1', variante: 'classique', theme: 'ardoise', nom: '', enPendule: '5+0', enCouleur: 'hasard' };
let R = { ...DEFAUT };
try { R = { ...DEFAUT, ...JSON.parse(localStorage.getItem('roque.reglages') || '{}') }; } catch { /* rien */ }
const sauver = () => { try { localStorage.setItem('roque.reglages', JSON.stringify(R)); } catch { /* rien */ } };

export const cadence = (v) => {
  if (!v || v === '0') return null;
  const [min, inc] = String(v).split('+').map(Number);
  return { min, inc: inc || 0 };
};

/* ------------------------------------------------------------------ */
/* Écrans, messages                                                    */
/* ------------------------------------------------------------------ */

let ecranCourant = 's-menu';
function aller(id) {
  document.querySelectorAll('.ecran').forEach((e) => e.classList.toggle('is-active', e.id === id));
  ecranCourant = id;
  if (id === 's-menu') majMenu();
  window.scrollTo(0, 0);
}

let toastMinuteur = 0;
function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastMinuteur);
  toastMinuteur = setTimeout(() => { t.hidden = true; }, ms);
}

function choixBoutons(id, valeur, surChoix) {
  const box = $(id);
  const maj = (v) => box.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.dataset.v === String(v)));
  maj(valeur);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    maj(b.dataset.v);
    surChoix(b.dataset.v);
  });
  return maj;
}

/* ------------------------------------------------------------------ */
/* L'échiquier de la partie                                            */
/* ------------------------------------------------------------------ */

let J = null; // la partie en cours

const plateau = creerEchiquier($('echiquier'), {
  peutPrendre: (s) => {
    if (!J || J.P.fin || J.attente || !aMoiDeJouer()) return false;
    const p = J.P.pos.b[s];
    return !!p && (p >> 3) === J.P.pos.tour;
  },
  cibles: (s) => [...new Set(G.legaux(J.P).filter((m) => deDe(m) === s).map(aDe))],
  jouer: (de, a) => jouerHumain(de, a),
});

function aMoiDeJouer() {
  if (!J) return false;
  if (J.mode === 'deux') return true;
  if (J.mode === 'enligne' && !J.complet) return false;
  return J.P.pos.tour === J.moi;
}

function jouerHumain(de, a) {
  const l = G.legaux(J.P).filter((m) => deDe(m) === de && aDe(m) === a);
  if (!l.length) return;
  if (l.length > 1 && promoDe(l[0])) return choisirPromotion(l, a);
  appliquer(l[0]);
}

function choisirPromotion(l, a) {
  const box = $('promo');
  const c = J.P.pos.tour ? 'b' : 'w';
  const [x] = plateau.position(a);
  box.innerHTML = [5, 2, 4, 3].map((t) => `<button data-t="${t}" title="${['', '', 'Cavalier', 'Fou', 'Tour', 'Dame'][t]}">${svgPiece(c, TYPES[t], 56)}</button>`).join('');
  box.style.left = `${Math.min(x, 75)}%`;
  box.hidden = false;
  const fermer = (e) => {
    const b = e.target.closest('#promo button');
    box.hidden = true;
    document.removeEventListener('pointerdown', fermer, true);
    if (b) { e.preventDefault(); e.stopPropagation(); appliquer(l.find((m) => promoDe(m) === Number(b.dataset.t))); } else rendre();
  };
  setTimeout(() => document.addEventListener('pointerdown', fermer, true), 0);
}

/* ------------------------------------------------------------------ */
/* Partie                                                              */
/* ------------------------------------------------------------------ */

function nomsPour(mode, moi, niveau) {
  if (mode === 'ordi') {
    const o = `Ordinateur · ${NIVEAUX[niveau].nom}`;
    return moi === BLANC ? ['Toi', o] : [o, 'Toi'];
  }
  return ['Blancs', 'Noirs'];
}

function nouvellePartie(o) {
  ordi.arreter();
  const graine = o.graine ?? Math.floor(Math.random() * 1e9);
  const P = o.coups
    ? G.rejouer({ depart: o.depart, coups: o.coups, variante: o.variante })
    : G.creerPartie({ variante: o.variante, graine, fen: o.depart });
  const pend = o.pendule || null;
  J = {
    mode: o.mode, P, moi: o.moi ?? BLANC, niveau: o.niveau ?? 2, graine,
    pendule: pend, reste: o.reste || (pend ? [pend.min * 60000, pend.min * 60000] : null), depuis: Date.now(),
    retourAuto: !!o.retourAuto, noms: o.noms || nomsPour(o.mode, o.moi ?? BLANC, o.niveau ?? 2),
    attente: false, jeton: 0, score: null, code: o.code || null, complet: o.complet ?? true, finie: false,
  };
  $('fin').hidden = true;
  $('nulle-offre').hidden = true;
  plateau.retourner(J.mode === 'deux' ? (J.retourAuto && J.P.pos.tour === NOIR) : J.moi === NOIR);
  aller('s-jeu');
  majCommandes();
  rendre();
  if (!o.coups) son('debut');
  if (P.fin) finir();
  else lancerTour();
}

function lancerTour() {
  if (J.mode === 'ordi' && !J.P.fin && J.P.pos.tour !== J.moi) tourOrdi();
}

function tourOrdi() {
  const jeu = J, jeton = ++J.jeton;
  J.attente = true;
  $('pense').hidden = false;
  plateau.actif(false);
  const t0 = Date.now();
  ordi.demanderCoup({ depart: J.P.depart, coups: G.historiqueUci(J.P), variante: J.P.variante }, J.niveau, J.graine + J.P.coups.length)
    .then((r) => {
      const att = Math.max(0, 450 - (Date.now() - t0));
      setTimeout(() => {
        if (J !== jeu || J.jeton !== jeton || J.P.fin) return;
        J.attente = false;
        $('pense').hidden = true;
        plateau.actif(true);
        J.score = r.score;
        const m = r.uci && G.depuisUci(J.P, r.uci);
        if (m) appliquer(m);
      }, att);
    })
    .catch(() => { if (J === jeu) { J.attente = false; $('pense').hidden = true; plateau.actif(true); } });
}

/* La pendule : elle part quand chaque camp a joué son premier coup. */
const penduleMarche = () => !!(J && J.reste && !J.P.fin && (J.mode === 'enligne' ? J.marche : J.P.coups.length >= 2));
function tempsDe(c) {
  if (!J.reste) return 0;
  const tour = J.mode === 'enligne' ? J.tourPendule : J.P.pos.tour;
  return Math.max(0, J.reste[c] - (penduleMarche() && tour === c ? Date.now() - J.depuis : 0));
}

function appliquer(m, reseau = false) {
  const qui = J.P.pos.tour;
  const marchait = penduleMarche();
  const avant = Int8Array.from(J.P.pos.b);
  const r = G.jouerCoup(J.P, m);
  if (!r) return;
  if (J.mode !== 'enligne' && J.reste) {
    // L'incrément, une fois par tour (une série progressive compte pour un tour).
    if (marchait) J.reste[qui] = Math.max(0, J.reste[qui] - (Date.now() - J.depuis)) + (r.meme ? 0 : J.pendule.inc * 1000);
    J.depuis = Date.now();
  }
  let anim, tombes = [];
  if (r.special) {
    anim = r.special.glisses;
    tombes = r.special.tombes.map((c) => [c, avant[c]]);
    seisme();
  } else {
    const de = deDe(m), a = aDe(m);
    anim = [[de, a]];
    if (r.roque) anim.push(a > de ? [a + 1, a - 1] : [a - 2, a + 1]);
  }
  son(r.special ? 'seisme' : r.fin && r.fin.raison === 'mat' ? 'echec' : r.echec ? 'echec' : r.roque ? 'roque' : promoDe(m) ? 'promo' : r.prise ? 'prise' : 'coup');
  if (r.special) toast(r.special.tombes.length ? `🌋 Séisme ! ${r.special.tombes.length} pièce${r.special.tombes.length > 1 ? 's' : ''} tombée${r.special.tombes.length > 1 ? 's' : ''}.` : '🌋 Séisme ! Aucune pièce n’est tombée.', 2400);
  if (J.mode === 'deux' && J.retourAuto && !r.fin) setTimeout(() => { if (J && J.mode === 'deux' && !J.P.fin) { plateau.retourner(J.P.pos.tour === NOIR); rendre(); } }, 520);
  rendre(anim, tombes);
  if (J.mode === 'enligne' && !reseau) enligne.envoyerCoup(r.uci, J.P.coups.length - 1);
  if (J.mode !== 'enligne') sauverPartie();
  if (J.P.fin) finir();
  else lancerTour();
}

function seisme() {
  const c = document.querySelector('#s-jeu .plateau-cadre');
  c.classList.remove('tremble'); void c.offsetWidth; c.classList.add('tremble');
}

function rendre(anim = [], tombes = []) {
  if (!J) return;
  const P = J.P, pos = P.pos;
  const last = P.coups.length ? P.coups[P.coups.length - 1] : 0;
  plateau.afficher({
    b: pos.b,
    dernier: last && typeof last !== 'string' ? [deDe(last), aDe(last)] : null,
    echec: G.enEchecP(P) ? pos.rois[pos.tour] : -1,
    fleches: [], tombes,
  }, anim);
  // Joueurs : en bas, la couleur du bas de l'échiquier.
  const bas = plateau.retourne ? NOIR : BLANC;
  const pris = [[], []];
  const t0 = positionDepartTour(P);
  P.prises.forEach((p, i) => { if (p) pris[(t0 + i) & 1].push(p); });
  const mat = G.materiel(pos);
  for (const [id, c] of [['j-bas', bas], ['j-haut', bas ^ 1]]) {
    const el = $(id);
    el.classList.toggle('noir', c === NOIR);
    el.classList.toggle('trait', !P.fin && pos.tour === c);
    el.querySelector('.nom').textContent = J.noms[c] + (J.mode === 'enligne' && J.absent?.[c] ? ' (déconnecté)' : '');
    const l = pris[c].sort((x, y) => (y & 7) - (x & 7));
    const diff = mat[c] - mat[c ^ 1];
    el.querySelector('.prises').innerHTML = l.map((p) => svgPiece(p >> 3 ? 'b' : 'w', TYPES[p & 7], 18)).join('') + (diff > 0 ? `<em>+${diff}</em>` : '');
    const pe = el.querySelector('.pendule');
    pe.hidden = !J.reste;
  }
  majPendules();
  // Infos.
  let txt;
  if (P.fin) txt = `<b>${G.resultat(P.fin)}</b> · ${G.texteFin(P.fin)}`;
  else if (J.mode === 'enligne' && !J.complet) txt = 'En attente de ton adversaire…';
  else {
    const serie = P.v.progressif ? ` · coup <b>${pos.tourNo - pos.serie + 1}</b> sur ${pos.tourNo}` : '';
    txt = `Aux ${COUL[pos.tour]} de jouer${serie}${G.enEchecP(P) ? ' · <b class="rouge">Échec !</b>' : ''}`;
  }
  const v = variante(P.variante);
  $('infos').innerHTML = `<p>${txt}</p><p class="petit">${v.id !== 'classique' ? `Règles : <b>${v.nom}</b> · ` : ''}${J.mode === 'ordi' ? `Niveau ${NIVEAUX[J.niveau].nom}` : J.mode === 'deux' ? 'À deux' : `En ligne · salle ${J.code || ''}`}${J.pendule ? ` · ${J.pendule.min} min${J.pendule.inc ? ` +${J.pendule.inc}` : ''}` : ''}</p>${P.fin ? '<button class="btn petit primaire" id="infos-analyser">🔍 Analyser</button>' : ''}`;
  $('infos-analyser')?.addEventListener('click', ouvrirAnalyse);
  // Coups.
  const ol = $('coups');
  if (P.v.progressif) {
    // Une ligne par tour : 1 coup, puis 2, puis 3…
    const lignes = [];
    P.sans.forEach((x, k) => { const t = P.tours[k]; (lignes[t] = lignes[t] || []).push(`<span class="c${k === P.sans.length - 1 ? ' der' : ''}">${x}</span>`); });
    ol.innerHTML = lignes.map((l, t) => (l ? `<li class="serie"><span class="num">${t}.</span><span class="suite">${l.join('')}</span></li>` : '')).join('') || '<li class="vide">Les coups s’afficheront ici.</li>';
    ol.scrollTop = ol.scrollHeight;
    majCommandes();
    return;
  }
  const decal = positionDepartTour(P) === NOIR ? 1 : 0;
  const sans = decal ? ['…', ...P.sans] : P.sans;
  let html = '';
  const num0 = Number(P.depart.split(' ')[5]) || 1;
  for (let i = 0; i < sans.length; i += 2) {
    html += `<li><span class="num">${num0 + i / 2}.</span><span class="c${i + 1 - decal === P.sans.length ? ' der' : ''}">${sans[i]}</span><span class="c${i + 2 - decal === P.sans.length ? ' der' : ''}">${sans[i + 1] || ''}</span></li>`;
  }
  ol.innerHTML = html || '<li class="vide">Les coups s’afficheront ici.</li>';
  ol.scrollTop = ol.scrollHeight;
  majCommandes();
}

const positionDepartTour = (P) => (P.depart.split(' ')[1] === 'b' ? NOIR : BLANC);

function majPendules() {
  if (!J || !J.reste) return;
  const bas = plateau.retourne ? NOIR : BLANC;
  for (const [id, c] of [['j-bas', bas], ['j-haut', bas ^ 1]]) {
    const ms = tempsDe(c), el = $(id).querySelector('.pendule');
    const s = Math.ceil(ms / 1000);
    el.textContent = ms < 10000 ? `${(Math.max(0, ms) / 1000).toFixed(1)}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const tour = J.mode === 'enligne' ? J.tourPendule : J.P.pos.tour;
    el.classList.toggle('active', penduleMarche() && tour === c);
    el.classList.toggle('urgent', ms < 20000);
  }
}

let dernierTic = 0;
setInterval(() => {
  if (!J || !J.reste || J.P.fin || ecranCourant !== 's-jeu') return;
  majPendules();
  if (!penduleMarche()) return;
  const c = J.mode === 'enligne' ? J.tourPendule : J.P.pos.tour;
  const ms = tempsDe(c);
  if (ms < 10000 && ms > 0 && Math.floor(ms / 1000) !== dernierTic && (J.mode !== 'ordi' || c === J.moi)) { dernierTic = Math.floor(ms / 1000); son('tic'); }
  if (ms <= 0 && J.mode !== 'enligne') {
    J.reste[c] = 0;
    G.terminer(J.P, sansMat(J.P.pos, c ^ 1) ? null : c ^ 1, sansMat(J.P.pos, c ^ 1) ? 'temps-nulle' : 'temps');
    ordi.arreter();
    rendre();
    finir();
  }
}, 100);

function finir() {
  if (!J || J.finie) return;
  J.finie = true;
  J.attente = false;
  $('pense').hidden = true;
  plateau.actif(true);
  effacerPartie();
  const f = J.P.fin;
  const res = G.resultat(f);
  let titre, sonFin = 'nulle';
  if (f.gagnant === null || f.gagnant === undefined) titre = 'Partie nulle';
  else if (J.mode === 'deux') { titre = `Victoire des ${COUL[f.gagnant]}`; sonFin = 'victoire'; }
  else if (f.gagnant === J.moi) { titre = 'Victoire !'; sonFin = 'victoire'; }
  else { titre = 'Défaite'; sonFin = 'defaite'; }
  setTimeout(() => son(sonFin), 250);
  $('fin-resultat').textContent = res;
  $('fin-titre').textContent = titre;
  $('fin-raison').textContent = G.texteFin(f);
  $('fin-rejouer').textContent = J.mode === 'enligne' ? '↻ Revanche' : '↻ Rejouer';
  $('fin-rejouer').hidden = !!J.seul;
  setTimeout(() => { if (J && J.P.fin) $('fin').hidden = false; }, 700);
  rendre();
}

function majCommandes() {
  if (!J) return;
  const fin = !!J.P.fin;
  $('c-annuler').hidden = J.mode === 'enligne';
  $('c-annuler').disabled = fin || !J.P.coups.length;
  $('c-nulle').disabled = fin || (J.mode === 'enligne' && !J.complet);
  $('c-abandon').disabled = fin || (J.mode === 'enligne' && !J.complet);
  const act = J.P.v.action;
  $('c-action').hidden = !act;
  if (act) {
    $('c-action').textContent = `${act.icone} ${act.nom}`;
    $('c-action').disabled = fin || J.attente || !aMoiDeJouer() || !G.actionPermise(J.P);
    $('c-action').title = !fin && !G.actionPermise(J.P) ? 'Pas de séisme en échec, ni deux de suite' : '';
  }
}

/** Le coup spécial de la variante (séisme) : la graine est tirée maintenant (en ligne, par le serveur). */
function jouerAction() {
  const act = J && J.P.v.action;
  if (!act || J.P.fin || J.attente || !aMoiDeJouer() || !G.actionPermise(J.P)) return;
  plateau.deselectionner();
  if (J.mode === 'enligne') { enligne.envoyerCoup(act.id, J.P.coups.length); return; }
  appliquer(`${act.id}${Math.floor(Math.random() * 1e9)}`);
}

/* Reprendre un coup (ordinateur : jusqu'à ce que ce soit à nous). */
function reprendreCoup() {
  if (!J || J.P.fin || J.mode === 'enligne') return;
  ordi.arreter();
  J.jeton++;
  J.attente = false;
  $('pense').hidden = true;
  plateau.actif(true);
  G.annuler(J.P);
  // Contre l'ordinateur : on remonte jusqu'à son propre coup (toute la série de l'ordinateur).
  while (J.mode === 'ordi' && J.P.pos.tour !== J.moi && J.P.coups.length) G.annuler(J.P);
  if (J.mode === 'ordi' && J.P.pos.tour !== J.moi) { lancerTour(); }
  if (J.mode === 'deux' && J.retourAuto) plateau.retourner(J.P.pos.tour === NOIR);
  J.depuis = Date.now();
  sauverPartie();
  rendre();
}

function abandonner() {
  if (!J || J.P.fin) return;
  if (!confirm('Abandonner la partie ?')) return;
  if (J.mode === 'enligne') { enligne.envoyer({ t: 'abandon' }); return; }
  ordi.arreter();
  const perdant = J.mode === 'deux' ? J.P.pos.tour : J.moi;
  G.terminer(J.P, perdant ^ 1, 'abandon');
  rendre(); finir();
}

function proposerNulle() {
  if (!J || J.P.fin) return;
  if (J.mode === 'enligne') { enligne.envoyer({ t: 'nulle' }); toast('Nulle proposée.'); return; }
  if (J.mode === 'deux') {
    if (!confirm('Les deux joueurs sont d’accord pour la nulle ?')) return;
    G.terminer(J.P, null, 'accord'); rendre(); finir(); return;
  }
  // L'ordinateur accepte s'il pense être moins bien, ou si tout est bloqué depuis longtemps.
  const s = J.score;
  if (s !== null && (s <= -120 || (J.P.coups.length > 80 && Math.abs(s) < 25))) {
    ordi.arreter();
    G.terminer(J.P, null, 'accord'); rendre(); finir();
  } else { son('refus'); toast('L’ordinateur refuse la nulle : il pense avoir ses chances.'); }
}

/* La partie en cours (hors ligne) survit à la fermeture de la page. */
function sauverPartie() {
  if (!J || J.mode === 'enligne' || J.P.fin) return;
  try {
    localStorage.setItem('roque.partie', JSON.stringify({
      mode: J.mode, depart: J.P.depart, coups: G.historiqueUci(J.P), variante: J.P.variante, niveau: J.niveau, moi: J.moi,
      pendule: J.pendule, reste: J.reste ? [tempsDe(0), tempsDe(1)] : null, retourAuto: J.retourAuto, graine: J.graine,
    }));
  } catch { /* rien */ }
}
const effacerPartie = () => { try { localStorage.removeItem('roque.partie'); } catch { /* rien */ } };
const partieSauvee = () => { try { return JSON.parse(localStorage.getItem('roque.partie') || 'null'); } catch { return null; } };

/* ------------------------------------------------------------------ */
/* Analyse                                                             */
/* ------------------------------------------------------------------ */

function ouvrirAnalyse() {
  if (!J) return;
  $('fin').hidden = true;
  vueAnalyse.ouvrir({
    depart: J.P.depart, coups: G.historiqueUci(J.P), variante: J.P.variante, noms: J.noms, fin: J.P.fin,
    theme: R.theme, retourne: plateau.retourne,
  });
}

/* ------------------------------------------------------------------ */
/* Menus                                                               */
/* ------------------------------------------------------------------ */

let modePrep = 'ordi';
function majMenu() {
  const v = variante(R.variante);
  $('variante-info').textContent = v.id === 'classique' ? 'Classique · et des variantes à essayer' : `En cours : ${v.nom}`;
  const s = partieSauvee();
  $('b-reprendre').hidden = !s;
  if (s) $('reprendre-info').textContent = `${s.mode === 'ordi' ? `Contre l’ordinateur (${NIVEAUX[s.niveau]?.nom || ''})` : 'À deux'} · ${s.coups.length} demi-coups`;
  $('b-son').textContent = sonActif() ? '♪ Sons' : '♪ Sons coupés';
  $('b-son').setAttribute('aria-pressed', String(sonActif()));
  $('theme-nom').textContent = (THEMES.find((t) => t.id === R.theme) || THEMES[0]).nom;
}

function ouvrirPrep(mode) {
  modePrep = mode;
  $('prep-titre').textContent = mode === 'ordi' ? 'Contre l’ordinateur' : 'À deux, sur le même écran';
  $('prep-niveau-bloc').hidden = mode !== 'ordi';
  $('prep-couleur-bloc').hidden = mode !== 'ordi';
  $('prep-retourner-bloc').hidden = mode !== 'deux';
  $('prep-variante-nom').textContent = variante(R.variante).nom;
  aller('s-prep');
}

function lancerPrep() {
  const pend = cadence(R.pendule);
  let moi = BLANC;
  if (modePrep === 'ordi') moi = R.couleur === 'noir' ? NOIR : R.couleur === 'hasard' ? (Math.random() < 0.5 ? BLANC : NOIR) : BLANC;
  nouvellePartie({ mode: modePrep, moi, niveau: Number(R.niveau), pendule: pend, variante: R.variante, retourAuto: R.retourner === '1' });
}

let retourVariantes = 's-menu';
function ouvrirVariantes(retour) {
  retourVariantes = retour;
  const ul = $('liste-variantes');
  ul.innerHTML = VARIANTES.map((v) => `<li><button class="variante${v.id === R.variante ? ' is-active' : ''}" data-v="${v.id}"><b>${v.nom}</b><span>${v.desc}</span></button></li>`).join('');
  aller('s-variantes');
}

function init() {
  // Logo : trois pièces.
  $('logo-pieces').innerHTML = svgPiece('b', 'n', 64) + svgPiece('w', 'k', 84) + svgPiece('b', 'r', 64);
  plateau.theme(R.theme);
  $('b-ordi').addEventListener('click', () => ouvrirPrep('ordi'));
  $('b-deux').addEventListener('click', () => ouvrirPrep('deux'));
  $('b-enligne').addEventListener('click', () => { aller('s-enligne'); enligne.entrer(); });
  $('b-variantes').addEventListener('click', () => ouvrirVariantes('s-menu'));
  $('b-reprendre').addEventListener('click', () => {
    const s = partieSauvee();
    if (!s) return;
    nouvellePartie({ ...s, noms: nomsPour(s.mode, s.moi, s.niveau) });
  });
  $('b-son').addEventListener('click', () => { basculerSon(); majMenu(); });
  $('b-theme').addEventListener('click', () => {
    const i = THEMES.findIndex((t) => t.id === R.theme);
    R.theme = THEMES[(i + 1) % THEMES.length].id; sauver();
    plateau.theme(R.theme);
    majMenu();
  });
  document.querySelectorAll('[data-aller]').forEach((b) => b.addEventListener('click', () => aller(b.dataset.aller)));

  // Préparation.
  $('prep-niveau').innerHTML = NIVEAUX.map((n, i) => `<button data-v="${i}">${n.nom}</button>`).join('');
  const descNiveau = () => { $('prep-niveau-desc').textContent = NIVEAUX[R.niveau].desc; };
  choixBoutons('prep-niveau', R.niveau, (v) => { R.niveau = Number(v); sauver(); descNiveau(); });
  descNiveau();
  choixBoutons('prep-couleur', R.couleur, (v) => { R.couleur = v; sauver(); });
  choixBoutons('prep-pendule', R.pendule, (v) => { R.pendule = v; sauver(); });
  choixBoutons('prep-retourner', R.retourner, (v) => { R.retourner = v; sauver(); });
  $('prep-variante').addEventListener('click', () => ouvrirVariantes('s-prep'));
  $('prep-jouer').addEventListener('click', lancerPrep);

  // Variantes.
  $('liste-variantes').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    R.variante = b.dataset.v; sauver();
    $('liste-variantes').querySelectorAll('button').forEach((x) => x.classList.toggle('is-active', x === b));
  });
  $('variantes-ok').addEventListener('click', () => {
    $('prep-variante-nom').textContent = variante(R.variante).nom;
    enligne.majVariante();
    aller(retourVariantes);
  });

  // Partie.
  $('c-retourner').addEventListener('click', () => { plateau.retourner(); rendre(); });
  $('c-action').addEventListener('click', jouerAction);
  $('c-annuler').addEventListener('click', reprendreCoup);
  $('c-abandon').addEventListener('click', abandonner);
  $('c-nulle').addEventListener('click', proposerNulle);
  $('c-menu').addEventListener('click', () => {
    if (J && J.mode === 'enligne' && !J.P.fin) {
      if (!confirm('Quitter la partie en ligne ? Elle sera perdue.')) return;
      enligne.quitter();
    }
    ordi.arreter();
    if (J) J.jeton++;
    aller('s-menu');
  });
  $('nulle-oui').addEventListener('click', () => { enligne.envoyer({ t: 'nulle' }); $('nulle-offre').hidden = true; });
  $('nulle-non').addEventListener('click', () => { enligne.envoyer({ t: 'refuser' }); $('nulle-offre').hidden = true; });
  $('fin-analyser').addEventListener('click', ouvrirAnalyse);
  $('fin-voir').addEventListener('click', () => { $('fin').hidden = true; });
  $('fin-menu').addEventListener('click', () => {
    $('fin').hidden = true;
    if (J && J.mode === 'enligne') enligne.quitter();
    aller('s-menu');
  });
  $('fin-rejouer').addEventListener('click', () => {
    $('fin').hidden = true;
    if (!J) return;
    if (J.mode === 'enligne') { enligne.envoyer({ t: 'revanche' }); toast('Revanche demandée : on attend ta ou ton adversaire.'); return; }
    // Contre l'ordinateur, on change de couleur si on avait choisi « au hasard ».
    const moi = J.mode === 'ordi' && R.couleur === 'hasard' ? J.moi ^ 1 : J.moi;
    nouvellePartie({ mode: J.mode, moi, niveau: J.niveau, pendule: J.pendule, variante: J.P.variante, retourAuto: J.retourAuto });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') plateau.deselectionner(); });

  vueAnalyse.init({ aller, toast, retour: () => aller(J ? 's-jeu' : 's-menu') });
  enligne.init({
    aller, toast, ecran: () => ecranCourant, reglages: R, sauver, cadence,
    etat: etatEnLigne, parti: partiEnLigne, notice: (m) => toast(m, 3500),
    partieEnCours: () => !!(J && J.mode === 'enligne' && !J.P.fin),
  });
  majMenu();
}

/* ------------------------------------------------------------------ */
/* En ligne : l'état envoyé par le serveur                             */
/* ------------------------------------------------------------------ */

function etatEnLigne(e) {
  const memePartie = J && J.mode === 'enligne' && J.code === e.code && J.P.depart === e.depart
    && J.P.coups.length <= e.coups.length && G.historiqueUci(J.P).every((u, i) => u === e.coups[i])
    && !(J.P.fin && !e.fin && e.coups.length === 0);
  const noms = [e.noms[0] || '…', e.noms[1] || '…'];
  if (e.moi === BLANC) noms[0] += ' (toi)'; else if (e.moi === NOIR) noms[1] += ' (toi)';
  if (!memePartie) {
    if (!e.complet) { enligne.salleOuverte(e); return; }
    nouvellePartie({ mode: 'enligne', moi: e.moi, depart: e.depart, coups: e.coups, variante: e.variante, pendule: e.cadence, noms, code: e.code, complet: e.complet });
  } else {
    J.noms = noms;
    J.complet = e.complet;
    const manque = e.coups.slice(J.P.coups.length);
    for (const u of manque) { const m = G.depuisUci(J.P, u); if (m) appliquer(m, true); }
  }
  J.absent = e.absent;
  if (e.pendule) { J.reste = [...e.pendule.reste]; J.depuis = Date.now(); J.marche = e.pendule.marche; J.tourPendule = e.pendule.tour; }
  if (e.fin && !J.P.fin) { G.terminer(J.P, e.fin.gagnant, e.fin.raison); if (e.fin.texte) J.P.fin.texte = e.fin.texte; }
  $('nulle-offre').hidden = !(e.nulle !== null && e.nulle !== undefined && e.nulle !== e.moi && !e.fin);
  if (e.fin && e.revanche && e.revanche[e.moi ^ 1] && !e.revanche[e.moi]) toast('Ton adversaire veut une revanche !', 3500);
  rendre();
  if (J.P.fin) finir();
}

function partiEnLigne(fin) {
  if (!J || J.mode !== 'enligne') { aller('s-enligne'); return; }
  if (fin && !J.P.fin) { G.terminer(J.P, fin.gagnant, fin.raison); rendre(); finir(); }
  J.seul = true;
  $('fin-rejouer').hidden = true;
  toast('Ton adversaire a quitté la salle.', 3500);
}

init();

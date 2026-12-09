/**
 * ROQUE — l'ordinateur : évaluation et recherche alpha-bêta.
 *
 * Approfondissement itératif, PVS, table de transposition, coup nul,
 * réductions des coups tardifs, tueurs et historique, recherche de calme
 * (prises). Les règles de la variante (permis, victoire) sont respectées
 * dans la recherche. Sans limite de temps (tests, analyse), le résultat ne
 * dépend que de la position, de la profondeur et de la graine.
 */

import {
  BLANC, PION, CAVALIER, FOU, TOUR, DAME, ROI, PRISE,
  pseudo, defaire, attaquee, enEchec, passer, reprendre, avancer, reculer, MEME, jouerSpecial,
} from './plateau.js';
import { coupsPermis } from './partie.js';

export const MAT = 30000;
const INF = 1000000;
export const estMat = (s) => Math.abs(s) > MAT - 1000;

export const NIVEAUX = [
  { nom: 'Débutant', prof: 1, bruit: 240, temps: 400, desc: 'Joue vite et laisse des pièces en prise.' },
  { nom: 'Apprenti', prof: 2, bruit: 100, temps: 600, desc: 'Voit les menaces simples.' },
  { nom: 'Club', prof: 3, bruit: 35, temps: 900, desc: 'Un joueur de club solide.' },
  { nom: 'Expert', prof: 5, bruit: 10, temps: 1600, desc: 'Calcule loin, punit les erreurs.' },
  { nom: 'Maître', prof: 30, bruit: 0, temps: 3000, desc: 'Le plus fort : prévoyez du temps.' },
];

/* ------------------------------------------------------------------ */
/* Évaluation                                                          */
/* ------------------------------------------------------------------ */

const VAL = [0, 100, 320, 330, 500, 900, 0];
// Tables vues du côté des Blancs, rangée 8 en haut (lues avec l'index miroir).
const T_PION = [
  0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0];
const T_CAV = [
  -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50];
const T_FOU = [
  -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20];
const T_TOUR = [
  0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0];
const T_DAME = [
  -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20];
const T_ROI = [
  -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20];
const T_ROI_FIN = [
  -50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
const TABLES = [null, T_PION, T_CAV, T_FOU, T_TOUR, T_DAME, T_ROI];
const PHASE = [0, 0, 1, 1, 2, 4, 0];
const PASSE = [0, 5, 10, 20, 35, 60, 100, 0];

const bMax = new Int8Array(8), wMin = new Int8Array(8), nP = [new Int8Array(8), new Int8Array(8)];
const pions = [];

/** Évaluation en centièmes de pion, du point de vue du camp au trait. */
export function evaluer(pos) {
  const b = pos.b;
  let mg = 0, eg = 0, phase = 0, mineurs = 0, lourds = 0;
  const fous = [0, 0], mat = [0, 0];
  bMax.fill(-1); wMin.fill(8); nP[0].fill(0); nP[1].fill(0);
  pions.length = 0;
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!p) continue;
    const t = p & 7, c = p >> 3, sg = c === BLANC ? 1 : -1;
    const i = c === BLANC ? ((7 - (s >> 3)) << 3) | (s & 7) : s;
    phase += PHASE[t];
    mat[c] += VAL[t];
    if (t === ROI) {
      mg += sg * T_ROI[i]; eg += sg * T_ROI_FIN[i];
      continue;
    }
    const v = VAL[t] + TABLES[t][i];
    mg += sg * v; eg += sg * v;
    if (t === PION) {
      lourds++;
      nP[c][s & 7]++;
      pions.push(s);
      if (c === BLANC) { if ((s >> 3) < wMin[s & 7]) wMin[s & 7] = s >> 3; } else if ((s >> 3) > bMax[s & 7]) bMax[s & 7] = s >> 3;
    } else if (t === CAVALIER || t === FOU) {
      mineurs++;
      if (t === FOU) fous[c]++;
    } else lourds++;
  }
  if (!lourds && (mineurs <= 1 || (mineurs === 2 && fous[0] + fous[1] === 2 && memeCouleurFous(b)))) return 0;
  if (fous[0] >= 2) { mg += 30; eg += 45; }
  if (fous[1] >= 2) { mg -= 30; eg -= 45; }
  // Structure des pions.
  for (const s of pions) {
    const c = b[s] >> 3, f = s & 7, r = s >> 3, sg = c === BLANC ? 1 : -1;
    const mes = nP[c];
    if (mes[f] > 1) { mg -= sg * 6; eg -= sg * 12; }
    if ((f === 0 || !mes[f - 1]) && (f === 7 || !mes[f + 1])) { mg -= sg * 10; eg -= sg * 10; }
    let passe = true;
    for (let g = Math.max(0, f - 1); g <= Math.min(7, f + 1); g++) {
      if (c === BLANC ? bMax[g] > r : wMin[g] < r) { passe = false; break; }
    }
    if (passe) {
      const rr = c === BLANC ? r : 7 - r;
      mg += sg * PASSE[rr] / 2; eg += sg * PASSE[rr];
    }
  }
  // Tours sur les colonnes ouvertes.
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if ((p & 7) !== TOUR) continue;
    const c = p >> 3, f = s & 7, sg = c === BLANC ? 1 : -1;
    if (!nP[c][f]) { const o = !nP[c ^ 1][f] ? 15 : 8; mg += sg * o; eg += sg * o / 2; }
  }
  if (phase > 24) phase = 24;
  let score = Math.round((mg * phase + eg * (24 - phase)) / 24);
  // Finale gagnée : pousser le roi adverse au bord et approcher le sien.
  const diff = mat[0] - mat[1];
  if (phase <= 8 && Math.abs(diff) >= 300) {
    const fort = diff > 0 ? 0 : 1, kf = pos.rois[fort], kp = pos.rois[fort ^ 1];
    const cf = kp & 7, rp = kp >> 3;
    const centre = Math.max(3 - cf, cf - 4) + Math.max(3 - rp, rp - 4);
    const dist = Math.abs((kf & 7) - cf) + Math.abs((kf >> 3) - rp);
    const bonus = centre * 12 + (14 - dist) * 5;
    score += fort === BLANC ? bonus : -bonus;
  }
  return pos.tour === BLANC ? score : -score;
}

function memeCouleurFous(b) {
  let c = -1;
  for (let s = 0; s < 64; s++) {
    if ((b[s] & 7) !== FOU) continue;
    const k = ((s >> 3) + (s & 7)) & 1;
    if (c < 0) c = k; else if (c !== k) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Recherche                                                           */
/* ------------------------------------------------------------------ */

const TT_N = 1 << 18, TT_M = TT_N - 1;
let ttK1, ttK2, ttCoup, ttScore, ttProf, ttType;
function viderTable() {
  if (!ttK1) {
    ttK1 = new Int32Array(TT_N); ttK2 = new Int32Array(TT_N); ttCoup = new Int32Array(TT_N);
    ttScore = new Int32Array(TT_N); ttProf = new Int8Array(TT_N); ttType = new Int8Array(TT_N);
  } else { ttK1.fill(0); ttK2.fill(0); ttType.fill(0); ttCoup.fill(0); }
}

let S = null;

function repetition(pos) {
  const p = pos.pile, n = p.length, lim = Math.max(0, n - pos.demi);
  for (let i = n - 2; i >= lim; i -= 2) if (p[i][5] === pos.h1 && p[i][6] === pos.h2) return true;
  return false;
}

function aDesPieces(pos) {
  const c = pos.tour;
  for (let s = 0; s < 64; s++) { const p = pos.b[s]; if (p && (p >> 3) === c && (p & 7) > PION && (p & 7) < ROI) return true; }
  return false;
}

function noter(pos, l, ttm, ply) {
  const sc = new Int32Array(l.length), b = pos.b, k = S.tueurs[ply] || [0, 0];
  for (let i = 0; i < l.length; i++) {
    const m = l[i];
    if (m === ttm) { sc[i] = 1e8; continue; }
    const d = m >> 15, pr = (m >> 12) & 7;
    if (d & PRISE) {
      const v = d & 2 ? PION : b[(m >> 6) & 63] & 7;
      sc[i] = 1e7 + VAL[v] * 10 - VAL[b[m & 63] & 7] / 10 + (pr ? VAL[pr] : 0);
    } else if (pr) sc[i] = 9e6 + VAL[pr];
    else if (m === k[0]) sc[i] = 8e6;
    else if (m === k[1]) sc[i] = 7e6;
    else sc[i] = S.histo[(m & 4095)];
  }
  return sc;
}

/** Sélection du meilleur restant (tri paresseux). */
function suivant(l, sc, i) {
  let bi = i;
  for (let j = i + 1; j < l.length; j++) if (sc[j] > sc[bi]) bi = j;
  if (bi !== i) { const t = l[i]; l[i] = l[bi]; l[bi] = t; const u = sc[i]; sc[i] = sc[bi]; sc[bi] = u; }
  return l[i];
}

function verifierTemps() {
  if ((++S.noeuds & 1023) === 0 && Date.now() > S.limite) S.stop = true;
  return S.stop;
}

/**
 * Le score d'un enfant, vu du parent, dans la fenêtre (alpha, beta) du parent.
 * Si le même camp rejoue (série progressive), pas de changement de signe.
 */
function enfant(pos, prof, alpha, beta, ply, meme, nulOk = true) {
  return meme ? negamax(pos, prof, alpha, beta, ply, false) : -negamax(pos, prof, -beta, -alpha, ply, nulOk);
}

function calme(pos, alpha, beta, ply) {
  if (verifierTemps()) return 0;
  const st = evaluer(pos);
  if (st >= beta) return st;
  if (st > alpha) alpha = st;
  if (ply > 90) return st;
  const v = S.v, c = pos.tour, prog = S.prog;
  const l = pseudo(pos, true), sc = noter(pos, l, 0, ply);
  for (let i = 0; i < l.length; i++) {
    const m = suivant(l, sc, i);
    if (v && v.permis && !v.permis(pos, m)) continue;
    const prise = avancer(pos, m, prog);
    const meme = MEME;
    if (attaquee(pos, pos.rois[c], c ^ 1)) { reculer(pos, meme); continue; }
    let s;
    const g = v && v.victoire ? v.victoire(pos, m, prise) : null;
    if (g === 0 || g === 1) s = g === c ? MAT - ply - 1 : -(MAT - ply - 1);
    else s = meme ? calme(pos, alpha, beta, ply + 1) : -calme(pos, -beta, -alpha, ply + 1);
    reculer(pos, meme);
    if (S.stop) return 0;
    if (s >= beta) return s;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

function negamax(pos, prof, alpha, beta, ply, nulOk) {
  if (verifierTemps()) return 0;
  if ((!S.prog && pos.demi >= 100) || repetition(pos)) return 0;
  const c = pos.tour, enE = attaquee(pos, pos.rois[c], c ^ 1);
  if (enE) prof++;
  if (prof <= 0) return calme(pos, alpha, beta, ply);

  const idx = pos.h1 & TT_M;
  let ttm = 0;
  if (ttK1[idx] === pos.h1 && ttK2[idx] === pos.h2 && ttType[idx]) {
    ttm = ttCoup[idx];
    if (ttProf[idx] >= prof) {
      let s = ttScore[idx];
      if (s > MAT - 1000) s -= ply; else if (s < -MAT + 1000) s += ply;
      const t = ttType[idx];
      if (t === 1 || (t === 2 && s >= beta) || (t === 3 && s <= alpha)) return s;
    }
  }

  const v = S.v, prog = S.prog;
  if (nulOk && !prog && !enE && prof >= 3 && beta < MAT - 1000 && aDesPieces(pos) && evaluer(pos) >= beta) {
    passer(pos);
    const s = -negamax(pos, prof - 3, -beta, -beta + 1, ply + 1, false);
    reprendre(pos);
    if (S.stop) return 0;
    if (s >= beta) return s;
  }

  const l = pseudo(pos), sc = noter(pos, l, ttm, ply);
  let best = -INF, bestM = 0, legal = 0;
  const a0 = alpha;
  for (let i = 0; i < l.length; i++) {
    const m = suivant(l, sc, i);
    if (v && v.permis && !v.permis(pos, m)) continue;
    const prise = avancer(pos, m, prog);
    const meme = MEME;
    if (attaquee(pos, pos.rois[c], c ^ 1)) { reculer(pos, meme); continue; }
    legal++;
    let s;
    const g = v && v.victoire ? v.victoire(pos, m, prise) : null;
    if (g === 0 || g === 1) s = g === c ? MAT - ply - 1 : -(MAT - ply - 1);
    else if (legal === 1 || meme) s = enfant(pos, prof - 1, alpha, beta, ply + 1, meme);
    else {
      const calmeCoup = !prise && !((m >> 12) & 7);
      let red = 0;
      if (calmeCoup && !enE && prof >= 3 && legal > 3 && !attaquee(pos, pos.rois[pos.tour], c)) red = legal > 8 ? 2 : 1;
      s = -negamax(pos, prof - 1 - red, -alpha - 1, -alpha, ply + 1, true);
      if (s > alpha && (red || s < beta)) s = -negamax(pos, prof - 1, -beta, -alpha, ply + 1, true);
    }
    reculer(pos, meme);
    if (S.stop) return 0;
    if (s > best) {
      best = s; bestM = m;
      if (s > alpha) {
        alpha = s;
        if (alpha >= beta) {
          if (!prise && !((m >> 12) & 7)) {
            const k = S.tueurs[ply] || (S.tueurs[ply] = [0, 0]);
            if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
            S.histo[m & 4095] += prof * prof;
          }
          break;
        }
      }
    }
  }
  if (!legal) return enE ? -(MAT - ply) : 0;
  ttK1[idx] = pos.h1; ttK2[idx] = pos.h2; ttCoup[idx] = bestM; ttProf[idx] = prof;
  ttType[idx] = best >= beta ? 2 : best > a0 ? 1 : 3;
  ttScore[idx] = best > MAT - 1000 ? best + ply : best < -MAT + 1000 ? best - ply : best;
  return best;
}

/** Bruit déterministe propre à chaque coup (niveaux faibles). */
function bruitDe(m, graine, ampl) {
  if (!ampl) return 0;
  let h = Math.imul((m + 1) ^ Math.imul(graine | 0, 0x9E3779B1), 0x85EBCA6B);
  h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
  return Math.round(((h >>> 0) / 4294967296 * 2 - 1) * ampl);
}

/** Score d'un coup de la racine, vu du camp au trait, dans la fenêtre (alpha, beta). */
function racineCoup(pos, m, d, alpha, beta, c) {
  const v = S.v;
  const prise = avancer(pos, m, S.prog);
  const meme = MEME;
  let s;
  const g = v && v.victoire ? v.victoire(pos, m, prise) : null;
  if (g === 0 || g === 1) s = g === c ? MAT - 1 : -(MAT - 1);
  else s = enfant(pos, d - 1, alpha, beta, 1, meme);
  reculer(pos, meme);
  return s;
}

/**
 * Cherche le meilleur coup.
 * o : { prof, temps (ms), variante (objet de variantes.js), bruit, graine, unique, aussi }
 * → { coup, score (du point de vue du camp au trait), prof, noeuds, scoreAussi? }
 */
export function chercher(pos, o = {}) {
  const prof = o.prof ?? 4, v = o.variante || null;
  const racine = coupsPermis(pos, v);
  if (!racine.length) return { coup: 0, score: enEchec(pos) ? -MAT : 0, prof: 0, noeuds: 0 };
  viderTable();
  S = { noeuds: 0, stop: false, limite: Date.now() + (o.temps ?? 1e9), v, prog: !!(v && v.progressif), tueurs: [], histo: new Int32Array(4096) };
  const bruits = racine.map((m) => bruitDe(m, o.graine ?? 1, o.bruit || 0));
  const scores = new Map();
  let choix = racine[0], score = 0, atteint = 0;
  if (racine.length === 1 && o.unique) return { coup: choix, score: evaluer(pos), prof: 0, noeuds: 0 };
  const c = pos.tour;
  for (let d = 1; d <= prof; d++) {
    let bestN = -INF, bestM = 0, bestS = 0, premier = true;
    for (let k = 0; k < racine.length; k++) {
      const m = racine[k], off = bruits[k];
      let s;
      if (premier) s = racineCoup(pos, m, d, -INF, INF, c);
      else {
        const lim = bestN - off;
        s = racineCoup(pos, m, d, lim, lim + 1, c);
        if (!S.stop && s > lim) s = racineCoup(pos, m, d, lim, INF, c);
      }
      if (S.stop) break;
      premier = false;
      scores.set(m, s);
      if (s + off > bestN) { bestN = s + off; bestM = m; bestS = s; }
    }
    if (bestM && (!S.stop || bestM !== racine[0])) { choix = bestM; score = bestS; if (!S.stop) atteint = d; }
    if (S.stop) break;
    // Le meilleur coup en tête pour l'itération suivante, puis les autres par score.
    racine.sort((x, y) => (x === choix ? -1 : y === choix ? 1 : (scores.get(y) ?? -INF) - (scores.get(x) ?? -INF)));
    bruits.length = 0;
    for (const m of racine) bruits.push(bruitDe(m, o.graine ?? 1, o.bruit || 0));
    if (Math.abs(score) > MAT - 1000 && d >= 2 && MAT - Math.abs(score) <= d) break;
  }
  const r = { coup: choix, score, prof: atteint, noeuds: S.noeuds };
  // Le score exact d'un autre coup, à la même profondeur (analyse).
  if (o.aussi && racine.includes(o.aussi)) {
    if (o.aussi === choix) r.scoreAussi = score;
    else {
      S.stop = false; S.limite = Infinity;
      r.scoreAussi = racineCoup(pos, o.aussi, Math.max(1, atteint), -INF, INF, c);
    }
  }
  return r;
}

/**
 * Ce que vaut en moyenne le coup spécial de la variante (séisme…) : l'ordinateur
 * ne connaît pas la graine qui sera tirée, il essaie des secousses au hasard.
 */
export function valeurAction(pos, v, graine, essais = 8) {
  if (!v || !v.action || !v.action.permise(pos)) return null;
  const c = pos.tour;
  S = { noeuds: 0, stop: false, limite: Infinity, v, prog: !!v.progressif, tueurs: [], histo: new Int32Array(4096) };
  let total = 0;
  for (let k = 0; k < essais; k++) {
    const e = v.action.effet(pos, (graine * 31 + k * 7919 + 17) | 0);
    jouerSpecial(pos, e.nb, e.tombes.length);
    const s = coupsPermis(pos, v).length ? -calme(pos, -INF, INF, 1) : (attaquee(pos, pos.rois[pos.tour], c) ? MAT : 0);
    defaire(pos);
    total += Math.max(-2000, Math.min(2000, s));
  }
  return total / essais;
}

/** Une graine neuve pour un coup spécial (l'effet est tiré au moment où on le joue). */
export const graineAction = (graine, n) => (Math.imul((graine | 0) ^ 0x5bd1e995, 2654435761) + Math.imul(n + 1, 40503)) >>> 0;

/** Le coup de l'ordinateur à un niveau donné (0 à 4). coup : entier, ou chaîne pour un coup spécial. */
export function coupOrdinateur(pos, niveau, o = {}) {
  const N = NIVEAUX[Math.max(0, Math.min(NIVEAUX.length - 1, niveau))];
  const r = chercher(pos, { prof: N.prof, temps: o.temps ?? N.temps, bruit: N.bruit, graine: o.graine, variante: o.variante, unique: true });
  const v = o.variante;
  if (v && v.action && r.coup) {
    // Le coup spécial, s'il vaut mieux en moyenne (marge : c'est un pari).
    const moy = valeurAction(pos, v, o.graine ?? 1);
    if (moy !== null && moy > r.score + 60) return { ...r, coup: `${v.action.id}${graineAction(o.graine ?? 1, pos.pile.length)}`, score: Math.round(moy) };
  }
  return r;
}

/**
 * ROQUE — une partie : coups légaux (avec la variante), notation, fin de partie.
 *
 * Fins : mat, pat, répétition (3 fois la même position), règle des 50 coups,
 * matériel insuffisant, victoire d'une variante ; abandon, nulle d'accord et
 * temps sont posés de l'extérieur (`terminer`).
 */

import {
  BLANC, NOIR, PION, ROI, CAVALIER, FOU, TOUR, DAME, PRISE, ROQUE as F_ROQUE,
  depuisFen, versFen, pseudo, jouer, defaire, attaquee, enEchec, materielInsuffisant,
  deDe, aDe, promoDe, drapDe, nomCase, caseDe, typeDe, coup as faireCoup, FEN_DEPART,
  avancer, reculer, MEME, jouerSpecial, regler,
} from './plateau.js';
import { variante as trouverVariante } from './variantes.js';

export { BLANC, NOIR };
export const LETTRES = ['', '', 'C', 'F', 'T', 'D', 'R'];
const PROMO_UCI = ' pnbrq';

export const RAISONS = {
  mat: 'Échec et mat',
  pat: 'Pat',
  repetition: 'Répétition de la position',
  cinquante: 'Règle des 50 coups',
  materiel: 'Matériel insuffisant',
  abandon: 'Abandon',
  accord: 'Nulle d’un commun accord',
  temps: 'Temps écoulé',
  'temps-nulle': 'Temps écoulé, mais plus de quoi mater',
  parti: 'L’adversaire est parti',
  'dix-tours': '10 tours sans prise ni coup de pion',
};

/** Un coup spécial (séisme…) s'écrit comme une chaîne : l'id de l'action et sa graine. */
export const estSpecial = (m) => typeof m === 'string';

/** Coups légaux de la position, règles de la variante comprises. */
export function coupsPermis(pos, v) {
  const out = [], c = pos.tour;
  for (const m of pseudo(pos)) {
    if (v && v.permis && !v.permis(pos, m)) continue;
    jouer(pos, m);
    if (!attaquee(pos, pos.rois[c], c ^ 1)) out.push(m);
    defaire(pos);
  }
  return out;
}

export const uci = (m) => typeof m === 'string' ? m : nomCase(deDe(m)) + nomCase(aDe(m)) + (promoDe(m) ? PROMO_UCI[promoDe(m)] : '');

/** Notation algébrique (lettres françaises : R, D, T, F, C). */
export function san(pos, m, v) {
  if (typeof m === 'string') return v && v.action ? v.action.nom : m;
  const de = deDe(m), a = aDe(m), p = pos.b[de], t = typeDe(p);
  let s;
  if (drapDe(m) & F_ROQUE) s = a > de ? 'O-O' : 'O-O-O';
  else {
    const prise = !!(drapDe(m) & PRISE);
    if (t === PION) s = (prise ? `${'abcdefgh'[de & 7]}x` : '') + nomCase(a) + (promoDe(m) ? `=${LETTRES[promoDe(m)]}` : '');
    else {
      let amb = '';
      const autres = coupsPermis(pos, v).filter((x) => x !== m && aDe(x) === a && pos.b[deDe(x)] === p);
      if (autres.length) {
        const memeCol = autres.some((x) => (deDe(x) & 7) === (de & 7));
        const memeRang = autres.some((x) => (deDe(x) >> 3) === (de >> 3));
        if (!memeCol) amb = 'abcdefgh'[de & 7];
        else if (!memeRang) amb = String((de >> 3) + 1);
        else amb = nomCase(de);
      }
      s = LETTRES[t] + amb + (prise ? 'x' : '') + nomCase(a);
    }
  }
  const c = pos.tour;
  avancer(pos, m, v && v.progressif);
  const meme = MEME;
  if (attaquee(pos, pos.rois[c ^ 1], c)) s += !meme && !coupsPermis(pos, v).length ? '#' : '+';
  reculer(pos, meme);
  return s;
}

export function creerPartie({ fen, variante = 'classique', graine = 1 } = {}) {
  const v = trouverVariante(variante);
  const depart = fen || (v.depart ? v.depart(graine) : FEN_DEPART);
  const pos = depuisFen(depart);
  const P = { variante: v.id, v, depart, pos, coups: [], sans: [], prises: [], memes: [], tours: [], irrev: [], cles: [cle(pos)], fin: null };
  P.fin = verifierFin(P, 0, 0);
  return P;
}

const cle = (pos) => `${pos.h1}:${pos.h2}`;

export const legaux = (P) => (P.fin ? [] : coupsPermis(P.pos, P.v));

/** Trouve un coup légal d'après sa notation UCI (e2e4, e7e8q). */
export function depuisUci(P, s) {
  if (typeof s !== 'string') return 0;
  const act = P.v.action;
  if (act && s.startsWith(act.id) && /^\d{1,10}$/.test(s.slice(act.id.length))) return !P.fin && act.permise(P.pos) ? s : 0;
  const de = caseDe(s.slice(0, 2)), a = caseDe(s.slice(2, 4));
  const pr = s[4] ? PROMO_UCI.indexOf(s[4]) : 0;
  return legaux(P).find((m) => deDe(m) === de && aDe(m) === a && promoDe(m) === (pr > 0 ? pr : 0)) || 0;
}

function verifierFin(P, m, prise) {
  const pos = P.pos;
  if (m && P.v.victoire) {
    const g = P.v.victoire(pos, m, prise);
    if (g === BLANC || g === NOIR) return { gagnant: g, raison: 'variante', texte: P.v.raison || P.v.nom };
  }
  if (!coupsPermis(pos, P.v).length) {
    return enEchec(pos) ? { gagnant: pos.tour ^ 1, raison: 'mat' } : { gagnant: null, raison: 'pat' };
  }
  const k = P.cles[P.cles.length - 1];
  if (P.cles.filter((x) => x === k).length >= 3) return { gagnant: null, raison: 'repetition' };
  if (P.v.progressif) {
    // 10 tours complets sans prise ni coup de pion.
    const j = P.irrev.lastIndexOf(true);
    if (pos.tourNo - 1 - (j >= 0 ? P.tours[j] : 0) >= 10) return { gagnant: null, raison: 'dix-tours' };
  } else if (pos.demi >= 100) return { gagnant: null, raison: 'cinquante' };
  if (materielInsuffisant(pos)) return { gagnant: null, raison: 'materiel' };
  return null;
}

/** Le coup spécial de la variante est-il permis maintenant ? */
export const actionPermise = (P) => !P.fin && !!P.v.action && P.v.action.permise(P.pos);

/**
 * Joue un coup (entier, UCI, ou coup spécial « s1234 »). Renvoie l'entrée de
 * l'historique, ou null si refusé. `meme` : le même camp rejoue (série).
 */
export function jouerCoup(P, x) {
  if (P.fin) return null;
  const m = typeof x === 'string' ? depuisUci(P, x) : (legaux(P).includes(x) ? x : 0);
  if (!m) return null;
  const s = san(P.pos, m, P.v);
  const qui = P.pos.tour, tourNo = P.pos.tourNo;
  let prise = 0, meme = false, effet = null;
  if (typeof m === 'string') {
    effet = P.v.action.effet(P.pos, Number(m.slice(P.v.action.id.length)));
    jouerSpecial(P.pos, effet.nb, effet.tombes.length);
    if (P.v.progressif) regler(P.pos, P.pos.tourNo + 1, P.pos.tourNo + 1);
  } else {
    const p = P.pos.b[deDe(m)];
    prise = avancer(P.pos, m, P.v.progressif);
    meme = MEME;
    P.irrev.push(!!prise || (p & 7) === PION);
  }
  if (typeof m === 'string') P.irrev.push(effet.tombes.length > 0);
  P.coups.push(m); P.sans.push(s); P.prises.push(prise); P.memes.push(meme); P.tours.push(tourNo);
  P.cles.push(cle(P.pos));
  P.fin = verifierFin(P, m, prise);
  const echec = typeof m !== 'string' ? attaquee(P.pos, P.pos.rois[qui ^ 1], qui) : enEchec(P.pos);
  return {
    m, san: s, uci: uci(m), prise, qui, meme, echec, special: effet,
    roque: typeof m !== 'string' && !!(drapDe(m) & F_ROQUE), fin: P.fin,
  };
}

/** Reprendre le dernier coup (jeu local). */
export function annuler(P) {
  if (!P.coups.length) return false;
  const meme = P.memes.pop();
  if (typeof P.coups[P.coups.length - 1] === 'string') defaire(P.pos);
  else reculer(P.pos, meme);
  P.coups.pop(); P.sans.pop(); P.prises.pop(); P.cles.pop(); P.tours.pop(); P.irrev.pop();
  P.fin = null;
  return true;
}

/** Abandon, nulle d'accord, temps… */
export function terminer(P, gagnant, raison) { P.fin = { gagnant, raison }; return P.fin; }

/** Rejoue une partie depuis son départ et ses coups UCI. */
export function rejouer({ depart, coups = [], variante = 'classique' }) {
  const P = creerPartie({ fen: depart, variante });
  for (const u of coups) if (!jouerCoup(P, u)) break;
  return P;
}

export const fen = (P) => versFen(P.pos);
export const enEchecP = (P) => enEchec(P.pos);
export const historiqueUci = (P) => P.coups.map(uci);

/** Texte du résultat : « 1-0 », « 0-1 », « ½-½ ». */
export function resultat(fin) {
  if (!fin) return '*';
  return fin.gagnant === BLANC ? '1-0' : fin.gagnant === NOIR ? '0-1' : '½-½';
}
export function texteFin(fin) {
  if (!fin) return '';
  return fin.raison === 'variante' ? fin.texte : RAISONS[fin.raison] || fin.raison;
}

/** Valeur du matériel de chaque camp et pièces prises (pour l'affichage). */
export function materiel(pos) {
  const V = [0, 1, 3, 3, 5, 9, 0];
  const out = [0, 0];
  for (let s = 0; s < 64; s++) if (pos.b[s]) out[pos.b[s] >> 3] += V[pos.b[s] & 7];
  return out;
}

export { faireCoup, PION, CAVALIER, FOU, TOUR, DAME, ROI };

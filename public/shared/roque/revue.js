/**
 * ROQUE — l'analyse d'une partie finie.
 *
 * Chaque position est évaluée par le moteur (profondeur fixe : le résultat ne
 * dépend que de la partie). Le coup joué est comparé au meilleur coup trouvé,
 * en chances de gain (une perte de 2 pions ne pèse pas pareil à égalité et
 * quand on a déjà une dame de plus).
 */

import { BLANC, NOIR, creerPartie, jouerCoup, coupsPermis, san, uci } from './partie.js';
import { enEchec } from './plateau.js';
import { chercher, MAT, estMat } from './ia.js';

export const NOTES = {
  excellent: { nom: 'Excellent', signe: '!!', couleur: '#3fd18b' },
  bon: { nom: 'Bon', signe: '✓', couleur: '#9bd46a' },
  imprecision: { nom: 'Imprécision', signe: '?!', couleur: '#f2c94c' },
  erreur: { nom: 'Erreur', signe: '?', couleur: '#f2994a' },
  gaffe: { nom: 'Gaffe', signe: '??', couleur: '#eb5757' },
};
/** Un coup spécial (séisme) : le hasard décide, il n'est pas noté. */
export const NOTE_HASARD = { nom: 'Hasard', signe: '≈', couleur: '#b38cff' };
export const noteDe = (k) => NOTES[k] || NOTE_HASARD;

/** Chances de gain (0 à 1) pour une évaluation en centièmes. */
export function chances(cp) {
  if (cp > MAT - 1000) return 1;
  if (cp < -MAT + 1000) return 0;
  return 1 / (1 + Math.pow(10, -cp / 400));
}

/** Le score en centièmes, un mat compté comme un énorme avantage. */
const CP_MAX = 2500;
const enCp = (s) => Math.max(-CP_MAX, Math.min(CP_MAX, s));

/**
 * Ce que coûte un coup (0 à 1). Les chances de gain seules ne voient plus rien
 * quand la partie est déjà jouée (à +15, rendre une tour ne change presque pas
 * les chances) : on y ajoute la perte en matériel, 200 centièmes = 0,1.
 */
export function cout(avant, apres) {
  return Math.max(0, chances(avant) - chances(apres), (enCp(avant) - enCp(apres)) / 2000);
}

export function noter(perte, estMeilleur) {
  if (estMeilleur || perte < 0.02) return 'excellent';
  if (perte < 0.06) return 'bon';
  if (perte < 0.12) return 'imprecision';
  if (perte < 0.22) return 'erreur';
  return 'gaffe';
}

/** Évaluation pour la courbe (point de vue des Blancs, bornée à ±1000). */
const borner = (s) => (estMat(s) ? (s > 0 ? 1000 : -1000) : Math.max(-1000, Math.min(1000, s)));

/**
 * partie : { depart, coups (UCI), variante }
 * o : { prof (4 par défaut), progres(i, n) }
 * → { coups: [...], courbe: [...], bilan: [blanc, noir] }
 */
export function analyserPartie(partie, o = {}) {
  const prof = o.prof ?? 4;
  const P = creerPartie({ fen: partie.depart, variante: partie.variante });
  const n = partie.coups.length;
  const evals = [], meilleurs = [];
  const positions = [];
  // Rejouer en gardant chaque position évaluée.
  const joues = [];
  const evaluerIci = (aussi) => {
    const pos = P.pos;
    if (P.fin) {
      const g = P.fin.gagnant;
      if (g === null || g === undefined) return { s: 0, m: 0 };
      return { s: g === pos.tour ? MAT : -MAT, m: 0 };
    }
    const r = chercher(pos, { prof, variante: P.v, aussi });
    return { s: r.score, m: r.coup, j: r.scoreAussi };
  };
  for (let i = 0; i <= n; i++) {
    o.progres?.(i, n);
    const aussi = i < n ? coupsPermis(P.pos, P.v).find((m) => uci(m) === partie.coups[i]) : 0;
    const e = evaluerIci(aussi);
    evals.push(e.s); joues.push(e.j ?? null);
    meilleurs.push(e.m ? { uci: uci(e.m), san: san(P.pos, e.m, P.v) } : null);
    positions.push(P.pos.tour);
    if (i < n && !jouerCoup(P, partie.coups[i])) break;
  }
  const coups = [];
  const courbe = evals.map((s, i) => borner(positions[i] === BLANC ? s : -s));
  const bilan = [0, 1].map(() => ({ excellent: 0, bon: 0, imprecision: 0, erreur: 0, gaffe: 0, precision: 0, n: 0 }));
  for (let i = 0; i < evals.length - 1; i++) {
    const qui = positions[i];
    // Le coup joué, cherché à la même profondeur que le meilleur (sinon : la position suivante).
    const perte = cout(evals[i], joues[i] ?? -evals[i + 1]);
    const joue = partie.coups[i];
    const best = meilleurs[i];
    const estMeilleur = !!best && best.uci === joue;
    const hasard = !!P.v.action && joue.startsWith(P.v.action.id) && !/^[a-h][1-8]/.test(joue);
    const note = hasard ? 'hasard' : noter(perte, estMeilleur);
    coups.push({ uci: joue, san: P.sans[i], qui, note, perte, meilleur: estMeilleur ? null : best, eval: courbe[i + 1], tour: P.tours[i] });
    if (hasard) continue;
    const b = bilan[qui];
    b[note]++; b.n++; b.precision += 1 - Math.min(1, perte * 2.5);
  }
  for (const b of bilan) b.precision = b.n ? Math.round((b.precision / b.n) * 100) : 0;
  return { coups, courbe, bilan, fin: P.fin };
}

export { BLANC, NOIR, coupsPermis, enEchec };

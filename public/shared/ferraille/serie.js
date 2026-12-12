/**
 * FERRAILLE — la série (tout est inventé) : la saison 1, douze épisodes, sortie entière le 12 décembre 2026.
 * Rien ne se montre avant sa date (la page accepte ?jour=AAAA-MM-JJ).
 * EPISODES : { id (101…112), oeuvre, n, titre, resume, date, scenes, precedent }.
 */

import { EPISODES_A } from './saison1a.js';
import { EPISODES_B } from './saison1b.js';
import { EPISODES_C } from './saison1c.js';

export const SORTIE = '2026-12-12';

export const OEUVRES = [
  { id: 's1', num: 1, nb: 12, titre: 'Saison 1', sousTitre: 'Le robot qui ne tombe pas', episodes: [...EPISODES_A, ...EPISODES_B, ...EPISODES_C] },
];

export const EPISODES = [];
for (const O of OEUVRES) {
  for (let k = 0; k < O.nb; k++) {
    const e = O.episodes[k];
    EPISODES.push({ titre: '', resume: '', scenes: [], ...(e || {}), ecrit: !!e, id: O.num * 100 + k + 1, oeuvre: O.id, n: k + 1, date: SORTIE });
  }
}

// « Précédemment » : six répliques de l'épisode d'avant (déjà vu, donc pas de surprise gâchée).
EPISODES.forEach((e, k) => {
  const avant = EPISODES[k - 1];
  if (!avant) return;
  const choix = [];
  avant.scenes.forEach((sc) => sc.plans.forEach((p) => {
    if (Array.isArray(p) && p[0] && p[2].length >= 24 && p[2].length <= 110 && !p[2].startsWith('(')) choix.push({ qui: p[0], ex: p[1] || 'neutre', texte: p[2], lieu: sc.lieu, moment: sc.moment });
  }));
  const n = Math.min(6, choix.length);
  e.precedent = Array.from({ length: n }, (_, i) => choix[Math.floor(((i + 0.5) * choix.length) / n)]);
});

export function aujourdhui() {
  try { const j = new URLSearchParams(location.search).get('jour'); if (/^\d{4}-\d{2}-\d{2}$/.test(j || '')) return j; } catch { /* hors navigateur */ }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const sorti = (e, jour) => e.date <= jour;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateFr = (d) => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
export function suivantDe(id, jour) {
  const k = EPISODES.findIndex((e) => e.id === id), s = EPISODES[k + 1];
  if (!s) return null;
  if (sorti(s, jour)) return `Épisode ${s.n} : ${s.titre}`;
  return `La suite le ${dateFr(s.date)}`;
}

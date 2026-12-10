/**
 * FIL DE LAME — la série : 3 saisons de 12 épisodes et 2 films (tout est inventé).
 * Les sorties : la saison 1 entière le 10 décembre 2026, le premier film le mardi suivant,
 * puis un épisode chaque mardi (saison 2, puis saison 3), et le second film le mardi d'après.
 * Rien ne se montre avant sa date (la salle n'affiche que ce qui est sorti ; la page accepte ?jour=AAAA-MM-JJ).
 *
 * OEUVRES : [{ id, film, titre, resume, episodes? | scenes? }] dans l'ordre de l'histoire.
 * EPISODES : à plat, { id, oeuvre, n, titre, resume, date, film, scenes }.
 */

import { SAISON1 } from './saison1.js';
import { FILM1 } from './film1.js';
import { SAISON2 } from './saison2.js';
import { SAISON3 } from './saison3.js';
import { FILM2 } from './film2.js';

export const SORTIE = '2026-12-10';
export const PREMIER_MARDI = '2026-12-15';

const plusJours = (d, n) => { const t = new Date(`${d}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

// nb : le nombre d'épisodes prévus (les dates en dépendent, même si l'écriture n'est pas finie).
export const OEUVRES = [
  { id: 's1', num: 1, film: false, nb: 12, ...SAISON1 },
  { id: 'f1', num: 1, film: true, nb: 1, ...FILM1 },
  { id: 's2', num: 2, film: false, nb: 12, ...SAISON2 },
  { id: 's3', num: 3, film: false, nb: 12, ...SAISON3 },
  { id: 'f2', num: 2, film: true, nb: 1, ...FILM2 },
];

/** Tous les épisodes prévus, avec leur date ; `ecrit` dit si son contenu existe déjà. */
export const EPISODES = [];
{
  let mardi = 0;
  for (const O of OEUVRES) {
    const base = O.film ? (O.num === 1 ? 150 : 350) : O.num * 100;
    for (let k = 0; k < O.nb; k++) {
      const e = O.film ? (O.scenes?.length ? { titre: O.titre, resume: O.resume, scenes: O.scenes } : null) : O.episodes?.[k];
      const date = O.id === 's1' ? SORTIE : plusJours(PREMIER_MARDI, 7 * mardi++);
      EPISODES.push({ titre: O.film ? O.titre : '', resume: '', scenes: [], ...(e || {}), ecrit: !!e, id: base + (O.film ? 0 : k + 1), oeuvre: O.id, n: O.film ? 1 : k + 1, film: O.film, date });
    }
  }
}

// « Précédemment » : six répliques réparties dans l'épisode d'avant (déjà vu, donc pas de surprise gâchée).
EPISODES.forEach((e, k) => {
  const avant = EPISODES[k - 1];
  if (!avant || e.film) return;
  const choix = [];
  avant.scenes.forEach((sc) => sc.plans.forEach((p) => {
    if (Array.isArray(p) && p[0] && p[2].length >= 24 && p[2].length <= 110 && !p[2].startsWith('(')) choix.push({ qui: p[0], ex: p[1] || 'neutre', texte: p[2], lieu: sc.lieu, moment: sc.moment });
  }));
  const n = Math.min(6, choix.length);
  e.precedent = Array.from({ length: n }, (_, i) => choix[Math.floor(((i + 0.5) * choix.length) / n)]);
});

/** Le jour d'aujourd'hui (AAAA-MM-JJ), ou celui de ?jour=. */
export function aujourdhui() {
  try { const j = new URLSearchParams(location.search).get('jour'); if (/^\d{4}-\d{2}-\d{2}$/.test(j || '')) return j; } catch { /* hors navigateur */ }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const sorti = (e, jour) => e.date <= jour;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateFr = (d) => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
/** Une œuvre se montre dès son premier épisode sorti, ou une semaine avant (le titre seulement). */
export const debutOeuvre = (id) => EPISODES.find((e) => e.oeuvre === id)?.date;
export const oeuvreAnnoncee = (id, jour) => { const d = debutOeuvre(id); return !!d && plusJours(d, -7) <= jour; };
/** L'aperçu du générique de fin : le titre de l'épisode suivant s'il est sorti, sinon sa date seulement (pas de surprise gâchée). */
export function suivantDe(id, jour) {
  const k = EPISODES.findIndex((e) => e.id === id), s = EPISODES[k + 1];
  if (!s) return null;
  if (sorti(s, jour)) return s.film ? `Le film : ${s.titre}` : `Épisode ${s.n} : ${s.titre}`;
  return `${s.film ? 'Le film' : 'La suite'} le ${dateFr(s.date)}`;
}

/**
 * GRAND ÉCRAN — les réglages communs à toutes les séries (clé `grandecran.reglages`) :
 * taille des sous-titres (variable CSS --ge-st), volume des voix, volume de la musique et des bruitages.
 * Les lecteurs lisent `volume('voix')` / `volume('musique')` ; `surChange` prévient ceux qui gardent un son ouvert.
 */
const CLE = 'grandecran.reglages';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
export const reglages = { sousTitres: 1, voix: 1, musique: 1, ...lire() };
const abonnes = new Set();

export const volume = (k) => { const n = Number(reglages[k]); return Number.isFinite(n) ? Math.max(0, Math.min(1.5, n)) : 1; };
export const surChange = (f) => { abonnes.add(f); return () => abonnes.delete(f); };

export function appliquer() {
  if (typeof document !== 'undefined') document.documentElement.style.setProperty('--ge-st', String(reglages.sousTitres));
}
export function changer(k, v) {
  reglages[k] = Number(v);
  try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch { /* stockage plein */ }
  appliquer();
  for (const f of abonnes) f(k);
}
appliquer();

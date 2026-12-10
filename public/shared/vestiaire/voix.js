/**
 * VESTIAIRE — les voix : une réplique = un MP3 (games/grand-ecran/vestiaire/voix/<clé>.mp3), fait par scripts/vestiaire-voix-piper.mjs.
 * La clé vient de celui qui parle et du texte : si le texte change, la voix sera refaite.
 */
import { crisDe, joueursDuJeu } from './cris.js';

/** La clé d'une réplique (qui : clé de PERSOS, '' pour le narrateur). */
export function cleVoix(qui, texte) {
  const id = qui || 'recit';
  let h = 0x811c9dc5;
  const s = `${id}|${texte}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${id}-${h.toString(36)}`;
}

/** Le texte tel qu'il se dit (une pensée perd ses parenthèses). */
export const texteDit = (t) => t.replace(/^\((.*)\)$/s, '$1').trim();

/** Toutes les répliques à enregistrer (sans doublon) : cases, face-à-face, monologues de la vision, cris pendant le jeu. */
export function repliques(episodes) {
  const vu = new Map();
  const ajouter = (qui, texte) => {
    const dit = texteDit(texte);
    if (!/[\p{L}\p{N}]/u.test(dit)) return;
    const cle = cleVoix(qui, texte);
    if (!vu.has(cle)) vu.set(cle, { cle, id: qui || 'recit', texte: dit, pensee: /^\(.*\)$/s.test(texte) });
  };
  for (const e of episodes) for (const sc of e.scenes) for (const p of sc.plans) {
    if (Array.isArray(p)) { if (!(p[3] || '').includes('sfx')) ajouter(p[0], p[2]); continue; }
    for (const c of p?.repliques || []) ajouter(c[0], c[2]);
    if (p?.vision) for (const ph of p.vision) ajouter(p.qui, ph);
  }
  for (const k of joueursDuJeu(episodes)) for (const l of Object.values(crisDe(k))) for (const t of l) ajouter(k, t);
  return [...vu.values()];
}

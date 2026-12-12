/**
 * FERRAILLE — les voix : une réplique = un MP3 (games/grand-ecran/ferraille/voix/<clé>.mp3), fait par scripts/ferraille-voix-piper.mjs.
 * La clé vient de celui qui parle et du texte : si le texte change, la voix sera refaite.
 */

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

/** Toutes les répliques à enregistrer (sans doublon), « Précédemment » compris (ce sont les mêmes). */
export function repliques(episodes) {
  const vu = new Map();
  for (const e of episodes) for (const sc of e.scenes) for (const p of sc.plans) {
    if (!Array.isArray(p)) continue;
    const dit = texteDit(p[2]);
    if (!/[\p{L}\p{N}]/u.test(dit)) continue;
    const cle = cleVoix(p[0], p[2]);
    if (!vu.has(cle)) vu.set(cle, { cle, id: p[0] || 'recit', texte: dit, pensee: /^\(.*\)$/s.test(p[2]) });
  }
  return [...vu.values()];
}

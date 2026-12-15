/**
 * VESTIAIRE — joue les voix enregistrées (voix/<clé>.mp3, faites par scripts/vestiaire-voix-piper.mjs).
 * Une réplique sans fichier reste en texte seul. Une pensée se dit un peu plus bas, comme dans la tête.
 */
import { volume, surChange } from '../js/reglages.js';
import { cleVoix } from '../../../shared/vestiaire/voix.js';

const DOSSIER = new URL('./voix/', import.meta.url);
let liste = null, listeLue = null;
const tampons = new Map();   // clé → Promise<AudioBuffer|null>
let enCours = null;

/** Lit la liste des répliques enregistrées (une fois). */
export function preparer() {
  if (!liste) {
    liste = new Set();
    listeLue = fetch(new URL('liste.json', DOSSIER)).then((r) => (r.ok ? r.json() : [])).then((l) => { for (const c of l) liste.add(c); }).catch(() => {});
  }
  return listeLue;
}

function tampon(ctx, cle) {
  if (!tampons.has(cle)) tampons.set(cle, fetch(new URL(`${cle}.mp3`, DOSSIER)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null));
  return tampons.get(cle);
}

/** Charge d'avance les voix de ces répliques ([qui, texte], …). */
export function prevoir(ctx, lignes) {
  if (!ctx || !liste) return;
  for (const [qui, texte] of lignes) { const c = cleVoix(qui, texte); if (liste.has(c)) tampon(ctx, c); }
}

export function couper() {
  try { enCours?.stop(); } catch { /* déjà fini */ }
  enCours = null;
}

/** Dit la réplique ; renvoie sa durée en secondes (0 sans voix). Attend au plus 1,5 s qu'elle soit chargée. */
export async function dire(ctx, qui, texte) {
  couper();
  if (!ctx || !liste) return 0;
  const cle = cleVoix(qui, texte);
  if (!liste.has(cle)) return 0;
  const buf = await Promise.race([tampon(ctx, cle), new Promise((r) => setTimeout(() => r(null), 1500))]);
  if (!buf) return 0;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const g = ctx.createGain();
  const pensee = /^\(.*\)$/s.test(texte);
  g.gain.value = (pensee ? 0.7 : 1) * volume('voix');
  if (pensee) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3600;
    s.connect(f).connect(g);
  } else s.connect(g);
  g.connect(ctx.destination);
  s.start();
  enCours = s;
  s.onended = () => { if (enCours === s) enCours = null; };
  return buf.duration;
}

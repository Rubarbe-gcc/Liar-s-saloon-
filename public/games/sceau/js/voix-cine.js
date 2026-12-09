/**
 * SCEAU — joue les voix enregistrées du Cinéma (voix-cine/<cle>.mp3, faites par
 * scripts/sceau-voix-piper.mjs). Une réplique sans fichier reste en texte seul.
 */

import * as S from './sons.js';
import { baisser } from './musique.js';
import { cleVoix, parleur } from '../../../shared/sceau/voixcine.js';

const DOSSIER = new URL('../voix-cine/', import.meta.url);
let liste = null;              // Set des clés présentes
let listeLue = null;           // Promise : la liste est lue
const tampons = new Map();     // clé → Promise<AudioBuffer>
let enCours = null;

/** Lit la liste des répliques enregistrées (une fois). */
export function preparer() {
  if (!liste) {
    liste = new Set();
    listeLue = fetch(new URL('liste.json', DOSSIER)).then((r) => (r.ok ? r.json() : [])).then((l) => { for (const c of l) liste.add(c); }).catch(() => {});
  }
  return listeLue;
}

function tampon(cle) {
  if (!tampons.has(cle)) {
    const ctx = S.contexte();
    if (!ctx) return null;
    tampons.set(cle, fetch(new URL(`${cle}.mp3`, DOSSIER)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null));
  }
  return tampons.get(cle);
}

/** Le son d'une clé enregistrée (Promise<AudioBuffer|null>), ou null si elle n'est pas dans la liste (après preparer). */
export const charger = (cle) => (liste?.has(cle) ? tampon(cle) : null);

const cleDe = (scene, plan) => (plan?.t ? cleVoix(parleur(scene, plan), plan.t) : null);

/** La part des répliques de ces scènes qui ont leur voix (0 à 1), une fois la liste lue (preparer). */
export function partVoix(scenes) {
  let n = 0, v = 0;
  for (const sc of scenes) for (const p of sc.plans) { const cle = cleDe(sc, p); if (!cle) continue; n++; if (liste?.has(cle)) v++; }
  return n ? v / n : 0;
}

/** Charge à l'avance les prochaines répliques (n plans). */
export function prevoir(scenes, iScene, iPlan, n = 4) {
  if (!liste) return;
  for (let s = iScene, p = iPlan, k = 0; s < scenes.length && k < n; p++) {
    if (p >= scenes[s].plans.length) { s++; p = -1; continue; }
    const cle = cleDe(scenes[s], scenes[s].plans[p]);
    if (cle && liste.has(cle)) { tampon(cle); k++; }
  }
}

/** Coupe la réplique en cours. */
export function taire() {
  if (enCours?.src) { try { enCours.src.stop(); } catch { /* déjà fini */ } }
  enCours = null;
  baisser(false);
}

/**
 * Dit la réplique du plan. Rend { pret, fin } : tant que `pret` est faux, la voix se charge ;
 * ensuite `fin` = l'heure (temps du plan, en s) où elle se termine. null s'il n'y a pas de voix.
 */
export function dire(scene, plan) {
  taire();
  const cle = cleDe(scene, plan);
  if (!cle || !S.estActif() || !S.contexte()) return null;
  preparer();
  const v = { pret: false, fin: 0, depuis: performance.now() };
  enCours = v;
  listeLue.then(() => (liste.has(cle) ? tampon(cle) : null)).then((buf) => {
    if (enCours !== v) return;
    if (!buf) { v.pret = true; return; }
    v.src = S.tampon(buf, { v: 1.8 });
    if (v.src) { baisser(true); v.src.onended = () => { if (enCours === v) baisser(false); }; }
    v.debut = performance.now();
    v.duree = buf.duration;
    v.pret = true;
  });
  return v;
}

/**
 * FERRAILLE : les voix de la série avec Piper (synthèse vocale libre, sur le PC : gratuit, sans clé, sans limite).
 * Même Piper et même modèle que SCEAU (scripts/voix-sceau/piper/, pas sur GitHub).
 *   node scripts/ferraille-voix-piper.mjs              → toutes les répliques (remplace les fichiers)
 *   node scripts/ferraille-voix-piper.mjs --manquantes → seulement celles qui n'ont pas de fichier
 *   node scripts/ferraille-voix-piper.mjs --qui=nadia  → un seul personnage
 * Sortie : public/games/grand-ecran/ferraille/voix/<clé>.mp3 et liste.json (lu par le lecteur).
 * N'affiche que des nombres (rien de l'histoire).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Mp3Encoder } from '@breezystack/lamejs';
import { EPISODES } from '../public/shared/ferraille/serie.js';
import { PERSOS } from '../public/shared/ferraille/monde.js';
import { repliques } from '../public/shared/ferraille/voix.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PIPER = path.join(ICI, 'voix-sceau', 'piper');
const MODELE = path.join(PIPER, 'fr_FR-mls-medium.onnx');
const TMP = path.join(ICI, 'voix-sceau', 'piper-wav-ferraille');
const SORTIE = path.join(ICI, '..', 'public', 'games', 'grand-ecran', 'ferraille', 'voix');
const LISTE = path.join(SORTIE, 'liste.json');
const val = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];

/* Le casting : [voix du modèle (0-124), durée visée pour la phrase d'essai (4,5 = très vif, 8 = très lent)]. */
const CASTING = {
  recit: [80, 7.2], nadia: [34, 5.8], leo: [7, 5], gaspard: [105, 7.4], sabatier: [65, 7.4], kessler: [55, 6.8], morel: [27, 6.8],
  camille: [53, 6.2], dede: [38, 5.8], veuve: [17, 7], selma: [41, 5.3], bruno: [0, 5.8], roche: [5, 6.6], speaker: [64, 4.9],
  journaliste: [19, 6.2], homme: [6, 7.4], arbitre: [21, 6],
};
/* Les autres joueurs et les remplaçants : une voix tirée de leur clé, toujours la même. */
const AUTRES = [6, 38, 84, 103, 116, 123, 10, 35];
const DUREES = { 0: 7.47, 4: 10.11, 5: 14.42, 6: 9.41, 7: 7.68, 8: 9.87, 10: 11.13, 13: 6.95, 17: 9.07, 19: 9.73, 21: 7.73, 22: 11.58, 24: 15.35, 26: 7.51, 27: 9.89, 28: 7.78, 30: 4.97, 34: 6.55, 35: 10.69, 36: 7.99, 37: 8.27, 38: 8.41, 41: 7.09, 42: 10.67, 49: 7.73, 53: 6.36, 55: 8.13, 56: 8.92, 62: 13.35, 63: 9.47, 64: 8.69, 65: 13.55, 68: 8.81, 80: 9.25, 84: 13.65, 90: 9.54, 92: 9.3, 103: 8.54, 105: 10, 108: 11.68, 116: 9.96, 121: 12.28, 123: 9.78 };
function casting(id) {
  if (CASTING[id]) return CASTING[id];
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [AUTRES[h % AUTRES.length], 5.6 + ((h >>> 5) % 5) * 0.2];
}
/** La vitesse (length_scale de Piper) : plus vite quand on crie, plus lent quand on hésite ou qu'on pense. */
function vitesse(r) {
  const [voix, vise] = casting(r.id);
  let ls = Math.min(1.15, Math.max(0.45, vise / DUREES[voix]));
  if (/!/.test(r.texte)) ls *= 0.9;
  else if (/…\s*$/.test(r.texte)) ls *= 1.08;
  if (r.pensee) ls *= 1.04;
  return { voix, ls: +ls.toFixed(2) };
}

/* ---------------- Piper : un lancement par groupe (même voix, même vitesse) ---------------- */
function piper(voix, ls, lignes) {
  return new Promise((ok, ko) => {
    const p = spawn(path.join(PIPER, 'piper', 'piper.exe'), ['-m', MODELE, '--json-input', '-q', '--length_scale', String(ls), '--sentence_silence', '0.25'], { cwd: TMP, stdio: ['pipe', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', ko);
    p.on('close', (c) => (c ? ko(new Error(err.slice(-300))) : ok()));
    for (const l of lignes) p.stdin.write(`${JSON.stringify({ text: l.texte, speaker_id: voix, output_file: path.join(TMP, `${l.cle}.wav`) })}\n`);
    p.stdin.end();
  });
}

/** Un filtre (biquad, formules RBJ) appliqué sur place. gain en dB pour la cloche et le plateau. */
function filtre(x, taux, type, f, q, gain = 0) {
  const w = (2 * Math.PI * f) / taux, cs = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (gain / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'passeHaut') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'cloche') { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }
  else { const r = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) + (A - 1) * cs + r); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - r); a0 = (A + 1) - (A - 1) * cs + r; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - r; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
}

/** WAV de Piper → MP3, volume égalisé (toutes les voix au même niveau), silences du bout rognés. */
function enMp3(wav) {
  let p = 12, taux = 22050, data = null;
  while (p < wav.length - 8) {
    const id = wav.toString('ascii', p, p + 4), n = wav.readUInt32LE(p + 4);
    if (id === 'fmt ') taux = wav.readUInt32LE(p + 12);
    if (id === 'data') { data = wav.subarray(p + 8, p + 8 + n); break; }
    p += 8 + n;
  }
  let x = new Float32Array(data.length >> 1);
  for (let i = 0; i < x.length; i++) x[i] = data.readInt16LE(i * 2) / 32768;
  const seuil = 0.01;
  let a = 0, b = x.length - 1;
  while (a < b && Math.abs(x[a]) < seuil) a++;
  while (b > a && Math.abs(x[b]) < seuil) b--;
  x = x.subarray(Math.max(0, a - Math.round(taux * 0.05)), Math.min(x.length, b + Math.round(taux * 0.12)));
  // Plus net : on coupe le grave qui empâte (< 110 Hz) et on pousse la zone des consonnes (2,5-5 kHz).
  x = Float32Array.from(x);
  filtre(x, taux, 'passeHaut', 110, 0.7);
  filtre(x, taux, 'cloche', 3200, 1, 6);
  filtre(x, taux, 'plateauAigu', 6000, 0.7, 3);
  let e = 0, n = 0;
  for (const v of x) if (Math.abs(v) > 0.02) { e += v * v; n++; }
  const g = 0.17 / Math.max(Math.sqrt(e / Math.max(1, n)), 1e-4);
  // Plus fort : le niveau moyen monte, les pointes sont arrondies (pas de saturation).
  const pcm = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) pcm[i] = Math.round(Math.tanh(x[i] * g) * 0.97 * 32767);
  const enc = new Mp3Encoder(1, taux, 56), out = [];
  for (let i = 0; i < pcm.length; i += 1152) { const m = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (m.length) out.push(Buffer.from(m)); }
  const f = enc.flush(); if (f.length) out.push(Buffer.from(f));
  return Buffer.concat(out);
}

/* ---------------- Les répliques ---------------- */
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(SORTIE, { recursive: true });
const liste = new Set(fs.existsSync(LISTE) ? JSON.parse(fs.readFileSync(LISTE, 'utf8')) : []);
let toutes = repliques(EPISODES);
if (val('qui')) toutes = toutes.filter((r) => r.id === val('qui'));
if (process.argv.includes('--manquantes')) toutes = toutes.filter((r) => !liste.has(r.cle));
const inconnus = toutes.filter((r) => r.id !== 'recit' && !PERSOS[r.id]).length;
if (inconnus) console.log(`${inconnus} répliques d'un personnage inconnu.`);

const groupes = new Map();
for (const r of toutes) {
  const { voix, ls } = vitesse(r);
  const k = `${voix}|${ls}`;
  if (!groupes.has(k)) groupes.set(k, { voix, ls, lignes: [] });
  groupes.get(k).lignes.push(r);
}
console.log(`${toutes.length} répliques, ${groupes.size} passages de Piper.`);

let fait = 0, rate = 0;
const file = [...groupes.values()];
async function ouvrier() {
  for (let g; (g = file.shift());) {
    try { await piper(g.voix, g.ls, g.lignes); } catch (e) { console.log(`Piper a raté (voix ${g.voix}) : ${e.message}`); }
    for (const r of g.lignes) {
      const w = path.join(TMP, `${r.cle}.wav`);
      if (!fs.existsSync(w)) { rate++; continue; }
      fs.writeFileSync(path.join(SORTIE, `${r.cle}.mp3`), enMp3(fs.readFileSync(w)));
      fs.unlinkSync(w);
      liste.add(r.cle); fait++;
    }
    process.stdout.write(`\r${fait}/${toutes.length}`);
  }
}
await Promise.all(Array.from({ length: 4 }, ouvrier));
// La liste ne garde que les répliques qui existent encore dans la série.
const encore = new Set(repliques(EPISODES).map((r) => r.cle));
fs.writeFileSync(LISTE, JSON.stringify([...liste].filter((c) => encore.has(c)).sort()));
console.log(`\nFini : ${fait} voix${rate ? `, ${rate} ratées (relancer avec --manquantes)` : ''}.`);

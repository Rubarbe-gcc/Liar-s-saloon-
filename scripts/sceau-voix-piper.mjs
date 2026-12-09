/**
 * SCEAU : les voix du Cinéma avec Piper (synthèse vocale libre, sur le PC : gratuit, sans clé, sans limite).
 * Piper et le modèle français à 125 voix (fr_FR-mls-medium) sont dans scripts/voix-sceau/piper/ (pas sur GitHub).
 *   node scripts/sceau-voix-piper.mjs              → toutes les répliques et les cris (remplace les fichiers)
 *   node scripts/sceau-voix-piper.mjs --manquantes → seulement celles qui n'ont pas de fichier
 *   node scripts/sceau-voix-piper.mjs --qui=come   → un seul personnage
 * Sortie : public/games/sceau/voix-cine/<cle>.mp3 et liste.json (mêmes clés que le script Gemini).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Mp3Encoder } from '@breezystack/lamejs';
import { FILMS, EPISODES } from '../public/shared/sceau/cinema.js';
import { repliques, crisAEnregistrer } from '../public/shared/sceau/voixcine.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PIPER = path.join(ICI, 'voix-sceau', 'piper');
const MODELE = path.join(PIPER, 'fr_FR-mls-medium.onnx');
const TMP = path.join(ICI, 'voix-sceau', 'piper-wav');
const SORTIE = path.join(ICI, '..', 'public', 'games', 'sceau', 'voix-cine');
const LISTE = path.join(SORTIE, 'liste.json');
const val = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];

/*
 * Le casting : [voix du modèle (0-124), durée visée en secondes pour la phrase d'essai].
 * Les voix ont été choisies par leur hauteur (graves < 130 Hz, aiguës > 160 Hz), un fond propre
 * et leur débit ; la durée visée règle la vitesse (4,5 = très vif, 8 = très lent).
 * Mesures de chaque voix (durée de la phrase d'essai à vitesse normale) : DUREES.
 */
const CASTING = {
  recit: [80, 7.2], come: [90, 5.6], pernelle: [34, 5.6], nihil: [6, 7.8], clarisse: [4, 6.6],
  isaure: [37, 6.6], rosalind: [56, 7], lucie: [53, 6], hector: [27, 6.6], aldric: [28, 6.2],
  gedeon: [5, 6.6], wilhelmine: [55, 7], ombeline: [17, 7], fergus: [0, 5.8], cyprien: [108, 6.4],
  silas: [36, 6.2], theo: [7, 5.2], tobias: [84, 7.4], ysolde: [49, 6], corentin: [64, 5.2],
  maelle: [121, 6.6], selene: [92, 6.6], bastien: [63, 7], lysandre: [30, 5.8], ilian: [13, 6.6],
  vesna: [26, 6.4], oriane: [22, 5.8], gaspard: [105, 7.6], nell: [68, 5.6], margaux: [19, 6.6],
  melisse: [41, 5.2], baptiste: [21, 5.8], octave: [103, 5.8], ninon: [62, 6.6], barnabe: [38, 6],
  salome: [24, 6.4], philemon: [116, 5.4], odile: [8, 6.8], malcendre: [65, 8],
  brumeux: [35, 6], chefbrume: [123, 6], ferrailleur: [10, 6],
};
const DEFAUT = [42, 6.2];
const DUREES = { 0: 7.47, 4: 10.11, 5: 14.42, 6: 9.41, 7: 7.68, 8: 9.87, 10: 11.13, 13: 6.95, 17: 9.07, 19: 9.73, 21: 7.73, 22: 11.58, 24: 15.35, 26: 7.51, 27: 9.89, 28: 7.78, 30: 4.97, 34: 6.55, 35: 10.69, 36: 7.99, 37: 8.27, 38: 8.41, 41: 7.09, 42: 10.67, 49: 7.73, 53: 6.36, 55: 8.13, 56: 8.92, 62: 13.35, 63: 9.47, 64: 8.69, 65: 13.55, 68: 8.81, 80: 9.25, 84: 13.65, 90: 9.54, 92: 9.3, 103: 8.54, 105: 10, 108: 11.68, 116: 9.96, 121: 12.28, 123: 9.78 };

/** La vitesse (length_scale de Piper) : plus vite quand on crie, plus lent quand on hésite. */
function vitesse(id, texte, cri) {
  const [voix, vise] = CASTING[id] || DEFAUT;
  let ls = Math.min(1.15, Math.max(0.45, vise / DUREES[voix]));
  if (cri) ls *= cri === 'ko' ? 1.1 : 0.85;
  else if (/!/.test(texte)) ls *= 0.92;
  else if (/…\s*$|\.\.\.\s*$/.test(texte)) ls *= 1.08;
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
const vu = new Set();
const sans = (l) => l.filter((x) => !vu.has(x.cle) && vu.add(x.cle));
let toutes = [
  ...EPISODES.flatMap((e) => sans(repliques([e.scenes]))),
  ...FILMS.flatMap((f) => sans(repliques([f.scenes]))),
  ...sans(crisAEnregistrer()),
];
toutes = toutes.filter((r) => /[\p{L}\p{N}]/u.test(r.texte));   // « … » seul : rien à dire
if (val('qui')) toutes = toutes.filter((r) => r.id === val('qui'));
if (process.argv.includes('--manquantes')) toutes = toutes.filter((r) => !liste.has(r.cle));

const groupes = new Map();
for (const r of toutes) {
  const { voix, ls } = vitesse(r.id, r.texte, r.cri);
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
fs.writeFileSync(LISTE, JSON.stringify([...liste].sort()));
console.log(`\nFini : ${fait} voix${rate ? `, ${rate} ratées (relancer avec --manquantes)` : ''}.`);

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
const MODELES = { siwis: 'fr_FR-siwis-medium.onnx', tom: 'fr_FR-tom-medium.onnx', upmc: 'fr_FR-upmc-medium.onnx' };
const TMP = path.join(ICI, 'voix-sceau', 'piper-wav-ferraille');
const SORTIE = path.join(ICI, '..', 'public', 'games', 'grand-ecran', 'ferraille', 'voix');
const LISTE = path.join(SORTIE, 'liste.json');
const val = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];

/*
 * Le casting. Quatre voix nettes de Piper (le modèle mls, issu de livres audio, était presque incompréhensible :
 * 28 % des mots compris par la reconnaissance vocale de Windows, contre ~65 % pour celles-ci) :
 * siwis (femme), tom (homme), upmc 0 (Jessica, femme), upmc 1 (Pierre, homme).
 * Chaque personnage : [voix, hauteur (× ; possible mais laissée à 1, voir plus bas), vitesse (length_scale, 1 = normal, plus = plus lent)].
 */
const VOIX = { S: ['siwis'], T: ['tom'], J: ['upmc', 0], P: ['upmc', 1] };
// Hauteur à 1 partout sauf Léo (un enfant : siwis ×1,12, mesuré sur 995 mots : 27 % compris contre 28 % avec sa voix d'avant). Décaler la hauteur (même de 4 %) fait perdre des mots compris (mesuré : 38 % → 32 %, et 33 % → 11 % à 0,85).
const CASTING = {
  recit: ['P', 1, 1.08], nadia: ['J', 1, 1.02], leo: ['S', 1.12, 0.95], gaspard: ['T', 1, 1.12], sabatier: ['P', 1, 1.04],
  kessler: ['S', 1, 1.1], morel: ['T', 1, 1.05], camille: ['J', 1, 1.06], dede: ['T', 1, 0.97], veuve: ['J', 1, 1.12],
  selma: ['S', 1, 0.97], bruno: ['P', 1, 1.0], roche: ['T', 1, 1.08], speaker: ['P', 1, 0.95], journaliste: ['J', 1, 1.0],
  homme: ['P', 1, 1.1], arbitre: ['T', 1, 1.0],
};
/* Les autres : une voix tirée de leur clé, toujours la même. */
function casting(id) {
  if (CASTING[id]) return CASTING[id];
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [['T', 'P', 'S', 'J'][h % 4], 1, 0.98 + ((h >>> 3) % 5) * 0.03];
}
/** La vitesse : un peu plus vite quand on crie, plus lent quand on hésite ou qu'on pense. */
function vitesse(r) {
  const [v0, h0, base] = casting(r.id);
  const v = val('voix') || v0; // --voix=S : essayer une autre voix (pour comparer)
  const haut = val('haut') ? Number(val('haut')) : h0; // --haut=1 : sans décalage (pour comparer)
  let ls = base;
  if (/!/.test(r.texte)) ls *= 0.93;
  else if (/…\s*$/.test(r.texte)) ls *= 1.06;
  if (r.pensee) ls *= 1.04;
  // Piper parle plus lentement de « haut », puis le décalage de hauteur rend la vitesse voulue.
  return { voix: v, haut, ls: +(ls * haut).toFixed(3) };
}

/* ---------------- Piper : un lancement par groupe (même voix, même vitesse) ---------------- */
function piper(v, ls, lignes) {
  const [modele, locuteur] = VOIX[v];
  return new Promise((ok, ko) => {
    const p = spawn(path.join(PIPER, 'piper', 'piper.exe'), ['-m', path.join(PIPER, MODELES[modele]), '--json-input', '-q', '--length_scale', String(ls), '--sentence_silence', '0.3'], { cwd: TMP, stdio: ['pipe', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', ko);
    p.on('close', (c) => (c ? ko(new Error(err.slice(-300))) : ok()));
    for (const l of lignes) p.stdin.write(`${JSON.stringify({ text: texteAdit(l.texte), ...(locuteur != null ? { speaker_id: locuteur } : {}), output_file: path.join(TMP, `${l.cle}.wav`) })}\n`);
    p.stdin.end();
  });
}
/** Ce que Piper lit mieux : les sigles épelés, pas de tirets ni de parenthèses. */
function texteAdit(t) {
  return t.replace(/^\(|\)$/g, '').replace(/K\.-O\./g, 'K.O.').replace(/\s—\s/g, ', ').replace(/—/g, ', ').replace(/\s+/g, ' ').trim();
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
let dernier = null;
/** Écrit un fichier ; Windows le tient parfois ouvert un instant (antivirus, aperçu) : on réessaie. */
function ecrire(f, buf) {
  for (let k = 0; ; k++) {
    try { fs.writeFileSync(f, buf); return; } catch (e) { if (k >= 8) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250 * (k + 1)); }
  }
}
/** Pour vérifier : WAV de la dernière voix encodée. */
function enWav({ pcm, taux }) {
  const h = Buffer.alloc(44), n = pcm.length * 2;
  h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(taux, 24); h.writeUInt32LE(taux * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40);
  return Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, n)]);
}
function enMp3(wav, haut = 1) {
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
  // La hauteur : on relit le son plus vite (aigu) ou plus lentement (grave), par interpolation.
  if (haut !== 1) { const n = Math.floor((x.length - 1) / haut), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * haut, k = Math.floor(p), f = p - k; y[i] = x[k] * (1 - f) + x[k + 1] * f; } x = y; }
  // Plus net : on coupe le grave qui empâte (< 110 Hz) et on pousse la zone des consonnes (2,5-5 kHz).
  x = Float32Array.from(x);
  filtre(x, taux, 'passeHaut', 110, 0.7);
  filtre(x, taux, 'cloche', 3200, 1, 3);
  filtre(x, taux, 'plateauAigu', 6000, 0.7, 1.5);
  let e = 0, n = 0;
  for (const v of x) if (Math.abs(v) > 0.02) { e += v * v; n++; }
  const g = 0.17 / Math.max(Math.sqrt(e / Math.max(1, n)), 1e-4);
  // Plus fort : le niveau moyen monte, les pointes sont arrondies (pas de saturation).
  const pcm = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) pcm[i] = Math.round(Math.tanh(x[i] * g) * 0.97 * 32767);
  dernier = { pcm, taux };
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
  const { voix, ls, haut } = vitesse(r);
  const k = `${voix}|${ls}|${haut}`;
  if (!groupes.has(k)) groupes.set(k, { voix, ls, haut, lignes: [] });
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
      const mp3 = enMp3(fs.readFileSync(w), g.haut);
      if (!val('wav')) ecrire(path.join(SORTIE, `${r.cle}.mp3`), mp3);
      if (val('wav')) { fs.writeFileSync(path.join(val('wav'), `${r.id}-${r.cle}.wav`), enWav(dernier)); fs.appendFileSync(path.join(val('wav'), 'textes.tsv'), `${r.id}-${r.cle}\t${r.texte}\n`); if (val('brut')) fs.copyFileSync(w, path.join(val('brut'), `${r.id}-${r.cle}.wav`)); }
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

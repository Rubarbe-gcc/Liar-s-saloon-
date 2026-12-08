#!/usr/bin/env node
/**
 * SCEAU — enregistre les voix du Cinéma (film + série) avec Gemini TTS (gratuit).
 *
 * À lancer soi-même, avec sa clé (créée sur https://aistudio.google.com/apikey) :
 *   $env:GEMINI_API_KEY = "ta-cle"
 *   node scripts/sceau-voix-gemini.mjs --essai      (3 répliques pour écouter d'abord)
 *   node scripts/sceau-voix-gemini.mjs              (tout ; on peut le relancer : il reprend où il s'est arrêté)
 *
 * Après les répliques, il enregistre les cris de combat de chaque personnage (voixcine.js, CRIS), avec la même voix.
 * Options : --essai, --sans-cris, --max=N (au plus N répliques ce coup-ci), --modele=<id>, --attendre (à la limite du jour, attend et reprend tout seul).
 * Le plus simple : double-cliquer sur scripts/Voix SCEAU.cmd (demande la clé une fois, puis tourne jusqu au bout).
 * Sortie : public/games/sceau/voix-cine/<cle>.mp3 et liste.json (lu par le jeu).
 * Le WAV d'origine est gardé dans scripts/voix-sceau/wav/ (pas envoyé sur le site).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mp3Encoder } from '@breezystack/lamejs';
import { FILMS, EPISODES } from '../public/shared/sceau/cinema.js';
import { repliques, castingDe, emotionDe, crisAEnregistrer, JEU_CRIS } from '../public/shared/sceau/voixcine.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ICI, '..', 'public', 'games', 'sceau', 'voix-cine');
const WAV = path.join(ICI, 'voix-sceau', 'wav');
const LISTE = path.join(SORTIE, 'liste.json');
const arg = (k) => process.argv.find((a) => a === `--${k}` || a.startsWith(`--${k}=`));
const val = (k, d) => { const a = arg(k); return a && a.includes('=') ? a.split('=')[1] : d; };
const MODELES = [val('modele', 'gemini-3.8-flash-tts'), 'gemini-3.8-flash-lite-tts'];
const CLE = (process.env.GEMINI_API_KEY || '').trim();
if (!CLE) { console.error('Il manque la clé : $env:GEMINI_API_KEY = "ta-cle" (https://aistudio.google.com/apikey)'); process.exit(1); }

fs.mkdirSync(SORTIE, { recursive: true });
fs.mkdirSync(WAV, { recursive: true });
const liste = new Set(fs.existsSync(LISTE) ? JSON.parse(fs.readFileSync(LISTE, 'utf8')) : []);
const sauver = () => fs.writeFileSync(LISTE, JSON.stringify([...liste].sort()));

// Dans l'ordre où on les regarde : chaque épisode en entier (le 1, puis le 2…), puis les cris des combats, puis les films.
// `g` = le groupe : les lots ne mélangent jamais deux groupes, pour qu'un épisode soit fini avant de passer au suivant.
const vuCle = new Set();
const groupe = (lignes, g) => lignes.filter((x) => !vuCle.has(x.cle) && vuCle.add(x.cle)).map((x) => ({ ...x, g }));
let toutes = [
  // Les épisodes par blocs de trois (1-3, 4-6, 7-9, 10…) : un personnage a plus de répliques par bloc, donc moins de demandes
  // (la limite gratuite compte les demandes, pas les répliques).
  ...EPISODES.flatMap((e) => groupe(repliques([e.scenes]), `bloc${Math.ceil(e.n / 3)}`)),
  ...(arg('sans-cris') ? [] : groupe(crisAEnregistrer(), 'cris')),
  ...FILMS.flatMap((f) => groupe(repliques([f.scenes]), f.id)),
];
if (arg('essai')) {
  const un = (id) => toutes.find((r) => r.id === id && /!/.test(r.texte)) || toutes.find((r) => r.id === id);
  toutes = [un('recit'), un('come'), un('pernelle')].filter(Boolean);
}
const aFaire = toutes.filter((r) => !liste.has(r.cle)).slice(0, +val('max', 1e9));
console.log(`${toutes.length} répliques, ${toutes.length - aFaire.length} déjà faites, ${aFaire.length} à enregistrer.`);

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Le temps jusqu'au prochain minuit heure du Pacifique (+5 min). */
function attenteJusquaReset() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour12: false, hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
  const ecoule = ((p.hour % 24) * 3600 + p.minute * 60 + p.second) * 1000;
  return 86400000 - ecoule + 5 * 60000;
}
let modele = 0;

/** Une demande à Gemini : une réplique seule, ou un lot de répliques du même personnage séparées par de longs silences. */
async function dire(id, textes, cris = null) {
  const c = castingDe(id);
  const seul = textes.length === 1;
  const style = cris
    ? (seul ? `${c.style}. ${JEU_CRIS[cris[0]]} : un cri de combat d'animé, pas un mot.`
      : `${c.style}. Pas des mots : des cris de combat d'animé, très expressifs. Dans l'ordre : ${cris.map((k, i) => `${i + 1}) ${JEU_CRIS[k]}`).join(' ; ')}. Un long silence entre chaque cri.`)
    : seul
    ? `${c.style}. Cette réplique : ${emotionDe(textes[0])}. En français.`
    : `${c.style}. Jeu très expressif de doublage d'animé : chaque réplique avec sa propre émotion (criée quand elle finit par « ! », à voix basse quand elle finit par « … »). Un long silence entre chaque réplique. En français.`;
  const corps = {
    model: MODELES[modele],
    input: [{ type: 'user_input', content: [{ type: 'text', text: seul ? textes[0] : textes.join('\n<long pause>\n'), annotations: [{ type: 'speech_metadata', style }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: c.voix }] },
  };
  for (let essai = 0; essai < 8; essai++) {
    const rep = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', headers: { 'x-goog-api-key': CLE, 'Content-Type': 'application/json' }, body: JSON.stringify(corps),
    });
    if (rep.ok) {
      const j = await rep.json();
      const audio = (j.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []).filter((x) => x.type === 'audio').pop();
      if (!audio?.data) throw new Error('réponse sans audio');
      return Buffer.from(audio.data, 'base64');
    }
    const texte = await rep.text();
    if ((rep.status === 404 || rep.status === 400 && /model/i.test(texte)) && modele < MODELES.length - 1) { modele += 1; corps.model = MODELES[modele]; console.log(`  modèle introuvable, essai avec ${corps.model}`); continue; }
    if (rep.status === 429) {
      if (/per.?day|PerDay|daily/i.test(texte)) {
        sauver();
        // Chaque modèle a sa propre limite du jour : on passe au suivant avant d'attendre.
        if (modele < MODELES.length - 1) { modele += 1; corps.model = MODELES[modele]; console.log(`\n  limite du jour pour ce modèle, je continue avec ${corps.model}`); essai = -1; continue; }
        modele = 0; corps.model = MODELES[0];
        if (!arg('attendre')) { console.log('\nLa limite gratuite du jour est atteinte. Relance la même commande demain : le script reprend où il s\'est arrêté.'); process.exit(0); }
        // La limite se remet à zéro à minuit heure du Pacifique (9 h en France) : on attend, puis on continue.
        const ms = attenteJusquaReset();
        console.log(`\nLimite du jour atteinte. Je reprends tout seul vers ${new Date(Date.now() + ms).toLocaleString('fr-FR')} (laisse le PC allumé).`);
        await pause(ms); essai = -1; continue;
      }
      const s = 20 * (essai + 1);
      console.log(`  trop de demandes d'un coup, pause de ${s} s…`); await pause(s * 1000); continue;
    }
    if (rep.status >= 500) { await pause(5000); continue; }
    throw new Error(`${rep.status} ${texte.slice(0, 300)}`);
  }
  throw new Error('trop d\'échecs de suite');
}

/** Le WAV (RIFF, 16 bits) → MP3 mono 40 kb/s. */
function enMp3(wav) {
  let p = 12, taux = 24000, canaux = 1, data = null;
  while (p < wav.length - 8) {
    const id = wav.toString('ascii', p, p + 4), n = wav.readUInt32LE(p + 4);
    if (id === 'fmt ') { canaux = wav.readUInt16LE(p + 10); taux = wav.readUInt32LE(p + 12); }
    if (id === 'data') { data = wav.subarray(p + 8, p + 8 + Math.min(n, wav.length - p - 8)); break; }
    p += 8 + n + (n & 1);
  }
  if (!data) { data = wav; } // pas d'en-tête : PCM brut
  const n = Math.floor(data.length / 2 / canaux), pcm = new Int16Array(n);
  for (let i = 0; i < n; i++) pcm[i] = data.readInt16LE(i * 2 * canaux);
  const enc = new Mp3Encoder(1, taux, 40), morceaux = [];
  for (let i = 0; i < n; i += 1152) { const b = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (b.length) morceaux.push(Buffer.from(b)); }
  const f = enc.flush(); if (f.length) morceaux.push(Buffer.from(f));
  return Buffer.concat(morceaux);
}

/** Le PCM 16 bits d'un WAV : { taux, pcm }. */
function lirePcm(wav) {
  let p = 12, taux = 24000, data = wav;
  while (p < wav.length - 8) {
    const id = wav.toString('ascii', p, p + 4), n = wav.readUInt32LE(p + 4);
    if (id === 'fmt ') taux = wav.readUInt32LE(p + 12);
    if (id === 'data') { data = wav.subarray(p + 8, p + 8 + Math.min(n, wav.length - p - 8)); break; }
    p += 8 + n + (n & 1);
  }
  const pcm = new Int16Array(Math.floor(data.length / 2));
  for (let i = 0; i < pcm.length; i++) pcm[i] = data.readInt16LE(i * 2);
  return { taux, pcm };
}
function enWav(pcm, taux) {
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(taux, 24); b.writeUInt32LE(taux * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++) b.writeInt16LE(pcm[i], 44 + i * 2);
  return b;
}

/**
 * Découpe l'audio d'un lot en n répliques : on cherche les n − 1 plus longs silences (fenêtres de 10 ms).
 * Rend null si le découpage n'est pas sûr (pas assez de silences, morceau trop court ou trop long pour son texte).
 */
function decouper(wav, textes) {
  const { taux, pcm } = lirePcm(wav), n = textes.length, f = Math.round(taux / 100);
  const nf = Math.floor(pcm.length / f), rms = new Float32Array(nf);
  let max = 0;
  for (let k = 0; k < nf; k++) { let s = 0; for (let i = k * f; i < (k + 1) * f; i++) s += pcm[i] * pcm[i]; rms[k] = Math.sqrt(s / f); max = Math.max(max, rms[k]); }
  const seuil = max * 0.03, silences = [];
  let debut = -1;
  for (let k = 0; k <= nf; k++) {
    const calme = k < nf && rms[k] < seuil;
    if (calme && debut < 0) debut = k;
    if (!calme && debut >= 0) { if (debut > 0 && k < nf && k - debut >= 20) silences.push({ debut, fin: k, long: k - debut }); debut = -1; }
  }
  if (silences.length < n - 1) return null;
  // Les coupures : parmi tous les silences, la suite de n − 1 qui donne à chaque morceau une durée
  // proche de ce que son texte laisse attendre (au débit moyen du lot), en préférant les longs silences.
  const parle = rms.filter((v) => v >= seuil).length / 100;
  const lettres = textes.map((t) => t.replace(/[^\p{L}\p{N}]/gu, '').length + 3), totalL = lettres.reduce((a, b) => a + b, 0);
  const attendu = lettres.map((l) => (l / totalL) * parle);
  const C = silences.map((s) => ({ ...s, mil: Math.round((s.debut + s.fin) / 2) }));
  const dureeEntre = (a, z) => { let d = 0; for (let k = a; k < z; k++) if (rms[k] >= seuil) d++; return d / 100; };
  const ecart = (i, a, z) => { const d = Math.max(0.1, dureeEntre(a, z)); return Math.log(d / attendu[i]) ** 2; };
  // cout[j][c] : la meilleure façon de finir le morceau j sur le silence c.
  const cout = [], prec = [];
  for (let j = 0; j < n - 1; j++) {
    cout.push(new Array(C.length).fill(Infinity)); prec.push(new Array(C.length).fill(-1));
    for (let c = 0; c < C.length; c++) {
      const bonus = -0.6 * Math.log(C[c].long / 20);
      if (j === 0) { cout[0][c] = ecart(0, 0, C[c].mil) + bonus; continue; }
      for (let b = 0; b < c; b++) {
        if (cout[j - 1][b] === Infinity) continue;
        const v = cout[j - 1][b] + ecart(j, C[b].mil, C[c].mil) + bonus;
        if (v < cout[j][c]) { cout[j][c] = v; prec[j][c] = b; }
      }
    }
  }
  let meilleur = -1, total = Infinity;
  for (let c = 0; c < C.length; c++) { const v = (n > 1 ? cout[n - 2][c] : 0) + ecart(n - 1, C[c].mil, nf); if (v < total) { total = v; meilleur = c; } }
  if (meilleur < 0) return null;
  const coupes = [];
  for (let j = n - 2, c = meilleur; j >= 0; c = prec[j][c], j--) coupes.unshift(C[c]);
  const bornes = [0, ...coupes.map((s) => s.mil), nf];
  // Chaque morceau doit rester entre 0,4 et 2,5 fois sa durée attendue.
  for (let i = 0; i < n; i++) { const r = dureeEntre(bornes[i], bornes[i + 1]) / attendu[i]; if (r < 0.4 || r > 2.5) return null; }
  const morceaux = [];
  for (let i = 0; i < n; i++) {
    let a = bornes[i], z = bornes[i + 1];
    while (a < z && rms[a] < seuil) a++;
    while (z > a && rms[z - 1] < seuil) z--;
    if ((z - a) / 100 < 0.25) return null;
    morceaux.push(enWav(pcm.subarray(Math.max(0, (a - 4) * f), Math.min(pcm.length, (z + 8) * f)), taux));
  }
  return morceaux;
}

// Les lots : les répliques d'un même personnage, au plus LOT répliques et LETTRES lettres par demande.
const LOT = Math.max(1, +val('lot', 40));
const LETTRES = Math.max(200, +val('lettres', 1800));
const parPerso = new Map();
// Les cris d'un personnage forment leurs propres lots (un autre jeu d'acteur que ses répliques).
for (const r of aFaire) { const k = `${r.g}|${r.cri ? `${r.id}#cris` : r.id}`; if (!parPerso.has(k)) parPerso.set(k, []); parPerso.get(k).push(r); }
const file = [];
for (const lignes of parPerso.values()) {
  let lot = [], lettres = 0;
  for (const r of lignes) {
    if (lot.length && (lot.length >= LOT || lettres + r.texte.length > LETTRES)) { file.push(lot); lot = []; lettres = 0; }
    lot.push(r); lettres += r.texte.length;
  }
  if (lot.length) file.push(lot);
}
console.log(`${file.length} demandes à faire (lots de ${LOT} répliques au plus).`);

let faits = 0, ratesDeSuite = 0;
function garder(r, wav) {
  fs.writeFileSync(path.join(WAV, `${r.cle}.wav`), wav);
  fs.writeFileSync(path.join(SORTIE, `${r.cle}.mp3`), enMp3(wav));
  liste.add(r.cle);
}
while (file.length) {
  const lot = file.shift();
  process.stdout.write(`[${++faits}] ${lot[0].id} : ${lot.length} réplique${lot.length > 1 ? 's' : ''} (« ${lot[0].texte.slice(0, 40)}… ») `);
  try {
    const wavF = lot.length === 1 && path.join(WAV, `${lot[0].cle}.wav`);
    const wav = wavF && fs.existsSync(wavF) ? fs.readFileSync(wavF) : await dire(lot[0].id, lot.map((r) => r.texte), lot[0].cri ? lot.map((r) => r.cri) : null);
    if (lot.length === 1) garder(lot[0], wav);
    else {
      const morceaux = decouper(wav, lot.map((r) => r.texte));
      if (!morceaux) {
        // Découpage pas sûr : on garde l'audio pour vérifier, et on recommence en deux lots plus petits.
        fs.writeFileSync(path.join(WAV, `lot-rate-${Date.now()}.wav`), wav);
        const m = Math.ceil(lot.length / 2);
        file.unshift(lot.slice(0, m), lot.slice(m));
        console.log('découpage pas sûr, je recommence en deux lots plus petits');
        continue;
      }
      lot.forEach((r, i) => garder(r, morceaux[i]));
    }
    sauver();
    console.log('ok');
    ratesDeSuite = 0;
  } catch (e) {
    const cause = e.cause ? ` : ${e.cause.code || ''} ${e.cause.message || ''}` : '';
    console.log(`raté (${e.message}${cause})`);
    if (++ratesDeSuite >= 3) { sauver(); console.log("\n3 échecs de suite : j'arrête. Montre ces lignes à Claude."); process.exit(1); }
  }
  await pause(1500);
}
sauver();
console.log(`\nFini : ${liste.size} répliques et cris en tout dans voix-cine/.`);

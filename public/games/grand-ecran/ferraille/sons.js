/**
 * FERRAILLE — les bruits et la musique (WebAudio, rien à télécharger ; aucun air existant).
 * bruit(nom) : impact, cloche, chute, tic, foule, eveil, panne, flash.
 * musique(nom) : 'debut' (le générique : batterie et riff de guitare saturée), 'fin', 'combat' (batterie et basse), 'triste', null.
 */
import { volume, surChange } from '../js/reglages.js';

let ac = null, maitre = null, enCours = null;
export function audio() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A(); maitre = ac.createGain(); maitre.gain.value = 0.75 * volume('musique'); maitre.connect(ac.destination);
    surChange(() => maitre.gain.setTargetAtTime(0.75 * volume('musique'), ac.currentTime, 0.05));
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function souffle(duree) {
  const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * duree), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = b; return s;
}
function bruitF(duree, { f = 1000, f2 = f, q = 1, vol = 0.2, type = 'bandpass', quand = 0, sortie = maitre } = {}) {
  const t = ac.currentTime + quand, s = souffle(duree), fi = ac.createBiquadFilter(), g = ac.createGain();
  fi.type = type; fi.Q.value = q; fi.frequency.setValueAtTime(f, t); fi.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + duree);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, duree / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(fi); fi.connect(g); g.connect(sortie); s.start(t); s.stop(t + duree + 0.05);
}
function ton(f, duree, { type = 'sine', vol = 0.2, f2 = f, quand = 0, sortie = maitre, attaque = 0.01 } = {}) {
  const t = ac.currentTime + quand, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duree);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g); g.connect(sortie); o.start(t); o.stop(t + duree + 0.05);
}

export function bruit(nom) {
  if (!audio()) return;
  switch (nom) {
    case 'impact': bruitF(0.18, { f: 2400, f2: 600, q: 2, vol: 0.35 }); ton(140, 0.2, { type: 'square', vol: 0.18, f2: 60 }); for (const f of [1870, 2730]) ton(f, 0.35, { vol: 0.05 }); break;
    case 'cloche': for (const [f, v] of [[880, 0.25], [1320, 0.12], [2210, 0.06]]) { ton(f, 2.2, { vol: v }); ton(f, 2, { vol: v, quand: 0.32 }); } break;
    case 'chute': ton(70, 0.6, { type: 'triangle', vol: 0.5, f2: 35 }); bruitF(0.5, { f: 400, f2: 80, vol: 0.4, type: 'lowpass' }); for (const f of [620, 930]) ton(f, 0.8, { vol: 0.06, quand: 0.05 }); break;
    case 'tic': ton(1200, 0.08, { type: 'square', vol: 0.07 }); bruitF(0.25, { f: 900, vol: 0.06, quand: 0.02 }); break;
    case 'foule': bruitF(2.4, { f: 900, f2: 700, q: 0.4, vol: 0.22 }); bruitF(2.4, { f: 2200, f2: 1600, q: 0.6, vol: 0.08 }); break;
    case 'eveil': ton(120, 1.4, { type: 'sawtooth', vol: 0.08, f2: 900, attaque: 0.4 }); ton(240, 1.4, { vol: 0.08, f2: 1800, attaque: 0.4 }); ton(1760, 0.3, { vol: 0.1, quand: 1.3 }); break;
    case 'panne': for (let k = 0; k < 6; k++) bruitF(0.06, { f: 3000 + Math.random() * 2000, q: 3, vol: 0.12, quand: k * 0.09 + Math.random() * 0.04 }); ton(400, 0.8, { type: 'square', vol: 0.05, f2: 60 }); break;
    case 'flash': bruitF(0.1, { f: 5000, q: 1, vol: 0.12 }); break;
    default:
  }
}

/* ---------------- La musique : une boucle programmée mesure par mesure ---------------- */
const NOTES = { E2: 82.41, G2: 98, A2: 110, B2: 123.47, D3: 146.83, E3: 164.81, G3: 196, A3: 220, B3: 246.94, D4: 293.66, E4: 329.63, G4: 392, A4: 440, B4: 493.88 };
const MORCEAUX = {
  // Le générique : 140 à la noire, un riff de guitare saturée en mi, une batterie qui cogne.
  debut: { tempo: 140, basse: ['E2', 'E2', 'G2', 'E2', 'A2', 'E2', 'B2', 'A2'], riff: ['E3', 'G3', 'A3', 'B3', 'A3', 'G3', 'E3', 'D3'], guitare: true, batterie: 'rock' },
  combat: { tempo: 128, basse: ['E2', 'E2', 'E2', 'G2', 'E2', 'E2', 'A2', 'G2'], riff: null, guitare: false, batterie: 'rock' },
  fin: { tempo: 96, basse: ['A2', 'A2', 'E2', 'E2', 'G2', 'G2', 'D3', 'D3'], riff: ['E4', 'D4', 'B3', 'A3', 'G3', 'A3', 'B3', 'D4'], guitare: false, batterie: 'doux' },
  triste: { tempo: 70, basse: ['A2', 'A2', 'G2', 'G2', 'E2', 'E2', 'D3', 'D3'], riff: ['A4', null, 'G4', null, 'E4', null, 'D4', null], guitare: false, batterie: null },
};

function sature() {
  const ws = ac.createWaveShaper(), n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / n) * 2 - 1; c[i] = Math.tanh(x * 6); }
  ws.curve = c; return ws;
}

export function musique(nom) {
  if (!audio()) return;
  if (enCours) { const g = enCours.g; g.gain.setTargetAtTime(0, ac.currentTime, 0.3); clearInterval(enCours.minuteur); setTimeout(() => g.disconnect(), 1500); enCours = null; }
  const M = MORCEAUX[nom];
  if (!M) return;
  const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(nom === 'combat' ? 0.32 : 0.45, ac.currentTime, 0.4); g.connect(maitre);
  let guit = null;
  if (M.guitare) { const ws = sature(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; const gg = ac.createGain(); gg.gain.value = 0.5; ws.connect(f).connect(gg).connect(g); guit = ws; }
  const croche = 60 / M.tempo / 2;
  let prochain = ac.currentTime + 0.1, pasN = 0;
  const programmer = () => {
    while (prochain < ac.currentTime + 0.4) {
      const k = pasN % 16, mesure = Math.floor(pasN / 16) % 8, t = prochain - ac.currentTime;
      // La basse : une note par noire.
      if (k % 2 === 0) { const nb = NOTES[M.basse[mesure]]; if (nb) ton(nb, croche * 1.8, { type: 'sawtooth', vol: 0.12, quand: t, sortie: g }); }
      // Le riff (ou la mélodie) : une note par noire sur les temps forts.
      if (M.riff && k % 4 === 0) {
        const nr = NOTES[M.riff[(mesure * 4 + k / 4) % 8]];
        if (nr) {
          if (guit) { ton(nr, croche * 3.4, { type: 'sawtooth', vol: 0.18, quand: t, sortie: guit }); ton(nr * 1.5, croche * 3.4, { type: 'sawtooth', vol: 0.12, quand: t, sortie: guit }); }
          else ton(nr, croche * 3.6, { type: 'triangle', vol: 0.12, quand: t, sortie: g, attaque: 0.03 });
        }
      }
      // La batterie.
      if (M.batterie === 'rock') {
        if (k % 8 === 0 || k === 10) { ton(110, 0.25, { type: 'sine', vol: 0.5, f2: 40, quand: t, sortie: g }); }
        if (k % 8 === 4) bruitF(0.18, { f: 1800, f2: 900, q: 0.7, vol: 0.3, quand: t, sortie: g });
        if (k % 2 === 0) bruitF(0.05, { f: 8000, q: 1.2, vol: 0.06, type: 'highpass', quand: t, sortie: g });
      } else if (M.batterie === 'doux') {
        if (k % 8 === 0) ton(90, 0.3, { vol: 0.25, f2: 45, quand: t, sortie: g });
        if (k % 4 === 2) bruitF(0.05, { f: 7000, vol: 0.03, type: 'highpass', quand: t, sortie: g });
      }
      prochain += croche / 2; pasN += 1;
    }
  };
  programmer();
  enCours = { g, minuteur: setInterval(programmer, 120) };
}

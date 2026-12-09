/**
 * ROQUE — les sons, fabriqués à la volée (WebAudio) : pas de fichier.
 */

let ctx = null;
let actif = true;
try { actif = localStorage.getItem('roque.son') !== '0'; } catch { /* rien */ }

export const sonActif = () => actif;
export function basculerSon() {
  actif = !actif;
  try { localStorage.setItem('roque.son', actif ? '1' : '0'); } catch { /* rien */ }
  return actif;
}

function audio() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Un « toc » de bois : bruit bref filtré. */
function toc(t, freq, vol, duree = 0.07) {
  const a = ctx, n = Math.floor(a.sampleRate * duree);
  const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 3;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

function note(t, freq, duree, vol = 0.12, type = 'sine') {
  const a = ctx, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + duree + 0.02);
}

export function son(nom) {
  if (!actif) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.01;
  switch (nom) {
    case 'coup': toc(t, 900, 0.9); break;
    case 'prise': toc(t, 700, 1.1); toc(t + 0.05, 1300, 0.7); break;
    case 'roque': toc(t, 900, 0.8); toc(t + 0.09, 1000, 0.8); break;
    case 'echec': toc(t, 900, 0.8); note(t + 0.02, 880, 0.25, 0.08, 'triangle'); note(t + 0.1, 1175, 0.3, 0.07, 'triangle'); break;
    case 'promo': note(t, 660, 0.18, 0.09, 'triangle'); note(t + 0.08, 990, 0.3, 0.09, 'triangle'); break;
    case 'debut': note(t, 523, 0.25); note(t + 0.12, 784, 0.4); break;
    case 'victoire': [523, 659, 784, 1047].forEach((f, i) => note(t + i * 0.11, f, 0.5, 0.1, 'triangle')); break;
    case 'defaite': [440, 370, 311].forEach((f, i) => note(t + i * 0.16, f, 0.5, 0.09, 'sine')); break;
    case 'nulle': note(t, 587, 0.4, 0.09); note(t + 0.15, 587, 0.4, 0.07); break;
    case 'seisme': {
      // Un grondement : bruit grave qui enfle puis retombe, et quelques chocs.
      const n = Math.floor(a.sampleRate * 1.2), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      let v = 0;
      for (let i = 0; i < n; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = v * Math.sin(Math.PI * i / n); }
      const src = a.createBufferSource(); src.buffer = buf;
      const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
      const g = a.createGain(); g.gain.value = 3.2;
      src.connect(f).connect(g).connect(a.destination); src.start(t);
      [0.15, 0.4, 0.62, 0.85].forEach((k, i) => toc(t + k, 500 + i * 120, 0.6));
      break;
    }
    case 'tic': note(t, 1600, 0.05, 0.05, 'square'); break;
    case 'refus': note(t, 200, 0.15, 0.08, 'sawtooth'); break;
    default:
  }
}

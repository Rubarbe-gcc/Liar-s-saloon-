/**
 * FIL DE LAME — les bruits (WebAudio, rien à télécharger) et la musique des génériques :
 * des tambours graves et une mélodie pincée sur une gamme pentatonique (une ambiance, aucun air existant).
 * bruit(nom) : lame, souffle, impact, choc, chute, tic, gong, fils. musique(nom) : 'debut', 'fin', 'combat', 'triste', null (arrêt).
 */
import { volume as volReglage, surChange } from '../js/reglages.js';

let ac = null, maitre = null, musiqueEnCours = null;
export function audio() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A(); maitre = ac.createGain(); maitre.gain.value = 0.8 * volReglage('musique'); maitre.connect(ac.destination);
    surChange(() => maitre.gain.setTargetAtTime(0.8 * volReglage('musique'), ac.currentTime, 0.05));
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function volume(v) { if (audio()) maitre.gain.value = v; }

function souffleBlanc(duree) {
  const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * duree), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = b; return s;
}
function bruitFiltre(duree, { f = 1200, f2 = f, q = 0.8, vol = 0.2, type = 'bandpass', quand = 0 } = {}) {
  if (!audio()) return;
  const t = ac.currentTime + quand, s = souffleBlanc(duree), fi = ac.createBiquadFilter(), g = ac.createGain();
  fi.type = type; fi.Q.value = q; fi.frequency.setValueAtTime(f, t); fi.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + duree);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, duree / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(fi); fi.connect(g); g.connect(maitre); s.start(t); s.stop(t + duree + 0.05);
}
function note(freq, duree, { type = 'sine', vol = 0.15, glisse = 0, quand = 0, attaque = 0.01, sortie = maitre } = {}) {
  if (!audio()) return;
  const t = ac.currentTime + quand, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + glisse), t + duree);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g); g.connect(sortie); o.start(t); o.stop(t + duree + 0.05);
}

/** Un bruit de la série. */
export function bruit(nom) {
  if (!audio()) return;
  switch (nom) {
    case 'lame': note(2600, 0.9, { type: 'triangle', vol: 0.06, glisse: 400 }); note(3900, 0.7, { vol: 0.04 }); bruitFiltre(0.35, { f: 6000, f2: 2500, vol: 0.12, type: 'highpass' }); break;
    case 'souffle': bruitFiltre(0.45, { f: 500, f2: 3800, q: 1.2, vol: 0.25 }); break;
    case 'impact': note(90, 0.5, { type: 'sine', vol: 0.5, glisse: -50 }); bruitFiltre(0.3, { f: 900, f2: 200, vol: 0.35, type: 'lowpass' }); break;
    case 'choc': note(1800, 0.6, { type: 'square', vol: 0.05, glisse: -300 }); note(2400, 0.5, { type: 'triangle', vol: 0.08 }); bruitFiltre(0.2, { f: 4000, vol: 0.2, type: 'highpass' }); break;
    case 'chute': note(70, 0.6, { vol: 0.35, glisse: -30 }); bruitFiltre(0.5, { f: 300, f2: 100, vol: 0.3, type: 'lowpass' }); break;
    case 'tic': note(1400, 0.05, { type: 'square', vol: 0.03 }); break;
    case 'gong': note(110, 3, { vol: 0.25, attaque: 0.005 }); note(167, 2.5, { vol: 0.12 }); note(231, 2, { vol: 0.08 }); break;
    case 'fils': for (let i = 0; i < 6; i++) note(880 * (1 + i * 0.25), 0.8, { type: 'triangle', vol: 0.04, quand: i * 0.08 }); break;
    case 'nom': note(220, 0.25, { type: 'sawtooth', vol: 0.05, glisse: 220 }); bruitFiltre(0.6, { f: 300, f2: 5000, vol: 0.18 }); break;
  }
}

/* ---------------- La musique ---------------- */
// Une gamme pentatonique mineure (la), en hertz.
const GAMME = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
const MOTIFS = {
  debut: { bpm: 132, tambour: 'x..x..x.x.x..x.x', melodie: [5, 7, 8, 7, 5, 4, 5, -1, 3, 4, 5, 7, 5, 4, 2, -1], basse: [0, 0, 3, 3, 4, 4, 2, 2], vol: 0.11 },
  fin: { bpm: 76, tambour: 'x.......x.......', melodie: [7, -1, 5, 4, 5, -1, 3, -1, 4, -1, 2, 0, 2, -1, -1, -1], basse: [0, 0, 2, 2, 3, 3, 1, 1], vol: 0.09 },
  combat: { bpm: 150, tambour: 'x.xx.x.xx.x.xx.x', melodie: [0, -1, 3, -1, 4, 3, -1, 0, 5, -1, 4, -1, 3, 2, 0, -1], basse: [0, 0, 0, 0, 3, 3, 4, 4], vol: 0.08 },
  triste: { bpm: 60, tambour: '................', melodie: [4, -1, 3, -1, 2, -1, 0, -1, 2, -1, 3, 2, 0, -1, -1, -1], basse: [0, 0, 3, 3, 1, 1, 2, 2], vol: 0.08 },
};

/** Joue (en boucle) un des airs, ou arrête la musique (null). */
export function musique(nom) {
  if (musiqueEnCours) { musiqueEnCours.arreter(); musiqueEnCours = null; }
  if (!nom || !MOTIFS[nom] || !audio()) return;
  const M = MOTIFS[nom], pas = 60 / M.bpm / 2;
  const bus = ac.createGain(); bus.gain.value = 1; bus.connect(maitre);
  let i = 0, fini = false;
  const id = setInterval(() => {
    if (fini) return;
    // On programme une mesure d'avance.
    for (let k = 0; k < 16; k++) {
      const q = k * pas, n = (i + k) % 16;
      if (M.tambour[n] === 'x') { note(60, 0.3, { vol: M.vol * 2.4, glisse: -25, quand: q, sortie: bus }); bruitFiltre(0.08, { f: 1800, vol: M.vol * 0.5, type: 'highpass', quand: q }); }
      const m = M.melodie[n];
      if (m >= 0) { note(GAMME[m] * 2, pas * 1.8, { type: 'triangle', vol: M.vol, quand: q, attaque: 0.004, sortie: bus }); note(GAMME[m] * 4, pas * 0.6, { vol: M.vol * 0.25, quand: q, attaque: 0.002, sortie: bus }); }
      if (n % 2 === 0) note(GAMME[M.basse[n / 2 % 8]] / 2, pas * 2, { type: 'sine', vol: M.vol * 0.9, quand: q, sortie: bus });
    }
    i += 16;
  }, pas * 16 * 1000);
  // La première mesure tout de suite.
  const premier = () => {
    for (let k = 0; k < 16; k++) {
      const q = k * pas, m = M.melodie[k];
      if (M.tambour[k] === 'x') note(60, 0.3, { vol: M.vol * 2.4, glisse: -25, quand: q, sortie: bus });
      if (m >= 0) note(GAMME[m] * 2, pas * 1.8, { type: 'triangle', vol: M.vol, quand: q, attaque: 0.004, sortie: bus });
      if (k % 2 === 0) note(GAMME[M.basse[k / 2]] / 2, pas * 2, { vol: M.vol * 0.9, quand: q, sortie: bus });
    }
    i = 16;
  };
  premier();
  musiqueEnCours = { arreter: () => { fini = true; clearInterval(id); const t = ac.currentTime; bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + 0.6); setTimeout(() => bus.disconnect(), 800); } };
}

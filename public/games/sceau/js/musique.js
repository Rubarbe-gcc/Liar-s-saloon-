/**
 * SCEAU — la musique du Cinéma : l'opening de chaque partie de la série et le générique de fin.
 * Des thèmes originaux (aucune reprise), joués à la volée en WebAudio : batterie, basse, nappe, mélodie.
 * jouer('op1' | 'op2' | 'fin' | 'silas' | 'pernelle' | 'odile'), arreter(). Suit le bouton du son (sons.js).
 * Les thèmes des personnages passent sous les dialogues : plus doux (vol).
 */

import * as S from './sons.js';

const maj = [0, 4, 7], min = [0, 3, 7];
// Un thème : tempo, accords (fondamentale midi + triade, une mesure de 16 doubles-croches chacun), mélodie [pas, note, durée], batterie.
const THEMES = {
  // Partie 1 « Le Voyage des Cinq Pages » : la route, l'élan, la mineure qui s'éclaire.
  op1: {
    bpm: 132, lead: 'square', batterie: 'route',
    accords: [[45, min], [41, maj], [48, maj], [43, maj], [45, min], [41, maj], [48, maj], [40, maj]],
    melodie: [
      [0, 69, 2], [2, 72, 2], [4, 76, 4], [8, 74, 2], [10, 72, 2], [12, 74, 4],
      [16, 72, 2], [18, 69, 2], [20, 65, 4], [24, 67, 2], [26, 69, 6],
      [32, 72, 2], [34, 76, 2], [36, 79, 4], [40, 77, 2], [42, 76, 2], [44, 74, 4],
      [48, 76, 4], [52, 74, 2], [54, 71, 2], [56, 67, 8],
      [64, 81, 4], [68, 79, 2], [70, 76, 2], [72, 77, 4], [76, 76, 4],
      [80, 72, 2], [82, 74, 2], [84, 76, 4], [88, 72, 4], [92, 69, 4],
      [96, 72, 2], [98, 76, 2], [100, 79, 2], [102, 84, 6], [108, 83, 4],
      [112, 80, 4], [116, 76, 4], [120, 71, 4], [124, 68, 4],
    ],
  },
  // Partie 2 « Les Pages Blanches » : plus sombre, plus vite.
  op2: {
    bpm: 144, lead: 'sawtooth', batterie: 'orage',
    accords: [[38, min], [34, maj], [43, min], [45, maj], [38, min], [34, maj], [43, min], [45, maj]],
    melodie: [
      [0, 74, 3], [3, 77, 3], [6, 81, 2], [8, 79, 4], [12, 77, 4],
      [16, 74, 3], [19, 70, 3], [22, 77, 2], [24, 74, 8],
      [32, 79, 3], [35, 82, 3], [38, 86, 2], [40, 84, 4], [44, 82, 4],
      [48, 81, 6], [54, 79, 2], [56, 76, 4], [60, 73, 4],
      [64, 86, 3], [67, 89, 3], [70, 93, 2], [72, 91, 4], [76, 89, 4],
      [80, 86, 3], [83, 82, 3], [86, 89, 2], [88, 86, 8],
      [96, 91, 3], [99, 94, 3], [102, 98, 2], [104, 96, 4], [108, 94, 4],
      [112, 85, 4], [116, 81, 4], [120, 76, 8],
    ],
  },
  // Silas : lent, grave, une mineure qui ne se résout pas ; un battement de cœur en guise de basse.
  silas: {
    bpm: 64, lead: 'sawtooth', batterie: null, vol: 0.5, leadV: 0.035,
    accords: [[38, min], [34, maj], [43, min], [45, maj]],
    melodie: [[0, 74, 6], [6, 72, 2], [8, 69, 8], [16, 70, 6], [22, 69, 2], [24, 67, 8], [32, 67, 4], [36, 69, 4], [40, 70, 4], [44, 72, 4], [48, 73, 12], [60, 69, 4]],
  },
  // Pernelle : vive, un peu moqueuse, et tendre au bout de la phrase.
  pernelle: {
    bpm: 100, lead: 'triangle', batterie: null, arpeges: true, vol: 0.5,
    accords: [[43, maj], [40, min], [48, maj], [50, maj]],
    melodie: [[0, 79, 2], [2, 81, 2], [4, 83, 4], [8, 81, 2], [10, 79, 2], [12, 76, 4], [16, 76, 2], [18, 79, 2], [20, 84, 4], [24, 83, 4], [28, 79, 4],
      [32, 81, 2], [34, 83, 2], [36, 86, 4], [40, 84, 2], [42, 83, 2], [44, 81, 4], [48, 79, 8], [56, 78, 4], [60, 74, 4]],
  },
  // Odile : une boîte à musique, chaude et lointaine (les souvenirs).
  odile: {
    bpm: 76, lead: 'sine', batterie: null, arpeges: true, vol: 0.5, leadV: 0.07,
    accords: [[48, maj], [45, min], [41, maj], [43, maj]],
    melodie: [[0, 84, 4], [4, 88, 4], [8, 91, 8], [16, 89, 4], [20, 88, 4], [24, 84, 8], [32, 86, 4], [36, 88, 4], [40, 89, 4], [44, 91, 4], [48, 88, 12], [60, 86, 4]],
  },
  // Le générique de fin : doux, des arpèges.
  fin: {
    bpm: 84, lead: 'triangle', batterie: null, arpeges: true,
    accords: [[41, maj], [48, maj], [50, min], [46, maj]],
    melodie: [
      [0, 77, 6], [6, 76, 2], [8, 72, 8],
      [16, 74, 6], [22, 72, 2], [24, 67, 8],
      [32, 69, 4], [36, 72, 4], [40, 77, 4], [44, 76, 4],
      [48, 74, 12], [60, 70, 4],
    ],
  },
};

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
let cour = null;   // { k, sortie, pas, prochain, minuterie }

function note(ctx, sortie, t, f, duree, { type = 'square', v = 0.08, a = 0.01, filtre = 0, vibrato = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (vibrato) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = f * vibrato; l.connect(lg).connect(o.frequency); l.start(t + 0.12); l.stop(t + duree + 0.1); }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.setValueAtTime(v, Math.max(t + a, t + duree * 0.7));
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  let n = o.connect(g);
  if (filtre) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = filtre; g.connect(b); n = b; }
  n.connect(sortie);
  o.start(t); o.stop(t + duree + 0.05);
}
function bruit(ctx, sortie, t, duree, { f = 2000, type = 'bandpass', v = 0.1 } = {}) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * duree)), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; b.type = type; b.frequency.value = f; g.gain.value = v;
  s.connect(b).connect(g).connect(sortie); s.start(t);
}
function grosseCaisse(ctx, sortie, t, v = 0.5) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + 0.32);
}

/** Joue une double-croche du thème (i : son rang depuis le début). */
function jouerPas(ctx, sortie, T, i, t, dc) {
  const pasMesure = i % 16, mesure = Math.floor(i / 16) % T.accords.length;
  const [racine, triade] = T.accords[mesure];
  // La nappe et la basse, au début de chaque mesure.
  if (pasMesure === 0) {
    for (const x of triade) note(ctx, sortie, t, hz(racine + 12 + x), dc * 16, { type: 'sawtooth', v: 0.018, a: 0.25, filtre: 1400 });
  }
  if (T.arpeges) {
    if (pasMesure % 2 === 0) note(ctx, sortie, t, hz(racine + 24 + triade[(pasMesure / 2) % 3] + (pasMesure >= 8 ? 12 : 0)), dc * 3, { type: 'triangle', v: 0.05 });
    if (pasMesure === 0 || pasMesure === 8) note(ctx, sortie, t, hz(racine), dc * 8, { type: 'sine', v: 0.12, a: 0.03 });
  } else if (pasMesure % 2 === 0) {
    note(ctx, sortie, t, hz(racine + (pasMesure % 8 === 6 ? 12 : 0)), dc * 1.8, { type: 'sawtooth', v: 0.07, filtre: 520 });
  }
  // La batterie.
  if (T.batterie) {
    const kick = T.batterie === 'orage' ? [0, 6, 8, 11] : [0, 8, 10];
    if (kick.includes(pasMesure)) grosseCaisse(ctx, sortie, t, 0.45);
    if (pasMesure === 4 || pasMesure === 12) bruit(ctx, sortie, t, 0.16, { f: 1900, v: 0.22 });
    if (pasMesure % 2 === 0) bruit(ctx, sortie, t, 0.04, { f: 8000, type: 'highpass', v: 0.05 });
    if (mesure === T.accords.length - 1 && pasMesure >= 12) bruit(ctx, sortie, t, 0.1, { f: 1200 + pasMesure * 80, v: 0.14 });   // le roulement avant la reprise
  }
  // La mélodie.
  const cycle = T.accords.length * 16, j = i % cycle;
  for (const [p, n, d] of T.melodie) if (p === j) note(ctx, sortie, t, hz(n), dc * d * 0.95, { type: T.lead, v: T.leadV ?? (T.lead === 'triangle' ? 0.09 : 0.05), a: 0.012, filtre: T.lead === 'triangle' ? 0 : 3200, vibrato: d >= 4 ? 0.008 : 0 });
}

/** Lance le thème k (ou le laisse s'il joue déjà). */
export function jouer(k) {
  if (cour?.k === k) return;
  arreter();
  const T = THEMES[k], ctx = S.contexte(), maitre = S.sortie?.();
  if (!T || !ctx || !maitre || !S.estActif()) return;
  const sortie = ctx.createGain();
  sortie.gain.setValueAtTime(0.0001, ctx.currentTime);
  sortie.gain.exponentialRampToValueAtTime(T.vol ?? 0.9, ctx.currentTime + 0.4);
  sortie.connect(maitre);
  const dc = 60 / T.bpm / 4;
  cour = { k, sortie, i: 0, prochain: ctx.currentTime + 0.08 };
  const c = cour;
  const tic = () => {
    if (cour !== c) return;
    while (c.prochain < ctx.currentTime + 0.25) { jouerPas(ctx, sortie, T, c.i, c.prochain, dc); c.i += 1; c.prochain += dc; }
    c.minuterie = setTimeout(tic, 60);
  };
  tic();
}

/** Baisse la musique pendant qu'un personnage parle (on = true), puis la remonte. */
export function baisser(on) {
  const ctx = S.contexte();
  if (!cour || !ctx) return;
  const vol = (THEMES[cour.k].vol ?? 0.9) * (on ? 0.3 : 1);
  cour.sortie.gain.cancelScheduledValues(ctx.currentTime);
  cour.sortie.gain.setTargetAtTime(vol, ctx.currentTime, on ? 0.08 : 0.4);
}

/** Coupe la musique en fondu. */
export function arreter() {
  if (!cour) return;
  const ctx = S.contexte(), c = cour;
  cour = null;
  clearTimeout(c.minuterie);
  if (ctx) { c.sortie.gain.cancelScheduledValues(ctx.currentTime); c.sortie.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35); setTimeout(() => c.sortie.disconnect(), 2500); }
}

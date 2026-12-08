/**
 * SCEAU — les sons, tous fabriqués à la volée (WebAudio) : aucun fichier.
 * Bruits filtrés, oscillateurs et enveloppes ; une nappe grave pour l'arène,
 * qui change de couleur dans un Territoire.
 */

let ctx = null, maitre = null, bruitBuf = null, nappe = null;
let actif = true;
try { actif = localStorage.getItem('sceau.son') !== 'non'; } catch { /* ignore */ }

export const estActif = () => actif;
export function basculer() {
  actif = !actif;
  try { localStorage.setItem('sceau.son', actif ? 'oui' : 'non'); } catch { /* ignore */ }
  if (maitre) maitre.gain.value = actif ? 0.7 : 0;
  return actif;
}

export function reveiller() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    maitre = ctx.createGain();
    maitre.gain.value = actif ? 0.7 : 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    maitre.connect(comp).connect(ctx.destination);
    bruitBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = bruitBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

const t0 = () => ctx.currentTime;

/** Pour les cris enregistrés (cris.js) : le contexte, et jouer un tampon décodé. */
export const contexte = () => ctx;
/** La sortie générale (la musique du Cinéma s'y branche). */
export const sortie = () => maitre;
export function tampon(buf, { v = 0.6, vitesse = 1, pan = 0 } = {}) {
  if (!ctx || !buf) return;
  const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = vitesse;
  const g = ctx.createGain(); g.gain.value = v;
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) { p.pan.value = pan; s.connect(g).connect(p).connect(maitre); } else s.connect(g).connect(maitre);
  s.start();
  return s;
}
function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

function bruit({ duree = 0.3, type = 'lowpass', f = 1200, f2 = null, q = 1, v = 0.5, a = 0.005, pan = 0, retard = 0 }) {
  if (!ctx) return;
  const t = t0() + retard;
  const s = ctx.createBufferSource(); s.buffer = bruitBuf; s.loop = true;
  const fi = ctx.createBiquadFilter(); fi.type = type; fi.frequency.setValueAtTime(f, t); fi.Q.value = q;
  if (f2) fi.frequency.exponentialRampToValueAtTime(f2, t + duree);
  const g = ctx.createGain(); env(g, t, a, duree, v);
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) { p.pan.value = pan; s.connect(fi).connect(g).connect(p).connect(maitre); } else s.connect(fi).connect(g).connect(maitre);
  s.start(t); s.stop(t + a + duree + 0.05);
}

function ton({ f = 440, f2 = null, duree = 0.3, type = 'sine', v = 0.3, a = 0.005, retard = 0 }) {
  if (!ctx) return;
  const t = t0() + retard;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
  const g = ctx.createGain(); env(g, t, a, duree, v);
  o.connect(g).connect(maitre);
  o.start(t); o.stop(t + a + duree + 0.05);
}

export const S = {
  bip: () => ton({ f: 880, duree: 0.06, type: 'square', v: 0.08 }),
  saut: () => bruit({ duree: 0.18, type: 'bandpass', f: 600, f2: 1800, v: 0.12 }),
  saut2: () => { bruit({ duree: 0.2, type: 'bandpass', f: 900, f2: 2600, v: 0.15 }); ton({ f: 500, f2: 900, duree: 0.15, v: 0.06 }); },
  dash: () => bruit({ duree: 0.16, type: 'highpass', f: 1500, f2: 5000, v: 0.2 }),
  frappe: () => bruit({ duree: 0.08, type: 'bandpass', f: 900, f2: 400, v: 0.15 }),
  coup: (fort) => { bruit({ duree: 0.12, f: 700, f2: 120, v: fort ? 0.6 : 0.35 }); ton({ f: 140, f2: 60, duree: 0.15, type: 'triangle', v: fort ? 0.45 : 0.25 }); },
  felure: () => {
    bruit({ duree: 0.05, type: 'highpass', f: 4000, v: 0.7 });
    bruit({ duree: 0.9, f: 3000, f2: 60, v: 0.8, a: 0.01 });
    ton({ f: 70, f2: 30, duree: 0.9, type: 'sawtooth', v: 0.4 });
    ton({ f: 1800, f2: 300, duree: 0.5, type: 'square', v: 0.08, retard: 0.02 });
  },
  eclair: () => { bruit({ duree: 0.05, type: 'highpass', f: 3000, v: 0.6 }); bruit({ duree: 0.35, type: 'bandpass', f: 2400, f2: 300, q: 2, v: 0.35 }); ton({ f: 1300, f2: 200, duree: 0.2, type: 'sawtooth', v: 0.1 }); },
  feuCharge: () => ton({ f: 90, f2: 260, duree: 1.1, type: 'sawtooth', v: 0.08, a: 0.1 }),
  feu: (max) => { bruit({ duree: 0.45, f: 500, f2: 2500, v: max ? 0.45 : 0.3 }); ton({ f: 160, f2: 90, duree: 0.4, type: 'triangle', v: 0.2 }); },
  explosion: (gros) => { bruit({ duree: gros ? 1.1 : 0.6, f: 1400, f2: 60, v: gros ? 0.9 : 0.6, a: 0.003 }); ton({ f: 70, f2: 28, duree: gros ? 0.9 : 0.5, type: 'sine', v: 0.6 }); },
  bouclier: () => { ton({ f: 620, f2: 820, duree: 0.25, type: 'triangle', v: 0.12 }); ton({ f: 930, f2: 1230, duree: 0.25, type: 'sine', v: 0.08 }); },
  parade: () => { ton({ f: 1568, duree: 0.7, type: 'sine', v: 0.3 }); ton({ f: 2349, duree: 0.6, type: 'sine', v: 0.18, retard: 0.01 }); bruit({ duree: 0.1, type: 'highpass', f: 5000, v: 0.4 }); },
  bloque: () => { ton({ f: 300, f2: 200, duree: 0.12, type: 'square', v: 0.1 }); bruit({ duree: 0.1, f: 1500, v: 0.2 }); },
  mur: () => { bruit({ duree: 0.7, f: 300, f2: 80, v: 0.6, a: 0.05 }); ton({ f: 55, duree: 0.7, type: 'sawtooth', v: 0.15, a: 0.05 }); },
  casse: () => { bruit({ duree: 0.5, f: 2500, f2: 200, v: 0.5 }); bruit({ duree: 0.25, type: 'highpass', f: 2000, v: 0.25 }); },
  mine: () => ton({ f: 1200, duree: 0.08, type: 'square', v: 0.07 }),
  givre: () => { for (let i = 0; i < 4; i++) ton({ f: 2000 + i * 430, duree: 0.25, type: 'sine', v: 0.07, retard: i * 0.03 }); bruit({ duree: 0.2, type: 'highpass', f: 6000, v: 0.15 }); },
  esquive: () => bruit({ duree: 0.12, type: 'highpass', f: 3000, v: 0.12 }),
  signe: () => { ton({ f: 220, f2: 440, duree: 0.9, type: 'sine', v: 0.2, a: 0.2 }); ton({ f: 330, f2: 660, duree: 0.9, type: 'sine', v: 0.12, a: 0.2 }); },
  brise: () => { bruit({ duree: 0.6, type: 'highpass', f: 2500, f2: 600, v: 0.6 }); ton({ f: 880, f2: 110, duree: 0.6, type: 'sawtooth', v: 0.15 }); },
  territoire: (k) => {
    // Un accord qui monte, le motif du Territoire, et le choc sourd du dôme qui se referme.
    [110, 165, 220, 277, 330].forEach((f, i) => ton({ f, f2: f * 1.5, duree: 2.2, type: i % 2 ? 'triangle' : 'sine', v: 0.09, a: 0.6, retard: i * 0.08 }));
    ton({ f: 50, f2: 30, duree: 1.6, type: 'sine', v: 0.6, retard: 1.4 });
    bruit({ duree: 1.2, f: 600, f2: 80, v: 0.4, a: 0.05 });
    (MOTIFS[k] || (() => {}))();
  },
  /** La touche de l'élément de celui qui frappe, par-dessus le coup. */
  timbre: (el, fort) => (TIMBRES[el] || (() => {}))(fort ? 1 : 0.6),
  /** L'entrée en scène : la signature sonore de l'élément. */
  entree: (el) => { (TIMBRES[el] || (() => {}))(1.4); (MOTIFS[MOTIF_DE[el]] || (() => {}))(); },
  choc: () => { for (let i = 0; i < 6; i++) ton({ f: 80 + i * 40, duree: 0.5, type: 'sawtooth', v: 0.06, retard: i * 0.05 }); bruit({ duree: 1, f: 900, v: 0.3, a: 0.2 }); },
  tape: () => ton({ f: 500 + Math.random() * 300, duree: 0.04, type: 'square', v: 0.05 }),
  ko: () => { bruit({ duree: 1.4, f: 1800, f2: 50, v: 0.8 }); ton({ f: 220, f2: 40, duree: 1.4, type: 'sawtooth', v: 0.25 }); },
  gong: () => { ton({ f: 196, duree: 2, type: 'sine', v: 0.35 }); ton({ f: 294, duree: 1.6, type: 'sine', v: 0.15 }); ton({ f: 392, duree: 1.2, type: 'triangle', v: 0.08 }); },
  rugir: () => { ton({ f: 70, f2: 45, duree: 1.6, type: 'sawtooth', v: 0.35, a: 0.15 }); bruit({ duree: 1.6, f: 400, f2: 150, v: 0.4, a: 0.15 }); },
  pas: () => { bruit({ duree: 0.25, f: 180, f2: 60, v: 0.45 }); ton({ f: 45, duree: 0.3, v: 0.4 }); },
  victoire: () => [392, 494, 587, 784].forEach((f, i) => ton({ f, duree: 0.6, type: 'triangle', v: 0.15, retard: i * 0.12 })),
  defaite: () => [392, 349, 311, 262].forEach((f, i) => ton({ f, duree: 0.6, type: 'triangle', v: 0.13, retard: i * 0.16 })),
};

// Le motif de chaque Territoire : quelques notes qui ne ressemblent qu'à lui.
const arpege = (notes, { type = 'triangle', v = 0.1, pas = 0.14, duree = 0.5, depart = 0.3 } = {}) =>
  notes.forEach((f, i) => ton({ f, duree, type, v, retard: depart + i * pas }));
const MOTIFS = {
  forge: () => { for (let i = 0; i < 3; i++) { ton({ f: 1760, f2: 1500, duree: 0.35, type: 'square', v: 0.05, retard: 0.3 + i * 0.38 }); bruit({ duree: 0.12, type: 'bandpass', f: 3000, q: 4, v: 0.25, retard: 0.3 + i * 0.38 }); } bruit({ duree: 1.6, f: 300, f2: 900, v: 0.2, a: 0.4 }); },
  ciel: () => { bruit({ duree: 1.8, f: 200, f2: 60, v: 0.5, a: 0.02 }); ton({ f: 2200, f2: 180, duree: 0.4, type: 'sawtooth', v: 0.08, retard: 0.5 }); arpege([392, 523, 659], { type: 'sawtooth', v: 0.05, pas: 0.1 }); },
  lac: () => { arpege([1319, 1568, 1976, 2349, 2637], { type: 'sine', v: 0.07, pas: 0.12, duree: 0.9 }); bruit({ duree: 1.4, type: 'highpass', f: 6000, v: 0.08, a: 0.3 }); },
  menhirs: () => { for (let i = 0; i < 3; i++) { ton({ f: 41, duree: 0.6, type: 'sine', v: 0.5, retard: 0.3 + i * 0.5 }); bruit({ duree: 0.3, f: 160, v: 0.4, retard: 0.3 + i * 0.5 }); } },
  encre: () => { ton({ f: 196, f2: 147, duree: 1.6, type: 'sine', v: 0.15, a: 0.3 }); ton({ f: 233, f2: 175, duree: 1.6, type: 'sine', v: 0.1, a: 0.3, retard: 0.2 }); bruit({ duree: 1.4, type: 'bandpass', f: 500, f2: 200, q: 6, v: 0.15, a: 0.4 }); },
  echos: () => { for (let i = 0; i < 4; i++) ton({ f: 196, duree: 1.2, type: 'sine', v: 0.3 * Math.pow(0.6, i), retard: 0.3 + i * 0.32 }); },
  puits: () => { ton({ f: 400, f2: 40, duree: 2, type: 'sine', v: 0.25, a: 0.2 }); ton({ f: 600, f2: 60, duree: 2, type: 'triangle', v: 0.08, a: 0.2, retard: 0.1 }); },
  miroirs: () => arpege([1047, 1319, 1568, 2093, 1568, 2637], { type: 'sine', v: 0.07, pas: 0.09, duree: 0.8 }),
  epees: () => { for (let i = 0; i < 4; i++) { bruit({ duree: 0.25, type: 'highpass', f: 4000, f2: 7000, v: 0.2, retard: 0.3 + i * 0.22 }); ton({ f: 2489 + i * 120, duree: 0.6, type: 'triangle', v: 0.04, retard: 0.32 + i * 0.22 }); } },
  horizon: () => { ton({ f: 110, f2: 880, duree: 1.4, type: 'sine', v: 0.12, a: 0.5 }); ton({ f: 880, f2: 110, duree: 1.4, type: 'sine', v: 0.12, a: 0.5 }); arpege([587, 880, 1175], { type: 'sine', v: 0.06, pas: 0.25, duree: 1.2, depart: 0.8 }); },
  atelier: () => { for (let i = 0; i < 3; i++) bruit({ duree: 0.35, f: 400, f2: 120, q: 2, v: 0.35, retard: 0.3 + i * 0.3 }); ton({ f: 82, f2: 62, duree: 1.6, type: 'triangle', v: 0.25, a: 0.2, retard: 0.3 }); },
};
MOTIFS.jardin = () => { for (let i = 0; i < 4; i++) bruit({ duree: 0.3, type: 'bandpass', f: 900 + i * 300, f2: 300, q: 3, v: 0.25, retard: 0.2 + i * 0.22 }); arpege([523, 659, 784, 1047], { type: 'sine', v: 0.06, pas: 0.16, duree: 0.9 }); };
MOTIFS.clepsydre = () => { for (let i = 0; i < 6; i++) ton({ f: i % 2 ? 1568 : 2093, duree: 0.05, type: 'square', v: 0.05, retard: 0.2 + i * 0.25 }); bruit({ duree: 1.6, type: 'highpass', f: 4000, v: 0.06, a: 0.4 }); ton({ f: 98, duree: 1.4, type: 'sine', v: 0.25, retard: 1.7 }); };
MOTIFS.meute = () => { ton({ f: 330, f2: 660, duree: 0.6, type: 'sawtooth', v: 0.06, a: 0.2, retard: 0.2 }); ton({ f: 660, f2: 440, duree: 1.1, type: 'sawtooth', v: 0.06, retard: 0.8 }); ton({ f: 415, f2: 830, duree: 0.9, type: 'triangle', v: 0.05, retard: 0.5 }); };
MOTIFS.zenith = () => { arpege([523, 659, 784, 1047, 1319], { type: 'triangle', v: 0.08, pas: 0.1, duree: 1.2 }); ton({ f: 1047, duree: 1.8, type: 'sine', v: 0.08, a: 0.3, retard: 0.8 }); };
MOTIFS.tempete = () => { bruit({ duree: 2, type: 'bandpass', f: 400, f2: 1600, q: 2, v: 0.35, a: 0.4 }); bruit({ duree: 1.4, type: 'bandpass', f: 1600, f2: 500, q: 3, v: 0.2, a: 0.3, retard: 0.6 }); };
MOTIFS.marais = () => { for (let i = 0; i < 5; i++) ton({ f: 180 + i * 40, f2: 400, duree: 0.12, type: 'sine', v: 0.12, retard: 0.2 + i * 0.27 }); ton({ f: 73, duree: 1.6, type: 'sawtooth', v: 0.05, a: 0.4 }); };
MOTIFS.maree = () => { for (let i = 0; i < 3; i++) bruit({ duree: 1, f: 300, f2: 1200, v: 0.3, a: 0.4, retard: i * 0.6 }); };
MOTIFS.eclipse = () => { ton({ f: 110, f2: 55, duree: 2, type: 'sine', v: 0.3, a: 0.3 }); arpege([440, 415, 392], { type: 'sine', v: 0.05, pas: 0.4, duree: 1 }); };
MOTIFS.pole = () => { ton({ f: 60, duree: 1.8, type: 'square', v: 0.06, a: 0.3 }); ton({ f: 61.5, duree: 1.8, type: 'square', v: 0.06, a: 0.3 }); for (let i = 0; i < 3; i++) bruit({ duree: 0.08, type: 'highpass', f: 3000, v: 0.2, retard: 0.4 + i * 0.4 }); };
MOTIFS.reverie = () => arpege([784, 988, 1175, 988, 784, 1175, 1568], { type: 'sine', v: 0.06, pas: 0.18, duree: 1 });
MOTIFS.ruche = () => { ton({ f: 220, f2: 233, duree: 2, type: 'sawtooth', v: 0.05, a: 0.4 }); ton({ f: 330, f2: 311, duree: 2, type: 'sawtooth', v: 0.03, a: 0.4 }); };
MOTIFS.nuee = () => { for (let i = 0; i < 4; i++) ton({ f: 700, f2: 450, duree: 0.25, type: 'sawtooth', v: 0.06, retard: 0.2 + i * 0.35 }); bruit({ duree: 1.6, type: 'bandpass', f: 600, q: 1, v: 0.15, a: 0.3 }); };
MOTIFS.origami = () => { for (let i = 0; i < 5; i++) bruit({ duree: 0.08, type: 'highpass', f: 2500, v: 0.25, retard: 0.2 + i * 0.2 }); arpege([880, 1175, 1319], { type: 'triangle', v: 0.05, pas: 0.2, depart: 1.2 }); };
MOTIFS.geole = () => { for (let i = 0; i < 4; i++) { ton({ f: 1200 + i * 80, duree: 0.2, type: 'square', v: 0.04, retard: 0.3 + i * 0.3 }); bruit({ duree: 0.15, type: 'bandpass', f: 2200, q: 5, v: 0.2, retard: 0.3 + i * 0.3 }); } ton({ f: 55, duree: 1, type: 'sine', v: 0.4, retard: 1.6 }); };
MOTIFS.sporee = () => { for (let i = 0; i < 6; i++) bruit({ duree: 0.15, type: 'lowpass', f: 700, f2: 200, v: 0.25, retard: 0.2 + i * 0.2 }); ton({ f: 147, duree: 1.6, type: 'sine', v: 0.15, a: 0.4 }); };
MOTIFS.grandjeu = () => { for (let i = 0; i < 8; i++) bruit({ duree: 0.04, type: 'highpass', f: 4000, v: 0.2, retard: 0.2 + i * 0.07 }); arpege([523, 659, 784, 1047], { type: 'square', v: 0.04, pas: 0.12, depart: 0.9 }); };
MOTIFS.limbes = () => { ton({ f: 523, f2: 494, duree: 2, type: 'sine', v: 0.08, a: 0.5 }); ton({ f: 659, f2: 622, duree: 2, type: 'sine', v: 0.06, a: 0.5, retard: 0.3 }); ton({ f: 131, duree: 2, type: 'triangle', v: 0.1, a: 0.6 }); };
MOTIFS.brouillard = () => { bruit({ duree: 2.2, f: 200, f2: 500, v: 0.3, a: 0.8 }); ton({ f: 87, duree: 1.8, type: 'sine', v: 0.2, a: 0.5 }); };
MOTIFS.concert = () => { arpege([262, 330, 392, 523], { type: 'triangle', v: 0.1, pas: 0.12, duree: 0.6 }); arpege([392, 494, 587, 784], { type: 'triangle', v: 0.1, pas: 0.12, duree: 0.6, depart: 0.9 }); ton({ f: 523, duree: 1.4, type: 'sine', v: 0.12, retard: 1.5 }); };
MOTIFS.grandetoile = () => { for (let i = 0; i < 6; i++) ton({ f: 1760 + i * 110, f2: 1500, duree: 0.3, type: 'sine', v: 0.04, retard: 0.15 + i * 0.22 }); ton({ f: 110, duree: 1.8, type: 'triangle', v: 0.1, a: 0.5 }); };
MOTIFS.tableau = () => { for (let i = 0; i < 5; i++) bruit({ duree: 0.12, type: 'highpass', f: 3200 + i * 300, q: 1, v: 0.18, retard: 0.1 + i * 0.2 }); ton({ f: 523, f2: 784, duree: 1.2, type: 'triangle', v: 0.06, retard: 1.1 }); ton({ f: 131, duree: 1.8, type: 'sine', v: 0.08, retard: 0.1 }); };
MOTIFS.mecanique = () => { for (let i = 0; i < 8; i++) bruit({ duree: 0.05, type: 'bandpass', f: i % 2 ? 2400 : 1600, q: 6, v: 0.25, retard: 0.15 + i * 0.18 }); ton({ f: 65, duree: 1.6, type: 'square', v: 0.05, a: 0.3, retard: 0.2 }); };
MOTIFS.saline = () => { bruit({ duree: 1.8, type: 'highpass', f: 3000, v: 0.12, a: 0.6 }); arpege([988, 1319, 1760], { type: 'sine', v: 0.06, pas: 0.25, duree: 1.2, depart: 0.4 }); };
MOTIFS.creuset = () => { for (let i = 0; i < 5; i++) ton({ f: 300 + i * 60, f2: 900, duree: 0.1, type: 'sine', v: 0.1, retard: 0.2 + i * 0.25 }); ton({ f: 196, f2: 185, duree: 2, type: 'triangle', v: 0.08, a: 0.4 }); };
MOTIFS.blanc = () => { ton({ f: 2093, duree: 2.4, type: 'sine', v: 0.04, a: 1 }); ton({ f: 41, duree: 2.4, type: 'sine', v: 0.35, a: 0.8 }); bruit({ duree: 0.6, type: 'lowpass', f: 300, v: 0.4, retard: 1.6 }); };
MOTIFS.page = () => { MOTIFS.blanc(); ton({ f: 98, f2: 49, duree: 2, type: 'sawtooth', v: 0.08, retard: 0.4 }); };
MOTIFS.vivant = () => { MOTIFS.tableau(); for (let i = 0; i < 5; i++) ton({ f: [523, 659, 784, 988, 1047][i], duree: 0.5, type: 'triangle', v: 0.05, retard: 1.4 + i * 0.12 }); };
const MOTIF_DE = { craie: 'tableau', feu: 'forge', foudre: 'ciel', givre: 'lac', pierre: 'menhirs', encre: 'encre', onde: 'echos', 'gravité': 'puits', verre: 'miroirs', tranchant: 'epees', espace: 'horizon', glaise: 'atelier', 'végétal': 'jardin', temps: 'clepsydre', lune: 'meute', soleil: 'zenith', vent: 'tempete', poison: 'marais', 'marée': 'maree', ombre: 'eclipse', aimant: 'pole', 'rêve': 'reverie', essaim: 'ruche', corbeaux: 'nuee', papier: 'origami', 'chaînes': 'geole', spores: 'sporee', chance: 'grandjeu', spectre: 'limbes', 'fumée': 'brouillard', musique: 'concert', soie: 'grandetoile', rouages: 'mecanique', sel: 'saline', mercure: 'creuset', 'néant': 'blanc' };
// Le grain de chaque élément sur un coup (v : force).
const TIMBRES = {
  craie: (v) => bruit({ duree: 0.07, type: 'highpass', f: 3600, q: 1, v: 0.22 * v }),
  soie: (v) => ton({ f: 1760, f2: 2200, duree: 0.18, type: 'sine', v: 0.05 * v }),
  rouages: (v) => { bruit({ duree: 0.06, type: 'bandpass', f: 1800, q: 6, v: 0.3 * v }); ton({ f: 180, duree: 0.08, type: 'square', v: 0.04 * v }); },
  sel: (v) => bruit({ duree: 0.12, type: 'highpass', f: 4500, v: 0.3 * v }),
  mercure: (v) => ton({ f: 700, f2: 1400, duree: 0.15, type: 'sine', v: 0.1 * v }),
  'néant': (v) => { ton({ f: 60, f2: 30, duree: 0.3, type: 'sine', v: 0.3 * v }); ton({ f: 2400, duree: 0.2, type: 'sine', v: 0.02 * v }); },
  soleil: (v) => ton({ f: 1568, f2: 2093, duree: 0.2, type: 'triangle', v: 0.07 * v }),
  vent: (v) => bruit({ duree: 0.22, type: 'bandpass', f: 800, f2: 2200, q: 2, v: 0.3 * v }),
  poison: (v) => ton({ f: 300, f2: 500, duree: 0.12, type: 'sine', v: 0.12 * v }),
  'marée': (v) => bruit({ duree: 0.3, f: 500, f2: 1500, v: 0.3 * v }),
  ombre: (v) => ton({ f: 140, f2: 90, duree: 0.25, type: 'sine', v: 0.2 * v }),
  aimant: (v) => { ton({ f: 90, duree: 0.15, type: 'square', v: 0.05 * v }); bruit({ duree: 0.06, type: 'highpass', f: 3000, v: 0.2 * v }); },
  'rêve': (v) => ton({ f: 1319, f2: 1760, duree: 0.3, type: 'sine', v: 0.06 * v }),
  essaim: (v) => ton({ f: 230, f2: 260, duree: 0.25, type: 'sawtooth', v: 0.04 * v }),
  corbeaux: (v) => ton({ f: 600, f2: 400, duree: 0.15, type: 'sawtooth', v: 0.06 * v }),
  papier: (v) => bruit({ duree: 0.08, type: 'highpass', f: 2500, v: 0.3 * v }),
  'chaînes': (v) => { bruit({ duree: 0.12, type: 'bandpass', f: 2400, q: 5, v: 0.25 * v }); ton({ f: 1300, duree: 0.1, type: 'square', v: 0.03 * v }); },
  spores: (v) => bruit({ duree: 0.15, type: 'lowpass', f: 600, f2: 200, v: 0.35 * v }),
  chance: (v) => bruit({ duree: 0.05, type: 'highpass', f: 4000, v: 0.3 * v }),
  spectre: (v) => ton({ f: 523, f2: 494, duree: 0.35, type: 'sine', v: 0.08 * v }),
  'fumée': (v) => bruit({ duree: 0.3, f: 300, f2: 600, v: 0.25 * v }),
  musique: (v) => { const f = [523, 659, 784][(Math.random() * 3) | 0]; ton({ f, duree: 0.25, type: 'triangle', v: 0.09 * v }); },
  'végétal': (v) => bruit({ duree: 0.2, type: 'bandpass', f: 1400, f2: 600, q: 2, v: 0.28 * v }),
  temps: (v) => { ton({ f: 2093, duree: 0.06, type: 'square', v: 0.04 * v }); ton({ f: 1568, duree: 0.06, type: 'square', v: 0.04 * v, retard: 0.09 }); },
  lune: (v) => ton({ f: 660, f2: 990, duree: 0.25, type: 'triangle', v: 0.08 * v }),
  feu: (v) => bruit({ duree: 0.25, f: 900, f2: 2600, v: 0.2 * v }),
  foudre: (v) => { bruit({ duree: 0.06, type: 'highpass', f: 3500, v: 0.3 * v }); ton({ f: 1800, f2: 300, duree: 0.1, type: 'sawtooth', v: 0.05 * v }); },
  givre: (v) => ton({ f: 2637, duree: 0.25, type: 'sine', v: 0.07 * v }),
  pierre: (v) => ton({ f: 70, f2: 45, duree: 0.25, type: 'sine', v: 0.4 * v }),
  encre: (v) => bruit({ duree: 0.2, type: 'bandpass', f: 400, f2: 150, q: 5, v: 0.3 * v }),
  onde: (v) => ton({ f: 196, duree: 0.6, type: 'sine', v: 0.18 * v }),
  'gravité': (v) => ton({ f: 220, f2: 70, duree: 0.25, type: 'sine', v: 0.2 * v }),
  verre: (v) => { ton({ f: 3136, duree: 0.2, type: 'sine', v: 0.06 * v }); ton({ f: 4186, duree: 0.15, type: 'sine', v: 0.04 * v }); },
  tranchant: (v) => bruit({ duree: 0.12, type: 'highpass', f: 5000, f2: 8000, v: 0.25 * v }),
  espace: (v) => ton({ f: 880, f2: 1760, duree: 0.18, type: 'sine', v: 0.08 * v }),
  glaise: (v) => bruit({ duree: 0.18, f: 300, f2: 100, q: 3, v: 0.35 * v }),
};

/** La nappe de l'arène : deux oscillateurs graves ; dans un Territoire, une autre note. */
export function ambiance(note = 55, force = 0.04) {
  if (!ctx) return;
  if (!nappe) {
    const g = ctx.createGain(); g.gain.value = 0;
    const fi = ctx.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 400;
    const a = ctx.createOscillator(), b = ctx.createOscillator();
    a.type = 'sawtooth'; b.type = 'sine';
    a.connect(fi); b.connect(fi); fi.connect(g).connect(maitre);
    a.start(); b.start();
    nappe = { g, a, b };
  }
  const t = t0();
  nappe.a.frequency.setTargetAtTime(note, t, 0.5);
  nappe.b.frequency.setTargetAtTime(note * 1.5, t, 0.5);
  nappe.g.gain.setTargetAtTime(force, t, 0.6);
}
export function couperAmbiance() { if (nappe) nappe.g.gain.setTargetAtTime(0, t0(), 0.3); }

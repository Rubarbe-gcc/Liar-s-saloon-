/**
 * VESTIAIRE — les génériques (un par saison) : l'ouverture et la fin, avec leur musique faite au WebAudio.
 * L'ouverture : des plans rapides calés sur la mesure (le titre, les personnages en coupes, le duel, les yeux, l'équipe).
 * La fin : une musique lente, l'équipe en rang et le générique qui défile.
 * `jouerGenerique(hote, { saison, genre: 'op' | 'ed' })` → { fin (promesse résolue à la fin ou quand on passe), arreter() }.
 * `jouerTheme(saison, genre)` → { stop } (sert aussi aux bandes-annonces).
 */
import { volume } from '../js/reglages.js';

import { PERSOS, CLUBS } from '../../../shared/vestiaire/clubs.js';
import { SAISONS } from '../../../shared/vestiaire/serie.js';
import { visage } from './visage.js';
import { estMuet } from '../../plein-stade/commun/son.js';

/* ---------------- Les génériques de chaque saison ---------------- */
export const GENERIQUES = {
  1: { couleur: '#2f6bff', fond: '#10151f', chanson: 'Onze numéros', fin: 'Cire rouge', equipe: 'grise',
    persos: ['noe', 'raphael', 'elio', 'octave', 'malik', 'bastien', 'kassim', 'lhermitte'], duel: ['noe', 'raphael'], rang: ['bastien', 'malik', 'elio', 'raphael', 'noe'],
    op: { bpm: 152, racine: 50, prog: [9, 5, 0, 7], graine: 11 }, ed: { bpm: 80, racine: 55, prog: [0, 9, 5, 7], graine: 3 } },
  2: { couleur: '#d4af37', fond: '#0b1e2a', chanson: 'Le Duel des numéros', fin: 'Article vingt-quatre', equipe: 'houle',
    persos: ['noe', 'raphael', 'octave', 'lestrade', 'malik', 'kassim', 'elio', 'lhermitte'], duel: ['noe', 'raphael'], rang: ['kassim', 'malik', 'octave', 'raphael', 'noe'],
    op: { bpm: 160, racine: 52, prog: [9, 7, 5, 7], graine: 29 }, ed: { bpm: 76, racine: 57, prog: [5, 7, 9, 0], graine: 8 } },
  3: { couleur: '#9ff3ff', fond: '#06121c', chanson: 'Marée haute', fin: 'Il n’y a que onze numéros', equipe: 'onze',
    persos: ['noe', 'elio', 'raphael', 'octave', 'kerval', 'malik', 'kassim', 'lhermitte'], duel: ['noe', 'elio'], rang: ['kassim', 'malik', 'octave', 'raphael', 'noe'],
    op: { bpm: 166, racine: 45, prog: [9, 5, 7, 4], graine: 47 }, ed: { bpm: 72, racine: 53, prog: [0, 4, 9, 5], graine: 21 } },
};

/* ---------------- La musique ---------------- */
let ctx = null;
function audio() {
  if (estMuet()) return null;
  if (!ctx) { try { ctx = new AudioContext(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function hasard(g) { let s = g >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** Joue le thème (en boucle jusqu'à stop). */
export function jouerTheme(saison, genre) {
  const a = audio();
  const T = GENERIQUES[saison]?.[genre];
  if (!a || !T) return { stop() {}, mesure: 240 / (T?.bpm || 120) };
  const sortie = a.createGain(); sortie.gain.value = (genre === 'op' ? 0.5 : 0.42) * volume('musique');
  const comp = a.createDynamicsCompressor(); sortie.connect(comp).connect(a.destination);
  const noire = 60 / T.bpm, mesure = noire * 4;
  const r = hasard(T.graine);
  // Un motif de mélodie par saison : 8 croches, des notes de l'accord (ou un silence).
  const motifs = [0, 1].map(() => Array.from({ length: 8 }, () => (r() < 0.22 ? null : Math.floor(r() * 4))));
  const bruitBuf = (() => { const n = a.sampleRate * 0.3, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const note = (t, f, dur, { type = 'sine', vol = 0.1, filtre = 0 } = {}) => {
    const o = a.createOscillator(); o.type = type; o.frequency.value = f;
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o; if (filtre) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filtre; o.connect(fl); n = fl; }
    n.connect(g).connect(sortie); o.start(t); o.stop(t + dur + 0.05);
  };
  const caisse = (t, vol, freq, dur) => {
    const s = a.createBufferSource(); s.buffer = bruitBuf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(sortie); s.start(t); s.stop(t + dur);
  };
  const grosse = (t, vol = 0.9) => { const o = a.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(sortie); o.start(t); o.stop(t + 0.25); };
  const accord = (deg) => { const mineur = deg === 9 || deg === 4 || deg === 2; return [deg, deg + (mineur ? 3 : 4), deg + 7, deg + 12]; };
  let t0 = a.currentTime + 0.08, k = 0, actif = true;
  const programmer = () => {
    if (!actif) return;
    while (t0 < a.currentTime + 0.6) {
      const deg = T.prog[k % T.prog.length], acc = accord(deg).map((d) => T.racine + d);
      if (genre === 'op') {
        for (let b = 0; b < 4; b++) {
          const t = t0 + b * noire;
          grosse(t); if (b === 1 || b === 3) caisse(t, 0.5, 1800, 0.16);
          if (b === 2) grosse(t + noire / 2, 0.6);
          for (let c = 0; c < 2; c++) caisse(t + c * noire / 2, 0.12, 8000, 0.04);
          for (let c = 0; c < 2; c++) note(t + c * noire / 2, hz(acc[0] - 12), noire / 2 * 0.9, { type: 'sawtooth', vol: 0.09, filtre: 700 });
        }
        if (k >= 2) {
          const m = motifs[Math.floor(k / 2) % 2];
          m.forEach((i, c) => { if (i !== null) note(t0 + c * noire / 2, hz(acc[i] + 12), noire / 2 * 0.95, { type: 'square', vol: 0.045, filtre: 3200 }); });
        }
        acc.slice(0, 3).forEach((n) => note(t0, hz(n), mesure * 0.95, { type: 'sawtooth', vol: 0.018, filtre: 1400 }));
      } else {
        grosse(t0, 0.35);
        for (let c = 0; c < 8; c++) note(t0 + c * noire / 2, hz(acc[[0, 1, 2, 3, 2, 1, 2, 3][c]] + 12), noire * 1.4, { type: 'triangle', vol: 0.07 });
        acc.slice(0, 3).forEach((n) => note(t0, hz(n), mesure, { type: 'sine', vol: 0.035 }));
        note(t0, hz(acc[0] - 12), mesure * 0.9, { type: 'sine', vol: 0.12 });
        if (k % 2 === 1) motifs[0].forEach((i, c) => { if (i !== null && c % 2 === 0) note(t0 + c * noire / 2, hz(acc[i] + 24), noire * 0.9, { type: 'sine', vol: 0.03 }); });
      }
      t0 += mesure; k++;
    }
    setTimeout(programmer, 150);
  };
  programmer();
  return {
    mesure,
    stop(fondu = 0.6) { actif = false; const t = a.currentTime; sortie.gain.setTargetAtTime(0, t, fondu / 3); setTimeout(() => sortie.disconnect(), fondu * 1000 + 300); },
  };
}

/* ---------------- Les images ---------------- */
const echap = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const tenueDe = (cle, equipe) => {
  if (cle === 'lhermitte') return '#2a2f3a';
  if (cle === 'desmarais' || cle === 'lou') return '#5a4a3a';
  const c = (CLUBS[equipe]?.joueurs.some((j) => j.cle === cle) && CLUBS[equipe]) || Object.values(CLUBS).find((x) => x.joueurs.some((j) => j.cle === cle));
  return c ? c.maillot.fond : '#444';
};
const portrait = (cle, ex, equipe, cadre = 'buste') => visage(PERSOS[cle], ex, { cadre, tenue: tenueDe(cle, equipe), id: `g${cle}${Math.random().toString(36).slice(2, 6)}` });

export function jouerGenerique(hote, { saison, genre = 'op', connus = null }) {
  const G = GENERIQUES[saison], S = SAISONS[saison - 1];
  // Pas de surprise gâchée : seulement les personnages qu'on a déjà rencontrés (connus : Set de clés).
  const vu = (c) => PERSOS[c] && (!connus || connus.has(c));
  const persos = G ? G.persos.filter(vu) : [], rang = G ? G.rang.filter(vu) : [];
  const duel = G && G.duel.every(vu) ? G.duel : persos.length > 1 ? [persos[0], persos[1]] : [];
  if (!G) return { fin: Promise.resolve(), arreter() {} };
  const E = document.createElement('div');
  E.className = `vs-gen vs-gen-${genre}`;
  E.style.setProperty('--gc', G.couleur); E.style.setProperty('--gf', G.fond);
  E.innerHTML = '<div class="vs-gen-scene"></div><button class="vs-gen-passer">Passer ▸▸</button>';
  hote.appendChild(E);
  const scene = E.querySelector('.vs-gen-scene');
  const musique = jouerTheme(saison, genre);
  const M = musique.mesure * 1000;
  let fini = false, minuteries = [], resoudre;
  const plan = (html, cls = '') => { scene.innerHTML = `<div class="vs-gp ${cls}">${html}</div>`; };
  const finir = () => { if (fini) return; fini = true; minuteries.forEach(clearTimeout); musique.stop(genre === 'op' ? 0.4 : 1.2); E.classList.add('sort'); setTimeout(() => { E.remove(); resoudre(); }, 450); };
  E.querySelector('.vs-gen-passer').addEventListener('click', (e) => { e.stopPropagation(); finir(); });
  E.addEventListener('click', (e) => e.stopPropagation());

  const plans = [];
  if (genre === 'op') {
    plans.push([2, () => plan(`<div class="vs-gp-logo"><b>VESTIAIRE</b></div>`, 'logo')]);
    persos.forEach((cle, i) => {
      const p = PERSOS[cle];
      plans.push([i % 3 === 2 ? 0.5 : 1, () => plan(`<div class="vs-gp-perso ${i % 2 ? 'droite' : ''}" style="--pc:${p.accent}">${portrait(cle, i % 3 === 0 ? 'ego' : 'serieux', G.equipe)}</div><div class="vs-gp-nom ${i % 2 ? 'droite' : ''}"><b>${echap(p.nom.split(' ')[0])}</b><small>${echap(p.nom.split(' ').slice(1).join(' '))}</small></div>`, `rayons ${i % 2 ? 'g' : 'd'}`)]);
      if (i === 3 && duel.length) plans.push([1, () => plan(`<div class="vs-gp-yeux">${portrait(duel[0], 'ego', G.equipe, 'yeux')}</div><div class="vs-gp-ligne"></div>`, 'noir')]);
    });
    if (duel.length === 2) plans.push([2, () => plan(`<div class="vs-gp-duel"><div class="a" style="--pc:${PERSOS[duel[0]].accent}">${portrait(duel[0], 'ego', G.equipe, 'gros')}</div><div class="b" style="--pc:${PERSOS[duel[1]].accent}">${portrait(duel[1], 'ego', G.equipe, 'gros')}</div><i>VS</i></div>`, 'duel')]);
    plans.push([3, () => plan(`<div class="vs-gp-rang">${rang.map((c) => `<div>${portrait(c, 'serieux', G.equipe)}</div>`).join('')}</div><div class="vs-gp-titre"><b>VESTIAIRE</b><small>SAISON ${saison} · ${echap(S.titre.toUpperCase())}</small><em>♪ « ${echap(G.chanson)} »</em></div>`, 'final')]);
  } else {
    const credits = [
      `<b>VESTIAIRE</b><small>${S.film ? 'Le film' : `Saison ${saison}`} · ${echap(S.titre)}</small>`,
      ...persos.map((c) => `<span>${echap(PERSOS[c].nom)}</span><small>${echap(PERSOS[c].role)}</small>`),
      `<span>Musique de fin</span><small>« ${echap(G.fin)} »</small>`,
      '<span>Une série INSERT COIN</span><small>Histoire, personnages et clubs inventés</small>',
    ];
    plans.push([10, () => plan(`<div class="vs-ge-rang">${rang.map((c, i) => `<div style="animation-delay:${i * 0.6}s">${portrait(c, i === rang.length - 1 ? 'sourire' : 'neutre', G.equipe)}</div>`).join('')}</div><div class="vs-ge-credits"><div class="defile" style="animation-duration:${(10 * M) / 1000}s">${credits.map((c) => `<p>${c}</p>`).join('')}</div></div>`, 'fin')]);
  }
  const fin = new Promise((res) => { resoudre = res; });
  let t = 0;
  for (const [mesures, f] of plans) { minuteries.push(setTimeout(() => { if (!fini) f(); }, t)); t += mesures * M; }
  minuteries.push(setTimeout(finir, t));
  return { fin, arreter: finir };
}

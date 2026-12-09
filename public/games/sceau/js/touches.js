/**
 * SCEAU — les commandes : clavier (touches au choix), souris, manette, tactile.
 *
 * Tout finit en un nombre de 14 bits (shared/sceau/regles.js, T), celui que lit
 * le moteur et qui part sur le réseau.
 *
 * Clavier : une touche par action, gardées d'une fois sur l'autre (clé
 * `sceau.touches`) ; on les change dans le tableau des commandes (une touche
 * déjà prise passe à l'action qu'on vient de quitter). Les flèches font
 * toujours bouger. Échap et P : la pause. Les touches sont lues par leur place
 * (e.code) : le nom affiché suit la disposition du clavier (AZERTY : Z).
 * Souris (pendant le combat) : clic gauche = frappe, clic droit = bouclier.
 * Manette : stick gauche ; A saut, B esquive, X frappe, Y éclair, RB feu,
 * LB bouclier, RT givre, LT mur, croix haut (ou L3) Territoire, croix bas (ou R3) ulti.
 */

import { T } from '../../../shared/sceau/regles.js';

const CLE = 'sceau.touches';

/** [action, libellé, bit, touche par défaut, ce que ça fait] */
export const ACTIONS = [
  ['haut', 'Avancer', T.h, 'KeyW', 'Vers l’adversaire (on le vise toujours)'],
  ['bas', 'Reculer', T.b, 'KeyS', ''],
  ['gauche', 'Gauche', T.g, 'KeyA', 'Tourner autour de lui'],
  ['droite', 'Droite', T.d, 'KeyD', ''],
  ['saut', 'Saut', T.J, 'Space', 'Deux fois : le double saut (pour passer les ondes)'],
  ['dash', 'Esquive', T.D, 'ShiftLeft', 'Un bond intouchable ; les charges reviennent seules'],
  ['frappe', 'Frappe', T.A, 'KeyJ', 'Trois coups. Relance pile quand ça touche : la FÊLURE'],
  ['eclair', 'Sort 1', T.E, 'KeyK', 'Le premier sort de ton sorcier (le plus rapide)'],
  ['feu', 'Sort 2', T.F, 'KeyL', 'Le deuxième sort (certains se chargent : tenir, puis lâcher)'],
  ['bouclier', 'Bouclier', T.B, 'KeyU', 'Tenir. Levé au dernier moment : il renvoie le projectile'],
  ['givre', 'Sort 3', T.I, 'KeyI', 'Le troisième sort'],
  ['mur', 'Sort 4', T.M, 'KeyO', 'Le quatrième sort'],
  ['territoire', 'Territoire', T.U, 'KeyE', 'Si ton sorcier en a un. Jauge pleine : le signe, puis le dôme se referme'],
  ['ulti', 'Ulti', T.R, 'KeyR', 'Jauge d’ulti pleine : ta technique secrète'],
];
const DEFAUT = Object.fromEntries(ACTIONS.map(([a, , , c]) => [a, c]));
const RESERVEES = ['Escape', 'KeyP'];
const FLECHES = { ArrowUp: T.h, ArrowDown: T.b, ArrowLeft: T.g, ArrowRight: T.d };

let choix = { ...DEFAUT };
try {
  const s = JSON.parse(localStorage.getItem(CLE) || 'null');
  if (s) for (const [a] of ACTIONS) if (typeof s[a] === 'string') choix[a] = s[a];
} catch { /* ignore */ }
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(choix)); } catch { /* ignore */ } };

let disposition = null;
navigator.keyboard?.getLayoutMap?.().then((m) => { disposition = m; }).catch(() => {});
const SPECIALES = {
  Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj dr.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dr.', AltLeft: 'Alt', AltRight: 'Alt Gr',
  Enter: 'Entrée', Tab: 'Tab', Backspace: '⌫', CapsLock: 'Verr. maj', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
};
export function nomTouche(code) {
  if (SPECIALES[code]) return SPECIALES[code];
  const d = disposition?.get(code);
  if (d) return d.toUpperCase();
  return code.replace(/^Key|^Digit|^Numpad/, '');
}
export const toucheDe = (a) => choix[a];

export function changer(a, code) {
  if (RESERVEES.includes(code)) return false;
  const autre = ACTIONS.find(([x]) => x !== a && choix[x] === code);
  if (autre) choix[autre[0]] = choix[a];
  choix[a] = code;
  garder();
  return true;
}
export function parDefaut() { choix = { ...DEFAUT }; garder(); }

function table() {
  const t = { ...FLECHES };
  for (const [a, , bit] of ACTIONS) t[choix[a]] = bit;
  return t;
}

/* ---------------- Le clavier et la souris ---------------- */

const tenues = new Set();
let souris = 0;
let surPause = null;
let enJeu = () => false;
let branche = false;

export function ecouter(pause, jeu) {
  surPause = pause;
  enJeu = jeu;
  if (branche) return;
  branche = true;
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (enJeu() || document.body.classList.contains('en-pause')) surPause?.(); return; }
    if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (table()[e.code] === undefined) return;
    tenues.add(e.code);
    if (enJeu()) e.preventDefault();
  });
  addEventListener('keyup', (e) => tenues.delete(e.code));
  addEventListener('blur', () => { tenues.clear(); souris = 0; });
  const scene = document.getElementById('scene');
  scene.addEventListener('mousedown', (e) => { if (!enJeu()) return; if (e.button === 0) souris |= T.A; if (e.button === 2) souris |= T.B; e.preventDefault(); });
  addEventListener('mouseup', (e) => { if (e.button === 0) souris &= ~T.A; if (e.button === 2) souris &= ~T.B; });
  scene.addEventListener('contextmenu', (e) => e.preventDefault());
}

/* ---------------- Le tactile ---------------- */

const tactile = { mx: 0, my: 0, boutons: 0, id: null, ox: 0, oy: 0 };
export function brancherTactile(zone, boutons) {
  const joy = zone.querySelector('.joy'), bouton = zone.querySelector('.joy-bouton');
  zone.addEventListener('pointerdown', (e) => {
    if (tactile.id !== null) return;
    tactile.id = e.pointerId;
    const r = zone.getBoundingClientRect();
    tactile.ox = e.clientX; tactile.oy = e.clientY;
    joy.style.left = `${e.clientX - r.left}px`; joy.style.top = `${e.clientY - r.top}px`; joy.classList.add('actif');
    zone.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== tactile.id) return;
    const dx = e.clientX - tactile.ox, dy = e.clientY - tactile.oy, d = Math.hypot(dx, dy), max = 46, k = d > max ? max / d : 1;
    bouton.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    tactile.mx = d > 12 ? dx / Math.max(d, max) : 0;
    tactile.my = d > 12 ? -dy / Math.max(d, max) : 0;
  });
  const fin = (e) => { if (e.pointerId !== tactile.id) return; tactile.id = null; tactile.mx = 0; tactile.my = 0; bouton.style.transform = ''; joy.classList.remove('actif'); };
  zone.addEventListener('pointerup', fin);
  zone.addEventListener('pointercancel', fin);
  for (const b of boutons) {
    const bit = T[b.dataset.t];
    const lacher = () => { tactile.boutons &= ~bit; b.classList.remove('appuye'); };
    b.addEventListener('pointerdown', (e) => { tactile.boutons |= bit; b.classList.add('appuye'); b.setPointerCapture(e.pointerId); e.preventDefault(); navigator.vibrate?.(8); });
    b.addEventListener('pointerup', lacher);
    b.addEventListener('pointercancel', lacher);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}

/* ---------------- La manette ---------------- */

let startAvant = false;
function manette() {
  let m = 0;
  for (const p of navigator.getGamepads ? navigator.getGamepads() : []) {
    if (!p) continue;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const btn = (i) => !!p.buttons[i]?.pressed;
    if (ax < -0.35 || btn(14)) m |= T.g;
    if (ax > 0.35 || btn(15)) m |= T.d;
    if (ay < -0.35) m |= T.h;
    if (ay > 0.35) m |= T.b;
    if (btn(0)) m |= T.J;
    if (btn(1)) m |= T.D;
    if (btn(2)) m |= T.A;
    if (btn(3)) m |= T.E;
    if (btn(5)) m |= T.F;
    if (btn(4)) m |= T.B;
    if (btn(7)) m |= T.I;
    if (btn(6)) m |= T.M;
    if (btn(12) || btn(10)) m |= T.U;
    if (btn(13) || btn(11)) m |= T.R;
    const start = btn(9);
    if (start && !startAvant) surPause?.();
    startAvant = start;
  }
  return m;
}

/** Les touches du joueur, maintenant. */
export function lire() {
  const t = table();
  let m = 0;
  for (const c of tenues) m |= t[c] || 0;
  if (tactile.mx || tactile.my) {
    const s = Math.round(Math.atan2(tactile.my, tactile.mx) / (Math.PI / 4));
    m |= [T.d, T.d | T.h, T.h, T.h | T.g, T.g, T.g | T.b, T.b, T.b | T.d][(s + 8) % 8];
  }
  m |= tactile.boutons | souris | manette();
  if ((m & T.g) && (m & T.d)) m &= ~(T.g | T.d);
  if ((m & T.h) && (m & T.b)) m &= ~(T.h | T.b);
  return m;
}

export const estTactile = () => matchMedia('(pointer: coarse)').matches;

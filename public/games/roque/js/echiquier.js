/**
 * ROQUE — l'échiquier à l'écran (SVG) : cases, pièces, marques, flèches,
 * animation des coups, clic, toucher et glisser-déposer.
 */

import { defsPieces, symbole } from './pieces.js';

const NS = 'http://www.w3.org/2000/svg';
export const THEMES = [
  { id: 'ardoise', nom: 'Ardoise', clair: '#dfe6ee', fonce: '#7d93ae' },
  { id: 'emeraude', nom: 'Émeraude', clair: '#ebe8d6', fonce: '#6f977a' },
  { id: 'noyer', nom: 'Noyer', clair: '#ecd5ad', fonce: '#a87650' },
  { id: 'nuit', nom: 'Nuit', clair: '#9aa3b8', fonce: '#4b546c' },
];

/**
 * o : {
 *   peutPrendre(case) → bool     une pièce que le joueur peut déplacer ;
 *   cibles(case) → [cases]       les arrivées légales depuis cette case ;
 *   jouer(de, a)                 le joueur a choisi un coup ;
 * }
 */
export function creerEchiquier(svg, o = {}) {
  svg.innerHTML = `${defsPieces()}<g class="e-cases"></g><g class="e-marques"></g><g class="e-coord"></g><g class="e-pieces"></g><g class="e-fleches"></g><g class="e-glisse"></g>`;
  const [gCases, gMarques, gCoord, gPieces, gFleches, gGlisse] = ['e-cases', 'e-marques', 'e-coord', 'e-pieces', 'e-fleches', 'e-glisse'].map((c) => svg.querySelector(`.${c}`));
  let theme = THEMES[0];
  let retourne = false;
  let etat = { b: new Int8Array(64), dernier: null, echec: -1, fleches: [] };
  let sel = -1, cibles = [];
  let actif = true;

  const xy = (s) => {
    const c = s & 7, r = s >> 3;
    return retourne ? [(7 - c) * 100, r * 100] : [c * 100, (7 - r) * 100];
  };
  const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };

  function dessinerCases() {
    gCases.innerHTML = ''; gCoord.innerHTML = '';
    for (let s = 0; s < 64; s++) {
      const [x, y] = xy(s);
      const clair = ((s >> 3) + (s & 7)) % 2 === 1;
      gCases.appendChild(el('rect', { x, y, width: 100, height: 100, fill: clair ? theme.clair : theme.fonce }));
      const col = s & 7, rang = s >> 3;
      const coul = clair ? theme.fonce : theme.clair;
      if (rang === (retourne ? 7 : 0)) { const t = el('text', { x: x + 92, y: y + 94, fill: coul, 'text-anchor': 'end', class: 'coord' }); t.textContent = 'abcdefgh'[col]; gCoord.appendChild(t); }
      if (col === (retourne ? 7 : 0)) { const t = el('text', { x: x + 6, y: y + 22, fill: coul, class: 'coord' }); t.textContent = rang + 1; gCoord.appendChild(t); }
    }
  }

  function dessinerMarques() {
    gMarques.innerHTML = '';
    const carre = (s, cls) => { const [x, y] = xy(s); gMarques.appendChild(el('rect', { x, y, width: 100, height: 100, class: cls })); };
    if (etat.dernier) { carre(etat.dernier[0], 'm-dernier'); carre(etat.dernier[1], 'm-dernier'); }
    if (etat.echec >= 0) { const [x, y] = xy(etat.echec); gMarques.appendChild(el('circle', { cx: x + 50, cy: y + 50, r: 48, class: 'm-echec' })); }
    if (sel >= 0) carre(sel, 'm-sel');
    for (const s of cibles) {
      const [x, y] = xy(s);
      if (etat.b[s]) gMarques.appendChild(el('circle', { cx: x + 50, cy: y + 50, r: 45, class: 'm-prise' }));
      else gMarques.appendChild(el('circle', { cx: x + 50, cy: y + 50, r: 15, class: 'm-cible' }));
    }
  }

  function dessinerPieces(anim = []) {
    gPieces.innerHTML = '';
    for (let s = 0; s < 64; s++) {
      const p = etat.b[s];
      if (!p) continue;
      const [x, y] = xy(s);
      const u = el('use', { href: `#${symbole(p)}`, width: 100, height: 100, 'data-case': s });
      const a = anim.find((m) => m[1] === s);
      if (a) {
        const [x0, y0] = xy(a[0]);
        u.style.transform = `translate(${x0}px,${y0}px)`;
        gPieces.appendChild(u);
        u.getBoundingClientRect();
        requestAnimationFrame(() => { u.classList.add('anime'); u.style.transform = `translate(${x}px,${y}px)`; });
      } else {
        u.style.transform = `translate(${x}px,${y}px)`;
        gPieces.appendChild(u);
      }
    }
  }

  function dessinerFleches() {
    gFleches.innerHTML = '';
    for (const [de, a, coul] of etat.fleches || []) {
      const [x0, y0] = xy(de), [x1, y1] = xy(a);
      const cx0 = x0 + 50, cy0 = y0 + 50, cx1 = x1 + 50, cy1 = y1 + 50;
      const dx = cx1 - cx0, dy = cy1 - cy0, L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L, px = -uy, py = ux;
      const fin = L - 8, tete = 34, larg = 9, lt = 24;
      const p = (t, n) => `${cx0 + ux * t + px * n},${cy0 + uy * t + py * n}`;
      const d = `M${p(18, -larg)} L${p(fin - tete, -larg)} L${p(fin - tete, -lt)} L${p(fin, 0)} L${p(fin - tete, lt)} L${p(fin - tete, larg)} L${p(18, larg)} Z`;
      gFleches.appendChild(el('path', { d, fill: coul, opacity: 0.82 }));
    }
  }

  /** Les pièces tombées (séisme) : elles rétrécissent et disparaissent. */
  function dessinerTombes() {
    for (const [s, p] of etat.tombes || []) {
      if (!p) continue;
      const [x, y] = xy(s);
      const g = el('g', { transform: `translate(${x},${y})` });
      g.appendChild(el('use', { href: `#${symbole(p)}`, width: 100, height: 100, class: 'tombe' }));
      gGlisse.appendChild(g);
      setTimeout(() => g.remove(), 1100);
    }
  }

  function tout(anim) { dessinerMarques(); dessinerPieces(anim); dessinerFleches(); dessinerTombes(); }

  /* ---------------- Entrées ---------------- */

  const caseSous = (e) => {
    const r = svg.getBoundingClientRect();
    const c = Math.floor(((e.clientX - r.left) / r.width) * 8), l = Math.floor(((e.clientY - r.top) / r.height) * 8);
    if (c < 0 || c > 7 || l < 0 || l > 7) return -1;
    return retourne ? l * 8 + (7 - c) : (7 - l) * 8 + c;
  };
  const versSvg = (e) => {
    const r = svg.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 800, ((e.clientY - r.top) / r.height) * 800];
  };

  function choisir(s) {
    sel = s; cibles = s >= 0 ? (o.cibles?.(s) || []) : [];
    dessinerMarques();
  }

  let appui = null; // { s, x, y, glisse, dejaSel, fantome }
  svg.addEventListener('pointerdown', (e) => {
    if (!actif || e.button > 0) return;
    const s = caseSous(e);
    if (s < 0) return;
    e.preventDefault();
    if (sel >= 0 && cibles.includes(s)) { const de = sel; choisir(-1); o.jouer?.(de, s); return; }
    if (o.peutPrendre?.(s)) {
      const deja = sel === s;
      choisir(s);
      appui = { s, x: e.clientX, y: e.clientY, glisse: false, deja, id: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch { /* rien */ }
    } else choisir(-1);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!appui || e.pointerId !== appui.id) return;
    if (!appui.glisse && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 6) {
      appui.glisse = true;
      const u = gPieces.querySelector(`[data-case="${appui.s}"]`);
      if (u) u.style.opacity = '0.25';
      appui.fantome = el('use', { href: `#${symbole(etat.b[appui.s])}`, width: 120, height: 120, class: 'fantome' });
      gGlisse.appendChild(appui.fantome);
    }
    if (appui.glisse && appui.fantome) {
      const [x, y] = versSvg(e);
      appui.fantome.setAttribute('x', x - 60); appui.fantome.setAttribute('y', y - 70);
    }
  });
  const relacher = (e) => {
    if (!appui || e.pointerId !== appui.id) return;
    const a = appui; appui = null;
    gGlisse.innerHTML = '';
    if (a.glisse) {
      const s = caseSous(e);
      const u = gPieces.querySelector(`[data-case="${a.s}"]`);
      if (u) u.style.opacity = '';
      if (s >= 0 && cibles.includes(s)) { choisir(-1); o.jouer?.(a.s, s); }
    } else if (a.deja) choisir(-1);
  };
  svg.addEventListener('pointerup', relacher);
  svg.addEventListener('pointercancel', (e) => { if (appui) { appui.glisse = false; relacher(e); } });

  /* ---------------- API ---------------- */

  dessinerCases();
  return {
    /** e : { b, dernier: [de, a] | null, echec: case | -1, fleches: [[de, a, couleur]] }, anim : [[de, a], …] */
    afficher(e, anim = []) {
      etat = { tombes: [], ...etat, ...e };
      sel = -1; cibles = [];
      tout(anim);
    },
    retourner(v = !retourne) { retourne = v; dessinerCases(); tout(); },
    get retourne() { return retourne; },
    theme(id) { theme = THEMES.find((t) => t.id === id) || THEMES[0]; dessinerCases(); },
    actif(v) { actif = v; if (!v) choisir(-1); },
    deselectionner() { choisir(-1); },
    /** Coordonnées écran (en %) d'une case, pour placer le choix de promotion. */
    position(s) { const [x, y] = xy(s); return [x / 8, y / 8]; },
  };
}

/**
 * FIL DE LAME — les effets des techniques, dessinés sur un canvas (particules, arcs de coupe, traits de vitesse).
 * const fx = creerEffets(canvas) ; fx.lancer(effet, mode, { x, y, dx, dy, n, c1, c2 }) ; fx.vitesse(type, couleur) ;
 * fx.arc(x, y, r, a0, a1, couleur) ; fx.pas(dt) ; fx.vider().
 * Les coordonnées sont en fractions de l'écran (0 à 1).
 * effet : encre, rendu, sel, verre, heron, lierre, cendre, givre, ambre, corbeau, papier, sable, eclipse,
 *         et ceux des Défaits : epines, saule, miroir, fil, griffes, eau, verre-noir, notes, masques, rouages, eau-noire, lettres, lanternes, denouer.
 * mode : 'jet' (une gerbe dans une direction), 'aura' (tourne autour du point), 'pluie' (tombe sur tout l'écran), 'explosion',
 *        et ceux des gestes (gestes.js) : 'mur' (monte du sol), 'colonne', 'anneau' (court au sol), 'spirale', 'vague', 'nuee' (traverse l'écran), 'gel' (reste suspendu).
 */

/** Les couleurs et la forme des particules de chaque effet. */
export const EFFETS = {
  encre: { forme: 'tache', c: ['#0d0d12', '#0d0d12', '#e8b52a'], trait: '#0d0d12' },
  rendu: { forme: 'fil', c: ['#ffe9a8', '#ff8fa0', '#fff'], trait: '#ffd76a' },
  sel: { forme: 'cristal', c: ['#ffffff', '#dff3ff', '#8fd3ff'], trait: '#e6f6ff' },
  verre: { forme: 'eclat', c: ['#bff6ff', '#c78bff', '#ffd6ff', '#9affd8'], trait: '#e0d0ff' },
  heron: { forme: 'plume', c: ['#ffffff', '#e8eef2', '#9fb7c9'], trait: '#ffffff' },
  lierre: { forme: 'feuille', c: ['#2f8f3a', '#5fbf4a', '#b6f27a'], trait: '#3fa045' },
  cendre: { forme: 'braise', c: ['#6a6a6a', '#9a9a9a', '#ff7a2a', '#ffb05a'], trait: '#ff7a2a' },
  givre: { forme: 'flocon', c: ['#ffffff', '#bfe8ff', '#5ec8ff'], trait: '#9fe0ff' },
  ambre: { forme: 'bulle', c: ['#ffb31a', '#ffd36a', '#c8740a'], trait: '#ffb31a' },
  corbeau: { forme: 'plume', c: ['#101018', '#1c1830', '#6b4dff'], trait: '#6b4dff' },
  papier: { forme: 'bande', c: ['#fffaf0', '#fffaf0', '#e0464e'], trait: '#fffaf0' },
  sable: { forme: 'grain', c: ['#e7c27d', '#c8964a', '#f4dca8'], trait: '#e7c27d' },
  eclipse: { forme: 'anneau', c: ['#fff1b0', '#ffd76a', '#000000'], trait: '#fff1b0' },
  epines: { forme: 'epine', c: ['#2a0a14', '#5a1a2a', '#ff3b6b'], trait: '#ff3b6b' },
  saule: { forme: 'fil', c: ['#7a8a6a', '#a8b890', '#ff8fb0'], trait: '#a8b890' },
  miroir: { forme: 'eclat', c: ['#d6f0ff', '#ffffff', '#9fb0c0'], trait: '#ffffff' },
  fil: { forme: 'fil', c: ['#ff2a3a', '#d6142a', '#ff7a8a'], trait: '#ff2a3a' },
  griffes: { forme: 'braise', c: ['#ff3b3b', '#7a0a0a', '#2a0a0a'], trait: '#ff3b3b' },
  eau: { forme: 'goutte', c: ['#6fc7c0', '#bff0ff', '#2a8aa0'], trait: '#9fe8f0' },
  'verre-noir': { forme: 'eclat', c: ['#1a1024', '#4a3a6a', '#a98bff'], trait: '#a98bff' },
  notes: { forme: 'note', c: ['#ff9ad5', '#ff2f8f', '#ffd6ef'], trait: '#ff9ad5' },
  masques: { forme: 'masque', c: ['#fbfbf6', '#f0f0f0', '#ff2f2f'], trait: '#ffffff' },
  rouages: { forme: 'rouage', c: ['#d9b44a', '#a8842a', '#fff0b0'], trait: '#d9b44a' },
  'eau-noire': { forme: 'goutte', c: ['#0a1430', '#1a2a6a', '#2a6cff'], trait: '#2a6cff' },
  lettres: { forme: 'lettre', c: ['#c0ff6a', '#8acc3a', '#eaffc0'], trait: '#c0ff6a' },
  lanternes: { forme: 'lanterne', c: ['#ff9d3a', '#ff5a1a', '#ffd06a'], trait: '#ff8a2a' },
  denouer: { forme: 'fil', c: ['#ffffff', '#e8e8e8', '#000000'], trait: '#ffffff' },
};

const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function creerEffets(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, parts = [], arcs = [], vit = null, t = 0;
  function taille() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  taille();
  const alea = (a, b) => a + Math.random() * (b - a);

  /** Lance des particules. */
  function lancer(effet, mode = 'jet', { x = 0.5, y = 0.5, dx = 1, dy = 0, n = 60, vitesse = 1, duree = 1.6 } = {}) {
    const E = EFFETS[effet] || EFFETS.encre;
    for (let i = 0; i < n; i++) {
      const c = E.c[Math.floor(Math.random() * E.c.length)];
      let px = x * W, py = y * H, vx, vy;
      if (mode === 'jet') { const a = Math.atan2(dy, dx) + alea(-0.55, 0.55), v = alea(300, 1100) * vitesse; vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
      else if (mode === 'aura') { const a = alea(0, 6.28), rr = alea(0.08, 0.3) * H; px += Math.cos(a) * rr; py += Math.sin(a) * rr; vx = -Math.sin(a) * 160; vy = Math.cos(a) * 160 - 90; }
      else if (mode === 'pluie') { px = alea(0, W); py = alea(-H * 0.3, 0); vx = alea(-60, 60); vy = alea(150, 420); }
      // Les formes des gestes (gestes.js : fx).
      else if (mode === 'mur') { px += alea(-0.06, 0.06) * W; py = H * alea(0.9, 1.05); vx = alea(-30, 30); vy = -alea(500, 1300) * vitesse; }
      else if (mode === 'colonne') { px += alea(-0.02, 0.02) * W; py = alea(0, H); vx = 0; vy = -alea(600, 1400) * vitesse; }
      else if (mode === 'anneau') { const a = alea(0, 6.28), v = 900 * vitesse; vx = Math.cos(a) * v; vy = Math.sin(a) * v * 0.3; py = H * 0.85; }
      else if (mode === 'spirale') { const a = (i / n) * 6.28 * 3, rr = (i / n) * 0.35 * H; px += Math.cos(a) * rr; py += Math.sin(a) * rr * 0.6; vx = -Math.sin(a) * 300; vy = Math.cos(a) * 180 - 120; }
      else if (mode === 'vague') { px = (dx > 0 ? alea(0, 0.7) : alea(0.3, 1)) * W; py = H * alea(0.78, 0.95); vx = dx * alea(300, 700) * vitesse; vy = -alea(150, 500); }
      else if (mode === 'nuee') { px = (dx > 0 ? alea(-0.1, 0.15) : alea(0.85, 1.1)) * W; py = y * H + alea(-0.15, 0.15) * H; vx = dx * alea(900, 1600) * vitesse; vy = alea(-80, 80); }
      else if (mode === 'gel') { px += alea(-0.4, 0.4) * W; py += alea(-0.35, 0.35) * H; vx = alea(-8, 8); vy = alea(-8, 8); }
      else { const a = alea(0, 6.28), v = alea(200, 900) * vitesse; vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
      parts.push({ f: E.forme, c, x: px, y: py, vx, vy, r: alea(4, 16) * (E.forme === 'tache' ? 1.6 : 1), a: alea(0, 6.28), va: alea(-8, 8), v: 0, d: alea(0.6, 1) * duree, ch: LETTRES[Math.floor(Math.random() * 26)], mode });
    }
  }
  /** Un arc de coupe (la trace de la lame), qui s'ouvre puis s'efface. */
  function arc(x, y, r, a0, a1, couleur, epais = 26, duree = 0.7) { arcs.push({ x, y, r, a0, a1, c: couleur, e: epais, v: 0, d: duree }); }
  /** Les traits de vitesse : 'radial' (concentration vers le centre), 'horizontal' (on fonce), null (rien). */
  function vitesse(type, couleur = 'rgba(255,255,255,.85)') { vit = type ? { type, c: couleur, graine: Math.random() * 1000 } : null; }

  function dessiner(p, al) {
    ctx.globalAlpha = al;
    ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    const r = p.r;
    switch (p.f) {
      case 'tache': ctx.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28, rr = r * (0.7 + ((k * 37) % 7) / 10); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); break;
      case 'cristal': ctx.fillRect(-r / 2, -r / 2, r, r); break;
      case 'eclat': ctx.beginPath(); ctx.moveTo(0, -r * 1.4); ctx.lineTo(r * 0.5, r); ctx.lineTo(-r * 0.6, r * 0.6); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al * 0.6; ctx.strokeStyle = '#fff'; ctx.stroke(); break;
      case 'plume': ctx.beginPath(); ctx.ellipse(0, 0, r * 0.45, r * 1.6, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(0, -r * 1.6); ctx.lineTo(0, r * 1.6); ctx.stroke(); break;
      case 'feuille': ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r, 0, 0, r); ctx.quadraticCurveTo(-r, 0, 0, -r); ctx.fill(); break;
      case 'braise': ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, 6.28); ctx.fill(); ctx.globalAlpha = al * 0.3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.fill(); break;
      case 'flocon': ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.rotate(1.047); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke(); } break;
      case 'bulle': ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.25, r * 0.2, 0, 6.28); ctx.fill(); break;
      case 'bande': ctx.fillRect(-r * 1.4, -r * 0.35, r * 2.8, r * 0.7); ctx.fillStyle = '#e0464e'; ctx.fillRect(-r * 1.4, r * 0.2, r * 2.8, r * 0.15); break;
      case 'grain': ctx.fillRect(-1.5, -1.5, 3, 3); break;
      case 'anneau': ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.stroke(); break;
      case 'epine': ctx.beginPath(); ctx.moveTo(0, -r * 2); ctx.lineTo(r * 0.3, r); ctx.lineTo(-r * 0.3, r); ctx.closePath(); ctx.fill(); break;
      case 'fil': ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-r * 3, 0); ctx.bezierCurveTo(-r, -r * 2, r, r * 2, r * 3, 0); ctx.stroke(); break;
      case 'goutte': ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.8, r * 0.4, 0, r * 0.8); ctx.quadraticCurveTo(-r * 0.8, r * 0.4, 0, -r); ctx.fill(); break;
      case 'note': ctx.beginPath(); ctx.ellipse(0, r * 0.6, r * 0.45, r * 0.35, -0.4, 0, 6.28); ctx.fill(); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r * 0.4, r * 0.5); ctx.lineTo(r * 0.4, -r); ctx.lineTo(r, -r * 0.7); ctx.stroke(); break;
      case 'masque': ctx.beginPath(); ctx.ellipse(0, 0, r * 0.7, r, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(-r * 0.4, -r * 0.2, r * 0.25, r * 0.12); ctx.fillRect(r * 0.15, -r * 0.2, r * 0.25, r * 0.12); break;
      case 'rouage': ctx.lineWidth = r * 0.3; ctx.setLineDash([r * 0.35, r * 0.25]); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.stroke(); ctx.setLineDash([]); break;
      case 'lettre': ctx.font = `bold ${r * 2}px serif`; ctx.fillText(p.ch, -r * 0.6, r * 0.6); break;
      case 'lanterne': ctx.globalAlpha = al * 0.35; ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, 6.28); ctx.fill(); ctx.globalAlpha = al; ctx.fillRect(-r * 0.5, -r * 0.7, r, r * 1.4); break;
    }
    ctx.restore();
  }

  function dessinerVitesse() {
    if (!vit) return;
    ctx.globalAlpha = 1; ctx.strokeStyle = vit.c;
    const g = vit.graine + Math.floor(t * 24) * 13.7;
    const r = (k) => { const s = Math.sin(g + k * 91.3) * 43758.5; return s - Math.floor(s); };
    if (vit.type === 'radial') {
      for (let k = 0; k < 90; k++) {
        const a = r(k) * 6.28, l0 = Math.max(W, H) * (0.32 + r(k + 1) * 0.2), l1 = Math.max(W, H);
        ctx.lineWidth = 1 + r(k + 2) * 5;
        ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * l0, H / 2 + Math.sin(a) * l0); ctx.lineTo(W / 2 + Math.cos(a) * l1, H / 2 + Math.sin(a) * l1); ctx.stroke();
      }
    } else {
      for (let k = 0; k < 60; k++) {
        const y = r(k) * H, l = W * (0.2 + r(k + 1) * 0.6), x = r(k + 3) * W - l / 2;
        ctx.lineWidth = 1 + r(k + 2) * 4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke();
      }
    }
  }

  function pas(dt) {
    t += dt;
    if (canvas.width !== Math.round(canvas.getBoundingClientRect().width * Math.min(2, devicePixelRatio || 1))) taille();
    ctx.clearRect(0, 0, W, H);
    dessinerVitesse();
    for (const a of arcs) {
      a.v += dt;
      const u = Math.min(1, a.v / (a.d * 0.35)), fin = Math.max(0, 1 - Math.max(0, a.v - a.d * 0.35) / (a.d * 0.65));
      const a1 = a.a0 + (a.a1 - a.a0) * u;
      ctx.globalAlpha = fin;
      ctx.lineCap = 'round';
      ctx.strokeStyle = a.c; ctx.lineWidth = a.e * 2.2; ctx.globalAlpha = fin * 0.3;
      ctx.beginPath(); ctx.arc(a.x * W, a.y * H, a.r * H, a.a0, a1, a.a1 < a.a0); ctx.stroke();
      ctx.globalAlpha = fin; ctx.lineWidth = a.e;
      ctx.beginPath(); ctx.arc(a.x * W, a.y * H, a.r * H, a.a0, a1, a.a1 < a.a0); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = a.e * 0.3;
      ctx.beginPath(); ctx.arc(a.x * W, a.y * H, a.r * H, a.a0, a1, a.a1 < a.a0); ctx.stroke();
    }
    arcs = arcs.filter((a) => a.v < a.d);
    for (const p of parts) {
      p.v += dt;
      const frein = p.mode === 'pluie' || p.mode === 'gel' || p.mode === 'nuee' ? 1 : Math.pow(0.12, dt);
      p.vx *= frein; p.vy *= frein;
      if (p.mode === 'gel') { /* suspendu dans l'air */ }
      else if (p.f === 'braise' || p.f === 'lanterne' || p.f === 'bulle') p.vy -= 260 * dt;
      else if (p.f === 'tache' || p.f === 'goutte') p.vy += 500 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      const u = p.v / p.d;
      dessiner(p, u < 0.1 ? u * 10 : Math.max(0, 1 - (u - 0.1) / 0.9));
    }
    parts = parts.filter((p) => p.v < p.d);
    ctx.globalAlpha = 1;
  }
  function vider() { parts = []; arcs = []; vit = null; }
  return { lancer, arc, vitesse, pas, vider, taille, get actif() { return parts.length + arcs.length > 0 || !!vit; } };
}

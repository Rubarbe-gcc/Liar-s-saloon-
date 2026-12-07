/**
 * SCEAU — l'habillage des dix arènes : couleurs du ciel et de la brume, sol,
 * décor lointain, choses qui flottent, particules dans l'air, et l'allure des
 * obstacles (le moteur ne connaît que pilier, stèle et caisse : shared/sceau/arenes.js).
 *
 * `THEMES[id]` donne les couleurs ; `decorLointain(id, …)` construit le groupe
 * du décor lointain (il s'enfonce pendant certains Territoires) ; `flottants`,
 * `air` et `obstacle3d` font le reste.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { LUEUR } from './effets3d.js';

const R = Math.random;

/**
 * Les couleurs de chaque arène.
 * sol : [fond, teinte, écart de teinte, saturation, luminosité, écart de luminosité] des dalles.
 * loin : le décor lointain ; flot : ce qui flotte ; air : les particules ; pilier, stele : l'allure des obstacles.
 */
export const THEMES = {
  cirque: { ciel: '#0a0f2e', horizon: '#3b2a5c', brume: '#1b1734', densite: 0.018, runes: '#7fd0ff', hemi: ['#8aa2ff', '#2a1d33', 1.1], soleil: ['#cfd8ff', 2.2], lune: '#dfe9ff', sol: ['#4b4852', 250, 30, 6, 24, 14], dehors: '#1c1924', rebord: '#5a5664', roche: '#2b2735', pierre: '#7d7888', feu: '#ff9a3a', loin: 'aiguilles', flot: 'rochers', air: null, pilier: 'runique', stele: 'runique' },
  bambous: { ciel: '#9fc6b8', horizon: '#e8efd8', brume: '#b9d1c0', densite: 0.03, runes: '#9dffb0', hemi: ['#dff5e0', '#3c4a2a', 1.4], soleil: ['#fff1c8', 2.4], lune: null, sol: ['#5d5a45', 70, 25, 18, 28, 12], dehors: '#3b4a2c', rebord: '#6d6650', roche: '#46553a', pierre: '#8b8670', feu: '#ffd27a', loin: 'bambous', flot: 'aucun', air: { couleur: '#b8f07a', mode: 'tombe', p: 0.5, taille: 0.18 }, pilier: 'bambou', stele: 'runique' },
  caldeira: { ciel: '#1a0606', horizon: '#a8321a', brume: '#3a120a', densite: 0.022, runes: '#ff7a2a', hemi: ['#ff9a6a', '#2a0a05', 1.0], soleil: ['#ffb27a', 1.8], lune: '#ff6a3a', sol: ['#2a2324', 10, 20, 10, 14, 10], dehors: '#4a1206', dehorsLueur: ['#ff4a10', 0.9], rebord: '#2e2628', roche: '#1d1718', pierre: '#3c3336', feu: '#ff6a1a', loin: 'volcans', flot: 'rochers', air: { couleur: '#ff8a3a', mode: 'monte', p: 1.4, taille: 0.16 }, pilier: 'basalte', stele: 'runique' },
  glacier: { ciel: '#5d86b8', horizon: '#dfeefa', brume: '#c8dced', densite: 0.022, runes: '#9ae6ff', hemi: ['#e8f4ff', '#6f8aa8', 1.5], soleil: ['#ffffff', 2.6], lune: '#ffffff', sol: ['#c9d6e2', 205, 20, 25, 72, 14], dehors: '#e8f0f8', rebord: '#a9bccd', roche: '#8fa6bf', pierre: '#b8cad9', feu: '#9ae6ff', loin: 'glace', flot: 'cristaux', air: { couleur: '#ffffff', mode: 'tombe', p: 1.6, taille: 0.14 }, pilier: 'glace', stele: 'runique' },
  dunes: { ciel: '#3d5fa8', horizon: '#f7b56a', brume: '#d9a26a', densite: 0.016, runes: '#ffd27a', hemi: ['#ffe2b8', '#7a4a22', 1.3], soleil: ['#ffd8a0', 2.8], lune: null, sol: ['#b8925e', 35, 12, 40, 50, 14], dehors: '#c79a5e', rebord: '#a07a4a', roche: '#9a7446', pierre: '#c9a46e', feu: '#ffb04a', loin: 'dunes', flot: 'aucun', air: { couleur: '#ffd9a0', mode: 'derive', p: 1, taille: 0.12 }, pilier: 'colonne', stele: 'runique' },
  lanternes: { ciel: '#1a1038', horizon: '#c85a6a', brume: '#40203a', densite: 0.02, runes: '#ffb25a', hemi: ['#ffb8a0', '#2a1530', 1.1], soleil: ['#ffc8a0', 1.9], lune: '#ffd8c8', sol: ['#4a3a40', 345, 20, 10, 26, 12], dehors: '#24161e', rebord: '#5a4a50', roche: '#2e2228', pierre: '#8a7a76', feu: '#ffb25a', loin: 'portiques', flot: 'lanternes', air: { couleur: '#ffb8d0', mode: 'tombe', p: 0.8, taille: 0.15 }, pilier: 'runique', stele: 'lanterne' },
  lucioles: { ciel: '#030a08', horizon: '#123a2a', brume: '#0a1a14', densite: 0.03, runes: '#c8ff6a', hemi: ['#6ac8a0', '#0a140e', 0.8], soleil: ['#a8d8ff', 1.2], lune: '#e8fff0', sol: ['#2a3324', 100, 30, 18, 16, 10], dehors: '#121a10', rebord: '#3a4232', roche: '#1a2418', pierre: '#4a5440', feu: '#c8ff6a', loin: 'arbres', flot: 'aucun', air: { couleur: '#d8ff6a', mode: 'flotte', p: 1.2, taille: 0.22 }, pilier: 'tronc', stele: 'runique' },
  nuages: { ciel: '#2f6fd8', horizon: '#cfe6ff', brume: '#dcecff', densite: 0.008, runes: '#ffffff', hemi: ['#ffffff', '#8aa8d8', 1.6], soleil: ['#fff8e8', 3.0], lune: '#fffbe8', sol: ['#d8d4cc', 40, 20, 10, 70, 14], dehors: null, rebord: '#bdb6aa', roche: '#7a7068', pierre: '#eae6de', feu: '#ffe8a0', loin: 'nuages', flot: 'rochers', air: null, pilier: 'runique', stele: 'runique' },
  abysses: { ciel: '#01101e', horizon: '#0a5a7a', brume: '#05304a', densite: 0.035, runes: '#4affe0', hemi: ['#4ac8e8', '#021018', 1.1], soleil: ['#8ae8ff', 1.6], lune: null, sol: ['#2a4a50', 185, 25, 25, 22, 12], dehors: '#0a2a32', rebord: '#36585c', roche: '#123a40', pierre: '#4a7076', feu: '#4affe0', loin: 'coraux', flot: 'aucun', air: { couleur: '#a8f0ff', mode: 'monte', p: 1, taille: 0.18 }, pilier: 'corail', stele: 'runique' },
  village: { ciel: '#3a5a8a', horizon: '#ffb07a', brume: '#c8a08a', densite: 0.014, runes: '#ffcf7a', hemi: ['#ffe0c0', '#4a3a2a', 1.3], soleil: ['#ffc890', 2.4], lune: null, sol: ['#6a6460', 30, 15, 8, 40, 14], dehors: '#4a5a3a', rebord: '#7a706a', roche: '#5a6470', pierre: '#9a8a7a', feu: '#ffb04a', loin: 'village', flot: 'aucun', air: { couleur: '#ffe0a0', mode: 'flotte', p: 0.6, taille: 0.12 }, pilier: 'runique', stele: 'puits' },
  bibliotheque: { ciel: '#140c08', horizon: '#4a2a14', brume: '#2a1a10', densite: 0.03, runes: '#ffd27a', hemi: ['#ffd8a0', '#2a1a0e', 1.0], soleil: ['#ffe0b0', 1.6], lune: null, sol: ['#5a3a24', 25, 10, 35, 26, 10], planches: true, dehors: '#2a1a10', rebord: '#4a2e1a', roche: '#3a2414', pierre: '#7a5a3a', feu: '#ffd27a', loin: 'etageres', flot: 'livres', air: { couleur: '#ffe8b0', mode: 'flotte', p: 1, taille: 0.1 }, pilier: 'livres', stele: 'pupitre' },
  marche: { ciel: '#4a3a7a', horizon: '#ff8a5a', brume: '#c87a6a', densite: 0.012, runes: '#ffb25a', hemi: ['#ffc8a0', '#2a2a4a', 1.2], soleil: ['#ff9a5a', 2.6], lune: null, sol: ['#7a5a3a', 28, 12, 35, 32, 10], planches: true, dehors: '#2a4a6a', dehorsLueur: ['#ff7a4a', 0.25], rebord: '#5a3a24', roche: '#4a3a3a', pierre: '#8a6a4a', feu: '#ffb25a', loin: 'canal', flot: 'lanternes', air: null, pilier: 'mat', stele: 'runique' },
  mine: { ciel: '#05040a', horizon: '#141028', brume: '#0a0814', densite: 0.04, runes: '#5affe8', hemi: ['#6a8aff', '#0a0a14', 0.7], soleil: ['#8ab8ff', 1.0], lune: null, sol: ['#2a2830', 250, 20, 8, 16, 10], dehors: '#100e16', rebord: '#2a2630', roche: '#1e1a24', pierre: '#3a3640', feu: '#5affe8', loin: 'caverne', flot: 'cristaux', air: { couleur: '#7affe8', mode: 'flotte', p: 1, taille: 0.14 }, pilier: 'cristal', stele: 'wagonnet' },
  jardins: { ciel: '#5aa8f0', horizon: '#f0f8ff', brume: '#d8ecff', densite: 0.009, runes: '#ffb0d8', hemi: ['#ffffff', '#5a8a4a', 1.6], soleil: ['#fff4e0', 2.8], lune: null, sol: ['#8a9a6a', 90, 25, 20, 40, 12], dehors: null, rebord: '#a8a090', roche: '#8a8070', pierre: '#e0d8c8', feu: '#ffb0d8', loin: 'terrasses', flot: 'aucun', air: { couleur: '#ffc0e0', mode: 'tombe', p: 1.2, taille: 0.13 }, pilier: 'arbre', stele: 'fontaine' },
  colisee: { ciel: '#3a78d8', horizon: '#ffe8c0', brume: '#e0c8a0', densite: 0.01, runes: '#ffd23a', hemi: ['#fff0d8', '#8a6a3a', 1.5], soleil: ['#fff0d0', 3.0], lune: null, sol: ['#c8a878', 38, 8, 40, 58, 10], dehors: '#9a7a5a', rebord: '#b89a70', roche: '#a08a6a', pierre: '#d8c8a8', feu: '#ffd23a', loin: 'gradins', flot: 'aucun', air: { couleur: '#ffe8c0', mode: 'derive', p: 0.5, taille: 0.1 }, pilier: 'statue', stele: 'runique' },
  observatoire: { ciel: '#03051a', horizon: '#1a2a5a', brume: '#0a1030', densite: 0.012, runes: '#9ac8ff', hemi: ['#8aa8ff', '#14101e', 0.9], soleil: ['#c8d8ff', 1.6], lune: '#e8f0ff', sol: ['#1e2440', 230, 20, 30, 22, 10], dehors: '#0a0e1e', rebord: '#3a4260', roche: '#2a3050', pierre: '#b8c0d8', feu: '#9ac8ff', loin: 'coupole', flot: 'planetes', air: { couleur: '#ffffff', mode: 'flotte', p: 0.8, taille: 0.08 }, pilier: 'armillaire', stele: 'runique' },
  cimetiere: { ciel: '#0a0e14', horizon: '#2a3a3a', brume: '#3a4a4a', densite: 0.035, runes: '#7affc8', hemi: ['#8ab0b0', '#101414', 0.8], soleil: ['#b8d8e8', 1.3], lune: '#e8fff8', sol: ['#3a3e3a', 120, 20, 8, 22, 10], dehors: '#1a201a', rebord: '#4a4e4a', roche: '#2a2e2a', pierre: '#6a6e6a', feu: '#7affc8', loin: 'tombes', flot: 'aucun', air: { couleur: '#9affd8', mode: 'flotte', p: 0.9, taille: 0.2 }, pilier: 'arbre-mort', stele: 'tombe' },
  faille: { ciel: '#f4f4f8', horizon: '#ffffff', brume: '#eceef4', densite: 0.02, runes: '#1a1a24', hemi: ['#ffffff', '#9a9aa8', 1.7], soleil: ['#ffffff', 2.2], lune: null, sol: ['#c8c8cc', 240, 10, 6, 70, 14], dehors: null, rebord: '#a8a8b0', roche: '#d8d8e0', pierre: '#e8e8ee', feu: '#3a3a4a', loin: 'debris', flot: 'rochers', air: { couleur: '#1a1a24', mode: 'monte', p: 0.8, taille: 0.12 }, pilier: 'obsidienne', stele: 'runique' },
  citadelle: { ciel: '#0a0612', horizon: '#c8b8e8', brume: '#5a4a7a', densite: 0.012, runes: '#fff4d8', hemi: ['#fff4e8', '#3a2a4a', 1.3], soleil: ['#fff0d8', 2.2], lune: null, sol: ['#e8e0d4', 40, 10, 15, 78, 8], dehors: null, rebord: '#d8d0c4', roche: '#c8c0b4', pierre: '#f4ece0', feu: '#ffe8b0', loin: 'palais', flot: 'aucun', air: { couleur: '#ffffff', mode: 'tombe', p: 0.7, taille: 0.15 }, pilier: 'colonne-blanche', stele: 'runique' },
  toits: { ciel: '#060814', horizon: '#3a2a5a', brume: '#141428', densite: 0.016, runes: '#ffcf6a', hemi: ['#8a9aff', '#1a1420', 0.9], soleil: ['#b8c8ff', 1.6], lune: '#fff4d8', sol: ['#5a3a34', 10, 12, 25, 26, 10], tuiles: true, dehors: '#0a0a12', dehorsY: -26, rebord: '#3a3034', roche: '#202030', pierre: '#7a5a50', feu: '#ffcf6a', loin: 'cite', flot: 'aucun', air: null, pilier: 'cheminee', stele: 'runique' },
};
export const themeDe = (id) => THEMES[id] || THEMES.cirque;

/** La texture des dalles (ou des tuiles sur les toits). */
export function textureSol(t) {
  const [fond, h, dh, s, l, dl] = t.sol;
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = fond;
  g.fillRect(0, 0, 1024, 1024);
  if (t.planches) {
    for (let y = 0; y < 1024; y += 40) for (let x = (y / 40) % 2 ? -90 : 0; x < 1024; x += 180) {
      g.fillStyle = `hsl(${h + R() * dh}, ${s + R() * 8}%, ${l + R() * dl}%)`;
      g.fillRect(x + 2, y + 2, 176, 36);
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 4, y + 8 + k * 10 + R() * 4); g.bezierCurveTo(x + 60, y + 6 + k * 10, x + 120, y + 14 + k * 10, x + 176, y + 8 + k * 10); g.stroke(); }
    }
    return c;
  }
  if (t.tuiles) {
    for (let y = 0; y < 1024; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < 1024; x += 48) {
      g.fillStyle = `hsl(${h + R() * dh}, ${s + R() * 8}%, ${l + R() * dl}%)`;
      g.beginPath(); g.ellipse(x + 24, y + 26, 24, 22, 0, Math.PI, 0); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke();
    }
    return c;
  }
  for (let i = 0; i < 900; i++) {
    const x = R() * 1024, y = R() * 1024, z = 30 + R() * 60;
    g.fillStyle = `hsl(${h + R() * dh}, ${s + R() * 6}%, ${l + R() * dl}%)`;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + z, y + R() * 10); g.lineTo(x + z - R() * 8, y + z); g.lineTo(x - R() * 6, y + z - R() * 6);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
  }
  return c;
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });
const lumi = (color) => new THREE.MeshBasicMaterial({ color, fog: true });
/** Un point au hasard dans l'anneau [d0, d1] autour de l'arène. */
const autour = (d0, d1) => { const a = R() * Math.PI * 2, d = d0 + R() * (d1 - d0); return [Math.cos(a) * d, Math.sin(a) * d, a]; };

/** Une texture de fenêtres éclairées (la cité). */
function textureFenetres() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 256; y += 22) for (let x = 8; x < 128; x += 20) if (R() < 0.45) { g.fillStyle = R() < 0.8 ? '#ffcf7a' : '#9ad8ff'; g.fillRect(x, y, 10, 12); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Le décor lointain de l'arène (un groupe ; il s'enfonce pendant les Territoires
 * qui ont leur propre monde). Rend { groupe, maj(temps, dt) }.
 */
export function decorLointain(id, scene, Rar, qualite) {
  const t = themeDe(id);
  const g = new THREE.Group();
  scene.add(g);
  const n = (k) => Math.round(k * (qualite === 'basse' ? 0.5 : qualite === 'moyenne' ? 0.75 : 1));
  const anime = [];
  const o3 = new THREE.Object3D();
  const roche = std(t.roche, { flatShading: true, roughness: 1 });
  const cones = (nb, d0, d1, h0, h1, mat, fac = 1) => {
    for (let i = 0; i < nb; i++) {
      const [x, z] = autour(d0, d1), h = h0 + R() * (h1 - h0);
      const s = new THREE.Mesh(new THREE.ConeGeometry((1.5 + R() * 3) * fac, h, 5 + ((R() * 3) | 0)), mat);
      s.position.set(x, h / 2 - 0.5, z);
      s.rotation.set((R() - 0.5) * 0.2, R() * 3, (R() - 0.5) * 0.2);
      g.add(s);
    }
  };
  switch (t.loin) {
    case 'bambous': {
      const nb = n(260);
      const tige = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 1, 6), std('#6f9a3a', { roughness: 0.6 }), nb);
      const col = new THREE.Color();
      for (let i = 0; i < nb; i++) {
        const [x, z] = autour(Rar + 3, Rar + 45), h = 9 + R() * 14;
        o3.position.set(x, h / 2, z); o3.rotation.set((R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12); o3.scale.set(1 + R() * 0.6, h, 1 + R() * 0.6); o3.updateMatrix();
        tige.setMatrixAt(i, o3.matrix);
        tige.setColorAt(i, col.setHSL(0.2 + R() * 0.08, 0.45, 0.3 + R() * 0.2));
      }
      g.add(tige);
      // Des touffes de feuilles en haut.
      const nf = n(140);
      const feuilles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std('#7fb04a', { flatShading: true }), nf);
      for (let i = 0; i < nf; i++) {
        const [x, z] = autour(Rar + 4, Rar + 45);
        o3.position.set(x, 10 + R() * 12, z); o3.rotation.set(R(), R(), R()); o3.scale.set(2 + R() * 2, 0.8 + R() * 0.6, 2 + R() * 2); o3.updateMatrix();
        feuilles.setMatrixAt(i, o3.matrix);
      }
      g.add(feuilles);
      cones(8, Rar + 50, Rar + 90, 30, 60, roche, 4);
      break;
    }
    case 'volcans': {
      for (let i = 0; i < 5; i++) {
        const [x, z] = autour(80, 140), h = 30 + R() * 30, r = 22 + R() * 18;
        const v = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9, 1, true), roche);
        v.position.set(x, h / 2 - 1, z);
        const bouche = new THREE.Mesh(new THREE.CircleGeometry(r * 0.16, 12), lumi('#ff6a1a'));
        bouche.rotation.x = -Math.PI / 2; bouche.position.set(x, h * 0.86, z);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ff5a1a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        halo.position.set(x, h * 0.95, z); halo.scale.setScalar(r * 1.4);
        g.add(v, bouche, halo);
        anime.push((temps) => { halo.material.opacity = 0.6 + 0.3 * Math.sin(temps * 1.3 + i); });
      }
      // Des orgues de basalte plus près.
      const bas = std('#241c1e', { flatShading: true, roughness: 0.8 });
      for (let i = 0; i < n(40); i++) {
        const [x, z] = autour(Rar + 6, Rar + 40), h = 2 + R() * 10;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8 + R(), 0.9 + R(), h, 6), bas);
        c.position.set(x, h / 2 - 0.3, z);
        g.add(c);
      }
      break;
    }
    case 'glace': {
      const glace = std('#bfe6ff', { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, emissive: '#2a6a9a', emissiveIntensity: 0.25, flatShading: true });
      cones(n(40), Rar + 8, Rar + 55, 6, 26, glace, 0.9);
      const neige = std('#f4f8ff', { roughness: 1 });
      for (let i = 0; i < n(18); i++) {
        const [x, z] = autour(Rar + 10, Rar + 90), r = 6 + R() * 14;
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), neige);
        b.scale.y = 0.35 + R() * 0.3; b.position.set(x, -r * 0.1, z);
        g.add(b);
      }
      cones(6, Rar + 70, Rar + 110, 50, 80, std('#dfeefa', { flatShading: true }), 6);
      break;
    }
    case 'dunes': {
      const sable = std('#d4a868', { roughness: 1 });
      for (let i = 0; i < n(22); i++) {
        const [x, z] = autour(Rar + 12, Rar + 110), r = 12 + R() * 22;
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8), sable);
        b.scale.set(1, 0.16 + R() * 0.14, 0.6 + R() * 0.4); b.rotation.y = R() * 3; b.position.set(x, -1, z);
        g.add(b);
      }
      // Des colonnes brisées, des arches tombées.
      const pierre = std(t.pierre, { flatShading: true });
      for (let i = 0; i < n(16); i++) {
        const [x, z] = autour(Rar + 5, Rar + 40), h = 2 + R() * 9;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, h, 12), pierre);
        c.position.set(x, h / 2 - 0.2, z); c.rotation.z = R() < 0.25 ? Math.PI / 2 - 0.1 : (R() - 0.5) * 0.15;
        if (Math.abs(c.rotation.z) > 1) c.position.y = 0.6;
        g.add(c);
      }
      break;
    }
    case 'portiques': {
      const rouge = std('#b8322a', { roughness: 0.6 }), noir = std('#2a1a1a');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4, d = Rar + 7;
        const p = new THREE.Group();
        for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 7, 10), rouge); c.position.set(s * 2.6, 3.5, 0); p.add(c); }
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.5, 0.7), noir); b1.position.y = 7.1;
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.35, 0.45), rouge); b2.position.y = 6;
        p.add(b1, b2);
        p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); p.rotation.y = -a + Math.PI / 2;
        g.add(p);
      }
      // Des lanternes de pierre en cercle, et des cerisiers.
      const pierre = std(t.pierre), flamme = lumi('#ffc070');
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, d = Rar + 4;
        const l = new THREE.Group();
        const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 1.2, 6), pierre); pied.position.y = 0.6;
        const boite = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), flamme); boite.position.y = 1.4;
        const toit = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.4, 4), pierre); toit.position.y = 1.8; toit.rotation.y = Math.PI / 4;
        l.add(pied, boite, toit);
        l.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
        g.add(l);
      }
      const tronc = std('#3a2420'), fleurs = std('#ffb8d0', { flatShading: true, emissive: '#5a2030', emissiveIntensity: 0.4 });
      for (let i = 0; i < n(26); i++) {
        const [x, z] = autour(Rar + 10, Rar + 50), h = 3 + R() * 3;
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, h, 6), tronc); tr.position.set(x, h / 2, z);
        const f = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + R() * 1.5, 0), fleurs); f.position.set(x, h + 1, z); f.scale.y = 0.7;
        g.add(tr, f);
      }
      cones(8, Rar + 60, Rar + 100, 25, 50, roche, 5);
      break;
    }
    case 'arbres': {
      const ecorce = std('#2e2418', { roughness: 1 }), feuillage = std('#0e2a18', { flatShading: true });
      for (let i = 0; i < n(46); i++) {
        const [x, z] = autour(Rar + 5, Rar + 60), r = 0.8 + R() * 1.8, h = 34;
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 1.2, h, 8), ecorce); tr.position.set(x, h / 2 - 1, z);
        g.add(tr);
        if (R() < 0.7) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + R() * 5, 0), feuillage); f.position.set(x, 18 + R() * 12, z); g.add(f); }
      }
      // Des champignons qui luisent au pied des arbres.
      const chap = std('#6affd0', { emissive: '#2ad8a0', emissiveIntensity: 1.2 });
      for (let i = 0; i < n(40); i++) {
        const [x, z] = autour(Rar + 1.5, Rar + 20);
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.2 + R() * 0.25, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), chap);
        c.position.set(x, 0.15 + R() * 0.2, z);
        g.add(c);
      }
      break;
    }
    case 'nuages': {
      // Le dessous de l'île, et la mer de nuages.
      const ile = new THREE.Mesh(new THREE.ConeGeometry(Rar + 2.5, 16, 14, 3), roche);
      ile.rotation.x = Math.PI; ile.position.y = -8.2;
      g.add(ile);
      const herbe = new THREE.Mesh(new THREE.CylinderGeometry(Rar + 2.6, Rar + 2.4, 0.6, 48), std('#6aa84a'));
      herbe.position.y = -0.32;
      g.add(herbe);
      const blanc = std('#ffffff', { roughness: 1, emissive: '#8aa8d8', emissiveIntensity: 0.25 });
      const nb = n(150);
      const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), blanc, nb);
      for (let i = 0; i < nb; i++) {
        const [x, z] = autour(Rar + 6, Rar + 150), s = 5 + R() * 10;
        o3.position.set(x, -14 - R() * 10, z); o3.rotation.set(0, R() * 3, 0); o3.scale.set(s * (1 + R()), s * 0.5, s); o3.updateMatrix();
        puffs.setMatrixAt(i, o3.matrix);
      }
      g.add(puffs);
      // D'autres îles au loin.
      for (let i = 0; i < 6; i++) {
        const [x, z] = autour(60, 130), r = 4 + R() * 8;
        const il = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 8), roche); il.rotation.x = Math.PI;
        const y = -4 + R() * 16;
        il.position.set(x, y - r * 0.8, z);
        const dessus = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 8), std('#6aa84a')); dessus.position.set(x, y, z);
        g.add(il, dessus);
        anime.push((temps) => { il.position.y = y - r * 0.8 + Math.sin(temps * 0.3 + i) * 0.8; dessus.position.y = y + Math.sin(temps * 0.3 + i) * 0.8; });
      }
      break;
    }
    case 'coraux': {
      const couleurs = ['#ff6a8a', '#ff9a4a', '#c86aff', '#4ae8c8', '#ffd04a'];
      for (let i = 0; i < n(50); i++) {
        const [x, z] = autour(Rar + 3, Rar + 45), coul = couleurs[(R() * couleurs.length) | 0];
        const mat = std(coul, { emissive: coul, emissiveIntensity: 0.25 });
        const c = new THREE.Group();
        for (let b = 0; b < 4; b++) {
          const h = 1.5 + R() * 4;
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, h, 6), mat);
          br.position.set((R() - 0.5) * 1.2, h / 2, (R() - 0.5) * 1.2); br.rotation.set((R() - 0.5) * 0.9, 0, (R() - 0.5) * 0.9);
          c.add(br);
        }
        c.position.set(x, 0, z); c.scale.setScalar(1 + R() * 1.5);
        g.add(c);
      }
      // Des algues qui ondulent.
      const algue = std('#2a8a5a', { emissive: '#0a3a20', emissiveIntensity: 0.5 });
      for (let i = 0; i < n(36); i++) {
        const [x, z] = autour(Rar + 2, Rar + 35), h = 6 + R() * 10;
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.05), algue);
        a.geometry.translate(0, h / 2, 0);
        a.position.set(x, 0, z);
        g.add(a);
        const p = R() * 6;
        anime.push((temps) => { a.rotation.z = Math.sin(temps * 0.9 + p) * 0.18; a.rotation.x = Math.cos(temps * 0.7 + p) * 0.12; });
      }
      cones(10, Rar + 40, Rar + 90, 15, 40, roche, 3);
      // Les rayons de lumière qui tombent de la surface.
      const rayon = new THREE.MeshBasicMaterial({ color: '#8ae8ff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      for (let i = 0; i < 7; i++) {
        const [x, z] = autour(0, Rar + 20);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 4, 60, 8, 1, true), rayon);
        r.position.set(x, 28, z); r.rotation.z = 0.25;
        g.add(r);
      }
      break;
    }
    case 'cite': {
      // Les immeubles autour (l'arène est un toit), fenêtres éclairées.
      const fen = textureFenetres();
      const mur = new THREE.MeshStandardMaterial({ color: '#1a1a26', roughness: 0.9, emissiveMap: fen, emissive: '#ffffff', emissiveIntensity: 1 });
      for (let i = 0; i < n(60); i++) {
        const [x, z] = autour(Rar + 6, Rar + 90), l = 6 + R() * 8, p = 6 + R() * 8, h = 18 + R() * 40;
        const b = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mur);
        b.position.set(x, -26 + h / 2, z); b.rotation.y = R() * 3;
        g.add(b);
        if (R() < 0.3) { const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 4), lumi('#ff5a5a')); ant.position.set(x, -26 + h + 2, z); g.add(ant); }
      }
      // Le mur du bâtiment sous l'arène.
      const socle = new THREE.Mesh(new THREE.CylinderGeometry(Rar + 1.2, Rar + 1.2, 26, 32, 1, true), mur);
      socle.position.y = -13.2;
      g.add(socle);
      // Des fils tendus avec des lampions.
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        for (let k = 0; k < 7; k++) {
          const u = k / 6, d = Rar + 2 + u * 18;
          const lp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lumi(k % 2 ? '#ff8a5a' : '#ffd27a'));
          lp.position.set(Math.cos(a + u * 0.3) * d, 4.5 - Math.sin(u * Math.PI) * 1.2, Math.sin(a + u * 0.3) * d);
          g.add(lp);
        }
      }
      break;
    }
    case 'village': {
      // Des maisons à colombages tout autour, la montagne derrière.
      const crepi = std('#e8d8c0'), bois = std('#4a2e1a'), toit = std('#8a3a2a', { flatShading: true });
      const fen = textureFenetres();
      const vitre = new THREE.MeshStandardMaterial({ color: '#1a1410', emissiveMap: fen, emissive: '#ffffff', emissiveIntensity: 0.9 });
      for (let i = 0; i < n(26); i++) {
        const a = (i / n(26)) * Math.PI * 2 + R() * 0.1, d = Rar + 7 + R() * 10, l = 5 + R() * 3, h = 4 + R() * 3;
        const mai = new THREE.Group();
        const corps = new THREE.Mesh(new THREE.BoxGeometry(l, h, 5), crepi); corps.position.y = h / 2; mai.add(corps);
        const fa = new THREE.Mesh(new THREE.PlaneGeometry(l * 0.8, h * 0.6), vitre); fa.position.set(0, h * 0.5, 2.51); mai.add(fa);
        for (let k = -1; k <= 1; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, 0.2), bois); p.position.set(k * l * 0.45, h / 2, 2.55); mai.add(p); }
        const poutre = new THREE.Mesh(new THREE.BoxGeometry(l, 0.25, 0.2), bois); poutre.position.set(0, h * 0.55, 2.56); mai.add(poutre);
        const tt = new THREE.Mesh(new THREE.ConeGeometry(l * 0.78, 3 + R() * 2, 4), toit); tt.position.y = h + 1.5; tt.rotation.y = Math.PI / 4; tt.scale.z = 0.75; mai.add(tt);
        mai.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); mai.lookAt(0, 0, 0);
        g.add(mai);
      }
      const neige = std('#f4f4ff', { flatShading: true });
      for (let i = 0; i < 6; i++) {
        const [x, z] = autour(110, 160), h = 50 + R() * 40;
        const mt = new THREE.Mesh(new THREE.ConeGeometry(30 + R() * 20, h, 6), roche); mt.position.set(x, h / 2 - 2, z); g.add(mt);
        const cime = new THREE.Mesh(new THREE.ConeGeometry(10, h * 0.3, 6), neige); cime.position.set(x, h * 0.85 - 2, z); g.add(cime);
      }
      const feuille = std('#3a5a2a', { flatShading: true });
      for (let i = 0; i < n(30); i++) { const [x, z] = autour(Rar + 22, Rar + 60), h = 5 + R() * 6; const sap = new THREE.Mesh(new THREE.ConeGeometry(1.6 + R(), h, 6), feuille); sap.position.set(x, h / 2, z); g.add(sap); }
      break;
    }
    case 'etageres': {
      // Des étagères hautes comme des falaises, pleines de livres de toutes les couleurs.
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x2 = c.getContext('2d');
      x2.fillStyle = '#2a1a0e'; x2.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) { let x = 0; while (x < 256) { const w = 6 + R() * 10; x2.fillStyle = `hsl(${R() * 360}, ${30 + R() * 40}%, ${25 + R() * 25}%)`; x2.fillRect(x, y + 4 + R() * 6, w - 1, 26); x += w; } x2.fillStyle = '#4a2e1a'; x2.fillRect(0, y + 30, 256, 3); }
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 6);
      const rayons = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
      const bois = std('#3a2414');
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, d = Rar + 9, h = 40;
        const et = new THREE.Mesh(new THREE.BoxGeometry(12, h, 2), rayons);
        et.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); et.lookAt(0, h / 2, 0); g.add(et);
        const mont = new THREE.Mesh(new THREE.BoxGeometry(1.2, h + 2, 3), bois);
        mont.position.set(Math.cos(a + 0.22) * d, h / 2, Math.sin(a + 0.22) * d); mont.lookAt(0, h / 2, 0); g.add(mont);
      }
      // Des passerelles et des lustres.
      for (let k = 0; k < 3; k++) { const pas = new THREE.Mesh(new THREE.TorusGeometry(Rar + 7, 0.25, 4, 64), bois); pas.rotation.x = Math.PI / 2; pas.position.y = 10 + k * 10; g.add(pas); }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const lus = new THREE.Group();
        const cercle = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 4, 20), std('#c8a050', { metalness: 0.7, roughness: 0.3 }));
        cercle.rotation.x = Math.PI / 2; lus.add(cercle);
        for (let k = 0; k < 6; k++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), lumi('#ffd27a')); fl.position.set(Math.cos(k) * 1.6, 0, Math.sin(k) * 1.6); lus.add(fl); }
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ffb24a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 })); halo.scale.setScalar(7); lus.add(halo);
        lus.position.set(Math.cos(a) * (Rar - 2), 14, Math.sin(a) * (Rar - 2));
        g.add(lus);
        anime.push((temps) => { lus.rotation.y = temps * 0.1; });
      }
      break;
    }
    case 'canal': {
      // Des barques à lanternes, des maisons sur pilotis.
      const coque = std('#5a3a24', { flatShading: true });
      for (let i = 0; i < n(14); i++) {
        const [x, z, a] = autour(Rar + 6, Rar + 40);
        const bq = new THREE.Group();
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 6), coque); bq.add(c);
        const proue = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 4), coque); proue.rotation.x = Math.PI / 2; proue.position.z = 3.6; proue.scale.x = 1.2; bq.add(proue);
        const lp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), lumi(R() < 0.5 ? '#ffb25a' : '#ff6a5a')); lp.position.set(0, 1.9, 2.4); bq.add(lp);
        const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 4), coque); mat.position.set(0, 1.1, 2.4); bq.add(mat);
        bq.position.set(x, -0.4, z); bq.rotation.y = a + Math.PI / 2;
        g.add(bq);
        const y0 = bq.position.y, p = R() * 6;
        anime.push((temps) => { bq.position.y = y0 + Math.sin(temps * 1.2 + p) * 0.12; bq.rotation.z = Math.sin(temps + p) * 0.04; });
      }
      const planche = std('#4a3020'), mur = std('#c88a5a'), toit = std('#3a5a6a', { flatShading: true });
      for (let i = 0; i < n(16); i++) {
        const a = (i / n(16)) * Math.PI * 2, d = Rar + 30 + R() * 12, h = 4 + R() * 3;
        const ms = new THREE.Group();
        for (const px of [-2, 2]) for (const pz of [-2, 2]) { const pi = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 5), planche); pi.position.set(px, 0, pz); ms.add(pi); }
        const cp = new THREE.Mesh(new THREE.BoxGeometry(5, h, 5), mur); cp.position.y = 2 + h / 2; ms.add(cp);
        const tt = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.5, 4), toit); tt.position.y = 2 + h + 1.2; tt.rotation.y = Math.PI / 4; ms.add(tt);
        const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), lumi('#ffcf7a')); f.position.set(0, 2 + h * 0.6, 2.51); ms.add(f);
        ms.position.set(Math.cos(a) * d, -1, Math.sin(a) * d); ms.lookAt(0, -1, 0); g.add(ms);
      }
      break;
    }
    case 'caverne': {
      // Un plafond de stalactites, des grappes de cristaux qui brillent, des rails.
      const pierreC = std('#1e1a24', { flatShading: true, roughness: 1 });
      for (let i = 0; i < n(70); i++) {
        const [x, z] = autour(Rar - 4, Rar + 50), h = 4 + R() * 14;
        const st = new THREE.Mesh(new THREE.ConeGeometry(0.8 + R() * 2, h, 5), pierreC); st.position.set(x, 34 - h / 2, z); st.rotation.x = Math.PI; g.add(st);
      }
      const plafond = new THREE.Mesh(new THREE.SphereGeometry(Rar + 60, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0e0c14', side: THREE.BackSide, roughness: 1 }));
      plafond.scale.y = 0.6; g.add(plafond);
      cones(40, Rar + 6, Rar + 55, 6, 22, pierreC, 2);
      const couls = ['#5affe8', '#ff5ae0', '#8a7aff'];
      for (let i = 0; i < n(24); i++) {
        const [x, z] = autour(Rar + 3, Rar + 35), coul = couls[i % 3];
        const gr = new THREE.Group();
        const mat = std(coul, { emissive: coul, emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.9, flatShading: true });
        for (let k = 0; k < 5; k++) { const h = 1.5 + R() * 4; const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 + R() * 0.6, 0), mat); cr.scale.y = h; cr.position.set((R() - 0.5) * 2, h * 0.4, (R() - 0.5) * 2); cr.rotation.set((R() - 0.5) * 0.6, R() * 3, (R() - 0.5) * 0.6); gr.add(cr); }
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: coul, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.45 })); halo.scale.setScalar(9); halo.position.y = 2; gr.add(halo);
        gr.position.set(x, 0, z); g.add(gr);
        anime.push((temps) => { halo.material.opacity = 0.35 + 0.15 * Math.sin(temps * 1.5 + i); });
      }
      const fer = std('#5a5048', { metalness: 0.6, roughness: 0.5 });
      for (const r of [Rar + 4.4, Rar + 5.6]) { const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 4, 96), fer); rail.rotation.x = Math.PI / 2; rail.position.y = 0.1; g.add(rail); }
      break;
    }
    case 'terrasses': {
      // Des terrasses fleuries en étages, des cascades, des îles qui flottent.
      const herbe = std('#6aa84a', { flatShading: true }), muret = std('#d8d0c0', { flatShading: true }), eau = new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.55, fog: true, side: THREE.DoubleSide });
      const couls = ['#ff7ab0', '#ffd23a', '#ffffff', '#c87aff', '#ff5a5a'];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3, d = Rar + 26 + R() * 20;
        const il = new THREE.Group();
        for (let k = 0; k < 3; k++) {
          const r = 9 - k * 2.6, h = 3;
          const socle = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 10), muret); socle.position.y = k * h; il.add(socle);
          const pel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.3, 10), herbe); pel.position.y = k * h + h / 2; il.add(pel);
          for (let f = 0; f < 8; f++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.4, 5, 4), lumi(couls[(f + k) % 5])); const b = R() * Math.PI * 2; fl.position.set(Math.cos(b) * r * 0.85, k * h + h / 2 + 0.3, Math.sin(b) * r * 0.85); il.add(fl); }
        }
        const casc = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 30), eau.clone()); casc.position.set(0, -12, 9.2); il.add(casc);
        const dessous = new THREE.Mesh(new THREE.ConeGeometry(9, 14, 8), std('#8a7a6a', { flatShading: true })); dessous.position.y = -8.5; dessous.rotation.x = Math.PI; il.add(dessous);
        il.position.set(Math.cos(a) * d, -6 + R() * 14, Math.sin(a) * d); il.lookAt(0, il.position.y, 0);
        g.add(il);
        const y0 = il.position.y, p = R() * 6;
        anime.push((temps) => { il.position.y = y0 + Math.sin(temps * 0.4 + p) * 0.8; casc.material.opacity = 0.45 + 0.1 * Math.sin(temps * 4 + p); });
      }
      const nuage = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.9 });
      for (let i = 0; i < n(30); i++) { const [x, z] = autour(Rar + 10, Rar + 90); const nu = new THREE.Mesh(new THREE.SphereGeometry(4 + R() * 6, 8, 6), nuage); nu.position.set(x, -14 - R() * 6, z); nu.scale.y = 0.4; g.add(nu); }
      break;
    }
    case 'gradins': {
      // Des gradins de pierre pleins de spectateurs, des bannières.
      const pierreG = std('#c8b08a', { flatShading: true });
      for (let k = 0; k < 8; k++) { const r = Rar + 3 + k * 1.8; const gd = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.8, r + 1.8, 1.1, 64, 1, true), pierreG); gd.position.y = 0.55 + k * 1.1; g.add(gd); const marche = new THREE.Mesh(new THREE.RingGeometry(r, r + 1.8, 64), pierreG); marche.rotation.x = -Math.PI / 2; marche.position.y = 1.1 + k * 1.1; g.add(marche); }
      const mur = new THREE.Mesh(new THREE.CylinderGeometry(Rar + 18, Rar + 18, 16, 64, 1, true), std('#a8906a', { side: THREE.DoubleSide }));
      mur.position.y = 8; g.add(mur);
      const nb = n(900);
      const foule = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.9, 0.35), std('#ffffff'), nb);
      const col = new THREE.Color(), base = [];
      for (let i = 0; i < nb; i++) {
        const k = (R() * 8) | 0, a = R() * Math.PI * 2, r = Rar + 3.9 + k * 1.8;
        o3.position.set(Math.cos(a) * r, 1.55 + k * 1.1, Math.sin(a) * r); o3.rotation.set(0, -a, 0); o3.scale.setScalar(1); o3.updateMatrix();
        foule.setMatrixAt(i, o3.matrix); foule.setColorAt(i, col.setHSL(R(), 0.55, 0.45));
        base.push([o3.position.x, o3.position.y, o3.position.z, -a, R() * 6]);
      }
      g.add(foule);
      anime.push((temps) => {
        for (let i = 0; i < nb; i += 3) { const [x, y, z, r, p] = base[i]; o3.position.set(x, y + Math.max(0, Math.sin(temps * 6 + p)) * 0.25, z); o3.rotation.set(0, r, 0); o3.scale.setScalar(1); o3.updateMatrix(); foule.setMatrixAt(i, o3.matrix); }
        foule.instanceMatrix.needsUpdate = true;
      });
      const couls = ['#c83a3a', '#3a6ac8', '#e8b03a', '#5aa83a'];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, r = Rar + 18;
        const ban = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), new THREE.MeshStandardMaterial({ color: couls[i % 4], side: THREE.DoubleSide, roughness: 0.8 }));
        ban.position.set(Math.cos(a) * (r - 0.3), 12, Math.sin(a) * (r - 0.3)); ban.lookAt(0, 12, 0); g.add(ban);
        const p = R() * 6, rz = ban.rotation.z;
        anime.push((temps) => { ban.rotation.z = rz + Math.sin(temps * 2 + p) * 0.05; });
      }
      break;
    }
    case 'coupole': {
      // Les nervures de la coupole ouverte, un télescope géant, des anneaux d'astres qui tournent.
      const laiton = std('#c8a050', { metalness: 0.8, roughness: 0.3 });
      const nerv = std('#3a4260', { metalness: 0.4 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const ner = new THREE.Mesh(new THREE.TorusGeometry(Rar + 10, 0.35, 4, 40, Math.PI * 0.42), nerv);
        const pivot = new THREE.Group(); pivot.rotation.y = a; ner.rotation.y = Math.PI / 2; pivot.add(ner); g.add(pivot);
      }
      const anneauM = new THREE.Mesh(new THREE.TorusGeometry(Rar + 10, 0.8, 6, 80), laiton); anneauM.rotation.x = Math.PI / 2; anneauM.position.y = 1; g.add(anneauM);
      const tele = new THREE.Group();
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 26, 16), laiton); tube.rotation.z = -0.9; tube.position.set(6, 22, 0); tele.add(tube);
      const pied = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 14, 10), std('#2a3050')); pied.position.y = 7; tele.add(pied);
      tele.position.set(-(Rar + 18), 0, 8); g.add(tele);
      const arm = new THREE.Group();
      const anneaux = [];
      for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(10 + k * 3, 0.18, 6, 64), laiton); r.rotation.set(k * 0.7, k * 0.4, 0); arm.add(r); anneaux.push(r); }
      const astre = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), lumi('#ffe8a0')); arm.add(astre);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ffd27a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 })); halo.scale.setScalar(16); arm.add(halo);
      arm.position.set(0, 46, -70); g.add(arm);
      anime.push((temps, dt) => { anneaux.forEach((r, k) => { r.rotation.y += dt * (0.2 + k * 0.1); r.rotation.x += dt * 0.05; }); });
      break;
    }
    case 'tombes': {
      // Des rangées de tombes dans la brume, des arbres morts, une grille de fer.
      const nb = n(220);
      const tb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.3), std('#5a5e5a', { roughness: 1 }), nb);
      for (let i = 0; i < nb; i++) { const [x, z, a] = autour(Rar + 3, Rar + 50); o3.position.set(x, 0.6, z); o3.rotation.set((R() - 0.5) * 0.25, -a + Math.PI / 2, (R() - 0.5) * 0.2); o3.scale.set(0.9 + R() * 0.6, 1 + R() * 0.9, 1); o3.updateMatrix(); tb.setMatrixAt(i, o3.matrix); }
      g.add(tb);
      const croix = std('#4a4e4a');
      for (let i = 0; i < n(30); i++) { const [x, z] = autour(Rar + 4, Rar + 40); const cx = new THREE.Group(); const v = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 0.25), croix); v.position.y = 1.2; const h = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.25), croix); h.position.y = 1.7; cx.add(v, h); cx.position.set(x, 0, z); cx.rotation.y = R() * 3; cx.rotation.z = (R() - 0.5) * 0.3; g.add(cx); }
      const ecorce = std('#2a2420', { flatShading: true });
      for (let i = 0; i < n(18); i++) {
        const [x, z] = autour(Rar + 8, Rar + 45), h = 6 + R() * 6;
        const ar = new THREE.Group();
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.6, h, 6), ecorce); tr.position.y = h / 2; ar.add(tr);
        for (let k = 0; k < 5; k++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 2.5 + R() * 2, 4), ecorce); const b = R() * Math.PI * 2; br.position.set(Math.cos(b) * 0.8, h * (0.55 + R() * 0.4), Math.sin(b) * 0.8); br.rotation.set(Math.sin(b) * 0.9, 0, -Math.cos(b) * 0.9); ar.add(br); }
        ar.position.set(x, 0, z); g.add(ar);
      }
      const fer = std('#1a1a1a', { metalness: 0.6, roughness: 0.6 });
      const nbB = n(120);
      const barreaux = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 4), fer, nbB);
      for (let i = 0; i < nbB; i++) { const a = (i / nbB) * Math.PI * 2; o3.position.set(Math.cos(a) * (Rar + 2), 1.3, Math.sin(a) * (Rar + 2)); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); barreaux.setMatrixAt(i, o3.matrix); }
      g.add(barreaux);
      const lisseF = new THREE.Mesh(new THREE.TorusGeometry(Rar + 2, 0.06, 4, 96), fer); lisseF.rotation.x = Math.PI / 2; lisseF.position.y = 2.4; g.add(lisseF);
      break;
    }
    case 'debris': {
      // Le vide blanc : des morceaux d'île qui flottent et tournent, des éclats noirs.
      const pale = std('#d8d8e0', { flatShading: true, roughness: 1 }), noir = std('#0a0a10', { flatShading: true, roughness: 0.3, metalness: 0.4 });
      for (let i = 0; i < n(46); i++) {
        const [x, z] = autour(Rar + 4, Rar + 80), y = -20 + R() * 45, r = 1 + R() * 5;
        const bloc = new THREE.Group();
        const haut = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), pale); haut.scale.y = 0.45; bloc.add(haut);
        const bas = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, r * 2, 6), pale); bas.rotation.x = Math.PI; bas.position.y = -r * 0.9; bloc.add(bas);
        bloc.position.set(x, y, z); bloc.rotation.y = R() * 3; g.add(bloc);
        const v = (R() - 0.5) * 0.2, p = R() * 6;
        anime.push((temps, dt) => { bloc.rotation.y += dt * v; bloc.position.y = y + Math.sin(temps * 0.5 + p) * 0.8; });
      }
      for (let i = 0; i < n(26); i++) {
        const [x, z] = autour(Rar + 6, Rar + 60), h = 4 + R() * 14;
        const ec = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), noir); ec.scale.set(0.6, h, 0.6); ec.position.set(x, -4 + R() * 30, z); ec.rotation.set(R(), R(), R()); g.add(ec);
        const p = R() * 6;
        anime.push((temps, dt) => { ec.rotation.y += dt * 0.15; ec.rotation.x = Math.sin(temps * 0.3 + p) * 0.4; });
      }
      // Le dessous de l'île, qui s'effrite.
      const socle = new THREE.Mesh(new THREE.ConeGeometry(Rar + 1.5, 26, 14, 1, true), pale); socle.rotation.x = Math.PI; socle.position.y = -13; g.add(socle);
      break;
    }
    case 'palais': {
      // Une couronne de colonnes d'ivoire, des tours, et l'éclipse dans le ciel.
      const ivoire = std('#f4ece0', { roughness: 0.6 }), or = std('#e8c070', { metalness: 0.8, roughness: 0.3 });
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, d = Rar + 6, h = 16;
        const co = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, h, 14), ivoire); co.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); g.add(co);
        const chap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), or); chap.position.set(Math.cos(a) * d, h + 0.3, Math.sin(a) * d); g.add(chap);
      }
      const archi = new THREE.Mesh(new THREE.TorusGeometry(Rar + 6, 0.9, 6, 72), ivoire); archi.rotation.x = Math.PI / 2; archi.position.y = 17; g.add(archi);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25, d = Rar + 34 + R() * 20, h = 40 + R() * 30;
        const to = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, h, 10), ivoire); to.position.set(Math.cos(a) * d, h / 2 - 20, Math.sin(a) * d); g.add(to);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(4.2, 12, 10), or); fl.position.set(Math.cos(a) * d, h - 14, Math.sin(a) * d); g.add(fl);
      }
      const eclipse = new THREE.Group();
      const disque = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshBasicMaterial({ color: '#000000', fog: false }));
      disque.position.z = 0.5;
      const couronne = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#fff0d0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); couronne.scale.setScalar(52);
      eclipse.add(couronne, disque);
      eclipse.position.set(0, 70, -120); eclipse.lookAt(0, 0, 0);
      g.add(eclipse);
      anime.push((temps) => { couronne.material.opacity = 0.85 + 0.15 * Math.sin(temps * 0.7); couronne.material.rotation = temps * 0.05; });
      const socle = new THREE.Mesh(new THREE.CylinderGeometry(Rar + 1.2, Rar + 8, 30, 32, 1, true), ivoire); socle.position.y = -15.1; g.add(socle);
      break;
    }
    default: cones(46, Rar + 8, Rar + 58, 4, 26, roche);
  }
  return { groupe: g, maj: (temps, dt) => { for (const f of anime) f(temps, dt); } };
}

/** Ce qui flotte autour : rochers runiques, lanternes qui montent, cristaux. Rend une liste de groupes animés. */
export function flottants(id, scene, Rar, runeMat) {
  const t = themeDe(id);
  const l = [];
  if (t.flot === 'aucun') return l;
  const roche = std(t.roche, { flatShading: true, roughness: 1 });
  const nb = t.flot === 'lanternes' ? 26 : 10;
  for (let i = 0; i < nb; i++) {
    const g = new THREE.Group();
    if (t.flot === 'lanternes') {
      const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.7, 8), lumi(R() < 0.5 ? '#ffb25a' : '#ff8a6a'));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ffa04a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
      halo.scale.setScalar(2.2);
      g.add(corps, halo);
    } else if (t.flot === 'livres') {
      const lv = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.9), std(`hsl(${R() * 360}, 45%, 38%)`));
      const pages = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.85), std('#f4ecd8', { emissive: '#ffd27a', emissiveIntensity: 0.25 })); pages.position.x = 0.04;
      g.add(lv, pages); g.rotation.set(R(), R(), R());
    } else if (t.flot === 'planetes') {
      const coul = ['#ff9a5a', '#9ac8ff', '#ffe8a0', '#c87aff'][(R() * 4) | 0];
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.8 + R() * 1.4, 16, 12), std(coul, { emissive: coul, emissiveIntensity: 0.35 }));
      g.add(p);
      if (R() < 0.5) { const an = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 4, 40), runeMat); an.rotation.x = 1.2; g.add(an); }
    } else if (t.flot === 'cristaux') {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.8 + R() * 1.2, 0), std('#cfefff', { roughness: 0.1, transparent: true, opacity: 0.8, emissive: '#4aa8e8', emissiveIntensity: 0.6 }));
      c.scale.y = 1.8;
      g.add(c);
    } else {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + R() * 1.6, 0), roche);
      const ru = new THREE.Mesh(new THREE.TorusGeometry(1.6 + R(), 0.05, 4, 24), runeMat);
      ru.rotation.x = Math.PI / 2;
      g.add(r, ru);
    }
    const a = (i / nb) * Math.PI * 2 + R() * 0.3, d = Rar + 6 + R() * (t.flot === 'lanternes' ? 30 : 10);
    g.position.set(Math.cos(a) * d, 6 + R() * 8, Math.sin(a) * d);
    g.userData = { y: g.position.y, p: R() * 6, monte: t.flot === 'lanternes' };
    scene.add(g);
    l.push(g);
  }
  return l;
}
/** Les faire bouger. */
export function bougerFlottants(l, temps, dt) {
  for (const f of l) {
    if (f.userData.monte) { f.userData.y += dt * 0.8; if (f.userData.y > 40) f.userData.y = 2; f.position.y = f.userData.y; f.position.x += Math.sin(temps * 0.4 + f.userData.p) * dt * 0.3; continue; }
    f.position.y = f.userData.y + Math.sin(temps * 0.8 + f.userData.p) * 0.6; f.rotation.y += dt * 0.1;
  }
}

/** Les particules dans l'air (feuilles, braises, neige, sable, pétales, lucioles, bulles). */
export function air(id, fx, Rar, centre) {
  const a = themeDe(id).air;
  if (!a) return;
  let k = a.p;
  while (k > 0) {
    if (R() > k) break;
    k -= 1;
    const [x, z] = autour(0, Rar + 6);
    const p = new THREE.Vector3(x + centre.x * 0.3, 0, z + centre.z * 0.3);
    if (a.mode === 'tombe') fx.emettre({ p: p.setY(9 + R() * 6), v: new THREE.Vector3((R() - 0.5) * 1.2, -1.2 - R(), (R() - 0.5) * 1.2), couleur: a.couleur, taille: a.taille, fin: a.taille, vie: 6, frein: 0, alpha: 0.7 });
    else if (a.mode === 'monte') fx.emettre({ p: p.setY(R() * 1.5), v: new THREE.Vector3((R() - 0.5) * 0.6, 1.2 + R() * 1.5, (R() - 0.5) * 0.6), couleur: a.couleur, taille: a.taille, fin: 0.02, vie: 3.5, frein: 0 });
    else if (a.mode === 'derive') fx.emettre({ p: p.setY(0.2 + R() * 1.5), v: new THREE.Vector3(3 + R() * 2, (R() - 0.3) * 0.4, 1 + R()), couleur: a.couleur, taille: a.taille, fin: 0.04, vie: 2.5, frein: 0, alpha: 0.5 });
    else fx.emettre({ p: p.setY(0.5 + R() * 4), v: new THREE.Vector3((R() - 0.5) * 0.8, (R() - 0.5) * 0.5, (R() - 0.5) * 0.8), couleur: a.couleur, taille: a.taille, fin: 0.02, vie: 3 + R() * 2, frein: 0.2 });
  }
}

/**
 * L'allure d'un obstacle (pilier ou stèle) selon l'arène ; null = l'allure de base (pierre runique).
 * mats : { pierre (le matériau de pierre de l'arène), rune (le matériau des runes) }.
 */
export function obstacle3d(id, ob, mats) {
  const t = themeDe(id);
  const style = ob.k === 'pilier' ? t.pilier : ob.k === 'stele' ? t.stele : null;
  const g = new THREE.Group();
  switch (style) {
    case 'bambou': {
      const vert = std('#7aa83a', { roughness: 0.5 }), noeud = std('#5a7a2a');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, d = i ? ob.r * 0.6 : 0, h = ob.h * (0.9 + R() * 0.7);
        const tg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, h, 8), vert);
        tg.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); tg.rotation.set((R() - 0.5) * 0.1, 0, (R() - 0.5) * 0.1);
        g.add(tg);
        for (let y = 0.9; y < h; y += 1.1) { const nd = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 4, 10), noeud); nd.rotation.x = Math.PI / 2; nd.position.set(tg.position.x, y, tg.position.z); g.add(nd); }
      }
      return g;
    }
    case 'basalte': {
      const noir = std('#2a2224', { flatShading: true, roughness: 0.7 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2, d = i ? ob.r * 0.55 : 0, h = ob.h * (i ? 0.55 + R() * 0.4 : 1);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.45, ob.r * 0.5, h, 6), noir);
        c.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d);
        g.add(c);
      }
      const fente = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 1.02, ob.r * 1.05, 0.12, 6, 1, true), mats.rune);
      fente.position.y = ob.h * 0.35;
      g.add(fente);
      return g;
    }
    case 'glace': {
      const glace = std('#cfefff', { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85, emissive: '#3a8ac8', emissiveIntensity: 0.35, flatShading: true });
      const c = new THREE.Mesh(new THREE.ConeGeometry(ob.r * 1.1, ob.h * 1.2, 6), glace);
      c.position.y = ob.h * 0.6;
      g.add(c);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4, h = ob.h * (0.3 + R() * 0.3);
        const p = new THREE.Mesh(new THREE.ConeGeometry(ob.r * 0.4, h, 5), glace);
        p.position.set(Math.cos(a) * ob.r * 0.8, h / 2 - 0.1, Math.sin(a) * ob.r * 0.8); p.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
        g.add(p);
      }
      return g;
    }
    case 'colonne': {
      const h = ob.h * (0.7 + R() * 0.3);
      const fut = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.8, ob.r * 0.9, h, 14), mats.pierre);
      fut.position.y = h / 2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 2.2, 0.4, ob.r * 2.2), mats.pierre);
      base.position.y = 0.2;
      const casse = new THREE.Mesh(new THREE.DodecahedronGeometry(ob.r * 0.6, 0), mats.pierre);
      casse.position.set(ob.r * 1.2, 0.3, ob.r * 0.4);
      const bande = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.84, ob.r * 0.86, 0.14, 14, 1, true), mats.rune);
      bande.position.y = h * 0.5;
      g.add(fut, base, casse, bande);
      return g;
    }
    case 'tronc': {
      const ecorce = std('#4a3424', { roughness: 1, flatShading: true });
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.75, ob.r * 1.1, ob.h * 2.4, 9), ecorce);
      tr.position.y = ob.h * 1.2;
      g.add(tr);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        const rc = new THREE.Mesh(new THREE.ConeGeometry(ob.r * 0.35, ob.r * 2.2, 5), ecorce);
        rc.position.set(Math.cos(a) * ob.r * 0.9, 0.3, Math.sin(a) * ob.r * 0.9); rc.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
        g.add(rc);
      }
      const mousse = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.95, ob.r * 1.0, 0.25, 9, 1, true), mats.rune);
      mousse.position.y = ob.h * 0.5;
      g.add(mousse);
      return g;
    }
    case 'corail': {
      const coul = ['#ff6a8a', '#ff9a4a', '#c86aff'][(R() * 3) | 0];
      const mat = std(coul, { emissive: coul, emissiveIntensity: 0.3, roughness: 0.6 });
      const tronc = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.45, ob.r * 0.9, ob.h * 0.6, 8), mat);
      tronc.position.y = ob.h * 0.3;
      g.add(tronc);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, h = ob.h * (0.4 + R() * 0.3);
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, h, 6), mat);
        b.position.set(Math.cos(a) * ob.r * 0.5, ob.h * 0.55 + h * 0.35, Math.sin(a) * ob.r * 0.5); b.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
        const bout = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), mats.rune);
        bout.position.copy(b.position).add(new THREE.Vector3(Math.cos(a) * h * 0.3, h * 0.45, Math.sin(a) * h * 0.3));
        g.add(b, bout);
      }
      return g;
    }
    case 'cheminee': {
      const brique = std('#6a3a30', { roughness: 0.95 });
      const c = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.8, ob.h * 0.8, ob.r * 1.8), brique);
      c.position.y = ob.h * 0.4;
      const bord = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 2.1, 0.3, ob.r * 2.1), std('#4a2a24'));
      bord.position.y = ob.h * 0.8;
      const tuyau = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.3, ob.r * 0.3, 1, 8), std('#2a2a2a', { metalness: 0.6, roughness: 0.4 }));
      tuyau.position.y = ob.h * 0.8 + 0.5;
      g.add(c, bord, tuyau);
      return g;
    }
    case 'lanterne': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.9, ob.r * 1.0, 0.4, 8), mats.pierre);
      base.position.y = 0.2;
      const pied = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.35, ob.r * 0.45, ob.h * 0.45, 8), mats.pierre);
      pied.position.y = 0.4 + ob.h * 0.225;
      const plateau = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.5, 0.2, ob.r * 1.5), mats.pierre);
      plateau.position.y = ob.h * 0.62;
      const feu = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.0, ob.h * 0.22, ob.r * 1.0), mats.rune);
      feu.position.y = ob.h * 0.75;
      const toit = new THREE.Mesh(new THREE.ConeGeometry(ob.r * 1.3, ob.h * 0.25, 4), mats.pierre);
      toit.position.y = ob.h * 0.98; toit.rotation.y = Math.PI / 4;
      const boule = new THREE.Mesh(new THREE.SphereGeometry(ob.r * 0.22, 8, 6), mats.pierre);
      boule.position.y = ob.h * 1.14;
      g.add(base, pied, plateau, feu, toit, boule);
      return g;
    }
    case 'puits': {
      const muret = new THREE.Mesh(new THREE.CylinderGeometry(ob.r, ob.r * 1.05, 1.1, 12, 1, true), mats.pierre); muret.position.y = 0.55;
      const eau = new THREE.Mesh(new THREE.CircleGeometry(ob.r * 0.95, 16), mats.rune); eau.rotation.x = -Math.PI / 2; eau.position.y = 0.6;
      const bois = std('#4a2e1a');
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.4, 0.15), bois); p1.position.set(ob.r * 0.85, 1.2, 0);
      const p2 = p1.clone(); p2.position.x = -ob.r * 0.85;
      const tt = new THREE.Mesh(new THREE.ConeGeometry(ob.r * 1.3, 0.9, 4), std('#8a3a2a', { flatShading: true })); tt.position.y = 2.8; tt.rotation.y = Math.PI / 4;
      g.add(muret, eau, p1, p2, tt);
      return g;
    }
    case 'livres': {
      const n2 = 9 + ((R() * 5) | 0);
      let y = 0;
      for (let i = 0; i < n2; i++) { const e = 0.2 + R() * 0.25; const lv = new THREE.Mesh(new THREE.BoxGeometry(ob.r * (1.3 + R() * 0.4), e, ob.r * (1.0 + R() * 0.3)), std(`hsl(${R() * 360}, 45%, 35%)`)); lv.position.y = y + e / 2; lv.rotation.y = (R() - 0.5) * 0.5; g.add(lv); y += e; }
      const bougie = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 6), std('#f4ecd8')); bougie.position.y = y + 0.2; g.add(bougie);
      const flamme = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), mats.rune); flamme.position.y = y + 0.48; flamme.scale.y = 1.8; g.add(flamme);
      return g;
    }
    case 'pupitre': {
      const bois = std('#5a3a24');
      const pied = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), bois); pied.position.y = 0.6;
      const plat = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.6, 0.1, ob.r * 1.1), bois); plat.position.y = 1.25; plat.rotation.x = -0.35;
      const livre = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.3, 0.06, ob.r * 0.9), std('#f4ecd8', { emissive: '#ffd27a', emissiveIntensity: 0.3 })); livre.position.y = 1.33; livre.rotation.x = -0.35;
      g.add(pied, plat, livre);
      return g;
    }
    case 'mat': {
      const bois = std('#4a3020');
      const m2 = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.45, ob.r * 0.55, ob.h * 1.3, 8), bois); m2.position.y = ob.h * 0.65;
      const corde = new THREE.Mesh(new THREE.TorusGeometry(ob.r * 0.55, 0.06, 4, 14), std('#c8a878')); corde.rotation.x = Math.PI / 2; corde.position.y = ob.h * 0.4;
      const lp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mats.rune); lp.position.y = ob.h * 1.35;
      g.add(m2, corde, lp);
      return g;
    }
    case 'cristal': {
      const coul = ['#5affe8', '#ff5ae0', '#8a7aff'][(R() * 3) | 0];
      const mat = std(coul, { emissive: coul, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.88, flatShading: true });
      for (let i = 0; i < 5; i++) { const h = ob.h * (i ? 0.5 + R() * 0.4 : 1.2), r0 = ob.r * (i ? 0.35 : 0.6); const cr = new THREE.Mesh(new THREE.OctahedronGeometry(r0, 0), mat); cr.scale.y = h / r0 * 0.5; const a = i * 1.4; cr.position.set(i ? Math.cos(a) * ob.r * 0.6 : 0, h * 0.45, i ? Math.sin(a) * ob.r * 0.6 : 0); cr.rotation.set(i ? Math.sin(a) * 0.4 : 0, R() * 3, i ? -Math.cos(a) * 0.4 : 0); g.add(cr); }
      return g;
    }
    case 'wagonnet': {
      const fer = std('#5a5048', { metalness: 0.6, roughness: 0.5 });
      const caisse = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.8, 0.9, ob.r * 1.2), fer); caisse.position.y = 0.75;
      g.add(caisse);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const ro = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10), fer); ro.rotation.x = Math.PI / 2; ro.position.set(x * ob.r * 0.6, 0.22, z * ob.r * 0.62); g.add(ro); }
      for (let i = 0; i < 4; i++) { const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), mats.rune); cr.position.set((R() - 0.5) * ob.r, 1.3, (R() - 0.5) * ob.r * 0.6); g.add(cr); }
      return g;
    }
    case 'arbre': {
      const tronc = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.25, ob.r * 0.35, ob.h * 0.8, 7), std('#6a4a2a')); tronc.position.y = ob.h * 0.4;
      const feuil = std('#4a9a3a', { flatShading: true });
      const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(ob.r * 1.2, 0), feuil); b1.position.y = ob.h * 1.0;
      const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(ob.r * 0.8, 0), feuil); b2.position.set(ob.r * 0.6, ob.h * 1.3, 0);
      g.add(tronc, b1, b2);
      for (let i = 0; i < 6; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 5, 4), mats.rune); const a = i * 1.05; fl.position.set(Math.cos(a) * ob.r * 1.1, ob.h * (0.9 + R() * 0.3), Math.sin(a) * ob.r * 1.1); g.add(fl); }
      return g;
    }
    case 'fontaine': {
      const bassin = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 1.1, ob.r * 1.2, 0.6, 14), mats.pierre); bassin.position.y = 0.3;
      const eau = new THREE.Mesh(new THREE.CircleGeometry(ob.r, 16), mats.rune); eau.rotation.x = -Math.PI / 2; eau.position.y = 0.62;
      const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 8), mats.pierre); colonne.position.y = 1.2;
      const vasque = new THREE.Mesh(new THREE.SphereGeometry(ob.r * 0.5, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mats.pierre); vasque.position.y = 2.1;
      g.add(bassin, eau, colonne, vasque);
      return g;
    }
    case 'statue': {
      const socle = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 2, 1.2, ob.r * 2), mats.pierre); socle.position.y = 0.6;
      const corps = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.35, ob.r * 0.6, ob.h * 0.9, 8), mats.pierre); corps.position.y = 1.2 + ob.h * 0.45;
      const tete = new THREE.Mesh(new THREE.SphereGeometry(ob.r * 0.3, 10, 8), mats.pierre); tete.position.y = 1.2 + ob.h * 0.95;
      const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, ob.h * 0.6, 6), mats.pierre); bras.position.set(ob.r * 0.45, 1.2 + ob.h * 1.0, 0); bras.rotation.z = -0.3;
      const orbe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.rune); orbe.position.set(ob.r * 0.6, 1.2 + ob.h * 1.32, 0);
      g.add(socle, corps, tete, bras, orbe);
      return g;
    }
    case 'armillaire': {
      const pied = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.3, ob.r * 0.7, ob.h * 0.6, 10), std('#2a3050', { metalness: 0.4 })); pied.position.y = ob.h * 0.3;
      g.add(pied);
      const laiton = std('#c8a050', { metalness: 0.8, roughness: 0.3 });
      for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(ob.r * (0.8 + k * 0.12), 0.05, 6, 32), laiton); r.position.y = ob.h * 0.9; r.rotation.set(k * 1.0, k * 0.6, 0.3); g.add(r); }
      const astre = new THREE.Mesh(new THREE.SphereGeometry(ob.r * 0.28, 12, 8), mats.rune); astre.position.y = ob.h * 0.9; g.add(astre);
      return g;
    }
    case 'tombe': {
      const st = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.5, ob.h * 0.8, 0.4), mats.pierre); st.position.y = ob.h * 0.4; st.rotation.z = (R() - 0.5) * 0.12;
      const arrondi = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.75, ob.r * 0.75, 0.4, 16, 1, false, 0, Math.PI), mats.pierre); arrondi.rotation.set(Math.PI / 2, 0, Math.PI / 2); arrondi.position.y = ob.h * 0.8;
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(ob.r * 0.5, ob.r * 0.5), mats.rune); rune.position.set(0, ob.h * 0.55, 0.21);
      const rune2 = rune.clone(); rune2.position.z = -0.21; rune2.rotation.y = Math.PI;
      g.add(st, arrondi, rune, rune2);
      return g;
    }
    case 'arbre-mort': {
      const ecorce = std('#2a2420', { flatShading: true });
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.3, ob.r * 0.55, ob.h * 1.6, 6), ecorce); tr.position.y = ob.h * 0.8; tr.rotation.z = 0.08;
      g.add(tr);
      for (let k = 0; k < 4; k++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 2 + R() * 1.5, 4), ecorce); const b = k * 1.6; br.position.set(Math.cos(b) * 0.6, ob.h * (1.1 + R() * 0.4), Math.sin(b) * 0.6); br.rotation.set(Math.sin(b) * 0.9, 0, -Math.cos(b) * 0.9); g.add(br); }
      const lanterne = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mats.rune); lanterne.position.set(0.7, ob.h * 1.0, 0); g.add(lanterne);
      return g;
    }
    case 'obsidienne': {
      const noir = std('#0a0a10', { flatShading: true, roughness: 0.25, metalness: 0.5 });
      const ec = new THREE.Mesh(new THREE.OctahedronGeometry(ob.r * 0.8, 0), noir); ec.scale.y = ob.h * 0.9 / (ob.r * 0.8); ec.position.y = ob.h * 0.85; ec.rotation.y = 0.4;
      const fente = new THREE.Mesh(new THREE.OctahedronGeometry(ob.r * 0.82, 0), mats.rune); fente.scale.set(0.15, ob.h * 0.9 / (ob.r * 0.8), 1.02); fente.position.copy(ec.position); fente.rotation.y = 0.4;
      g.add(ec, fente);
      for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.OctahedronGeometry(ob.r * 0.3, 0), noir); const a = i * 2.1; p.position.set(Math.cos(a) * ob.r, 0.3, Math.sin(a) * ob.r); p.scale.y = 2; g.add(p); }
      return g;
    }
    case 'colonne-blanche': {
      const ivoire = std('#f4ece0', { roughness: 0.5 });
      const fut = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.75, ob.r * 0.8, ob.h * 1.6, 16), ivoire); fut.position.y = ob.h * 0.8;
      const base = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 2, 0.4, ob.r * 2), ivoire); base.position.y = 0.2;
      const chap = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 2, 0.4, ob.r * 2), std('#e8c070', { metalness: 0.8, roughness: 0.3 })); chap.position.y = ob.h * 1.6 + 0.2;
      const bande = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.78, ob.r * 0.8, 0.12, 16, 1, true), mats.rune); bande.position.y = ob.h * 0.6;
      g.add(fut, base, chap, bande);
      return g;
    }
    default: return null;
  }
}

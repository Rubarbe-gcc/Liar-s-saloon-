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
    default: return null;
  }
}

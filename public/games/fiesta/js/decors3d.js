/**
 * FIESTA — les décors 3D des cartes (plateau3d.js). Les cases viennent du réseau
 * de shared/fiesta/cartes.js (`chemin` ici : l'ancien tracé, gardé pour mémoire). Chaque carte : son parcours
 * (`chemin`, des points [x, z] reliés en boucle douce), ses couleurs, et
 * `construire(monde, { THREE, cases, graine })` qui pose le décor en évitant
 * les cases, et rend une fonction d'animation (dt, t).
 *
 * Tout est fait de formes simples (cubes, cylindres, sphères), sans modèle ni
 * image extérieurs.
 */

/** Un hasard reproductible, tiré d'un mot. */
function hasard(mot) {
  let h = 2166136261;
  for (const ch of String(mot)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Les outils communs à tous les décors. */
function atelier(THREE, monde, cases, graine) {
  const R = hasard(graine);
  const mats = new Map();
  const mat = (c, o = {}) => {
    const k = `${c}|${JSON.stringify(o)}`;
    if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }));
    return mats.get(k);
  };
  const libre = (x, z, d) => cases.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > d * d);
  const poser = (geo, m, x, y, z, ombre = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = ombre; o.receiveShadow = true;
    monde.add(o);
    return o;
  };
  /** Un point libre au hasard dans un rectangle (ou null). */
  const place = (d, X = 30, Z = 20) => {
    for (let k = 0; k < 40; k++) { const x = (R() * 2 - 1) * X, z = (R() * 2 - 1) * Z; if (libre(x, z, d)) return [x, z]; }
    return null;
  };
  const sol = (couleur, taille = 160) => {
    const s = new THREE.Mesh(new THREE.CircleGeometry(taille / 2, 64), mat(couleur, { roughness: 1 }));
    s.rotation.x = -Math.PI / 2; s.position.y = -0.08; s.receiveShadow = true;
    monde.add(s);
  };
  return { R, mat, libre, poser, place, sol };
}

/* ------------------------------------------------------------------ */
/* La Prairie des Moulins                                               */
/* ------------------------------------------------------------------ */

const prairie = {
  chemin: [[-20, -8], [-12, -13], [-2, -10], [6, -13], [16, -12], [21, -4], [18, 5], [10, 8], [4, 4], [-3, 7], [-6, 13], [-16, 12], [-21, 4]],
  fond: 0x9fdcff, ciel: 0xcdeeff, sol: 0x6a8f3a, chemin3d: 0xf0d49a,
  construire(monde, { THREE, cases, graine }) {
    const { R, mat, poser, place, sol, libre } = atelier(THREE, monde, cases, graine);
    sol(0x74c74a);
    const anim = [];
    // Des collines douces au loin.
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, d = 42 + R() * 12;
      const c = poser(new THREE.SphereGeometry(8 + R() * 6, 24, 16), mat(k % 2 ? 0x66b844 : 0x5aa83c), Math.cos(a) * d, -3, Math.sin(a) * d, false);
      c.scale.y = 0.45;
    }
    // L'étang au milieu, avec des nénuphars.
    if (libre(-6, 0, 4)) {
      poser(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 40), mat(0x4fb3ea, { roughness: 0.15, metalness: 0.1 }), -6, -0.02, -1, false);
      for (let k = 0; k < 5; k++) poser(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), mat(0x3f9a3a), -6 + (R() - 0.5) * 5, 0.06, -1 + (R() - 0.5) * 5, false);
    }
    // Les moulins : une tour blanche, un toit, des ailes qui tournent.
    const moulin = (x, z, s = 1) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); monde.add(g);
      const tour = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 5, 16), mat(0xfff7e8)); tour.position.y = 2.5; tour.castShadow = true;
      const toit = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.8, 16), mat(0xc8553d)); toit.position.y = 5.9; toit.castShadow = true;
      const porte = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.1), mat(0x8a5a2b)); porte.position.set(0, 0.6, 1.55);
      const ailes = new THREE.Group(); ailes.position.set(0, 4.8, 1.25);
      for (let k = 0; k < 4; k++) {
        const aile = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.4, 0.06), mat(0xf4e3c3)); aile.position.y = 1.8;
        const bras = new THREE.Group(); bras.rotation.z = (k * Math.PI) / 2; bras.add(aile); ailes.add(bras);
        aile.castShadow = true;
      }
      g.add(tour, toit, porte, ailes);
      g.lookAt(0, 0, 0);
      anim.push((dt) => { ailes.rotation.z += dt * 0.9; });
    };
    for (const [x, z] of [[-14, 1], [12, -4], [0, 18], [-28, -12], [27, 10]]) if (libre(x, z, 3)) moulin(x, z, x === 0 ? 1.2 : 1);
    // Des arbres ronds.
    const arbre = (x, z) => {
      const h = 1 + R() * 0.8;
      poser(new THREE.CylinderGeometry(0.18, 0.26, 1.4 * h, 8), mat(0x8a5a2b), x, 0.7 * h, z);
      const vert = [0x3f9a3a, 0x52b043, 0x2f8a3a][Math.floor(R() * 3)];
      poser(new THREE.SphereGeometry(0.95 * h, 16, 12), mat(vert), x, 1.9 * h, z);
      if (R() < 0.6) poser(new THREE.SphereGeometry(0.6 * h, 14, 10), mat(vert), x + 0.5, 1.5 * h, z + 0.3);
    };
    for (let k = 0; k < 45; k++) { const q = place(2.2, 34, 24); if (q) arbre(...q); }
    // Des tournesols et des fleurs.
    for (let k = 0; k < 70; k++) {
      const q = place(1.4, 28, 18); if (!q) continue;
      if (R() < 0.35) {
        poser(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 6), mat(0x3f8a2a), q[0], 0.6, q[1], false);
        const f = poser(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), mat(0xffc425), q[0], 1.25, q[1], false);
        f.rotation.x = Math.PI / 2.6;
        poser(new THREE.SphereGeometry(0.15, 8, 6), mat(0x6b3d1b), q[0], 1.27, q[1] + 0.07, false);
      } else {
        const c = [0xff6fa8, 0xffffff, 0xffe14d, 0xb46bff][Math.floor(R() * 4)];
        poser(new THREE.SphereGeometry(0.16, 8, 6), mat(c), q[0], 0.2, q[1], false);
      }
    }
    // Des bottes de foin.
    for (let k = 0; k < 6; k++) { const q = place(2); if (!q) continue; const b = poser(new THREE.CylinderGeometry(0.6, 0.6, 1, 16), mat(0xe8c45a), q[0], 0.6, q[1]); b.rotation.z = Math.PI / 2; b.rotation.y = R() * 3; }
    return (dt, t) => anim.forEach((f) => f(dt, t));
  },
};

/* ------------------------------------------------------------------ */
/* Les Ruines de Jade                                                   */
/* ------------------------------------------------------------------ */

const ruines = {
  chemin: [[-20, -12], [-7, -12], [-6, -5], [6, -5], [7, -12], [20, -12], [20, 0], [13, 4], [20, 12], [5, 12], [0, 7], [-5, 12], [-20, 12], [-15, 0]],
  fond: 0x8fd3c8, ciel: 0xd8f5e8, sol: 0x2f5a2a, chemin3d: 0xbdb6a2,
  construire(monde, { THREE, cases, graine }) {
    const { R, mat, poser, place, sol, libre } = atelier(THREE, monde, cases, graine);
    sol(0x3f8a3a);
    const anim = [];
    const pierre = () => mat([0xa8a290, 0x9c9682, 0xb5ae98][Math.floor(R() * 3)]);
    // Le temple en gradins, avec son joyau de jade.
    const temple = new THREE.Group(); temple.position.set(0, 0, 2); monde.add(temple);
    for (let k = 0; k < 4; k++) {
      const s = 6 - k * 1.3;
      const m = new THREE.Mesh(new THREE.BoxGeometry(s, 1, s), mat(0xa39d86)); m.position.y = 0.5 + k; m.castShadow = m.receiveShadow = true; temple.add(m);
    }
    const jade = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), mat(0x2fd19a, { emissive: 0x0f8a5a, emissiveIntensity: 0.8, roughness: 0.2 }));
    jade.position.y = 5.3; temple.add(jade);
    const lueur = new THREE.PointLight(0x5cffb8, 12, 10, 1.5); lueur.position.y = 5.3; temple.add(lueur);
    anim.push((dt, t) => { jade.rotation.y += dt; jade.position.y = 5.3 + Math.sin(t * 1.5) * 0.15; });
    // Des colonnes, certaines brisées, des blocs renversés.
    for (let k = 0; k < 22; k++) {
      const q = place(1.8, 30, 20); if (!q) continue;
      const h = R() < 0.4 ? 1 + R() * 1.5 : 3 + R() * 2;
      poser(new THREE.CylinderGeometry(0.45, 0.5, h, 12), pierre(), q[0], h / 2, q[1]);
      if (h > 3) poser(new THREE.BoxGeometry(1.2, 0.3, 1.2), pierre(), q[0], h + 0.15, q[1]);
      else { const b = poser(new THREE.BoxGeometry(0.9, 0.7, 0.9), pierre(), q[0] + 1.1, 0.3, q[1] + 0.4); b.rotation.y = R() * 2; }
    }
    // Des palmiers : un tronc courbé et des palmes.
    const palmier = (x, z) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * 6; monde.add(g);
      let y = 0, dx = 0;
      for (let k = 0; k < 6; k++) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8), mat(0x9a6b3a)); s.position.set(dx, y + 0.4, 0); s.castShadow = true; g.add(s);
        y += 0.75; dx += 0.08 * k;
      }
      for (let k = 0; k < 6; k++) {
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.4, 4), mat(0x2f9a3a)); p.position.set(dx, y, 0);
        p.rotation.set(0, (k / 6) * Math.PI * 2, 1.9); p.translateY(1.1); p.castShadow = true; g.add(p);
      }
    };
    for (let k = 0; k < 26; k++) { const q = place(2.2, 34, 24); if (q) palmier(...q); }
    // Le bassin aux nénuphars.
    for (const [x, z] of [[13, -7], [-12, 4]]) if (libre(x, z, 3.2)) {
      poser(new THREE.BoxGeometry(5.5, 0.4, 4.5), mat(0x9c9682), x, 0.1, z, false);
      poser(new THREE.BoxGeometry(4.8, 0.42, 3.8), mat(0x3ab0c8, { roughness: 0.15 }), x, 0.12, z, false);
      for (let k = 0; k < 4; k++) poser(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 12), mat(0x4fbf4a), x + (R() - 0.5) * 3.5, 0.36, z + (R() - 0.5) * 2.5, false);
    }
    // Des fougères.
    for (let k = 0; k < 50; k++) { const q = place(1.3, 30, 20); if (!q) continue; const f = poser(new THREE.ConeGeometry(0.5, 0.9, 5), mat(0x2f7a2f), q[0], 0.45, q[1], false); f.rotation.y = R() * 3; }
    return (dt, t) => anim.forEach((f) => f(dt, t));
  },
};

/* ------------------------------------------------------------------ */
/* La Foire aux Lanternes (de nuit)                                     */
/* ------------------------------------------------------------------ */

const foire = {
  chemin: [[-20, -6], [-14, -13], [0, -11], [13, -13], [21, -6], [19, 6], [10, 12], [0, 8], [-10, 12], [-19, 7]],
  fond: 0x2a2060, ciel: 0x9a8cff, sol: 0x4a4070, soleil: 0xb0a8ff, nuit: true, chemin3d: 0xe6c48c,
  construire(monde, { THREE, cases, graine }) {
    const { R, mat, poser, place, sol, libre } = atelier(THREE, monde, cases, graine);
    sol(0x4f8a5f);
    const anim = [];
    const lampe = (c) => mat(c, { emissive: c, emissiveIntensity: 1.6, roughness: 0.4 });
    // Le manège : un plateau qui tourne, des chevaux de bois qui montent et descendent, un toit rayé.
    const manege = new THREE.Group(); manege.position.set(0, 0, -1); monde.add(manege);
    const tourne = new THREE.Group(); manege.add(tourne);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 0.5, 32), mat(0xd94a6a)); base.position.y = 0.25; base.receiveShadow = true; manege.add(base);
    for (let k = 0; k < 12; k++) {
      const toit = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2, 12, 1, true, (k / 12) * Math.PI * 2, Math.PI / 6), mat(k % 2 ? 0xffffff : 0xe23b5a, { side: 2 }));
      toit.position.y = 4.6; tourne.add(toit);
    }
    const chevaux = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6), mat(0xffd76a, { metalness: 0.6, roughness: 0.3 }));
      poteau.position.set(Math.cos(a) * 2.6, 2.1, Math.sin(a) * 2.6); tourne.add(poteau);
      const cheval = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 1.1), mat([0xffffff, 0x8fd0ff, 0xffb3d1, 0xffe27a][k % 4]));
      cheval.position.set(Math.cos(a) * 2.6, 1.4, Math.sin(a) * 2.6); cheval.rotation.y = -a; cheval.castShadow = true; tourne.add(cheval);
      chevaux.push(cheval);
    }
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lampe(k % 2 ? 0xffe27a : 0xff7ab8)); b.position.set(Math.cos(a) * 3.9, 3.6, Math.sin(a) * 3.9); tourne.add(b); }
    const lumManege = new THREE.PointLight(0xffc27a, 30, 14, 1.6); lumManege.position.y = 3.5; manege.add(lumManege);
    anim.push((dt, t) => { tourne.rotation.y += dt * 0.5; chevaux.forEach((c, k) => { c.position.y = 1.4 + Math.sin(t * 2 + k) * 0.3; }); });
    // La grande roue, au fond.
    const roue = new THREE.Group(); roue.position.set(4, 9.5, -22); monde.add(roue);
    const jante = new THREE.Mesh(new THREE.TorusGeometry(8, 0.18, 8, 60), lampe(0x8fd0ff)); roue.add(jante);
    const cabines = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const rayon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 8, 0.12), mat(0xdddddd)); rayon.rotation.z = a; rayon.position.set(Math.cos(a + Math.PI / 2) * 4, Math.sin(a + Math.PI / 2) * 4, 0); roue.add(rayon);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, 1.1), mat([0xff4d6d, 0xffc83d, 0x3fa9ff, 0x3ecf6e][k % 4])); monde.add(cab); cabines.push([cab, a]);
    }
    for (const s of [-1, 1]) { const pied = poser(new THREE.BoxGeometry(0.4, 11, 0.4), mat(0xcccccc), 4 + s * 3, 4.5, -22); pied.rotation.z = s * 0.3; }
    anim.push((dt) => {
      roue.rotation.z += dt * 0.15;
      for (const [c, a] of cabines) { const b = a + roue.rotation.z; c.position.set(roue.position.x + Math.cos(b) * 8, roue.position.y + Math.sin(b) * 8 - 0.8, roue.position.z + 0.6); }
    });
    // Des tentes rayées.
    const tente = (x, z) => {
      const c = [0xe23b5a, 0x3f7fe0, 0xf09a2a, 0x8a4fd0][Math.floor(R() * 4)];
      for (let k = 0; k < 8; k++) {
        poser(new THREE.CylinderGeometry(1.6, 1.6, 1.6, 8, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4), mat(k % 2 ? 0xffffff : c, { side: 2 }), x, 0.8, z);
        poser(new THREE.ConeGeometry(1.9, 1.6, 8, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4), mat(k % 2 ? 0xffffff : c, { side: 2 }), x, 2.4, z);
      }
      poser(new THREE.SphereGeometry(0.15, 8, 6), lampe(0xffe27a), x, 3.3, z, false);
    };
    for (let k = 0; k < 9; k++) { const q = place(2.6, 30, 20); if (q) tente(...q); }
    // Des lampadaires et des guirlandes de lanternes le long du chemin.
    const lampadaires = [];
    cases.forEach((c, i) => {
      if (i % 4) return;
      const suiv = cases[(i + 1) % cases.length];
      const nx = -(suiv.z - c.z), nz = suiv.x - c.x, l = Math.hypot(nx, nz) || 1;
      const x = c.x + (nx / l) * 2.4, z = c.z + (nz / l) * 2.4;
      if (!libre(x, z, 1.2)) return;
      poser(new THREE.CylinderGeometry(0.07, 0.09, 2.8, 6), mat(0x333344), x, 1.4, z, false);
      poser(new THREE.SphereGeometry(0.22, 10, 8), lampe(0xffd48a), x, 2.9, z, false);
      lampadaires.push([x, z]);
    });
    for (let k = 0; k < lampadaires.length; k++) {
      const [ax, az] = lampadaires[k], [bx, bz] = lampadaires[(k + 1) % lampadaires.length];
      if ((ax - bx) ** 2 + (az - bz) ** 2 > 200) continue;
      for (let s = 1; s < 6; s++) {
        const u = s / 6;
        poser(new THREE.SphereGeometry(0.09, 6, 4), lampe([0xff7ab8, 0xffe27a, 0x8fd0ff, 0x7dffb0][s % 4]), ax + (bx - ax) * u, 2.9 - Math.sin(u * Math.PI) * 0.6, az + (bz - az) * u, false);
      }
    }
    // Quelques lumières chaudes sur le chemin (pas trop : elles coûtent cher).
    for (let k = 0; k < 4; k++) { const c = cases[Math.floor((k / 4) * cases.length)]; const l = new THREE.PointLight(0xffb86a, 22, 16, 1.5); l.position.set(c.x, 4, c.z); monde.add(l); }
    // Des étoiles dans le ciel.
    const ciel = new THREE.Group(); monde.add(ciel);
    for (let k = 0; k < 120; k++) {
      const a = R() * Math.PI * 2, h = 18 + R() * 30, d = 60 + R() * 20;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.12 + R() * 0.15, 4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      s.position.set(Math.cos(a) * d, h, Math.sin(a) * d); ciel.add(s);
    }
    return (dt, t) => anim.forEach((f) => f(dt, t));
  },
};

/* ------------------------------------------------------------------ */
/* La Baie des Corsaires                                                */
/* ------------------------------------------------------------------ */

const crique = {
  chemin: [[-19, -9], [-10, -13], [-2, -8], [6, -13], [17, -11], [21, -2], [15, 4], [19, 11], [8, 13], [2, 6], [-6, 12], [-17, 11], [-21, 2]],
  fond: 0x7fd6ff, ciel: 0xd6f4ff, sol: 0xe8cf8a, chemin3d: 0x9a6b3a,
  construire(monde, { THREE, cases, graine }) {
    const { R, mat, poser, place, libre } = atelier(THREE, monde, cases, graine);
    // L'île de sable au milieu de la mer, qui ondule.
    const mer = new THREE.Mesh(new THREE.CircleGeometry(90, 64), mat(0x2aa7d8, { roughness: 0.15, metalness: 0.1 }));
    mer.rotation.x = -Math.PI / 2; mer.position.y = -0.35; monde.add(mer);
    const ile = new THREE.Mesh(new THREE.CylinderGeometry(30, 33, 0.6, 48), mat(0xf0d68f, { roughness: 1 }));
    ile.scale.z = 0.72; ile.position.y = -0.38; ile.receiveShadow = true; monde.add(ile);
    const ecume = new THREE.Mesh(new THREE.TorusGeometry(31.5, 0.5, 6, 64), mat(0xffffff, { roughness: 0.4 }));
    ecume.rotation.x = Math.PI / 2; ecume.scale.y = 0.72; ecume.position.y = -0.25; monde.add(ecume);
    const anim = [(dt, t) => { mer.position.y = -0.35 + Math.sin(t * 0.8) * 0.06; ecume.scale.x = 1 + Math.sin(t * 0.8) * 0.01; }];
    // Le galion échoué, penché, au centre.
    const galion = new THREE.Group(); galion.position.set(1, 0, 0); galion.rotation.set(0.08, 0.5, 0.12); monde.add(galion);
    const coque = new THREE.Mesh(new THREE.BoxGeometry(8, 2.2, 3), mat(0x7a4a22)); coque.position.y = 1; coque.castShadow = true; galion.add(coque);
    const proue = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 4), mat(0x7a4a22)); proue.rotation.z = -Math.PI / 2; proue.rotation.x = Math.PI / 4; proue.position.set(5.1, 1, 0); galion.add(proue);
    const pont = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.2, 2.7), mat(0xb5803a)); pont.position.y = 2.15; galion.add(pont);
    const chateau = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 2.8), mat(0x6a3a1a)); chateau.position.set(-3, 2.9, 0); galion.add(chateau);
    const voiles = [];
    for (const [x, h] of [[-0.8, 6.5], [2.2, 5.4]]) {
      const mat_ = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, h, 8), mat(0x5a3a1a)); mat_.position.set(x, 2.2 + h / 2, 0); galion.add(mat_);
      const voile = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 0.5, 2.6), mat(0xf6efe0));
      voile.position.set(x + 0.2, 2.2 + h * 0.6, 0); voile.castShadow = true; galion.add(voile); voiles.push(voile);
    }
    const drapeau = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 1.1), mat(0x1b1b1b)); drapeau.position.set(-0.8, 9.1, 0.55); galion.add(drapeau);
    anim.push((dt, t) => { voiles.forEach((v, k) => { v.scale.z = 1 + Math.sin(t * 1.3 + k) * 0.05; }); drapeau.rotation.y = Math.sin(t * 3) * 0.3; });
    // Des palmiers penchés.
    const palmier = (x, z) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * 6; monde.add(g);
      let y = 0, dx = 0;
      for (let k = 0; k < 7; k++) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.8, 8), mat(0xa0703a)); s.position.set(dx, y + 0.4, 0); s.castShadow = true; g.add(s);
        y += 0.72; dx += 0.1 * k;
      }
      for (let k = 0; k < 7; k++) {
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.6, 4), mat(0x3aa83a)); p.position.set(dx, y, 0);
        p.rotation.set(0, (k / 7) * Math.PI * 2, 1.9); p.translateY(1.2); p.castShadow = true; g.add(p);
      }
      for (let k = 0; k < 3; k++) poser(new THREE.SphereGeometry(0.2, 8, 6), mat(0x7a4a22), x + dx * Math.cos(-g.rotation.y) + (R() - 0.5) * 0.4, y - 0.3, z + dx * Math.sin(-g.rotation.y) + (R() - 0.5) * 0.4, false);
    };
    for (let k = 0; k < 26; k++) { const q = place(3.6, 26, 18); if (q && q[1] < 13) palmier(...q); }
    // Des coffres au trésor ouverts (pièces qui brillent), des tonneaux, des rochers.
    for (let k = 0; k < 6; k++) {
      const q = place(1.6, 24, 16); if (!q) continue;
      const c = poser(new THREE.BoxGeometry(1.2, 0.7, 0.8), mat(0x8a5a2b), q[0], 0.35, q[1]); c.rotation.y = R() * 3;
      const couvercle = poser(new THREE.BoxGeometry(1.2, 0.12, 0.8), mat(0x6a3a1a), q[0], 0.95, q[1] - 0.3, false); couvercle.rotation.set(-1.1, c.rotation.y, 0);
      poser(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 12), mat(0xffc83d, { emissive: 0xffb000, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.3 }), q[0], 0.72, q[1], false);
    }
    for (let k = 0; k < 14; k++) { const q = place(1.2, 26, 18); if (q) poser(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 12), mat(0x9a6b3a), q[0], 0.45, q[1]); }
    for (let k = 0; k < 18; k++) { const q = place(1.4, 30, 21); if (!q) continue; const r = poser(new THREE.DodecahedronGeometry(0.6 + R() * 0.8), mat(0x8a8a80), q[0], 0.2, q[1]); r.scale.y = 0.6; }
    // Une mouette ou deux qui tournent.
    const mouettes = [];
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Group();
      for (const s of [-1, 1]) { const aile = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.25), mat(0xffffff)); aile.position.x = s * 0.4; m.add(aile); }
      monde.add(m); mouettes.push(m);
    }
    anim.push((dt, t) => mouettes.forEach((m, k) => { const a = t * 0.3 + k * 2; m.position.set(Math.cos(a) * (14 + k * 4), 9 + k, Math.sin(a) * (10 + k * 3)); m.rotation.y = -a; m.children.forEach((c, s) => { c.rotation.z = (s ? -1 : 1) * Math.sin(t * 6 + k) * 0.4; }); }));
    return (dt, t) => anim.forEach((f) => f(dt, t));
  },
};

/* ------------------------------------------------------------------ */
/* La Cité des Engrenages (au crépuscule)                               */
/* ------------------------------------------------------------------ */

const engrenages = {
  chemin: [[-20, -12], [-8, -12], [-8, -4], [2, -4], [2, -12], [20, -12], [20, -2], [12, -2], [12, 6], [20, 6], [20, 12], [-4, 12], [-4, 4], [-20, 4]],
  fond: 0xf6b07a, ciel: 0xfff0dc, sol: 0x9a8a80, soleil: 0xffe0b8, chemin3d: 0xf0dcb8,
  construire(monde, { THREE, cases, graine }) {
    const { R, mat, poser, place, sol, libre } = atelier(THREE, monde, cases, graine);
    sol(0xa8a8b0);
    const anim = [];
    const cuivre = mat(0xc8813a, { metalness: 0.7, roughness: 0.35 });
    const fer = mat(0x7a8088, { metalness: 0.6, roughness: 0.45 });
    // Des roues dentées géantes qui tournent, dressées.
    const roueDentee = (r, m) => {
      const g = new THREE.Group();
      const disque = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 32), m); disque.rotation.x = Math.PI / 2; disque.castShadow = true; g.add(disque);
      const n = Math.round(r * 6);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const dent = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), m); dent.position.set(Math.cos(a) * (r + 0.2), Math.sin(a) * (r + 0.2), 0); dent.rotation.z = a; g.add(dent);
      }
      const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, 0.7, 16), fer); moyeu.rotation.x = Math.PI / 2; g.add(moyeu);
      return g;
    };
    const geantes = [[-6, 6.5, -18, 6, 0.2], [5.4, 4.4, -18, 4, -0.3], [14, 3.2, -17, 3, 0.4], [-16, 4, -17, 4, -0.25]];
    for (const [x, y, z, r, v] of geantes) {
      const g = roueDentee(r, (x + z) % 2 ? cuivre : fer); g.position.set(x, y, z); monde.add(g);
      anim.push((dt) => { g.rotation.z += dt * v; });
    }
    // Des usines : murs de briques, cheminées qui fument.
    const fumees = [];
    const usine = (x, z) => {
      const l = 3 + R() * 2, h = 2.5 + R() * 2.5;
      poser(new THREE.BoxGeometry(l, h, 3), mat([0x9a4a3a, 0x8a3a2a, 0xa85a42][Math.floor(R() * 3)]), x, h / 2, z);
      poser(new THREE.BoxGeometry(l + 0.3, 0.3, 3.3), fer, x, h + 0.15, z, false);
      for (let k = 0; k < 2; k++) poser(new THREE.BoxGeometry(0.6, 0.6, 0.05), mat(0xffd27a, { emissive: 0xffa83a, emissiveIntensity: 1.2 }), x - l / 4 + k * (l / 2), h * 0.6, z + 1.53, false);
      const ch = poser(new THREE.CylinderGeometry(0.3, 0.4, 3, 10), mat(0x5a3a32), x + l / 3, h + 1.5, z);
      for (let k = 0; k < 3; k++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, transparent: true, opacity: 0.6, roughness: 1 }));
        monde.add(f); fumees.push([f, ch.position.x, ch.position.y + 1.5, ch.position.z, k / 3]);
      }
    };
    for (let k = 0; k < 12; k++) { const q = place(4.2, 30, 20); if (q && q[1] < 12) usine(...q); }
    anim.push((dt, t) => fumees.forEach(([f, x, y, z, d]) => { const u = (t * 0.25 + d) % 1; f.position.set(x + u * 1.5, y + u * 4, z); f.scale.setScalar(0.6 + u * 1.6); f.material.opacity = 0.6 * (1 - u); }));
    // Des tuyaux de cuivre qui courent au sol, des petites roues qui tournent, des caisses.
    for (let k = 0; k < 12; k++) {
      const q = place(3.4, 28, 19); if (!q) continue;
      const t = poser(new THREE.CylinderGeometry(0.22, 0.22, 2.5 + R() * 2.5, 10), cuivre, q[0], 0.3, q[1]); t.rotation.set(Math.PI / 2, 0, R() * 3);
    }
    for (let k = 0; k < 8; k++) {
      const q = place(1.6, 28, 19); if (!q) continue;
      const g = roueDentee(0.8, R() < 0.5 ? cuivre : fer); g.position.set(q[0], 1.1, q[1]); g.rotation.y = R() * 3; monde.add(g);
      const v = (R() < 0.5 ? -1 : 1) * (0.8 + R());
      anim.push((dt) => { g.rotateZ(dt * v); });
    }
    for (let k = 0; k < 14; k++) { const q = place(1.1, 28, 19); if (q) { const c = poser(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat(0xb08a5a), q[0], 0.45, q[1]); c.rotation.y = R() * 3; } }
    // Des réverbères à gaz le long du chemin.
    cases.forEach((c, i) => {
      if (i % 5) return;
      const suiv = cases[(i + 1) % cases.length];
      const nx = -(suiv.z - c.z), nz = suiv.x - c.x, l = Math.hypot(nx, nz) || 1;
      const x = c.x + (nx / l) * 2.2, z = c.z + (nz / l) * 2.2;
      if (!libre(x, z, 1.1)) return;
      poser(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6), fer, x, 1.3, z, false);
      poser(new THREE.BoxGeometry(0.35, 0.45, 0.35), mat(0xffe0a0, { emissive: 0xffb050, emissiveIntensity: 1.4 }), x, 2.75, z, false);
    });
    return (dt, t) => anim.forEach((f) => f(dt, t));
  },
};

export const DECORS = { prairie, ruines, foire, crique, engrenages };

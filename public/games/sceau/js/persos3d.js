/**
 * SCEAU — les personnages en 3D, tout en formes simples : les sorciers (robe,
 * chapeau propre à chacun, mains qui font les signes), le géant Mégalithe
 * (des pierres levées empilées, des runes qui brûlent) et le mannequin du bac
 * à sable. Les animations sont calculées à partir de l'état du moteur (aucune
 * animation enregistrée).
 *
 * Repère : la 3D a y vers le haut ; le moteur, z. On place (x, z, y).
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

const lerp = (a, b, k) => a + (b - a) * k;
const mat = (couleur, o = {}) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.75, metalness: 0.05, ...o });

/** Les sorciers (corps articulé, tenue, visage) : sorcier3d.js. */
export { creerSorcier3d } from './sorcier3d.js';

/* ------------------------------------------------------------------ */
/* Le géant Mégalithe                                                   */
/* ------------------------------------------------------------------ */

function pierre(l, h, p, couleur, rugueux = 0.07) {
  const g = new THREE.BoxGeometry(l, h, p, 3, 4, 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = Math.sin(i * 12.9898 + pos.getX(i) * 7.1) * 43758.5453;
    const r = (s - Math.floor(s) - 0.5) * rugueux * Math.max(l, p);
    pos.setXYZ(i, pos.getX(i) + r, pos.getY(i) + r * 0.6, pos.getZ(i) - r);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(couleur, { roughness: 0.95, flatShading: true }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Nébuline, la Méduse d'Orage : une cloche translucide qui flotte, un cœur d'éclairs, des tentacules en chaîne. */
function creerMeduse3d(b) {
  const c = b.couleurs;
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  racine.add(corps);
  const clocheMat = new THREE.MeshStandardMaterial({ color: c.cloche, emissive: c.cloche, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  const cloche = new THREE.Mesh(new THREE.SphereGeometry(2.4, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), clocheMat);
  corps.add(cloche);
  // Des nervures lumineuses sur la cloche.
  const runeMat = new THREE.MeshBasicMaterial({ color: c.rune, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 8; i++) {
    const n = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.035, 4, 24, Math.PI * 0.5), runeMat);
    n.rotation.y = (i / 8) * Math.PI * 2; n.rotation.z = Math.PI / 2;
    cloche.add(n);
  }
  const bord = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.13, 8, 48), runeMat);
  bord.rotation.x = Math.PI / 2; bord.position.y = -0.37; cloche.add(bord);
  // Le cœur : une boule d'orage et quatre anneaux qui tournent.
  const coeurMat = new THREE.MeshBasicMaterial({ color: c.rune });
  const coeur = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), coeurMat); coeur.position.y = 0.7; corps.add(coeur);
  const organes = new THREE.Group(); organes.position.y = 0.5; corps.add(organes);
  const orgMat = new THREE.MeshBasicMaterial({ color: c.mousse, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 6, 16), orgMat); o.position.set(Math.cos(i * 1.57) * 0.9, 0, Math.sin(i * 1.57) * 0.9); o.rotation.x = Math.PI / 2; organes.add(o); }
  // Les yeux : deux fentes de lumière à l'avant de la cloche.
  for (const k of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), coeurMat); o.scale.set(1.6, 0.6, 0.6); o.position.set(k * 0.55, 0.9, 2.15); corps.add(o); }
  // Les tentacules : des chaînes de segments, chacun pivote sur le précédent.
  const tentMat = new THREE.MeshStandardMaterial({ color: c.mousse, emissive: c.cloche, emissiveIntensity: 0.6, roughness: 0.3, transparent: true, opacity: 0.85 });
  const tentacules = [];
  const N = 12, SEG = 9;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const base = new THREE.Group(); base.position.set(Math.cos(a) * 2.1, -0.35, Math.sin(a) * 2.1); base.rotation.y = -a; corps.add(base);
    const segs = [];
    let parent = base;
    for (let s = 0; s < SEG; s++) {
      const g = new THREE.Group(); g.position.y = s === 0 ? 0 : -0.48; parent.add(g);
      const r = 0.12 * (1 - s / SEG) + 0.03;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 0.5, 6), tentMat); m.position.y = -0.24; g.add(m);
      if (s % 3 === 2) { const p = new THREE.Mesh(new THREE.SphereGeometry(r * 1.4, 6, 4), coeurMat); p.position.y = -0.48; g.add(p); }
      segs.push(g); parent = g;
    }
    tentacules.push({ segs, a, avant: Math.sin(a) > 0.3 });
  }
  // Les bras du centre : quatre rubans plus longs.
  const bras = [];
  for (let i = 0; i < 4; i++) {
    const base = new THREE.Group(); base.position.set(Math.cos(i * 1.57 + 0.78) * 0.5, -0.2, Math.sin(i * 1.57 + 0.78) * 0.5); corps.add(base);
    const segs = []; let parent = base;
    for (let s = 0; s < 7; s++) { const g = new THREE.Group(); g.position.y = s === 0 ? 0 : -0.55; parent.add(g); const m = new THREE.Mesh(new THREE.BoxGeometry(0.35 - s * 0.03, 0.55, 0.05), orgMat); m.position.y = -0.27; g.add(m); segs.push(g); parent = g; }
    bras.push(segs);
  }
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02;
  racine.add(ombre);
  const lueur = new THREE.PointLight(c.rune, 6, 14, 1.8); lueur.position.y = 0.6; corps.add(lueur);

  let angle = 0, chute = 0, hauteur = 4.4, ecart = 0, fouet = 0, tour = 0;
  const couleurRune = new THREE.Color(c.rune), rage = new THREE.Color('#ff5ad8');
  return {
    racine, couleur: couleurRune,
    maj(p, m, dt, t) {
      const cible = Math.atan2(p.fx, p.fy);
      let d = cible - angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      angle += d * Math.min(1, dt * 2.5);
      const v = Math.hypot(p.vx, p.vy);
      let haut = 4.4 + Math.sin(t * 1.6) * 0.3, brille = 0.7 + Math.sin(t * 3) * 0.2, ouvre = 0, fouetC = 0, tourne = 0, pulse = 1;
      const a = p.action;
      if (a) {
        const u = Math.min(1, a.t / a.armer), apres = a.t - a.armer;
        if (a.k === 'fouet') { fouetC = apres < 0 ? -0.9 * u : apres < 14 ? 1.5 : 0.3; brille = 1.1; }
        else if (a.k === 'perles') { pulse = apres < 0 ? 1 - 0.18 * u : 1.15; brille = 1.4; }
        else if (a.k === 'foudre') { brille = 1 + (Math.sin(t * 40) > 0 ? 0.8 : 0); ouvre = 0.4 * u; }
        else if (a.k === 'aspire') { ouvre = apres < 0 ? 0.9 * u : apres < 60 ? 1 : -0.3; tourne = apres > 0 && apres < 60 ? 6 : 0; brille = 1.3; pulse = apres >= 60 && apres < 70 ? 1.25 : 1; }
        else if (a.k === 'plonge') { haut = apres < 0 ? 4.4 + 9 * u * u : apres < 8 ? 4.4 + 9 * (1 - apres / 8) : 3.6; ouvre = apres < 0 ? -0.4 * u : 0.8; brille = 1.2; }
        else if (a.k === 'rugir' || a.k === 'onde') { pulse = 1 + 0.2 * u; brille = 1.5; ouvre = 0.6 * u; }
      }
      if (p.etourdi > 0) { haut = 2.8; brille = 0.25; ouvre = -0.2; }
      const k = Math.min(1, dt * 6);
      hauteur = lerp(hauteur, haut, a && a.k === 'plonge' ? 1 : k);
      ecart = lerp(ecart, ouvre, k); fouet = lerp(fouet, fouetC, Math.min(1, dt * 14));
      tour += tourne * dt;
      racine.rotation.y = angle + tour;
      chute = lerp(chute, p.pv <= 0 ? 1 : 0, Math.min(1, dt * 1.2));
      corps.position.y = hauteur * (1 - chute * 0.8);
      corps.rotation.x = Math.sin(t * 0.9) * 0.06 + Math.min(0.25, v * 0.04) + chute * 0.5;
      const battement = 1 + Math.sin(t * 3) * 0.06;
      cloche.scale.set(battement * pulse, 0.85 / battement * (2 - pulse), battement * pulse);
      for (const T of tentacules) {
        T.segs.forEach((g, s) => {
          const vague = Math.sin(t * 2.2 - s * 0.6 + T.a * 2) * (0.12 + s * 0.02);
          g.rotation.x = vague + (s === 0 ? -ecart * 0.9 + Math.min(0.5, v * 0.08) : 0) + (T.avant && s < 3 ? -fouet * 0.6 : 0);
          g.rotation.z = Math.cos(t * 1.7 - s * 0.5 + T.a) * 0.08;
        });
      }
      bras.forEach((segs, i) => segs.forEach((g, s) => { g.rotation.x = Math.sin(t * 1.4 - s * 0.7 + i) * 0.2; g.rotation.z = Math.cos(t * 1.1 - s * 0.6 + i * 2) * 0.15; }));
      organes.rotation.y = t * 0.8;
      coeur.rotation.y = t * 2; coeur.rotation.x = t * 1.3;
      const col = couleurRune.clone().lerp(rage, (p.phaseB - 1) / 2);
      coeurMat.color.copy(col).multiplyScalar(brille);
      runeMat.color.copy(col).multiplyScalar(0.6 + brille * 0.4);
      clocheMat.emissiveIntensity = 0.35 + brille * 0.3;
      lueur.intensity = 3 + brille * 5;
      clocheMat.opacity = 0.72 * (1 - chute * 0.6);
      ombre.scale.setScalar(Math.max(0.4, 1.4 - hauteur * 0.1));
    },
  };
}

export function creerBoss3d(b) {
  if (b.id === 'meduse') return creerMeduse3d(b);
  const c = b.couleurs;
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  racine.add(corps);
  const runeMat = new THREE.MeshBasicMaterial({ color: c.rune });
  const moussMat = mat(c.mousse, { roughness: 1 });
  // Les jambes : deux menhirs.
  const jambes = [];
  for (const k of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(k * 0.85, 2.6, 0);
    const j = pierre(0.9, 2.7, 0.9, c.pierre);
    j.position.y = -1.3;
    pivot.add(j);
    corps.add(pivot);
    jambes.push(pivot);
  }
  // Le bassin, le torse (trois dalles), les runes.
  const bassin = pierre(2.4, 0.7, 1.3, c.pierre); bassin.position.y = 2.75; corps.add(bassin);
  const torse = new THREE.Group(); torse.position.y = 3.1; corps.add(torse);
  const t1 = pierre(2.6, 1.6, 1.4, c.pierre); t1.position.y = 0.85; torse.add(t1);
  const t2 = pierre(3.1, 0.9, 1.6, c.pierre); t2.position.y = 2; torse.add(t2);
  const mousse = pierre(1.8, 0.25, 1.2, c.mousse, 0.15); mousse.material = moussMat; mousse.position.set(0.4, 2.5, 0.1); torse.add(mousse);
  const coeur = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), runeMat); coeur.position.set(0, 1.1, 0.72); coeur.scale.set(1, 1.4, 0.4); torse.add(coeur);
  const lignes = [];
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5 + (i % 2) * 0.3, 0.05), runeMat);
    r.position.set(-0.9 + i * 0.45, 0.9 + (i % 3) * 0.15, 0.72); r.rotation.z = (i % 2 ? 0.4 : -0.3);
    torse.add(r); lignes.push(r);
  }
  // La tête : une dalle, deux yeux de rune, une couronne de petits menhirs.
  const tete = new THREE.Group(); tete.position.y = 2.75; torse.add(tete);
  const crane = pierre(1.2, 1.1, 1, c.pierre); crane.position.y = 0.5; tete.add(crane);
  for (const k of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.05), runeMat); o.position.set(k * 0.26, 0.6, 0.52); tete.add(o); }
  for (let i = 0; i < 5; i++) { const p = pierre(0.18, 0.5 + (i % 2) * 0.25, 0.18, c.pierre); p.position.set(-0.45 + i * 0.22, 1.25, 0); tete.add(p); }
  // Les bras : trois blocs chacun, un poing.
  const bras = [];
  for (const k of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(k * 1.85, 2.1, 0);
    const haut = pierre(0.8, 1.5, 0.8, c.pierre); haut.position.y = -0.7; pivot.add(haut);
    const coude = new THREE.Group(); coude.position.y = -1.5; pivot.add(coude);
    const bas = pierre(0.75, 1.4, 0.75, c.pierre); bas.position.y = -0.7; coude.add(bas);
    const poing = pierre(1.05, 0.9, 1.05, c.pierre); poing.position.y = -1.65; coude.add(poing);
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.05), runeMat); rune.position.set(0, -0.7, 0.4); coude.add(rune);
    torse.add(pivot);
    bras.push({ pivot, coude, rx: 0, cx: 0 });
  }
  // Des pierres qui flottent autour de la tête.
  const orbite = new THREE.Group(); orbite.position.y = 6.4; corps.add(orbite);
  for (let i = 0; i < 6; i++) { const p = pierre(0.35, 0.35, 0.35, c.pierre, 0.2); p.position.set(Math.cos(i) * 1.8, Math.sin(i * 2) * 0.3, Math.sin(i) * 1.8); orbite.add(p); }
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.4, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02;
  racine.add(ombre);

  let angle = 0, chute = 0;
  const couleurRune = new THREE.Color(c.rune), rage = new THREE.Color('#ff3b1a');
  return {
    racine, couleur: couleurRune,
    maj(p, m, dt, t) {
      const cible = Math.atan2(p.fx, p.fy);
      let d = cible - angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      angle += d * Math.min(1, dt * 3);
      racine.rotation.y = angle;
      const v = Math.hypot(p.vx, p.vy);
      const marche = Math.min(1, v / 2);
      jambes[0].rotation.x = Math.sin(t * 3.2) * 0.35 * marche;
      jambes[1].rotation.x = -Math.sin(t * 3.2) * 0.35 * marche;
      corps.position.y = Math.abs(Math.cos(t * 3.2)) * 0.15 * marche;
      let L = [Math.sin(t * 3.2) * 0.2 * marche, -0.2], R = [-Math.sin(t * 3.2) * 0.2 * marche, -0.2];
      let penche = 0, teteX = 0, brille = 0.6 + Math.sin(t * 3) * 0.2;
      const a = p.action;
      if (a) {
        const u = Math.min(1, a.t / a.armer), apres = a.t - a.armer;
        if (a.k === 'poing') { R = apres < 0 ? [-2.6 * u, -0.6 * u] : [-1.2 + Math.min(1, apres / 10) * 1.2, 0]; penche = apres >= 0 && apres < 14 ? 0.35 : 0.1 * u; brille = 1; }
        else if (a.k === 'onde' || a.k === 'rugir') { L = [-2.9 * u, 0]; R = [-2.9 * u, 0]; if (apres >= 0 && apres < 10) { L = [-0.3, 0]; R = [-0.3, 0]; penche = 0.3; } teteX = a.k === 'rugir' ? -0.5 * u : 0; brille = 1; }
        else if (a.k === 'rocher') { R = apres < 0 ? [1.2 * u, -0.3] : [-2.2, -0.2]; brille = 0.9; }
        else if (a.k === 'pluie') { L = [-3 * u, 0.3]; R = [-3 * u, -0.3]; teteX = -0.4 * u; brille = 1.2; }
        else if (a.k === 'charge') { penche = 0.55 * u; L = [0.8, 0.2]; R = [0.8, -0.2]; jambes[0].rotation.x = Math.sin(t * 9) * 0.6 * (apres > 0 ? 1 : 0); jambes[1].rotation.x = -jambes[0].rotation.x; brille = 1.3; }
      }
      if (p.etourdi > 0) { penche = -0.15; teteX = 0.4; L = [0.3, 0.4]; R = [0.3, -0.4]; brille = 0.2; }
      const k = Math.min(1, dt * 8);
      for (const [i, cb] of [[0, L], [1, R]]) {
        const b = bras[i];
        b.rx = lerp(b.rx, cb[0], k); b.pivot.rotation.x = b.rx; b.pivot.rotation.z = cb[1] * (i ? 1 : -1) * 0.5 * 0 + (i ? -0.12 : 0.12);
        b.coude.rotation.x = lerp(b.coude.rotation.x, Math.min(0, cb[0]) * -0.25 - 0.2, k);
      }
      torse.rotation.x = lerp(torse.rotation.x, penche, k);
      tete.rotation.x = lerp(tete.rotation.x, teteX, k);
      orbite.rotation.y = t * (0.6 + p.phaseB * 0.4);
      // Sa colère monte avec les phases : les runes virent au rouge.
      const col = couleurRune.clone().lerp(rage, (p.phaseB - 1) / 2);
      runeMat.color.copy(col).multiplyScalar(brille + (p.phaseB - 1) * 0.3);
      coeur.rotation.y = t * 2;
      for (const l of lignes) l.scale.y = 0.8 + Math.sin(t * 6 + l.position.x * 3) * 0.2;
      chute = lerp(chute, p.pv <= 0 ? 1 : 0, Math.min(1, dt * 1.5));
      corps.rotation.x = -chute * 1.2;
      corps.position.y -= chute * 1.5;
    },
  };
}

/** Le mannequin du bac à sable : un poteau, de la paille, une cible. */
export function creerMannequin3d() {
  const racine = new THREE.Group();
  const bois = mat('#7a5531');
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.8, 8), bois); poteau.position.y = 0.9; poteau.castShadow = true;
  const sac = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.9, 12), mat('#c9a45a', { roughness: 1 })); sac.position.y = 1.15; sac.castShadow = true;
  const cible = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ color: '#d63a2a' })); cible.position.set(0, 1.2, 0.33);
  const blanc = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.15, 20), new THREE.MeshBasicMaterial({ color: '#f4ead2' })); blanc.position.set(0, 1.2, 0.335);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat('#d8b86c', { roughness: 1 })); tete.position.y = 1.78;
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), bois); barre.rotation.z = Math.PI / 2; barre.position.y = 1.45;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.12, 12), bois); pied.position.y = 0.06;
  racine.add(poteau, sac, cible, blanc, tete, barre, pied);
  let secoue = 0;
  return {
    racine, couleur: new THREE.Color('#ffd27a'),
    taper() { secoue = 1; },
    maj(p, m, dt, t) {
      racine.rotation.y = Math.atan2(p.fx, p.fy);
      secoue = Math.max(0, secoue - dt * 2.5);
      racine.rotation.z = Math.sin(t * 30) * secoue * 0.25;
      racine.rotation.x = p.pv <= 0 ? -1.3 : 0;
    },
  };
}

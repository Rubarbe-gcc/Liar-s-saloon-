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

/** Les poses des bras pour chaque signe des mains (rotation x, z de chaque épaule). */
const SIGNES = {
  paumes: [[-1.35, 0.62], [-1.35, -0.62]],
  triangle: [[-2.25, 0.55], [-2.25, -0.55]],
  coupe: [[-0.85, 0.4], [-0.85, -0.4]],
  poings: [[-1.55, 0.5], [-1.05, -0.42]],
  croix: [[-1.5, 0.95], [-1.5, -0.95]],
  gong: [[-1.7, 0.2], [-0.6, -0.9]],
  orbite: [[-1.2, 1.35], [-1.2, -1.35]],
  prisme: [[-2.0, 0.25], [-1.1, -0.25]],
};

function chapeau(type, c) {
  const g = new THREE.Group();
  const robe = mat(c.robe), acc = mat(c.accent, { emissive: c.accent, emissiveIntensity: 0.35 });
  if (type === 'pointu') {
    const bord = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 20), robe);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 16), robe);
    cone.position.y = 0.27;
    const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 12), robe);
    pointe.position.set(0.08, 0.62, -0.04); pointe.rotation.z = -0.6;
    const bande = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.25, 0.06, 16), acc);
    bande.position.y = 0.05;
    g.add(bord, cone, pointe, bande);
  } else if (type === 'capuche') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), robe);
    cap.position.set(0, -0.05, -0.04);
    const liseré = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), acc);
    liseré.position.set(0, -0.08, 0.13); liseré.rotation.x = 0.3;
    g.add(cap, liseré);
  } else if (type === 'diademe') {
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 24), acc);
    cercle.rotation.x = Math.PI / 2; cercle.position.y = 0.02;
    g.add(cercle);
    for (let i = -2; i <= 2; i++) {
      const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + (2 - Math.abs(i)) * 0.025), new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.4 }));
      p.scale.y = 2.2;
      p.position.set(Math.sin(i * 0.45) * 0.2, 0.08 + (2 - Math.abs(i)) * 0.03, Math.cos(i * 0.45) * 0.2);
      g.add(p);
    }
  } else if (type === 'large') {
    const bord = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.05, 22), robe);
    const haut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.3, 16), robe);
    haut.position.y = 0.16;
    const bande = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.07, 16), acc);
    bande.position.y = 0.05;
    g.add(bord, haut, bande);
  } else if (type === 'bandeau') {
    // Un bandeau de bronze, deux pans qui flottent derrière, et un petit gong frontal.
    const tour = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.035, 8, 24), acc);
    tour.rotation.x = Math.PI / 2; tour.position.y = -0.02;
    const gong = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 18), new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.25 }));
    gong.rotation.x = Math.PI / 2; gong.position.set(0, -0.02, 0.22);
    g.add(tour, gong);
    for (const s of [-1, 1]) {
      const pan = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.015), acc);
      pan.position.set(s * 0.06, -0.16, -0.24); pan.rotation.set(0.5, 0, s * 0.25);
      g.add(pan);
    }
  } else if (type === 'couronne') {
    // Une couronne de petites pierres qui tournent seules autour de la tête.
    const anneau = new THREE.Group();
    anneau.name = 'orbite';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045 + (i % 3) * 0.012, 0), new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.8, roughness: 0.4 }));
      p.position.set(Math.cos(a) * 0.32, 0.08 + Math.sin(a * 2) * 0.04, Math.sin(a) * 0.32);
      anneau.add(p);
    }
    const cheveux = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(c.cheveux || c.robe));
    cheveux.position.set(0, -0.06, -0.03);
    g.add(cheveux, anneau);
  } else if (type === 'prisme') {
    // Une crête de cristaux, comme des éclats de vitrail.
    const verre = new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 });
    const base = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 24), mat('#c9d4dc', { metalness: 0.7, roughness: 0.3 }));
    base.rotation.x = Math.PI / 2;
    g.add(base);
    for (let i = -3; i <= 3; i++) {
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), verre);
      cr.scale.set(0.6, 2.6 - Math.abs(i) * 0.45, 0.6);
      cr.position.set(Math.sin(i * 0.3) * 0.05, 0.12 + (3 - Math.abs(i)) * 0.03, Math.cos(i * 0.3) * 0.05 - i * 0.07);
      cr.rotation.x = i * 0.18;
      g.add(cr);
    }
  } else {
    const voile = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 18, 1, true), new THREE.MeshStandardMaterial({ color: c.robe, transparent: true, opacity: 0.85, side: THREE.DoubleSide, roughness: 0.6 }));
    voile.position.y = -0.22;
    const pique = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 10), acc);
    pique.position.y = 0.34;
    g.add(voile, pique);
  }
  return g;
}

/** Un sorcier. */
export function creerSorcier3d(s) {
  const c = s.couleurs;
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  racine.add(corps);
  const robe = mat(c.robe), peau = mat(c.peau, { roughness: 0.6 });
  const acc = mat(c.accent, { emissive: c.accent, emissiveIntensity: 0.5 });

  // La robe : un tour (lathe), évasée, avec une bordure lumineuse.
  const profil = [[0.001, 0], [0.48, 0], [0.42, 0.25], [0.32, 0.7], [0.27, 1.05], [0.22, 1.28], [0.001, 1.34]].map(([x, y]) => new THREE.Vector2(x, y));
  const jupe = new THREE.Mesh(new THREE.LatheGeometry(profil, 20), robe);
  jupe.castShadow = true;
  const bordure = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 28), acc);
  bordure.rotation.x = Math.PI / 2; bordure.position.y = 0.04;
  const ceinture = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 6, 24), acc);
  ceinture.rotation.x = Math.PI / 2; ceinture.position.y = 0.82;
  corps.add(jupe, bordure, ceinture);
  // Les épaules et le col.
  const epaules = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), robe);
  epaules.scale.set(1.25, 0.6, 0.85); epaules.position.y = 1.3; epaules.castShadow = true;
  corps.add(epaules);
  // La tête.
  const tete = new THREE.Group();
  tete.position.y = 1.58;
  const crane = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), peau);
  crane.castShadow = true;
  const cheveux = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(c.cheveux));
  cheveux.position.set(0, 0.02, -0.02); cheveux.rotation.x = -0.35;
  const yeux = new THREE.Group();
  for (const k of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: c.accent }));
    o.position.set(k * 0.07, 0.02, 0.165);
    yeux.add(o);
  }
  const ch = chapeau(s.chapeau, c);
  ch.position.y = 0.14;
  const orbiteTete = ch.getObjectByName('orbite');
  // Le sort capturé par Isaure, qui tourne autour d'elle (caché sinon).
  const orbe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }));
  const orbeHalo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  orbe.add(orbeHalo);
  orbe.visible = false;
  racine.add(orbe);
  tete.add(crane, cheveux, yeux, ch);
  corps.add(tete);
  // L'écharpe qui flotte derrière.
  const echarpe = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.9, 1, 6), new THREE.MeshStandardMaterial({ color: c.accent, side: THREE.DoubleSide, emissive: c.accent, emissiveIntensity: 0.25 }));
  echarpe.geometry.translate(0, -0.45, 0);
  echarpe.position.set(0, 1.4, -0.22);
  corps.add(echarpe);
  // Les bras : une épaule qui pivote, une manche, une main (qui s'allume).
  const bras = [];
  for (const k of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(k * 0.33, 1.32, 0);
    const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.55, 10), robe);
    manche.position.y = -0.27; manche.castShadow = true;
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), peau);
    main.position.y = -0.58;
    const lueur = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: c.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    lueur.position.y = -0.58;
    pivot.add(manche, main, lueur);
    corps.add(pivot);
    bras.push({ pivot, main, lueur, rx: 0, rz: k * 0.15 });
  }
  // La lueur au sol (et l'ombre douce).
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02;
  racine.add(ombre);
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 32), new THREE.MeshBasicMaterial({ color: c.accent, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  aura.rotation.x = -Math.PI / 2; aura.position.y = 0.03;
  racine.add(aura);
  // Les étoiles d'un sorcier sonné.
  const etoiles = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    e.position.set(Math.cos(i * 2.1) * 0.3, 0, Math.sin(i * 2.1) * 0.3);
    etoiles.add(e);
  }
  etoiles.position.y = 2.05;
  etoiles.visible = false;
  racine.add(etoiles);

  let ko = 0, angle = 0;
  return {
    racine, couleur: new THREE.Color(c.accent), mains: bras.map((b) => b.main),
    /** p : l'état du sorcier (moteur) ; m : le combat ; t : le temps (s). */
    maj(p, m, dt, t) {
      const cible = Math.atan2(p.fx, p.fy);
      let d = cible - angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      angle += d * Math.min(1, dt * 14);
      racine.rotation.y = angle;
      const v = Math.hypot(p.vx, p.vy);
      // La course : on penche dans le sens où l'on va.
      const avant = (p.vx * p.fx + p.vy * p.fy) / 8, cote = (p.vx * -p.fy + p.vy * p.fx) / 8;
      corps.rotation.x = lerp(corps.rotation.x, p.dashT > 0 ? avant * 0.9 : avant * 0.35, Math.min(1, dt * 10));
      corps.rotation.z = lerp(corps.rotation.z, -cote * 0.35, Math.min(1, dt * 10));
      corps.position.y = p.sol ? Math.abs(Math.sin(t * 11)) * Math.min(1, v / 6) * 0.06 + Math.sin(t * 2.2) * 0.015 : 0;
      corps.scale.set(1, p.dashT > 0 ? 0.92 : 1, p.dashT > 0 ? 1.15 : 1);
      echarpe.rotation.x = 0.35 + Math.min(1, v / 7) * 0.8 + Math.sin(t * 7) * 0.12 + (p.sol ? 0 : 0.5);
      // Les bras, selon ce qu'il fait.
      const a = p.action;
      let L = [0.1 + Math.sin(t * 11) * 0.3 * Math.min(1, v / 6), 0.18], R = [0.1 - Math.sin(t * 11) * 0.3 * Math.min(1, v / 6), -0.18];
      let lueur = p.eveil > 0 ? 0.5 + Math.sin(t * 12) * 0.2 : 0;
      if (!p.sol) { L = [-0.6, 0.7]; R = [-0.6, -0.7]; }
      if (a) {
        if (a.k === 'frappe') {
          const u = a.t / a.impact, frappe = u < 1 ? -0.4 * u : -1.6 + Math.min(1, (a.t - a.impact) / 8) * 1.4;
          const coup = u < 1 ? lerp(0.3, -0.4, u) : -1.6;
          if (a.n === 1) R = [u < 1 ? 0.5 * u : coup, -0.1];
          else if (a.n === 2) L = [u < 1 ? 0.5 * u : coup, 0.1];
          else { L = [frappe * 1.2, 0.35]; R = [frappe * 1.2, -0.35]; }
          lueur = Math.max(lueur, u >= 1 && a.t - a.impact < 6 ? 1 : 0.3);
          if (a.felure) lueur = 1;
        } else if (a.k === 'feu') { L = [-1.3, 0.45]; R = [-1.3, -0.45]; lueur = 0.4 + Math.min(1, a.t / 72) * 0.6; }
        else if (a.k === 'bouclier') { L = [-1.6, 0.25]; R = [-1.6, -0.25]; lueur = 0.6; }
        else if (a.k === 'lance') { const u = a.t / a.fin; R = [-1.7 + u * 0.8, -0.1]; lueur = 1 - u; }
        else if (a.k === 'signe') {
          const pose = SIGNES[s.territoire.signe] || SIGNES.paumes;
          L = pose[0]; R = pose[1];
          lueur = 0.6 + Math.sin(t * 20) * 0.4;
        }
      }
      if (orbiteTete) orbiteTete.rotation.y = t * 1.4;
      orbe.visible = !!p.orbite;
      if (p.orbite) {
        const coulOrbe = p.orbite.k === 'feu' ? '#ff8a2a' : p.orbite.k === 'givre' ? '#bff3ff' : '#c9b48a';
        orbe.material.color.set(coulOrbe); orbeHalo.material.color.set(coulOrbe);
        const a = t * 4.5;
        orbe.position.set(Math.cos(a) * 1.05, 1.25 + Math.sin(t * 3) * 0.15, Math.sin(a) * 1.05);
        orbe.rotation.set(t * 3, t * 2, 0);
        orbe.scale.setScalar(p.orbite.t < 60 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 14)) : 1);
      }
      // Pendant la cinématique du dôme, le lanceur garde son signe, les mains qui brûlent de lumière.
      const enDome = m.territoire && m.territoire.phase === 'dome' && m.territoire.e === p.e;
      if (enDome) { const pose = SIGNES[s.territoire.signe] || SIGNES.paumes; L = pose[0]; R = pose[1]; lueur = 0.75 + Math.sin(t * 9) * 0.25; }
      if (p.etourdi > 0 && !(a && a.k === 'signe') && !enDome) { L = [0.4, 0.5]; R = [0.4, -0.5]; }
      const k = Math.min(1, dt * 18);
      for (const [i, cible2] of [[0, L], [1, R]]) {
        const b = bras[i];
        b.rx = lerp(b.rx, cible2[0], k); b.rz = lerp(b.rz, cible2[1], k);
        b.pivot.rotation.set(b.rx, 0, b.rz);
        b.lueur.material.opacity = lerp(b.lueur.material.opacity, lueur, k);
      }
      // Sonné : la tête tourne, les étoiles aussi.
      etoiles.visible = p.etourdi > 0 && p.pv > 0;
      etoiles.rotation.y = t * 6;
      tete.rotation.z = p.etourdi > 0 ? Math.sin(t * 8) * 0.2 : 0;
      // Hors combat : à terre.
      ko = lerp(ko, p.pv <= 0 ? 1 : 0, Math.min(1, dt * 5));
      corps.rotation.x -= ko * 1.45;
      corps.position.y += ko * 0.25;
      aura.material.opacity = (p.eveil > 0 ? 0.75 : 0.22) + Math.sin(t * 5) * 0.08;
      aura.scale.setScalar(p.eveil > 0 ? 1.3 + Math.sin(t * 9) * 0.1 : 1);
      ombre.position.y = 0.02 - p.z; // l'ombre reste au sol
      ombre.scale.setScalar(Math.max(0.4, 1 - p.z * 0.15));
      aura.position.y = 0.03 - p.z;
      // Invisible un instant pendant l'esquive (le reste de l'effet est dans effets3d).
      racine.visible = !(p.iframe > 0 && p.dashT > 0 && Math.floor(t * 40) % 2 === 0);
    },
  };
}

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

export function creerBoss3d(b) {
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

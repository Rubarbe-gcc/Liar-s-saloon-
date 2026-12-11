/**
 * FIL DE LAME — l'arène 3D des combats : des combattants en 3D façon anime (matières « toon », contour noir),
 * un squelette (bassin, torse, tête, bras, jambes, sabre) qui passe d'une pose à l'autre, une caméra qui bouge,
 * des étincelles, des coups de lame lumineux et des ondes de choc. L'arène reste la même d'un plan à l'autre :
 * les combattants gardent leur place, le combat se suit comme en temps réel.
 *
 * creerArene(canvas) → { jouer(plan, { moment, scene }), pas(dt), cacher() }.
 * Plans compris : course, charge, frappe, impact, issue, choc, chute, pose (ceux du montage).
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { PERSOS, NOEUDS } from '../../../shared/fildelame/monde.js';
import { EFFETS } from './effets.js';
import { MOMENTS } from './decor.js';

const lerp = (a, b, t) => a + (b - a) * t;
const doux = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clair = (h) => { const c = new THREE.Color(h); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11; };

/* ---------------- Les poses (radians) ---------------- */
// Articulations : bassin, torse, cou, epG/epD (épaules), cdG/cdD (coudes), hG/hD (hanches), gG/gD (genoux), epee ; haut = hauteur du bassin.
const J = ['bassin', 'torse', 'cou', 'epG', 'cdG', 'epD', 'cdD', 'hG', 'gG', 'hD', 'gD', 'epee'];
const P = (o) => { const r = { haut: o.haut || 0 }; for (const k of J) r[k] = o[k] || [0, 0, 0]; return r; };
const POSES = {
  debout: P({ epG: [0.1, 0, 0.18], epD: [0.15, 0, -0.18], cdD: [-0.3, 0, 0], epee: [0.9, 0, 0] }),
  garde: P({ torse: [0.12, -0.35, 0], epD: [-0.95, 0, -0.25], cdD: [-0.55, 0, 0], epG: [-0.85, 0, 0.55], cdG: [-0.9, 0, 0], hG: [-0.45, 0, 0], gG: [0.55, 0, 0], hD: [0.35, 0, 0], gD: [0.35, 0, 0], haut: -0.12, epee: [0.45, 0, 0] }),
  arme: P({ torse: [-0.15, -0.2, 0], epD: [-2.7, 0, -0.2], cdD: [-0.4, 0, 0], epG: [-2.5, 0, 0.35], cdG: [-0.5, 0, 0], hG: [-0.5, 0, 0], gG: [0.6, 0, 0], hD: [0.3, 0, 0], gD: [0.3, 0, 0], haut: -0.1, epee: [0.6, 0, 0] }),
  elan: P({ torse: [0.5, -0.15, 0], cou: [-0.3, 0, 0], epD: [-1.55, 0, 0], epG: [0.7, 0, 0.45], cdG: [-0.4, 0, 0], hG: [-0.95, 0, 0], gG: [0.95, 0, 0], hD: [0.7, 0, 0], gD: [0.25, 0, 0], haut: -0.32 }),
  coupe: P({ torse: [0.6, 0.55, 0], cou: [-0.4, -0.3, 0], epD: [-1.0, 0, 0.9], cdD: [-0.2, 0, 0], epG: [0.5, 0, 0.6], hG: [-0.85, 0, 0], gG: [1.05, 0, 0], hD: [0.75, 0, 0], gD: [0.45, 0, 0], haut: -0.42, epee: [0.7, 0, 0] }),
  parade: P({ torse: [-0.05, -0.2, 0], epD: [-1.7, 0, -0.65], cdD: [-1.2, 0, 0], epG: [-1.55, 0, 0.85], cdG: [-1.35, 0, 0], hG: [-0.4, 0, 0], gG: [0.6, 0, 0], hD: [0.4, 0, 0], gD: [0.4, 0, 0], haut: -0.18, epee: [0, 0, 1.4] }),
  recul: P({ torse: [-0.55, 0.2, 0.15], cou: [-0.45, 0, 0], epD: [-0.7, 0, -1.0], epG: [-0.5, 0, 1.1], hG: [-0.7, 0, 0], gG: [0.35, 0, 0], hD: [0.25, 0, 0], gD: [0.2, 0, 0], haut: -0.08 }),
  saut: P({ torse: [0.3, 0, 0], epD: [-2.0, 0, -0.3], epG: [-0.6, 0, 0.8], hG: [-1.5, 0, 0], gG: [1.9, 0, 0], hD: [-1.0, 0, 0], gD: [1.7, 0, 0], haut: 0.15 }),
  course: P({ torse: [0.6, 0, 0], cou: [-0.4, 0, 0], epD: [1.0, 0, -0.25], cdD: [-0.2, 0, 0], epG: [-0.5, 0, 0.2], cdG: [-1.1, 0, 0], haut: -0.1, epee: [-0.3, 0, 0] }),
  griffe: P({ torse: [0.5, 0, 0], cou: [-0.35, 0, 0], epD: [-1.45, 0, -0.35], cdD: [-0.5, 0, 0], epG: [-1.45, 0, 0.35], cdG: [-0.5, 0, 0], hG: [-0.65, 0, 0], gG: [0.85, 0, 0], hD: [0.45, 0, 0], gD: [0.35, 0, 0], haut: -0.25 }),
  genou: P({ torse: [0.45, 0, 0], cou: [0.35, 0, 0], epD: [0.1, 0, -0.3], cdD: [-0.5, 0, 0], epG: [-0.5, 0, 0.3], cdG: [-0.6, 0, 0], hG: [-1.45, 0, 0], gG: [1.55, 0, 0], hD: [0.15, 0, 0], gD: [1.9, 0, 0], haut: -0.47, epee: [1.4, 0, 0] }),
  chute: P({ bassin: [-1.5, 0, 0], torse: [0.1, 0, 0], cou: [0.2, 0, 0], epD: [-2.4, 0, -0.6], epG: [-2.3, 0, 0.7], hG: [-0.2, 0, 0], gG: [0.3, 0, 0], hD: [0.1, 0, 0], gD: [0.5, 0, 0], haut: -0.8 }),
};
const POSE_2D = { debout: 'debout', garde: 'garde', elan: 'elan', saut: 'saut', coupe: 'coupe', chute: 'chute', course: 'course', griffe: 'griffe', 'a-genoux': 'genou' };
const copie = (p) => { const r = { haut: p.haut }; for (const k of J) r[k] = [...p[k]]; return r; };
function melange(a, b, t) { const r = { haut: lerp(a.haut, b.haut, t) }; for (const k of J) r[k] = [0, 1, 2].map((i) => lerp(a[k][i], b[k][i], t)); return r; }

/* ---------------- Les matières ---------------- */
let GRAD = null;
function degrade() {
  if (GRAD) return GRAD;
  const d = new Uint8Array([125, 125, 125, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  GRAD = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  return GRAD;
}
const CONTOUR = new THREE.MeshBasicMaterial({ color: 0x07070c, side: THREE.BackSide });
const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: degrade(), ...o });

/** Une pièce du corps avec son contour noir (une coque retournée un peu plus grande). */
function piece(geo, mat, parent, pos = [0, 0, 0], ep = 0.022) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); parent.add(m);
  geo.computeBoundingBox();
  const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
  const o = new THREE.Mesh(geo, CONTOUR);
  o.scale.set(1 + (2 * ep) / Math.max(s.x, 0.02), 1 + (2 * ep) / Math.max(s.y, 0.02), 1 + (2 * ep) / Math.max(s.z, 0.02));
  m.add(o);
  return m;
}
/** Un membre : une articulation (groupe) et un cylindre qui pend en dessous. */
function membre(parent, pos, long, r1, r2, mat) {
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  piece(new THREE.CylinderGeometry(r1, r2, long, 8), mat, g, [0, -long / 2, 0]);
  const bout = new THREE.Group(); bout.position.y = -long; g.add(bout);
  return [g, bout];
}

/* ---------------- Un combattant ---------------- */
function creerCombattant(cle) {
  const C = PERSOS[cle] || {}, v = C.visage || {};
  const peau = v.peau || '#e8c8a8', che = v.cheveux?.couleur || '#1a1a1a', coupe = v.cheveux?.coupe || 'court';
  const t = v.tenue || {}, acc = C.couleur || '#ffffff';
  const kimono = t.col || '#1b1f2e', haori = t.haori, hakama = new THREE.Color(kimono).multiplyScalar(0.6).getStyle();
  const mPeau = toon(peau), mChe = toon(che), mKim = toon(kimono), mHak = toon(hakama), mAcc = toon(acc);
  const mHaori = haori ? toon(haori, { side: THREE.DoubleSide }) : null;
  const racine = new THREE.Group();
  const corps = new THREE.Group(); racine.add(corps); corps.scale.setScalar(C.taille || 1);
  const bassin = new THREE.Group(); bassin.position.y = 0.95; corps.add(bassin);
  const torse = new THREE.Group(); bassin.add(torse);
  piece(new THREE.CylinderGeometry(0.21, 0.17, 0.58, 10), mKim, torse, [0, 0.3, 0]);
  piece(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 10), mAcc, torse, [0, 0.04, 0], 0.012);
  if (mHaori) piece(new THREE.CylinderGeometry(0.25, 0.36, 0.95, 10, 1, true, 0.35, Math.PI * 2 - 0.7), mHaori, torse, [0, 0.12, 0], 0.015);
  const cou = new THREE.Group(); cou.position.y = 0.6; torse.add(cou);
  piece(new THREE.SphereGeometry(0.155, 14, 12), mPeau, cou, [0, 0.15, 0]);
  const cal = piece(new THREE.SphereGeometry(0.172, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mChe, cou, [0, 0.17, -0.03]); cal.rotation.x = -0.35;
  // La coiffure.
  const meche = (r, h, pos, rot) => { const m = piece(new THREE.ConeGeometry(r, h, 6), mChe, cou, pos, 0.015); m.rotation.set(...rot); };
  if (coupe === 'queue' || coupe === 'long-attache') meche(0.07, 0.5, [0, 0.12, -0.22], [-2.4, 0, 0]);
  if (coupe === 'long' || coupe === 'carre') piece(new THREE.BoxGeometry(0.3, coupe === 'long' ? 0.5 : 0.25, 0.08), mChe, cou, [0, coupe === 'long' ? 0 : 0.1, -0.13], 0.015);
  if (coupe === 'herisse' || coupe === 'pics') for (let i = -2; i <= 2; i++) meche(0.05, 0.22, [i * 0.07, 0.3, -0.04], [-0.5, 0, -i * 0.35]);
  if (coupe === 'chignon') piece(new THREE.SphereGeometry(0.08, 10, 8), mChe, cou, [0, 0.33, -0.08], 0.015);
  if (coupe === 'couettes') { meche(0.06, 0.32, [-0.17, 0.12, -0.05], [0.3, 0, 2.6]); meche(0.06, 0.32, [0.17, 0.12, -0.05], [0.3, 0, -2.6]); }
  if (coupe === 'meches' || coupe === 'court' || coupe === 'attache') meche(0.05, 0.16, [0.05, 0.25, 0.1], [0.9, 0, 0.2]);
  // Les yeux : rouges et brillants pour un Défait.
  const mOeil = C.defait ? new THREE.MeshBasicMaterial({ color: v.yeux?.couleur || '#ff2040' }) : new THREE.MeshBasicMaterial({ color: 0x111111 });
  const mBlanc = new THREE.MeshBasicMaterial({ color: 0xffffff }), mIris = C.defait ? mOeil : new THREE.MeshBasicMaterial({ color: v.yeux?.couleur || '#4a3020' });
  for (const s of [-1, 1]) {
    // Des yeux d'anime : grands, un blanc, un iris, un reflet (une fente rouge pour un Défait).
    const blanc = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), C.defait ? new THREE.MeshBasicMaterial({ color: 0x220008 }) : mBlanc);
    blanc.scale.set(0.9, 1.25, 0.35); blanc.position.set(s * 0.062, 0.165, 0.138); cou.add(blanc);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mIris);
    iris.scale.set(C.defait ? 0.35 : 0.9, 1.2, 0.3); iris.position.set(s * 0.062, 0.16, 0.148); cou.add(iris);
    if (!C.defait) { const reflet = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), mBlanc); reflet.position.set(s * 0.062 + 0.01, 0.175, 0.156); cou.add(reflet); }
    const sourcil = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: che })); sourcil.position.set(s * 0.062, 0.222, 0.14); sourcil.rotation.z = s * -0.18; cou.add(sourcil);
  }
  // Les bras (manches du haori s'il y en a un), les mains.
  const mManche = mHaori || mKim;
  const [epG, cdG0] = membre(torse, [-0.27, 0.53, 0], 0.3, 0.07, 0.06, mManche);
  const [cdG, mainG] = membre(cdG0, [0, 0, 0], 0.27, 0.05, 0.04, mPeau);
  const [epD, cdD0] = membre(torse, [0.27, 0.53, 0], 0.3, 0.07, 0.06, mManche);
  const [cdD, mainD] = membre(cdD0, [0, 0, 0], 0.27, 0.05, 0.04, mPeau);
  for (const m of [mainG, mainD]) piece(new THREE.SphereGeometry(0.055, 8, 6), mPeau, m, [0, -0.02, 0], 0.015);
  // Les jambes (le hakama large).
  const [hG, gG0] = membre(bassin, [-0.11, 0, 0], 0.46, 0.13, 0.17, mHak);
  const [gG, piedG] = membre(gG0, [0, 0, 0], 0.44, 0.09, 0.07, mHak);
  const [hD, gD0] = membre(bassin, [0.11, 0, 0], 0.46, 0.13, 0.17, mHak);
  const [gD, piedD] = membre(gD0, [0, 0, 0], 0.44, 0.09, 0.07, mHak);
  for (const p of [piedG, piedD]) piece(new THREE.BoxGeometry(0.1, 0.06, 0.22), toon('#2a2018'), p, [0, -0.02, 0.05], 0.012);
  // Le sabre (ou les griffes d'un Défait).
  const epee = new THREE.Group(); mainD.add(epee);
  let lame = null;
  if (C.pouvoirs) {
    for (const m of [mainG, mainD]) for (let i = -1; i <= 1; i++) { const g = piece(new THREE.ConeGeometry(0.018, 0.2, 5), mAcc, m, [i * 0.035, -0.12, 0.03], 0.008); g.rotation.x = Math.PI; }
  } else {
    const n = NOEUDS[C.noeud];
    const lueur = new THREE.Color(n ? n.couleurs[1] : '#dfe8f0');
    const fer = clair(n?.couleurs[0] || '#ccc') < 0.15 ? '#141418' : '#dfe8f0';
    const g = new THREE.Group(); g.rotation.x = -Math.PI / 2; epee.add(g);
    piece(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), toon('#3a2a1a'), g, [0, 0.0, 0], 0.01);
    piece(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10), toon('#c9a56a'), g, [0, 0.13, 0], 0.008);
    lame = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.0, 0.012), new THREE.MeshToonMaterial({ color: fer, emissive: lueur, emissiveIntensity: 0.15, gradientMap: degrade() }));
    lame.position.y = 0.64; g.add(lame);
    const bord = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.0, 0.014), new THREE.MeshBasicMaterial({ color: lueur }));
    bord.position.set(0.024, 0, 0); lame.add(bord);
    piece(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 4), toon('#d62a3a'), g, [0.03, -0.05, 0], 0.005).rotation.z = 0.4;
  }
  // L'ombre au sol.
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.012; racine.add(ombre);
  return {
    cle, racine, corps, lame, ombre, couleurLame: lame ? lame.material.emissive.clone() : new THREE.Color(acc),
    j: { bassin, torse, cou, epG, cdG, epD, cdD, hG, gG, hD, gD, epee },
    x: 0, y: 0, dir: 1, cur: copie(POSES.garde), cles: null, parti: false,
  };
}
function appliquer(f, p, temps, cycle) {
  for (const k of J) f.j[k].rotation.set(p[k][0], p[k][1], p[k][2]);
  f.j.bassin.position.y = 0.95 + p.haut;
  if (cycle) {
    // Les jambes et les bras qui courent.
    const s = Math.sin(temps * 15), c = Math.cos(temps * 15);
    f.j.hG.rotation.x = s * 0.95 - 0.2; f.j.hD.rotation.x = -s * 0.95 - 0.2;
    f.j.gG.rotation.x = 0.7 + c * 0.6; f.j.gD.rotation.x = 0.7 - c * 0.6;
    f.j.epG.rotation.x = -s * 0.7 - 0.3;
    f.j.bassin.position.y += Math.abs(c) * 0.06;
  }
}

/* ---------------- Les particules ---------------- */
function rondTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function creerParticules(scene) {
  const N = 1600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vit = new Float32Array(N * 3), vie = new Float32Array(N), max = new Float32Array(N), grav = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.11, map: rondTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  let k = 0; const tmp = new THREE.Color();
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -99;
  return {
    emettre(x, y, z, n, couleurs, { vitesse = 3, haut = 1, vie: v = 0.8, gravite = 2, dx = 0, etale = 1 } = {}) {
      for (let i = 0; i < n; i++) {
        const p = k++ % N, a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * Math.PI;
        pos[p * 3] = x + (Math.random() - 0.5) * 0.2 * etale; pos[p * 3 + 1] = y + (Math.random() - 0.5) * 0.3 * etale; pos[p * 3 + 2] = z + (Math.random() - 0.5) * 0.2 * etale;
        const s = vitesse * (0.3 + Math.random() * 0.7);
        vit[p * 3] = Math.cos(a) * Math.cos(b) * s + dx; vit[p * 3 + 1] = Math.sin(b) * s * haut + haut * 0.5; vit[p * 3 + 2] = Math.sin(a) * Math.cos(b) * s * 0.6;
        tmp.set(couleurs[(Math.random() * couleurs.length) | 0]);
        col[p * 3] = tmp.r; col[p * 3 + 1] = tmp.g; col[p * 3 + 2] = tmp.b;
        vie[p] = max[p] = v * (0.5 + Math.random() * 0.7); grav[p] = gravite;
      }
    },
    pas(dt) {
      for (let i = 0; i < N; i++) {
        if (vie[i] <= 0) continue;
        vie[i] -= dt;
        if (vie[i] <= 0) { pos[i * 3 + 1] = -99; continue; }
        vit[i * 3 + 1] -= grav[i] * dt;
        pos[i * 3] += vit[i * 3] * dt; pos[i * 3 + 1] += vit[i * 3 + 1] * dt; pos[i * 3 + 2] += vit[i * 3 + 2] * dt;
        const f = Math.max(0, vie[i] / max[i]);
        col[i * 3] *= 0.985 + 0.015 * f; col[i * 3 + 1] *= 0.985 + 0.015 * f; col[i * 3 + 2] *= 0.985 + 0.015 * f;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
    vider() { vie.fill(0); for (let i = 0; i < N; i++) pos[i * 3 + 1] = -99; geo.attributes.position.needsUpdate = true; },
  };
}
const couleursEffet = (effet) => {
  const E = EFFETS[effet] || EFFETS.encre;
  const c = [...E.c, E.trait].filter((x) => clair(x) > 0.25);
  return c.length ? c : ['#ffffff', '#e8b52a'];
};

/* ---------------- L'arène ---------------- */
export function creerArene(canvas) {
  const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  rendu.setClearColor(0x000000, 0);
  rendu.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 80);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.6); scene.add(hemi);
  const soleil = new THREE.DirectionalLight(0xffffff, 1.6); soleil.position.set(-3, 6, 4); scene.add(soleil);
  const contre = new THREE.DirectionalLight(0xffffff, 1.2); contre.position.set(2, 3, -6); scene.add(contre);
  // Le sol : un disque qui s'efface sur les bords, pour se fondre dans le décor peint derrière.
  const cs = document.createElement('canvas'); cs.width = cs.height = 128;
  const gs = cs.getContext('2d'), rg = gs.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.55, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  gs.fillStyle = rg; gs.fillRect(0, 0, 128, 128);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(15, 40), new THREE.MeshBasicMaterial({ color: 0x334433, alphaMap: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }));
  sol.rotation.x = -Math.PI / 2; scene.add(sol);
  // Des cailloux et des herbes, pour sentir la vitesse quand la caméra bouge.
  const deco = new THREE.Group(); scene.add(deco);
  const parts = creerParticules(scene);
  const effetsTemp = [];   // arcs de lame, ondes de choc
  const combattants = new Map();
  let action = null, temps = 0, secousse = 0, sceneCourante = -1, momentCourant = '';
  const camPos = new THREE.Vector3(0, 1.4, 6), camVise = new THREE.Vector3(0, 1, 0);

  function regler(moment) {
    if (moment === momentCourant) return;
    momentCourant = moment;
    const M = MOMENTS[moment] || MOMENTS.jour;
    sol.material.color.set(M.sol);
    hemi.color.set(M.lumiere); hemi.groundColor.set(M.sol);
    soleil.color.set(M.lumiere); contre.color.set(M.lumiere);
    const nuit = moment === 'nuit';
    hemi.intensity = nuit ? 1.7 : 1.9; soleil.intensity = nuit ? 1.3 : 1.7; contre.intensity = nuit ? 1.6 : 1.0;
    deco.clear();
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 10;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + Math.random() * 0.12, 0), toon(new THREE.Color(M.sol).multiplyScalar(0.6 + Math.random() * 0.5)));
      m.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.6 - 1); deco.add(m);
    }
  }
  function combattant(cle) {
    let f = combattants.get(cle);
    if (!f) { f = creerCombattant(cle); combattants.set(cle, f); scene.add(f.racine); }
    return f;
  }
  /** Les combattants visibles : ceux du plan, et l'adversaire d'avant si le plan n'en montre qu'un. */
  function distribuer(cles) {
    const avant = [...combattants.values()].filter((f) => f.racine.visible && !f.parti).map((f) => f.cle);
    let actifs = [...new Set(cles.filter((c) => PERSOS[c] && !PERSOS[c].objet))];
    if (actifs.length === 1) { const autre = avant.find((c) => c !== actifs[0]); if (autre) actifs.push(autre); }
    actifs = actifs.slice(0, 2);
    const fs = actifs.map(combattant);
    for (const f of combattants.values()) if (!actifs.includes(f.cle)) f.racine.visible = false;
    for (const f of fs) {
      if (!f.place) {
        const autre = fs.find((g) => g !== f && g.place);
        f.x = autre ? autre.x + (autre.x > 0 ? -3.2 : 3.2) : (fs.indexOf(f) === 0 ? -1.6 : 1.6);
        f.y = 0; f.cur = copie(PERSOS[f.cle]?.pouvoirs ? POSES.griffe : POSES.garde); f.place = true;
      }
      f.racine.visible = true; f.parti = false; f.corps.visible = true;
    }
    return fs;
  }
  const visAVis = (a, b) => { if (!b) return; a.dir = Math.sign(b.x - a.x) || 1; b.dir = -a.dir; };
  function poseDe(f, nom) { return copie(POSES[nom === 'garde' && PERSOS[f.cle]?.pouvoirs ? 'griffe' : nom] || POSES.garde); }

  /* Les effets temporaires : arc de lame, onde au sol. */
  function arc(x, y, couleur, dir, sens = 1) {
    const g = new THREE.RingGeometry(1.05, 1.35, 40, 1, 0, Math.PI * 1.1);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 1, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, 0.2); m.rotation.z = sens > 0 ? -0.3 : Math.PI + 0.3; m.scale.x = dir;
    const coeur = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.24, 40, 1, 0, Math.PI * 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.add(coeur); scene.add(m);
    effetsTemp.push({ m, vie: 0.45, max: 0.45, grandit: 0.5 });
  }
  function onde(x, couleur) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 40), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, 0); scene.add(m);
    effetsTemp.push({ m, vie: 0.6, max: 0.6, grandit: 9 });
  }

  /** Démarre l'action d'un plan, pour sa durée d. */
  function jouer(p, { moment = 'jour', s = 0 } = {}) {
    regler(moment);
    if (s !== sceneCourante) { sceneCourante = s; for (const f of combattants.values()) { f.racine.visible = false; f.place = false; } parts.vider(); }
    const d = p.d;
    const k = p.k;
    let A, B, cles = [];
    if (k === 'course' || k === 'choc') cles = [...p.qui];
    else if (k === 'frappe') cles = [p.qui, p.cible];
    else if (k === 'impact' || k === 'issue') cles = [p.par, p.qui].filter(Boolean);
    else cles = [p.qui];
    const fs = distribuer(cles);
    // A : celui qui agit, B : l'autre.
    if (k === 'impact' || k === 'issue') { B = fs.find((f) => f.cle === p.qui); A = fs.find((f) => f !== B); }
    else { A = fs.find((f) => f.cle === cles[0]) || fs[0]; B = fs.find((f) => f !== A); }
    visAVis(A, B);
    const cle = (f, liste) => { f.cles = [{ t: 0, pose: copie(f.cur), x: f.x, y: f.y }, ...liste]; };
    for (const f of fs) cle(f, [{ t: 1, pose: copie(f.cur), x: f.x, y: f.y }]);
    const fx = couleursEffet(p.effet || NOEUDS[PERSOS[A?.cle]?.noeud]?.effet);
    const ev = [];   // événements datés (fraction du plan)
    let camCles;
    const mid = B ? (A.x + B.x) / 2 : A.x;
    const dirA = A.dir;
    if (A.lame) A.lame.material.emissiveIntensity = 0.15;
    switch (k) {
      case 'course': {
        if (B) { A.x = -5 * 1; B.x = 5; visAVis(A, B); }
        else A.x = -5;
        cle(A, [{ t: 1, pose: poseDe(A, 'course'), x: B ? -1.7 : 0, y: 0, cycle: true }]);
        if (B) cle(B, [{ t: 1, pose: poseDe(B, PERSOS[B.cle]?.pouvoirs ? 'griffe' : 'course'), x: 1.7, y: 0, cycle: !PERSOS[B.cle]?.pouvoirs }]);
        if (fs[2]) cle(fs[2], [{ t: 1, pose: poseDe(fs[2], 'course'), x: -2.6, y: 0, cycle: true }]);
        A.cles[0].x = A.x; if (B) B.cles[0].x = B.x;
        camCles = [{ t: 0, pos: [-3.5, 0.5, 4.2], vise: [-3, 1, 0] }, { t: 1, pos: [0, 0.8, 5.4], vise: [0, 1.1, 0] }];
        break;
      }
      case 'charge': {
        cle(A, [{ t: 0.4, pose: poseDe(A, 'garde'), x: A.x, y: 0 }, { t: 1, pose: { ...poseDe(A, 'garde'), haut: -0.22 }, x: A.x, y: 0 }]);
        if (A.lame) ev.push({ t: 0.3, f: () => { A.lame.material.emissiveIntensity = 1.6; } });
        ev.push({ t: 0, f: () => onde(A.x, fx[0]) });
        A.aura = { couleurs: fx, jusque: d };
        camCles = [{ t: 0, pos: [A.x + dirA * 2.4, 0.35, 1.9], vise: [A.x, 1.2, 0] }, { t: 1, pos: [A.x + dirA * 1.5, 0.45, 1.2], vise: [A.x, 1.3, 0] }];
        break;
      }
      case 'frappe': {
        const bx = B ? B.x : A.x + dirA * 3;
        cle(A, [
          { t: 0.22, pose: poseDe(A, PERSOS[A.cle]?.pouvoirs ? 'griffe' : 'arme'), x: A.x - dirA * 0.15, y: 0 },
          { t: 0.45, pose: poseDe(A, 'elan'), x: bx - dirA * 0.4, y: 0 },
          { t: 0.6, pose: poseDe(A, 'coupe'), x: bx + dirA * 1.5, y: 0 },
          { t: 1, pose: poseDe(A, 'coupe'), x: bx + dirA * 1.7, y: 0 },
        ]);
        if (A.lame) A.lame.material.emissiveIntensity = 1.8;
        ev.push({ t: 0.46, f: () => { arc(bx, 1.25, A.couleurLame, dirA); parts.emettre(bx, 1.2, 0, 70, fx, { vitesse: 4, dx: dirA * 3 }); secousse = 0.15; } });
        camCles = [{ t: 0, pos: [A.x - dirA * 0.6, 1.0, 4.3], vise: [A.x + dirA, 1.1, 0] }, { t: 0.45, pos: [bx, 1.2, 3.9], vise: [bx, 1.1, 0] }, { t: 1, pos: [bx + dirA * 1.2, 1.3, 4.6], vise: [bx + dirA * 0.8, 1.0, 0] }];
        break;
      }
      case 'impact': {
        const loin = A ? Math.sign(B.x - A.x) || 1 : 1;
        cle(B, [{ t: 0.25, pose: poseDe(B, 'recul'), x: B.x + loin * 0.35, y: 0.05 }, { t: 1, pose: poseDe(B, 'recul'), x: B.x + loin * 0.55, y: 0 }]);
        ev.push({ t: 0, f: () => { parts.emettre(B.x, 1.3, 0, 90, ['#ffffff', ...fx], { vitesse: 6, vie: 0.5 }); onde(B.x, '#ffffff'); secousse = 0.35; } });
        camCles = [{ t: 0, pos: [B.x - loin * 0.3, 1.3, 2.2], vise: [B.x, 1.3, 0] }, { t: 1, pos: [B.x - loin * 0.2, 1.35, 1.9], vise: [B.x, 1.3, 0] }];
        break;
      }
      case 'issue': {
        const loin = A ? Math.sign(B.x - A.x) || 1 : 1;
        const iss = p.issue;
        if (iss === 'touche') {
          cle(B, [{ t: 0.3, pose: poseDe(B, 'recul'), x: B.x + loin * 1.4, y: 0.4 }, { t: 0.6, pose: poseDe(B, 'genou'), x: B.x + loin * 2, y: 0 }, { t: 1, pose: poseDe(B, 'genou'), x: B.x + loin * 2.1, y: 0 }]);
          ev.push({ t: 0.55, f: () => { parts.emettre(B.x, 0.2, 0, 50, ['#9a8a7a', '#c8b8a0'], { vitesse: 2, haut: 0.6, gravite: 3 }); secousse = 0.2; } });
          camCles = [{ t: 0, pos: [B.x - loin * 2.5, 0.6, 3.6], vise: [B.x + loin, 0.9, 0] }, { t: 1, pos: [B.x + loin * 0.4, 0.5, 3.4], vise: [B.x + loin * 2, 0.7, 0] }];
        } else if (iss === 'pare') {
          if (A) { A.x = B.x - loin * 1.0; cle(A, [{ t: 0.2, pose: poseDe(A, 'coupe'), x: B.x - loin * 0.9, y: 0 }, { t: 1, pose: poseDe(A, 'garde'), x: B.x - loin * 1.6, y: 0 }]); A.cles[0].x = A.x; }
          cle(B, [{ t: 0.2, pose: poseDe(B, PERSOS[B.cle]?.pouvoirs ? 'griffe' : 'parade'), x: B.x, y: 0 }, { t: 1, pose: poseDe(B, 'garde'), x: B.x + loin * 0.6, y: 0 }]);
          ev.push({ t: 0.2, f: () => { parts.emettre(B.x - loin * 0.45, 1.5, 0, 110, ['#ffffff', '#fff1a0', '#ffc04a'], { vitesse: 7, vie: 0.45, gravite: 6 }); secousse = 0.25; } });
          camCles = [{ t: 0, pos: [B.x - loin * 0.45, 1.5, 2.4], vise: [B.x - loin * 0.45, 1.4, 0] }, { t: 1, pos: [B.x - loin * 0.45, 1.3, 3.6], vise: [B.x - loin * 0.45, 1.2, 0] }];
        } else if (iss === 'esquive') {
          cle(B, [{ t: 0.15, pose: poseDe(B, 'garde'), x: B.x, y: 0 }, { t: 0.5, pose: poseDe(B, 'saut'), x: B.x + loin * 1.4, y: 1.3 }, { t: 0.85, pose: poseDe(B, 'garde'), x: B.x + loin * 2.6, y: 0 }, { t: 1, pose: poseDe(B, 'garde'), x: B.x + loin * 2.6, y: 0 }]);
          ev.push({ t: 0.85, f: () => parts.emettre(B.x, 0.1, 0, 30, ['#cfc0a8'], { vitesse: 2, haut: 0.4 }) });
          camCles = [{ t: 0, pos: [B.x + loin * 0.5, 0.8, 4.6], vise: [B.x + loin, 1.4, 0] }, { t: 1, pos: [B.x + loin * 1.6, 1.0, 4.8], vise: [B.x + loin * 2.2, 1.1, 0] }];
        } else if (iss === 'coupe') {
          cle(B, [{ t: 0.3, pose: poseDe(B, 'recul'), x: B.x, y: 0 }, { t: 1, pose: poseDe(B, 'genou'), x: B.x, y: 0 }]);
          ev.push({ t: 0.35, f: () => { parts.emettre(B.x, 1.1, 0, 220, ['#ffffff', '#ff4a5a', ...fx], { vitesse: 2.5, haut: 1.6, vie: 1.4, gravite: -0.6, etale: 3 }); B.corps.visible = false; B.parti = true; } });
          camCles = [{ t: 0, pos: [B.x, 1.2, 3.2], vise: [B.x, 1.1, 0] }, { t: 1, pos: [B.x, 1.8, 4.6], vise: [B.x, 1.6, 0] }];
        } else {
          camCles = [{ t: 0, pos: [mid, 1.1, 5.2], vise: [mid, 1.0, 0] }, { t: 1, pos: [mid, 1.2, 5.6], vise: [mid, 1.0, 0] }];
        }
        break;
      }
      case 'choc': {
        const c = mid, ga = Math.sign(A.x - c) || -1;
        cle(A, [{ t: 0.3, pose: poseDe(A, 'elan'), x: c + ga * 0.55, y: 0 }, { t: 1, pose: poseDe(A, 'elan'), x: c + ga * 0.62, y: 0 }]);
        if (B) cle(B, [{ t: 0.3, pose: poseDe(B, 'elan'), x: c - ga * 0.55, y: 0 }, { t: 1, pose: poseDe(B, 'elan'), x: c - ga * 0.62, y: 0 }]);
        for (const f of fs) if (f.lame) f.lame.material.emissiveIntensity = 1.2;
        ev.push({ t: 0.3, f: () => { parts.emettre(c, 1.35, 0, 160, ['#ffffff', '#fff1a0', ...fx], { vitesse: 8, vie: 0.5, gravite: 5 }); onde(c, '#ffffff'); secousse = 0.4; } });
        ev.push({ t: 0.6, f: () => parts.emettre(c, 1.35, 0, 40, ['#ffffff', '#ffd76a'], { vitesse: 5, vie: 0.3 }) });
        camCles = [{ t: 0, pos: [c - 3.2, 1.0, 1.8], vise: [c, 1.3, 0] }, { t: 0.5, pos: [c, 0.9, 3.2], vise: [c, 1.3, 0] }, { t: 1, pos: [c + 3.0, 1.1, 1.9], vise: [c, 1.3, 0] }];
        break;
      }
      case 'chute': {
        cle(A, [{ t: 0.45, pose: poseDe(A, 'chute'), x: A.x + -dirA * 0.4, y: 0 }, { t: 1, pose: poseDe(A, 'chute'), x: A.x + -dirA * 0.45, y: 0 }]);
        ev.push({ t: 0.42, f: () => { parts.emettre(A.x, 0.1, 0, 60, ['#9a8a7a', '#c8b8a0'], { vitesse: 2.2, haut: 0.5, gravite: 3 }); secousse = 0.25; } });
        camCles = [{ t: 0, pos: [A.x + 1.5, 1.6, 3.2], vise: [A.x, 0.8, 0] }, { t: 1, pos: [A.x + 1.0, 1.0, 2.6], vise: [A.x, 0.35, 0] }];
        break;
      }
      case 'pose': default: {
        const nom = POSE_2D[p.p] || 'garde';
        cle(A, [{ t: 0.3, pose: poseDe(A, nom), x: A.x, y: nom === 'saut' ? 0.8 : 0 }, { t: 1, pose: poseDe(A, nom), x: A.x, y: nom === 'saut' ? 0.9 : 0, cycle: nom === 'course' }]);
        if (nom !== 'debout' && A.lame) A.lame.material.emissiveIntensity = 0.8;
        camCles = [{ t: 0, pos: [A.x + 2.6, 0.7, 3.4], vise: [A.x, 1.2, 0] }, { t: 1, pos: [A.x - 0.6, 0.9, 3.8], vise: [A.x, 1.2, 0] }];
        break;
      }
    }
    action = { d, ev, camCles, fs };
    temps = 0;
    pas(0);
  }

  function interp(cles, t, champ) {
    let i = 0;
    while (i < cles.length - 2 && t > cles[i + 1].t) i++;
    const a = cles[i], b = cles[i + 1] || a;
    const u = b.t > a.t ? doux(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))) : 1;
    return [a, b, u];
  }

  function pas(dt) {
    temps += dt;
    if (action) {
      const t = Math.min(1, temps / action.d);
      for (const e of action.ev) if (!e.fait && t >= e.t) { e.fait = true; e.f(); }
      for (const f of action.fs) {
        if (!f.cles) continue;
        const [a, b, u] = interp(f.cles, t);
        f.cur = melange(a.pose, b.pose, u);
        f.x = lerp(a.x, b.x, u); f.y = lerp(a.y, b.y, u) + (b.y > 0.5 ? Math.sin(u * Math.PI) * 0.2 : 0);
        appliquer(f, f.cur, temps, b.cycle);
        f.racine.position.set(f.x, f.y, 0);
        f.racine.rotation.y = f.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        f.ombre.position.y = 0.012 - f.y; f.ombre.material.opacity = 0.4 / (1 + f.y * 2);
        if (f.aura && temps < f.aura.jusque && Math.random() < dt * 60) parts.emettre(f.x, 0.4 + Math.random() * 1.4, 0, 3, f.aura.couleurs, { vitesse: 0.8, haut: 1.5, vie: 0.7, gravite: -1.5, etale: 2.5 });
        if (f.aura && temps >= f.aura.jusque) f.aura = null;
        if (b.cycle && Math.random() < dt * 12) parts.emettre(f.x, 0.05, 0, 2, ['#bfae98'], { vitesse: 0.8, haut: 0.4, vie: 0.5 });
      }
      const [ca, cb, cu] = interp(action.camCles, t);
      camPos.set(...ca.pos.map((v, i) => lerp(v, cb.pos[i], cu)));
      camVise.set(...ca.vise.map((v, i) => lerp(v, cb.vise[i], cu)));
    }
    parts.pas(dt);
    for (let i = effetsTemp.length - 1; i >= 0; i--) {
      const e = effetsTemp[i]; e.vie -= dt;
      const f = Math.max(0, e.vie / e.max);
      e.m.material.opacity = f; e.m.scale.multiplyScalar(1 + e.grandit * dt);
      if (e.m.children[0]) e.m.children[0].material.opacity = f;
      if (e.vie <= 0) { scene.remove(e.m); e.m.geometry.dispose(); effetsTemp.splice(i, 1); }
    }
    secousse = Math.max(0, secousse - dt);
    const sx = secousse > 0 ? (Math.random() - 0.5) * secousse * 0.6 : 0, sy = secousse > 0 ? (Math.random() - 0.5) * secousse * 0.6 : 0;
    cam.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
    cam.lookAt(camVise);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (canvas.width !== Math.floor(w * rendu.getPixelRatio()) || canvas.height !== Math.floor(h * rendu.getPixelRatio()))) {
      rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    rendu.render(scene, cam);
  }

  return { jouer, pas, cacher: () => { action = null; } };
}

/**
 * VESTIAIRE — les joueurs en 3D façon film d'animation (même squelette que joueurs3d.js de PLEIN STADE,
 * donc mêmes poses) : corps arrondis, ombrage en aplats (toon), contour noir, grands yeux,
 * et pour les personnages de la série la tête de leur visage dessiné (peau, coiffure, couleur des cheveux et des yeux).
 * Le maillot : le motif du club, le nom et le numéro dans le dos, le numéro devant.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { poseNeutre, hacher } from '../../plein-stade/commun/trois/joueurs3d.js';
import { nuance } from '../../plein-stade/commun/ecusson.js';

const PEAUX = ['#f3cfb1', '#e4b18c', '#c98d62', '#a36b44', '#7a4d2e', '#f0c2a0'];
const CHEVEUX = ['#1a120d', '#3a2414', '#5e3b1e', '#b8864a', '#2b2b2b', '#7c2f16', '#0d0d0d'];
const COIFFES = ['court', 'rase', 'boucles', 'pics', 'meche', 'court'];
const YEUX = ['#4a3020', '#2a4a7a', '#3c6b3c', '#5a3a1a', '#222222'];
const CHAUSSURES = ['#111111', '#f4f4f4', '#ff3d6e', '#2fd7ff', '#ffd23f'];

/* L'ombrage en aplats : trois tons. */
let DEGRADE = null;
function degrade() {
  if (DEGRADE) return DEGRADE;
  const d = new Uint8Array([90, 170, 255]);
  DEGRADE = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  DEGRADE.minFilter = DEGRADE.magFilter = THREE.NearestFilter;
  DEGRADE.needsUpdate = true;
  return DEGRADE;
}
const MATS = new Map();
const toon = (c) => { if (!MATS.has(c)) MATS.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap: degrade() })); return MATS.get(c); };
const plat = (c) => { const k = `p${c}`; if (!MATS.has(k)) MATS.set(k, new THREE.MeshBasicMaterial({ color: c })); return MATS.get(k); };

/* Le contour : la même forme, gonflée le long des normales, vue de dos, en noir. */
let CONTOUR = null;
function contour() {
  if (CONTOUR) return CONTOUR;
  CONTOUR = new THREE.ShaderMaterial({
    uniforms: { e: { value: 0.011 } },
    vertexShader: 'uniform float e; void main(){ vec3 p = position + normalize(normal) * e; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.05, 0.05, 0.07, 1.0); }',
    side: THREE.BackSide,
  });
  return CONTOUR;
}

/* Les formes, partagées. */
const GEO = {};
function geo() {
  if (GEO.buste) return GEO;
  const caps = (r, l, dy) => { const g = new THREE.CapsuleGeometry(r, l, 5, 12); g.translate(0, dy, 0); return g; };
  // Le buste : un cylindre ovale ; la couture est sur le côté (dos au quart, devant aux trois quarts de la texture).
  GEO.buste = new THREE.CylinderGeometry(0.215, 0.185, 0.56, 24, 1, false, Math.PI / 2);
  GEO.buste.scale(1, 1, 0.64); GEO.buste.translate(0, 0.3, 0);
  GEO.epaule = new THREE.SphereGeometry(0.085, 14, 10);
  GEO.cou = new THREE.CylinderGeometry(0.055, 0.062, 0.14, 12); GEO.cou.translate(0, 0.63, 0);
  GEO.short = new THREE.CylinderGeometry(0.2, 0.225, 0.25, 20); GEO.short.scale(1, 1, 0.66); GEO.short.translate(0, -0.035, 0);
  GEO.bras = caps(0.066, 0.2, -0.15);
  GEO.avantBras = caps(0.054, 0.2, -0.14);
  GEO.main = new THREE.SphereGeometry(0.06, 12, 9); GEO.main.translate(0, -0.3, 0.01);
  GEO.cuisse = caps(0.088, 0.26, -0.21);
  GEO.tibia = caps(0.068, 0.27, -0.19);
  GEO.pied = new THREE.CapsuleGeometry(0.056, 0.15, 4, 10); GEO.pied.rotateX(Math.PI / 2); GEO.pied.scale(1, 0.85, 1); GEO.pied.translate(0, -0.37, 0.055);
  GEO.tete = new THREE.SphereGeometry(0.172, 28, 20); GEO.tete.scale(1, 1.08, 1.02);
  GEO.oreille = new THREE.SphereGeometry(0.035, 10, 8); GEO.oreille.scale(0.6, 1, 0.8);
  GEO.calotte = new THREE.SphereGeometry(0.188, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
  GEO.pic = new THREE.ConeGeometry(0.06, 0.2, 7); GEO.pic.translate(0, 0.1, 0);
  GEO.picFin = new THREE.ConeGeometry(0.04, 0.14, 6); GEO.picFin.translate(0, 0.07, 0);
  GEO.boucle = new THREE.SphereGeometry(0.06, 10, 8);
  GEO.nuque = new THREE.CapsuleGeometry(0.13, 0.2, 4, 12); GEO.nuque.scale(1.15, 1, 0.6);
  GEO.blanc = new THREE.CircleGeometry(0.036, 20);
  GEO.iris = new THREE.CircleGeometry(0.024, 18);
  GEO.pupille = new THREE.CircleGeometry(0.011, 12);
  GEO.reflet = new THREE.CircleGeometry(0.0075, 10);
  GEO.sourcil = new THREE.BoxGeometry(0.058, 0.013, 0.012);
  GEO.bouche = new THREE.BoxGeometry(0.042, 0.007, 0.006);
  return GEO;
}

/** Le maillot : une seule texture qui fait le tour (dos à gauche, devant à droite). */
function maillot(kit, numero, nom, gardien) {
  const fond = gardien || kit.fond;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = fond; g.fillRect(0, 0, 512, 256);
  if (!gardien) {
    g.fillStyle = kit.motifC;
    if (kit.motif === 'rayures') for (let x = 12; x < 512; x += 64) g.fillRect(x, 0, 30, 256);
    if (kit.motif === 'cerceaux') for (const y of [36, 116, 196]) g.fillRect(0, y, 512, 34);
    if (kit.motif === 'demi') g.fillRect(256, 0, 256, 256);
    if (kit.motif === 'bande') { g.beginPath(); g.moveTo(256, 40); g.lineTo(512, 170); g.lineTo(512, 220); g.lineTo(256, 90); g.fill(); }
    if (kit.motif === 'chevron') { g.beginPath(); g.moveTo(300, 60); g.lineTo(384, 120); g.lineTo(468, 60); g.lineTo(468, 90); g.lineTo(384, 150); g.lineTo(300, 90); g.fill(); }
  } else { g.fillStyle = nuance(fond, -0.35); g.fillRect(0, 0, 512, 30); }
  // Le col et les bords des manches.
  g.fillStyle = nuance(fond, -0.45);
  g.fillRect(0, 0, 512, 10);
  const ncoul = gardien ? '#111111' : kit.num, bord = nuance(fond, -0.55);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // Le dos : le nom en arc et le numéro.
  const n = nom.split(' ').slice(-1)[0].toUpperCase().slice(0, 11);
  g.font = `900 ${n.length > 8 ? 26 : 32}px "Arial Black", Impact, sans-serif`;
  g.lineWidth = 6; g.strokeStyle = bord; g.strokeText(n, 128, 62);
  g.fillStyle = ncoul; g.fillText(n, 128, 62);
  g.font = '900 118px "Arial Black", Impact, sans-serif';
  g.lineWidth = 12; g.strokeText(String(numero), 128, 160);
  g.fillText(String(numero), 128, 160);
  // Le devant : le numéro sur le cœur.
  g.font = '900 44px "Arial Black", Impact, sans-serif';
  g.lineWidth = 6; g.strokeText(String(numero), 420, 86);
  g.fillText(String(numero), 420, 86);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.MeshToonMaterial({ map: t, gradientMap: degrade() });
}

const FORME_YEUX = { vif: 0.78, fin: 0.5, fatigue: 0.55, rond: 0.95, lunettes: 0.8 };

/**
 * Un joueur. look (facultatif) : { peau, cheveux, coiffure, yeux, accent } (les PERSOS de la série).
 * Rend la même figure que creerJoueur de PLEIN STADE.
 */
export function creerJoueurAnime({ kit, numero, nom, gardien = null, look = null }) {
  const G = geo();
  const h = hacher(nom);
  const L = {
    peau: look?.peau || PEAUX[h % PEAUX.length],
    cheveux: look?.cheveux || CHEVEUX[(h >>> 4) % CHEVEUX.length],
    coiffure: look?.coiffure || COIFFES[(h >>> 8) % COIFFES.length],
    forme: FORME_YEUX[look?.yeux] ?? 0.78,
    iris: look?.accent ? nuance(look.accent, -0.15) : YEUX[(h >>> 10) % YEUX.length],
  };
  const peau = toon(L.peau), cheveux = toon(L.cheveux);
  const manche = toon(gardien || kit.fond);
  const short = toon(gardien ? nuance(gardien, -0.5) : kit.short);
  const bas = toon(gardien ? nuance(gardien, -0.2) : kit.bas);
  const chaussure = toon(CHAUSSURES[(h >>> 12) % CHAUSSURES.length]);
  const gants = gardien ? toon('#f4f4f4') : peau;
  const C = contour();
  const piece = (parent, g, m, { trait = true, x = 0, y = 0, z = 0 } = {}) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true;
    if (trait) o.add(new THREE.Mesh(g, C));
    parent.add(o); return o;
  };

  const racine = new THREE.Group(), corps = new THREE.Group();
  racine.add(corps);
  const bassin = new THREE.Group(); bassin.position.y = 0.92; corps.add(bassin);
  const torse = new THREE.Group(); bassin.add(torse);
  piece(torse, G.buste, maillot(kit, numero, nom, gardien));
  piece(torse, G.cou, peau);

  // La tête.
  const tete = new THREE.Group(); tete.position.y = 0.82; torse.add(tete);
  piece(tete, G.tete, peau);
  for (const s of [-1, 1]) piece(tete, G.oreille, peau, { x: s * 0.172, y: -0.01, z: -0.005 });
  // Les yeux : grands, le blanc, l'iris de couleur, la pupille, le reflet.
  for (const s of [-1, 1]) {
    const oeil = new THREE.Group();
    oeil.position.set(s * 0.064, -0.002, 0.166); oeil.rotation.y = s * 0.38; oeil.scale.set(1, L.forme, 1);
    const blanc = new THREE.Mesh(G.blanc, plat('#fdfdfd')); oeil.add(blanc);
    const iris = new THREE.Mesh(G.iris, plat(L.iris)); iris.position.set(-s * 0.003, -0.002, 0.001); oeil.add(iris);
    const pup = new THREE.Mesh(G.pupille, plat('#0b0b0b')); pup.position.set(-s * 0.003, -0.002, 0.002); oeil.add(pup);
    const ref = new THREE.Mesh(G.reflet, plat('#ffffff')); ref.position.set(-s * 0.003 + 0.008, 0.008, 0.003); oeil.add(ref);
    const paupiere = new THREE.Mesh(G.sourcil, plat('#141414')); paupiere.scale.set(0.75, 0.9, 1); paupiere.position.set(0, 0.034, 0.002); oeil.add(paupiere);
    tete.add(oeil);
    const sourcil = new THREE.Mesh(G.sourcil, toon(nuance(L.cheveux, -0.1)));
    sourcil.position.set(s * 0.066, 0.058, 0.162); sourcil.rotation.set(0, s * 0.38, s * (L.forme < 0.6 ? 0.28 : 0.08));
    tete.add(sourcil);
  }
  const bouche = new THREE.Mesh(G.bouche, plat(nuance(L.peau, -0.5))); bouche.position.set(0, -0.09, 0.168); tete.add(bouche);

  // Les cheveux.
  const ch = (g, x, y, z, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const o = piece(tete, g, cheveux, { x, y, z }); o.rotation.set(rx, 0, rz); o.scale.set(sx, sy, sz); return o;
  };
  const coif = L.coiffure;
  if (coif !== 'chauve') ch(G.calotte, 0, 0.02, -0.012, -0.12, 0, coif === 'rase' ? 0.97 : 1.02, coif === 'rase' ? 0.95 : 1.05, coif === 'rase' ? 0.97 : 1.04);
  if (coif === 'meche') {
    // Une frange en mèches qui tombent sur le front, une plus longue sur l'œil.
    for (const [x, l] of [[-0.11, 0.8], [-0.05, 1], [0.02, 1.25], [0.085, 0.9]]) ch(G.pic, x, 0.13, 0.12, 2.55, x * 2, 0.75, l, 0.6);
    for (const [x, rz] of [[-0.12, 0.9], [0, 0.1], [0.12, -0.9]]) ch(G.pic, x, 0.14, -0.1, -0.9, rz, 0.9, 0.8, 0.9);
  } else if (coif === 'pics') {
    // Des pics dans tous les sens.
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; ch(G.pic, Math.sin(a) * 0.1, 0.13, Math.cos(a) * 0.08 - 0.03, Math.cos(a) * 0.9 - 0.2, -Math.sin(a) * 0.9, 1, 1.15, 1); }
    ch(G.pic, 0, 0.17, -0.02, -0.15, 0, 1.1, 1.2, 1.1);
    for (const x of [-0.07, 0, 0.07]) ch(G.picFin, x, 0.12, 0.13, 2.6, x * 3, 1, 1, 1);
  } else if (coif === 'boucles') {
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = k % 2 ? 0.15 : 0.12; ch(G.boucle, Math.sin(a) * r, 0.11 + (k % 3) * 0.03, Math.cos(a) * r - 0.02); }
    ch(G.boucle, 0, 0.19, 0, 0, 0, 1.6, 1.1, 1.6);
  } else if (coif === 'court') {
    for (const x of [-0.07, 0, 0.07]) ch(G.picFin, x, 0.13, 0.12, 2.3, x * 2.5, 1, 0.8, 1);
  } else if (coif === 'longs') {
    ch(G.nuque, 0, -0.08, -0.1);
    for (const s of [-1, 1]) ch(G.pic, s * 0.15, -0.02, 0.04, Math.PI, s * -0.12, 0.8, 1.3, 0.7);
    for (const x of [-0.08, 0.06]) ch(G.pic, x, 0.13, 0.12, 2.6, x * 2, 0.8, 1.1, 0.6);
  } else if (coif === 'queue') {
    ch(G.boucle, 0, 0.06, -0.2, 0, 0, 1.2, 1.2, 1.2);
  }

  // Les bras.
  const bras = (s) => {
    const ep = new THREE.Group(); ep.position.set(s * 0.25, 0.53, 0); torse.add(ep);
    piece(ep, G.epaule, manche, { y: 0.01 });
    piece(ep, G.bras, manche);
    const coude = new THREE.Group(); coude.position.y = -0.31; ep.add(coude);
    piece(coude, G.avantBras, gardien ? manche : peau);
    piece(coude, G.main, gants);
    return { ep, coude };
  };
  const jambe = (s) => {
    const hanche = new THREE.Group(); hanche.position.set(s * 0.11, -0.08, 0); bassin.add(hanche);
    piece(hanche, G.cuisse, peau);
    const genou = new THREE.Group(); genou.position.y = -0.42; hanche.add(genou);
    piece(genou, G.tibia, bas);
    piece(genou, G.pied, chaussure);
    return { hanche, genou };
  };
  piece(bassin, G.short, short);
  const A = bras(1), B = bras(-1), JA = jambe(1), JB = jambe(-1);
  racine.traverse((o) => { if (o.isMesh && o.material === C) o.castShadow = false; });
  // Proportions d'anime : plus grand et plus fin, la tête plus petite (environ 1/7 de la taille).
  corps.scale.set(0.9, 1.1, 0.9);
  tete.scale.set(0.8 / 0.9, 0.8 / 1.1, 0.8 / 0.9);
  return { racine, corps, bassin, torse, tete, A, B, JA, JB, actuel: poseNeutre(), phase: (h % 100) / 16 };
}

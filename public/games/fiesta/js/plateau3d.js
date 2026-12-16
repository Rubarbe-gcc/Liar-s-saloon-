/**
 * FIESTA — le plateau en 3D (Three.js) : un chemin de cases dans un décor
 * (une carte par décor, `CARTES` de partie.js), des pions qui sautent de case
 * en case, l'étoile qui tourne au-dessus de sa case, une caméra qui suit le
 * joueur qui joue.
 *
 * Même interface que le plateau en 2D (plateau.js) : dessiner, placerPion,
 * sauterPion, marquerActif, viserCase, placerEtoile. Sans WebGL, c'est le
 * plateau en 2D qui s'affiche.
 *
 * Tout est construit par le code (formes simples, couleurs franches) : aucun
 * modèle ni image extérieurs. Les décors : decors3d.js.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { CASES, PRIX_ETOILE, CARTES, construirePlateau, reseau } from '../../../shared/fiesta/partie.js';
import * as P2 from './plateau.js';
import { DECORS } from './decors3d.js';
import { figurine } from './jeux/scene3d.js';

const $ = (id) => document.getElementById(id);
const COULEUR_CASE = { depart: 0xffffff, bleue: 0x3f8cff, rouge: 0xff4d5e, chance: 0x3ecf6e, objet: 0xff7ab8, boutique: 0xffc83d, orage: 0x6a4c93 };
const DECALAGES = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]];

let R = null;            // le rendu en cours
let sans3D = false;      // WebGL indisponible : le plateau en 2D

/* ------------------------------------------------------------------ */
/* Les textures dessinées (le dessus des cases, les têtes des pions)    */
/* ------------------------------------------------------------------ */

function toile(taille, dessin) {
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  dessin(c.getContext('2d'), taille);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const cacheDessus = new Map();
function dessusCase(type) {
  if (cacheDessus.has(type)) return cacheDessus.get(type);
  const t = toile(128, (g, s) => {
    const c = `#${COULEUR_CASE[type].toString(16).padStart(6, '0')}`;
    const grad = g.createRadialGradient(s * 0.38, s * 0.32, 4, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.25, c);
    grad.addColorStop(1, c);
    g.fillStyle = grad;
    g.beginPath(); g.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); g.fill();
    g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,.85)';
    g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 6, 0, Math.PI * 2); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const glyphe = CASES[type]?.glyphe || (type === 'bleue' ? '+3' : type === 'rouge' ? '−3' : '');
    if (type === 'bleue' || type === 'rouge') { g.font = 'bold 46px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.95)'; }
    else g.font = '58px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    g.fillText(glyphe, s / 2, s / 2 + 3);
  });
  cacheDessus.set(type, t);
  return t;
}

function texteEmoji(texte, taille = 128) {
  return toile(taille, (g, s) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${Math.round(s * 0.78)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    g.fillText(texte, s / 2, s / 2 + s * 0.06);
  });
}

/* ------------------------------------------------------------------ */
/* La construction                                                      */
/* ------------------------------------------------------------------ */

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** Les positions des cases : le réseau de la carte (une boucle et ses raccourcis). */
function parcours(decor, g) {
  return g.xy.map(([x, z]) => new THREE.Vector3(x, decor.hauteur ? decor.hauteur(x, z) : 0, z));
}

/** Une étiquette dessinée (texte sur une bulle), toujours face à la caméra. */
function etiquette(texte, fond = '#1b0f3a', large = 1) {
  const c = document.createElement('canvas');
  c.width = 512 * large; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = fond; g.strokeStyle = '#ffffff'; g.lineWidth = 8;
  g.beginPath(); g.roundRect(6, 6, c.width - 12, 116, 52); g.fill(); g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 58px system-ui, "Segoe UI Emoji", sans-serif';
  g.fillText(texte, c.width / 2, 68, c.width - 40);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(4 * large, 1, 1);
  sp.renderOrder = 10;
  return sp;
}

function construire(p, hote) {
  const decor = DECORS[p.carte] || DECORS.prairie;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'plateau3d';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);

  // La lumière : le ciel, et un soleil qui fait des ombres.
  scene.add(new THREE.HemisphereLight(decor.ciel, decor.sol, decor.nuit ? 1.15 : 1.0));
  const soleil = new THREE.DirectionalLight(decor.soleil || 0xfff1d6, decor.nuit ? 1.1 : 1.7);
  soleil.position.set(-18, 30, 14);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 90 });
  soleil.shadow.bias = -0.0006;
  scene.add(soleil);
  scene.background = new THREE.Color(decor.fond);
  scene.fog = new THREE.Fog(decor.fond, 55, 120);

  const g = reseau(p);
  const cases = parcours(decor, g);
  const monde = new THREE.Group();
  scene.add(monde);
  // Le décor (sol, arbres, bâtiments…), qui évite le chemin.
  const anime = decor.construire(monde, { THREE, cases, graine: p.carte });

  // Le chemin : des dalles entre les cases, avec des flèches dans le sens de la marche.
  const matChemin = new THREE.MeshStandardMaterial({ color: decor.chemin3d || 0xf2d9a0, roughness: 0.95 });
  const matFleche = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.75 });
  let nDalle = 0;
  const liens = [];
  g.suiv.forEach((ss, i) => ss.forEach((x) => liens.push([i, x])));
  liens.forEach(([i, x]) => {
    const a = cases[i], b = cases[x];
    const long = a.distanceTo(b);
    const dalle = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, long + 0.2), matChemin);
    dalle.position.copy(a).add(b).multiplyScalar(0.5);
    dalle.position.y -= 0.02;
    dalle.lookAt(b.x, dalle.position.y, b.z);
    dalle.receiveShadow = true;
    monde.add(dalle);
    if (nDalle++ % 3 === 1 || g.suiv[i].length > 1) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 3), matFleche);
      f.position.copy(dalle.position); f.position.y += 0.1;
      f.lookAt(b.x, f.position.y, b.z);
      f.rotateX(Math.PI / 2);
      monde.add(f);
    }
  });

  // Un poteau indicateur à chaque carrefour.
  const bois = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
  const planche = new THREE.MeshStandardMaterial({ color: 0xe8c48a, roughness: 0.8 });
  g.suiv.forEach((ss, c) => {
    if (ss.length < 2) return;
    const a = cases[c];
    const avant = cases[g.suiv[c][0]].clone().sub(a).normalize();
    const cote = new THREE.Vector3(-avant.z, 0, avant.x);
    const pied = a.clone().addScaledVector(cote, 1.7);
    const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.2, 8), bois);
    poteau.position.copy(pied).setY(a.y + 1.1); poteau.castShadow = true;
    monde.add(poteau);
    ss.forEach((x, k) => {
      const v = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 0.08), planche);
      v.position.copy(pied).setY(a.y + 1.75 - k * 0.42);
      const vers = cases[x];
      v.lookAt(vers.x, v.position.y, vers.z); v.rotateY(Math.PI / 2);
      v.castShadow = true;
      monde.add(v);
    });
  });

  // Les cases : des palets colorés, l'icône sur le dessus.
  const palets = p.cases.map((type, i) => {
    const cote = new THREE.MeshStandardMaterial({ color: new THREE.Color(COULEUR_CASE[type]).multiplyScalar(0.7), roughness: 0.5 });
    const dessus = new THREE.MeshStandardMaterial({ map: dessusCase(type), roughness: 0.35, emissive: 0x000000 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.28, 40), [cote, dessus, cote]);
    m.position.copy(cases[i]); m.position.y += 0.14;
    m.rotation.y = Math.PI / 2;   // le dessin du dessus, à l’endroit vu de la caméra
    m.castShadow = false; m.receiveShadow = true;
    m.userData.type = type;
    monde.add(m);
    return m;
  });

  // L'étoile : une étoile dorée qui tourne et flotte, sur un socle lumineux.
  const forme = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.42 : 1, a = (k / 10) * Math.PI * 2 + Math.PI / 2;
    if (k === 0) forme.moveTo(Math.cos(a) * r, Math.sin(a) * r); else forme.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const etoile = new THREE.Group();
  const corpsEtoile = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }),
    new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.25 }));
  corpsEtoile.geometry.center();
  corpsEtoile.castShadow = true;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: toile(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(1, 'rgba(255,200,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }), depthWrite: false, transparent: true }));
  halo.scale.set(4, 4, 1);
  const lumiere = new THREE.PointLight(0xffd76a, 18, 9, 1.6);
  etoile.add(corpsEtoile, halo, lumiere);
  scene.add(etoile);

  hote.prepend(renderer.domElement);
  const etat = {
    p, g, decor, renderer, scene, camera, cases, palets, etoile, corpsEtoile, anime,
    vueCarte: false, pan: new THREE.Vector3(), zoom: 1, surligne: new Set(), marques: [],
    carte: p.carte, signature: p.cases.join(','), pions: new Map(), etoileCase: -1, etoileVol: null,
    suivi: -1, cible: new THREE.Vector3(), regard: new THREE.Vector3(), vise: null, t: 0, dernier: performance.now(),
  };
  // Une vue d'ensemble au départ.
  const centre = cases.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / cases.length);
  etat.centre = centre;
  etat.regard.copy(centre);
  camera.position.set(centre.x, 34, centre.z + 30);
  return etat;
}

/** Un pion : un socle à sa couleur, un petit corps, et sa tête (l'avatar). */
function creerPion(j) {
  const couleur = new THREE.Color(j.couleur || '#ffffff');
  const { g } = figurine(j.avatar, j.couleur || '#ffffff');
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: couleur }));
  anneau.rotation.x = Math.PI / 2;
  anneau.position.y = 0.05;
  anneau.visible = false;
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), new THREE.MeshBasicMaterial({ color: couleur }));
  fleche.rotation.x = Math.PI;
  fleche.position.y = 2.9;
  fleche.visible = false;
  g.add(anneau, fleche);
  return { g, anneau, fleche, depart: new THREE.Vector3(), arrivee: new THREE.Vector3(), t: 1, saut: 0, case: -1 };
}

/* ------------------------------------------------------------------ */
/* La boucle                                                            */
/* ------------------------------------------------------------------ */

function taille() {
  const h = $('plateau');
  const cadre = h.parentElement;
  const W = cadre.clientWidth || 300, H = cadre.clientHeight || 300;
  h.style.width = `${W}px`;
  h.style.height = `${H}px`;
  R.renderer.setSize(W, H, false);
  R.renderer.domElement.style.width = `${W}px`;
  R.renderer.domElement.style.height = `${H}px`;
  R.camera.aspect = W / H;
  R.camera.updateProjectionMatrix();
  R.portrait = H > W * 1.1;
}

function boucle(t) {
  if (!R) return;
  requestAnimationFrame(boucle);
  if (!$('plateau').offsetParent) { R.dernier = t; return; }
  const dt = Math.min(0.05, (t - R.dernier) / 1000);
  R.dernier = t;
  R.t += dt;
  // Les pions glissent d'une case à l'autre en sautant.
  for (const pi of R.pions.values()) {
    if (pi.t < 1) {
      pi.t = Math.min(1, pi.t + dt / 0.19);
      pi.g.position.lerpVectors(pi.depart, pi.arrivee, pi.t);
      pi.g.position.y += Math.sin(pi.t * Math.PI) * 0.75;
    } else if (pi.saut > 0) {
      pi.saut = Math.max(0, pi.saut - dt / 0.3);
      pi.g.position.y = pi.arrivee.y + Math.sin((1 - pi.saut) * Math.PI) * 0.6;
    }
    if (pi.anneau.visible) { pi.anneau.rotation.z += dt * 2; pi.fleche.position.y = 2.55 + Math.sin(R.t * 5) * 0.12; pi.fleche.rotation.y += dt * 3; }
  }
  // L'étoile tourne, flotte, et vole quand elle change de case.
  const e = R.etoile;
  if (R.etoileVol) {
    const v = R.etoileVol;
    v.t = Math.min(1, v.t + dt / 1.1);
    e.position.lerpVectors(v.de, v.vers, v.t);
    e.position.y += Math.sin(v.t * Math.PI) * 9;
    if (v.t >= 1) R.etoileVol = null;
  } else if (R.etoileCase >= 0) {
    e.position.copy(R.cases[R.etoileCase]);
    e.position.y += 2.1 + Math.sin(R.t * 2.2) * 0.18;
  }
  R.corpsEtoile.rotation.y += dt * 1.6;
  // Le décor vit (moulins, manège…).
  R.anime?.(dt, R.t);
  // La case visée clignote.
  if (R.vise) {
    R.vise.t -= dt;
    const m = R.palets[R.vise.c];
    if (m) m.material[1].emissive.setRGB(...(R.vise.t > 0 && Math.sin(R.t * 18) > 0 ? [0.5, 0.5, 0.5] : [0, 0, 0]));
    if (R.vise.t <= 0) R.vise = null;
  }
  // Les cases du plus court chemin vers l'étoile brillent (vue de la carte).
  if (R.surligne.size) for (const c of R.surligne) R.palets[c]?.material[1].emissive.setRGB(...[0.55, 0.45, 0.05].map((v) => v * (0.55 + 0.45 * Math.sin(R.t * 6 - c * 0.5))));
  // La caméra suit celui qui joue (ou regarde tout le plateau), en douceur.
  const pi = R.pions.get(R.suivi);
  const recul = R.portrait ? 1.35 : 1;
  if (R.vueCarte) {
    const d = Math.max(40, 64 / R.camera.aspect) * R.zoom;
    R.cible.copy(R.centre).add(R.pan);
    const pos = new THREE.Vector3(R.cible.x, d * 0.97, R.cible.z + d * 0.22);
    R.camera.position.lerp(pos, 1 - Math.exp(-dt * 5));
  } else if (R.focus) {
    R.cible.copy(R.focus);
    const pos = new THREE.Vector3(R.cible.x + 1, R.cible.y + 17 * recul, R.cible.z + 10 * recul);
    R.camera.position.lerp(pos, 1 - Math.exp(-dt * 3));
  } else if (pi) {
    R.cible.copy(pi.g.position);
    const pos = new THREE.Vector3(R.cible.x + 1.5, R.cible.y + 14 * recul, R.cible.z + 8.5 * recul);
    R.camera.position.lerp(pos, 1 - Math.exp(-dt * 3));
  } else {
    R.cible.copy(R.centre);
    const pos = new THREE.Vector3(R.centre.x, 30 * recul, R.centre.z + 27 * recul);
    R.camera.position.lerp(pos, 1 - Math.exp(-dt * 2));
  }
  R.regard.lerp(R.cible, 1 - Math.exp(-dt * 4));
  R.camera.lookAt(R.regard);
  R.renderer.render(R.scene, R.camera);
}

/* ------------------------------------------------------------------ */
/* L'interface (la même que plateau.js)                                 */
/* ------------------------------------------------------------------ */

function liberer() {
  if (!R) return;
  R.renderer.dispose();
  R.scene.traverse((o) => { o.geometry?.dispose(); });
  R.renderer.domElement.remove();
  R = null;
}

export function dessiner(p) {
  if (sans3D || (!R && !webglOk())) { sans3D = true; P2.dessiner(p); return; }
  const h = $('plateau');
  h.classList.add('en3d');
  if (R && (R.carte !== p.carte || R.signature !== p.cases.join(','))) liberer();
  if (!R) {
    h.innerHTML = '';
    try { R = construire(p, h); } catch (e) { console.warn('FIESTA : pas de 3D', e); sans3D = true; h.classList.remove('en3d'); P2.dessiner(p); return; }
    const etiquette = document.createElement('div');
    etiquette.className = 'centre-plateau en3d';
    etiquette.innerHTML = `<b>${CARTES[p.carte]?.glyphe || ''} ${CARTES[p.carte]?.nom || 'FIESTA'}</b><small>⭐ = ${PRIX_ETOILE} 🪙 en passant devant</small>`;
    h.appendChild(etiquette);
    requestAnimationFrame(boucle);
  }
  R.p = p;
  taille();
  // Les pions (une partie relue, ou de nouveaux joueurs).
  for (const j of p.joueurs) {
    if (!R.pions.has(j.i)) { const pi = creerPion(j); R.pions.set(j.i, pi); R.scene.add(pi.g); }
  }
  for (const j of p.joueurs) placerPion(j.i, j.pos, p, true);
  placerEtoile(p.etoile, true);
}

/** Pose l'étoile sur sa case (elle s'envole ailleurs quand elle change). */
export function placerEtoile(c, net = false) {
  if (sans3D) { P2.placerEtoile(c); return; }
  if (!R || c === R.etoileCase || !R.cases[c]) return;
  if (net || R.etoileCase < 0) { R.etoileCase = c; R.etoileVol = null; return; }
  const de = R.etoile.position.clone();
  R.etoileCase = c;
  const vers = R.cases[c].clone(); vers.y += 2.1;
  R.etoileVol = { de, vers, t: 0 };
}

/** Pose un pion sur une case (avec la petite décalée qui lui est propre s'ils sont plusieurs). */
export function placerPion(i, caseI, p, net = false) {
  if (sans3D) { P2.placerPion(i, caseI, p); return; }
  const pi = R?.pions.get(i);
  if (!pi) return;
  const c = R.cases[Math.max(0, Math.min(caseI, R.cases.length - 1))];
  const ensemble = p ? p.joueurs.filter((j) => j.pos === caseI).length : 1;
  const [dx, dz] = ensemble > 1 ? DECALAGES[i] : [0, 0];
  const cible = new THREE.Vector3(c.x + dx, c.y + 0.28, c.z + dz);
  if (net || pi.case < 0) { pi.g.position.copy(cible); pi.arrivee.copy(cible); pi.t = 1; }
  else { pi.depart.copy(pi.g.position); pi.depart.y = pi.arrivee.y; pi.arrivee.copy(cible); pi.t = 0; }
  // Le pion regarde où il va.
  const suivant = R.cases[R.g.suiv[caseI]?.[0] ?? 0];
  pi.g.lookAt(suivant.x, pi.g.position.y, suivant.z);
  pi.case = caseI;
  if (!net) R.suivi = i;
}

export function sauterPion(i) {
  if (sans3D) { P2.sauterPion(i); return; }
  const pi = R?.pions.get(i);
  if (pi && pi.t >= 1) pi.saut = 1;
}

/** Celui qui joue : un anneau à ses pieds, une flèche au-dessus, et la caméra sur lui (-1 : vue d'ensemble). */
export function marquerActif(i) {
  if (sans3D) { P2.marquerActif(i); return; }
  if (!R) return;
  for (const [k, pi] of R.pions) { pi.anneau.visible = pi.fleche.visible = k === i; }
  R.suivi = i ?? -1;
}

export function viserCase(c) {
  if (sans3D) { P2.viserCase(c); return; }
  if (R) R.vise = { c, t: 1.2 };
}

/**
 * L'aperçu d'une carte, pour l'écran de choix : le plateau vu d'en haut, rendu
 * une fois dans une image (data URL). null sans WebGL.
 */
const apercus = new Map();
export function apercu(carte, W = 520, H = 320) {
  const k = `${carte}|${W}x${H}`;
  if (apercus.has(k)) return apercus.get(k);
  if (!webglOk() || !DECORS[carte]) return null;
  const p = { carte, reseau: true, cases: construirePlateau({ alea: 7 }, carte) };
  const e = construire(p, document.createElement('div'));
  let url = null;
  try {
    e.renderer.setPixelRatio(1);
    e.renderer.setSize(W, H, false);
    e.camera.aspect = W / H;
    e.camera.updateProjectionMatrix();
    e.camera.position.set(e.centre.x, 41, e.centre.z + 31);
    e.camera.lookAt(e.centre.x, 0, e.centre.z + 1);
    const bleue = p.cases.findIndex((t, i) => t === 'bleue' && i > 8);
    e.etoile.position.copy(e.cases[Math.max(0, bleue)]).add(new THREE.Vector3(0, 2, 0));
    e.anime?.(0.016, 1);
    e.renderer.render(e.scene, e.camera);
    url = e.renderer.domElement.toDataURL('image/jpeg', 0.85);
  } finally {
    e.scene.traverse((o) => { o.geometry?.dispose?.(); });
    e.renderer.dispose();
    e.renderer.forceContextLoss?.();
  }
  apercus.set(k, url);
  return url;
}

/* ------------------------------------------------------------------ */
/* La vue de la carte, les carrefours                                   */
/* ------------------------------------------------------------------ */

function oterMarques() {
  for (const m of R?.marques || []) { R.scene.remove(m); m.material.map?.dispose(); m.material.dispose(); }
  if (R) R.marques = [];
}

function eteindre() {
  if (!R) return;
  for (const c of R.surligne) R.palets[c]?.material[1].emissive.setRGB(0, 0, 0);
  R.surligne.clear();
}

/**
 * La carte vue d'en haut (true) ou le retour au jeu (false). `chemin` : les
 * cases à faire briller (le plus court chemin vers l'étoile) ; `marques` :
 * des étiquettes [{ case, texte, couleur }] (la distance de chaque joueur).
 * On la fait glisser au doigt ou à la souris, la molette rapproche.
 */
export function vueCarte(on, { chemin = [], marques = [] } = {}) {
  if (sans3D || !R) return false;
  R.vueCarte = on;
  eteindre();
  oterMarques();
  R.pan.set(0, 0, 0);
  R.zoom = 1;
  R.scene.fog.far = on ? 400 : 120;
  if (!on) return true;
  for (const c of chemin) R.surligne.add(c);
  for (const m of marques) {
    const sp = etiquette(m.texte, m.couleur, 0.75);
    sp.scale.multiplyScalar(1.6);
    sp.position.copy(R.cases[m.case]).setY(R.cases[m.case].y + 4.6 + (m.haut || 0) * 1.7);
    R.scene.add(sp);
    R.marques.push(sp);
  }
  return true;
}

/** Glisser la carte (vue d'en haut) : un déplacement en pixels, ou un facteur de zoom. */
export function glisserCarte(dx, dy, facteur = 1) {
  if (!R?.vueCarte) return;
  const h = R.renderer.domElement.clientHeight || 400;
  const d = Math.max(40, 64 / R.camera.aspect) * R.zoom;
  const k = (d * 0.77) / h;
  R.pan.x = Math.max(-30, Math.min(30, R.pan.x - dx * k));
  R.pan.z = Math.max(-22, Math.min(22, R.pan.z - dy * k));
  R.zoom = Math.max(0.4, Math.min(1.3, R.zoom * facteur));
}

/** Un carrefour : la caméra s'y pose, une étiquette au-dessus de chaque chemin (null : on repart). */
export function montrerCarrefour(c, options = []) {
  if (sans3D || !R) return;
  oterMarques();
  eteindre();
  if (c == null) { R.focus = null; return; }
  R.focus = R.cases[c].clone();
  const couleurs = ['#3f8cff', '#ff7a2f', '#3ecf6e', '#b05cff'];
  options.forEach((o, k) => {
    const sp = etiquette(`${k + 1} · ⭐ ${o.etoile}`, couleurs[k % 4], 0.8);
    const a = R.cases[c], b = R.cases[o.vers];
    sp.position.copy(a).lerp(b, 1.6).setY(a.y + 2.6);
    R.scene.add(sp);
    R.marques.push(sp);
    // Les premières cases du chemin brillent, à la couleur de l'étiquette.
    let x = o.vers;
    for (let n = 0; n < 4; n++) { R.surligne.add(x); x = R.g.suiv[x][0]; }
  });
}

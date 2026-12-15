/**
 * FIESTA — la base des mini-jeux en 3D : une scène Three.js qui remplit
 * l'arène (sous le décompte et la minuterie), la lumière, une boucle, et les
 * personnages (le pion du plateau : socle, corps à la couleur du joueur, tête
 * = son avatar).
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';

export { THREE };

function toile(taille, dessin) {
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  dessin(c.getContext('2d'), taille);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const cacheTetes = new Map();
export function texteEmoji(texte, taille = 128) {
  const k = `${texte}|${taille}`;
  if (!cacheTetes.has(k)) {
    cacheTetes.set(k, toile(taille, (g, s) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${Math.round(s * 0.78)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      g.fillText(texte, s / 2, s / 2 + s * 0.06);
    }));
  }
  return cacheTetes.get(k);
}

/** Un personnage : `g` (le groupe à déplacer), `corps` (à pencher), `tete`. */
export function personnage(avatar, couleur = '#ffffff') {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(couleur), roughness: 0.45 });
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 24), mat);
  socle.position.y = 0.08;
  const corps = new THREE.Group();
  const buste = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.45, 6, 14), mat);
  buste.position.y = 0.62;
  const tete = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji(avatar), transparent: true }));
  tete.scale.set(1.25, 1.25, 1);
  tete.position.y = 1.55;
  socle.castShadow = buste.castShadow = true;
  corps.add(buste, tete);
  g.add(socle, corps);
  return { g, corps, tete };
}

/**
 * La scène : `{ THREE, scene, camera, renderer, boucle(fn), arreter() }`.
 * `boucle(fn)` appelle fn(dt, t) à chaque image tant que le jeu vit.
 */
export function scene3d(zone, { fond = 0x9fdcff, sol = 0x74c74a, ombres = true, champ = 50 } = {}) {
  const boite = document.createElement('div');
  boite.className = 'mj-3d';
  zone.appendChild(boite);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = ombres;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  boite.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(fond);
  scene.fog = new THREE.Fog(fond, 40, 90);
  const camera = new THREE.PerspectiveCamera(champ, 1, 0.3, 200);
  scene.add(new THREE.HemisphereLight(0xeaf6ff, sol, 1.1));
  const soleil = new THREE.DirectionalLight(0xfff1d6, 1.6);
  soleil.position.set(-10, 20, 12);
  soleil.castShadow = ombres;
  soleil.shadow.mapSize.set(1024, 1024);
  Object.assign(soleil.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
  scene.add(soleil);
  if (sol !== null) {
    const s = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshStandardMaterial({ color: sol, roughness: 1 }));
    s.rotation.x = -Math.PI / 2;
    s.position.y = -0.02;
    s.receiveShadow = true;
    scene.add(s);
  }
  const redim = () => {
    const w = boite.clientWidth || 300, h = boite.clientHeight || 300;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = `${w}px`;
    renderer.domElement.style.height = `${h}px`;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(redim);
  ro.observe(boite);
  redim();
  let vivant = true;
  let fn = null;
  let avant = performance.now();
  let t = 0;
  const tour = (now) => {
    if (!vivant) return;
    requestAnimationFrame(tour);
    const dt = Math.min(0.05, (now - avant) / 1000);
    avant = now;
    t += dt;
    fn?.(dt, t);
    renderer.render(scene, camera);
  };
  requestAnimationFrame(tour);
  return {
    THREE, scene, camera, renderer, boite,
    boucle(f) { fn = f; },
    arreter() {
      vivant = false;
      ro.disconnect();
      renderer.dispose();
      scene.traverse((o) => o.geometry?.dispose());
      boite.remove();
    },
  };
}

/** Une matière simple (mise en cache). */
const mats = new Map();
export function matiere(c, o = {}) {
  const k = `${c}|${JSON.stringify(o)}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o }));
  return mats.get(k);
}

/** Des gradins de spectateurs colorés en arc de cercle (pour l'ambiance). */
export function foule(scene, { rayon = 16, debut = 0, fin = Math.PI, rangs = 3, y = 0 } = {}) {
  const couleurs = [0xff6b6b, 0xffd23f, 0x4dabf7, 0x51cf66, 0xcc5de8, 0xff922b];
  const geo = new THREE.CapsuleGeometry(0.28, 0.4, 4, 8);
  for (let r = 0; r < rangs; r++) {
    const R = rayon + r * 1.3;
    const n = Math.round(((fin - debut) * R) / 0.9);
    for (let k = 0; k < n; k++) {
      const a = debut + ((k + 0.5) / n) * (fin - debut);
      const m = new THREE.Mesh(geo, matiere(couleurs[(k * 7 + r * 3) % couleurs.length]));
      m.position.set(Math.cos(a) * R, y + 0.6 + r * 0.6, Math.sin(a) * R);
      m.userData.saut = Math.random() * 6;
      scene.add(m);
    }
    const marche = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 0.3, 48, 1, true, Math.PI / 2 - fin, fin - debut), matiere(0xb8a68a, { side: THREE.DoubleSide }));
    marche.position.y = y + r * 0.6 + 0.15;
    scene.add(marche);
  }
}

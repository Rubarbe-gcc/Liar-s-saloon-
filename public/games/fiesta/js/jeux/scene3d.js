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

/**
 * Un panneau de texte toujours tourné vers la caméra (Sprite). `ecrire(t)`
 * change le texte. `l` et `h` : sa taille en mètres.
 */
export function panneau(texte = '', { l = 2, h = 0.8, fond = 'rgba(27,15,58,.85)', encre = '#ffffff', police = 'bold', plat = false } = {}) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round((512 * h) / l);
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const ecrire = (txt) => {
    g.clearRect(0, 0, c.width, c.height);
    if (fond) {
      g.fillStyle = fond;
      const r = Math.min(40, c.height / 3);
      g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, r); g.fill();
    }
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lignes = String(txt).split('\n');
    const taille = Math.min(c.height * 0.7 / lignes.length, (c.width * 1.6) / Math.max(4, ...lignes.map((x) => x.length)));
    g.font = `${police} ${Math.round(taille)}px "Segoe UI Emoji", system-ui, sans-serif`;
    lignes.forEach((x, k) => g.fillText(x, c.width / 2, c.height / 2 + (k - (lignes.length - 1) / 2) * taille * 1.1 + taille * 0.04));
    t.needsUpdate = true;
  };
  ecrire(texte);
  let o;
  if (plat) o = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  else { o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true })); o.scale.set(l, h, 1); }
  o.ecrire = ecrire;
  return o;
}

/** Des arbres ronds en couronne, entre deux rayons (décor). */
export function arbres(scene, { n = 24, de = 14, a = 26, centre = [0, 0] } = {}) {
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * Math.PI * 2 + Math.random() * 0.2;
    const d = de + Math.random() * (a - de);
    const x = centre[0] + Math.cos(ang) * d, z = centre[1] + Math.sin(ang) * d;
    const h = 0.9 + Math.random() * 0.7;
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6 * h, 8), matiere(0x8a5a2b));
    tronc.position.set(x, 0.8 * h, z);
    const feuilles = new THREE.Mesh(new THREE.SphereGeometry(1.1 * h, 14, 10), matiere([0x3f9a3a, 0x52b043, 0x2f8a3a][k % 3]));
    feuilles.position.set(x, 2.1 * h, z);
    tronc.castShadow = feuilles.castShadow = true;
    scene.add(tronc, feuilles);
  }
}

/** Quelques nuages blancs dans le ciel. */
export function nuages(scene, { n = 7, y = 14, loin = -30 } = {}) {
  for (let k = 0; k < n; k++) {
    const g = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(1 + Math.random() * 0.8, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      s.position.set(b * 1.3 - 2, Math.random() * 0.5, Math.random() * 0.6);
      g.add(s);
    }
    g.position.set((k - n / 2) * 9 + Math.random() * 4, y + Math.random() * 5, loin - Math.random() * 15);
    scene.add(g);
  }
}

/**
 * Toucher les objets 3D : `fn(objet, point, e)` avec l'objet de `cibles`
 * (ou son ancêtre) le plus proche sous le doigt, ou rien. Renvoie de quoi arrêter.
 */
export function toucher(S, cibles, fn) {
  const ray = new THREE.Raycaster();
  const v = new THREE.Vector2();
  const toile = S.renderer.domElement;
  const ici = (e) => {
    const r = toile.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, S.camera);
    const liste = typeof cibles === 'function' ? cibles() : cibles;
    const hits = ray.intersectObjects(liste, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !liste.includes(o)) o = o.parent;
      if (o) { e.preventDefault(); fn(o, h.point, e); return; }
    }
    fn(null, null, e);
  };
  toile.style.touchAction = 'none';
  toile.addEventListener('pointerdown', ici);
  return () => toile.removeEventListener('pointerdown', ici);
}

/** La position à l'écran (en px dans l'arène) d'un point 3D : pour les petits « +1 ». */
export function aLEcran(S, p) {
  const v = p.clone().project(S.camera);
  return { x: (v.x * 0.5 + 0.5) * S.boite.clientWidth, y: (-v.y * 0.5 + 0.5) * S.boite.clientHeight };
}

/** Le texte en haut de l'arène (consigne, résultat). */
export function bandeau(zone, texte = '') {
  const b = document.createElement('div');
  b.className = 'mj-bandeau';
  b.textContent = texte;
  zone.appendChild(b);
  return { el: b, ecrire: (t) => { b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } };
}

/** Le recul qu'il faut à la caméra pour voir `demi` mètres de chaque côté (écran en portrait compris). */
export function recul(camera, demi, min = 0) {
  return Math.max(min, demi / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect));
}

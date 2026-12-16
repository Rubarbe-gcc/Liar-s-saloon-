/**
 * FIESTA — la base des mini-jeux en 3D : une scène Three.js qui remplit
 * l'arène (sous le décompte et la minuterie), la lumière, une boucle, et les
 * personnages (le pion du plateau : socle, corps à la couleur du joueur, tête
 * = son avatar).
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';

import { persoDe } from '../../../../shared/fiesta/persos.js';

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
  return figurine(avatar, couleur);
}

/** L'accessoire d'un personnage (voir shared/fiesta/persos.js), posé sur son corps. */
function accessoire(corps, acc, c) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.5 });
  const fonce = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.7), roughness: 0.5 });
  const or = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.7, roughness: 0.3 });
  const mesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true;
    corps.add(o);
    return o;
  };
  const noeud = (y, z, s = 1) => {
    mesh(new THREE.ConeGeometry(0.13 * s, 0.26 * s, 12), m, -0.14 * s, y, z, 0, 0, -Math.PI / 2);
    mesh(new THREE.ConeGeometry(0.13 * s, 0.26 * s, 12), m, 0.14 * s, y, z, 0, 0, Math.PI / 2);
    mesh(new THREE.SphereGeometry(0.07 * s, 10, 8), fonce, 0, y, z + 0.02);
  };
  switch (acc) {
    case 'echarpe':
      mesh(new THREE.TorusGeometry(0.3, 0.09, 10, 24), m, 0, 1.02, 0, Math.PI / 2);
      mesh(new THREE.BoxGeometry(0.16, 0.42, 0.07), m, 0.16, 0.82, 0.3, 0.2, 0, 0.15);
      break;
    case 'bandeau': case 'karate':
      mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 28), m, 0, 1.78, 0, Math.PI / 2 - 0.12);
      mesh(new THREE.BoxGeometry(0.08, 0.36, 0.05), m, 0.22, 1.6, -0.48, 0.3, 0, 0.5);
      if (acc === 'karate') mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: 0x1b1b1b }), 0, 0.5, 0, Math.PI / 2);
      break;
    case 'paille':
      mesh(new THREE.CylinderGeometry(0.72, 0.74, 0.05, 28), m, 0, 2.02, 0, -0.1);
      mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.3, 24), m, 0, 2.18, -0.02, -0.1);
      mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0xe8364f }), 0, 2.08, -0.01, -0.1);
      break;
    case 'lunettes':
      for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 20), m, s * 0.2, 1.62, 0.56);
      mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), m, 0, 1.64, 0.56);
      break;
    case 'cape': {
      const cape = mesh(new THREE.CylinderGeometry(0.34, 0.62, 1.05, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.6, side: THREE.DoubleSide }), 0, 0.62, -0.04);
      cape.rotation.y = Math.PI;
      mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 20), or, 0, 1.08, 0, Math.PI / 2);
      break;
    }
    case 'noeud': noeud(1.02, 0.3); break;
    case 'ruban': noeud(2.12, 0, 1.6); break;
    case 'casquette':
      mesh(new THREE.SphereGeometry(0.46, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 1.86, 0, -0.15);
      mesh(new THREE.BoxGeometry(0.5, 0.04, 0.42), fonce, 0, 1.88, 0.52, -0.15);
      break;
    case 'couronne': {
      mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }), 0, 2.12, 0);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        mesh(new THREE.ConeGeometry(0.07, 0.2, 6), or, Math.cos(a) * 0.32, 2.3, Math.sin(a) * 0.32);
      }
      mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8364f, emissive: 0x6a0010 }), 0, 2.13, 0.33);
      break;
    }
    case 'casque':
      mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 24, Math.PI), fonce, 0, 1.6, 0, 0, 0, 0);
      for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 16), m, s * 0.56, 1.58, 0, 0, 0, Math.PI / 2);
      break;
    case 'bulle':
      mesh(new THREE.SphereGeometry(0.72, 24, 16), new THREE.MeshStandardMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2, depthWrite: false }), 0, 1.58, 0);
      mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.7, roughness: 0.3 }), 0, 1.0, 0, Math.PI / 2);
      break;
    case 'melon':
      mesh(new THREE.SphereGeometry(0.33, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 2.02, 0);
      mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 24), m, 0, 2.03, 0);
      mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0xe8364f }), 0, 2.08, 0);
      break;
    case 'ailes':
      for (const s of [-1, 1]) {
        const a = mesh(new THREE.SphereGeometry(0.4, 14, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.4, transparent: true, opacity: 0.85 }), s * 0.42, 0.95, -0.28, 0, s * 0.5, s * 0.5);
        a.scale.set(1, 0.6, 0.12);
      }
      break;
    case 'jetpack':
      for (const s of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 14), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.7, roughness: 0.3 }), s * 0.17, 0.78, -0.36);
        mesh(new THREE.ConeGeometry(0.11, 0.3, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(c) }), s * 0.17, 0.32, -0.36, Math.PI);
      }
      break;
    case 'sac':
      mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), m, 0, 0.76, -0.38);
      mesh(new THREE.BoxGeometry(0.4, 0.2, 0.06), fonce, 0, 0.62, -0.53);
      break;
    case 'bonnet':
      mesh(new THREE.ConeGeometry(0.44, 0.62, 20), m, 0, 2.18, -0.04, -0.15);
      mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24), new THREE.MeshStandardMaterial({ color: 0xffffff }), 0, 1.9, 0, Math.PI / 2 - 0.15);
      mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }), 0, 2.5, -0.09);
      break;
    default: break;
  }
}

/**
 * Le personnage en pied : socle à la couleur du joueur (pour le reconnaître),
 * corps et ventre aux couleurs du personnage, petits bras et pieds, la tête
 * (son avatar) et son accessoire. `{ g, corps, tete }`.
 */
export function figurine(avatar, couleur = '#ffffff') {
  const P = persoDe(avatar, couleur);
  const g = new THREE.Group();
  const matJoueur = new THREE.MeshStandardMaterial({ color: new THREE.Color(couleur), roughness: 0.45 });
  const matCorps = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.corps), roughness: 0.5 });
  const matVentre = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.ventre), roughness: 0.6 });
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 24), matJoueur);
  socle.position.y = 0.08;
  const corps = new THREE.Group();
  const buste = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.45, 6, 14), matCorps);
  buste.position.y = 0.62;
  const ventre = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), matVentre);
  ventre.scale.set(0.9, 1.1, 0.45);
  ventre.position.set(0, 0.6, 0.2);
  corps.add(buste, ventre);
  for (const s of [-1, 1]) {
    const bras = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 4, 8), matCorps);
    bras.position.set(s * 0.36, 0.72, 0.02); bras.rotation.z = s * 0.5;
    const pied = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), matCorps);
    pied.scale.set(1, 0.6, 1.4); pied.position.set(s * 0.15, 0.2, 0.08);
    bras.castShadow = pied.castShadow = true;
    corps.add(bras, pied);
  }
  const tete = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji(avatar), transparent: true }));
  tete.scale.set(1.25, 1.25, 1);
  tete.position.y = 1.55;
  socle.castShadow = buste.castShadow = true;
  corps.add(tete);
  if (P.acc) accessoire(corps, P.acc, P.accC);
  g.add(socle, corps);
  return { g, corps, tete, socle };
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

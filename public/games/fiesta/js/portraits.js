/**
 * FIESTA — les portraits des personnages pour les écrans (choix des joueurs) :
 * la figurine 3D (jeux/scene3d.js, `figurine`) rendue une fois dans une image.
 * `pied` : le personnage en entier ; `buste` : la tête et les épaules.
 * Sans WebGL, null : l'écran montre alors l'emoji.
 */
import { THREE, figurine } from './jeux/scene3d.js';

let R = null;
const cache = new Map();

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function outil() {
  if (R !== null) return R;
  if (!webglOk()) { R = false; return R; }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7ab8, 1.5));
  const cle = new THREE.DirectionalLight(0xfff1d6, 2.2);
  cle.position.set(2, 4, 5);
  const contre = new THREE.DirectionalLight(0x9ad0ff, 1.4);
  contre.position.set(-3, 2, -3);
  scene.add(cle, contre);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  R = { renderer, scene, camera };
  return R;
}

/** Le portrait d'un personnage (data URL, mis en cache), ou null sans WebGL. */
export function portrait(avatar, { couleur = '#ffffff', cadre = 'pied' } = {}) {
  const k = `${avatar}|${couleur}|${cadre}`;
  if (cache.has(k)) return cache.get(k);
  const o = outil();
  if (!o) return null;
  const [W, H] = cadre === 'pied' ? [240, 300] : [160, 160];
  o.renderer.setSize(W, H, false);
  o.camera.aspect = W / H;
  o.camera.updateProjectionMatrix();
  const f = figurine(avatar, couleur);
  f.g.rotation.y = -0.35;
  o.scene.add(f.g);
  if (cadre === 'pied') { o.camera.position.set(0, 1.35, 5.6); o.camera.lookAt(0, 1.2, 0); }
  else { o.camera.position.set(0, 1.75, 3.4); o.camera.lookAt(0, 1.45, 0); }
  o.renderer.render(o.scene, o.camera);
  const url = o.renderer.domElement.toDataURL('image/png');
  o.scene.remove(f.g);
  f.g.traverse((x) => { x.geometry?.dispose?.(); });
  cache.set(k, url);
  return url;
}

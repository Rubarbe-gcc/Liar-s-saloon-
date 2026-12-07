/**
 * SCEAU — l'aperçu 3D de l'écran de choix : le sorcier vu en entier, qui tourne
 * lentement et enchaîne sa garde, son signe de Territoire et sa pose de victoire.
 * creerApercu(canvas) → { montrer(id) }. Ne dessine que quand le canvas est visible.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { SORCIER } from '../../../shared/sceau/sorciers.js';
import { creerSorcier3d } from './sorcier3d.js';
import { tenueDe } from './arcade.js';

const CYCLE = 9; // garde, signe, victoire : 3 s chacun

export function creerApercu(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return { montrer() {} }; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  cam.position.set(0, 1.2, 4.1); cam.lookAt(0, 1.0, 0);
  scene.add(new THREE.HemisphereLight('#a8b8ff', '#2a1a30', 1.3));
  const cle = new THREE.DirectionalLight('#fff1dd', 2.4); cle.position.set(2, 4, 4); scene.add(cle);
  const contre = new THREE.PointLight('#ffffff', 6, 8, 1.5); contre.position.set(-1.5, 2.2, -1.5); scene.add(contre);
  const socle = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  socle.rotation.x = -Math.PI / 2; socle.position.y = 0.01; scene.add(socle);

  const deja = new Map();
  let perso = null, t = 0, avant = performance.now(), depuis = 0;

  function montrer(id, alt = false, neuf = false) {
    const s = tenueDe(SORCIER[id] || {}, alt);
    if (!SORCIER[id]) return;
    const cle = id + (alt ? '+' : '');
    if (perso) scene.remove(perso.racine);
    if (neuf) deja.delete(cle); // le héros du Voyage change d'équipement : on le refait
    if (!deja.has(cle)) deja.set(cle, creerSorcier3d(s));
    perso = deja.get(cle);
    perso.s = SORCIER[id];
    scene.add(perso.racine);
    contre.color.set(s.couleurs.accent);
    socle.material.color.set(s.couleurs.accent);
    depuis = 0;
  }

  function taille() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    return true;
  }

  function boucle(now) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.05, (now - avant) / 1000); avant = now;
    if (!perso || document.hidden || !canvas.offsetParent || !taille()) return;
    t += dt; depuis += dt;
    const phase = depuis % CYCLE;
    const a = Math.sin(t * 0.45) * 0.9; // il tourne d'un côté puis de l'autre
    const etat = { fx: Math.sin(a), fy: Math.cos(a), vx: 0, vy: 0, sol: true, z: 0, dashT: 0, eveil: 0, etourdi: 0, pv: 100, pvMax: 100, iframe: 0, e: 0, kind: 'sorcier', action: null };
    let m = { territoire: null };
    if (phase >= 3 && phase < 6) etat.action = { k: 'signe', t: Math.round((phase - 3) * 60) };
    else if (phase >= 6) m = { territoire: null, phase: 'fin', gagnant: 0 };
    perso.maj(etat, m, dt, t);
    socle.material.opacity = 0.35 + 0.2 * Math.sin(t * 3) + (etat.action ? 0.3 : 0);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(boucle);
  return { montrer };
}

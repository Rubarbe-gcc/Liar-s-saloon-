/**
 * Pluie de Fruits (3D) : dans le verger, les fruits tombent des arbres. Le
 * personnage court avec son panier pour les attraper (glisser le doigt ou
 * flèches) ; étoile +3, bombe −3. 15 secondes.
 */
import { el, decompte, minuterie, son, choisir, envol } from './outils.js';
import { scene3d, personnage, matiere, texteEmoji, aLEcran, recul, THREE } from './scene3d.js';

const FRUITS = ['🍎', '🍌', '🍇', '🍓', '🍊', '🍒', '🍉', '🍍'];
const LARGE = 5;   // le panier va de -5 à +5

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, joue = false, points = 0;
  const S = scene3d(zone, { fond: 0xaee3ff, sol: 0x6cc24a });
  const { scene, camera } = S;
  // Le verger : une rangée de gros arbres au fond, leurs fruits accrochés.
  for (let k = 0; k < 6; k++) {
    const x = -7.5 + k * 3;
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.4, 10), matiere(0x8a5a2b));
    tronc.position.set(x, 1.7, -3);
    const feuilles = new THREE.Mesh(new THREE.SphereGeometry(2, 18, 12), matiere([0x3f9a3a, 0x52b043][k % 2]));
    feuilles.position.set(x, 4.6, -3);
    feuilles.scale.y = 0.8;
    tronc.castShadow = feuilles.castShadow = true;
    scene.add(tronc, feuilles);
  }
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  const panier = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.5, 16, 1, true), matiere(0xc8903a, { side: THREE.DoubleSide }));
  panier.position.set(0, 1.25, 0.45);
  const fond = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), matiere(0x8a5a2b));
  fond.rotation.x = -Math.PI / 2; fond.position.set(0, 1.01, 0.45);
  lui.g.add(panier, fond);
  lui.g.position.set(0, 0, 1);
  scene.add(lui.g);

  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0</div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  let x = 0, vise = 0;
  const toile = S.renderer.domElement;
  toile.style.touchAction = 'none';
  const suivre = (e) => {
    const r = toile.getBoundingClientRect();
    // Le point du sol sous le doigt : on projette sur la ligne du panier.
    const ndc = ((e.clientX - r.left) / r.width) * 2 - 1;
    const p = new THREE.Vector3(ndc, 0, 0.9).unproject(camera);
    const dir = p.sub(camera.position).normalize();
    const t = (1 - camera.position.z) / dir.z;
    vise = Math.max(-LARGE, Math.min(LARGE, camera.position.x + dir.x * t));
  };
  toile.addEventListener('pointermove', suivre);
  toile.addEventListener('pointerdown', (e) => { e.preventDefault(); suivre(e); });
  const tenues = new Set();
  const clavier = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'q', 'd', 'a'].includes(e.key)) return;
    if (e.type === 'keydown') tenues.add(e.key); else tenues.delete(e.key);
  };
  addEventListener('keydown', clavier);
  addEventListener('keyup', clavier);

  const objets = [];
  let prochain = 0, duree = 0;
  const lancer = () => {
    const t = Math.random();
    const sorte = t < 0.18 ? 'bombe' : t < 0.24 ? 'etoile' : 'fruit';
    let o;
    if (sorte === 'bombe') {
      o = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), matiere(0x222222, { metalness: 0.4, roughness: 0.3 }));
      const meche = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), matiere(0xc8a06a));
      meche.position.y = 0.45;
      const feu = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa500 }));
      feu.position.y = 0.62;
      o.add(b, meche, feu);
      b.castShadow = true;
    } else {
      o = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji(sorte === 'etoile' ? '🌟' : choisir(FRUITS)), transparent: true }));
      o.scale.set(0.95, 0.95, 1);
    }
    o.position.set(-LARGE + Math.random() * LARGE * 2, 5.5, 1);
    scene.add(o);
    objets.push({ o, sorte, v: 3.4 + Math.random() * 2 + duree * 0.12 });
  };

  S.boucle((dt) => {
    if (tenues.has('ArrowLeft') || tenues.has('q') || tenues.has('a')) vise = Math.max(-LARGE, vise - dt * 9);
    if (tenues.has('ArrowRight') || tenues.has('d')) vise = Math.min(LARGE, vise + dt * 9);
    const avant = x;
    x += (vise - x) * Math.min(1, dt * 12);
    lui.g.position.x = x;
    lui.corps.rotation.z = Math.max(-0.3, Math.min(0.3, -(x - avant) / Math.max(dt, 1e-3) * 0.03));
    if (joue) {
      duree += dt;
      prochain -= dt;
      if (prochain <= 0) { lancer(); prochain = Math.max(0.28, 0.75 - duree * 0.03); }
    }
    for (let k = objets.length - 1; k >= 0; k--) {
      const b = objets[k];
      b.o.position.y -= b.v * dt;
      if (b.sorte === 'bombe') b.o.rotation.z += dt * 3;
      if (joue && b.o.position.y < 1.7 && b.o.position.y > 0.9 && Math.abs(b.o.position.x - x) < 0.85) {
        const gain = b.sorte === 'bombe' ? -3 : b.sorte === 'etoile' ? 3 : 1;
        points = Math.max(0, points + gain);
        affiche.textContent = points;
        const p = aLEcran(S, b.o.position);
        envol(zone, p.x, p.y, gain > 0 ? `+${gain}` : `${gain}`, gain > 0 ? 'bon' : 'mauvais');
        if (gain > 0) son.bon(); else son.boum();
        lui.corps.position.y = gain > 0 ? 0.15 : -0.1;
        scene.remove(b.o); objets.splice(k, 1);
      } else if (b.o.position.y < -0.5) { scene.remove(b.o); objets.splice(k, 1); }
    }
    lui.corps.position.y *= Math.exp(-dt * 8);
    const d = recul(camera, LARGE + 1.2, 9);
    camera.position.set(0, 3, d);
    camera.lookAt(0, 2.4, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    minuterie(zone, 15, () => { joue = false; if (vivant) { vivant = false; if (!coupe) fin(points); } });
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); removeEventListener('keyup', clavier); S.arreter(); };
}

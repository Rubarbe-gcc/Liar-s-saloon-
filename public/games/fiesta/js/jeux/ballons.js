/**
 * Ballons Pop (3D) : les ballons s'envolent du parc ; on les crève en les
 * touchant. Rouge +1, doré +3 ; le ballon-hérisson (piquant) −2. 12 secondes.
 */
import { el, decompte, minuterie, son, envol, aleatoire } from './outils.js';
import { scene3d, matiere, toucher, aLEcran, arbres, nuages, recul, THREE } from './scene3d.js';

const SORTES = [
  { p: 1, poids: 70, c: 0xff4d5e },
  { p: 3, poids: 12, c: 0xffd23f, or: true },
  { p: -2, poids: 18, c: 0x7a5a3a, piege: true },
];

function ballon(s) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: s.c, roughness: 0.25, metalness: s.or ? 0.6 : 0.05, emissive: s.or ? 0x664400 : 0 });
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), m);
  corps.scale.y = 1.15;
  corps.castShadow = true;
  g.add(corps);
  if (s.piege) {
    // Des piquants partout : c'est un hérisson !
    for (let k = 0; k < 26; k++) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 5), matiere(0x3a2a1a));
      const v = new THREE.Vector3().randomDirection();
      p.position.copy(v.clone().multiplyScalar(0.58));
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      g.add(p);
    }
  }
  const noeud = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 8), m);
  noeud.position.y = -0.68; noeud.rotation.x = Math.PI;
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 4), matiere(0xffffff));
  fil.position.y = -1.3;
  g.add(noeud, fil);
  return g;
}

export function demarrer(zone, { fin }) {
  let vivant = true, coupe = false, joue = false, points = 0;
  const S = scene3d(zone, { fond: 0xaee3ff, sol: 0x7ccc55 });
  const { scene, camera } = S;
  arbres(scene, { n: 14, de: 7, a: 12, centre: [0, -16] });
  nuages(scene);
  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0</div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  const vols = [];
  const lacher = () => {
    if (!joue || !vivant) return;
    let x = Math.random() * 100;
    const s = SORTES.find((o) => (x -= o.poids) < 0) || SORTES[0];
    const g = ballon(s);
    g.position.set(aleatoire(-4.5, 4.5), -1.5, aleatoire(-2, 1));
    g.s = s;
    g.v = 1 / aleatoire(2.2, 3.6) * 9;   // il traverse l'écran en 2,2 à 3,6 s
    g.phase = Math.random() * 6;
    scene.add(g);
    vols.push(g);
    setTimeout(lacher, aleatoire(260, 460));
  };
  const eclats = [];
  const creve = (g) => {
    if (!g || !joue || g.creve) return;
    g.creve = true;
    points = Math.max(0, points + g.s.p);
    affiche.textContent = points;
    const p = aLEcran(S, g.position);
    envol(zone, p.x, p.y, g.s.p > 0 ? `+${g.s.p}` : `−${-g.s.p}`, g.s.p > 0 ? 'bon' : 'mauvais');
    if (g.s.p > 0) son.bon(); else son.mauvais();
    // Quelques confettis.
    for (let k = 0; k < 10; k++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), matiere([0xff4d5e, 0xffd23f, 0x3f8cff, 0x3ecf6e][k % 4]));
      c.position.copy(g.position);
      c.v = new THREE.Vector3().randomDirection().multiplyScalar(4);
      c.vie = 0.7;
      scene.add(c); eclats.push(c);
    }
    scene.remove(g);
    vols.splice(vols.indexOf(g), 1);
  };
  const arret = toucher(S, () => vols, (g) => creve(g));

  S.boucle((dt, t) => {
    for (let k = vols.length - 1; k >= 0; k--) {
      const g = vols[k];
      g.position.y += g.v * dt;
      g.position.x += Math.sin(t * 2 + g.phase) * dt * 0.4;
      g.rotation.z = Math.sin(t * 2 + g.phase) * 0.15;
      if (g.position.y > 9) { scene.remove(g); vols.splice(k, 1); }
    }
    for (let k = eclats.length - 1; k >= 0; k--) {
      const c = eclats[k];
      c.v.y -= 9 * dt;
      c.position.addScaledVector(c.v, dt);
      c.rotation.x += dt * 8;
      c.vie -= dt;
      if (c.vie <= 0) { scene.remove(c); eclats.splice(k, 1); }
    }
    const d = recul(camera, 5.5, 9);
    camera.position.set(0, 3.6, d);
    camera.lookAt(0, 3.6, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    lacher();
    minuterie(zone, 12, () => { joue = false; if (vivant) { vivant = false; if (!coupe) fin(points); } });
  })();
  return () => { vivant = false; coupe = true; joue = false; arret(); S.arreter(); };
}

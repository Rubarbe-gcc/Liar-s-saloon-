/**
 * Tape-Taupes (3D) : un potager de neuf trous ; les taupes sortent, on les
 * tape (+1). Pas les lapins (−2) ! 12 secondes.
 */
import { el, decompte, minuterie, son, envol, aleatoire } from './outils.js';
import { scene3d, matiere, texteEmoji, toucher, aLEcran, arbres, recul, THREE } from './scene3d.js';

export function demarrer(zone, { fin }) {
  let vivant = true, coupe = false, joue = false, points = 0;
  const S = scene3d(zone, { fond: 0xaee3ff, sol: 0x7ccc55 });
  const { scene, camera } = S;
  arbres(scene, { n: 18, de: 9, a: 16 });
  // Le potager : de la terre, des monticules percés, des choux.
  const terre = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.2, 7.4), matiere(0x8a5a2b, { roughness: 1 }));
  terre.position.y = 0.05;
  terre.receiveShadow = true;
  scene.add(terre);
  const trous = Array.from({ length: 9 }, (_, k) => {
    const g = new THREE.Group();
    const butte = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.15, 0.35, 24), matiere(0x6b4220, { roughness: 1 }));
    butte.position.y = 0.3;
    const trou = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), matiere(0x1a1008));
    trou.rotation.x = -Math.PI / 2; trou.position.y = 0.48;
    // La bête : un corps qui sort du trou, sa tête (emoji) dessus.
    const bete = new THREE.Group();
    const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.4, 6, 12), matiere(0x8a6a4a));
    corps.position.y = 0.4;
    const tete = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji('🐹'), transparent: true }));
    tete.scale.set(1.1, 1.1, 1);
    tete.position.y = 1.05;
    bete.add(corps, tete);
    bete.position.y = -1.3;
    g.add(butte, trou, bete);
    g.position.set(-2.6 + (k % 3) * 2.6, 0, -2.3 + Math.floor(k / 3) * 2.3);
    g.bete = bete; g.corps = corps; g.tete = tete; g.k = k; g.haut = 0; g.vise = 0;
    // Un masque qui cache ce qui est sous le trou.
    const masque = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 16, 1, true), matiere(0x1a1008, { side: THREE.BackSide }));
    masque.position.y = -0.3;
    g.add(masque);
    scene.add(g);
    return g;
  });
  const marteau = new THREE.Group();
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), matiere(0xc8903a));
  manche.position.y = 0.7;
  const tete = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 16), matiere(0xff4d5e));
  tete.rotation.z = Math.PI / 2; tete.position.y = 1.4;
  marteau.add(manche, tete);
  marteau.visible = false;
  scene.add(marteau);
  let coup = 0;

  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0</div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  const occupe = new Map();
  const sortir = () => {
    if (!joue || !vivant) return;
    const libres = trous.filter((t) => !occupe.has(t.k));
    if (libres.length) {
      const t = libres[Math.floor(Math.random() * libres.length)];
      const sorte = Math.random() < 0.2 ? 'lapin' : 'taupe';
      t.tete.material.map = texteEmoji(sorte === 'lapin' ? '🐰' : '🐹');
      t.corps.material = matiere(sorte === 'lapin' ? 0xf3ead8 : 0x8a6a4a);
      t.vise = 1;
      const minuteur = setTimeout(() => rentrer(t.k), aleatoire(650, 1050));
      occupe.set(t.k, { sorte, minuteur });
    }
    setTimeout(sortir, aleatoire(260, 520));
  };
  const rentrer = (k) => {
    const o = occupe.get(k);
    if (o) clearTimeout(o.minuteur);
    occupe.delete(k);
    trous[k].vise = 0;
  };
  const taper = (t) => {
    if (!t || !joue) return;
    marteau.visible = true;
    marteau.position.set(t.position.x + 0.9, 0.4, t.position.z + 0.3);
    coup = 1;
    const o = occupe.get(t.k);
    if (!o) { son.tic(); return; }
    const gain = o.sorte === 'lapin' ? -2 : 1;
    points = Math.max(0, points + gain);
    affiche.textContent = points;
    const p = aLEcran(S, t.position.clone().add(new THREE.Vector3(0, 1.6, 0)));
    envol(zone, p.x, p.y, gain > 0 ? '+1' : '−2', gain > 0 ? 'bon' : 'mauvais');
    if (gain > 0) son.bon(); else son.mauvais();
    t.bete.scale.y = 0.5;
    rentrer(t.k);
  };
  const arret = toucher(S, trous, (t) => taper(t));

  S.boucle((dt) => {
    for (const t of trous) {
      t.haut += (t.vise - t.haut) * Math.min(1, dt * 14);
      t.bete.position.y = -1.3 + t.haut * 1.55;
      t.bete.scale.y += (1 - t.bete.scale.y) * Math.min(1, dt * 6);
    }
    coup = Math.max(0, coup - dt * 5);
    marteau.rotation.z = 0.2 + Math.sin(coup * Math.PI) * 1.1;
    if (coup <= 0) marteau.visible = false;
    const d = recul(camera, 4.6, 8);
    camera.position.set(0, 6 + d * 0.2, d * 0.8 + 1);
    camera.lookAt(0, 0, 0.2);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    sortir();
    minuterie(zone, 12, () => { joue = false; if (vivant) { vivant = false; if (!coupe) fin(points); } });
  })();
  return () => { vivant = false; coupe = true; joue = false; arret(); S.arreter(); };
}

/**
 * Sprint à Pédales (3D) : gauche, droite, gauche, droite… pour pédaler sur
 * 30 mètres. Deux fois la même pédale et le tricycle cale un instant. Les
 * autres joueurs roulent à côté (pour le spectacle). Score : le temps en ms.
 */
import { el, decompte, son } from './outils.js';
import { scene3d, personnage, matiere, THREE } from './scene3d.js';

const LONGUEUR = 30;
const PAS = 0.62;          // mètres par coup de pédale juste
const MAX_MS = 30000;

/** Un tricycle à la couleur du joueur, le pilote dessus. */
function tricycle(j) {
  const g = new THREE.Group();
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 1.3), matiere(j.couleur, { metalness: 0.3, roughness: 0.35 }));
  cadre.position.set(0, 0.55, 0);
  const roues = [];
  for (const [x, z, r] of [[0, -0.75, 0.45], [-0.45, 0.55, 0.3], [0.45, 0.55, 0.3]]) {
    const roue = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 24), matiere(0x222222));
    roue.rotation.y = Math.PI / 2;
    roue.position.set(x, r, z);
    const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8), matiere(0xdddddd));
    moyeu.rotation.z = Math.PI / 2; moyeu.position.copy(roue.position);
    roue.castShadow = true;
    g.add(roue, moyeu);
    roues.push(roue);
  }
  const pilote = personnage(j.avatar, j.couleur);
  pilote.g.scale.setScalar(0.8);
  pilote.g.position.set(0, 0.55, 0.2);
  g.add(cadre, pilote.g);
  return { g, roues, pilote, x: 0, v: 0, fini: 0 };
}

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, joue = false;
  const S = scene3d(zone, { fond: 0x9fdcff, sol: 0x6cc24a });
  const { scene, camera } = S;
  const n = Math.max(1, joueurs.length);
  const couloir = 2.4;
  // La piste : bitume, lignes, départ, arrivée en damier.
  const piste = new THREE.Mesh(new THREE.BoxGeometry(n * couloir + 1, 0.05, LONGUEUR + 14), matiere(0x4a5568, { roughness: 0.95 }));
  piste.position.set(0, 0, -LONGUEUR / 2 + 2);
  piste.receiveShadow = true;
  scene.add(piste);
  for (let k = 0; k <= n; k++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, LONGUEUR + 14), matiere(0xffffff));
    l.position.set((k - n / 2) * couloir, 0.02, -LONGUEUR / 2 + 2);
    scene.add(l);
  }
  for (let c = 0; c < 2; c++) {
    for (let k = 0; k < Math.ceil((n * couloir) / 0.5); k++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.5), matiere((k + c) % 2 ? 0x111111 : 0xffffff));
      d.position.set(-n * couloir / 2 + 0.25 + k * 0.5, 0.02, -LONGUEUR - 0.25 - c * 0.5);
      scene.add(d);
    }
  }
  const depart = new THREE.Mesh(new THREE.BoxGeometry(n * couloir, 0.07, 0.15), matiere(0xffffff));
  depart.position.set(0, 0.02, 0);
  scene.add(depart);
  // L'arche d'arrivée et les fanions, la foule des deux côtés.
  for (const s of [-1, 1]) {
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 10), matiere(0xff4d6d));
    pied.position.set(s * (n * couloir / 2 + 0.6), 2, -LONGUEUR);
    scene.add(pied);
  }
  const fronton = new THREE.Mesh(new THREE.BoxGeometry(n * couloir + 1.5, 0.7, 0.2), matiere(0xffd23f));
  fronton.position.set(0, 4, -LONGUEUR);
  scene.add(fronton);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const plot = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 10), matiere(0xff8c2a));
      plot.position.set(s * (n * couloir / 2 + 0.9), 0.28, -k * 4);
      scene.add(plot);
    }
    const gr = new THREE.Group();
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 40; k++) {
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.4, 4, 8), matiere([0xff6b6b, 0xffd23f, 0x4dabf7, 0x51cf66, 0xcc5de8][(k + r) % 5]));
        m.position.set(s * (n * couloir / 2 + 3 + r * 1.1), 0.6 + r * 0.7, 4 - k * 1.05);
        m.userData.saut = Math.random() * 6;
        gr.add(m);
      }
      const gradin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4 + r * 0.7, 44), matiere(0xb8a68a));
      gradin.position.set(s * (n * couloir / 2 + 3 + r * 1.1), (0.4 + r * 0.7) / 2 - 0.2, -17);
      gr.add(gradin);
    }
    scene.add(gr);
  }
  // Les tricycles.
  const tris = joueurs.map((j, k) => {
    const t = tricycle(j);
    t.g.position.set((k - (n - 1) / 2) * couloir, 0, 0);
    t.g.rotation.y = 0;
    scene.add(t.g);
    // Les autres roulent à une vitesse à eux (4 à 5,5 m/s), avec des à-coups.
    t.cadence = 4 + Math.random() * 1.5;
    return t;
  });
  const lui = tris[joueurs.findIndex((j) => j.i === moi)] || tris[0];
  // L'interface : deux grosses pédales et le temps.
  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0.00 s</div>
    <div class="mj-pedales"><button type="button" data-p="0">◀ G</button><button type="button" data-p="1">D ▶</button></div>`);
  zone.appendChild(hud);
  const temps = hud.querySelector('.mj-score');
  let derniere = -1, cale = 0, t0 = 0;
  const pedaler = (p) => {
    if (!joue || cale > 0) return;
    if (p === derniere) { cale = 0.35; lui.v = 0; son.mauvais(); hud.classList.remove('secoue'); void hud.offsetWidth; hud.classList.add('secoue'); return; }
    derniere = p;
    lui.cible = (lui.cible || 0) + PAS;
    // La ligne est franchie au coup de pédale qui y mène (l'horloge, pas l'image).
    if (lui.cible >= LONGUEUR && !lui.fini) { lui.fini = performance.now() - t0; finir(lui.fini); }
    son.tic();
    hud.querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.p) === p));
  };
  hud.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-p]'); if (b) { e.preventDefault(); pedaler(Number(b.dataset.p)); } });
  const touche = (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (['arrowleft', 'q', 'a'].includes(k)) { e.preventDefault(); pedaler(0); }
    if (['arrowright', 'd'].includes(k)) { e.preventDefault(); pedaler(1); }
  };
  addEventListener('keydown', touche);

  const finir = (ms) => {
    if (!vivant) return;
    joue = false;
    son.top();
    setTimeout(() => { if (vivant) { vivant = false; fin(Math.min(MAX_MS, Math.round(ms))); } }, 1200);
  };

  let tJeu = 0;
  S.boucle((dt, t) => {
    for (const o of scene.children) if (o.isGroup) for (const m of o.children) if (m.userData.saut !== undefined) m.position.y += Math.sin(t * 8 + m.userData.saut) * 0.01;
    // Le vrai temps (l'horloge), pas les images : une page qui rame ne fausse rien.
    if (joue) tJeu = (performance.now() - t0) / 1000;
    cale = Math.max(0, cale - dt);
    for (const tr of tris) {
      if (tr === lui) {
        // Il avance vers où ses coups de pédale l'emmènent.
        const cible = Math.min(LONGUEUR + 2, tr.cible || 0);
        const avant = tr.x;
        tr.x += (cible - tr.x) * Math.min(1, dt * 7);
        tr.v = (tr.x - avant) / Math.max(dt, 1e-3);
      } else if (joue || tr.x > 0) {
        tr.v = tr.x < LONGUEUR + 2 ? tr.cadence * (0.85 + 0.3 * Math.abs(Math.sin(t * 3 + tr.cadence))) : Math.max(0, tr.v - dt * 6);
        if (!joue && tr.x >= LONGUEUR) tr.v = Math.max(0, tr.v - dt * 6);
        tr.x += tr.v * dt;
      }
      tr.g.position.z = -tr.x;
      for (const r of tr.roues) r.rotation.x -= tr.v * dt * 2;
      tr.pilote.corps.rotation.x = -Math.min(0.35, tr.v * 0.05);
    }
    if (joue) temps.textContent = `${tJeu.toFixed(2)} s`;
    if (joue && tJeu * 1000 >= MAX_MS) finir(MAX_MS);
    // La caméra suit son tricycle, de côté et un peu au-dessus.
    const z = lui.g.position.z;
    camera.position.lerp(new THREE.Vector3(lui.g.position.x + 4.5, 4.2, z + 7), 1 - Math.exp(-dt * 4));
    camera.lookAt(lui.g.position.x - 0.5, 0.8, z - 4);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    t0 = performance.now();
    joue = true;
  })();
  return () => { vivant = false; joue = false; removeEventListener('keydown', touche); S.arreter(); };
}

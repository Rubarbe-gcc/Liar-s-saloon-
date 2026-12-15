/**
 * Flèches Folles (3D, 2 contre 2) : une grosse flèche tourne et se pose sur
 * une direction ; on touche la bonne (ou les flèches du clavier). Le plus de
 * bonnes flèches en 12 secondes ; une erreur coûte un point.
 */
import { el, decompte, minuterie, son, choisir } from './outils.js';
import { scene3d, personnage, matiere, recul, THREE } from './scene3d.js';

const DIRS = [
  { d: 'gauche', g: '⬅️', a: Math.PI, touches: ['ArrowLeft', 'KeyA', 'KeyQ'] },
  { d: 'haut', g: '⬆️', a: Math.PI / 2, touches: ['ArrowUp', 'KeyW', 'KeyZ'] },
  { d: 'bas', g: '⬇️', a: -Math.PI / 2, touches: ['ArrowDown', 'KeyS'] },
  { d: 'droite', g: '➡️', a: 0, touches: ['ArrowRight', 'KeyD'] },
];

export function demarrer(zone, { fin, ctx, joueurs = [] }) {
  let vivant = true, coupe = false, joue = false, points = 0, actuelle = null;
  const S = scene3d(zone, { fond: 0x1b1240, sol: null });
  const { scene, camera } = S;
  // Un grand panneau lumineux, et la flèche en relief devant.
  const fond = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 0.3), matiere(0x2c1f6a));
  fond.position.z = -0.4;
  scene.add(fond);
  const ampoules = [];
  for (let k = 0; k < 28; k++) {
    const c = k / 28 * 4;
    const [x, y] = c < 1 ? [-3.3 + c * 6.6, 3.3] : c < 2 ? [3.3, 3.3 - (c - 1) * 6.6] : c < 3 ? [3.3 - (c - 2) * 6.6, -3.3] : [-3.3, -3.3 + (c - 3) * 6.6];
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    a.position.set(x, y, -0.2);
    scene.add(a); ampoules.push(a);
  }
  const forme = new THREE.Shape();
  forme.moveTo(-1.8, 0.55); forme.lineTo(0.4, 0.55); forme.lineTo(0.4, 1.4); forme.lineTo(2, 0);
  forme.lineTo(0.4, -1.4); forme.lineTo(0.4, -0.55); forme.lineTo(-1.8, -0.55); forme.lineTo(-1.8, 0.55);
  const fleche = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 }),
    new THREE.MeshStandardMaterial({ color: 0xff4d8a, roughness: 0.3, emissive: 0x551030 }));
  scene.add(fleche);
  const lum = new THREE.PointLight(0xffffff, 30, 15);
  lum.position.set(0, 0, 5);
  scene.add(lum);
  // L'équipe, en bas de chaque côté, qui danse.
  const equipe = (ctx?.equipe || []).map((i) => joueurs[i]).filter(Boolean);
  const danseurs = equipe.map((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    p.g.position.set(k ? 4.3 : -4.3, -3.6, 1);
    scene.add(p.g);
    return p;
  });

  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0</div>
    <div class="pave" style="margin-top:auto;pointer-events:auto">${DIRS.map((x) => `<button type="button" data-d="${x.d}">${x.g}</button>`).join('')}</div>`);
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  let angle = 0, vise = 0, secoue = 0, saut = 0;
  const suivante = () => {
    let n = choisir(DIRS);
    while (n === actuelle) n = choisir(DIRS);
    actuelle = n;
    // Elle fait un tour sur elle-même avant de se poser.
    vise = n.a + Math.round((angle - n.a) / (Math.PI * 2)) * Math.PI * 2 + (Math.random() < 0.5 ? -1 : 1) * Math.PI * 2;
  };
  const repondre = (d) => {
    if (!joue) return;
    if (d === actuelle.d) { points += 1; son.tic(); saut = 1; suivante(); }
    else { points = Math.max(0, points - 1); son.mauvais(); secoue = 1; }
    affiche.textContent = points;
  };
  hud.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-d]'); if (b) { e.preventDefault(); repondre(b.dataset.d); } });
  const clavier = (e) => { const x = DIRS.find((o) => o.touches.includes(e.code)); if (x && !e.repeat) { e.preventDefault(); repondre(x.d); } };
  addEventListener('keydown', clavier);

  S.boucle((dt, t) => {
    angle += (vise - angle) * Math.min(1, dt * 16);
    secoue = Math.max(0, secoue - dt * 4);
    saut = Math.max(0, saut - dt * 5);
    fleche.rotation.set(0, Math.sin(t * 40) * secoue * 0.3, angle);
    fleche.position.set(0, 0, 0.1 + saut * 0.6);
    fleche.material.color.setHex(secoue > 0 ? 0xff3030 : 0xff4d8a);
    ampoules.forEach((a, k) => { a.material.color.setHex((k + Math.floor(t * 8)) % 3 ? 0xffd23f : 0xff7ab8); });
    danseurs.forEach((p, k) => { p.g.position.y = -3.6 + Math.abs(Math.sin(t * 6 + k)) * 0.3; });
    const d = recul(camera, 4.6, 9);
    camera.position.set(0, 0.5, d);
    camera.lookAt(0, -0.4, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    suivante();
    minuterie(zone, 12, () => { joue = false; if (vivant) { vivant = false; if (!coupe) fin(points); } });
  })();
  return () => { vivant = false; coupe = true; joue = false; removeEventListener('keydown', clavier); S.arreter(); };
}

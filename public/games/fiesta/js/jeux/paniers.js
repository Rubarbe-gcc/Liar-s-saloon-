/**
 * Paniers en Folie (3D) : un mur de briques, trois rangées de paniers qui
 * glissent chacune à sa vitesse. On vise une rangée (haut, milieu, bas) et on
 * tire quand un panier passe devant soi : bas 1 point, milieu 2, haut 3.
 * 20 secondes. Score : les points.
 */
import { el, decompte, minuterie, son, envol } from './outils.js';
import { scene3d, personnage, matiere, recul, THREE } from './scene3d.js';

const RANGEES = [
  { y: 2.2, v: 2.2, pts: 1, n: 3 },
  { y: 3.9, v: -3.1, pts: 2, n: 3 },
  { y: 5.6, v: 4.2, pts: 3, n: 2 },
];
const LARGEUR = 12;       // le mur va de -6 à +6
const TOLERANCE = 0.5;    // écart permis entre le panier et sa ligne de tir, au moment du tir
const VOL = 0.55;         // durée du vol de la balle (s)

function panier() {
  const g = new THREE.Group();
  const planche = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.08), matiere(0xffffff));
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.09), matiere(0xff4d4d));
  cadre.position.set(0, -0.12, 0.01);
  const trou = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.1), matiere(0xffffff));
  trou.position.copy(cadre.position);
  const cercle = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 24), matiere(0xff7a00, { metalness: 0.5, roughness: 0.3 }));
  cercle.rotation.x = Math.PI / 2;
  cercle.position.set(0, -0.42, 0.4);
  const filet = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.45, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true }));
  filet.position.set(0, -0.66, 0.4);
  planche.castShadow = true;
  g.add(planche, cadre, trou, cercle, filet);
  return { g, filet };
}

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, joue = false, points = 0;
  const S = scene3d(zone, { fond: 0x8ecbff, sol: 0x9aa3ad });
  const { scene, camera } = S;
  // Le terrain : le mur de briques, le sol en béton, des lampadaires.
  const mur = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR + 4, 8, 0.6), matiere(0xb5523b, { roughness: 0.95 }));
  mur.position.set(0, 4, -0.3);
  mur.receiveShadow = true;
  scene.add(mur);
  for (let r = 0; r < 16; r++) {
    const joint = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR + 4, 0.04, 0.02), matiere(0xe7d6c4));
    joint.position.set(0, r * 0.5 + 0.25, 0.01);
    scene.add(joint);
  }
  const sol = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR + 6, 0.05, 12), matiere(0x8a939c));
  sol.position.set(0, 0, 6);
  sol.receiveShadow = true;
  scene.add(sol);
  const ligne = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR, 0.06, 0.1), matiere(0xffd23f));
  ligne.position.set(0, 0.01, 5.2);
  scene.add(ligne);
  // Les paniers sur leurs rails.
  const rangs = RANGEES.map((r) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR + 2, 0.12, 0.12), matiere(0x777777, { metalness: 0.6 }));
    rail.position.set(0, r.y + 0.62, 0.05);
    scene.add(rail);
    const ps = Array.from({ length: r.n }, (_, k) => { const p = panier(); p.x = -LARGEUR / 2 + (k + 0.5) * (LARGEUR / r.n); scene.add(p.g); return p; });
    return { ...r, ps };
  });
  // Le tireur (et les autres, qui regardent à côté).
  const lui = personnage(joueurs.find((j) => j.i === moi)?.avatar || '🙂', joueurs.find((j) => j.i === moi)?.couleur || '#ff5c8a');
  lui.g.position.set(0, 0, 6);
  lui.g.rotation.y = Math.PI;
  scene.add(lui.g);
  joueurs.filter((j) => j.i !== moi).forEach((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    p.g.position.set((k % 2 ? 1 : -1) * (3.5 + Math.floor(k / 2) * 1.5), 0, 8);
    p.g.rotation.y = Math.PI;
    scene.add(p.g);
  });
  // La ligne de tir, en jaune sur le mur.
  const visee = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.2, 0.02), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8 }));
  visee.position.set(0, 3.9, 0.02);
  scene.add(visee);
  camera.position.set(0, 4.6, 12.5);
  camera.lookAt(0, 3.9, 0);

  // L'interface : choisir la rangée, tirer.
  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0</div>
    <div class="mj-pedales mj-rangees"><button type="button" data-r="0">Bas<small>1</small></button><button type="button" data-r="1">Milieu<small>2</small></button><button type="button" data-r="2">Haut<small>3</small></button></div>`);
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  const balles = [];
  let recharge = 0;
  const tirer = (r) => {
    if (!joue || recharge > 0) return;
    recharge = 0.45;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), matiere(0xff8c1a, { roughness: 0.6 }));
    b.castShadow = true;
    scene.add(b);
    // Le panier qui passe devant soi au moment du tir est celui qu'on vise (la balle le suit).
    balles.push({ b, r, t: 0, de: new THREE.Vector3(0.2, 1.8, 5.6), cible: rangs[r].ps.find((p) => Math.abs(p.x) < TOLERANCE) });
    lui.corps.rotation.x = 0.4;
    son.tic();
    hud.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', Number(x.dataset.r) === r));
  };
  hud.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-r]'); if (b) { e.preventDefault(); tirer(Number(b.dataset.r)); } });
  const touche = (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    const r = { arrowdown: 0, s: 0, 1: 0, arrowleft: 1, arrowright: 1, q: 1, d: 1, 2: 1, arrowup: 2, z: 2, w: 2, 3: 2 }[k];
    if (r !== undefined) { e.preventDefault(); tirer(r); }
  };
  addEventListener('keydown', touche);

  S.boucle((dt) => {
    const d = recul(camera, 7.4, 12.5);
    camera.position.set(0, 4.6, d);
    camera.lookAt(0, 3.9, 0);
    recharge = Math.max(0, recharge - dt);
    lui.corps.rotation.x *= Math.exp(-dt * 6);
    // Les paniers glissent ; ils reviennent de l'autre côté.
    for (const r of rangs) {
      for (const p of r.ps) {
        if (joue) p.x += r.v * dt;
        if (p.x > LARGEUR / 2 + 1) p.x -= LARGEUR + 2;
        if (p.x < -LARGEUR / 2 - 1) p.x += LARGEUR + 2;
        p.g.position.set(p.x, r.y, 0.1);
        p.filet.scale.y += (1 - p.filet.scale.y) * Math.min(1, dt * 8);
      }
    }
    // Les balles volent en cloche jusqu'à la rangée visée.
    for (let k = balles.length - 1; k >= 0; k--) {
      const o = balles[k];
      const r = rangs[o.r];
      o.t += dt / VOL;
      const vers = new THREE.Vector3(o.cible ? o.cible.x : 0, r.y - 0.42, 0.45);
      if (o.t < 1) {
        o.b.position.lerpVectors(o.de, vers, o.t);
        o.b.position.y += Math.sin(o.t * Math.PI) * 1.6;
        continue;
      }
      if (!o.jugee) {
        o.jugee = true;
        const dedans = o.cible;
        if (dedans) {
          points += r.pts;
          affiche.textContent = points;
          dedans.filet.scale.y = 1.6;
          son.bon();
          const rect = zone.getBoundingClientRect();
          envol(zone, rect.width / 2, rect.height * (0.6 - o.r * 0.16), `+${r.pts}`, 'bon');
          o.dedans = dedans;
        } else son.mauvais();
      }
      // Puis elle tombe (dans le filet, ou elle rebondit sur le mur).
      o.b.position.y -= dt * 6;
      if (o.dedans) o.b.position.x = o.dedans.x;
      else o.b.position.z += dt * 3;
      if (o.b.position.y < 0.2) { scene.remove(o.b); o.b.geometry.dispose(); balles.splice(k, 1); }
    }
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    minuterie(zone, 20, () => { joue = false; setTimeout(() => { if (vivant) { vivant = false; fin(points); } }, 700); });
  })();
  return () => { vivant = false; joue = false; removeEventListener('keydown', touche); S.arreter(); };
}

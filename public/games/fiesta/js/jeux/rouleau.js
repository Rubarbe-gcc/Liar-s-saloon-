/**
 * La Boule Folle (3D) : une arène, une énorme boule de pierre qui fonce sur
 * vous (puis deux). Courez pour l'éviter ! Touché : éliminé. Tenir 30
 * secondes, c'est le maximum. Score : les secondes tenues.
 *
 * Commandes : flèches ou ZQSD ; au doigt, glisser depuis n'importe où (le
 * personnage court dans la direction du glissé).
 */
import { el, decompte, son } from './outils.js';
import { scene3d, personnage, matiere, foule, THREE } from './scene3d.js';

const RAYON = 9;          // l'arène
const DUREE = 30;
const VITESSE = 6.2;      // la course du joueur (m/s)

function boule() {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), matiere(0x6b6f7a, { flatShading: true, roughness: 0.9 }));
  corps.castShadow = true;
  // Deux yeux méchants et des pointes, pour qu'on la voie arriver.
  for (const s of [-1, 1]) {
    const oeil = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), matiere(0xffffff));
    oeil.position.set(s * 0.4, 0.35, 1.08);
    const pupille = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), matiere(0x111111));
    pupille.position.set(s * 0.4, 0.33, 1.27);
    corps.add(oeil, pupille);
  }
  g.add(corps);
  return { g, corps, pos: new THREE.Vector2(), vit: new THREE.Vector2(), pause: 0 };
}

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, joue = false, tJeu = 0, t0 = 0;
  const S = scene3d(zone, { fond: 0xffd9a0, sol: 0xc8a46a });
  const { scene, camera } = S;
  // L'arène : sable, muret rond, la foule tout autour.
  const sable = new THREE.Mesh(new THREE.CylinderGeometry(RAYON + 0.4, RAYON + 0.4, 0.1, 64), matiere(0xe8c98f, { roughness: 1 }));
  sable.receiveShadow = true;
  scene.add(sable);
  const muret = new THREE.Mesh(new THREE.CylinderGeometry(RAYON + 1, RAYON + 1, 1.2, 64, 1, true), matiere(0xb5523b, { side: THREE.DoubleSide }));
  muret.position.y = 0.6;
  scene.add(muret);
  foule(scene, { rayon: RAYON + 2.5, debut: 0, fin: Math.PI * 2, rangs: 3, y: 0.6 });
  // Les joueurs.
  const persos = joueurs.map((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    const a = (k / Math.max(1, joueurs.length)) * Math.PI * 2;
    const q = { ...p, j, pos: new THREE.Vector2(Math.cos(a) * 3.5, Math.sin(a) * 3.5), vit: new THREE.Vector2(), elimine: false, tombe: 0 };
    scene.add(p.g);
    return q;
  });
  const lui = persos.find((q) => q.j.i === moi) || persos[0];
  if (!lui) { fin(0); return () => {}; }
  // Les autres esquivent plus ou moins bien (pour le spectacle).
  for (const q of persos) q.reflexe = 0.35 + Math.random() * 0.5;
  const boules = [boule()];
  boules[0].pos.set(0, -RAYON + 1.5);
  scene.add(boules[0].g);
  let ajoutee = false;

  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0.0 s</div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  // Les commandes : clavier, ou glisser au doigt.
  const tenues = new Set();
  const touche = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'z', 'q', 's', 'd', 'w', 'a'].includes(k)) { e.preventDefault(); if (e.type === 'keydown') tenues.add(k); else tenues.delete(k); }
  };
  addEventListener('keydown', touche);
  addEventListener('keyup', touche);
  let doigt = null;
  const toile = S.renderer.domElement;
  toile.style.touchAction = 'none';
  toile.addEventListener('pointerdown', (e) => { doigt = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener('pointermove', (e) => { if (doigt) { doigt.dx = e.clientX - doigt.x; doigt.dy = e.clientY - doigt.y; } });
  const lacher = () => { doigt = null; };
  toile.addEventListener('pointerup', lacher);
  toile.addEventListener('pointercancel', lacher);

  const finir = () => {
    if (!vivant || !joue) return;
    joue = false;
    setTimeout(() => { if (vivant) { vivant = false; fin(Math.min(DUREE, Math.floor(tJeu))); } }, 1300);
  };

  camera.position.set(0, 15, 12);
  camera.lookAt(0, 0, 0.5);
  S.boucle((dt, t) => {
    scene.children.forEach((m) => { if (m.userData.saut !== undefined) m.position.y += Math.sin(t * 9 + m.userData.saut) * 0.012; });
    if (joue) tJeu = (performance.now() - t0) / 1000;   // l'horloge, pas les images
    if (joue && tJeu >= 12 && !ajoutee) {
      ajoutee = true;
      const b = boule(); b.pos.set(0, RAYON - 1.5); b.pause = 0.6; boules.push(b); scene.add(b.g); son.mauvais();
    }
    // Celui qui joue court où on le pousse.
    if (!lui.elimine) {
      const d = new THREE.Vector2(
        (tenues.has('arrowright') || tenues.has('d') ? 1 : 0) - (tenues.has('arrowleft') || tenues.has('q') || tenues.has('a') ? 1 : 0),
        (tenues.has('arrowdown') || tenues.has('s') ? 1 : 0) - (tenues.has('arrowup') || tenues.has('z') || tenues.has('w') ? 1 : 0),
      );
      if (doigt && Math.hypot(doigt.dx, doigt.dy) > 12) d.set(doigt.dx, doigt.dy);
      if (d.lengthSq() > 0) d.normalize();
      lui.vit.lerp(d.multiplyScalar(joue ? VITESSE : 0), 1 - Math.exp(-dt * 12));
    }
    // Les autres fuient la boule la plus proche, de côté.
    for (const q of persos) {
      if (q === lui || q.elimine) continue;
      const b = boules.reduce((m, x) => (x.pos.distanceTo(q.pos) < m.pos.distanceTo(q.pos) ? x : m));
      const fuite = q.pos.clone().sub(b.pos);
      const cote = new THREE.Vector2(-b.vit.y, b.vit.x).normalize();
      if (cote.dot(fuite) < 0) cote.negate();
      const loin = fuite.length() > 4.5;
      const voulu = loin ? q.pos.clone().multiplyScalar(-0.15) : cote.multiplyScalar(VITESSE * q.reflexe + Math.min(2, tJeu * 0.05));
      q.vit.lerp(joue ? voulu : new THREE.Vector2(), 1 - Math.exp(-dt * 4));
    }
    for (const q of persos) {
      if (q.elimine) {
        // Éjecté : il s'envole en tournant, puis s'en va.
        q.tombe += dt;
        q.g.position.y = Math.max(-3, 2.5 * q.tombe - 4 * q.tombe * q.tombe + 0.3);
        q.g.rotation.z += dt * 8;
        continue;
      }
      q.pos.addScaledVector(q.vit, dt);
      if (q.pos.length() > RAYON - 0.5) q.pos.setLength(RAYON - 0.5);
      q.g.position.set(q.pos.x, 0, q.pos.y);
      if (q.vit.lengthSq() > 0.3) q.g.rotation.y = Math.atan2(q.vit.x, q.vit.y);
      q.corps.position.y = Math.abs(Math.sin(t * 14)) * 0.12 * Math.min(1, q.vit.length() / 3);
    }
    // Les boules : elles visent un joueur encore debout, foncent, ralentissent, et repartent.
    const debout = persos.filter((q) => !q.elimine);
    for (const b of boules) {
      if (!joue) { b.vit.multiplyScalar(Math.exp(-dt * 2)); }
      else if (b.pause > 0) b.pause -= dt;
      else if (b.vit.length() < 1.2 && debout.length) {
        // Elle choisit sa cible (le plus souvent celui qui joue), puis charge.
        const cible = !lui.elimine && Math.random() < 0.6 ? lui : debout[Math.floor(Math.random() * debout.length)];
        const vers = cible.pos.clone().addScaledVector(cible.vit, 0.25).sub(b.pos);
        b.vit.copy(vers.normalize().multiplyScalar(9 + Math.min(7, tJeu * 0.28)));
        son.tic();
      } else b.vit.multiplyScalar(Math.exp(-dt * 0.9));
      b.pos.addScaledVector(b.vit, dt);
      if (b.pos.length() > RAYON - 1.2) { b.pos.setLength(RAYON - 1.2); b.vit.multiplyScalar(-0.3); b.pause = 0.35; }
      b.g.position.set(b.pos.x, 1.25, b.pos.y);
      if (b.vit.lengthSq() > 0.05) b.g.rotation.y = Math.atan2(b.vit.x, b.vit.y);
      b.corps.rotation.x += (b.vit.length() * dt) / 1.25;
      // Touché ?
      for (const q of debout) {
        if (!joue || q.elimine) continue;
        if (q.pos.distanceTo(b.pos) < 1.55) {
          q.elimine = true;
          son.mauvais();
          if (q === lui) { hud.classList.add('secoue'); finir(); }
        }
      }
    }
    if (joue) affiche.textContent = `${tJeu.toFixed(1)} s`;
    if (joue && tJeu >= DUREE) { son.bon(); finir(); }
    // La caméra suit un peu celui qui joue.
    const vise = new THREE.Vector3(lui.pos.x * 0.35, 0, lui.pos.y * 0.35 + 0.5);
    camera.position.lerp(new THREE.Vector3(vise.x, 15, vise.z + 11.5), 1 - Math.exp(-dt * 3));
    camera.lookAt(vise);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    t0 = performance.now();
    joue = true;
  })();
  return () => {
    vivant = false; joue = false;
    removeEventListener('keydown', touche); removeEventListener('keyup', touche);
    S.arreter();
  };
}

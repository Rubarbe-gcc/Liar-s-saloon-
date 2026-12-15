/**
 * Tour Infernale (3D) : sur un chantier, la grue fait aller et venir le bloc
 * au-dessus de la tour ; on le lâche. Ce qui dépasse tombe, le bloc suivant
 * est plus petit. Rater, c'est fini. Score : les étages posés (25 au plus).
 */
import { el, son, attendre } from './outils.js';
import { scene3d, matiere, bandeau, recul, THREE } from './scene3d.js';

const H = 0.7;           // hauteur d'un étage (m)
const COURSE = 4;        // le bloc va de -4 à +4

export function demarrer(zone, { fin }) {
  let vivant = true, coupe = false;
  const S = scene3d(zone, { fond: 0x9fd0ff, sol: 0xb8a070 });
  const { scene, camera } = S;
  // Le chantier : des barrières, la grue jaune.
  const grue = new THREE.Group();
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 30, 0.5), matiere(0xffc83d));
  mat.position.set(-7, 15, -2);
  const fleche = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 0.4), matiere(0xffc83d));
  fleche.position.set(0, 30, -2);
  grue.add(mat, fleche);
  scene.add(grue);
  for (let k = -3; k <= 3; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.1), matiere(k % 2 ? 0xff4d4d : 0xffffff));
    b.position.set(k * 1.7, 0.3, 4);
    scene.add(b);
  }
  const socle = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, 3.6), matiere(0x777777));
  socle.position.y = 0.3;
  socle.receiveShadow = true;
  scene.add(socle);
  const couleur = (n) => new THREE.Color().setHSL(((n * 37) % 360) / 360, 0.75, 0.58);
  const cube = (l, n) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, H, 2.4), new THREE.MeshStandardMaterial({ color: couleur(n), roughness: 0.6 }));
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  // Les étages : { g (gauche), l (largeur) } en mètres, le premier = la base.
  const etages = [{ g: -1.8, l: 3.6, m: null }];
  let pose = 0, x = -COURSE, sens = 1, vitesse = 3, fini = false;
  let bloc = cube(3.6, 1);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), matiere(0x333333));
  scene.add(cable);
  const tombes = [];
  const hautPile = () => 0.6 + (etages.length - 1) * H;

  const info = bandeau(zone, 'Touchez pour lâcher le bloc');
  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0</div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  let vue = 0;

  S.boucle((dt) => {
    const l = etages[etages.length - 1].l;
    if (!fini) {
      x += sens * vitesse * dt;
      if (x <= -COURSE) { x = -COURSE; sens = 1; }
      if (x + l >= COURSE) { x = COURSE - l; sens = -1; }
    }
    const y = hautPile() + H / 2 + 1.2;
    if (bloc && !bloc.userData.chute) {
      bloc.position.set(x + l / 2, y, 0);
      cable.position.set(x + l / 2, (y + 30) / 2, 0);
      cable.scale.y = 30 - y;
    }
    // Les morceaux qui tombent.
    for (const t of tombes) {
      t.v += 15 * dt;
      t.m.position.y -= t.v * dt;
      t.m.rotation.z += t.r * dt;
    }
    // La caméra monte avec la tour.
    vue += (hautPile() - vue) * Math.min(1, dt * 3);
    const d = recul(camera, COURSE + 1.6, 10);
    camera.position.set(2, vue + 3.2, d);
    camera.lookAt(0, vue + 0.8, 0);
  });

  const lacher = async () => {
    if (fini || !vivant || !bloc) return;
    info.ecrire('');
    const dessous = etages[etages.length - 1];
    const g = Math.max(x, dessous.g);
    const d = Math.min(x + dessous.l, dessous.g + dessous.l);
    const y = hautPile() + H / 2;
    if (d - g <= 0.06) {
      fini = true;
      son.boum();
      bloc.userData.chute = true;
      tombes.push({ m: bloc, v: 0, r: sens * 2 });
      await attendre(1000);
      if (vivant) { vivant = false; if (!coupe) fin(pose); }
      return;
    }
    const parfait = Math.abs(x - dessous.g) < 0.1;
    const nouveau = parfait ? { g: dessous.g, l: dessous.l } : { g, l: d - g };
    // Le bloc posé (recoupé), et le morceau qui dépasse, qui tombe.
    scene.remove(bloc);
    nouveau.m = cube(nouveau.l, etages.length);
    nouveau.m.position.set(nouveau.g + nouveau.l / 2, y, 0);
    if (!parfait) {
      const reste = dessous.l - nouveau.l;
      if (reste > 0.02) {
        const morceau = cube(reste, etages.length);
        const gauche = x < dessous.g;
        morceau.position.set(gauche ? x + reste / 2 : x + dessous.l - reste / 2, y, 0);
        morceau.userData.chute = true;
        tombes.push({ m: morceau, v: 0, r: gauche ? 1.5 : -1.5 });
      }
    }
    etages.push(nouveau);
    pose++;
    affiche.textContent = pose;
    if (parfait) son.bon(); else son.pas();
    vitesse = Math.min(7.5, vitesse + 0.28);
    x = Math.random() < 0.5 ? -COURSE : COURSE - nouveau.l;
    sens = x === -COURSE ? 1 : -1;
    if (pose >= 25) { fini = true; bloc = null; await attendre(600); if (vivant) { vivant = false; if (!coupe) fin(pose); } return; }
    bloc = cube(nouveau.l, etages.length);
  };
  S.renderer.domElement.addEventListener('pointerdown', (e) => { e.preventDefault(); lacher(); });
  const clavier = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); lacher(); } };
  addEventListener('keydown', clavier);
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); S.arreter(); };
}

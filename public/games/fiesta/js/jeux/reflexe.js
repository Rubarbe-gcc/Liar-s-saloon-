/**
 * Duel au Soleil (3D) : une rue de western, deux duellistes dos à dos.
 * Attendre le « FEU ! », puis tirer (toucher l'écran, Espace). Trois manches,
 * la moyenne compte ; trop tôt = 1 seconde.
 */
import { el, attendre, aleatoire, son } from './outils.js';
import { scene3d, personnage, matiere, bandeau, recul, THREE } from './scene3d.js';

const MANCHES = 3;
const PENALITE = 1000;

function cactus(scene, x, z, h = 2) {
  const m = matiere(0x3f9a3a);
  const tronc = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, h, 6, 10), m);
  tronc.position.set(x, h / 2 + 0.3, z);
  for (const s of [-1, 1]) {
    const bras = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.6, 6, 8), m);
    bras.position.set(x + s * 0.5, h * 0.6 + s * 0.2, z);
    const coude = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.4, 6, 8), m);
    coude.rotation.z = Math.PI / 2; coude.position.set(x + s * 0.3, h * 0.45 + s * 0.2, z);
    scene.add(bras, coude);
  }
  tronc.castShadow = true;
  scene.add(tronc);
}

function maison(scene, x, z, c) {
  const h = 3 + Math.random() * 1.5;
  const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, h, 3), matiere(c));
  m.position.set(x, h / 2, z);
  const fronton = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1, 0.2), matiere(c));
  fronton.position.set(x, h + 0.4, z + (z > 0 ? -1.5 : 1.5));
  const porte = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.1), matiere(0x5a3a1a));
  porte.position.set(x, 0.8, z + (z > 0 ? -1.52 : 1.52));
  m.castShadow = true;
  scene.add(m, fronton, porte);
}

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false;
  const S = scene3d(zone, { fond: 0xffd28a, sol: 0xe0b070 });
  const { scene, camera } = S;
  scene.fog = new THREE.Fog(0xffd28a, 30, 80);
  // La rue : maisons des deux côtés, cactus, le soleil énorme au bout.
  for (let k = 0; k < 5; k++) {
    maison(scene, -12 + k * 6, -6, [0xb07a4a, 0xc89060, 0x9a6a3a][k % 3]);
    // Côté caméra, seulement aux bouts de la rue (sinon elles cachent le duel).
    if (k === 0 || k === 4) maison(scene, -12 + k * 6, 6, [0xc89060, 0x9a6a3a, 0xb07a4a][k % 3]);
  }
  cactus(scene, -16, -2); cactus(scene, 16, 2.5, 2.6); cactus(scene, 18, -3, 1.6);
  const soleil = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  soleil.position.set(0, 8, -45);
  scene.add(soleil);
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  const lautre = personnage('🤠', '#6b4a2a');
  lui.g.position.set(-4, 0, 0);
  lautre.g.position.set(4, 0, 0);
  lui.g.rotation.y = Math.PI / 2;
  lautre.g.rotation.y = -Math.PI / 2;
  scene.add(lui.g, lautre.g);
  // Un pistolet à la main de chacun.
  const pistolets = [lui, lautre].map((p) => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.45), matiere(0x333333, { metalness: 0.7 }));
    g.position.set(0.35, 0.7, 0.1);
    p.g.add(g);
    return g;
  });
  const eclair = new THREE.PointLight(0xffdd88, 0, 8);
  scene.add(eclair);
  camera.position.set(0, 2.2, 9);
  camera.lookAt(0, 1.2, 0);

  const texte = bandeau(zone, 'Prêt ?');
  const manches = el('div', 'mj-3d-hud', '<div class="mj-score"></div>');
  zone.appendChild(manches);
  const ligne = manches.querySelector('.mj-score');
  const temps = [];
  let etat = 'attente', t0 = 0, resoudre = null, tombe = 0, flash = 0;
  const tir = (e) => {
    e?.preventDefault?.();
    if (etat === 'attente' && resoudre) {
      son.mauvais();
      texte.ecrire('Trop tôt ! +1 seconde');
      const r = resoudre; resoudre = null; r(PENALITE);
    } else if (etat === 'feu' && resoudre) {
      son.boum();
      const ms = Math.round(performance.now() - t0);
      texte.ecrire(`${ms} ms !`);
      flash = 1; tombe = 0.001;
      const r = resoudre; resoudre = null; r(ms);
    }
  };
  S.renderer.domElement.addEventListener('pointerdown', tir);
  const touche = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) tir(e); };
  addEventListener('keydown', touche);

  S.boucle((dt, t) => {
    flash = Math.max(0, flash - dt * 5);
    eclair.intensity = flash * 40;
    eclair.position.set(-3.4, 1.2, 0.3);
    if (tombe > 0) { tombe = Math.min(1, tombe + dt * 3); lautre.g.rotation.z = -tombe * Math.PI / 2; lautre.g.position.y = tombe * 0.3; }
    // La caméra se rapproche quand ça va tirer.
    const pres = etat === 'feu' ? 1 : 0;
    const loin = recul(camera, 5.6, 9);
    camera.position.lerp(new THREE.Vector3(Math.sin(t * 0.2) * 0.6, 2 - pres * 0.4, loin - pres * 2.5), 1 - Math.exp(-dt * 4));
    camera.lookAt(0, 1.2, 0);
    pistolets[0].rotation.x = etat === 'feu' || flash > 0 ? -0.1 : 0.8;
    pistolets[1].rotation.x = etat === 'feu' ? -0.1 : 0.8;
    scene.background.setHex(etat === 'feu' ? 0xff9a5a : 0xffd28a);
  });

  (async () => {
    await attendre(800);
    for (let k = 0; k < MANCHES && vivant; k++) {
      etat = 'attente';
      tombe = 0; lautre.g.rotation.z = 0; lautre.g.position.y = 0;
      texte.ecrire('Attendez…');
      const ms = await new Promise((ok) => {
        resoudre = ok;
        setTimeout(() => {
          if (resoudre !== ok || !vivant) return;
          etat = 'feu';
          t0 = performance.now();
          texte.ecrire('FEU !');
          son.top();
          setTimeout(() => { if (resoudre === ok) { resoudre = null; ok(PENALITE); } }, 1500);
        }, aleatoire(1400, 3800));
      });
      etat = 'fini';
      temps.push(ms);
      ligne.textContent = temps.map((x) => (x >= PENALITE ? '❌' : `${x} ms`)).join(' · ');
      await attendre(1200);
    }
    if (vivant) { vivant = false; if (!coupe) fin(Math.round(temps.reduce((s, x) => s + x, 0) / temps.length)); }
  })();
  return () => { vivant = false; coupe = true; resoudre = null; removeEventListener('keydown', touche); S.arreter(); };
}

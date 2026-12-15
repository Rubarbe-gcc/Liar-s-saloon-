/**
 * Chrono à l'Aveugle (3D) : un grand chronomètre posé sur une table. Il faut
 * l'arrêter pile à 5,00 s ; son écran s'éteint après 1,5 s. Score : l'écart en ms.
 */
import { el, decompte, son } from './outils.js';
import { scene3d, personnage, matiere, panneau, bandeau, THREE } from './scene3d.js';

const CIBLE = 5000;

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, t0 = 0, parti = false, fini = false;
  const S = scene3d(zone, { fond: 0x3a2a5a, sol: 0x6b4a8a });
  const { scene, camera } = S;
  // Une salle : un mur, un projecteur, une table ronde.
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), matiere(0x4a3570));
  mur.position.set(0, 8, -6);
  scene.add(mur);
  const spot = new THREE.SpotLight(0xffffff, 60, 20, 0.5, 0.5);
  spot.position.set(0, 8, 3);
  spot.target.position.set(0, 1, 0);
  spot.castShadow = true;
  scene.add(spot, spot.target);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.15, 40), matiere(0xb07a4a));
  table.position.y = 1;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 1, 12), matiere(0x6b4a2a));
  pied.position.y = 0.5;
  table.receiveShadow = true;
  scene.add(table, pied);
  // Le chronomètre : un boîtier rond doré, un bouton en haut, l'écran.
  const chrono = new THREE.Group();
  const boitier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 48), matiere(0xffc83d, { metalness: 0.6, roughness: 0.3 }));
  boitier.rotation.x = Math.PI / 2;
  const cadran = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), matiere(0xffffff));
  cadran.position.z = 0.18;
  const bouton = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 16), matiere(0xff4d4d));
  bouton.position.y = 1.25;
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16), matiere(0xffc83d, { metalness: 0.6 }));
  anneau.position.y = 1.5;
  const aiguille = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.02), matiere(0xff4d4d));
  aiguille.geometry.translate(0, 0.38, 0);
  aiguille.position.z = 0.2;
  const ecran = panneau('0,00', { l: 1.2, h: 0.45, fond: '#1b0f3a', encre: '#7dffb0', plat: true });
  ecran.position.set(0, -0.35, 0.2);
  chrono.add(boitier, cadran, bouton, anneau, aiguille, ecran);
  chrono.position.set(0, 2.3, 0);
  boitier.castShadow = true;
  scene.add(chrono);
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.position.set(2.6, 0, 0.6);
  lui.g.rotation.y = -0.9;
  scene.add(lui.g);
  camera.position.set(0, 2.6, 5.2);
  camera.lookAt(0, 2.1, 0);

  const info = bandeau(zone, 'Objectif : 5,00 s');
  const hud = el('div', 'mj-3d-hud', '<button type="button" class="mj-gros" disabled>STOP</button>');
  zone.appendChild(hud);
  const stop = hud.querySelector('button');
  let appui = 0;
  const arreter = (e) => {
    e?.preventDefault?.();
    if (!parti || fini) return;
    fini = true;
    appui = 1;
    const t = Math.round(performance.now() - t0);
    const ecart = Math.abs(t - CIBLE);
    ecran.ecrire((t / 1000).toFixed(2).replace('.', ','));
    info.ecrire(ecart < 100 ? `Incroyable ! ${ecart} ms d’écart` : `${ecart} ms d’écart`);
    if (ecart < 150) son.bon(); else son.tic();
    stop.disabled = true;
    vivant = false;
    setTimeout(() => { if (!coupe) fin(ecart); }, 1500);
  };
  stop.addEventListener('pointerdown', arreter);
  S.renderer.domElement.addEventListener('pointerdown', arreter);
  const touche = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) arreter(e); };
  addEventListener('keydown', touche);

  let cache = false;
  S.boucle((dt) => {
    appui = Math.max(0, appui - dt * 4);
    bouton.position.y = 1.25 - Math.sin(appui * Math.PI) * 0.12;
    if (parti && !fini) {
      const t = performance.now() - t0;
      // L'aiguille fait un tour en 5 secondes… mais elle disparaît aussi.
      aiguille.rotation.z = -(t / CIBLE) * Math.PI * 2;
      aiguille.visible = t < 1500;
      if (t < 1500) ecran.ecrire((t / 1000).toFixed(2).replace('.', ','));
      else if (!cache) { cache = true; ecran.ecrire('?,??'); }
      if (t > 10000) arreter();
    }
    if (fini) aiguille.visible = true;
    chrono.rotation.y = Math.sin(performance.now() / 1500) * 0.08;
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    t0 = performance.now();
    parti = true;
    stop.disabled = false;
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', touche); S.arreter(); };
}

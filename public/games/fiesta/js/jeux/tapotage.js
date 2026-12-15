/**
 * Tapotage Turbo (3D) : chaque tape gonfle le ballon de son personnage avec
 * une pompe. Le plus de tapes en 8 secondes.
 */
import { el, decompte, minuterie, son } from './outils.js';
import { scene3d, personnage, matiere, panneau, arbres, nuages, THREE } from './scene3d.js';

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, pret = false, n = 0;
  const S = scene3d(zone, { fond: 0x9fdcff, sol: 0x74c74a });
  const { scene, camera } = S;
  arbres(scene, { n: 22, de: 12, a: 22 });
  nuages(scene);
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.position.set(-1.6, 0, 0);
  lui.g.rotation.y = 0.5;
  scene.add(lui.g);
  // La pompe : un corps, une tige qui monte et descend, un tuyau vers le ballon.
  const pompe = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1, 16), matiere(0x3f7fe0, { metalness: 0.3 }));
  corps.position.y = 0.5;
  const tige = new THREE.Group();
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), matiere(0xcccccc, { metalness: 0.7 }));
  barre.position.y = 0.4;
  const poignee = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), matiere(0x222222));
  poignee.rotation.z = Math.PI / 2; poignee.position.y = 0.8;
  tige.add(barre, poignee);
  tige.position.y = 1;
  const pied = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.4), matiere(0x3f7fe0));
  pompe.add(corps, tige, pied);
  pompe.position.set(-0.7, 0, 0.3);
  corps.castShadow = true;
  scene.add(pompe);
  const tuyau = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.04, 6, 20, Math.PI), matiere(0x222222));
  tuyau.position.set(0.15, 0.05, 0.3);
  scene.add(tuyau);
  // Le ballon, à la couleur du joueur, qui grossit à chaque tape.
  const ballon = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), matiere(j.couleur, { roughness: 0.25, metalness: 0.05 }));
  ballon.castShadow = true;
  scene.add(ballon);
  const noeud = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 10), matiere(j.couleur));
  scene.add(noeud);
  const compteur = panneau('0', { l: 1.6, h: 0.9 });
  scene.add(compteur);
  let taille = 0.25, vise = 0.25, pompage = 0;
  camera.position.set(0.4, 2.6, 7.5);
  camera.lookAt(0.6, 1.6, 0);

  const hud = el('div', 'mj-3d-hud', '<button type="button" class="mj-gros" disabled>TAPE !</button>');
  zone.appendChild(hud);
  const bouton = hud.querySelector('button');
  const taper = (e) => {
    e?.preventDefault?.();
    if (!pret) return;
    n++;
    vise = 0.25 + Math.sqrt(n) * 0.24;
    pompage = 1;
    compteur.ecrire(String(n));
    son.tape();
    bouton.classList.remove('frappe'); void bouton.offsetWidth; bouton.classList.add('frappe');
  };
  bouton.addEventListener('pointerdown', taper);
  S.renderer.domElement.addEventListener('pointerdown', taper);
  const touche = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) taper(e); };
  addEventListener('keydown', touche);

  S.boucle((dt, t) => {
    taille += (vise - taille) * Math.min(1, dt * 10);
    pompage = Math.max(0, pompage - dt * 6);
    tige.position.y = 1 - Math.sin(pompage * Math.PI) * 0.45;
    lui.corps.rotation.x = Math.sin(pompage * Math.PI) * 0.25;
    const r = Math.min(3, taille);
    ballon.scale.set(r, r * 1.08, r);
    ballon.position.set(1.4 + r * 0.6, 0.35 + r * 1.08 + Math.sin(t * 2) * 0.05, 0);
    noeud.position.set(ballon.position.x, ballon.position.y - r * 1.08 - 0.05, 0);
    noeud.rotation.x = Math.PI;
    compteur.position.set(ballon.position.x, ballon.position.y + r * 1.08 + 0.7, 0.2);
    camera.position.lerp(new THREE.Vector3(0.6 + r * 0.4, 2.4 + r * 0.6, 7 + r * 1.6), 1 - Math.exp(-dt * 3));
    camera.lookAt(0.8 + r * 0.3, 1.2 + r * 0.7, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    bouton.disabled = false;
    minuterie(zone, 8, () => { pret = false; bouton.disabled = true; son.boum(); if (vivant) { vivant = false; setTimeout(() => { if (!coupe) fin(n); }, 600); } });
  })();
  return () => { vivant = false; coupe = true; pret = false; removeEventListener('keydown', touche); S.arreter(); };
}

/**
 * Mémo Couleurs (3D) : quatre gros champignons lumineux. Regarder la suite,
 * la rejouer (toucher les champignons, ou 1 à 4) ; elle s'allonge à chaque
 * réussite. Score : la plus longue suite réussie.
 */
import { attendre, son } from './outils.js';
import { scene3d, personnage, matiere, toucher, bandeau, arbres, recul, THREE } from './scene3d.js';

const TEINTES = [0xff4d5e, 0x3f8cff, 0x3ecf6e, 0xffc83d];

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false;
  const S = scene3d(zone, { fond: 0x2c2060, sol: 0x3a5a3a });
  const { scene, camera } = S;
  scene.fog = new THREE.Fog(0x2c2060, 18, 50);
  arbres(scene, { n: 20, de: 10, a: 18 });
  // Des lucioles.
  const lucioles = Array.from({ length: 30 }, () => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff27a }));
    l.position.set((Math.random() - 0.5) * 16, 0.5 + Math.random() * 3, -4 + Math.random() * 6);
    l.userData.p = Math.random() * 6;
    scene.add(l);
    return l;
  });
  const pads = TEINTES.map((c, k) => {
    const g = new THREE.Group();
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1, 16), matiere(0xf3ead8));
    pied.position.y = 0.5;
    const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.08 });
    const chapeau = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    chapeau.scale.set(1, 0.6, 1);
    chapeau.position.y = 0.95;
    chapeau.castShadow = true;
    for (let p = 0; p < 5; p++) {
      const pois = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), matiere(0xffffff));
      const a = (p / 5) * Math.PI * 2;
      pois.position.set(Math.cos(a) * 0.55, 1.37, Math.sin(a) * 0.55);
      g.add(pois);
    }
    const lumiere = new THREE.PointLight(c, 0, 6);
    lumiere.position.y = 2;
    g.add(pied, chapeau, lumiere);
    g.position.set(-3.45 + k * 2.3, 0, 0);
    g.mat = mat; g.lumiere = lumiere; g.k = k; g.eclat = 0;
    scene.add(g);
    return g;
  });
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.position.set(0, 0, 2.4);
  lui.g.rotation.y = Math.PI;
  scene.add(lui.g);

  const info = bandeau(zone, 'Regardez bien…');
  const suite = [];
  let attente = null, pos = 0, reussies = 0;
  const allumer = async (k, ms = 380) => {
    pads[k].eclat = 1;
    son.couleur(k);
    await attendre(ms);
    pads[k].eclat = Math.min(pads[k].eclat, 0.4);
  };
  const terminer = () => {
    if (!vivant) return;
    vivant = false;
    info.ecrire(`Suite de ${reussies} couleur${reussies > 1 ? 's' : ''} !`);
    setTimeout(() => { if (!coupe) fin(reussies); }, 1200);
  };
  const manche = async () => {
    if (!vivant) return;
    suite.push(Math.floor(Math.random() * 4));
    if (suite.length === 1) suite.push(Math.floor(Math.random() * 4), Math.floor(Math.random() * 4));
    info.ecrire('Regardez bien…');
    await attendre(600);
    const ms = Math.max(200, 420 - suite.length * 18);
    for (const k of suite) { if (!vivant) return; await allumer(k, ms); await attendre(ms / 3); }
    info.ecrire('À vous !');
    attente = [...suite];
    pos = 0;
  };
  const jouer = async (k) => {
    if (!attente || !vivant || k < 0) return;
    allumer(k, 200);
    lui.corps.rotation.x = 0.3;
    if (k !== attente[pos]) { attente = null; son.mauvais(); terminer(); return; }
    pos++;
    if (pos === attente.length) {
      attente = null;
      reussies = suite.length;
      info.ecrire('Bravo !');
      son.bon();
      await attendre(600);
      if (reussies >= 20) { terminer(); return; }
      manche();
    }
  };
  const arret = toucher(S, pads, (g) => g && jouer(g.k));
  const touche = (e) => { if (!e.repeat && '1234'.includes(e.key) && e.key !== '') { e.preventDefault(); jouer('1234'.indexOf(e.key)); } };
  addEventListener('keydown', touche);

  S.boucle((dt, t) => {
    for (const g of pads) {
      g.eclat = Math.max(0, g.eclat - dt * 1.5);
      g.mat.emissiveIntensity = 0.08 + g.eclat * 1.4;
      g.lumiere.intensity = g.eclat * 25;
      g.scale.setScalar(1 + g.eclat * 0.12);
    }
    for (const l of lucioles) l.position.y += Math.sin(t * 2 + l.userData.p) * 0.004;
    lui.corps.rotation.x *= Math.exp(-dt * 6);
    const d = recul(camera, 4.6, 7);
    camera.position.set(0, 2.6 + d * 0.2, d);
    camera.lookAt(0, 0.9, 0);
  });

  manche();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', touche); arret(); S.arreter(); };
}

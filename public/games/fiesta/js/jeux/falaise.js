/**
 * Pile au Bord (3D) : le chariot fonce vers le bord de la falaise, on
 * freine ; il glisse encore (plus il va vite, plus il glisse). Score : la
 * distance au bord en centimètres (999 s'il tombe). Le meilleur de deux essais.
 */
import { el, decompte, son, attendre, aleatoire } from './outils.js';
import { scene3d, personnage, matiere, bandeau, THREE } from './scene3d.js';

const LONGUEUR = 1000;     // la piste, en cm
const TOMBE = 999;
const FREIN = 2600;        // la décélération (cm/s²)
const M = 0.02;            // 1 cm = 2 cm dans la scène : la piste fait 20 m

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false;
  const S = scene3d(zone, { fond: 0x8ecbff, sol: null });
  const { scene, camera } = S;
  // Le plateau rocheux, le bord, la mer tout en bas.
  const roc = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 26), matiere(0x9a8a6a, { roughness: 1 }));
  roc.position.set(0, -5, -LONGUEUR * M + 13);
  roc.receiveShadow = true;
  const herbe = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 26), matiere(0x7ccc55));
  herbe.position.set(0, 0.01, roc.position.z);
  herbe.receiveShadow = true;
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), matiere(0x2f8fd8, { roughness: 0.2, metalness: 0.1 }));
  mer.rotation.x = -Math.PI / 2; mer.position.y = -10;
  scene.add(roc, herbe, mer);
  // Les rails jusqu'au bord, et des marques tous les mètres.
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, LONGUEUR * M + 3), matiere(0x888888, { metalness: 0.7 }));
    r.position.set(s * 0.6, 0.08, -(LONGUEUR * M) / 2 + 1.5);
    scene.add(r);
  }
  for (let k = 1; k <= 4; k++) {
    const marque = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.08), matiere(k === 1 ? 0xff4d4d : 0xffffff));
    marque.position.set(0, 0.04, -LONGUEUR * M + k * 1);
    scene.add(marque);
  }
  const panneauDanger = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), matiere(0xffc83d));
  panneauDanger.position.set(2.2, 1.6, -LONGUEUR * M + 0.5);
  panneauDanger.rotation.z = Math.PI / 4;
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), matiere(0x666666));
  poteau.position.set(2.2, 0.8, -LONGUEUR * M + 0.5);
  scene.add(panneauDanger, poteau);
  // Le chariot et son passager.
  const chariot = new THREE.Group();
  const caisse = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.8), matiere(0xff4d5e, { metalness: 0.3 }));
  caisse.position.y = 0.75;
  caisse.castShadow = true;
  chariot.add(caisse);
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.15, 14), matiere(0x333333));
    r.rotation.z = Math.PI / 2; r.position.set(x, 0.3, z);
    chariot.add(r);
  }
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.scale.setScalar(0.8);
  lui.g.position.y = 0.75;
  lui.g.rotation.y = Math.PI;
  chariot.add(lui.g);
  scene.add(chariot);

  const titre = bandeau(zone, 'Essai 1/2');
  const hud = el('div', 'mj-3d-hud', '<button type="button" class="mj-gros" disabled>FREINE !</button>');
  zone.appendChild(hud);
  const bouton = hud.querySelector('button');
  let x = 0, chute = 0, etincelles = 0;
  const placer = () => {
    chariot.position.set(0, -(Math.max(0, chute) ** 2) * 6, -x * M);
    chariot.rotation.x = -Math.min(1.3, chute * 2);
  };

  S.boucle((dt, t) => {
    placer();
    lui.corps.rotation.x = etincelles > 0 ? -0.4 : 0;
    etincelles = Math.max(0, etincelles - dt);
    caisse.position.y = 0.75 + (etincelles > 0 ? Math.sin(t * 60) * 0.02 : 0);
    const z = chariot.position.z;
    camera.position.set(4, 3.2, z + 6);
    camera.lookAt(0, 0.5, z - 3);
  });

  const essai = (n) => new Promise((resoudre) => {
    x = 0; chute = 0;
    let v = aleatoire(260, 330);
    const acc = aleatoire(300, 420);
    let freine = false;
    let dernier = performance.now();
    titre.ecrire(`Essai ${n}/2`);
    bouton.disabled = false;
    const freiner = (e) => { e?.preventDefault?.(); if (!freine) { freine = true; etincelles = 9; son.tape(); bouton.disabled = true; } };
    bouton.onpointerdown = freiner;
    S.renderer.domElement.onpointerdown = freiner;
    const clavier = (e) => { if (!e.repeat && (e.code === 'Space' || e.key === 'Enter')) freiner(e); };
    addEventListener('keydown', clavier);
    // Le calcul suit l'horloge (par petits pas), indépendamment des images.
    const id = setInterval(() => {
      if (!vivant) { clearInterval(id); removeEventListener('keydown', clavier); return; }
      const now = performance.now();
      let reste = Math.min(0.1, (now - dernier) / 1000);
      dernier = now;
      while (reste > 0) {
        const dt = Math.min(0.01, reste);
        reste -= dt;
        if (freine) v = Math.max(0, v - FREIN * dt); else v += acc * dt;
        x += v * dt;
      }
      if (x > LONGUEUR) {
        clearInterval(id);
        removeEventListener('keydown', clavier);
        bouton.disabled = true;
        etincelles = 0;
        son.mauvais();
        titre.ecrire('Plouf ! Tombé…');
        const t1 = performance.now();
        const tombe = setInterval(() => { chute = (performance.now() - t1) / 1000; if (chute > 1.4) clearInterval(tombe); }, 16);
        resoudre(TOMBE);
        return;
      }
      if (freine && v === 0) {
        clearInterval(id);
        removeEventListener('keydown', clavier);
        etincelles = 0;
        const d = Math.round(LONGUEUR - x);
        titre.ecrire(`${d} cm du bord`);
        if (d < 30) son.fanfare(); else son.bon();
        resoudre(d);
      }
    }, 16);
  });

  const scores = [];
  (async () => {
    await decompte(zone, () => vivant);
    for (let n = 1; n <= 2 && vivant; n++) {
      scores.push(await essai(n));
      await attendre(1500);
    }
    if (!vivant) return;
    vivant = false;
    if (!coupe) fin(Math.min(...scores));
  })();
  return () => { vivant = false; coupe = true; S.arreter(); };
}

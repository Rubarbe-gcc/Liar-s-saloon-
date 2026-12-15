/**
 * Paires Express (3D) : douze cartes posées sur une table ; on les retourne
 * deux par deux pour retrouver les six paires. Une erreur coûte une seconde.
 * Score : le temps en ms (60 s au plus).
 */
import { el, decompte, son, attendre } from './outils.js';
import { scene3d, matiere, texteEmoji, toucher, recul, THREE } from './scene3d.js';

const MOTIFS = ['🍒', '🐙', '🚀', '🌵', '🎸', '🍩', '🦄', '⚽', '🌈', '🐸'];
const PENALITE = 1000;
const MAX = 60000;

export function demarrer(zone, { fin }) {
  let vivant = true, coupe = false, joue = false, t0 = 0, erreurs = 0, trouvees = 0, ouvertes = [];
  const motifs = [...MOTIFS].sort(() => Math.random() - 0.5).slice(0, 6);
  const jeu = [...motifs, ...motifs].sort(() => Math.random() - 0.5);
  const S = scene3d(zone, { fond: 0x3a2a5a, sol: null });
  const { scene, camera } = S;
  // Le tapis vert de la table de jeu.
  const tapis = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 7), matiere(0x1f7a4a, { roughness: 1 }));
  tapis.position.y = -0.15;
  tapis.receiveShadow = true;
  const bord = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 7.6), matiere(0x6b3a1a));
  bord.position.y = -0.3;
  scene.add(tapis, bord);
  const dos = new THREE.MeshStandardMaterial({ color: 0xff5c8a, roughness: 0.5 });
  const cartes = jeu.map((g, k) => {
    const c = new THREE.Group();
    const corps = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 2), [matiere(0xffffff), matiere(0xffffff), dos, new THREE.MeshStandardMaterial({ color: 0xffffff }), matiere(0xffffff), matiere(0xffffff)]);
    corps.castShadow = true;
    // La face cachée (dessous) porte le motif.
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: texteEmoji(g), transparent: true }));
    face.rotation.x = Math.PI / 2; face.position.y = -0.035;
    const etoile = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: texteEmoji('⭐'), transparent: true }));
    etoile.rotation.x = -Math.PI / 2; etoile.position.y = 0.035;
    c.add(corps, face, etoile);
    c.position.set(-3.15 + (k % 4) * 2.1, 0.03, -2.4 + Math.floor(k / 4) * 2.4);
    c.k = k; c.vue = false; c.ok = false; c.angle = 0; c.saut = 0;
    scene.add(c);
    return c;
  });

  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0,0 s</div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  const temps = () => Math.min(MAX, Math.round(performance.now() - t0) + erreurs * PENALITE);
  const horloge = setInterval(() => { if (joue) { affiche.textContent = `${(temps() / 1000).toFixed(1).replace('.', ',')} s`; if (temps() >= MAX) terminer(); } }, 100);
  const terminer = () => {
    if (!vivant) return;
    vivant = false;
    joue = false;
    clearInterval(horloge);
    const t = temps();
    affiche.textContent = `${(t / 1000).toFixed(1).replace('.', ',')} s`;
    setTimeout(() => { if (!coupe) fin(t); }, 900);
  };
  const retourner = async (c) => {
    if (!c || !joue || c.vue || ouvertes.length >= 2) return;
    c.vue = true;
    son.tic();
    ouvertes.push(c);
    if (ouvertes.length < 2) return;
    const [a, b] = ouvertes;
    if (jeu[a.k] === jeu[b.k]) {
      a.ok = b.ok = true;
      a.saut = b.saut = 1;
      son.bon();
      ouvertes = [];
      trouvees += 1;
      if (trouvees === motifs.length) { son.fanfare(); terminer(); }
      return;
    }
    erreurs += 1;
    son.mauvais();
    await attendre(650);
    a.vue = b.vue = false;
    ouvertes = [];
  };
  const arret = toucher(S, cartes, (c) => retourner(c));

  S.boucle((dt) => {
    for (const c of cartes) {
      c.angle += ((c.vue ? Math.PI : 0) - c.angle) * Math.min(1, dt * 12);
      c.rotation.z = c.angle;
      c.saut = Math.max(0, c.saut - dt * 2);
      c.position.y = 0.03 + Math.sin(c.angle) * 0.6 + Math.sin(c.saut * Math.PI) * 0.4;
    }
    const d = recul(camera, 4.6, 6);
    camera.position.set(0, d * 1.05, d * 0.55);
    camera.lookAt(0, 0, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    t0 = performance.now();
    joue = true;
  })();
  return () => { vivant = false; coupe = true; joue = false; clearInterval(horloge); arret(); S.arreter(); };
}

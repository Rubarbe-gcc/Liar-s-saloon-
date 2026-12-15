/**
 * Calcul Éclair (3D) : la question s'écrit au tableau noir, quatre gros
 * blocs portent les réponses. On touche le bon bloc (ou 1 à 4). Le plus de
 * bonnes réponses en 15 secondes ; une erreur coûte un point.
 */
import { el, decompte, minuterie, son, entre, choisir, envol } from './outils.js';
import { scene3d, personnage, matiere, panneau, toucher, aLEcran, recul, THREE } from './scene3d.js';

function question() {
  const op = choisir(['+', '+', '−', '×']);
  let a, b, r;
  if (op === '+') { a = entre(2, 30); b = entre(2, 30); r = a + b; }
  else if (op === '−') { a = entre(10, 40); b = entre(1, a); r = a - b; }
  else { a = entre(2, 9); b = entre(2, 9); r = a * b; }
  const choix = new Set([r]);
  while (choix.size < 4) {
    const faux = r + choisir([-10, -2, -1, 1, 2, 10, 3, -3]);
    if (faux >= 0) choix.add(faux);
  }
  return { texte: `${a} ${op} ${b}`, r, choix: [...choix].sort(() => Math.random() - 0.5) };
}

const TEINTES = [0xff5c8a, 0x3f8cff, 0x3ecf6e, 0xffc83d];

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, joue = false, points = 0;
  const S = scene3d(zone, { fond: 0xf3e4c8, sol: 0xc8a06a });
  const { scene, camera } = S;
  // La classe : mur, tableau noir, estrade.
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), matiere(0xf6d9a8));
  mur.position.set(0, 6, -4);
  scene.add(mur);
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.9, 0.15), matiere(0x8a5a2b));
  cadre.position.set(0, 4.2, -3.9);
  const tableau = panneau('?', { l: 7, h: 2.5, fond: '#21463a', encre: '#ffffff', plat: true });
  tableau.position.set(0, 4.2, -3.8);
  scene.add(cadre, tableau);
  const sol = new THREE.Mesh(new THREE.BoxGeometry(30, 0.1, 14), matiere(0xc8a06a));
  sol.position.set(0, 0, 2);
  sol.receiveShadow = true;
  scene.add(sol);
  // Les quatre blocs de réponse.
  const blocs = TEINTES.map((c, k) => {
    const g = new THREE.Group();
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), matiere(c, { roughness: 0.4 }));
    cube.castShadow = true;
    const face = panneau('', { l: 1.4, h: 1.0, fond: null, encre: '#ffffff', plat: true });
    face.position.z = 0.81;
    const num = panneau(String(k + 1), { l: 0.5, h: 0.32, fond: 'rgba(0,0,0,.35)', plat: true });
    num.position.set(0, -0.6, 0.82);
    g.add(cube, face, num);
    g.position.set(-3.3 + k * 2.2, 0.85, 0.6);
    g.face = face;
    g.k = k;
    g.saut = 0;
    scene.add(g);
    return g;
  });
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.position.set(4.6, 0, -1.6);
  lui.g.rotation.y = -0.6;
  scene.add(lui.g);
  camera.position.set(0, 3.2, 8);
  camera.lookAt(0, 2.2, 0);

  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0</div>');
  zone.appendChild(hud);
  const score = hud.querySelector('.mj-score');
  let actuelle = null;
  const suivante = () => {
    actuelle = question();
    tableau.ecrire(`${actuelle.texte} = ?`);
    blocs.forEach((b, k) => b.face.ecrire(String(actuelle.choix[k])));
  };
  const repondre = (b) => {
    if (!b || !joue) return;
    const juste = actuelle.choix[b.k] === actuelle.r;
    points = Math.max(0, points + (juste ? 1 : -1));
    score.textContent = points;
    b.saut = 1;
    const p = aLEcran(S, b.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
    envol(zone, p.x, p.y, juste ? '+1' : '−1', juste ? 'bon' : 'mauvais');
    if (juste) son.bon(); else son.mauvais();
    lui.corps.rotation.z = juste ? 0 : 0.3;
    suivante();
  };
  const arret = toucher(S, blocs, (b) => repondre(b));
  const touche = (e) => { const k = '1234'.indexOf(e.key); if (k >= 0 && !e.repeat) { e.preventDefault(); repondre(blocs[k]); } };
  addEventListener('keydown', touche);

  S.boucle((dt, t) => {
    const d = recul(camera, 4.8, 8);
    camera.position.set(0, 2.2 + d * 0.12, d);
    camera.lookAt(0, 2.2, 0);
    for (const b of blocs) {
      b.saut = Math.max(0, b.saut - dt * 3);
      b.position.y = 0.85 + Math.sin(b.saut * Math.PI) * 0.6;
      b.rotation.y = Math.sin(t * 1.5 + b.k) * 0.08;
    }
    lui.corps.rotation.z *= Math.exp(-dt * 4);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    suivante();
    minuterie(zone, 15, () => { joue = false; if (vivant) { vivant = false; if (!coupe) fin(points); } });
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', touche); arret(); S.arreter(); };
}

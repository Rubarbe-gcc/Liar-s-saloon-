/**
 * Le Chat et les Souris (3D, 1 contre tous) : trois manches ; à chaque
 * manche, la souris choisit un trou dans la plinthe, le chat choisit où
 * bondir, sans se voir. Les choix tiennent dans un seul nombre (un chiffre
 * par manche, base 4), confrontés à la fin (minijeux.js, resoudre).
 */
import { son, attendre } from './outils.js';
import { coder, MANCHES_CHAT, TROUS_CHAT } from '../../../../shared/fiesta/minijeux.js';
import { scene3d, matiere, texteEmoji, panneau, toucher, bandeau, recul, THREE } from './scene3d.js';

export function demarrer(zone, { fin, ctx }) {
  let vivant = true, coupe = false;
  const choix = [];
  const chat = ctx?.role === 'solo';
  const S = scene3d(zone, { fond: 0xf3e0c0, sol: null });
  const { scene, camera } = S;
  // La cuisine : parquet, mur à plinthe percée de quatre trous de souris.
  const parquet = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), matiere(0xb5803a));
  parquet.rotation.x = -Math.PI / 2;
  parquet.receiveShadow = true;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), matiere(0xf6d9a8));
  mur.position.set(0, 5, -3);
  const plinthe = new THREE.Mesh(new THREE.BoxGeometry(30, 0.6, 0.1), matiere(0x8a5a2b));
  plinthe.position.set(0, 0.3, -2.95);
  scene.add(parquet, mur, plinthe);
  const trous = Array.from({ length: TROUS_CHAT }, (_, k) => {
    const g = new THREE.Group();
    const forme = new THREE.Shape();
    forme.moveTo(-0.6, 0); forme.lineTo(-0.6, 0.6); forme.absarc(0, 0.6, 0.6, Math.PI, 0, true); forme.lineTo(0.6, 0); forme.lineTo(-0.6, 0);
    const trou = new THREE.Mesh(new THREE.ShapeGeometry(forme), new THREE.MeshBasicMaterial({ color: 0x1a1008 }));
    trou.position.z = 0.03;
    // Un grand cadre invisible pour toucher facilement.
    const cadre = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2), new THREE.MeshBasicMaterial({ visible: false }));
    cadre.position.y = 0.8;
    const num = panneau(String(k + 1), { l: 0.5, h: 0.4, fond: 'rgba(27,15,58,.8)' });
    num.position.set(0, 1.7, 0.2);
    g.add(trou, cadre, num);
    g.position.set(-3.6 + k * 2.4, 0, -2.93);
    g.k = k;
    scene.add(g);
    return g;
  });
  // Le fromage au milieu de la pièce, et le chat (ou la souris) qui attend.
  const fromage = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 3, 1, false, 0, Math.PI / 2.5), matiere(0xffd23f));
  fromage.position.set(0, 0.25, 0.8);
  scene.add(fromage);
  const repos = new THREE.Vector3(0, chat ? 0.8 : 0.5, 2.2);
  const moi = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji(chat ? '🐱' : '🐭'), transparent: true }));
  moi.scale.set(chat ? 1.6 : 1, chat ? 1.6 : 1, 1);
  moi.position.copy(repos);
  scene.add(moi);

  const consigne = bandeau(zone, chat ? 'Vous êtes le chat 🐱 : où bondir ?' : 'Vous êtes une souris 🐭 : où vous cacher ?');
  consigne.el.classList.add('consigne-role');
  const hud = document.createElement('div');
  hud.className = 'mj-3d-hud';
  hud.innerHTML = `<div class="mj-score">Manche 1/${MANCHES_CHAT}</div><div class="faits mj-score" style="margin-top:auto"></div>`;
  zone.appendChild(hud);
  const titre = hud.querySelector('.mj-score');
  const faits = hud.querySelector('.faits');
  let saut = null, libre = true;
  const choisir = async (k) => {
    if (!vivant || !libre || choix.length >= MANCHES_CHAT || !(k >= 0 && k < TROUS_CHAT)) return;
    libre = false;
    choix.push(k);
    son.tic();
    saut = { de: moi.position.clone(), vers: trous[k].position.clone().add(new THREE.Vector3(0, 0.5, 0.5)), t: 0 };
    faits.textContent = choix.map((x, i) => `M${i + 1} : trou ${x + 1}`).join(' · ');
    await attendre(700);
    if (!vivant) return;
    if (choix.length >= MANCHES_CHAT) {
      vivant = false;
      titre.textContent = chat ? 'Prêt à bondir… 🐾' : 'Bien caché… 🤫';
      son.bon();
      setTimeout(() => { if (!coupe) fin(coder(choix, TROUS_CHAT)); }, 700);
      return;
    }
    saut = null;
    moi.position.copy(repos);
    titre.textContent = `Manche ${choix.length + 1}/${MANCHES_CHAT}`;
    libre = true;
  };
  const arret = toucher(S, trous, (g) => g && choisir(g.k));
  const clavier = (e) => { if (!e.repeat) choisir(Number(e.key) - 1); };
  addEventListener('keydown', clavier);

  S.boucle((dt, t) => {
    if (saut) {
      saut.t = Math.min(1, saut.t + dt * 2.5);
      moi.position.lerpVectors(saut.de, saut.vers, saut.t);
      moi.position.y += Math.sin(saut.t * Math.PI) * (chat ? 1.6 : 0.6);
    } else moi.position.y = repos.y + Math.abs(Math.sin(t * 3)) * 0.08;
    const d = recul(camera, 5, 6);
    camera.position.set(0, 3.4, d * 0.85);
    camera.lookAt(0, 0.5, -1.8);
  });
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); arret(); S.arreter(); };
}

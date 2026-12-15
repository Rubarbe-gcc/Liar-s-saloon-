/**
 * Pizza Express (3D, 2 contre 2) : dans la pizzeria, la pâte est sur le
 * comptoir ; on pose les garnitures dans l'ordre de la commande. Une erreur
 * jette la pizza. Le plus de pizzas en 20 secondes.
 */
import { el, decompte, minuterie, son, entre } from './outils.js';
import { scene3d, personnage, matiere, texteEmoji, recul, THREE } from './scene3d.js';

const GARNITURES = ['🍅', '🧀', '🍄', '🫒', '🌶️', '🌿'];

export function demarrer(zone, { fin, ctx, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, joue = false, pizzas = 0, commande = [], k = 0;
  const S = scene3d(zone, { fond: 0xf3d9b0, sol: null });
  const { scene, camera } = S;
  // La pizzeria : carrelage, comptoir, four en briques au fond.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), matiere(0xe8e0d0));
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), matiere(0xf6e6c8));
  mur.position.set(0, 6, -5);
  const four = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matiere(0xb5523b));
  four.position.set(-3.5, 1.6, -4.2);
  const bouche = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  bouche.position.set(-3.5, 1.65, -2.05);
  const socleFour = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 4), matiere(0x9a8a7a));
  socleFour.position.set(-3.5, 0.8, -4.2);
  const comptoir = new THREE.Mesh(new THREE.BoxGeometry(6, 1.2, 2.4), matiere(0x8a5a2b));
  comptoir.position.set(0, 0.6, 0);
  const plateau = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 2.6), matiere(0xeeeeee, { roughness: 0.3 }));
  plateau.position.set(0, 1.25, 0);
  plateau.receiveShadow = true;
  scene.add(sol, mur, four, bouche, socleFour, comptoir, plateau);
  const feu = new THREE.PointLight(0xff8a2a, 15, 6);
  feu.position.set(-3.5, 1.5, -1.6);
  scene.add(feu);
  // La pâte et sa sauce.
  const pizza = new THREE.Group();
  const pate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, 0.12, 40), matiere(0xf0c878));
  const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.02, 40), matiere(0xd83a2a));
  sauce.position.y = 0.07;
  pate.castShadow = true;
  pizza.add(pate, sauce);
  pizza.position.set(0, 1.36, 0.2);
  scene.add(pizza);
  const posees = [];
  // Le pizzaïolo (et son coéquipier qui regarde).
  const equipe = (ctx?.equipe || []).map((i) => joueurs[i]).filter(Boolean);
  const j = joueurs[moi] || equipe[0] || { avatar: '🙂', couleur: '#ff5c8a' };
  const chef = personnage(j.avatar, j.couleur);
  chef.g.position.set(0.2, 0, -1.8);
  const toque = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.45, 16), matiere(0xffffff));
  toque.position.y = 2.25;
  chef.g.add(toque);
  scene.add(chef.g);
  const autre = equipe.find((x) => x !== j);
  if (autre) { const p = personnage(autre.avatar, autre.couleur); p.g.position.set(3.4, 0, -1.4); p.g.rotation.y = -0.6; scene.add(p.g); }

  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">🍕 0</div><div class="commande"></div>
    <div class="garnitures" style="margin-top:auto;pointer-events:auto">${GARNITURES.map((g) => `<button type="button" data-g="${g}">${g}</button>`).join('')}</div>`);
  zone.appendChild(hud);
  const affCommande = hud.querySelector('.commande');
  const affiche = hud.querySelector('.mj-score');
  let rate = 0, servie = 0;
  const vider = () => { for (const p of posees) pizza.remove(p); posees.length = 0; };
  const montrer = () => { affCommande.innerHTML = commande.map((g, i) => `<span class="${i < k ? 'fait' : i === k ? 'suivant' : ''}">${g}</span>`).join(''); };
  const nouvelle = () => {
    const n = Math.min(5, 3 + Math.floor(pizzas / 2));
    commande = Array.from({ length: n }, () => GARNITURES[entre(0, GARNITURES.length - 1)]);
    k = 0;
    vider();
    servie = 0;
    montrer();
  };
  hud.querySelector('.garnitures').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-g]');
    if (!b || !joue) return;
    e.preventDefault();
    if (b.dataset.g !== commande[k]) {
      son.mauvais();
      k = 0;
      vider();
      rate = 1;
      montrer();
      return;
    }
    // La garniture tombe sur la pizza, à une place au hasard.
    for (let n = 0; n < 3; n++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji(b.dataset.g), transparent: true }));
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.65;
      s.scale.set(0.42, 0.42, 1);
      s.position.set(Math.cos(a) * r, 1.2, Math.sin(a) * r);
      s.userData.y = 0.2;
      pizza.add(s); posees.push(s);
    }
    k += 1;
    son.tic();
    chef.corps.rotation.x = 0.3;
    montrer();
    if (k === commande.length) {
      pizzas += 1;
      affiche.textContent = `🍕 ${pizzas}`;
      son.bon();
      servie = 0.001;
      setTimeout(() => { if (joue) nouvelle(); }, 300);
    }
  });

  S.boucle((dt, t) => {
    for (const s of posees) s.position.y += (s.userData.y - s.position.y) * Math.min(1, dt * 14);
    rate = Math.max(0, rate - dt * 3);
    pizza.position.x = Math.sin(t * 50) * rate * 0.1;
    if (servie > 0) { servie = Math.min(1, servie + dt * 4); pizza.rotation.y += dt * 12; pizza.position.y = 1.36 + Math.sin(servie * Math.PI) * 0.5; }
    else { pizza.rotation.y = 0; pizza.position.y = 1.36; }
    chef.corps.rotation.x *= Math.exp(-dt * 8);
    feu.intensity = 12 + Math.sin(t * 9) * 3;
    const d = recul(camera, 3.6, 5.5);
    camera.position.set(0, 4.2, d);
    camera.lookAt(0, 1.1, -0.4);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    nouvelle();
    minuterie(zone, 20, () => { joue = false; if (vivant) { vivant = false; if (!coupe) fin(pizzas); } });
  })();
  return () => { vivant = false; coupe = true; joue = false; S.arreter(); };
}

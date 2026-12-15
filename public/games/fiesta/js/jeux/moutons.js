/**
 * Compte les Moutons (3D) : dans le pré, les moutons traversent et sautent
 * la barrière ; des loups se glissent parmi eux (ils ne comptent pas).
 * Combien de moutons ? Score : l'écart.
 */
import { el, attendre, entre, son } from './outils.js';
import { scene3d, matiere, bandeau, nuages, recul, THREE } from './scene3d.js';

function mouton() {
  const g = new THREE.Group();
  const laine = matiere(0xffffff, { roughness: 1 });
  for (const [x, y, z, r] of [[0, 0.75, 0, 0.5], [0.35, 0.8, 0.15, 0.38], [-0.35, 0.8, -0.1, 0.38], [0.1, 1.05, 0, 0.36], [-0.2, 0.7, 0.25, 0.34]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), laine);
    b.position.set(x, y, z);
    b.castShadow = true;
    g.add(b);
  }
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), matiere(0x333333));
  tete.position.set(0.62, 0.95, 0);
  const pattes = [];
  for (const [x, z] of [[0.3, 0.2], [0.3, -0.2], [-0.3, 0.2], [-0.3, -0.2]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 6), matiere(0x333333));
    p.position.set(x, 0.22, z);
    g.add(p); pattes.push(p);
  }
  g.add(tete);
  g.pattes = pattes;
  return g;
}

function loup() {
  const g = new THREE.Group();
  const gris = matiere(0x6b6f7a);
  const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.8, 6, 10), gris);
  corps.rotation.z = Math.PI / 2; corps.position.y = 0.7;
  const tete = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 8), gris);
  tete.rotation.z = -Math.PI / 2; tete.position.set(0.85, 0.85, 0);
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 4), gris);
    o.position.set(0.65, 1.15, s * 0.12);
    g.add(o);
  }
  const queue = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.6, 6), gris);
  queue.rotation.z = 2; queue.position.set(-0.75, 0.85, 0);
  const pattes = [];
  for (const [x, z] of [[0.35, 0.15], [0.35, -0.15], [-0.35, 0.15], [-0.35, -0.15]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), gris);
    p.position.set(x, 0.25, z);
    g.add(p); pattes.push(p);
  }
  corps.castShadow = true;
  g.add(corps, tete, queue);
  g.pattes = pattes;
  return g;
}

export function demarrer(zone, { fin }) {
  let vivant = true, coupe = false;
  const S = scene3d(zone, { fond: 0xaee3ff, sol: 0x7ccc55 });
  const { scene, camera } = S;
  nuages(scene, { n: 6, y: 10, loin: -25 });
  // La barrière au milieu du pré.
  for (let k = -12; k <= 12; k += 1.5) {
    const poteau = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.1, 0.15), matiere(0xc8903a));
    poteau.position.set(0, 0.55, k);
    scene.add(poteau);
  }
  for (const y of [0.45, 0.9]) {
    const lisse = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 24), matiere(0xd8a050));
    lisse.position.set(0, y, 0);
    scene.add(lisse);
  }
  const moutons = entre(9, 17);
  const loups = entre(3, 7);
  const info = bandeau(zone, 'Comptez les 🐑 !');
  const betes = [];
  const DUREE = 6.5;

  // Chaque bête traverse à son heure et à sa vitesse (l'horloge, pas les images).
  S.boucle(() => {
    const t = performance.now() / 1000;
    for (const b of betes) {
      const u = (t - b.depart) / b.vitesse;           // 0 → 1 : de gauche à droite
      b.g.visible = u >= 0 && u <= 1;
      if (!b.g.visible) continue;
      const x = -12 + u * 24;
      // Ils sautent la barrière (les loups plus bas).
      const saut = Math.max(0, 1 - Math.abs(x) / 1.6);
      b.g.position.set(x, Math.sin((saut * Math.PI) / 2) * (b.loup ? 1.2 : 1.6) + Math.abs(Math.sin(t * 10 + b.z)) * 0.1, b.z);
      b.g.pattes.forEach((p, k) => { p.rotation.z = Math.sin(t * 14 + k * 1.6) * 0.6; });
    }
    const d = recul(camera, 10, 13);
    camera.position.set(-d * 0.35, 5 + d * 0.15, d * 0.95);
    camera.lookAt(0, 0.5, -1);
  });

  (async () => {
    await attendre(1300);
    if (!vivant) return;
    info.ecrire('');
    const liste = [...Array(moutons).fill(false), ...Array(loups).fill(true)].sort(() => Math.random() - 0.5);
    const debut = performance.now() / 1000;
    liste.forEach((estLoup, k) => {
      const g = estLoup ? loup() : mouton();
      g.visible = false;
      scene.add(g);
      const vitesse = 1.4 + Math.random() * 1.4;
      betes.push({ g, loup: estLoup, vitesse, z: -6 + Math.random() * 9, depart: debut + (k / liste.length) * (DUREE - vitesse) });
    });
    await attendre(DUREE * 1000 + 300);
    if (!vivant) return;
    let reponse = 10;
    const q = el('div', 'mj-3d-hud mj-question', `<div class="question"><div class="q-titre">Combien de 🐑 ?</div>
      <div class="q-choix"><button data-d="-1">−</button><b>10</b><button data-d="1">+</button></div>
      <button class="gros-bouton petit-bouton" data-ok>Valider</button></div>`);
    zone.appendChild(q);
    const b = q.querySelector('b');
    q.addEventListener('click', (e) => {
      const d = e.target.closest('[data-d]');
      if (d) { reponse = Math.max(0, Math.min(40, reponse + Number(d.dataset.d))); b.textContent = reponse; son.tic(); return; }
      if (e.target.closest('[data-ok]') && vivant) {
        vivant = false;
        const ecart = Math.abs(reponse - moutons);
        q.querySelector('.question').innerHTML = `<div class="q-titre">Il y en avait <b>${moutons}</b> !</div><div class="q-resultat">${ecart === 0 ? 'Parfait ! 🎯' : `${ecart} d’écart`}</div>`;
        if (ecart === 0) son.bon(); else son.mauvais();
        setTimeout(() => { if (!coupe) fin(ecart); }, 1500);
      }
    });
  })();
  return () => { vivant = false; coupe = true; S.arreter(); };
}

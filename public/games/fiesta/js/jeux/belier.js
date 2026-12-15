/**
 * Le Bélier (3D, 1 contre tous) : le gardien tient la porte du château, les
 * autres poussent un gros tronc contre elle. Chacun tape le plus vite
 * possible pendant 6 secondes ; la confrontation se fait à la fin
 * (minijeux.js, resoudre).
 */
import { el, decompte, minuterie, son } from './outils.js';
import { scene3d, personnage, matiere, bandeau, recul, THREE } from './scene3d.js';

export function demarrer(zone, { fin, ctx, joueurs = [] }) {
  let vivant = true, coupe = false, pret = false, n = 0;
  const solo = ctx?.role === 'solo';
  const S = scene3d(zone, { fond: 0x9fcfff, sol: 0x7ab850 });
  const { scene, camera } = S;
  // Le château : un mur crénelé, deux tours, la porte en bois.
  const pierre = matiere(0xa8a290, { roughness: 1 });
  const mur = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 1.5), pierre);
  mur.position.set(0, 3, -4);
  mur.receiveShadow = true;
  scene.add(mur);
  for (let k = -6; k <= 6; k += 1.5) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.5), pierre);
    c.position.set(k, 6.4, -4);
    scene.add(c);
  }
  for (const s of [-1, 1]) {
    const tour = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 9, 20), pierre);
    tour.position.set(s * 7.5, 4.5, -4);
    const toit = new THREE.Mesh(new THREE.ConeGeometry(2, 2.6, 20), matiere(0x4a5aa8));
    toit.position.set(s * 7.5, 10.3, -4);
    tour.castShadow = true;
    scene.add(tour, toit);
  }
  const porte = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.4), matiere(0x8a5a2b));
  porte.position.set(0, 2, -3.15);
  scene.add(porte);
  for (const y of [1, 3]) {
    const barre = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.25, 0.1), matiere(0x333333, { metalness: 0.6 }));
    barre.position.set(0, y, -2.92);
    scene.add(barre);
  }
  // Le gardien (il dépasse des créneaux) et les assaillants avec leur tronc.
  const gardien = joueurs[ctx?.solo] || { avatar: '🛡️', couleur: '#3f8cff' };
  const g = personnage(gardien.avatar, gardien.couleur);
  g.g.position.set(0, 6.8, -4);
  scene.add(g.g);
  const belier = new THREE.Group();
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 5.5, 14), matiere(0x7a4a22));
  tronc.rotation.x = Math.PI / 2;
  tronc.position.y = 1.1;
  tronc.castShadow = true;
  const bout = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), matiere(0x555555, { metalness: 0.6 }));
  bout.rotation.x = Math.PI / 2; bout.position.set(0, 1.1, -2.8);
  belier.add(tronc, bout);
  const autres = (ctx?.autres || []).map((i) => joueurs[i]).filter(Boolean);
  (autres.length ? autres : [{ avatar: '🪵', couleur: '#8a5a2b' }]).forEach((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    p.g.position.set(k % 2 ? 0.95 : -0.95, 0, -1.2 + Math.floor(k / 2) * 1.6 + (k % 2) * 0.8);
    p.g.rotation.y = Math.PI;
    belier.add(p.g);
  });
  belier.position.z = 1.2;
  scene.add(belier);

  const consigne = bandeau(zone, solo ? 'Tenez la porte !' : 'Poussez le bélier !');
  consigne.el.classList.add('consigne-role');
  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0</div><button type="button" class="mj-gros" disabled>${solo ? 'TIENS !' : 'POUSSE !'}</button>`);
  zone.appendChild(hud);
  const compteur = hud.querySelector('.mj-score');
  const bouton = hud.querySelector('button');
  let choc = 0;
  const taper = (e) => {
    e?.preventDefault?.();
    if (!pret) return;
    n += 1;
    compteur.textContent = n;
    son.tape();
    choc = 1;
    bouton.classList.remove('frappe'); void bouton.offsetWidth; bouton.classList.add('frappe');
  };
  bouton.addEventListener('pointerdown', taper);
  S.renderer.domElement.addEventListener('pointerdown', taper);
  const clavier = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) taper(e); };
  addEventListener('keydown', clavier);

  S.boucle((dt, t) => {
    choc = Math.max(0, choc - dt * 5);
    // Le tronc recule puis cogne ; la porte tremble ; le gardien s'arc-boute.
    belier.position.z = 1.2 + (pret ? Math.sin(t * 9) * 0.25 : 0) - Math.sin(choc * Math.PI) * 0.6;
    porte.position.z = -3.15 - Math.sin(choc * Math.PI) * 0.06;
    porte.rotation.z = Math.sin(t * 40) * choc * 0.02;
    g.corps.rotation.x = solo ? -0.2 - choc * 0.3 : -0.1;
    const d = recul(camera, 7.5, 12);
    camera.position.set(4, 5, d);
    camera.lookAt(0, 2.6, -1);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    bouton.disabled = false;
    minuterie(zone, 6, () => { pret = false; bouton.disabled = true; if (vivant) { vivant = false; if (!coupe) fin(n); } });
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); S.arreter(); };
}

/**
 * Tambour Battant (3D, 2 contre 2) : un grand tambour sur scène ; un anneau
 * lumineux descend du ciel sur la peau ; on frappe quand il la touche. Pile
 * dessus 3 points, presque 2, à peu près 1. Douze coups.
 */
import { el, decompte, son, attendre, aleatoire } from './outils.js';
import { scene3d, personnage, matiere, bandeau, recul, THREE } from './scene3d.js';

const COUPS = 12;
const DESCENTE = 950;
const FENETRES = [[70, 3, 'PILE !'], [140, 2, 'Bien'], [230, 1, 'Ouf']];
const HAUT = 4;           // l'anneau part de 4 m au-dessus de la peau

export function demarrer(zone, { fin, ctx, joueurs = [] }) {
  let vivant = true, coupe = false, points = 0, cible = 0, frappe = true;
  const S = scene3d(zone, { fond: 0x24164a, sol: 0x3a2a6a });
  const { scene, camera } = S;
  scene.fog = new THREE.Fog(0x24164a, 14, 40);
  // La scène : une estrade, des projecteurs colorés.
  const estrade = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.3, 0.5, 40), matiere(0x8a3a6a));
  estrade.position.y = 0.25;
  estrade.receiveShadow = true;
  scene.add(estrade);
  const spots = [0xff4d8a, 0x3f8cff, 0xffd23f].map((c, k) => {
    const s = new THREE.SpotLight(c, 40, 20, 0.4, 0.6);
    s.position.set(-5 + k * 5, 8, 3);
    s.target.position.set(0, 1, 0);
    scene.add(s, s.target);
    return s;
  });
  // Le tambour.
  const tambour = new THREE.Group();
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.2, 40, 1, true), matiere(0xe23b5a, { side: THREE.DoubleSide, metalness: 0.2 }));
  const peau = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.6, emissive: 0xffd23f, emissiveIntensity: 0 }));
  peau.rotation.x = -Math.PI / 2; peau.position.y = 0.6;
  for (const y of [-0.6, 0.6]) {
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.07, 8, 40), matiere(0xffc83d, { metalness: 0.6 }));
    cercle.rotation.x = Math.PI / 2; cercle.position.y = y;
    tambour.add(cercle);
  }
  const marque = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  marque.rotation.x = Math.PI / 2; marque.position.y = 0.61;
  tambour.add(fut, peau, marque);
  tambour.position.y = 1.1;
  fut.castShadow = true;
  scene.add(tambour);
  // L'anneau qui descend.
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: 0x7dffb0 }));
  anneau.rotation.x = Math.PI / 2;
  anneau.visible = false;
  scene.add(anneau);
  // L'équipe joue de chaque côté.
  const equipe = (ctx?.equipe || []).map((i) => joueurs[i]).filter(Boolean);
  const batteurs = (equipe.length ? equipe : [{ avatar: '🙂', couleur: '#ff5c8a' }]).map((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    p.g.position.set(k ? 2.3 : -2.3, 0.5, 0.4);
    p.g.rotation.y = k ? -1.2 : 1.2;
    scene.add(p.g);
    return p;
  });

  const verdict = bandeau(zone, '');
  const hud = el('div', 'mj-3d-hud', '<div class="mj-score">0</div><div class="mj-reste" style="margin-top:auto"></div>');
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  const reste = hud.querySelector('.mj-reste');
  let boum = 0;
  const taper = (e) => {
    e?.preventDefault?.();
    if (!vivant || frappe || !cible) return;
    const ecart = Math.abs(performance.now() - cible);
    const f = FENETRES.find(([ms]) => ecart <= ms);
    if (!f && performance.now() < cible) return;
    frappe = true;
    const gain = f ? f[1] : 0;
    points += gain;
    affiche.textContent = points;
    verdict.ecrire(f ? f[2] : 'Raté');
    boum = gain ? 1 : 0.4;
    if (gain) son.tape(); else son.mauvais();
  };
  S.renderer.domElement.addEventListener('pointerdown', taper);
  const clavier = (e) => { if (!e.repeat && (e.code === 'Space' || e.key === 'Enter')) taper(e); };
  addEventListener('keydown', clavier);

  S.boucle((dt, t) => {
    if (cible && !frappe) {
      const u = 1 - (cible - performance.now()) / DESCENTE;     // 0 → 1 : en haut → sur la peau
      anneau.visible = u > 0;
      anneau.position.y = tambour.position.y + 0.62 + Math.max(0, 1 - u) * HAUT;
    } else anneau.visible = false;
    boum = Math.max(0, boum - dt * 4);
    peau.material.emissiveIntensity = boum * 0.9;
    tambour.scale.set(1 + boum * 0.06, 1 - boum * 0.08, 1 + boum * 0.06);
    batteurs.forEach((p, k) => { p.corps.rotation.z = (k ? 1 : -1) * Math.sin(boum * Math.PI) * 0.5; });
    spots.forEach((s, k) => { s.target.position.x = Math.sin(t * 1.3 + k * 2) * 3; });
    const d = recul(camera, 3.6, 6.5);
    camera.position.set(0, 5.6, d);
    camera.lookAt(0, 1.6, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    for (let k = 0; k < COUPS && vivant; k++) {
      reste.textContent = `${COUPS - k} coups`;
      frappe = false;
      cible = performance.now() + DESCENTE;
      await attendre(DESCENTE + 240);
      if (!frappe) { frappe = true; verdict.ecrire('Trop tard'); }
      await attendre(aleatoire(150, 500));
    }
    if (!vivant) return;
    vivant = false;
    if (!coupe) fin(points);
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); S.arreter(); };
}

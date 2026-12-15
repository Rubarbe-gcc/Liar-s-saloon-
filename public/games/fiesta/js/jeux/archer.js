/**
 * Tir à l'Arc (3D) : sur le pas de tir, la cible glisse sur son rail ; on
 * tire quand elle passe devant soi. Cinq flèches, 10 points au centre.
 */
import { el, decompte, son, envol, attendre } from './outils.js';
import { scene3d, personnage, matiere, arbres, aLEcran, recul, THREE } from './scene3d.js';

const FLECHES = 5;
const R = 1.1;                  // le rayon de la cible (m)
const ANNEAUX = [[0.14, 10], [0.36, 8], [0.6, 6], [0.82, 4], [1.02, 2]];
const COURSE = 4.5;             // la cible va de -4,5 à +4,5 m
const LOIN = -12;               // la cible est à 12 m
const VOL = 0.35;               // durée du vol de la flèche (s)

function cibleRonde() {
  const g = new THREE.Group();
  const couleurs = [0xffffff, 0x222222, 0x3f8cff, 0xff4d5e, 0xffd23f];
  [1.02, 0.82, 0.6, 0.36, 0.14].forEach((r, k) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r * R, 40), new THREE.MeshStandardMaterial({ color: couleurs[k], roughness: 0.7 }));
    d.position.z = 0.02 + k * 0.004;
    g.add(d);
  });
  const paille = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.08, R * 1.08, 0.4, 32), matiere(0xd8b860));
  paille.rotation.x = Math.PI / 2; paille.position.z = -0.2;
  paille.castShadow = true;
  g.add(paille);
  return g;
}

export function demarrer(zone, { fin, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, pret = false, points = 0, tirees = 0, vitesse = 0.45, phase = 0;
  const S = scene3d(zone, { fond: 0xaee3ff, sol: 0x7ccc55 });
  const { scene, camera } = S;
  arbres(scene, { n: 16, de: 16, a: 26, centre: [0, LOIN] });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(COURSE * 2 + 3, 0.15, 0.15), matiere(0x8a5a2b));
  rail.position.set(0, 2.9, LOIN - 0.3);
  scene.add(rail);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), matiere(0x8a5a2b));
    p.position.set(s * (COURSE + 1.5), 1.5, LOIN - 0.3);
    scene.add(p);
  }
  const cible = cibleRonde();
  scene.add(cible);
  const j = joueurs.find((x) => x.i === moi) || { avatar: '🙂', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.position.set(-0.9, 0, 0.6);
  lui.g.rotation.y = Math.PI;
  scene.add(lui.g);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 20, Math.PI), matiere(0x8a3a1a));
  arc.position.set(-0.45, 1.05, -0.2);
  arc.rotation.set(0, Math.PI / 2, Math.PI / 2);
  lui.g.add(arc);
  // Une ligne au sol : là où la cible doit passer.
  const ligne = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, Math.abs(LOIN)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
  ligne.position.set(0, 0.03, LOIN / 2);
  scene.add(ligne);
  const plantees = [];
  let vol = null;

  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0</div><div class="carquois">${'🏹'.repeat(FLECHES)}</div>
    <button type="button" class="mj-gros" disabled>TIREZ ! 🎯</button>`);
  zone.appendChild(hud);
  const affiche = hud.querySelector('.mj-score');
  const carquois = hud.querySelector('.carquois');
  const bouton = hud.querySelector('button');
  const pos = () => Math.sin(phase) * COURSE;

  const fleche = () => {
    const g = new THREE.Group();
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), matiere(0xc8903a));
    tige.rotation.x = Math.PI / 2;
    const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 6), matiere(0x888888, { metalness: 0.7 }));
    pointe.rotation.x = -Math.PI / 2; pointe.position.z = -0.55;
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.01, 0.2), matiere(0xff4d5e));
    plume.position.z = 0.45;
    g.add(tige, pointe, plume);
    scene.add(g);
    return g;
  };

  const tirer = async (e) => {
    e?.preventDefault?.();
    if (!pret || !vivant) return;
    pret = false;
    bouton.disabled = true;
    // Le point d'impact est décidé au tir (la flèche se plante là où était le centre).
    const ecart = Math.abs(pos()) / R;
    const gain = (ANNEAUX.find(([x]) => ecart <= x) || [0, 0])[1];
    vol = { f: fleche(), t: 0, gain, dx: -pos() };
    lui.corps.rotation.x = -0.15;
    son.tic();
    await attendre(VOL * 1000 + 30);
    points += gain;
    tirees += 1;
    affiche.textContent = points;
    carquois.textContent = '🏹'.repeat(FLECHES - tirees);
    const p = aLEcran(S, new THREE.Vector3(0, 3.4, LOIN));
    envol(zone, p.x, p.y, gain ? `+${gain}` : 'Raté', gain >= 6 ? 'bon' : gain ? '' : 'mauvais');
    if (gain >= 8) son.fanfare(); else if (gain) son.bon(); else son.mauvais();
    await attendre(650);
    if (!vivant) return;
    if (tirees >= FLECHES) { vivant = false; if (!coupe) fin(points); return; }
    vitesse += 0.1;
    pret = true;
    bouton.disabled = false;
  };
  bouton.addEventListener('pointerdown', tirer);
  S.renderer.domElement.addEventListener('pointerdown', tirer);
  const clavier = (e) => { if (!e.repeat && (e.code === 'Space' || e.key === 'Enter')) tirer(e); };
  addEventListener('keydown', clavier);

  let avant = performance.now();
  S.boucle((dt) => {
    const t = performance.now();
    phase += ((t - avant) / 1000) * Math.PI * vitesse;
    avant = t;
    const cx = pos();
    cible.position.set(cx, 1.9, LOIN);
    for (const p of plantees) p.f.position.x = cx + p.dx;
    if (vol) {
      vol.t = Math.min(1, vol.t + dt / VOL);
      vol.f.position.set(0, 1.4 + 0.5 * vol.t + Math.sin(vol.t * Math.PI) * 0.3, 0.2 + (LOIN + 0.1 - 0.2) * vol.t);
      if (vol.t >= 1) {
        if (vol.gain) plantees.push({ f: vol.f, dx: vol.dx });
        else { vol.f.position.y = 0.1; vol.f.rotation.x = 0.3; }
        vol = null;
      }
    }
    lui.corps.rotation.x *= Math.exp(-dt * 5);
    const d = recul(camera, COURSE * 0.62, 4.2);
    camera.position.set(0, 2.4, d);
    camera.lookAt(0, 1.9, LOIN);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    bouton.disabled = false;
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); S.arreter(); };
}

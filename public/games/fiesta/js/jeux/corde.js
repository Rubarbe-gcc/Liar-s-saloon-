/**
 * Tir à la Corde (3D, 2 contre 2) : les deux équipes tirent la corde
 * au-dessus d'une flaque de boue. On tire quand le curseur passe dans le
 * vert ; pile au centre, c'est le grand coup ; dans le rouge, on glisse.
 * La force des deux coéquipiers s'additionne.
 */
import { el, decompte, minuterie, son, envol } from './outils.js';
import { scene3d, personnage, matiere, arbres, recul, THREE } from './scene3d.js';

const DUREE = 10;
const ZONES = [[0.06, 3, 'PARFAIT !'], [0.16, 2, 'Bien !'], [0.28, 1, 'Ouf']];
const GLISSADE = 600;
const REPOS = 140;

export function demarrer(zone, { fin, ctx, joueurs = [] }) {
  let vivant = true, coupe = false, pret = false, force = 0, bloqueJusqua = 0, dernier = 0, t0 = 0;
  const equipe = ctx?.equipe || [];
  const S = scene3d(zone, { fond: 0xaee3ff, sol: 0x7ccc55 });
  const { scene, camera } = S;
  arbres(scene, { n: 16, de: 9, a: 15, centre: [0, -14] });
  const boue = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), matiere(0x6b4220, { roughness: 0.4 }));
  boue.rotation.x = -Math.PI / 2; boue.position.y = 0.02; boue.scale.y = 0.6;
  scene.add(boue);
  const ligne = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 4), matiere(0xffffff));
  ligne.position.y = 0.03;
  scene.add(ligne);
  // La corde (elle glisse d'un côté ou de l'autre) et son ruban au milieu.
  const corde = new THREE.Group();
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 14, 8), matiere(0xd8b06a));
  fil.rotation.z = Math.PI / 2; fil.position.y = 0.95;
  const ruban = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.3), matiere(0xff4d8a));
  ruban.position.y = 0.75;
  corde.add(fil, ruban);
  scene.add(corde);
  // Nos deux joueurs à gauche, les deux autres à droite.
  const nous = equipe.map((i) => joueurs[i]).filter(Boolean);
  const eux = joueurs.filter((j, i) => j && !equipe.includes(i));
  const tireurs = [];
  (nous.length ? nous : [{ avatar: '🙂', couleur: '#ff5c8a' }, { avatar: '🙂', couleur: '#ff5c8a' }]).forEach((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    p.base = -2.6 - k * 1.5; p.cote = -1;
    p.g.rotation.y = Math.PI / 2;
    corde.add(p.g); tireurs.push(p);
  });
  (eux.length ? eux : [{ avatar: '🤖', couleur: '#3f8cff' }, { avatar: '🤖', couleur: '#3f8cff' }]).forEach((j, k) => {
    const p = personnage(j.avatar, j.couleur);
    p.base = 2.6 + k * 1.5; p.cote = 1;
    p.g.rotation.y = -Math.PI / 2;
    corde.add(p.g); tireurs.push(p);
  });

  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0</div>
    <div class="jauge" style="margin-top:auto"><i class="j-jaune"></i><i class="j-vert"></i><i class="j-or"></i><b class="curseur"></b></div>
    <button type="button" class="mj-gros" style="margin-top:14px" disabled>TIREZ ! 💪</button>`);
  zone.appendChild(hud);
  const curseur = hud.querySelector('.curseur');
  const affiche = hud.querySelector('.mj-score');
  const bouton = hud.querySelector('button');
  const position = (t) => {
    const periode = 1.2 - 0.35 * Math.min(1, t / (DUREE * 1000));
    return (Math.sin((t / 1000) * ((2 * Math.PI) / periode)) + 1) / 2;
  };
  let effort = 0, glisse = 0;
  const tirer = (e) => {
    e?.preventDefault?.();
    if (!pret) return;
    const now = performance.now();
    if (now < bloqueJusqua || now - dernier < REPOS) return;
    dernier = now;
    const ecart = Math.abs(position(now - t0) - 0.5);
    const z = ZONES.find(([max]) => ecart <= max);
    const b = bouton.getBoundingClientRect(), r = zone.getBoundingClientRect();
    if (z) {
      force += z[1];
      affiche.textContent = force;
      effort = 1;
      envol(zone, b.left - r.left + b.width / 2, b.top - r.top - 10, `+${z[1]} ${z[2]}`, 'bon');
      if (z[1] === 3) son.bon(); else son.tape();
    } else {
      bloqueJusqua = now + GLISSADE;
      glisse = 1;
      envol(zone, b.left - r.left + b.width / 2, b.top - r.top - 10, 'Glissade !', 'mauvais');
      son.mauvais();
    }
  };
  bouton.addEventListener('pointerdown', tirer);
  S.renderer.domElement.addEventListener('pointerdown', tirer);
  const clavier = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) tirer(e); };
  addEventListener('keydown', clavier);

  S.boucle((dt, t) => {
    const ms = t0 ? performance.now() - t0 : 0;
    if (t0) curseur.style.left = `${position(ms) * 100}%`;
    // Les autres tirent régulièrement : la corde penche du côté le plus fort.
    const ecart = force - 2.5 * (ms / 1000);
    const x = Math.max(-2.2, Math.min(2.2, -ecart * 0.09));
    corde.position.x += (x - corde.position.x) * Math.min(1, dt * 5);
    effort = Math.max(0, effort - dt * 4);
    glisse = Math.max(0, glisse - dt * 2);
    for (const p of tireurs) {
      const tire = p.cote < 0 ? effort : 0.5 + Math.sin(t * 6 + p.base) * 0.3;
      p.g.position.set(p.base, 0, 0);
      p.corps.rotation.z = p.cote * (0.25 + tire * 0.25);
      if (p.cote < 0 && glisse > 0) p.g.position.y = -glisse * 0.2;
    }
    const d = recul(camera, 6.5, 8);
    camera.position.set(0, 3.5, d);
    camera.lookAt(0, 0.8, 0);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    bouton.disabled = false;
    t0 = performance.now();
    minuterie(zone, DUREE, () => { pret = false; bouton.disabled = true; if (vivant) { vivant = false; if (!coupe) fin(force); } });
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); S.arreter(); };
}

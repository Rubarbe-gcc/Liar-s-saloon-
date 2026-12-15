/**
 * Course de Relais (3D, 2 contre 2) : sur la piste du stade, gauche,
 * droite, gauche, droite… 30 mètres le plus vite possible jusqu'au
 * coéquipier qui attend le témoin. Deux fois le même pied, on trébuche.
 * Les temps des deux coéquipiers s'additionnent.
 */
import { el, decompte, son } from './outils.js';
import { scene3d, personnage, matiere, foule, THREE } from './scene3d.js';

const METRES = 30;
const CHUTE = 500;
const LIMITE = 15000;

export function demarrer(zone, { fin, ctx, joueurs = [], moi = 0 }) {
  let vivant = true, coupe = false, pret = false, pas = 0, dernierPied = null, tombeJusqua = 0, t0 = 0, fini = false;
  const S = scene3d(zone, { fond: 0x9fdcff, sol: 0x6cc24a });
  const { scene, camera } = S;
  // La piste rouge, ses couloirs, la ligne d'arrivée.
  const piste = new THREE.Mesh(new THREE.BoxGeometry(6, 0.05, METRES + 16), matiere(0xc8503a, { roughness: 0.95 }));
  piste.position.set(0, 0, -METRES / 2);
  piste.receiveShadow = true;
  scene.add(piste);
  for (let k = -2; k <= 2; k++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, METRES + 16), matiere(0xffffff));
    l.position.set(k * 1.5, 0.01, -METRES / 2);
    scene.add(l);
  }
  const arrivee = new THREE.Mesh(new THREE.BoxGeometry(6, 0.07, 0.3), matiere(0xffffff));
  arrivee.position.set(0, 0.02, -METRES);
  scene.add(arrivee);
  const gr = new THREE.Group();
  foule(gr, { rayon: 9, debut: Math.PI * 0.55, fin: Math.PI * 1.45, rangs: 3 });
  gr.position.z = -METRES / 2;
  gr.scale.z = 2.2;
  scene.add(gr);
  const j = joueurs[moi] || { avatar: '🏃', couleur: '#ff5c8a' };
  const lui = personnage(j.avatar, j.couleur);
  lui.g.position.set(0.75, 0, 0);
  lui.g.rotation.y = Math.PI;
  const temoin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), matiere(0xffd23f, { metalness: 0.5 }));
  temoin.position.set(0.35, 0.75, 0);
  temoin.rotation.x = Math.PI / 2;
  lui.g.add(temoin);
  scene.add(lui.g);
  const autre = (ctx?.equipe || []).filter((i) => i !== moi).map((i) => joueurs[i])[0] || { avatar: '🏃', couleur: '#ff5c8a' };
  const partenaire = personnage(autre.avatar, autre.couleur);
  partenaire.g.position.set(0.75, 0, -METRES - 1);
  scene.add(partenaire.g);

  const hud = el('div', 'mj-3d-hud', `<div class="mj-score">0,00 s</div>
    <div class="relais-pieds" style="margin-top:auto;pointer-events:auto">
      <button class="pied" data-pied="g" type="button" disabled>👣<small>Gauche</small></button>
      <button class="pied" data-pied="d" type="button" disabled>👣<small>Droite</small></button>
    </div>`);
  zone.appendChild(hud);
  const temps = hud.querySelector('.mj-score');
  const pieds = [...hud.querySelectorAll('.pied')];
  let x = 0, tombe = 0, foulee = 0;
  const terminer = (ms) => {
    if (fini) return;
    fini = true;
    pret = false;
    pieds.forEach((b) => { b.disabled = true; });
    vivant = false;
    setTimeout(() => { if (!coupe) fin(Math.round(ms)); }, 900);
  };
  const poser = (pied) => {
    if (!pret || fini) return;
    const now = performance.now();
    if (now < tombeJusqua) return;
    const b = pieds.find((p) => p.dataset.pied === pied);
    b.classList.remove('appui'); void b.offsetWidth; b.classList.add('appui');
    if (pied === dernierPied) {
      tombeJusqua = now + CHUTE;
      dernierPied = null;
      tombe = 1;
      son.mauvais();
      return;
    }
    dernierPied = pied;
    pas += 1;
    foulee = 1;
    son.pas();
    if (pas >= METRES) { son.fanfare(); terminer(now - t0); }
  };
  hud.addEventListener('pointerdown', (e) => { const b = e.target.closest('.pied'); if (b) { e.preventDefault(); poser(b.dataset.pied); } });
  const clavier = (e) => {
    if (e.repeat) return;
    if (['ArrowLeft', 'f', 'F', 'q', 'Q'].includes(e.key)) { e.preventDefault(); poser('g'); }
    if (['ArrowRight', 'j', 'J', 'd', 'D'].includes(e.key)) { e.preventDefault(); poser('d'); }
  };
  addEventListener('keydown', clavier);

  S.boucle((dt, t) => {
    if (t0 && !fini) {
      const ms = performance.now() - t0;
      temps.textContent = `${(ms / 1000).toFixed(2).replace('.', ',')} s`;
      if (ms >= LIMITE) terminer(LIMITE + (METRES - pas) * 400);
    }
    x += (pas - x) * Math.min(1, dt * 8);
    foulee = Math.max(0, foulee - dt * 5);
    tombe = Math.max(0, tombe - dt * 2);
    lui.g.position.z = -x;
    lui.g.position.y = Math.sin(foulee * Math.PI) * 0.18;
    lui.corps.rotation.x = -0.25 * Math.min(1, (pas - x) + 0.4) - tombe * 0.9;
    partenaire.corps.rotation.y = Math.sin(t * 3) * 0.3;
    camera.position.lerp(new THREE.Vector3(3.6, 3.2, -x + 6), 1 - Math.exp(-dt * 4));
    camera.lookAt(0, 0.8, -x - 5);
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    pieds.forEach((b) => { b.disabled = false; });
    t0 = performance.now();
  })();
  return () => { vivant = false; coupe = true; removeEventListener('keydown', clavier); S.arreter(); };
}

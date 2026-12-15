/** Flèches Folles (2 contre 2) : la bonne direction, le plus de fois en 12 secondes ; une erreur coûte un point. */
import { el, decompte, minuterie, son, choisir } from './outils.js';

const DIRS = [
  { d: 'gauche', g: '⬅️', touches: ['ArrowLeft', 'KeyA', 'KeyQ'] },
  { d: 'haut', g: '⬆️', touches: ['ArrowUp', 'KeyW', 'KeyZ'] },
  { d: 'bas', g: '⬇️', touches: ['ArrowDown', 'KeyS'] },
  { d: 'droite', g: '➡️', touches: ['ArrowRight', 'KeyD'] },
];

export function demarrer(zone, { fin, ctx, joueurs }) {
  let vivant = true;
  let joue = false;
  let points = 0;
  let actuelle = null;
  const equipe = (ctx?.equipe || []).map((i) => joueurs?.[i]?.avatar).filter(Boolean).join(' ');
  const scene = el('div', 'mj-fleches', `<div class="mj-score">0</div>${equipe ? `<div class="mj-equipe">${equipe}</div>` : ''}
    <div class="grande-fleche">❔</div>
    <div class="pave">${DIRS.map((x) => `<button type="button" data-d="${x.d}">${x.g}</button>`).join('')}</div>`);
  zone.appendChild(scene);
  const grande = scene.querySelector('.grande-fleche');
  const affiche = scene.querySelector('.mj-score');

  const suivante = () => {
    let n = choisir(DIRS);
    while (n === actuelle) n = choisir(DIRS);
    actuelle = n;
    grande.textContent = n.g;
    grande.classList.remove('pop'); void grande.offsetWidth; grande.classList.add('pop');
  };
  const repondre = (d) => {
    if (!joue) return;
    if (d === actuelle.d) { points += 1; son.tic(); suivante(); } else { points = Math.max(0, points - 1); son.mauvais(); scene.classList.remove('secoue'); void scene.offsetWidth; scene.classList.add('secoue'); }
    affiche.textContent = points;
  };
  scene.querySelector('.pave').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-d]'); if (b) { e.preventDefault(); repondre(b.dataset.d); } });
  const clavier = (e) => { const x = DIRS.find((o) => o.touches.includes(e.code)); if (x) { e.preventDefault(); repondre(x.d); } };
  addEventListener('keydown', clavier);

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    suivante();
    minuterie(zone, 12, () => { joue = false; removeEventListener('keydown', clavier); if (vivant) { vivant = false; fin(points); } });
  })();
  return () => { vivant = false; joue = false; removeEventListener('keydown', clavier); };
}

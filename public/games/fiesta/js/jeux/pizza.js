/** Pizza Express (2 contre 2) : garnir dans l'ordre de la commande, le plus de pizzas en 20 secondes. */
import { el, decompte, minuterie, son, entre } from './outils.js';

const GARNITURES = ['🍅', '🧀', '🍄', '🫒', '🌶️', '🌿'];

export function demarrer(zone, { fin, ctx, joueurs }) {
  let vivant = true;
  let joue = false;
  let pizzas = 0;
  let commande = [];
  let k = 0;
  const equipe = (ctx?.equipe || []).map((i) => joueurs?.[i]?.avatar).filter(Boolean).join(' ');
  const scene = el('div', 'mj-pizza', `<div class="mj-score">🍕 0</div>${equipe ? `<div class="mj-equipe">${equipe}</div>` : ''}
    <div class="commande"></div><div class="pate"></div>
    <div class="garnitures">${GARNITURES.map((g) => `<button type="button" data-g="${g}">${g}</button>`).join('')}</div>`);
  zone.appendChild(scene);
  const affCommande = scene.querySelector('.commande');
  const pate = scene.querySelector('.pate');
  const affiche = scene.querySelector('.mj-score');

  const nouvelle = () => {
    // Plus on en fait, plus la commande s'allonge (3 à 5 garnitures, parfois deux fois la même).
    const n = Math.min(5, 3 + Math.floor(pizzas / 2));
    commande = Array.from({ length: n }, () => GARNITURES[entre(0, GARNITURES.length - 1)]);
    k = 0;
    pate.innerHTML = '';
    montrer();
  };
  const montrer = () => { affCommande.innerHTML = commande.map((g, i) => `<span class="${i < k ? 'fait' : i === k ? 'suivant' : ''}">${g}</span>`).join(''); };

  scene.querySelector('.garnitures').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-g]');
    if (!b || !joue) return;
    e.preventDefault();
    if (b.dataset.g !== commande[k]) {
      // Mauvaise garniture : la pizza part à la poubelle, on recommence la même commande.
      son.mauvais();
      k = 0;
      pate.innerHTML = '';
      pate.classList.remove('rate'); void pate.offsetWidth; pate.classList.add('rate');
      montrer();
      return;
    }
    const g = el('span', 'garni', b.dataset.g);
    g.style.left = `${entre(22, 70)}%`; g.style.top = `${entre(22, 70)}%`;
    pate.appendChild(g);
    k += 1;
    son.tic();
    montrer();
    if (k === commande.length) {
      pizzas += 1;
      affiche.textContent = `🍕 ${pizzas}`;
      son.bon();
      pate.classList.remove('servie'); void pate.offsetWidth; pate.classList.add('servie');
      setTimeout(() => { if (joue) nouvelle(); }, 250);
    }
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    nouvelle();
    minuterie(zone, 20, () => { joue = false; if (vivant) { vivant = false; fin(pizzas); } });
  })();
  return () => { vivant = false; joue = false; };
}

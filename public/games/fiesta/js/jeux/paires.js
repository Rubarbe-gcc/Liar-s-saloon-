/** Paires Express : six paires à retrouver, le plus vite possible ; une erreur coûte une seconde. */
import { el, decompte, son, attendre } from './outils.js';

const MOTIFS = ['🍒', '🐙', '🚀', '🌵', '🎸', '🍩', '🦄', '⚽', '🌈', '🐸'];
const PENALITE = 1000;
const MAX = 60000;

export function demarrer(zone, { fin }) {
  let vivant = true;
  let joue = false;
  let t0 = 0;
  let erreurs = 0;
  let trouvees = 0;
  let ouvertes = [];
  const motifs = [...MOTIFS].sort(() => Math.random() - 0.5).slice(0, 6);
  const jeu = [...motifs, ...motifs].sort(() => Math.random() - 0.5);
  const scene = el('div', 'mj-paires', `<div class="mj-score">0,0 s</div>
    <div class="cartes">${jeu.map((g, k) => `<button type="button" class="carte-p" data-k="${k}"><span>${g}</span></button>`).join('')}</div>`);
  zone.appendChild(scene);
  const cartes = [...scene.querySelectorAll('.carte-p')];
  const affiche = scene.querySelector('.mj-score');
  const temps = () => Math.min(MAX, Math.round(performance.now() - t0) + erreurs * PENALITE);
  const horloge = setInterval(() => { if (joue) { affiche.textContent = `${(temps() / 1000).toFixed(1).replace('.', ',')} s`; if (temps() >= MAX) terminer(); } }, 100);

  const terminer = () => {
    if (!vivant) return;
    vivant = false;
    joue = false;
    clearInterval(horloge);
    const t = temps();
    affiche.textContent = `${(t / 1000).toFixed(1).replace('.', ',')} s`;
    setTimeout(() => fin(t), 900);
  };

  scene.addEventListener('pointerdown', async (e) => {
    const c = e.target.closest('.carte-p');
    if (!c || !joue || c.classList.contains('vue') || ouvertes.length >= 2) return;
    e.preventDefault();
    c.classList.add('vue');
    son.tic();
    ouvertes.push(c);
    if (ouvertes.length < 2) return;
    const [a, b] = ouvertes;
    if (jeu[a.dataset.k] === jeu[b.dataset.k]) {
      a.classList.add('ok'); b.classList.add('ok');
      son.bon();
      ouvertes = [];
      trouvees += 1;
      if (trouvees === motifs.length) { son.fanfare(); terminer(); }
      return;
    }
    erreurs += 1;
    son.mauvais();
    a.classList.add('non'); b.classList.add('non');
    await attendre(550);
    a.classList.remove('vue', 'non'); b.classList.remove('vue', 'non');
    ouvertes = [];
  });

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    t0 = performance.now();
    joue = true;
  })();
  return () => { vivant = false; joue = false; clearInterval(horloge); };
}

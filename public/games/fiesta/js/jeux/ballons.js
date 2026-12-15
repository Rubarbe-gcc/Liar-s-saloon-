/** Ballons Pop : rouge +1, doré +3, hérisson −2. 12 secondes. */
import { el, decompte, minuterie, son, envol, aleatoire } from './outils.js';

const SORTES = [
  { g: '🎈', p: 1, poids: 70 },
  { g: '🟡', p: 3, poids: 12, cls: 'or' },
  { g: '🦔', p: -2, poids: 18, cls: 'piege' },
];

export function demarrer(zone, { fin }) {
  let vivant = true;
  let joue = false;
  let points = 0;
  const ciel = el('div', 'mj-ciel', '<div class="mj-score">0</div>');
  zone.appendChild(ciel);
  const affiche = ciel.querySelector('.mj-score');

  const lacher = () => {
    if (!joue || !vivant) return;
    let x = Math.random() * 100;
    const s = SORTES.find((o) => (x -= o.poids) < 0) || SORTES[0];
    const b = el('button', `ballon ${s.cls || ''}`, s.g);
    b.type = 'button';
    b.style.left = `${aleatoire(6, 86)}%`;
    b.style.animationDuration = `${aleatoire(2.2, 3.6)}s`;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!joue || b.classList.contains('creve')) return;
      points = Math.max(0, points + s.p);
      affiche.textContent = points;
      const r = b.getBoundingClientRect(), z = zone.getBoundingClientRect();
      envol(zone, r.left - z.left + r.width / 2, r.top - z.top, s.p > 0 ? `+${s.p}` : `−${-s.p}`, s.p > 0 ? 'bon' : 'mauvais');
      if (s.p > 0) son.bon(); else son.mauvais();
      b.classList.add('creve');
      setTimeout(() => b.remove(), 200);
    });
    b.addEventListener('animationend', () => b.remove());
    ciel.appendChild(b);
    setTimeout(lacher, aleatoire(260, 460));
  };

  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    joue = true;
    lacher();
    minuterie(zone, 12, () => { joue = false; if (vivant) { vivant = false; fin(points); } });
  })();
  return () => { vivant = false; joue = false; };
}

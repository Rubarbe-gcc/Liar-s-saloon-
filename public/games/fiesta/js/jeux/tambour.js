/**
 * Tambour Battant (2 contre 2) : un cercle se resserre sur l'anneau, on frappe
 * quand il le touche. Pile dessus 3 points, presque 2, à peu près 1. Douze coups.
 */
import { el, decompte, son, attendre, aleatoire } from './outils.js';

const COUPS = 12;
const DESCENTE = 950;     // le temps que met le cercle à toucher l'anneau (ms)
const FENETRES = [[70, 3, 'PILE !'], [140, 2, 'Bien'], [230, 1, 'Ouf']];

export function demarrer(zone, { fin, ctx, joueurs }) {
  let vivant = true;
  let points = 0;
  let cible = 0;          // l'instant où le cercle touche l'anneau
  let frappe = true;      // ce coup est déjà joué
  const equipe = (ctx?.equipe || []).map((i) => joueurs?.[i]?.avatar).filter(Boolean).join(' ');
  const scene = el('div', 'mj-tambour', `<div class="mj-score">0</div>${equipe ? `<div class="mj-equipe">${equipe}</div>` : ''}
    <div class="peau"><i class="anneau"></i><i class="cercle"></i><span>🥁</span></div>
    <div class="verdict"></div><div class="reste"></div>`);
  zone.appendChild(scene);
  const peau = scene.querySelector('.peau');
  const cercle = scene.querySelector('.cercle');
  const verdict = scene.querySelector('.verdict');
  const reste = scene.querySelector('.reste');
  const affiche = scene.querySelector('.mj-score');

  const taper = (e) => {
    e?.preventDefault?.();
    if (!vivant || frappe || !cible) return;
    const ecart = Math.abs(performance.now() - cible);
    const f = FENETRES.find(([ms]) => ecart <= ms);
    if (!f && performance.now() < cible) return;     // bien trop tôt : on ignore
    frappe = true;
    const gain = f ? f[1] : 0;
    points += gain;
    affiche.textContent = points;
    verdict.textContent = f ? f[2] : 'Raté';
    verdict.className = `verdict ${gain === 3 ? 'or' : gain ? 'bon' : 'mauvais'}`;
    peau.classList.remove('boum'); void peau.offsetWidth; peau.classList.add('boum');
    if (gain) son.tape(); else son.mauvais();
  };
  peau.addEventListener('pointerdown', taper);
  const clavier = (e) => { if (e.code === 'Space' || e.key === 'Enter') taper(e); };
  addEventListener('keydown', clavier);

  (async () => {
    await decompte(zone, () => vivant);
    for (let k = 0; k < COUPS && vivant; k++) {
      reste.textContent = `${COUPS - k} coups`;
      frappe = false;
      cible = performance.now() + DESCENTE;
      cercle.style.transition = 'none';
      cercle.style.transform = 'scale(2.6)';
      void cercle.offsetWidth;
      cercle.style.transition = `transform ${DESCENTE}ms linear`;
      cercle.style.transform = 'scale(1)';
      await attendre(DESCENTE + 240);
      if (!frappe) { frappe = true; verdict.textContent = 'Trop tard'; verdict.className = 'verdict mauvais'; }
      await attendre(aleatoire(150, 500));
    }
    if (!vivant) return;
    vivant = false;
    removeEventListener('keydown', clavier);
    fin(points);
  })();
  return () => { vivant = false; removeEventListener('keydown', clavier); };
}

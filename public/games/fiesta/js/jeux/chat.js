/**
 * Le Chat et les Souris (1 contre tous) : trois manches ; à chaque manche, la
 * souris choisit un trou, le chat choisit où bondir, sans se voir. Les choix
 * tiennent dans un seul nombre (un chiffre par manche, base 4), confrontés à
 * la fin (minijeux.js, resoudre).
 */
import { el, son, attendre } from './outils.js';
import { coder, MANCHES_CHAT, TROUS_CHAT } from '../../../../shared/fiesta/minijeux.js';

const TROUS = ['🕳️', '🕳️', '🕳️', '🕳️'];

export function demarrer(zone, { fin, ctx, joueurs }) {
  let vivant = true;
  const choix = [];
  const chat = ctx?.role === 'solo';
  const moi = chat ? '🐱' : '🐭';
  const scene = el('div', `mj-chat ${chat ? 'chat' : 'souris'}`, `
    <div class="consigne-role">${chat ? 'Vous êtes le chat 🐱 : où bondir ?' : 'Vous êtes une souris 🐭 : où vous cacher ?'}</div>
    <div class="manche">Manche 1/${MANCHES_CHAT}</div>
    <div class="trous-chat">${TROUS.slice(0, TROUS_CHAT).map((g, k) => `<button type="button" data-k="${k}"><span class="trou-g">${g}</span><small>${k + 1}</small></button>`).join('')}</div>
    <div class="faits"></div>`);
  zone.appendChild(scene);
  const manche = scene.querySelector('.manche');
  const faits = scene.querySelector('.faits');
  const boutons = [...scene.querySelectorAll('[data-k]')];

  const choisir = async (k) => {
    if (!vivant || choix.length >= MANCHES_CHAT) return;
    choix.push(k);
    son.tic();
    boutons.forEach((b) => { b.disabled = true; });
    boutons[k].classList.add('pris');
    boutons[k].querySelector('.trou-g').textContent = moi;
    faits.textContent = choix.map((x, i) => `M${i + 1} : trou ${x + 1}`).join(' · ');
    await attendre(550);
    if (!vivant) return;
    if (choix.length >= MANCHES_CHAT) {
      vivant = false;
      manche.textContent = chat ? 'Prêt à bondir… 🐾' : 'Bien caché… 🤫';
      son.bon();
      setTimeout(() => fin(coder(choix, TROUS_CHAT)), 700);
      return;
    }
    boutons.forEach((b, i) => { b.disabled = false; b.classList.remove('pris'); b.querySelector('.trou-g').textContent = TROUS[i]; });
    manche.textContent = `Manche ${choix.length + 1}/${MANCHES_CHAT}`;
  };
  scene.querySelector('.trous-chat').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) { e.preventDefault(); choisir(Number(b.dataset.k)); } });
  const clavier = (e) => { const k = Number(e.key) - 1; if (k >= 0 && k < TROUS_CHAT) choisir(k); };
  addEventListener('keydown', clavier);
  return () => { vivant = false; removeEventListener('keydown', clavier); };
}

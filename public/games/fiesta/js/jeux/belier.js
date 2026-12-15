/**
 * Le Bélier (1 contre tous) : le gardien tient la porte, les autres poussent
 * le bélier. Chacun tape le plus vite possible pendant 6 secondes ; la
 * confrontation se fait à la fin (minijeux.js, resoudre).
 */
import { el, decompte, minuterie, son } from './outils.js';

export function demarrer(zone, { fin, ctx, joueurs }) {
  let vivant = true;
  let pret = false;
  let n = 0;
  const solo = ctx?.role === 'solo';
  const gardien = joueurs?.[ctx?.solo]?.avatar || '🛡️';
  const assaillants = (ctx?.autres || []).map((i) => joueurs?.[i]?.avatar).join('') || '🪵';
  const scene = el('div', `mj-belier ${solo ? 'solo' : 'autres'}`, `
    <div class="chateau"><span class="porte">🚪</span><span class="garde">${gardien}</span></div>
    <div class="assaut"><span class="tronc">🪵</span><span>${assaillants}</span></div>
    <div class="consigne-role">${solo ? 'Tenez la porte !' : 'Poussez le bélier !'}</div>
    <div class="gros-compteur">0</div>
    <button class="gros-bouton" type="button" disabled><span>${solo ? 'TIENS !' : 'POUSSE !'}</span></button>`);
  zone.appendChild(scene);
  const compteur = scene.querySelector('.gros-compteur');
  const bouton = scene.querySelector('button');
  const tronc = scene.querySelector('.tronc');
  bouton.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!pret) return;
    n += 1;
    compteur.textContent = n;
    son.tape();
    bouton.classList.remove('frappe'); void bouton.offsetWidth; bouton.classList.add('frappe');
    tronc.classList.remove('cogne'); void tronc.offsetWidth; tronc.classList.add('cogne');
  });
  (async () => {
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    bouton.disabled = false;
    minuterie(zone, 6, () => { pret = false; bouton.disabled = true; if (vivant) { vivant = false; fin(n); } });
  })();
  return () => { vivant = false; };
}

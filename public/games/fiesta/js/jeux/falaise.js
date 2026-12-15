/**
 * Pile au Bord : le chariot fonce vers la falaise, on freine ; il glisse
 * encore (plus il va vite, plus il glisse). Le score : la distance au bord
 * en centimètres (999 s'il tombe). Le meilleur de deux essais.
 */
import { el, decompte, son, attendre, aleatoire } from './outils.js';

const LONGUEUR = 1000;     // la piste, en cm
const TOMBE = 999;
const FREIN = 2600;        // la décélération (cm/s²)

export function demarrer(zone, { fin }) {
  let vivant = true;
  const scores = [];
  const scene = el('div', 'mj-falaise', `<div class="mj-score">Essai 1/2</div>
    <div class="piste-f"><span class="chariot">🛒</span><i class="bord"></i><div class="vide">🌊</div></div>
    <div class="mesure"></div>
    <button class="gros-bouton stop" type="button" disabled><span>FREINE !</span></button>`);
  zone.appendChild(scene);
  const chariot = scene.querySelector('.chariot');
  const titre = scene.querySelector('.mj-score');
  const mesure = scene.querySelector('.mesure');
  const bouton = scene.querySelector('button');
  const placer = (x) => { chariot.style.left = `${Math.min(108, (x / LONGUEUR) * 100)}%`; };

  /** Un essai : rend la distance au bord. */
  const essai = (n) => new Promise((resoudre) => {
    let x = 0;
    let v = aleatoire(260, 330);                 // départ, cm/s
    const acc = aleatoire(300, 420);             // ça accélère
    let freine = false;
    let dernier = performance.now();
    titre.textContent = `Essai ${n}/2`;
    mesure.textContent = '';
    chariot.classList.remove('chute');
    placer(0);
    bouton.disabled = false;
    const freiner = (e) => { e?.preventDefault?.(); if (!freine) { freine = true; son.tape(); bouton.disabled = true; } };
    bouton.onpointerdown = freiner;
    const clavier = (e) => { if (e.code === 'Space' || e.key === 'Enter') freiner(e); };
    addEventListener('keydown', clavier);
    const pas = (t) => {
      if (!vivant) { removeEventListener('keydown', clavier); return; }
      const dt = Math.min(0.05, (t - dernier) / 1000);
      dernier = t;
      if (freine) v = Math.max(0, v - FREIN * dt); else v += acc * dt;
      x += v * dt;
      placer(x);
      if (x > LONGUEUR) {
        removeEventListener('keydown', clavier);
        bouton.disabled = true;
        chariot.classList.add('chute');
        son.mauvais();
        mesure.textContent = 'Plouf ! Tombé…';
        resoudre(TOMBE);
        return;
      }
      if (freine && v === 0) {
        removeEventListener('keydown', clavier);
        const d = Math.round(LONGUEUR - x);
        mesure.textContent = `${d} cm du bord`;
        if (d < 30) son.fanfare(); else son.bon();
        resoudre(d);
        return;
      }
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });

  (async () => {
    await decompte(zone, () => vivant);
    for (let n = 1; n <= 2 && vivant; n++) {
      scores.push(await essai(n));
      await attendre(1300);
    }
    if (!vivant) return;
    vivant = false;
    fin(Math.min(...scores));
  })();
  return () => { vivant = false; };
}

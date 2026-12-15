/** Tir à l'Arc : la cible file, on tire quand elle passe devant. Cinq flèches, 10 au centre. */
import { el, decompte, son, envol, attendre } from './outils.js';

const FLECHES = 5;
/** Les anneaux dessinés : écart au centre (en part du rayon de la cible) → points. */
const ANNEAUX = [[0.14, 10], [0.36, 8], [0.6, 6], [0.82, 4], [1.02, 2]];

export function demarrer(zone, { fin }) {
  let vivant = true;
  let pret = false;
  let points = 0;
  let tirees = 0;
  let t0 = 0;
  let vitesse = 0.45;
  const scene = el('div', 'mj-archer', `<div class="mj-score">0</div>
    <div class="piste"><div class="cible"><i></i><i></i><i></i><i></i><b></b></div><span class="viseur"></span></div>
    <div class="carquois">${'🏹'.repeat(FLECHES)}</div>
    <button class="gros-bouton petit-bouton" type="button" disabled>TIREZ ! 🎯</button>`);
  zone.appendChild(scene);
  const cible = scene.querySelector('.cible');
  const affiche = scene.querySelector('.mj-score');
  const carquois = scene.querySelector('.carquois');
  const bouton = scene.querySelector('button');

  /** La position du centre de la cible (0 à 1), qui va et vient (la phase avance sans à-coup quand elle accélère). */
  let phase = 0;
  const pos = () => (Math.sin(phase) + 1) / 2;
  const boucle = () => {
    if (!vivant) return;
    const t = performance.now();
    phase += ((t - (t0 || t)) / 1000) * Math.PI * vitesse;
    t0 = t;
    cible.style.left = `${pos() * 100}%`;
    requestAnimationFrame(boucle);
  };

  const tirer = async () => {
    if (!pret || !vivant) return;
    pret = false;
    bouton.disabled = true;
    const piste = scene.querySelector('.piste').getBoundingClientRect().width || 1;
    const ecart = (Math.abs(pos() - 0.5) * piste) / (cible.getBoundingClientRect().width / 2 || 1);
    const gain = (ANNEAUX.find(([e]) => ecart <= e) || [0, 0])[1];
    points += gain;
    tirees += 1;
    affiche.textContent = points;
    carquois.textContent = '🏹'.repeat(FLECHES - tirees);
    const z = zone.getBoundingClientRect(), r = scene.querySelector('.viseur').getBoundingClientRect();
    envol(zone, r.left - z.left, r.top - z.top - 20, gain ? `+${gain}` : 'Raté', gain >= 6 ? 'bon' : gain ? '' : 'mauvais');
    if (gain >= 8) son.fanfare(); else if (gain) son.bon(); else son.mauvais();
    scene.classList.remove('tir'); void scene.offsetWidth; scene.classList.add('tir');
    await attendre(650);
    if (!vivant) return;
    if (tirees >= FLECHES) { vivant = false; fin(points); return; }
    vitesse += 0.1;
    pret = true;
    bouton.disabled = false;
  };
  bouton.addEventListener('pointerdown', (e) => { e.preventDefault(); tirer(); });
  const clavier = (e) => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); tirer(); } };
  addEventListener('keydown', clavier);

  (async () => {
    t0 = performance.now();
    boucle();
    await decompte(zone, () => vivant);
    if (!vivant) return;
    pret = true;
    bouton.disabled = false;
  })();
  return () => { vivant = false; removeEventListener('keydown', clavier); };
}

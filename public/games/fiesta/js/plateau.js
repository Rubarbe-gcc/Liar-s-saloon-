/**
 * FIESTA — le dessin du plateau : une boucle de cases en rectangle, l'étoile, les pions.
 *
 * Les positions sont en pourcentage du cadre : le plateau se redessine à la
 * taille de l'écran (plus de colonnes à l'horizontale qu'en portrait).
 */

import { CASES, PRIX_ETOILE, reseau } from '../../../shared/fiesta/partie.js';

const $ = (id) => document.getElementById(id);
let disposition = null;   // { cols, rangs, pos: [{x, y}] en % }

/** Les coordonnées de chaque case : le réseau de la carte (cartes.js), ramené au cadre, en %. */
function calculer(p) {
  const g = reseau(p);
  const xs = g.xy.map((q) => q[0]), zs = g.xy.map((q) => q[1]);
  const x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2, z0 = Math.min(...zs) - 2, z1 = Math.max(...zs) + 2;
  const cols = (x1 - x0) / 3, rangs = (z1 - z0) / 3;
  const pos = g.xy.map(([x, z]) => ({ x: ((x - x0) / (x1 - x0)) * 100, y: ((z - z0) / (z1 - z0)) * 100 }));
  return { cols, rangs, pos, g };
}

/** Une petite décalée pour chaque joueur, pour que les pions ne se cachent pas. */
const DECALAGES = [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]];

export function dessiner(p) {
  const h = $('plateau');
  const cadre = h.parentElement;
  disposition = calculer(p);
  const { cols, rangs, pos, g } = disposition;
  // Le plateau garde ses proportions et tient dans son cadre.
  const ratio = cols / rangs;
  const W = cadre.clientWidth;
  const H = cadre.clientHeight;
  const largeur = Math.min(W, H * ratio);
  h.style.width = `${largeur}px`;
  h.style.height = `${largeur / ratio}px`;
  const cellule = largeur / cols;
  h.style.setProperty('--tc', `${Math.min(46, cellule * 0.62)}px`);
  h.style.setProperty('--tp', `${Math.min(34, cellule * 0.46)}px`);
  const liens = g.suiv.flatMap((ss, i) => ss.map((x) => `M${pos[i].x * 10},${(pos[i].y * 10) / ratio} L${pos[x].x * 10},${(pos[x].y * 10) / ratio}`)).join(' ');
  h.innerHTML = `<svg viewBox="0 0 1000 ${1000 / ratio}" preserveAspectRatio="none" aria-hidden="true">
      <path class="chemin" d="${liens}"/><path class="chemin-pointille" d="${liens}"/></svg>
    ${p.cases.map((t, i) => `<div class="case c-${t}" data-i="${i}" style="left:${pos[i].x}%;top:${pos[i].y}%"
      title="${CASES[t].nom}${CASES[t].texte ? ` — ${CASES[t].texte}` : ''}">${CASES[t].glyphe || ''}</div>`).join('')}
    <div class="etoile-plateau" id="etoile-plateau" title="L’étoile : ${PRIX_ETOILE} pièces en passant devant">⭐</div>
    <div class="centre-plateau"><b>FIESTA</b><small>⭐ = ${PRIX_ETOILE} 🪙 en passant devant</small></div>
    ${p.joueurs.map((j) => `<div class="pion" data-j="${j.i}" style="--pc:${j.couleur}">${j.avatar}</div>`).join('')}`;
  for (const j of p.joueurs) placerPion(j.i, j.pos, p);
  placerEtoile(p.etoile);
}

/** L'étoile se pose sur sa case (elle s'envole ailleurs après un achat). */
export function placerEtoile(c) {
  const el = $('etoile-plateau');
  if (!el || !disposition) return;
  const q = disposition.pos[c] || disposition.pos[0];
  el.style.left = `${q.x}%`;
  el.style.top = `${q.y}%`;
  el.classList.remove('arrive'); void el.offsetWidth; el.classList.add('arrive');
}

/** Pose un pion sur une case (avec la petite décalée qui lui est propre). */
export function placerPion(i, caseI, p) {
  const el = $('plateau').querySelector(`.pion[data-j="${i}"]`);
  if (!el || !disposition) return;
  const q = disposition.pos[Math.max(0, Math.min(caseI, disposition.pos.length - 1))];
  const autres = p ? p.joueurs.filter((j) => j.pos === caseI).length : 1;
  const [dx, dy] = autres > 1 ? DECALAGES[i] : [0, 0];
  const cw = 100 / disposition.cols;
  const ch = 100 / disposition.rangs;
  el.style.left = `${q.x + dx * cw}%`;
  el.style.top = `${q.y + dy * ch}%`;
}

export function sauterPion(i) {
  const el = $('plateau').querySelector(`.pion[data-j="${i}"]`);
  if (!el) return;
  el.classList.remove('saute'); void el.offsetWidth; el.classList.add('saute');
}

export function marquerActif(i) {
  $('plateau').querySelectorAll('.pion').forEach((el) => el.classList.toggle('actif', Number(el.dataset.j) === i));
}

export function viserCase(c) {
  const el = $('plateau').querySelector(`.case[data-i="${c}"]`);
  if (!el) return;
  el.classList.remove('vise'); void el.offsetWidth; el.classList.add('vise');
}

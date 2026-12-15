/**
 * FIL DE LAME — les personnages en pied pour l'action : des silhouettes à contre-jour (aplat sombre, liseré de lumière
 * de la couleur du personnage), comme les plans de combat des animés. Tournées vers la droite ; le lecteur retourne.
 * silhouette(cle, pose, { lame, id }) → une chaîne SVG (viewBox 0 0 400 500).
 * Poses : debout, garde, elan, saut, coupe, chute, course, griffe, a-genoux.
 */

import { PERSOS, NOEUDS } from '../../../shared/fildelame/monde.js';

// Les articulations : tête, cou, bassin, coude/main arrière (g) et avant (d), genou/pied arrière (g) et avant (d), angle de la lame.
const POSES = {
  debout: { t: [200, 92], c: [200, 132], b: [200, 262], cg: [172, 200], mg: [168, 262], cd: [228, 200], md: [232, 262], gg: [184, 350], pg: [180, 450], gd: [216, 350], pd: [222, 450], lame: 100, fourreau: true },
  garde: { t: [190, 96], c: [192, 136], b: [190, 262], cg: [168, 196], mg: [222, 214], cd: [232, 186], md: [236, 210], gg: [150, 350], pg: [120, 452], gd: [240, 340], pd: [270, 452], lame: -40 },
  elan: { t: [268, 150], c: [250, 182], b: [176, 268], cg: [222, 232], mg: [286, 236], cd: [290, 210], md: [330, 214], gg: [110, 320], pg: [40, 380], gd: [246, 340], pd: [300, 450], lame: -4 },
  saut: { t: [210, 70], c: [206, 108], b: [196, 230], cg: [168, 78], mg: [196, 30], cd: [240, 76], md: [204, 28], gg: [150, 290], pg: [196, 330], gd: [250, 280], pd: [300, 330], lame: -120 },
  coupe: { t: [236, 176], c: [224, 210], b: [184, 300], cg: [190, 266], mg: [140, 300], cd: [216, 270], md: [150, 306], gg: [110, 380], pg: [70, 452], gd: [260, 370], pd: [300, 452], lame: 160 },
  chute: { t: [120, 200], c: [148, 220], b: [240, 300], cg: [120, 150], mg: [96, 110], cd: [180, 170], md: [210, 120], gg: [300, 260], pg: [360, 210], gd: [300, 340], pd: [370, 320], lame: null },
  course: { t: [238, 110], c: [228, 146], b: [194, 266], cg: [176, 200], mg: [140, 240], cd: [262, 196], md: [282, 160], gg: [140, 340], pg: [92, 360], gd: [250, 330], pd: [262, 450], lame: 150 },
  griffe: { t: [260, 140], c: [244, 176], b: [180, 270], cg: [250, 210], mg: [318, 190], cd: [276, 236], md: [346, 236], gg: [120, 340], pg: [70, 440], gd: [240, 350], pd: [290, 450], lame: null },
  'a-genoux': { t: [206, 200], c: [204, 238], b: [196, 340], cg: [176, 290], mg: [196, 330], cd: [232, 290], md: [236, 340], gg: [160, 410], pg: [120, 460], gd: [250, 400], pd: [250, 460], lame: 70 },
  // Les poses des gestes (shared/fildelame/gestes.js).
  haute: { t: [196, 100], c: [198, 140], b: [198, 264], cg: [176, 96], mg: [200, 40], cd: [226, 92], md: [206, 38], gg: [168, 350], pg: [150, 452], gd: [232, 344], pd: [262, 452], lame: -120 },
  iai: { t: [210, 150], c: [206, 188], b: [190, 300], cg: [176, 240], mg: [196, 290], cd: [236, 236], md: [204, 292], gg: [140, 380], pg: [100, 452], gd: [250, 370], pd: [286, 452], lame: 170 },
  pointe: { t: [232, 140], c: [222, 176], b: [184, 280], cg: [180, 200], mg: [140, 170], cd: [270, 190], md: [320, 194], gg: [124, 360], pg: [80, 452], gd: [250, 350], pd: [292, 452], lame: 0 },
  basse: { t: [238, 150], c: [226, 186], b: [190, 286], cg: [246, 236], mg: [280, 250], cd: [184, 236], md: [150, 280], gg: [130, 360], pg: [90, 452], gd: [240, 360], pd: [280, 452], lame: 165 },
  ciel: { t: [200, 110], c: [200, 150], b: [200, 270], cg: [190, 100], mg: [204, 50], cd: [214, 100], md: [206, 52], gg: [180, 356], pg: [172, 452], gd: [222, 356], pd: [232, 452], lame: -90 },
  heron: { t: [204, 96], c: [202, 136], b: [200, 262], cg: [160, 190], mg: [110, 170], cd: [236, 190], md: [272, 200], gg: [200, 356], pg: [200, 452], gd: [252, 300], pd: [214, 340], lame: -10 },
  tapi: { t: [250, 250], c: [234, 280], b: [180, 350], cg: [220, 320], mg: [250, 360], cd: [262, 320], md: [300, 350], gg: [130, 400], pg: [104, 458], gd: [240, 410], pd: [270, 458], lame: 10 },
  ouvert: { t: [200, 96], c: [200, 136], b: [200, 262], cg: [150, 150], mg: [100, 140], cd: [250, 150], md: [300, 140], gg: [176, 350], pg: [160, 452], gd: [224, 350], pd: [240, 452], lame: -20 },
  plantee: { t: [204, 110], c: [204, 150], b: [198, 272], cg: [220, 214], mg: [246, 250], cd: [234, 210], md: [252, 248], gg: [180, 356], pg: [166, 452], gd: [222, 356], pd: [236, 452], lame: 88 },
};
export const LES_POSES = Object.keys(POSES);
/** La pose 2D d'une pose de geste (les poses 3D qui n'ont pas d'équivalent prennent la plus proche). */
const PROCHE = { dos: 'iai', large: 'garde', droite: 'ciel', penchee: 'elan', genou: 'a-genoux', rengaine: 'debout', abat: 'coupe' };
export const pose2d = (nom) => (POSES[nom] ? nom : PROCHE[nom] || 'garde');

/** Une silhouette en pied. lame : la lame brille de la couleur du Nœud. */
export function silhouette(cle, pose = 'garde', { lame = false, id = 's' } = {}) {
  const P = PERSOS[cle] || {};
  const S = POSES[pose] || POSES.garde;
  const acc = P.couleur || '#fff';
  const fonce = '#0c0a12';
  const haori = P.visage?.tenue?.haori;
  const cheveux = P.visage?.cheveux || { coupe: 'court', couleur: '#111' };
  const uid = `${id}-${cle}-${pose}`;
  const L = (a, b, w) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke-width="${w}"/>`;
  const membres = (w) => L(S.c, S.cg, w) + L(S.cg, S.mg, w * 0.9) + L(S.c, S.cd, w) + L(S.cd, S.md, w * 0.9) + L(S.b, S.gg, w * 1.25) + L(S.gg, S.pg, w * 1.1) + L(S.b, S.gd, w * 1.25) + L(S.gd, S.pd, w * 1.1);
  // Le torse : un trapèze du cou au bassin.
  const [cx, cy] = S.c, [bx, by] = S.b;
  const torse = `M${cx - 40} ${cy + 6} Q${cx} ${cy - 6} ${cx + 40} ${cy + 6} L${bx + 32} ${by} L${bx - 32} ${by} Z`
    // Le hakama : un pantalon large jusqu'aux genoux.
    + ` M${bx - 34} ${by - 6} L${S.gg[0] - 30} ${S.gg[1] + 24} L${S.gg[0] + 22} ${S.gg[1] + 30} L${bx} ${by + 30} L${S.gd[0] - 22} ${S.gd[1] + 30} L${S.gd[0] + 30} ${S.gd[1] + 24} L${bx + 34} ${by - 6} Z`;
  // Le haori qui flotte derrière.
  const flotte = haori ? `<path d="M${cx - 34} ${cy + 6} L${cx + 30} ${cy + 6} L${bx + 40} ${by + 70} Q${bx - 20} ${by + 96} ${bx - 92} ${by + 60} Z" fill="${haori}" stroke="${acc}" stroke-width="3" opacity=".95"/>` : '';
  // Les cheveux : une forme simple selon la coupe.
  const [tx, ty] = S.t;
  const coiffe = {
    queue: `<path d="M${tx - 6} ${ty - 30} Q${tx - 60} ${ty - 40} ${tx - 96} ${ty + 10} Q${tx - 50} ${ty - 6} ${tx - 20} ${ty - 6} Z"/>`,
    herisse: `<path d="M${tx - 34} ${ty} L${tx - 46} ${ty - 30} L${tx - 20} ${ty - 34} L${tx - 14} ${ty - 58} L${tx + 6} ${ty - 36} L${tx + 26} ${ty - 54} L${tx + 26} ${ty - 28} L${tx + 46} ${ty - 22} L${tx + 32} ${ty} Z"/>`,
    pics: `<path d="M${tx - 36} ${ty} L${tx - 56} ${ty - 34} L${tx - 22} ${ty - 34} L${tx - 16} ${ty - 66} L${tx + 6} ${ty - 38} L${tx + 30} ${ty - 62} L${tx + 28} ${ty - 30} L${tx + 54} ${ty - 26} L${tx + 34} ${ty} Z"/>`,
    long: `<path d="M${tx - 30} ${ty - 20} Q${tx - 70} ${ty + 60} ${tx - 64} ${ty + 120} L${tx - 20} ${ty + 30} Z"/>`,
    'long-attache': `<path d="M${tx - 28} ${ty - 10} Q${tx - 90} ${ty + 30} ${tx - 120} ${ty + 90} Q${tx - 60} ${ty + 30} ${tx - 24} ${ty + 16} Z"/>`,
    couettes: `<path d="M${tx - 30} ${ty - 10} Q${tx - 70} ${ty + 10} ${tx - 74} ${ty + 70} L${tx - 30} ${ty + 8} Z M${tx + 30} ${ty - 10} Q${tx + 50} ${ty + 20} ${tx + 44} ${ty + 70} L${tx + 24} ${ty + 6} Z"/>`,
    chignon: `<circle cx="${tx - 6}" cy="${ty - 44}" r="20"/>`,
    carre: `<path d="M${tx - 36} ${ty - 10} L${tx - 40} ${ty + 34} L${tx + 36} ${ty + 34} L${tx + 34} ${ty - 10} Z"/>`,
    meches: `<path d="M${tx - 38} ${ty - 6} L${tx - 50} ${ty + 30} L${tx - 26} ${ty + 12} L${tx - 20} ${ty + 40} L${tx} ${ty + 10} Z"/>`,
  }[cheveux.coupe] || '';
  // La lame : du poing avant, selon l'angle de la pose.
  let epee = '';
  if (S.lame != null && !P.pouvoirs) {
    const [mx, my] = S.md, a = (S.lame * Math.PI) / 180, l = 190;
    const fx = mx + Math.cos(a) * l, fy = my + Math.sin(a) * l, gx = mx - Math.cos(a) * 30, gy = my - Math.sin(a) * 30;
    const noeud = NOEUDS[P.noeud];
    const lueur = lame && noeud ? noeud.couleurs[1] : '#e8eef4';
    if (S.fourreau) epee = `<line x1="${mx - 12}" y1="${my - 110}" x2="${mx - 12}" y2="${my + 60}" stroke="${fonce}" stroke-width="10" stroke-linecap="round"/>`;
    else epee = `${lame ? `<line x1="${mx}" y1="${my}" x2="${fx}" y2="${fy}" stroke="${lueur}" stroke-width="22" stroke-linecap="round" opacity=".35" filter="url(#${uid}-f)"/>` : ''}
      <line x1="${gx}" y1="${gy}" x2="${mx}" y2="${my}" stroke="#3a2a1a" stroke-width="9" stroke-linecap="round"/>
      <line x1="${mx}" y1="${my}" x2="${fx}" y2="${fy}" stroke="${lame ? lueur : '#e8eef4'}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="${mx}" cy="${my}" r="8" fill="#c9a56a"/>
      <path d="M${mx} ${my} q-14 18 -6 34 M${mx} ${my} q10 20 2 36" stroke="#d62a3a" stroke-width="3" fill="none"/>`;
  }
  // Les griffes des Défaits.
  const griffes = P.pouvoirs ? [S.mg, S.md].map(([x, y]) => `<path d="M${x} ${y} l18 -8 M${x} ${y} l20 4 M${x} ${y} l14 14" stroke="${acc}" stroke-width="4" stroke-linecap="round"/>`).join('') : '';
  const yeux = P.defait ? `<circle cx="${tx + 12}" cy="${ty - 2}" r="4" fill="${P.visage.yeux.couleur}"/><circle cx="${tx + 12}" cy="${ty - 2}" r="10" fill="${P.visage.yeux.couleur}" opacity=".35"/>`
    : lame ? `<path d="M${tx + 6} ${ty - 4} l16 -2" stroke="${acc}" stroke-width="4" stroke-linecap="round"/>` : '';
  const echelle = P.taille || 1;
  return `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg" class="fl-s"><defs><filter id="${uid}-f"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <g transform="translate(200 470) scale(${echelle}) translate(-200 -470)">
    ${flotte}
    <g stroke="${acc}" stroke-linecap="round" opacity=".9">${membres(34)}</g>
    <path d="${torse}" fill="${acc}" stroke="${acc}" stroke-width="8" stroke-linejoin="round"/>
    <circle cx="${tx}" cy="${ty}" r="38" fill="${acc}"/>
    <g fill="${acc}" stroke="${acc}" stroke-width="6">${coiffe}</g>
    <g stroke="${fonce}" stroke-linecap="round" transform="translate(-3 -2)">${membres(27)}</g>
    <path d="${torse}" fill="${fonce}" transform="translate(-3 -2)"/>
    <circle cx="${tx - 3}" cy="${ty - 2}" r="34" fill="${fonce}"/>
    <g fill="${cheveux.couleur === '#f4f4f4' || cheveux.couleur === '#e8ecf0' || cheveux.couleur === '#dfe6f2' ? '#c8ccd4' : fonce}" transform="translate(-3 -2)">${coiffe}</g>
    ${epee}${griffes}${yeux}</g></svg>`;
}

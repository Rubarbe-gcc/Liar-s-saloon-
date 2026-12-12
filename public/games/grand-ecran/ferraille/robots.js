/**
 * FERRAILLE — les portraits des robots (SVG, même cadre que les visages : 300 × 360), en tôle cernée d'encre.
 * robot(cle, expression, { id }) : expression = neutre, combat (yeux vifs, rayures), eteint (yeux éteints),
 * eveil (les yeux s'allument, un halo), panne (yeux rouges qui grésillent, étincelles).
 * Chaque tête a sa forme (ROBOTS[cle].tete) : rond, carre, casque, monolithe, machoire, triple.
 */

import { ROBOTS } from '../../../shared/ferraille/monde.js';

const ENCRE = '#14121a';
const T = `stroke="${ENCRE}" stroke-linejoin="round"`;

function teinte(h, f) {
  const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return `#${c.map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))).toString(16).padStart(2, '0')).join('')}`;
}

/** Les yeux (une visière, des optiques rondes, une fente) selon la forme de tête. */
function yeux(forme, c, ex, uid) {
  const allume = ex !== 'eteint', panne = ex === 'panne';
  const coul = panne ? '#ff3a2a' : allume ? c : '#2a2c32';
  const lueur = allume ? `filter="url(#${uid}-l)"` : '';
  const anim = panne ? '<animate attributeName="opacity" values="1;.2;1;.6;0;1" dur=".7s" repeatCount="indefinite"/>' : ex === 'eveil' ? '<animate attributeName="opacity" values="0;1" dur="1.2s" fill="freeze"/>' : '';
  switch (forme) {
    case 'rond': return `<g ${lueur}><circle cx="124" cy="150" r="17" fill="${coul}">${anim}</circle><circle cx="176" cy="150" r="17" fill="${coul}">${anim}</circle></g><circle cx="124" cy="150" r="17" fill="none" ${T} stroke-width="4"/><circle cx="176" cy="150" r="17" fill="none" ${T} stroke-width="4"/>${allume ? '<circle cx="118" cy="144" r="5" fill="#fff"/><circle cx="170" cy="144" r="5" fill="#fff"/>' : ''}`;
    case 'monolithe': return `<rect x="104" y="146" width="92" height="10" fill="${coul}" ${lueur}>${anim}</rect>`;
    case 'triple': return `<g ${lueur}>${[118, 150, 182].map((x) => `<circle cx="${x}" cy="148" r="11" fill="${coul}">${anim}</circle>`).join('')}</g>`;
    case 'machoire': return `<g ${lueur}><path d="M104 140 L142 152 L104 160 Z M196 140 L158 152 L196 160 Z" fill="${coul}">${anim}</path></g>`;
    default: return `<path d="M100 138 Q150 126 200 138 L196 162 Q150 152 104 162 Z" fill="${ENCRE}"/><path d="M108 142 Q150 132 192 142 L190 156 Q150 148 110 156 Z" fill="${coul}" ${lueur}>${anim}</path>`;
  }
}

/** La tête selon sa forme : la coque, les plaques, les boulons. */
function tete(forme, c1, c2) {
  const boulons = (pts) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${teinte(c2, -0.3)}" ${T} stroke-width="1.5"/>`).join('');
  switch (forme) {
    case 'rond': return `<path d="M92 150 Q92 70 150 70 Q208 70 208 150 Q208 214 150 222 Q92 214 92 150 Z" fill="${c1}" ${T} stroke-width="5"/>
      <path d="M100 118 Q150 84 200 118" fill="none" stroke="${teinte(c1, 0.4)}" stroke-width="6"/>
      <rect x="128" y="188" width="44" height="16" rx="4" fill="${c2}" ${T} stroke-width="3"/><path d="M137 188 V204 M150 188 V204 M163 188 V204" stroke="${ENCRE}" stroke-width="2"/>${boulons([[106, 186], [194, 186]])}`;
    case 'carre': return `<path d="M88 82 L212 82 L218 206 L82 206 Z" fill="${c1}" ${T} stroke-width="5"/><path d="M88 82 L212 82 L206 112 L94 112 Z" fill="${c2}" ${T} stroke-width="4"/>
      <rect x="116" y="178" width="68" height="18" fill="${ENCRE}"/>${[124, 138, 152, 166].map((x) => `<rect x="${x}" y="181" width="8" height="12" fill="#ff7a1a" opacity=".6"/>`).join('')}${boulons([[98, 96], [202, 96], [94, 194], [206, 194]])}`;
    case 'casque': return `<path d="M96 160 Q90 74 150 66 Q210 74 204 160 L190 206 L110 206 Z" fill="${c1}" ${T} stroke-width="5"/><path d="M146 62 L154 62 L160 118 L140 118 Z" fill="${c2}" ${T} stroke-width="3"/>
      <path d="M110 176 Q150 196 190 176 L184 204 L116 204 Z" fill="${c2}" ${T} stroke-width="3"/>`;
    case 'monolithe': return `<path d="M100 60 L200 60 L206 220 L94 220 Z" fill="${c1}" ${T} stroke-width="5"/><path d="M100 60 L200 60 L196 74 L104 74 Z" fill="${teinte(c1, 0.25)}"/>
      <path d="M150 74 L150 130" stroke="${teinte(c1, 0.2)}" stroke-width="3"/><path d="M118 186 L182 186" stroke="${teinte(c1, 0.25)}" stroke-width="4"/>`;
    case 'machoire': return `<path d="M90 96 Q150 64 210 96 L214 160 L196 222 L104 222 L86 160 Z" fill="${c1}" ${T} stroke-width="5"/>
      <path d="M96 176 L204 176 L194 222 L106 222 Z" fill="${c2}" ${T} stroke-width="4"/>${[112, 130, 148, 166, 184].map((x) => `<path d="M${x} 176 l9 16 l9 -16" fill="#e8e0d0" ${T} stroke-width="2"/>`).join('')}${boulons([[100, 110], [200, 110]])}`;
    case 'triple': return `<path d="M84 100 L216 100 L222 210 L78 210 Z" fill="${c1}" ${T} stroke-width="5"/><path d="M78 120 L222 120 L222 136 L78 136 Z M78 172 L222 172 L222 188 L78 188 Z" fill="${c2}" ${T} stroke-width="3"/>
      <path d="M110 100 L120 70 L180 70 L190 100" fill="${c2}" ${T} stroke-width="4"/>${boulons([[90, 128], [210, 128], [90, 180], [210, 180]])}`;
    default: return '';
  }
}

export function robot(cle, ex = 'neutre', { id = 'r' } = {}) {
  const R = ROBOTS[cle];
  if (!R) return '';
  const uid = `${id}${cle}`.replace(/\W/g, '');
  const { corps, plaque, yeux: lum } = R.robot;
  const c1 = corps, c2 = plaque;
  const epaules = `<path d="M18 360 Q24 286 92 262 L208 262 Q276 286 282 360 Z" fill="${c2}" ${T} stroke-width="5"/>
    <path d="M60 300 Q80 270 120 266 L120 300 Z M240 300 Q220 270 180 266 L180 300 Z" fill="${teinte(c1, 0.15)}" ${T} stroke-width="3"/>
    <circle cx="150" cy="318" r="${ex === 'eteint' ? 10 : 14}" fill="${ex === 'eteint' ? '#2a2c32' : ex === 'panne' ? '#ff3a2a' : lum}" ${T} stroke-width="3"/>`;
  const cou = `<rect x="126" y="214" width="48" height="52" fill="${teinte(c1, -0.35)}" ${T} stroke-width="4"/><path d="M126 230 H174 M126 246 H174" stroke="${ENCRE}" stroke-width="2"/>`;
  const rayures = ex === 'combat' || ex === 'panne' ? `<path d="M108 100 L132 128 M180 186 L198 170 M112 196 L126 190" stroke="${teinte(c1, 0.6)}" stroke-width="3" stroke-linecap="round"/>` : '';
  const etincelles = ex === 'panne' ? `<g fill="#ffd27a">${[[212, 132], [222, 120], [206, 112], [88, 176]].map(([x, y], k) => `<path d="M${x} ${y} l6 -12 l2 10 l8 -4 l-6 10 z"><animate attributeName="opacity" values="0;1;0" dur="${0.4 + k * 0.13}s" repeatCount="indefinite"/></path>`).join('')}</g>` : '';
  const eveil = ex === 'eveil' ? `<circle cx="150" cy="150" r="120" fill="url(#${uid}-h)" opacity=".7"><animate attributeName="r" values="40;140" dur="1.4s" fill="freeze"/></circle>` : '';
  return `<svg viewBox="0 0 300 360" xmlns="http://www.w3.org/2000/svg" class="fl-v fe-robot"><defs>
      <filter id="${uid}-l" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="${uid}-h"><stop offset="0" stop-color="${lum}" stop-opacity=".8"/><stop offset="1" stop-color="${lum}" stop-opacity="0"/></radialGradient></defs>
    ${eveil}<g class="fl-v-corps">${epaules}${cou}</g><g class="fl-v-tete">${tete(R.tete, c1, c2)}${rayures}${yeux(R.tete, lum, ex, uid)}${etincelles}</g></svg>`;
}

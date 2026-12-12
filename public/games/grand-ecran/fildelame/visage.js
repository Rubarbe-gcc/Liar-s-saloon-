/**
 * FIL DE LAME — les visages, dessinés en SVG à la façon d'un anime (aplats, ombre portée nette, grands yeux à reflets).
 * visage(cle, expression, { id }) → une chaîne SVG, viewBox 0 0 300 360 (la tête en haut, les épaules en bas).
 * Les cadrages : CADRES.buste, CADRES.gros, CADRES.yeux (le lecteur change le viewBox).
 * Expressions : neutre, serieux, sourire, rire, colere, cri, choc, triste, larmes, peur, determine, demon.
 */

import { PERSOS } from '../../../shared/fildelame/monde.js';

export const CADRES = { buste: '0 0 300 360', gros: '62 52 176 210', yeux: '80 118 140 62' };
export const EXPRESSIONS = ['neutre', 'serieux', 'sourire', 'rire', 'colere', 'cri', 'choc', 'triste', 'larmes', 'peur', 'determine', 'demon'];

const ENCRE = '#1a1220';
const T = `stroke="${ENCRE}" stroke-linejoin="round" stroke-linecap="round"`;

/** Une couleur plus sombre (f > 0) ou plus claire (f < 0). */
export function teinte(h, f) {
  const n = parseInt(h.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f > 0 ? v * (1 - f) : v + (255 - v) * -f));
  return `#${c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

/* ---------------- Les cheveux : [derrière la tête, devant] ---------------- */
function cheveux(coupe, c) {
  const s = teinte(c, 0.35), l = teinte(c, -0.35);
  const p = (d, f = c) => `<path d="${d}" fill="${f}" ${T} stroke-width="3"/>`;
  const reflet = (d) => `<path d="${d}" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  // La frange par défaut : des mèches pointues sur le front.
  const frange = p('M92 128 Q90 70 150 58 Q210 70 208 128 L196 104 L188 132 L176 98 L164 126 L152 94 L140 124 L128 96 L118 130 L108 102 Z') + reflet('M120 74 Q150 64 180 74');
  switch (coupe) {
    case 'queue': return [
      p('M92 132 Q86 60 150 52 Q214 60 208 132 Z') + p('M192 60 Q252 34 258 104 Q258 176 232 244 Q232 166 206 112 Z', s),
      frange + p('M92 128 L86 170 L100 150 Z') + p('M208 128 L214 172 L200 150 Z')];
    case 'herisse': return [
      p('M84 140 L70 104 L92 98 L78 62 L108 70 L106 32 L134 54 L150 20 L166 54 L194 32 L192 70 L222 62 L208 98 L230 104 L216 140 Z'),
      p('M92 124 L96 84 Q150 50 204 84 L208 124 L194 100 L186 126 L172 92 L160 120 L148 88 L136 120 L124 92 L114 126 L104 100 Z') + reflet('M118 70 L128 60 M170 62 L180 70')];
    case 'long': return [
      p('M86 130 Q80 60 150 48 Q220 60 214 130 L230 300 L196 250 L204 160 L96 160 L104 250 L70 300 Z'),
      frange + p('M92 128 L84 210 L100 180 Z') + p('M208 128 L216 210 L200 180 Z')];
    case 'court': return [
      p('M90 136 Q84 58 150 50 Q216 58 210 136 Z'),
      p('M94 122 Q100 66 150 62 Q200 66 206 122 L190 100 L180 118 L166 92 L150 112 L136 92 L122 116 L110 98 Z') + reflet('M124 72 Q150 64 176 72')];
    case 'attache': return [
      p('M90 136 Q84 56 150 48 Q216 56 210 136 Z') + p('M196 70 Q232 80 226 130 Q220 110 206 104 Z', s),
      p('M94 120 Q104 64 150 60 Q196 64 206 120 Q186 84 150 82 Q114 84 94 120 Z') + p('M108 118 L100 160 L114 140 Z') + reflet('M126 70 Q150 64 174 70')];
    case 'chauve': return [
      p('M94 150 Q86 120 96 110 L104 150 Z') + p('M206 150 Q214 120 204 110 L196 150 Z'),
      `<path d="M98 112 Q104 70 150 66" fill="none" stroke="#fff" stroke-width="4" opacity=".35" stroke-linecap="round"/>`];
    case 'chignon': return [
      `<circle cx="150" cy="44" r="30" fill="${c}" ${T} stroke-width="3"/>` + p('M90 136 Q84 58 150 52 Q216 58 210 136 Z') + `<path d="M126 30 L182 58 M120 50 L180 26" stroke="#7a5a2a" stroke-width="4"/>`,
      p('M94 124 Q104 70 150 64 Q196 70 206 124 Q190 92 168 88 Q150 100 132 88 Q110 92 94 124 Z') + reflet('M122 74 Q150 66 178 74')];
    case 'long-attache': return [
      p('M88 134 Q82 56 150 46 Q218 56 212 134 Z') + p('M186 110 Q206 200 186 330 Q170 250 172 140 Z', s),
      frange + p('M92 128 L82 230 L102 186 Z') + p('M208 128 L218 230 L198 186 Z')];
    case 'carre': return [
      p('M84 132 Q80 56 150 48 Q220 56 216 132 L220 214 L190 206 L196 150 L104 150 L110 206 L80 214 Z'),
      p('M92 126 Q96 66 150 60 Q204 66 208 126 Q196 108 186 112 Q150 90 114 112 Q104 108 92 126 Z') + reflet('M120 72 Q150 64 180 72')];
    case 'rase': return [
      p('M92 132 Q88 62 150 56 Q212 62 208 132 Z'),
      `<path d="M98 120 Q104 74 150 68 Q196 74 202 120" fill="none" stroke="${s}" stroke-width="6" opacity=".5"/>`];
    case 'meches': return [
      p('M86 140 Q78 60 150 46 Q222 60 214 140 L222 186 L204 160 L96 160 L78 186 Z'),
      p('M90 132 Q90 66 150 56 Q210 66 210 132 L198 96 L186 140 L174 92 L162 132 L150 86 L138 136 L126 92 L114 140 L102 98 Z') + reflet('M116 72 Q150 60 184 72')];
    case 'couettes': return [
      p('M90 134 Q84 58 150 50 Q216 58 210 134 Z') + p('M88 110 Q40 120 40 210 Q58 170 92 150 Z', s) + p('M212 110 Q260 120 260 210 Q242 170 208 150 Z', s),
      frange + `<circle cx="92" cy="112" r="8" fill="#ff5a8a" ${T} stroke-width="2"/><circle cx="208" cy="112" r="8" fill="#ff5a8a" ${T} stroke-width="2"/>`];
    case 'pics': return [
      p('M80 150 L60 110 L88 102 L70 60 L104 70 L100 24 L132 52 L150 10 L168 52 L200 24 L196 70 L230 60 L212 102 L240 110 L220 150 Z'),
      p('M90 128 L88 74 L112 92 L118 60 L138 86 L150 54 L162 86 L182 60 L188 92 L212 74 L210 128 L196 104 L186 134 L170 98 L156 130 L144 98 L130 132 L116 102 L104 132 Z')];
    case 'bandeau': return [
      p('M88 134 Q82 58 150 50 Q218 58 212 134 Z'),
      p('M92 118 L96 92 Q150 70 204 92 L208 118 L196 100 L184 116 L170 96 L150 112 L130 96 L116 116 L104 100 Z')];
    default: return [p('M90 136 Q84 58 150 50 Q216 58 210 136 Z'), frange];
  }
}

/* ---------------- Les yeux ---------------- */
function yeux(v, ex, id) {
  const coul = v.yeux.couleur, forme = v.yeux.forme;
  const g = `${id}-iris`;
  const defs = `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${teinte(coul, 0.6)}"/><stop offset=".55" stop-color="${coul}"/><stop offset="1" stop-color="${teinte(coul, -0.45)}"/></linearGradient>`;
  const femme = !!v.femme;
  if (forme === 'masque') return { defs, svg: '' };
  // Les yeux fermés de joie.
  if (ex === 'rire') return { defs, svg: [122, 178].map((x) => `<path d="M${x - 16} 154 Q${x} 138 ${x + 16} 154" fill="none" ${T} stroke-width="4.5"/>`).join('') };
  const ouvert = { choc: 1.15, peur: 1.12, cri: 0.9, colere: 0.72, serieux: 0.8, determine: 0.8, triste: 0.86, larmes: 0.86, demon: 0.9 }[ex] || 1;
  const fin = forme === 'fin' ? 0.82 : forme === 'endormi' ? 0.62 : 1;
  const ry = 19 * ouvert * fin, rx = 15.5;
  const pupille = ex === 'choc' || ex === 'peur' ? 0.35 : 1;
  let svg = '';
  for (const [x, cote] of [[122, -1], [178, 1]]) {
    const cy = 152;
    // Le blanc, l'iris, la pupille, les reflets.
    svg += `<ellipse cx="${x}" cy="${cy}" rx="${rx + 4}" ry="${ry + 2}" fill="#fff"/>`;
    if (forme === 'aveugle') svg += `<ellipse cx="${x}" cy="${cy + 2}" rx="${rx - 2}" ry="${ry - 2}" fill="#dfe6e8" opacity=".9"/>`;
    else if (forme === 'vide') svg += `<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000"/><circle cx="${x}" cy="${cy}" r="3" fill="#fff"/>`;
    else {
      svg += `<ellipse cx="${x}" cy="${cy + 1}" rx="${rx * (ex === 'choc' ? 0.7 : 1)}" ry="${ry * (ex === 'choc' ? 0.75 : 1)}" fill="url(#${g})" stroke="${teinte(coul, 0.7)}" stroke-width="1.5"/>`;
      if (forme === 'fente' || ex === 'demon') svg += `<ellipse cx="${x}" cy="${cy + 1}" rx="2.4" ry="${ry * 0.8}" fill="#000"/>`;
      else svg += `<ellipse cx="${x}" cy="${cy + 2}" rx="${6 * pupille}" ry="${8 * pupille}" fill="${teinte(coul, 0.8)}"/>`;
      if (ex !== 'choc' && ex !== 'demon') svg += `<circle cx="${x - 5}" cy="${cy - 6}" r="4.5" fill="#fff"/><circle cx="${x + 5}" cy="${cy + 7}" r="2" fill="#fff" opacity=".85"/>`;
    }
    // La paupière du haut, épaisse, et les cils.
    const h = cy - ry - 1, pente = { colere: 7, serieux: 4, determine: 5, triste: -5, larmes: -5, peur: -3, demon: 6 }[ex] || 0;
    const ix = x - cote * 18, ex2 = x + cote * 18;
    svg += `<path d="M${ix} ${h + 6 + (cote < 0 ? pente : 0) * 0.3} Q${x} ${h - 4 + (forme === 'endormi' ? 8 : 0)} ${ex2} ${h + 4 + (cote > 0 ? 0 : 0)}" fill="none" ${T} stroke-width="${femme ? 6 : 5}"/>`;
    if (femme) svg += `<path d="M${ex2} ${h + 4} l${cote * 7} -6 M${ex2 - cote * 3} ${h + 1} l${cote * 6} -8" ${T} stroke-width="2.5"/>`;
    if (forme === 'endormi' || ex === 'serieux' || ex === 'determine' || ex === 'colere') svg += `<path d="M${ix} ${h + 8} Q${x} ${h + 4 + ry * 0.25} ${ex2} ${h + 7}" fill="${v.peau}" stroke="none" opacity=".95"/><path d="M${ix} ${h + 8} Q${x} ${h + 4 + ry * 0.25} ${ex2} ${h + 7}" fill="none" ${T} stroke-width="4"/>`;
    svg += `<path d="M${x - 12} ${cy + ry + 3} Q${x} ${cy + ry + 6} ${x + 12} ${cy + ry + 3}" fill="none" stroke="${ENCRE}" stroke-width="1.6" opacity=".6"/>`;
    // Les sourcils.
    const sy = h - 12, inc = { colere: 9, determine: 6, serieux: 4, triste: -8, larmes: -8, peur: -9, choc: -6, cri: 5, demon: 9 }[ex] || 0;
    const sint = x - cote * 16, sext = x + cote * 18;
    svg += `<path d="M${sint} ${sy + inc} Q${x} ${sy - 6} ${sext} ${sy + (inc < 0 ? 2 : -inc * 0.3)}" fill="none" ${T} stroke-width="${femme ? 3 : 5}"/>`;
  }
  return { defs, svg };
}

/* ---------------- La bouche ---------------- */
function bouche(ex, peau) {
  const y = 198, l = '#7a2030';
  switch (ex) {
    case 'sourire': return `<path d="M136 ${y - 2} Q150 ${y + 10} 164 ${y - 2}" fill="none" ${T} stroke-width="3.5"/>`;
    case 'rire': return `<path d="M132 ${y - 4} Q150 ${y + 22} 168 ${y - 4} Z" fill="${l}" ${T} stroke-width="3"/><path d="M136 ${y - 2} L164 ${y - 2}" stroke="#fff" stroke-width="3"/>`;
    case 'cri': return `<path d="M130 ${y - 8} Q150 ${y - 14} 170 ${y - 8} Q174 ${y + 22} 150 ${y + 28} Q126 ${y + 22} 130 ${y - 8} Z" fill="${l}" ${T} stroke-width="3"/><path d="M134 ${y - 6} L166 ${y - 6}" stroke="#fff" stroke-width="4"/><path d="M140 ${y + 18} Q150 ${y + 12} 160 ${y + 18}" fill="#ff7a8a"/>`;
    case 'colere': return `<path d="M134 ${y} L166 ${y} L164 ${y + 8} L136 ${y + 8} Z" fill="#fff" ${T} stroke-width="2.5"/><path d="M142 ${y} L142 ${y + 8} M150 ${y} L150 ${y + 8} M158 ${y} L158 ${y + 8}" stroke="${ENCRE}" stroke-width="1.5"/>`;
    case 'choc': case 'peur': return `<ellipse cx="150" cy="${y + 2}" rx="7" ry="9" fill="${l}" ${T} stroke-width="3"/>`;
    case 'triste': case 'larmes': return `<path d="M138 ${y + 4} Q150 ${y - 6} 162 ${y + 4}" fill="none" ${T} stroke-width="3"/>`;
    case 'demon': return `<path d="M130 ${y - 4} Q150 ${y + 10} 170 ${y - 4}" fill="none" ${T} stroke-width="3"/><path d="M138 ${y} l3 7 l3 -6 M156 ${y} l3 7 l3 -7" fill="#fff" stroke="${ENCRE}" stroke-width="1.5"/>`;
    case 'serieux': case 'determine': return `<path d="M140 ${y} L160 ${y}" ${T} stroke-width="3.5"/>`;
    default: return `<path d="M142 ${y} Q150 ${y + 3} 158 ${y}" fill="none" ${T} stroke-width="3"/>`;
  }
}

/* ---------------- Les motifs du haori ---------------- */
function motif(nom, c, id) {
  const m = teinte(c, -0.35), s = teinte(c, 0.3);
  const P = (w, h, contenu) => `<pattern id="${id}-mo" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${c}"/>${contenu}</pattern>`;
  switch (nom) {
    case 'lanternes': return P(40, 46, `<rect x="12" y="10" width="16" height="22" rx="7" fill="${m}"/><path d="M20 6 L20 10 M14 21 L26 21" stroke="${s}" stroke-width="2"/>`);
    case 'vagues': return P(36, 24, `<path d="M0 18 Q9 4 18 18 Q27 4 36 18" fill="none" stroke="${m}" stroke-width="3"/>`);
    case 'losanges': return P(28, 28, `<path d="M14 2 L26 14 L14 26 L2 14 Z" fill="none" stroke="${s}" stroke-width="2"/>`);
    case 'cordes': return P(30, 30, `<path d="M0 15 Q7 8 15 15 T30 15" fill="none" stroke="${m}" stroke-width="3"/>`);
    case 'fils': return P(30, 30, `<path d="M0 0 L30 30 M30 0 L0 30" stroke="${m}" stroke-width="1.5" opacity=".7"/>`);
    case 'plumes': case 'plumes-noires': return P(34, 40, `<path d="M8 36 Q18 10 30 4 Q24 24 8 36 Z" fill="${m}" opacity=".8"/>`);
    case 'feuilles': return P(32, 32, `<path d="M6 26 Q8 8 26 6 Q24 24 6 26 Z" fill="${m}"/>`);
    case 'braises': return P(30, 30, `<circle cx="10" cy="10" r="3" fill="#ff7a2a" opacity=".8"/><circle cx="24" cy="22" r="2" fill="#ffb05a" opacity=".7"/>`);
    case 'flocons': return P(32, 32, `<path d="M16 6 L16 26 M7 11 L25 21 M7 21 L25 11" stroke="${s}" stroke-width="2"/>`);
    case 'gouttes': return P(26, 30, `<path d="M13 6 Q20 18 13 24 Q6 18 13 6 Z" fill="${m}"/>`);
    case 'grues': return P(40, 34, `<path d="M6 24 L20 10 L34 24 L20 18 Z" fill="${s}" opacity=".8"/>`);
    case 'dunes': return P(40, 20, `<path d="M0 16 Q10 6 20 12 T40 10" fill="none" stroke="${m}" stroke-width="3"/>`);
    case 'soleil': return P(44, 44, `<circle cx="22" cy="22" r="9" fill="none" stroke="#f5d76e" stroke-width="2"/>`);
    case 'notes': return P(34, 34, `<circle cx="12" cy="24" r="4" fill="${m}"/><path d="M16 24 L16 8 L24 10" stroke="${m}" stroke-width="2" fill="none"/>`);
    case 'masques': return P(40, 40, `<ellipse cx="20" cy="20" rx="9" ry="12" fill="${s}" opacity=".5"/>`);
    case 'rouages': return P(40, 40, `<circle cx="20" cy="20" r="9" fill="none" stroke="${m}" stroke-width="4" stroke-dasharray="4 3"/>`);
    case 'lettres': return P(30, 30, `<path d="M6 8 L14 8 M10 8 L10 20 M18 12 L26 12 M18 18 L26 18" stroke="${m}" stroke-width="2"/>`);
    default: return P(10, 10, '');
  }
}

/* ---------------- Les marques ---------------- */
function marque(m, v) {
  switch (m) {
    case 'ruban': return `<path d="M200 70 q18 -10 26 4 q-14 4 -26 -4 z M200 70 q4 -18 20 -16 q-6 12 -20 16 z" fill="#d62a3a" ${T} stroke-width="2"/><path d="M204 74 L218 110 M206 74 L226 104" stroke="#d62a3a" stroke-width="3"/>`;
    case 'bandeau': return `<path d="M90 102 Q150 84 210 102 L210 116 Q150 98 90 116 Z" fill="#f2f2f2" ${T} stroke-width="2.5"/><path d="M90 108 L66 122 L74 100 Z" fill="#f2f2f2" ${T} stroke-width="2"/>`;
    case 'barbe': return `<path d="M112 196 Q150 242 188 196 Q182 226 150 232 Q118 226 112 196 Z" fill="${teinte(v.cheveux.couleur, -0.1)}" opacity=".8"/>`;
    case 'barbe-blanche': return `<path d="M110 190 Q150 270 190 190 Q186 240 150 262 Q114 240 110 190 Z" fill="#eeeeee" ${T} stroke-width="2.5"/>`;
    case 'rides': return `<path d="M104 168 q6 4 10 0 M186 168 q6 4 10 0 M134 112 q16 -4 32 0" fill="none" stroke="${ENCRE}" stroke-width="1.5" opacity=".5"/>`;
    case 'cicatrice-joue': return `<path d="M176 160 L196 196 M184 170 L190 166 M188 180 L194 176" stroke="#7a2a2a" stroke-width="3" stroke-linecap="round"/>`;
    case 'lunettes': return `<circle cx="122" cy="152" r="22" fill="none" stroke="#7a3d00" stroke-width="3.5"/><circle cx="178" cy="152" r="22" fill="none" stroke="#7a3d00" stroke-width="3.5"/><path d="M144 150 L156 150" stroke="#7a3d00" stroke-width="3.5"/>`;
    case 'grain': return `<circle cx="168" cy="186" r="2.4" fill="${ENCRE}"/>`;
    case 'monocle': return `<circle cx="178" cy="152" r="22" fill="rgba(255,240,180,.15)" stroke="#d9b44a" stroke-width="3.5"/><path d="M198 160 Q214 220 200 260" fill="none" stroke="#d9b44a" stroke-width="1.5"/>`;
    case 'fissures': return `<g stroke="#2a0a14" stroke-width="2" fill="none" opacity=".75"><path d="M104 160 l-8 10 l4 8 l-6 10"/><path d="M196 162 l8 8 l-2 10 l7 8"/><path d="M140 108 l-6 -10 l4 -6"/></g><g stroke="#ff3b6b" stroke-width="1" fill="none" opacity=".7"><path d="M104 160 l-8 10 l4 8 l-6 10"/><path d="M196 162 l8 8 l-2 10 l7 8"/></g>`;
    case 'fil-joue': return `<path d="M188 170 L204 182 M190 180 l6 -6 M196 186 l6 -6 M106 176 L94 190" stroke="#d6142a" stroke-width="2.5" stroke-linecap="round"/>`;
    default: return '';
  }
}

/** La grue de papier (la messagère). */
function grue(ex) {
  const bat = ex === 'cri' || ex === 'choc' ? -18 : 0;
  return `<g transform="translate(150 190)"><path d="M-110 ${-20 + bat} L0 -10 L-20 30 Z" fill="#f4f0e6" ${T} stroke-width="3"/><path d="M110 ${-20 + bat} L0 -10 L20 30 Z" fill="#fffaf0" ${T} stroke-width="3"/>
    <path d="M-20 30 L0 -10 L20 30 L0 46 Z" fill="#ece6d8" ${T} stroke-width="3"/><path d="M0 -10 L-4 -70 L-26 -80 L-10 -62 Z" fill="#fffaf0" ${T} stroke-width="3"/><circle cx="-12" cy="-70" r="2.5" fill="${ENCRE}"/>
    <path d="M10 40 L60 70 L30 40 Z" fill="#fffaf0" ${T} stroke-width="3"/></g>`;
}

/**
 * Le visage d'un personnage. expression : une de EXPRESSIONS. id : un identifiant unique (les dégradés du SVG).
 */
export function visage(cle, expression = 'neutre', { id = 'v', perso = null } = {}) {
  // perso : un personnage d'une autre série (FERRAILLE), au même format.
  const P = perso || PERSOS[cle];
  if (!P) return '';
  const ex = EXPRESSIONS.includes(expression) ? expression : 'neutre';
  const uid = `${id}-${cle}`;
  if (P.objet === 'grue') return `<svg viewBox="${CADRES.buste}" xmlns="http://www.w3.org/2000/svg" class="fl-v">${grue(ex)}</svg>`;
  const v = P.visage;
  const peau = v.peau, ombre = teinte(peau, 0.22);
  const [derriere, devant] = cheveux(v.cheveux.coupe, v.cheveux.couleur);
  const { defs: dY, svg: sY } = yeux(v, ex, uid);
  const t = v.tenue || {};
  const haori = t.haori, col = t.col || '#1b1f2e';
  const defsM = haori ? motif(t.motif, haori, uid) : '';
  // Le corps : le haori (ouvert) par-dessus l'uniforme au col croisé.
  // Des habits d'aujourd'hui (FERRAILLE) : un t-shirt ou un sweat, une veste ouverte, une capuche.
  const corps = t.moderne ? `
    <path d="M24 360 Q30 290 96 262 Q150 284 204 262 Q270 290 276 360 Z" fill="${col}" ${T} stroke-width="3.5"/>
    <path d="M122 258 Q150 286 178 258" fill="none" stroke="${teinte(col, 0.3)}" stroke-width="8"/><path d="M122 258 Q150 286 178 258" fill="none" ${T} stroke-width="2.5"/>
    ${t.capuche ? `<path d="M80 270 Q96 236 150 240 Q204 236 220 270 Q200 252 150 254 Q100 252 80 270 Z" fill="${teinte(col, 0.18)}" ${T} stroke-width="3"/><path d="M138 284 L134 330 M162 284 L166 330" stroke="${teinte(col, 0.5)}" stroke-width="4"/>` : ''}
    ${t.veste ? `<path d="M18 360 Q22 286 92 258 L128 300 L122 360 Z" fill="${t.veste}" ${T} stroke-width="3.5"/><path d="M282 360 Q278 286 208 258 L172 300 L178 360 Z" fill="${t.veste}" ${T} stroke-width="3.5"/><path d="M92 258 L112 290 L128 300 M208 258 L188 290 L172 300" fill="none" stroke="${teinte(t.veste, 0.35)}" stroke-width="3"/>` : ''}` : `
    <path d="M24 360 Q30 290 96 262 L150 300 L204 262 Q270 290 276 360 Z" fill="${col}" ${T} stroke-width="3.5"/>
    <path d="M118 250 L150 312 L182 250" fill="none" stroke="#f4efe6" stroke-width="9"/>
    <path d="M118 250 L150 312 L182 250" fill="none" ${T} stroke-width="2.5"/>
    ${haori ? `<path d="M18 360 Q22 286 92 258 L132 330 L120 360 Z" fill="url(#${uid}-mo)" ${T} stroke-width="3.5"/><path d="M282 360 Q278 286 208 258 L168 330 L180 360 Z" fill="url(#${uid}-mo)" ${T} stroke-width="3.5"/>` : ''}`;
  const cou = `<path d="M130 210 L130 262 Q150 276 170 262 L170 210 Z" fill="${peau}" ${T} stroke-width="3"/><path d="M130 226 Q150 244 170 226 L170 214 L130 214 Z" fill="${ombre}"/>`;
  const tete = `<path d="M96 124 Q94 66 150 60 Q206 66 204 124 L202 160 Q198 196 150 228 Q102 196 98 160 Z" fill="${peau}" ${T} stroke-width="3.5"/>
    <path d="M98 124 Q150 108 202 124 L202 133 Q150 120 98 133 Z" fill="${ombre}" opacity=".7"/>
    <path d="M96 150 q-12 -6 -10 12 q2 14 14 12 M204 150 q12 -6 10 12 q-2 14 -14 12" fill="${peau}" ${T} stroke-width="3"/>`;
  const nez = `<path d="M151 166 L147 180 L153 180" fill="none" stroke="${ENCRE}" stroke-width="2" opacity=".7"/>`;
  const joues = ['rire', 'sourire', 'peur', 'larmes'].includes(ex) || v.femme ? `<ellipse cx="114" cy="182" rx="11" ry="4" fill="#ff7a8a" opacity=".35"/><ellipse cx="186" cy="182" rx="11" ry="4" fill="#ff7a8a" opacity=".35"/>` : '';
  const larmes = ex === 'larmes' ? `<path d="M118 170 Q112 200 120 232 M182 170 Q188 200 180 232" fill="none" stroke="#9ad8ff" stroke-width="5" stroke-linecap="round" opacity=".9"/>` : '';
  const sueur = ex === 'peur' || ex === 'choc' ? `<path d="M206 108 q10 14 0 22 q-10 -8 0 -22 z" fill="#bfe8ff" ${T} stroke-width="2"/>` : '';
  const masque = v.yeux.forme === 'masque' ? `<path d="M100 96 Q150 70 200 96 L198 170 Q190 214 150 224 Q110 214 102 170 Z" fill="#fbfbf6" ${T} stroke-width="3"/>
    <path d="M110 148 Q124 136 138 148 Q124 154 110 148 Z M162 148 Q176 136 190 148 Q176 154 162 148 Z" fill="#000"/><circle cx="124" cy="148" r="3" fill="#ff2f2f"/><circle cx="176" cy="148" r="3" fill="#ff2f2f"/>
    <path d="M132 196 Q150 ${ex === 'colere' || ex === 'cri' ? 186 : 206} 168 196" fill="none" stroke="#b01020" stroke-width="3"/><path d="M118 118 Q130 112 140 118 M160 118 Q170 112 182 118" stroke="${ENCRE}" stroke-width="2.5" fill="none"/>` : '';
  const lueur = ex === 'demon' || P.defait ? `<filter id="${uid}-l"><feGaussianBlur stdDeviation="3"/></filter>` : '';
  const yeuxBrillent = ex === 'demon' ? `<g filter="url(#${uid}-l)" opacity=".8"><circle cx="122" cy="152" r="12" fill="${v.yeux.couleur}"/><circle cx="178" cy="152" r="12" fill="${v.yeux.couleur}"/></g>` : '';
  return `<svg viewBox="${CADRES.buste}" xmlns="http://www.w3.org/2000/svg" class="fl-v"><defs>${dY}${defsM}${lueur}</defs>
    <g class="fl-v-corps">${derriere}${corps}${cou}</g>
    <g class="fl-v-tete">${tete}${joues}${masque || `${sY}${yeuxBrillent}${nez}${bouche(ex, peau)}`}${marque(v.marque, v)}${devant}${larmes}${sueur}</g></svg>`;
}

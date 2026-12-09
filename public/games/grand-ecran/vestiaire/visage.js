/**
 * VESTIAIRE — les visages, dessinés en SVG à l'encre, façon manga (trame de points, traits épais).
 * visage(perso, expression, { tenue, id }) → une chaîne SVG (viewBox 0 0 200 260, le visage au centre du haut).
 * expression : neutre, serieux, sourire, crie, choc, ego (l'ombre sur le haut du visage, les yeux qui brillent), triste.
 * Le lecteur cadre avec le viewBox : CADRES.gros, CADRES.yeux, CADRES.buste.
 */

export const CADRES = { buste: '0 0 200 260', gros: '38 34 124 150', yeux: '44 84 112 46', bouche: '60 120 80 50' };
export const EXPRESSIONS = ['neutre', 'serieux', 'sourire', 'crie', 'choc', 'ego', 'triste'];

const ENCRE = '#111';

/** Une couleur plus sombre (f de 0 à 1). */
function sombre(h, f) {
  const n = parseInt(h.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - f)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Les cheveux : [derrière la tête, devant (frange)]. */
function cheveux(c, coif) {
  const hi = `<g stroke="rgba(255,255,255,.4)" stroke-width="2.2" fill="none" stroke-linecap="round">`;
  const trait = `stroke="${ENCRE}" stroke-width="3.2" stroke-linejoin="round"`;
  switch (coif) {
    case 'pics': return [
      `<path d="M50 96 L34 70 L52 66 L38 36 L62 46 L60 14 L82 34 L96 6 L108 32 L130 12 L132 42 L158 30 L148 62 L168 64 L150 96 Z" fill="${c}" ${trait}/>`,
      `<path d="M54 98 L58 62 Q100 30 142 62 L146 98 L136 74 L130 96 L120 70 L112 94 L102 66 L92 94 L84 70 L74 96 L66 74 Z" fill="${c}" ${trait}/>${hi}<path d="M84 30 L92 18 M118 28 L126 20 M66 50 L72 40"/></g>`,
    ];
    case 'boucles': {
      const rond = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${trait}/>`;
      const arr = [[56, 80, 16], [62, 56, 18], [80, 40, 19], [102, 34, 20], [124, 40, 19], [140, 56, 18], [146, 80, 16]];
      return [arr.map(([x, y, r]) => rond(x, y, r)).join(''),
        `${[[70, 70, 13], [88, 62, 13], [106, 60, 13], [124, 66, 13], [136, 78, 11], [64, 84, 10]].map(([x, y, r]) => rond(x, y, r)).join('')}${hi}<path d="M84 34 Q90 30 96 34 M118 38 Q124 34 128 40"/></g>`];
    }
    case 'court': return [
      `<path d="M54 96 Q48 40 100 32 Q152 40 146 96 Z" fill="${c}" ${trait}/>`,
      `<path d="M58 90 Q62 54 100 50 Q136 52 142 86 Q128 70 112 72 Q106 64 96 70 Q78 66 58 90 Z" fill="${c}" ${trait}/>${hi}<path d="M80 44 Q96 38 116 44"/></g>`,
    ];
    case 'rase': return [
      `<path d="M56 94 Q52 46 100 40 Q148 46 144 94 Q140 60 100 56 Q60 60 56 94 Z" fill="${c}" ${trait}/>`,
      `<path d="M60 84 Q64 60 100 56 Q136 60 140 84 Q128 66 100 64 Q72 66 60 84 Z" fill="${c}" opacity=".9"/><g fill="rgba(255,255,255,.35)">${[70, 84, 98, 112, 126].map((x) => `<circle cx="${x}" cy="${62 + Math.abs(x - 98) * 0.12}" r="1.3"/>`).join('')}</g>`,
    ];
    case 'queue': return [
      `<path d="M52 100 Q44 36 100 30 Q156 36 148 100 Z" fill="${c}" ${trait}/><path d="M138 58 Q182 70 170 150 Q160 120 146 104 Z" fill="${c}" ${trait}/>`,
      `<path d="M56 108 Q52 58 100 46 Q146 56 146 104 L134 76 Q118 66 100 74 Q84 64 68 74 Z" fill="${c}" ${trait}/>${hi}<path d="M78 44 Q100 36 124 44 M150 80 Q164 100 164 128"/></g>`,
    ];
    case 'longs': return [
      `<path d="M50 96 Q40 30 100 26 Q160 30 150 96 L162 200 Q140 186 140 150 L60 150 Q60 186 38 200 Z" fill="${c}" ${trait}/>`,
      `<path d="M56 116 Q50 54 100 42 Q150 54 144 116 Q136 82 104 62 L100 70 L96 62 Q64 82 56 116 Z" fill="${c}" ${trait}/>${hi}<path d="M74 52 Q86 44 96 46 M126 54 Q136 66 140 82"/></g>`,
    ];
    case 'chauve': return [
      `<path d="M54 110 Q50 92 58 84 L62 108 Z M146 110 Q150 92 142 84 L138 108 Z" fill="${c}" ${trait}/>`,
      `<g stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none"><path d="M76 54 Q100 46 124 54"/></g>`,
    ];
    case 'meche':
    default: return [
      `<path d="M50 104 Q40 36 100 28 Q160 36 150 104 L140 80 L150 66 Z" fill="${c}" ${trait}/>`,
      `<path d="M54 104 Q50 52 102 42 Q148 46 148 96 L138 72 L132 96 L120 66 L112 100 L100 64 L86 104 L82 70 L70 96 L66 74 Z" fill="${c}" ${trait}/>${hi}<path d="M76 52 L70 70 M104 48 L98 62 M126 54 L122 66"/></g>`,
    ];
  }
}

/** Un œil (le gauche ; le droit est son miroir). */
function oeil(style, ex, accent, ego, uid, cote) {
  const lid = (d, w = 4.2) => `<path d="${d}" fill="none" stroke="${ENCRE}" stroke-width="${w}" stroke-linecap="round"/>`;
  // La paupière du haut selon le style et l'expression.
  let haut = 'M64 107 Q77 92 95 102', bas = 'M68 114 Q81 121 92 111', iris = { cx: 80.5, cy: 107, rx: 7.6, ry: 9.6 };
  if (style === 'fin') { haut = 'M62 108 Q76 96 96 100'; bas = 'M69 112 Q82 116 93 109'; iris = { cx: 81, cy: 106.5, rx: 6.6, ry: 7.4 }; }
  if (style === 'rond' || style === 'lunettes') { haut = 'M65 106 Q79 91 95 104'; bas = 'M67 113 Q80 123 93 113'; iris = { cx: 80, cy: 107.5, rx: 8, ry: 9.8 }; }
  if (style === 'fatigue') { haut = 'M64 107 Q78 99 95 104'; iris = { cx: 80, cy: 109, rx: 7.2, ry: 8 }; }
  if (ex === 'serieux' || ex === 'crie') { haut = haut.replace(/Q(\d+) (\d+)/, (_, x, y) => `Q${x} ${+y + 3}`); iris = { ...iris, ry: iris.ry * 0.85 }; }
  if (ex === 'ego') haut = 'M62 107 Q76 97 97 99';
  if (ex === 'sourire') return lid('M64 110 Q79 99 94 110', 4.6);
  if (ex === 'triste') haut = 'M64 102 Q78 96 95 107';
  let pup;
  if (ex === 'choc') pup = `<circle cx="${iris.cx}" cy="${iris.cy}" r="2.6" fill="${ENCRE}"/>`;
  else if (ego) {
    pup = `<ellipse cx="${iris.cx}" cy="${iris.cy}" rx="${iris.rx}" ry="${iris.ry}" fill="${accent}" filter="url(#lueur${uid})"/>
      <ellipse cx="${iris.cx}" cy="${iris.cy}" rx="${iris.rx * 0.45}" ry="${iris.ry * 0.9}" fill="${ENCRE}"/>
      <path d="M${iris.cx - 2} ${iris.cy - 7} l3 4 l-3 4 l-3 -4 Z" fill="#fff"/>`;
  } else {
    pup = `<ellipse cx="${iris.cx}" cy="${iris.cy}" rx="${iris.rx}" ry="${iris.ry}" fill="${ENCRE}"/>
      <ellipse cx="${iris.cx}" cy="${iris.cy + 2}" rx="${iris.rx * 0.6}" ry="${iris.ry * 0.5}" fill="${sombre(accent, 0.35)}" opacity=".85"/>
      <g stroke="${sombre(accent, 0.6)}" stroke-width=".55" opacity=".9">${Array.from({ length: 14 }, (_, k) => { const t = (k / 14) * Math.PI * 2; return `<path d="M${(iris.cx + Math.cos(t) * iris.rx * 0.42).toFixed(1)} ${(iris.cy + Math.sin(t) * iris.ry * 0.42).toFixed(1)} L${(iris.cx + Math.cos(t) * iris.rx * 0.78).toFixed(1)} ${(iris.cy + Math.sin(t) * iris.ry * 0.78).toFixed(1)}"/>`; }).join("")}</g><circle cx="${iris.cx + 2.4}" cy="${iris.cy - 3.4}" r="2.4" fill="#fff"/><circle cx="${iris.cx - 2.6}" cy="${iris.cy + 3}" r="1.1" fill="#fff"/>`;
  }
  const [mx, my, qx, qy, ex2, ey2] = bas.match(/-?\d+(\.\d+)?/g).map(Number);
  const forme = `${haut} L${ex2} ${ey2} Q${qx} ${qy} ${mx} ${my} Z`;
  const cid = `oeil${uid}${cote}`;
  const blanc = `<clipPath id="${cid}"><path d="${forme}"/></clipPath><path d="${forme}" fill="#fff"/>`;
  const fermeture = style === 'fatigue' && ex !== 'choc' ? `<path d="M64 107 Q78 99 95 104 L95 100 Q78 94 64 103 Z" fill="${ENCRE}"/>` : '';
  // Le coin de l'œil, en pointe (le trait manga).
  const coin = `<path d="${haut.split(' Q')[0]} l-4 2 l3 -5 Z" fill="${ENCRE}"/>`;
  return `${blanc}<g clip-path="url(#${cid})">${pup}</g>${fermeture}${lid(haut, ego ? 5.4 : 4.6)}${coin}${lid(bas, 1.8)}`;
}

/** Le visage entier. */
export function visage(p, ex = 'neutre', o = {}) {
  const uid = o.id || Math.random().toString(36).slice(2, 8);
  const peau = p.peau, ombre = sombre(peau, 0.18);
  const ego = ex === 'ego';
  const tenue = o.tenue || '#2a2a33';
  const [derriere, devant] = cheveux(p.cheveux, p.coiffure);
  // Les sourcils.
  const sourcil = {
    neutre: 'M63 90 Q78 84 93 89', serieux: 'M63 87 Q79 88 95 95', crie: 'M62 85 Q79 88 96 97', ego: 'M62 88 Q80 89 97 96',
    choc: 'M63 88 Q78 80 93 84', triste: 'M64 93 Q78 86 93 82', sourire: 'M63 88 Q78 82 93 87',
  }[ex] || 'M63 90 Q78 84 93 89';
  const bouche = {
    neutre: `<path d="M91 147 Q100 149 109 147" stroke="${ENCRE}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    serieux: `<path d="M91 148 L109 147" stroke="${ENCRE}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
    sourire: `<path d="M86 142 Q100 158 114 142 Q100 148 86 142 Z" fill="#7a1f1f" stroke="${ENCRE}" stroke-width="3"/><path d="M90 144 Q100 147 110 144" stroke="#fff" stroke-width="2.6" fill="none"/>`,
    crie: `<path d="M84 138 Q100 176 116 138 Q100 144 84 138 Z" fill="#3a0d0d" stroke="${ENCRE}" stroke-width="3.2"/><path d="M87 140 Q100 145 113 140 L112 144 Q100 148 88 144 Z" fill="#fff"/><path d="M93 160 Q100 154 107 160" fill="#c44" />`,
    choc: `<ellipse cx="100" cy="148" rx="4.5" ry="6.5" fill="#3a0d0d" stroke="${ENCRE}" stroke-width="2.6"/>`,
    ego: `<path d="M87 146 Q103 152 115 139" stroke="${ENCRE}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M106 147 L113 142" stroke="#fff" stroke-width="1.6"/>`,
    triste: `<path d="M90 151 Q100 144 110 151" stroke="${ENCRE}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  }[ex];
  const tete = 'M58 82 Q57 122 70 146 L92 174 Q100 179 108 174 L130 146 Q143 122 142 82 Q140 42 100 40 Q60 42 58 82 Z';
  const lunettes = p.yeux === 'lunettes' ? `<g fill="rgba(200,230,255,.18)" stroke="${ENCRE}" stroke-width="3"><rect x="60" y="96" width="36" height="24" rx="6"/><rect x="104" y="96" width="36" height="24" rx="6"/><path d="M96 106 L104 106 M60 104 L54 100 M140 104 L146 100" fill="none"/></g><path d="M64 100 L74 112" stroke="#fff" stroke-width="2.4" opacity=".7"/>` : '';
  const extra = (p.cicatrice ? `<path d="M118 84 L132 112" stroke="${sombre(peau, 0.45)}" stroke-width="3"/><path d="M121 92 L128 90 M124 100 L131 98" stroke="${sombre(peau, 0.45)}" stroke-width="2"/>` : '')
    + (p.vieux ? `<path d="M70 124 Q74 130 80 130 M130 124 Q126 130 120 130 M84 74 Q100 70 116 74" stroke="${sombre(peau, 0.35)}" stroke-width="2" fill="none"/><path d="M80 140 Q90 132 100 138 Q110 132 120 140 Q110 146 100 142 Q90 146 80 140 Z" fill="${p.cheveux}" stroke="${ENCRE}" stroke-width="2.4"/>` : '')
    + (p.femme ? `<path d="M60 102 L55 98 M140 102 L145 98" stroke="${ENCRE}" stroke-width="2.6"/>` : '');
  const goutte = (x, y, k = 1) => `<path d="M${x} ${y} q${4 * k} ${9 * k} 0 ${13 * k} q${-4 * k} ${-4 * k} 0 ${-13 * k} Z" fill="#eaf6ff" stroke="${ENCRE}" stroke-width="1.8"/><path d="M${x - 1} ${y + 6 * k} l0 ${3 * k}" stroke="#fff" stroke-width="1.4"/>`;
  const sueur = { choc: goutte(146, 74, 1.3) + goutte(60, 66) + goutte(132, 128, 0.8), crie: goutte(140, 70) + goutte(64, 76, 0.8), serieux: goutte(138, 76, 0.8), ego: goutte(60, 80, 0.7) }[ex] || '';
  const veine = ex === 'crie' ? `<path d="M136 60 l6 -6 m-2 10 l8 -2 m-14 -4 l-2 -8" stroke="#d22" stroke-width="3" stroke-linecap="round"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.cadre ? CADRES[o.cadre] || o.cadre : CADRES.buste}" class="visage" preserveAspectRatio="xMidYMid slice">
  <defs>
    <pattern id="trame${uid}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.25" fill="rgba(0,0,0,.32)"/></pattern>
    <linearGradient id="ombreEgo${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05050a" stop-opacity=".95"/><stop offset=".75" stop-color="#05050a" stop-opacity=".88"/><stop offset="1" stop-color="#05050a" stop-opacity=".55"/></linearGradient>
    <clipPath id="tete${uid}"><path d="${tete}"/></clipPath>
    <filter id="lueur${uid}" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.2" result="f"/><feMerge><feMergeNode in="f"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  ${derriere}
  <path d="M20 262 Q26 206 70 196 L86 182 L114 182 L130 196 Q174 206 180 262 Z" fill="${tenue}" stroke="${ENCRE}" stroke-width="3.2"/>
  <path d="M84 182 L100 214 L116 182" fill="none" stroke="${ENCRE}" stroke-width="3"/>
  <path d="M86 160 L86 190 Q100 200 114 190 L114 160 Z" fill="${peau}" stroke="${ENCRE}" stroke-width="3"/>
  <path d="M86 168 Q100 186 114 168 L114 176 Q100 192 86 176 Z" fill="url(#trame${uid})"/>
  <ellipse cx="57" cy="108" rx="7" ry="11" fill="${peau}" stroke="${ENCRE}" stroke-width="3"/><ellipse cx="143" cy="108" rx="7" ry="11" fill="${peau}" stroke="${ENCRE}" stroke-width="3"/>
  <path d="${tete}" fill="${peau}" stroke="${ENCRE}" stroke-width="3.4"/>
  <g clip-path="url(#tete${uid})">
    <path d="M120 60 Q146 100 128 160 L150 160 L150 50 Z" fill="${ombre}" opacity=".55"/>
    <path d="M120 60 Q146 100 128 160 L150 160 L150 50 Z" fill="url(#trame${uid})"/>
    ${ego ? `<rect x="40" y="30" width="120" height="150" fill="url(#ombreEgo${uid})"/>` : ''}
    ${ex === 'choc' ? `<g stroke="${ENCRE}" stroke-width="1.6" opacity=".7">${[66, 74, 82, 90, 98, 106, 114, 122, 130].map((x) => `<path d="M${x} 44 L${x - 2} 92"/>`).join('')}</g>` : ''}
    ${['crie', 'choc', 'serieux', 'ego'].includes(ex) ? `<g stroke="${ENCRE}" stroke-width="1.5" opacity=".75" stroke-linecap="round">${[0, 1, 2, 3, 4].map((k) => `<path d="M${66 + k * 4} ${124 - k} l7 -9"/><path d="M${120 + k * 4} ${119 + k} l7 -9"/>`).join('')}</g>` : ''}
    ${ex === 'crie' || ex === 'sourire' ? `<ellipse cx="72" cy="130" rx="9" ry="4" fill="#ff6b6b" opacity=".35"/><ellipse cx="128" cy="130" rx="9" ry="4" fill="#ff6b6b" opacity=".35"/>` : ''}
  </g>
  <path d="M100 116 L96 130 L102 131" fill="none" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="vv-yeux"><g><g transform="translate(80 107) scale(1.08) translate(-80 -107)">${oeil(p.yeux, ex, p.accent, ego, uid, 'g')}</g><path transform="translate(0 -9)" d="${sourcil}" fill="none" stroke="${ENCRE}" stroke-width="5.2" stroke-linecap="round"/></g>
  <g transform="translate(200 0) scale(-1 1)"><g transform="translate(80 107) scale(1.08) translate(-80 -107)">${oeil(p.yeux, ex, p.accent, ego, uid, 'd')}</g><path transform="translate(0 -9)" d="${sourcil}" fill="none" stroke="${ENCRE}" stroke-width="5.2" stroke-linecap="round"/></g></g>
  ${lunettes}<g class="vv-bouche">${bouche}</g>${extra}
  ${devant}${sueur}${veine}
</svg>`;
}

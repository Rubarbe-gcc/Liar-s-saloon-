/**
 * FIL DE LAME — les décors peints par le code (SVG 1600 × 900), façon fonds d'anime :
 * un ciel en dégradé, des plans de montagnes qui pâlissent au loin, des silhouettes nettes devant.
 * decor(lieu, moment) → une chaîne SVG. moment : jour, aube, crepuscule, nuit.
 * La pluie, la neige et la brume sont des calques du lecteur (CSS), pas du décor.
 */

const W = 1600, H = 900;

export const MOMENTS = {
  jour: { ciel: ['#5fb4ef', '#cdeeff'], loin: '#9cc6dc', mi: '#6f9e8a', pres: '#36553f', sol: '#4a6a3e', lumiere: '#fff6d8', astre: 'soleil' },
  aube: { ciel: ['#e98aa6', '#ffe2b4'], loin: '#c094b2', mi: '#8a6a8e', pres: '#4a3a52', sol: '#5a4a52', lumiere: '#ffd6b0', astre: 'soleil-bas' },
  crepuscule: { ciel: ['#2e2462', '#ff8a5a'], loin: '#7a4a76', mi: '#4a2e52', pres: '#24182e', sol: '#2a1e2a', lumiere: '#ffb070', astre: 'soleil-bas' },
  nuit: { ciel: ['#04060f', '#1a2858'], loin: '#1e2c52', mi: '#141e3a', pres: '#090d1c', sol: '#0c1224', lumiere: '#cfe0ff', astre: 'lune' },
};

/** Un hasard reproductible (le même décor à chaque fois). */
function graine(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

/* ---------------- Les briques ---------------- */
function ciel(M, id) {
  const [a, b] = M.ciel;
  let s = `<linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  s += `<radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${M.lumiere}" stop-opacity=".9"/><stop offset="1" stop-color="${M.lumiere}" stop-opacity="0"/></radialGradient>`;
  return s;
}
function astre(M, id, r) {
  if (M.astre === 'lune') {
    let etoiles = '';
    for (let i = 0; i < 90; i++) etoiles += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H * 0.55).toFixed(0)}" r="${(r() * 1.6 + 0.4).toFixed(1)}" fill="#fff" opacity="${(r() * 0.7 + 0.2).toFixed(2)}"/>`;
    return `${etoiles}<circle cx="1220" cy="170" r="170" fill="url(#${id}h)" opacity=".5"/><circle cx="1220" cy="170" r="66" fill="#f4f0dc"/><circle cx="1244" cy="152" r="60" fill="${M.ciel[0]}" opacity=".18"/>`;
  }
  const y = M.astre === 'soleil-bas' ? 560 : 150;
  return `<circle cx="1180" cy="${y}" r="260" fill="url(#${id}h)" opacity=".7"/><circle cx="1180" cy="${y}" r="70" fill="${M.lumiere}"/>`;
}
function nuages(M, r, n = 6) {
  let s = '';
  const c = M.astre === 'lune' ? '#2a3a6a' : '#ffffff', op = M.astre === 'lune' ? 0.5 : 0.75;
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = 60 + r() * 260, l = 180 + r() * 260;
    s += `<g opacity="${op}" fill="${c}"><ellipse cx="${x}" cy="${y}" rx="${l / 2}" ry="${18 + r() * 14}"/><ellipse cx="${x - l * 0.2}" cy="${y - 16}" rx="${l * 0.22}" ry="${22 + r() * 10}"/><ellipse cx="${x + l * 0.15}" cy="${y - 22}" rx="${l * 0.25}" ry="${26 + r() * 12}"/></g>`;
  }
  return s;
}
/** Une chaîne de montagnes (hauteur de base, amplitude, couleur). */
function montagnes(r, base, amp, couleur, pics = 7) {
  let d = `M0 ${H} L0 ${base}`;
  const pas = W / pics;
  for (let i = 0; i <= pics; i++) {
    const x = i * pas, h = base - amp * (0.4 + r() * 0.6);
    d += ` L${x - pas * 0.5} ${base - amp * 0.2 * r()} L${x} ${h}`;
  }
  return `<path d="${d} L${W} ${H} Z" fill="${couleur}"/>`;
}
function collines(r, base, amp, couleur) {
  let d = `M0 ${H} L0 ${base}`;
  for (let x = 0; x <= W; x += 200) d += ` Q${x + 100} ${base - amp * (0.5 + r() * 0.5)} ${x + 200} ${base}`;
  return `<path d="${d} L${W} ${H} Z" fill="${couleur}"/>`;
}
function pin(x, y, h, c) {
  return `<g fill="${c}"><rect x="${x - 4}" y="${y - h * 0.3}" width="8" height="${h * 0.3}"/><path d="M${x} ${y - h} L${x - h * 0.22} ${y - h * 0.62} L${x - h * 0.1} ${y - h * 0.64} L${x - h * 0.3} ${y - h * 0.3} L${x + h * 0.3} ${y - h * 0.3} L${x + h * 0.1} ${y - h * 0.64} L${x + h * 0.22} ${y - h * 0.62} Z"/></g>`;
}
function foret(r, base, c, n = 18, h = 220) {
  let s = '';
  for (let i = 0; i < n; i++) s += pin(r() * W, base + r() * 30, h * (0.6 + r() * 0.6), c);
  return s;
}
/** Une maison au toit courbe (silhouette), une lanterne allumée possible. */
function maison(x, y, l, c, lumiere, lanterne) {
  const h = l * 0.42;
  return `<g><rect x="${x}" y="${y - h}" width="${l}" height="${h}" fill="${c}"/>
    <path d="M${x - l * 0.16} ${y - h + 4} Q${x + l * 0.5} ${y - h - l * 0.42} ${x + l * 1.16} ${y - h + 4} Q${x + l * 0.5} ${y - h - l * 0.18} ${x - l * 0.16} ${y - h + 4} Z" fill="${c}"/>
    <rect x="${x + l * 0.3}" y="${y - h * 0.7}" width="${l * 0.4}" height="${h * 0.45}" fill="${lumiere}" opacity=".85"/>
    ${lanterne ? `<circle cx="${x + l * 0.92}" cy="${y - h * 0.6}" r="${l * 0.07}" fill="#ffb347"/><circle cx="${x + l * 0.92}" cy="${y - h * 0.6}" r="${l * 0.2}" fill="#ffb347" opacity=".25"/>` : ''}</g>`;
}
function lanternes(r, y0, n, M) {
  let s = `<path d="M0 ${y0} Q${W / 2} ${y0 + 90} ${W} ${y0}" fill="none" stroke="#1a1010" stroke-width="3"/>`;
  for (let i = 1; i < n; i++) {
    const t = i / n, x = t * W, y = y0 + 90 * 4 * t * (1 - t) * 0.5 + 8;
    const c = ['#ff5a3a', '#ffb347', '#ff7a5a'][i % 3];
    s += `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y}" stroke="#1a1010" stroke-width="2"/><rect x="${x - 14}" y="${y}" width="28" height="38" rx="12" fill="${c}"/><rect x="${x - 14}" y="${y}" width="28" height="38" rx="12" fill="#fff" opacity="${M.astre === 'lune' ? 0.25 : 0.1}"/><circle cx="${x}" cy="${y + 19}" r="44" fill="${c}" opacity="${M.astre === 'lune' ? 0.22 : 0.08}"/>`;
  }
  return s;
}
function sol(M, y = 760) { return `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${M.sol}"/>`; }
/** Un intérieur : piliers de bois, cloisons de papier, plancher. */
function interieur(M, chaud = '#c79a5e', papier = '#f3ead2') {
  const nuit = M.astre === 'lune';
  let s = `<rect width="${W}" height="${H}" fill="${nuit ? '#2a2018' : chaud}"/>`;
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 380;
    s += `<rect x="${x}" y="120" width="300" height="560" fill="${papier}" opacity="${nuit ? 0.35 : 0.9}"/>`;
    for (let k = 1; k < 4; k++) s += `<line x1="${x + k * 75}" y1="120" x2="${x + k * 75}" y2="680" stroke="#3a2a1a" stroke-width="4"/>`;
    for (let k = 1; k < 6; k++) s += `<line x1="${x}" y1="${120 + k * 93}" x2="${x + 300}" y2="${120 + k * 93}" stroke="#3a2a1a" stroke-width="4"/>`;
  }
  for (let i = 0; i < 5; i++) s += `<rect x="${80 + i * 380}" y="60" width="40" height="700" fill="#4a3220"/>`;
  s += `<rect x="0" y="60" width="${W}" height="60" fill="#3a2416"/><rect x="0" y="680" width="${W}" height="220" fill="${nuit ? '#3a2c1c' : '#b99a62'}"/>`;
  for (let i = 0; i < 10; i++) s += `<line x1="0" y1="${700 + i * 22}" x2="${W}" y2="${700 + i * 22}" stroke="#6a5030" stroke-width="2" opacity=".5"/>`;
  if (nuit) s += `<circle cx="800" cy="500" r="420" fill="#ffb347" opacity=".12"/>`;
  return s;
}

/* ---------------- Les lieux ---------------- */
const LIEUX = {
  kasumizato: (M, r) => montagnes(r, 520, 300, M.loin) + montagnes(r, 600, 200, M.mi) + foret(r, 640, M.pres, 14, 200)
    + [0, 1, 2, 3, 4, 5].map((i) => maison(40 + i * 270, 820 - (i % 2) * 40, 200, M.pres, M.astre === 'lune' ? '#ffcf7a' : '#e8d8b0', true)).join('') + sol(M, 820),
  atelier: (M) => interieur(M, '#b98a52', '#f6e6c2') + `<g>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${170 + i * 190}" y="200" width="70" height="96" rx="30" fill="${['#ff5a3a', '#ffb347', '#f4f0dc'][i % 3]}" opacity=".95"/><circle cx="${205 + i * 190}" cy="248" r="90" fill="#ffb347" opacity=".18"/>`).join('')}</g>`,
  foret: (M, r) => montagnes(r, 480, 200, M.loin) + foret(r, 560, M.mi, 30, 300) + foret(r, 700, M.pres, 22, 420) + sol(M, 800),
  cordier: (M, r) => montagnes(r, 500, 260, M.loin) + foret(r, 600, M.mi, 20, 260) + maison(520, 800, 420, M.pres, '#e8c98a', false)
    + `<path d="M980 560 L1500 520" stroke="#8a6a3a" stroke-width="6"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${1020 + i * 100} 556 q10 60 0 120" stroke="#c9a56a" stroke-width="8" fill="none"/>`).join('')}` + sol(M, 800),
  cascade: (M, r) => montagnes(r, 460, 220, M.loin) + `<path d="M560 0 L1040 0 L1000 900 L600 900 Z" fill="${M.mi}"/><path d="M700 0 L900 0 L920 900 L680 900 Z" fill="#d8f2ff" opacity=".85"/>`
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${710 + i * 26} 0 L${700 + i * 30} 900" stroke="#fff" stroke-width="3" opacity=".6"/>`).join('') + `<ellipse cx="800" cy="860" rx="420" ry="70" fill="#fff" opacity=".6"/>` + foret(r, 760, M.pres, 10, 380),
  brume: (M, r) => montagnes(r, 420, 320, M.loin, 5) + montagnes(r, 560, 240, M.mi, 6)
    + [0, 1, 2, 3, 4].map((i) => { const x = 360 + i * 210, y = 900 - i * 120, l = 300 - i * 40; return `<rect x="${x}" y="${y - 14}" width="${l}" height="14" fill="${M.pres}"/><rect x="${x + 10}" y="${y - 150 + i * 10}" width="10" height="${140 - i * 10}" fill="${M.pres}"/><rect x="${x + l - 20}" y="${y - 150 + i * 10}" width="10" height="${140 - i * 10}" fill="${M.pres}"/><path d="M${x} ${y - 150 + i * 10} Q${x + l / 2} ${y - 110 + i * 10} ${x + l} ${y - 150 + i * 10}" fill="none" stroke="#e8d8a0" stroke-width="${10 - i}"/>`; }).join(''),
  forge: (M, r) => montagnes(r, 500, 260, M.loin) + [0, 1, 2, 3].map((i) => maison(100 + i * 380, 800, 300, M.pres, '#ff8a3a', false) + `<rect x="${330 + i * 380}" y="420" width="34" height="160" fill="${M.pres}"/><circle cx="${347 + i * 380}" cy="380" r="40" fill="#aaa" opacity=".35"/><circle cx="${367 + i * 380}" cy="320" r="56" fill="#aaa" opacity=".25"/>`).join('') + sol(M, 800),
  maison: (M, r) => montagnes(r, 520, 220, M.loin) + foret(r, 620, M.mi, 14, 240) + maison(260, 820, 1080, M.pres, M.astre === 'lune' ? '#ffcf7a' : '#efe2c4', true) + sol(M, 820),
  trame: (M) => `<rect width="${W}" height="${H}" fill="#120a1e"/>${Array.from({ length: 70 }, (_, i) => `<line x1="${i * 24}" y1="0" x2="${i * 24}" y2="${H}" stroke="hsl(${(i * 23) % 360} 80% 65%)" stroke-width="2" opacity=".45"/>`).join('')}
    ${Array.from({ length: 30 }, (_, i) => `<line x1="0" y1="${i * 30}" x2="${W}" y2="${i * 30}" stroke="hsl(${(i * 47) % 360} 70% 60%)" stroke-width="3" opacity=".3"/>`).join('')}<rect x="0" y="760" width="${W}" height="140" fill="#2a1a12"/><rect x="200" y="100" width="40" height="680" fill="#3a2416"/><rect x="1360" y="100" width="40" height="680" fill="#3a2416"/><rect x="200" y="80" width="1200" height="40" fill="#3a2416"/>`,
  ville: (M, r) => montagnes(r, 480, 160, M.loin) + [0, 1, 2, 3, 4, 5, 6].map((i) => maison(-40 + i * 250, 760 + (i % 2) * 30, 230, M.mi, '#ffcf7a', true)).join('') + lanternes(r, 180, 12, M) + lanternes(r, 330, 9, M) + sol(M, 800),
  manoir: (M) => { let s = `<rect width="${W}" height="${H}" fill="#1a1a22"/>`; for (let k = 0; k < 7; k++) { const m = k * 60; s += `<rect x="${200 + m}" y="${80 + m * 0.6}" width="${1200 - 2 * m}" height="${740 - m * 1.2}" fill="none" stroke="${k % 2 ? '#9fd8ff' : '#d6f0ff'}" stroke-width="${8 - k}" opacity="${0.8 - k * 0.09}"/>`; } return s + `<rect x="0" y="780" width="${W}" height="120" fill="#2a2430"/>`; },
  port: (M, r) => `<rect x="0" y="520" width="${W}" height="380" fill="${M.loin}"/>` + montagnes(r, 520, 120, M.mi, 5) + `<rect x="0" y="560" width="${W}" height="340" fill="${M.ciel[0]}" opacity=".5"/>`
    + [0, 1, 2, 3, 4].map((i) => `<path d="M${120 + i * 300} 700 L${330 + i * 300} 700 L${300 + i * 300} 740 L${150 + i * 300} 740 Z" fill="${M.pres}"/><line x1="${225 + i * 300}" y1="700" x2="${225 + i * 300}" y2="560" stroke="${M.pres}" stroke-width="5"/>`).join('') + `<rect x="0" y="760" width="${W}" height="140" fill="#4a3a2a"/>`,
  plage: (M, r) => `<rect x="0" y="480" width="${W}" height="420" fill="${M.loin}"/><rect x="0" y="480" width="${W}" height="420" fill="${M.ciel[0]}" opacity=".4"/>` + [0, 1, 2, 3].map((i) => `<path d="M0 ${560 + i * 50} Q400 ${540 + i * 50} 800 ${560 + i * 50} T1600 ${560 + i * 50}" fill="none" stroke="#fff" stroke-width="3" opacity=".4"/>`).join('') + `<path d="M0 760 Q800 700 1600 780 L1600 900 L0 900 Z" fill="#d8c090"/>`,
  temple: (M, r) => montagnes(r, 480, 240, M.loin) + foret(r, 620, M.mi, 16, 260) + maison(420, 820, 760, M.pres, '#ffcf7a', false) + maison(560, 520, 480, M.pres, '#ffcf7a', false) + sol(M, 820),
  rizieres: (M, r) => montagnes(r, 440, 220, M.loin) + [0, 1, 2, 3, 4].map((i) => `<path d="M0 ${520 + i * 80} Q800 ${490 + i * 80} 1600 ${530 + i * 80} L1600 ${600 + i * 80} Q800 ${570 + i * 80} 0 ${600 + i * 80} Z" fill="${i % 2 ? M.mi : M.loin}"/><path d="M0 ${560 + i * 80} Q800 ${530 + i * 80} 1600 ${570 + i * 80}" stroke="${M.lumiere}" stroke-width="2" opacity=".5" fill="none"/>`).join(''),
  pont: (M, r) => montagnes(r, 400, 300, M.loin, 5) + `<path d="M0 360 L400 900 L0 900 Z M1600 360 L1200 900 L1600 900 Z" fill="${M.pres}"/><path d="M200 520 Q800 640 1400 520" fill="none" stroke="#8a6a3a" stroke-width="8"/><path d="M200 560 Q800 690 1400 560" fill="none" stroke="#6a4a2a" stroke-width="14"/>`
    + Array.from({ length: 30 }, (_, i) => { const t = i / 29, x = 200 + 1200 * t, y = 560 + 130 * 4 * t * (1 - t) * 0.98; return `<line x1="${x}" y1="${y - 40}" x2="${x}" y2="${y}" stroke="#8a6a3a" stroke-width="3"/>`; }).join(''),
  bobine: (M) => `<rect width="${W}" height="${H}" fill="#08060e"/>${Array.from({ length: 40 }, (_, i) => `<path d="M${i * 40} 0 Q${800 + (i - 20) * 8} 450 ${i * 40} 900" fill="none" stroke="#f4f4f4" stroke-width="1.5" opacity=".18"/>`).join('')}
    <rect x="560" y="140" width="480" height="60" rx="20" fill="#e8e4dc"/><rect x="560" y="700" width="480" height="60" rx="20" fill="#e8e4dc"/><rect x="640" y="200" width="320" height="500" fill="#d8d0c4"/>${Array.from({ length: 24 }, (_, i) => `<line x1="640" y1="${210 + i * 20}" x2="960" y2="${214 + i * 20}" stroke="#a0988c" stroke-width="5"/>`).join('')}`,
  interieur: (M) => interieur(M),
  route: (M, r) => montagnes(r, 500, 240, M.loin) + collines(r, 640, 80, M.mi) + `<path d="M760 900 Q780 700 820 620 L860 620 Q860 700 1000 900 Z" fill="#c8aa78"/>` + foret(r, 700, M.pres, 8, 360) + sol(M, 860),
  camp: (M, r) => montagnes(r, 500, 220, M.loin) + foret(r, 620, M.mi, 18, 260) + sol(M, 720) + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${200 + i * 220}" y="${560 + (i % 2) * 20}" width="24" height="200" fill="#6a4a2a"/><path d="M${190 + i * 220} ${600 + (i % 2) * 20} L${244 + i * 220} ${600 + (i % 2) * 20}" stroke="#c9a56a" stroke-width="8"/>`).join(''),
  neige: (M, r) => montagnes(r, 440, 320, '#e8f0f8', 6) + montagnes(r, 600, 220, '#c8d8e8', 7) + foret(r, 700, '#2a3a4a', 14, 300) + `<rect x="0" y="780" width="${W}" height="120" fill="#f4f8ff"/>`,
  desert: (M, r) => collines(r, 520, 120, '#e0b878') + collines(r, 640, 140, '#cc9a58') + collines(r, 780, 120, '#b07a3a'),
  horloge: (M) => `<rect width="${W}" height="${H}" fill="#1a1208"/>${[[400, 300, 220], [1100, 420, 300], [760, 720, 180], [200, 760, 140]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="none" stroke="#a8842a" stroke-width="${rr * 0.18}" stroke-dasharray="${rr * 0.25} ${rr * 0.18}" opacity=".7"/><circle cx="${x}" cy="${y}" r="${rr * 0.35}" fill="#3a2a10"/>`).join('')}<circle cx="800" cy="360" r="260" fill="#f4ecd4" opacity=".9"/><line x1="800" y1="360" x2="800" y2="160" stroke="#1a1208" stroke-width="14"/><line x1="800" y1="360" x2="920" y2="420" stroke="#1a1208" stroke-width="10"/>`,
};

/** Le décor d'un lieu à un moment (jour, aube, crepuscule, nuit). */
export function decor(lieu, moment = 'jour') {
  const M = MOMENTS[moment] || MOMENTS.jour;
  const r = graine(`${lieu}-${moment}`);
  const id = `d${lieu}${moment}`;
  const dedans = ['atelier', 'trame', 'manoir', 'bobine', 'interieur', 'horloge'].includes(lieu);
  const fond = dedans ? '' : `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${astre(M, id, r)}${nuages(M, r)}`;
  const corps = (LIEUX[lieu] || LIEUX.route)(M, r);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${ciel(M, id)}</defs>${fond}${corps}</svg>`;
}

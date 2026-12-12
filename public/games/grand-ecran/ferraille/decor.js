/**
 * FERRAILLE — les décors peints par le code (SVG 1600 × 900), façon fonds d'anime : un ciel en dégradé,
 * des silhouettes nettes, des lumières qui bavent (néons, projecteurs, guirlandes).
 * decor(lieu, moment) → une chaîne SVG. moment : jour, aube, crepuscule, nuit.
 */

const W = 1600, H = 900;

export const MOMENTS = {
  jour: { ciel: ['#58a8e8', '#d4efff'], loin: '#9ab8cc', mi: '#6a7e8e', pres: '#2e3a46', sol: '#5a5f66', lumiere: '#fff4d0' },
  aube: { ciel: ['#e88aa0', '#ffe0b0'], loin: '#b894a8', mi: '#7a6a84', pres: '#3a3246', sol: '#5a4e5a', lumiere: '#ffd4a8' },
  crepuscule: { ciel: ['#2a2260', '#ff8650'], loin: '#7a4a70', mi: '#48304e', pres: '#20162a', sol: '#2a2030', lumiere: '#ffb070' },
  nuit: { ciel: ['#04060e', '#1a2650'], loin: '#1e2a4e', mi: '#131c36', pres: '#080c18', sol: '#0c1020', lumiere: '#cfe0ff' },
};

function hasard(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

const ciel = (M, id) => `<linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M.ciel[0]}"/><stop offset="1" stop-color="${M.ciel[1]}"/></linearGradient>
  <radialGradient id="${id}l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>`;
const halo = (id, x, y, r, c, o = 0.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}l)" opacity="${o}" style="mix-blend-mode:screen"/><circle cx="${x}" cy="${y}" r="${r * 0.12}" fill="${c}" opacity="${Math.min(1, o + 0.3)}"/>`;
const nuit = (m) => m === 'nuit' || m === 'crepuscule';
function etoiles(r, n = 60) { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${r() * W}" cy="${r() * 380}" r="${0.6 + r() * 1.6}" fill="#fff" opacity="${0.3 + r() * 0.6}"/>`; return s; }
function ville(r, y, couleur, fenetres) {
  let s = '', x = -20;
  while (x < W) {
    const l = 50 + r() * 110, h = 80 + r() * 260;
    s += `<rect x="${x}" y="${y - h}" width="${l}" height="${h + 400}" fill="${couleur}"/>`;
    if (fenetres) for (let fy = y - h + 14; fy < y - 10; fy += 22) for (let fx = x + 8; fx < x + l - 10; fx += 18) if (r() < 0.32) s += `<rect x="${fx}" y="${fy}" width="8" height="10" fill="${fenetres}" opacity="${0.5 + r() * 0.5}"/>`;
    x += l + 4;
  }
  return s;
}

const LIEUX = {
  /* La fête foraine : la grande roue, les guirlandes, un ring monté sur le parking. */
  foire(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r) : ''}`;
    s += ville(r, 600, M.loin, nuit(m) ? '#ffd27a' : null);
    // La grande roue.
    const cx = 1180, cy = 330, R = 250;
    s += `<g stroke="${nuit(m) ? '#ff5fa8' : '#e8e8f0'}" stroke-width="5" fill="none"><circle cx="${cx}" cy="${cy}" r="${R}"/><circle cx="${cx}" cy="${cy}" r="${R * 0.45}"/>`;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; s += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * R}" y2="${cy + Math.sin(a) * R}"/>`; }
    s += `</g><path d="M${cx - 160} 760 L${cx} ${cy} L${cx + 160} 760" stroke="${M.pres}" stroke-width="16" fill="none"/>`;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; s += `<rect x="${x - 18}" y="${y}" width="36" height="30" rx="6" fill="${['#ff4f6e', '#ffd23f', '#4ad6ff', '#8fd16a'][k % 4]}" stroke="#111" stroke-width="2"/>`; }
    // Les guirlandes.
    for (let g = 0; g < 3; g++) {
      const y0 = 120 + g * 70;
      s += `<path d="M0 ${y0} Q400 ${y0 + 120} 800 ${y0} T1600 ${y0}" stroke="#222" stroke-width="2" fill="none"/>`;
      for (let k = 0; k <= 40; k++) { const t = k / 40, x = t * W, y = y0 + Math.sin(t * Math.PI * 2) * -60 + 60 * Math.sin(t * Math.PI * 4) * 0 + (Math.sin(t * Math.PI * 2 - Math.PI / 2) + 1) * 30; s += nuit(m) ? halo(id, x, y, 26, ['#ffd23f', '#ff4f6e', '#4ad6ff'][k % 3], 0.5) : `<circle cx="${x}" cy="${y}" r="5" fill="${['#ffd23f', '#ff4f6e', '#4ad6ff'][k % 3]}"/>`; }
    }
    // Les stands.
    for (let k = 0; k < 5; k++) { const x = 40 + k * 190, h = 120 + r() * 50; s += `<rect x="${x}" y="${760 - h}" width="170" height="${h}" fill="${M.mi}"/><path d="M${x - 8} ${760 - h} L${x + 85} ${720 - h} L${x + 178} ${760 - h} Z" fill="${['#c81e3c', '#ffd23f', '#2a6a8a'][k % 3]}"/>`; }
    s += `<rect y="760" width="${W}" height="140" fill="${M.sol}"/><rect y="760" width="${W}" height="140" fill="url(#${id}s)"/>`;
    return s;
  },

  /* Le garage : rideau de fer, établi, pont élévateur, l'affiche de la Comète. */
  garage(M, id, r, m) {
    const mur = nuit(m) ? '#1e222a' : '#5a5e66', ombre = nuit(m) ? '#12141a' : '#3a3e46';
    let s = `<rect width="${W}" height="${H}" fill="${mur}"/>`;
    for (let x = 0; x < W; x += 80) s += `<rect x="${x}" y="0" width="4" height="${H}" fill="${ombre}" opacity=".6"/>`;
    // Le rideau de fer, à moitié ouvert sur le dehors.
    s += `<rect x="80" y="160" width="560" height="600" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r, 20).replace(/cy="(\d+(\.\d+)?)"/g, (a, y) => `cy="${160 + +y * 0.5}"`) : ''}`;
    s += `<g>${Array.from({ length: 12 }, (_, k) => `<rect x="80" y="${160 + k * 22}" width="560" height="20" fill="#8a8e96" stroke="#444" stroke-width="2"/>`).join('')}</g>`;
    s += `<rect x="60" y="150" width="600" height="20" fill="#333"/><rect x="60" y="150" width="20" height="620" fill="#333"/><rect x="640" y="150" width="20" height="620" fill="#333"/>`;
    // L'établi et les outils.
    s += `<rect x="820" y="560" width="520" height="30" fill="#6a4a2a" stroke="#222" stroke-width="3"/><rect x="840" y="590" width="20" height="170" fill="#4a3220"/><rect x="1300" y="590" width="20" height="170" fill="#4a3220"/>`;
    s += `<rect x="840" y="300" width="480" height="220" fill="#3a3e46" stroke="#222" stroke-width="3"/>`;
    for (let k = 0; k < 9; k++) { const x = 870 + k * 50, h = 60 + r() * 80; s += `<rect x="${x}" y="${330}" width="${8}" height="${h}" fill="#c8ccd4"/><circle cx="${x + 4}" cy="${330}" r="8" fill="none" stroke="#c8ccd4" stroke-width="4"/>`; }
    // L'affiche de la Comète (un poing, une étoile filante).
    s += `<g transform="translate(1390 220) rotate(3)"><rect width="170" height="240" fill="#e8d8b8" stroke="#222" stroke-width="3"/><path d="M20 60 L150 30 L120 70 Z" fill="#ff6b3d"/><circle cx="85" cy="140" r="42" fill="#ff6b3d"/><rect x="20" y="196" width="130" height="14" fill="#222"/><rect x="40" y="216" width="90" height="8" fill="#555"/></g>`;
    // Le pont élévateur.
    s += `<rect x="700" y="420" width="24" height="340" fill="#c8a020"/><rect x="1440" y="520" width="24" height="240" fill="#c8a020" opacity="0"/>`;
    // La lampe.
    s += `<line x1="1080" y1="0" x2="1080" y2="120" stroke="#222" stroke-width="3"/><path d="M1040 120 L1120 120 L1100 96 L1060 96 Z" fill="#333"/>${halo(id, 1080, 130, 340, '#fff3c0', nuit(m) ? 0.55 : 0.25)}`;
    s += `<rect y="760" width="${W}" height="140" fill="${nuit(m) ? '#14161c' : '#4a4e56'}"/><ellipse cx="420" cy="830" rx="160" ry="18" fill="#000" opacity=".35"/>`;
    return s;
  },

  /* La casse : des montagnes de carcasses, une grue, des têtes de robots. */
  casse(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r) : ''}`;
    const tas = (y, c, n) => { let p = `M0 ${H}`; for (let k = 0; k <= n; k++) { const x = (k / n) * W; p += ` L${x} ${y - r() * 160 - (k % 2) * 40}`; } return `<path d="${p} L${W} ${H} Z" fill="${c}"/>`; };
    s += tas(560, M.loin, 18) + tas(650, M.mi, 14);
    // La grue.
    s += `<g stroke="${M.pres}" stroke-width="14" fill="none"><path d="M1240 780 L1240 180 L760 240"/><path d="M1240 240 L1340 260"/></g><line x1="860" y1="230" x2="860" y2="420" stroke="#222" stroke-width="3"/><rect x="830" y="420" width="60" height="30" fill="#ffd23f" stroke="#222" stroke-width="3"/>`;
    // Les carcasses du premier plan (voitures et robots).
    for (let k = 0; k < 7; k++) {
      const x = r() * W, y = 700 + r() * 60, l = 140 + r() * 120;
      s += `<path d="M${x} ${y} l${l * 0.15} -40 l${l * 0.6} 0 l${l * 0.25} 40 z" fill="${['#6a2a22', '#2a4a6a', '#5a5a5a', '#7a6a2a'][k % 4]}" stroke="#111" stroke-width="3" transform="rotate(${(r() - 0.5) * 20} ${x} ${y})"/>`;
    }
    for (let k = 0; k < 4; k++) { const x = 120 + k * 380 + r() * 60; s += `<g transform="translate(${x} 720)"><rect x="-26" y="-36" width="52" height="40" rx="8" fill="#6a7480" stroke="#111" stroke-width="3"/><rect x="-16" y="-24" width="32" height="8" fill="${nuit(m) ? '#3a2a1a' : '#222'}"/></g>`; }
    s += `<rect y="780" width="${W}" height="120" fill="${M.sol}"/><rect y="780" width="${W}" height="120" fill="url(#${id}s)"/>`;
    return s;
  },

  /* La nationale : la route qui file, des pylônes, les collines. */
  route(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r) : ''}`;
    if (m === 'aube') s += halo(id, 1200, 520, 420, '#fff2c0', 0.7);
    s += `<path d="M0 560 Q400 470 800 540 T1600 520 L1600 900 L0 900 Z" fill="${M.loin}"/><path d="M0 640 Q500 560 1000 630 T1600 610 L1600 900 L0 900 Z" fill="${M.mi}"/>`;
    for (let k = 0; k < 6; k++) { const x = 100 + k * 290; s += `<path d="M${x} 640 L${x + 20} 380 L${x + 40} 640 M${x - 10} 420 L${x + 50} 420" stroke="${M.pres}" stroke-width="5" fill="none"/>`; }
    s += `<path d="M0 410 Q160 440 290 410 Q450 440 580 410 Q740 440 870 410 Q1030 440 1160 410 Q1320 440 1450 410" stroke="${M.pres}" stroke-width="2" fill="none"/>`;
    s += `<path d="M560 900 L780 640 L820 640 L1040 900 Z" fill="#2a2c32"/><path d="M796 660 L800 660 L806 720 L794 720 Z M790 760 L810 760 L818 840 L782 840 Z" fill="#e8e8e8"/>`;
    if (nuit(m)) s += halo(id, 760, 700, 160, '#fff', 0.35) + halo(id, 840, 700, 160, '#fff', 0.35);
    return s;
  },

  /* Le parking souterrain : piliers de béton, néons, un ring tracé à la craie. */
  parking(M, id, r) {
    let s = `<rect width="${W}" height="${H}" fill="#14161c"/><rect y="0" width="${W}" height="120" fill="#0c0d10"/>`;
    for (let k = 0; k < 5; k++) { const x = 60 + k * 380; s += `<rect x="${x}" y="120" width="90" height="680" fill="#3a3c42"/><rect x="${x}" y="420" width="90" height="40" fill="#ffd23f"/><rect x="${x}" y="460" width="90" height="40" fill="#111"/><text x="${x + 45}" y="300" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="54" fill="#8a8c92">-3</text>`; }
    for (let k = 0; k < 6; k++) { const x = 140 + k * 260; s += `<rect x="${x}" y="130" width="160" height="10" fill="#e8fff8"/>${halo(id, x + 80, 140, 220, '#c8fff0', 0.35)}`; }
    s += `<rect y="800" width="${W}" height="100" fill="#22242a"/>`;
    for (let k = 0; k < 8; k++) s += `<rect x="${k * 210}" y="820" width="120" height="8" fill="#e8e8e8" opacity=".5"/>`;
    // La foule, en ombres.
    for (let k = 0; k < 40; k++) { const x = r() * W, h = 70 + r() * 30; s += `<ellipse cx="${x}" cy="${800 - h}" rx="16" ry="19" fill="#06070a"/><rect x="${x - 22}" y="${800 - h + 14}" width="44" height="${h}" rx="14" fill="#06070a"/>`; }
    return s;
  },

  /* La Fosse : une carrière, des projecteurs, une cage de grillage, un mur de plaques. */
  fosse(M, id, r) {
    let s = `<rect width="${W}" height="${H}" fill="#0a0806"/>`;
    s += `<path d="M0 0 L0 700 L300 640 L420 300 L380 0 Z" fill="#2a1e16"/><path d="M1600 0 L1600 700 L1300 640 L1200 260 L1260 0 Z" fill="#2a1e16"/>`;
    s += `<path d="M380 0 L420 300 L300 640 L1300 640 L1200 260 L1260 0 Z" fill="#1a120c"/>`;
    for (const [x, y] of [[420, 90], [800, 50], [1180, 90]]) s += `<rect x="${x - 30}" y="${y - 18}" width="60" height="36" fill="#333" stroke="#111" stroke-width="3"/>${halo(id, x, y, 300, '#ffe8c0', 0.55)}<path d="M${x - 30} ${y + 18} L${x - 260} 700 L${x + 260} 700 L${x + 30} ${y + 18} Z" fill="#fff4d8" opacity=".05"/>`;
    // La cage.
    s += `<g stroke="#5a5048" stroke-width="2" opacity=".75">`;
    for (let x = 240; x <= 1360; x += 28) s += `<line x1="${x}" y1="360" x2="${x}" y2="760"/>`;
    for (let y = 360; y <= 760; y += 28) s += `<line x1="240" y1="${y}" x2="1360" y2="${y}"/>`;
    s += `</g><rect x="230" y="350" width="1140" height="14" fill="#3a3028"/>`;
    // Le mur des plaques.
    for (let k = 0; k < 10; k++) s += `<rect x="${30 + (k % 2) * 70}" y="${160 + Math.floor(k / 2) * 70}" width="58" height="40" fill="#6a5a4a" stroke="#1a120c" stroke-width="3" transform="rotate(${(r() - 0.5) * 14} ${60 + (k % 2) * 70} ${180 + Math.floor(k / 2) * 70})"/>`;
    s += `<rect y="760" width="${W}" height="140" fill="#140e0a"/>`;
    for (let k = 0; k < 50; k++) { const x = r() * W, h = 60 + r() * 40; s += `<ellipse cx="${x}" cy="${900 - h}" rx="18" ry="20" fill="#050403"/><rect x="${x - 24}" y="${900 - h + 14}" width="48" height="${h}" rx="14" fill="#050403"/>`; }
    return s;
  },

  /* Le toit du garage : le quartier, la mer au loin. */
  toit(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r, 90) + `<circle cx="1280" cy="140" r="46" fill="#f4f0d8"/>` : ''}`;
    if (m === 'crepuscule') s += halo(id, 800, 560, 520, '#ffcf8a', 0.8);
    s += `<rect y="560" width="${W}" height="60" fill="${M.loin}"/>` + ville(r, 640, M.mi, nuit(m) ? '#ffd27a' : null);
    s += `<rect y="720" width="${W}" height="180" fill="${M.pres}"/><rect y="712" width="${W}" height="10" fill="#111"/>`;
    s += `<rect x="1100" y="620" width="120" height="100" fill="#3a3e46" stroke="#111" stroke-width="3"/><circle cx="1160" cy="670" r="34" fill="none" stroke="#111" stroke-width="5"/>`;
    s += `<path d="M300 720 L300 560 M300 560 L260 520 M300 560 L340 520" stroke="#111" stroke-width="5" fill="none"/>`;
    return s;
  },

  /* Le Palais des Machines : écrans géants, faisceaux, gradins à perte de vue. */
  palais(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="#06070e"/>`;
    for (let k = 0; k < 7; k++) { const x = k * 260; s += `<path d="M${x} 0 L${x + 120} 0 L${x + 520} 900 L${x + 320} 900 Z" fill="${['#4ad6ff', '#ff4f6e', '#ffd23f'][k % 3]}" opacity=".07"/>`; }
    for (let g = 0; g < 7; g++) { const y = 360 + g * 60; s += `<rect y="${y}" width="${W}" height="56" fill="${g % 2 ? '#10121c' : '#0c0e16'}"/>`; for (let k = 0; k < 120; k++) s += `<circle cx="${(k + r()) * 13.5}" cy="${y + 20 + r() * 10}" r="${5 + g * 0.6}" fill="${r() < 0.06 ? '#ffd23f' : '#1c2030'}"/>`; }
    // Les écrans géants.
    s += `<rect x="520" y="60" width="560" height="250" fill="#111" stroke="#2a2e40" stroke-width="8"/><rect x="540" y="80" width="520" height="210" fill="#18244a"/><text x="800" y="210" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="62" fill="#e8f0ff" opacity=".9">LIGUE DES MACHINES</text>`;
    s += `<rect x="90" y="120" width="300" height="160" fill="#111"/><rect x="100" y="130" width="280" height="140" fill="#3a1424"/><rect x="1210" y="120" width="300" height="160" fill="#111"/><rect x="1220" y="130" width="280" height="140" fill="#142a3a"/>`;
    for (const x of [120, 480, 1120, 1480]) s += halo(id, x, 30, 260, '#fff', 0.5);
    return s;
  },

  /* La salle de presse : un mur de logos, une table, des micros. */
  presse(M, id, r) {
    let s = `<rect width="${W}" height="${H}" fill="#e8ecf2"/>`;
    for (let y = 0; y < 640; y += 90) for (let x = (y / 90) % 2 ? -100 : 0; x < W; x += 200) s += `<g transform="translate(${x + 100} ${y + 45})"><rect x="-70" y="-24" width="140" height="48" rx="6" fill="${(x / 200 + y / 90) % 2 ? '#1d2433' : '#c81e3c'}"/><text y="9" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="22" fill="#fff">LIGUE</text></g>`;
    s += `<rect y="640" width="${W}" height="260" fill="#2a3044"/><rect x="200" y="600" width="1200" height="60" fill="#1a1e2c"/>`;
    for (let k = 0; k < 5; k++) { const x = 360 + k * 220; s += `<path d="M${x} 600 L${x + 10} 540" stroke="#111" stroke-width="5"/><circle cx="${x + 12}" cy="532" r="12" fill="#222"/>`; }
    for (let k = 0; k < 12; k++) s += halo(id, 100 + r() * 1400, 100 + r() * 400, 60, '#fff', 0.35);
    return s;
  },

  /* Le port : grues, conteneurs, la mer. */
  quai(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r) : ''}`;
    if (m === 'aube' || m === 'crepuscule') s += halo(id, 400, 520, 360, '#ffe0a0', 0.75);
    s += `<rect y="520" width="${W}" height="200" fill="${nuit(m) ? '#0e1a34' : '#3a7aa8'}"/>`;
    for (let k = 0; k < 20; k++) s += `<rect x="${r() * W}" y="${540 + r() * 160}" width="${40 + r() * 80}" height="3" fill="#fff" opacity=".35"/>`;
    // Le cargo et les grues.
    s += `<path d="M900 520 L1500 520 L1460 580 L940 580 Z" fill="${M.pres}"/><rect x="1300" y="440" width="120" height="80" fill="${M.pres}"/>`;
    for (let k = 0; k < 6; k++) s += `<rect x="${960 + k * 56}" y="${480 - (k % 2) * 24}" width="50" height="${40 + (k % 2) * 24}" fill="${['#c81e3c', '#2a6a8a', '#e0a020'][k % 3]}"/>`;
    s += `<g stroke="${M.mi}" stroke-width="12" fill="none"><path d="M200 720 L200 220 L640 220"/><path d="M200 300 L300 220"/><path d="M520 220 L520 420"/></g>`;
    s += `<rect y="720" width="${W}" height="180" fill="${M.sol}"/><rect y="716" width="${W}" height="8" fill="#ffd23f"/>`;
    for (let k = 0; k < 6; k++) s += `<rect x="${60 + k * 270}" y="740" width="30" height="40" rx="6" fill="#222"/>`;
    return s;
  },

  /* La vieille salle de boxe : le ring, les sacs, les fenêtres hautes. */
  salle(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="${nuit(m) ? '#1a1612' : '#6a5a48'}"/>`;
    for (let k = 0; k < 4; k++) { const x = 120 + k * 380; s += `<rect x="${x}" y="60" width="220" height="200" fill="url(#${id}c)" opacity=".9"/><path d="M${x + 110} 60 L${x + 110} 260 M${x} 160 L${x + 220} 160" stroke="#222" stroke-width="8"/><path d="M${x} 260 L${x - 80} 900 L${x + 300} 900 L${x + 220} 260 Z" fill="${M.lumiere}" opacity="${nuit(m) ? 0.04 : 0.12}"/>`; }
    // Les sacs.
    for (const x of [140, 300, 1300, 1460]) s += `<line x1="${x}" y1="0" x2="${x}" y2="380" stroke="#111" stroke-width="4"/><rect x="${x - 40}" y="380" width="80" height="240" rx="34" fill="#7a2a22" stroke="#111" stroke-width="4"/><rect x="${x - 40}" y="440" width="80" height="14" fill="#111" opacity=".4"/>`;
    // Le ring.
    s += `<path d="M380 700 L1220 700 L1300 820 L300 820 Z" fill="#3a5a8a"/><rect x="300" y="820" width="1000" height="80" fill="#1a1a1a"/>`;
    for (const y of [560, 610, 660]) s += `<path d="M420 ${y} L1180 ${y}" stroke="#c81e3c" stroke-width="7"/>`;
    for (const x of [400, 1200]) s += `<rect x="${x - 10}" y="520" width="20" height="300" fill="#ddd"/>`;
    s += `<g transform="translate(1000 300) rotate(-2)"><rect width="150" height="210" fill="#e8d8b8" stroke="#222" stroke-width="3"/><circle cx="75" cy="100" r="40" fill="#ff6b3d"/></g>`;
    return s;
  },

  /* La tour Kessler : un laboratoire de verre au-dessus de la ville. */
  tour(M, id, r, m) {
    let s = `<rect width="${W}" height="${H}" fill="url(#${id}c)"/>${nuit(m) ? etoiles(r, 40) : ''}`;
    s += ville(r, 900, M.mi, nuit(m) || m === 'crepuscule' ? '#ffe8a0' : null);
    for (let x = 0; x <= W; x += 200) s += `<rect x="${x - 6}" y="0" width="12" height="${H}" fill="#e8f0f8" opacity=".85"/>`;
    s += `<rect y="0" width="${W}" height="40" fill="#e8f0f8"/><rect y="700" width="${W}" height="200" fill="#f0f4f8"/><rect y="700" width="${W}" height="200" fill="url(#${id}s)" opacity=".4"/>`;
    s += `<rect x="560" y="560" width="480" height="40" fill="#fff" stroke="#9ab" stroke-width="3"/><rect x="600" y="600" width="12" height="100" fill="#9ab"/><rect x="990" y="600" width="12" height="100" fill="#9ab"/>`;
    s += `<g transform="translate(800 470)"><rect x="-60" y="-70" width="120" height="90" rx="14" fill="#18181c" stroke="#333" stroke-width="4"/><rect x="-44" y="-40" width="88" height="14" rx="7" fill="#f4f4f4"/></g>${halo(id, 800, 440, 200, '#bfe6ff', 0.35)}`;
    return s;
  },
};
LIEUX.motel = LIEUX.route;
LIEUX.hopital = LIEUX.tour;

/** Un décor : lieu (clé de LIEUX), moment. */
export function decor(lieu, moment = 'jour', idSvg = 'd') {
  const M = MOMENTS[moment] || MOMENTS.jour;
  const id = `fe${idSvg}${lieu}${moment}`.replace(/\W/g, '');
  const f = LIEUX[lieu] || LIEUX.garage;
  const corps = f(M, id, hasard(`${lieu}|${moment}`), moment);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${ciel(M, id)}</defs>${corps}</svg>`;
}

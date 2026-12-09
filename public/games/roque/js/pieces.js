/**
 * ROQUE — les pièces, dessinées pour le jeu (style « facettes » : socle
 * commun, corps taillé, une face claire et une face d'ombre).
 *
 * Chaque pièce est un <symbol> de 100 × 100, à placer avec <use href="#rq-wk">.
 * Lettres : p pion, n cavalier, b fou, r tour, q dame, k roi ; w blanc, b noir.
 */

const SOCLE = '<path class="s" d="M20 88h60a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H20a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4z"/><path class="s" d="M27 78h46l-3-6H30z"/>';

const FORMES = {
  p: `<path d="M37 73l5-22h16l5 22z"/><rect x="37" y="45" width="26" height="7" rx="3.5"/><circle cx="50" cy="33" r="12.5"/>
      <path class="o" d="M50 51h8l5 22H50z"/><path class="o" d="M50 20.5a12.5 12.5 0 0 1 0 25z"/>`,
  n: `<path d="M33 73l4-15c-7-4-11-9-12-14l2-6 13-9 3-13 7 9c13 1 22 12 22 27l-3 21z"/>
      <path class="o" d="M52 25c11 3 19 13 19 25l-3 23H50l3-18c-2-9-3-19-1-30z"/>
      <path class="l" d="M27 44l11 2M40 29l6 3M56 31l-3 9M61 38l-4 10"/><circle class="oeil" cx="40" cy="36" r="2.6"/>`,
  b: `<path d="M38 73l5-18h14l5 18z"/><rect x="38" y="50" width="24" height="6" rx="3"/>
      <path d="M50 13c10 9 14 18 13 26-1 5-4 9-8 11H45c-4-2-7-6-8-11-1-8 3-17 13-26z"/><circle cx="50" cy="10" r="4"/>
      <path class="o" d="M50 13c10 9 14 18 13 26-1 5-4 9-8 11h-5z"/><path class="o" d="M50 56h7l5 17H50z"/>
      <path class="l" d="M55 24l-9 12"/>`,
  r: `<path d="M33 73l3-31h28l3 31z"/><path d="M30 42V22h8v6h7v-6h10v6h7v-6h8v20z"/>
      <path class="o" d="M50 42h14l3 31H50z"/><path class="o" d="M55 22h7v6h-12v-6h5zM62 22h8v20H62z"/>
      <path class="l" d="M50 52v12M36 42h28"/>`,
  q: `<path d="M34 73l6-27h20l6 27z"/><path d="M36 46l-6-23 12 11 8-17 8 17 12-11-6 23z"/>
      <circle cx="30" cy="22" r="3.5"/><circle cx="50" cy="15" r="3.5"/><circle cx="70" cy="22" r="3.5"/>
      <path class="o" d="M50 46h10l6 27H50z"/><path class="o" d="M50 17l8 17 12-11-6 23H50z"/>
      <path class="l" d="M38 56h24"/>`,
  k: `<path d="M33 73l6-29h22l6 29z"/><path d="M36 44l-3-16h34l-3 16z"/><path d="M50 7l8 10-8 10-8-10z"/>
      <path class="o" d="M50 44h11l6 29H50z"/><path class="o" d="M50 28h17l-3 16H50z"/><path class="o" d="M50 7l8 10-8 10z"/>
      <path class="l" d="M39 55h22M35 36h30"/>`,
};

/** Le <defs> à placer une fois dans chaque échiquier. */
export function defsPieces() {
  let s = '<defs><style>'
    + '.rq-w{fill:#f5edd9;stroke:#2a2117;stroke-width:2.6;stroke-linejoin:round}'
    + '.rq-w .o{fill:#d9cbab;stroke:none}.rq-w .s{fill:#e9dec4}.rq-w .l{fill:none;stroke:#2a2117;stroke-width:1.6;opacity:.45}.rq-w .oeil{fill:#2a2117;stroke:none}'
    + '.rq-b{fill:#2b2833;stroke:#e6c77a;stroke-width:2.2;stroke-linejoin:round}'
    + '.rq-b .o{fill:#1b1920;stroke:none}.rq-b .s{fill:#3a3644}.rq-b .l{fill:none;stroke:#e6c77a;stroke-width:1.5;opacity:.6}.rq-b .oeil{fill:#e6c77a;stroke:none}'
    + '</style>';
  for (const c of ['w', 'b']) {
    for (const [t, d] of Object.entries(FORMES)) {
      s += `<symbol id="rq-${c}${t}" viewBox="0 0 100 100"><g class="rq-${c}">${SOCLE}${d}</g></symbol>`;
    }
  }
  return `${s}</defs>`;
}

const TYPES = ' pnbrqk';
/** Identifiant du symbole d'une pièce du moteur (type | couleur << 3). */
export const symbole = (p) => `rq-${p >> 3 ? 'b' : 'w'}${TYPES[p & 7]}`;

/** Une pièce seule, en SVG autonome (pièces prises, promotion, logo). */
export function svgPiece(c, t, taille = 28) {
  return `<svg viewBox="0 0 100 100" width="${taille}" height="${taille}" aria-hidden="true">${defsPieces().replace(/<symbol[^]*<\/symbol>/, '')}<g class="rq-${c}">${SOCLE}${FORMES[t]}</g></svg>`;
}

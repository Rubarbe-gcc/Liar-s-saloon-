/**
 * SCEAU — l'entrée en scène et la pose de victoire de chaque sorcier.
 *
 * entree(id, u, t) : u de 0 à 1 pendant l'intro de la manche.
 * victoire(id, t)  : en boucle, quand il a gagné.
 * Renvoie une pose à poser par-dessus la garde :
 * { L, R : bras [épaule x, épaule z, coude] ; J : jambes [[cuisse, genou] ×2] ;
 *   mains : formes (MAINS de sorcier3d.js) ; p : poignets ; pencheX, tordre,
 *   regardHaut, lueur, monte (m), echelle, eclat (le moment fort : un éclat d'effet). }
 * bras[0] est le bras gauche de l'écran vu de face : rz > 0 le ramène vers le centre ;
 * pour bras[1], c'est rz < 0.
 */

const GARDE = { L: [-0.45, 0.28, -1.75], R: [-0.25, -0.22, -1.5], J: [[-0.12, 0.22], [0.05, 0.16]] };
const DEBOUT = { L: [0.05, -0.1, -0.15], R: [0.05, 0.1, -0.15], J: [[0, 0.05], [0, 0.05]] };
const ACCROUPI = [[-1.25, 2.0], [-0.55, 1.35]];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lisse = (x) => x * x * (3 - 2 * x);
/** Avancement entre a et b (0 avant, 1 après), lissé. */
const seg = (u, a, b) => lisse(clamp((u - a) / (b - a)));
const mel = (a, b, x) => (Array.isArray(a) ? a.map((v, i) => mel(v, b[i], x)) : a + (b - a) * x);
/** Enchaîne des clés [u, pose] : la pose à l'instant u. */
function cles(u, liste, champ) {
  let avant = liste[0];
  for (const c of liste) {
    if (c[0] > u) return mel(avant[1][champ], c[1][champ], seg(u, avant[0], c[0]));
    avant = c;
  }
  return avant[1][champ];
}
const suite = (u, liste) => ({ L: cles(u, liste, 'L'), R: cles(u, liste, 'R'), J: cles(u, liste, 'J') });
const MAIN_HANCHE_L = [0.25, -0.75, -1.75], MAIN_HANCHE_R = [0.25, 0.75, -1.75];

const ENTREES = {
  ysolde(u, t) { // secoue les mains, les flammes montent dans ses paumes ouvertes, puis serre les poings
    const paumes = { L: [-0.9, -0.35, -1.2], R: [-0.9, 0.35, -1.2], J: [[-0.15, 0.3], [0.1, 0.25]] };
    const s = suite(u, [[0, DEBOUT], [0.25, DEBOUT], [0.45, paumes], [0.7, paumes], [0.9, GARDE]]);
    return { ...s, mains: u < 0.7 ? ['flamme', 'flamme'] : ['poing', 'poing'], p: [[-0.6, 3.14, 0], [-0.6, 3.14, 0]], lueur: seg(u, 0.3, 0.55) * (u < 0.85 ? 1 : 0.4), regardHaut: 0.3 * (1 - seg(u, 0.3, 0.6)), eclat: u > 0.5 };
  },
  corentin(u) { // posé au sol, une main sur la terre, il se relève et pointe le ciel
    const sol = { L: [-0.3, 0.2, -0.8], R: [-0.7, -0.15, -0.1], J: ACCROUPI };
    const ciel = { L: [0.1, -0.5, -1.2], R: [-2.9, -0.2, -0.05], J: [[-0.05, 0.1], [0.1, 0.1]] };
    const s = suite(u, [[0, sol], [0.3, sol], [0.5, ciel], [0.75, ciel], [0.92, GARDE]]);
    return { ...s, mains: u < 0.3 ? ['repos', 'ouverte'] : ['poing', 'pointe'], lueur: u > 0.45 && u < 0.8 ? 0.6 + 0.4 * Math.sin(u * 200) : 0, regardHaut: u > 0.45 && u < 0.8 ? -0.45 : 0.2 * (1 - seg(u, 0.2, 0.45)), eclat: u > 0.48 };
  },
  maelle(u) { // souffle dans ses mains en coupe, puis ouvre le bras comme on jette du givre
    const coupe = { L: [-1.35, 0.75, -2.1], R: [-1.35, -0.75, -2.1], J: DEBOUT.J };
    const jette = { L: [-1.2, 0.6, -2.0], R: [-1.3, 1.0, -0.2], J: [[-0.2, 0.3], [0.15, 0.25]] };
    const s = suite(u, [[0, DEBOUT], [0.15, coupe], [0.5, coupe], [0.62, jette], [0.78, jette], [0.94, GARDE]]);
    return { ...s, mains: u < 0.55 ? ['coupe', 'coupe'] : ['repos', 'ouverte'], p: [[0.5, 0.5, 0], [0.5, -0.5, 0]], regardHaut: 0.15 * seg(u, 0.1, 0.3) * (1 - seg(u, 0.5, 0.6)), lueur: seg(u, 0.4, 0.55) * (1 - seg(u, 0.75, 0.9)), eclat: u > 0.58 };
  },
  tobias(u) { // lève le poing, frappe le sol, genou à terre, puis se redresse
    const leve = { L: [-0.2, 0.3, -1.3], R: [-2.9, -0.35, -0.6], J: [[-0.1, 0.2], [0.2, 0.2]] };
    const frappe = { L: [-0.5, 0.4, -1.0], R: [-0.75, -0.1, -0.05], J: ACCROUPI };
    const s = suite(u, [[0, DEBOUT], [0.28, leve], [0.4, frappe], [0.68, frappe], [0.9, GARDE]]);
    return { ...s, mains: ['poing', 'poing'], pencheX: 0.35 * seg(u, 0.3, 0.42) * (1 - seg(u, 0.68, 0.88)), lueur: seg(u, 0.35, 0.42) * (1 - seg(u, 0.6, 0.8)), eclat: u > 0.41 };
  },
  selene(u) { // une révérence, une main sur le cœur, l'autre qui trace dans l'air
    const rev = { L: [-1.0, 0.95, -1.7], R: [-0.4, -1.25, -0.25], J: [[-0.35, 0.55], [0.45, 0.2]] };
    const s = suite(u, [[0, DEBOUT], [0.2, rev], [0.6, rev], [0.85, GARDE]]);
    return { ...s, mains: ['ouverte', 'pince'], pencheX: 0.5 * seg(u, 0.15, 0.35) * (1 - seg(u, 0.6, 0.8)), lueur: seg(u, 0.45, 0.6) * (1 - seg(u, 0.75, 0.9)), eclat: u > 0.6 };
  },
  bastien(u) { // le salut : poing contre paume, il s'incline, puis la paume claque
    const salut = { L: [-1.15, 0.62, -1.55], R: [-1.15, -0.62, -1.55], J: DEBOUT.J };
    const claque = { L: [-1.5, 0.1, -0.2], R: [-0.4, -0.3, -1.6], J: [[-0.3, 0.45], [0.3, 0.4]] };
    const s = suite(u, [[0, DEBOUT], [0.2, salut], [0.55, salut], [0.65, claque], [0.8, claque], [0.94, GARDE]]);
    return { ...s, mains: u < 0.58 ? ['poing', 'ouverte'] : ['ouverte', 'poing'], p: [[0, 0, 0], [0.9, 0, 0]], pencheX: 0.3 * seg(u, 0.25, 0.4) * (1 - seg(u, 0.5, 0.6)), lueur: u > 0.6 && u < 0.85 ? 1 : 0, eclat: u > 0.63 };
  },
  isaure(u, t) { // descend du ciel en flottant, bras ouverts, et se pose
    const flotte = { L: [-0.3, -1.25, -0.3], R: [-0.3, 1.25, -0.3], J: [[0.15, 0.25], [-0.05, 0.5]] };
    const s = suite(u, [[0, flotte], [0.7, flotte], [0.92, GARDE]]);
    return { ...s, mains: ['griffe', 'griffe'], p: [[0.6, 1.4, 0], [0.6, -1.4, 0]], monte: 2.2 * (1 - seg(u, 0, 0.72)) + Math.sin(t * 3) * 0.08 * (1 - seg(u, 0.6, 0.75)), lueur: 0.6 * (1 - seg(u, 0.7, 0.9)), regardHaut: 0.25 * (1 - seg(u, 0.5, 0.8)), eclat: u > 0.72 };
  },
  aldric(u) { // se regarde dans sa paume comme dans un miroir, puis un salut élégant
    const miroir = { L: [-1.55, 0.55, -2.1], R: [-0.1, -0.2, -0.4], J: DEBOUT.J };
    const salut = { L: [-1.0, 0.95, -1.7], R: [-0.6, -1.35, -0.25], J: [[-0.3, 0.5], [0.4, 0.15]] };
    const s = suite(u, [[0, DEBOUT], [0.15, miroir], [0.45, miroir], [0.6, salut], [0.78, salut], [0.94, GARDE]]);
    return { ...s, mains: u < 0.5 ? ['ouverte', 'repos'] : ['ouverte', 'ouverte'], p: [[1.1, 0, 0], [0, 0, 0]], pencheX: 0.4 * seg(u, 0.5, 0.62) * (1 - seg(u, 0.75, 0.9)), tordre: u < 0.5 ? 0.25 : 0, lueur: seg(u, 0.2, 0.4) * (1 - seg(u, 0.5, 0.6)), eclat: u > 0.45 };
  },
  lysandre(u) { // la main-lame part de la hanche et tranche l'air, puis se range
    const fourreau = { L: [-0.2, 0.2, -1.3], R: [-0.55, -0.95, -1.35], J: [[-0.2, 0.35], [0.25, 0.3]] };
    const tranche = { L: [0.2, -0.3, -0.6], R: [-1.55, 0.55, -0.05], J: [[-0.45, 0.6], [0.45, 0.35]] };
    const s = suite(u, [[0, DEBOUT], [0.2, fourreau], [0.38, fourreau], [0.46, tranche], [0.75, tranche], [0.92, GARDE]]);
    return { ...s, mains: ['poing', u < 0.85 ? 'lame' : 'poing'], p: [[0, 0, 0], [0, 1.5, 0]], tordre: u < 0.42 ? 0.45 * seg(u, 0.15, 0.38) : -0.35 * (1 - seg(u, 0.75, 0.9)), lueur: u > 0.44 && u < 0.6 ? 1 : 0, eclat: u > 0.44 };
  },
  ilian(u) { // sort d'un portail, puis cadre l'adversaire entre ses doigts
    const cadre = { L: [-1.2, 0.3, -1.85], R: [-1.2, -0.3, -1.85], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.3, DEBOUT], [0.45, cadre], [0.75, cadre], [0.92, GARDE]]);
    return { ...s, mains: u > 0.35 && u < 0.85 ? ['equerre', 'equerre'] : ['repos', 'repos'], p: [[0.6, 1.5, 0], [0.6, -1.5, 0]], echelle: 0.02 + 0.98 * seg(u, 0.02, 0.25), lueur: u > 0.4 && u < 0.8 ? 0.5 : 0, eclat: u > 0.01 };
  },
  vesna(u) { // sort de la glaise accroupie, s'étire en grandissant, fait craquer ses doigts
    const etire = { L: [-2.95, 0.2, -0.1], R: [-2.95, -0.2, -0.1], J: [[0, 0], [0, 0]] };
    const craque = { L: [-1.1, 0.6, -1.5], R: [-1.1, -0.6, -1.5], J: DEBOUT.J };
    const s = suite(u, [[0, { L: [0.3, 0.3, -0.6], R: [0.3, -0.3, -0.6], J: ACCROUPI }], [0.15, { L: [0.3, 0.3, -0.6], R: [0.3, -0.3, -0.6], J: ACCROUPI }], [0.45, etire], [0.6, etire], [0.72, craque], [0.85, craque], [0.95, GARDE]]);
    return { ...s, mains: u < 0.6 ? ['ouverte', 'ouverte'] : ['poing', 'griffe'], echelle: 0.75 + 0.35 * seg(u, 0.15, 0.5) - 0.1 * seg(u, 0.5, 0.65), regardHaut: -0.3 * seg(u, 0.3, 0.45) * (1 - seg(u, 0.6, 0.7)), lueur: seg(u, 0.4, 0.5) * (1 - seg(u, 0.6, 0.7)), eclat: u > 0.47 };
  },
  oriane(u) { // accroupie, une main au sol (les ronces montent), se relève en ouvrant les bras comme une fleur
    const fleur = { L: [-1.9, -0.75, -0.3], R: [-1.9, 0.75, -0.3], J: [[0, 0.05], [0.08, 0.08]] };
    const s = suite(u, [[0, { L: [0.6, 0.2, -0.2], R: [0.2, -0.3, -0.8], J: ACCROUPI }], [0.3, { L: [0.6, 0.2, -0.2], R: [0.2, -0.3, -0.8], J: ACCROUPI }], [0.55, fleur], [0.75, fleur], [0.92, GARDE]]);
    return { ...s, mains: u < 0.8 ? ['ouverte', 'ouverte'] : ['griffe', 'griffe'], regardHaut: 0.25 * (1 - seg(u, 0.3, 0.55)) - 0.2 * seg(u, 0.45, 0.6) * (1 - seg(u, 0.75, 0.9)), lueur: seg(u, 0.4, 0.55) * (1 - seg(u, 0.8, 0.9)), eclat: u > 0.5 };
  },
  gaspard(u) { // regarde sa montre de gousset, attend, la referme d'un coup sec
    const montre = { L: MAIN_HANCHE_L, R: [-0.85, -0.25, -1.9], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.15, montre], [0.6, montre], [0.68, { ...montre, R: [-1.1, -0.2, -1.6] }], [0.92, GARDE]]);
    return { ...s, mains: ['repos', u < 0.64 ? 'coupe' : 'poing'], p: [[0, 0, 0], [0.9, 0, 0]], regardHaut: -0.35 * seg(u, 0.1, 0.2) * (1 - seg(u, 0.62, 0.72)), lueur: u > 0.64 && u < 0.8 ? 1 : 0, eclat: u > 0.65 };
  },
  nell(u) { // à quatre pattes, se redresse et hurle à la lune, puis se met en garde
    const quatre = { L: [-0.9, 0.2, -0.2], R: [-0.9, -0.2, -0.2], J: ACCROUPI };
    const hurle = { L: [-2.55, -0.55, -0.35], R: [-2.55, 0.55, -0.35], J: [[-0.1, 0.15], [0.15, 0.1]] };
    const s = suite(u, [[0, quatre], [0.25, quatre], [0.42, hurle], [0.72, hurle], [0.92, GARDE]]);
    return { ...s, mains: ['griffe', 'griffe'], pencheX: 0.6 * (1 - seg(u, 0.2, 0.4)), regardHaut: -0.55 * seg(u, 0.3, 0.45) * (1 - seg(u, 0.72, 0.85)), lueur: seg(u, 0.38, 0.48) * (1 - seg(u, 0.75, 0.88)), eclat: u > 0.45 };
  },
  clarisse(u) { // les bras levés, un soleil se forme entre ses mains, puis elle l'abaisse en garde
    const s = suite(u, [[0, DEBOUT], [0.2, DEBOUT], [0.45, { L: [-2.7, 0.35, -1.0], R: [-2.7, -0.35, -1.0], J: DEBOUT.J }], [0.75, { L: [-2.7, 0.35, -1.0], R: [-2.7, -0.35, -1.0], J: DEBOUT.J }], [0.92, GARDE]]);
    return { ...s, mains: ['ouverte', 'ouverte'], regardHaut: -0.45 * seg(u, 0.3, 0.45) * (1 - seg(u, 0.75, 0.88)), lueur: seg(u, 0.35, 0.55) * (1 - seg(u, 0.8, 0.9)), eclat: u > 0.55 };
  },
  theo(u) { // tombe du ciel porté par le vent, atterrit accroupi et se relève
    const s = suite(u, [[0, { L: [-2.0, -0.9, -0.2], R: [-2.0, 0.9, -0.2], J: [[0.2, 0.6], [-0.1, 0.5]] }], [0.3, { L: [-2.0, -0.9, -0.2], R: [-2.0, 0.9, -0.2], J: [[0.2, 0.6], [-0.1, 0.5]] }], [0.45, { L: [-0.6, 0.2, -0.6], R: [-0.6, -0.2, -0.6], J: ACCROUPI }], [0.7, { L: [-0.6, 0.2, -0.6], R: [-0.6, -0.2, -0.6], J: ACCROUPI }], [0.92, GARDE]]);
    return { ...s, mains: ['ouverte', 'lame'], monte: 3 * (1 - seg(u, 0, 0.45)), lueur: seg(u, 0.4, 0.5) * (1 - seg(u, 0.6, 0.75)), eclat: u > 0.44 };
  },
  margaux(u) { // débouche une fiole, la respire, sourit et la jette
    const fiole = { L: MAIN_HANCHE_L, R: [-1.2, -0.7, -2.0], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.2, fiole], [0.55, fiole], [0.68, { L: MAIN_HANCHE_L, R: [-1.8, 0.2, -0.2], J: DEBOUT.J }], [0.92, GARDE]]);
    return { ...s, mains: ['repos', u < 0.65 ? 'pince' : 'ouverte'], regardHaut: 0.15 * seg(u, 0.25, 0.4) * (1 - seg(u, 0.55, 0.65)), lueur: u > 0.62 && u < 0.8 ? 1 : 0, eclat: u > 0.66 };
  },
  fergus(u) { // plante les pieds, frappe le sol des deux poings, une vague monte derrière lui
    const sol = { L: [-0.9, 0.1, -0.3], R: [-0.9, -0.1, -0.3], J: ACCROUPI };
    const s = suite(u, [[0, DEBOUT], [0.25, { L: [-2.8, -0.2, -0.3], R: [-2.8, 0.2, -0.3], J: DEBOUT.J }], [0.4, sol], [0.7, sol], [0.92, GARDE]]);
    return { ...s, mains: ['poing', 'poing'], regardHaut: 0.2 * seg(u, 0.35, 0.45) * (1 - seg(u, 0.7, 0.85)), lueur: seg(u, 0.38, 0.45) * (1 - seg(u, 0.7, 0.85)), eclat: u > 0.42 };
  },
  ombeline(u) { // sort de son ombre : d'abord à plat, elle se redresse lentement, la main sur les yeux
    const voile = { L: [-1.4, 0.9, -2.2], R: [0.4, -0.2, -0.3], J: DEBOUT.J };
    const s = suite(u, [[0, voile], [0.55, voile], [0.75, { ...voile, L: [-0.3, 0.3, -0.5] }], [0.92, GARDE]]);
    return { ...s, mains: ['ouverte', 'griffe'], echelle: 0.05 + 0.95 * seg(u, 0.05, 0.5), regardHaut: 0.2 * (1 - seg(u, 0.6, 0.75)), lueur: seg(u, 0.55, 0.7) * (1 - seg(u, 0.8, 0.9)), eclat: u > 0.68 };
  },
  gedeon(u) { // écarte les poings : la ferraille autour se soulève, il les cogne l'un contre l'autre
    const ecarte = { L: [-1.5, -0.9, -0.2], R: [-1.5, 0.9, -0.2], J: [[-0.15, 0.25], [0.15, 0.25]] };
    const choc = { L: [-1.5, 0.3, -0.9], R: [-1.5, -0.3, -0.9], J: [[-0.15, 0.25], [0.15, 0.25]] };
    const s = suite(u, [[0, DEBOUT], [0.25, ecarte], [0.55, ecarte], [0.62, choc], [0.75, choc], [0.92, GARDE]]);
    return { ...s, mains: ['poing', 'poing'], lueur: seg(u, 0.25, 0.55) * (1 - seg(u, 0.75, 0.9)), eclat: u > 0.6 };
  },
  rosalind(u) { // flotte endormie, s'éveille en s'étirant, ouvre les yeux en souriant
    const dort = { L: [-0.2, 0.5, -1.6], R: [-0.2, -0.5, -1.6], J: [[0.3, 0.6], [0.2, 0.7]] };
    const etire = { L: [-2.9, 0.15, -0.1], R: [-2.9, -0.15, -0.1], J: DEBOUT.J };
    const s = suite(u, [[0, dort], [0.35, dort], [0.55, etire], [0.72, etire], [0.92, GARDE]]);
    return { ...s, mains: ['repos', 'repos'], monte: 0.8 * (1 - seg(u, 0.4, 0.6)), pencheX: 0.4 * (1 - seg(u, 0.3, 0.5)), regardHaut: -0.3 * seg(u, 0.45, 0.6) * (1 - seg(u, 0.72, 0.85)), lueur: seg(u, 0.45, 0.6) * (1 - seg(u, 0.75, 0.88)), eclat: u > 0.55 };
  },
  melisse(u) { // tend la main : une abeille s'y pose, elle souffle dessus et l'essaim part
    const main = { L: MAIN_HANCHE_L, R: [-1.4, -0.3, -0.5], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.2, main], [0.55, main], [0.65, { ...main, R: [-1.6, 0.4, -0.2] }], [0.92, GARDE]]);
    return { ...s, mains: ['repos', 'ouverte'], p: [[0, 0, 0], [-0.8, 3.14, 0]], regardHaut: 0.15 * seg(u, 0.2, 0.3) * (1 - seg(u, 0.6, 0.7)), lueur: u > 0.6 && u < 0.8 ? 1 : 0, eclat: u > 0.62 };
  },
  cyprien(u) { // arrive dans une nuée, les bras en ailes, se pose et replie ses « ailes »
    const ailes = { L: [0.3, -1.2, -0.4], R: [0.3, 1.2, -0.4], J: [[0.1, 0.4], [-0.1, 0.3]] };
    const s = suite(u, [[0, ailes], [0.4, ailes], [0.6, { L: [-0.2, 0.6, -1.9], R: [-0.2, -0.6, -1.9], J: DEBOUT.J }], [0.75, { L: [-0.2, 0.6, -1.9], R: [-0.2, -0.6, -1.9], J: DEBOUT.J }], [0.92, GARDE]]);
    return { ...s, mains: ['ouverte', 'ouverte'], monte: 2.2 * (1 - seg(u, 0.1, 0.45)), lueur: seg(u, 0.45, 0.55) * (1 - seg(u, 0.7, 0.85)), eclat: u > 0.5 };
  },
  pernelle(u) { // plie une feuille en trois gestes secs ; une grue s'envole
    const plie = { L: [-1.0, 0.5, -1.5], R: [-1.2, -0.5, -1.4], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.15, plie], [0.6, plie], [0.7, { ...plie, R: [-2.4, -0.3, -0.3] }], [0.92, GARDE]]);
    return { ...s, mains: ['lame', u < 0.65 ? 'lame' : 'ouverte'], p: [[1.4, 0, Math.sin(u * 40) * 0.3], [1.4, 3.14, 0]], regardHaut: 0.25 * seg(u, 0.15, 0.25) * (1 - seg(u, 0.6, 0.7)) - 0.3 * seg(u, 0.65, 0.75) * (1 - seg(u, 0.8, 0.9)), lueur: u > 0.65 && u < 0.8 ? 1 : 0, eclat: u > 0.67 };
  },
  hector(u) { // les poignets enchaînés, il tire : les chaînes cassent
    const lie = { L: [-1.3, 0.8, -1.0], R: [-1.3, -0.8, -1.0], J: [[-0.15, 0.25], [0.15, 0.25]] };
    const casse = { L: [-1.2, -1.0, -0.3], R: [-1.2, 1.0, -0.3], J: [[-0.2, 0.3], [0.2, 0.3]] };
    const s = suite(u, [[0, lie], [0.45, lie], [0.55, casse], [0.75, casse], [0.92, GARDE]]);
    return { ...s, mains: ['poing', 'poing'], pencheX: 0.25 * seg(u, 0.1, 0.45) * (1 - seg(u, 0.5, 0.6)), regardHaut: -0.3 * seg(u, 0.5, 0.6) * (1 - seg(u, 0.75, 0.88)), lueur: seg(u, 0.3, 0.5) * (1 - seg(u, 0.75, 0.85)), eclat: u > 0.52 };
  },
  lucie(u) { // sort de terre au milieu des champignons, souffle sur ses paumes
    const souffle = { L: [-0.7, 0.3, -1.8], R: [-0.7, -0.3, -1.8], J: DEBOUT.J };
    const s = suite(u, [[0, { L: [-0.3, 0.2, -0.6], R: [-0.3, -0.2, -0.6], J: ACCROUPI }], [0.3, { L: [-0.3, 0.2, -0.6], R: [-0.3, -0.2, -0.6], J: ACCROUPI }], [0.5, souffle], [0.75, souffle], [0.92, GARDE]]);
    return { ...s, mains: ['coupe', 'coupe'], p: [[-0.8, 3.14, 0], [-0.8, 3.14, 0]], echelle: 0.6 + 0.4 * seg(u, 0, 0.45), lueur: seg(u, 0.5, 0.6) * (1 - seg(u, 0.75, 0.88)), eclat: u > 0.58 };
  },
  baptiste(u) { // bat les cartes d'une main à l'autre, en tire une et la montre
    const bat = { L: [-1.2, 0.6, -1.5], R: [-1.2, -0.6, -1.5], J: DEBOUT.J };
    const montre = { L: MAIN_HANCHE_L, R: [-1.9, -0.3, -0.6], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.15, bat], [0.5, bat], [0.6, montre], [0.78, montre], [0.92, GARDE]]);
    return { ...s, mains: u < 0.55 ? ['ouverte', 'ouverte'] : ['repos', 'pince'], p: [[0.3 + Math.sin(u * 50) * 0.3, 0, 0], [0.3, 0, 0]], tordre: 0.15 * seg(u, 0.55, 0.65), lueur: u > 0.58 && u < 0.8 ? 1 : 0, eclat: u > 0.6 };
  },
  wilhelmine(u) { // traverse le sol en flottant, lanterne levée, et se pose sans bruit
    const lanterne = { L: [-2.4, -0.2, -0.4], R: [-1.0, -0.6, -1.8], J: [[0.15, 0.35], [0.05, 0.3]] };
    const s = suite(u, [[0, lanterne], [0.6, lanterne], [0.92, GARDE]]);
    return { ...s, mains: ['pince', 'ouverte'], monte: 1.2 * (1 - seg(u, 0.2, 0.7)) + Math.sin(u * 20) * 0.05 * (1 - seg(u, 0.6, 0.8)), lueur: 0.6 * (1 - seg(u, 0.7, 0.9)), eclat: u > 0.3 };
  },
  silas(u) { // apparaît dans un nuage de fumée, tire sur sa pipe et souffle un anneau
    const pipe = { L: MAIN_HANCHE_L, R: [-1.4, -0.6, -2.1], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.3, DEBOUT], [0.45, pipe], [0.7, pipe], [0.92, GARDE]]);
    return { ...s, mains: ['repos', 'pince'], echelle: 0.2 + 0.8 * seg(u, 0, 0.3), regardHaut: -0.15 * seg(u, 0.6, 0.7) * (1 - seg(u, 0.8, 0.9)), lueur: u > 0.55 && u < 0.75 ? 1 : 0, eclat: u > 0.62 };
  },
  octave(u) { // lève la baguette, attend, et lance le premier temps d'un geste large
    const leve = { L: [-1.0, 0.8, -0.6], R: [-2.4, -0.1, -0.6], J: DEBOUT.J };
    const temps = { L: [-1.2, -0.6, -0.4], R: [-1.0, 0.4, -0.3], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.2, leve], [0.5, leve], [0.58, temps], [0.78, temps], [0.92, GARDE]]);
    return { ...s, mains: ['ouverte', 'pince'], regardHaut: -0.2 * seg(u, 0.2, 0.3) * (1 - seg(u, 0.55, 0.6)), tordre: -0.2 * seg(u, 0.55, 0.6) * (1 - seg(u, 0.8, 0.9)), lueur: u > 0.55 && u < 0.78 ? 1 : 0, eclat: u > 0.56 };
  },
  ninon(u) { // descend du ciel au bout d'un fil, les mains au-dessus de la tête, se pose et tisse
    const fil = { L: [-2.8, 0.2, -0.2], R: [-2.8, -0.2, -0.2], J: [[0.1, 0.3], [-0.1, 0.4]] };
    const tisse = { L: [-1.3, 0.6, -1.4], R: [-1.3, -0.6, -1.4], J: DEBOUT.J };
    const s = suite(u, [[0, fil], [0.45, fil], [0.6, tisse], [0.78, tisse], [0.92, GARDE]]);
    return { ...s, mains: u < 0.5 ? ['pince', 'pince'] : ['ouverte', 'ouverte'], monte: 3.2 * (1 - seg(u, 0.05, 0.5)), tordre: Math.sin(u * 12) * 0.2 * (1 - seg(u, 0.4, 0.5)), lueur: seg(u, 0.55, 0.65) * (1 - seg(u, 0.78, 0.9)), eclat: u > 0.6 };
  },
  come(u) { // dessine un grand cercle dans l'air du bout du doigt, le cercle s'allume, il se met en garde
    const a = u * 14;
    const trace = { L: [-1.2, 0.5, -1.4], R: [-1.7 + Math.sin(a) * 0.5, -0.3 + Math.cos(a) * 0.4, -0.25], J: DEBOUT.J };
    const s = suite(u, [[0, DEBOUT], [0.12, trace], [0.62, trace], [0.8, GARDE]]);
    return { ...s, mains: ['ouverte', 'pointe'], lueur: seg(u, 0.5, 0.62) * (1 - seg(u, 0.72, 0.85)), eclat: u > 0.62 };
  },
  barnabe(u) { // remonte la clé dans son dos, se met en marche d'un coup, poings levés
    const cle = { L: MAIN_HANCHE_L, R: [0.4, 0.4, -1.4], J: DEBOUT.J };
    const marche = { L: [-1.5, 0.4, -1.2], R: [-1.6, -0.6, -1.0], J: [[-0.15, 0.25], [0.15, 0.25]] };
    const s = suite(u, [[0, DEBOUT], [0.15, cle], [0.5, cle], [0.58, marche], [0.78, marche], [0.92, GARDE]]);
    return { ...s, mains: ['poing', 'poing'], p: [[0, 0, 0], [u < 0.5 ? u * 30 : 0, 0, 0]], echelle: 1, tordre: u < 0.55 ? Math.sin(u * 30) * 0.04 : 0, lueur: seg(u, 0.55, 0.62) * (1 - seg(u, 0.8, 0.9)), eclat: u > 0.57 };
  },
  salome(u) { // ramasse une poignée de sel, la lève devant ses yeux et la jette au vent
    const pince = { L: [-1.6, 0.2, -1.8], R: [-0.4, -0.2, -0.4], J: DEBOUT.J };
    const jette = { L: [-2.6, -0.6, -0.4], R: [-0.4, -0.2, -0.4], J: DEBOUT.J };
    const s = suite(u, [[0, { L: [-0.5, 0.2, -0.5], R: [-0.3, -0.2, -0.5], J: ACCROUPI }], [0.25, { L: [-0.5, 0.2, -0.5], R: [-0.3, -0.2, -0.5], J: ACCROUPI }], [0.45, pince], [0.62, pince], [0.7, jette], [0.8, jette], [0.94, GARDE]]);
    return { ...s, mains: [u < 0.68 ? 'pince' : 'ouverte', 'repos'], regardHaut: -0.25 * seg(u, 0.6, 0.7) * (1 - seg(u, 0.82, 0.92)), lueur: u > 0.66 && u < 0.82 ? 1 : 0, eclat: u > 0.68 };
  },
  philemon(u) { // monte d'une flaque d'argent, les paumes en coupe, puis secoue les gouttes de ses mains
    const coupe = { L: [-0.9, 0.6, -1.6], R: [-0.9, -0.6, -1.6], J: DEBOUT.J };
    const s = suite(u, [[0, coupe], [0.55, coupe], [0.68, { L: [-1.2, -0.9, -0.3], R: [-1.2, 0.9, -0.3], J: DEBOUT.J }], [0.92, GARDE]]);
    return { ...s, mains: ['coupe', 'coupe'], p: [[-0.8, 3.14, 0], [-0.8, 3.14, 0]], echelle: 0.05 + 0.95 * seg(u, 0.05, 0.5), regardHaut: 0.2 * (1 - seg(u, 0.5, 0.65)), lueur: seg(u, 0.4, 0.6) * (1 - seg(u, 0.75, 0.88)), eclat: u > 0.62 };
  },
  nihil(u) { // n'est pas là, puis il est là : les bras ouverts, il regarde le ciel s'éteindre
    const ouvert = { L: [-2.0, -1.1, 0.1], R: [-2.0, 1.1, 0.1], J: DEBOUT.J };
    const s = suite(u, [[0, ouvert], [0.7, ouvert], [0.92, GARDE]]);
    return { ...s, mains: ['ouverte', 'ouverte'], p: [[-0.6, 3.14, 0], [-0.6, 3.14, 0]], echelle: u < 0.35 ? 0.01 : 1, regardHaut: -0.4 * seg(u, 0.35, 0.5) * (1 - seg(u, 0.7, 0.85)), lueur: seg(u, 0.34, 0.4) * (1 - seg(u, 0.6, 0.8)), eclat: u > 0.35 };
  },
};

const VICTOIRES = {
  ysolde: (t) => ({ L: MAIN_HANCHE_L, R: [-2.95, -0.15, -0.15], J: [[-0.1, 0.1], [0.15, 0.1]], mains: ['poing', 'poing'], lueur: 0.8 + Math.sin(t * 8) * 0.2, regardHaut: -0.25 }),
  corentin: (t) => ({ L: MAIN_HANCHE_L, R: [-2.9, -0.15, -0.05], J: [[-0.05, 0.1], [0.12, 0.1]], mains: ['poing', 'pointe'], lueur: Math.sin(t * 37) > 0.3 ? 1 : 0.4, regardHaut: -0.4 }),
  maelle: (t) => ({ L: [-1.0, 0.95, -1.95], R: [-1.0, -0.95, -1.95], J: [[0, 0.05], [0.05, 0.05]], mains: ['poing', 'poing'], regardHaut: -0.08 + Math.sin(t * 0.8) * 0.04, tordre: 0.15 }),
  tobias: (t) => ({ L: [-2.75 + Math.sin(t * 4) * 0.1, -0.45, -0.35], R: [-2.75 + Math.sin(t * 4) * 0.1, 0.45, -0.35], J: [[-0.25, 0.35], [0.25, 0.35]], mains: ['poing', 'poing'], pencheX: -0.18, regardHaut: -0.35, lueur: 0.5 + Math.sin(t * 4) * 0.3 }),
  selene: (t) => ({ L: [-1.45, 0.55, -2.4], R: [0.5, -0.1, -1.0], J: [[0, 0.05], [0.12, 0.15]], mains: ['ouverte', 'pince'], p: [[1.0, 0, 0], [0, 0, 0]], tordre: 0.25 + Math.sin(t * 1.3) * 0.08, pencheX: 0.05 }),
  bastien: (t) => { const u = (t * 0.6) % 1; const b = Math.sin(u * Math.PI); return { L: [-1.15, 0.62, -1.55], R: [-1.15, -0.62, -1.55], J: [[0, 0.05], [0, 0.05]], mains: ['poing', 'ouverte'], pencheX: 0.35 * b, lueur: b }; },
  isaure: (t) => ({ L: [-0.6, -1.3, -0.3], R: [-0.6, 1.3, -0.3], J: [[0.1, 0.3], [-0.1, 0.45]], mains: ['griffe', 'griffe'], p: [[0.6, 1.4, 0], [0.6, -1.4, 0]], monte: 0.45 + Math.sin(t * 2) * 0.1, lueur: 0.6 + Math.sin(t * 2) * 0.2, regardHaut: -0.2 }),
  aldric: (t) => { const b = 0.5 + 0.5 * Math.sin(t * 1.4); return { L: [-1.0, 0.95, -1.7], R: [-0.55, -1.3, -0.25], J: [[-0.3, 0.5], [0.4, 0.15]], mains: ['ouverte', 'ouverte'], pencheX: 0.45 * b, lueur: 0.3 }; },
  lysandre: (t) => { const b = 0.5 + 0.5 * Math.sin(t * 1.2); return { L: [0.15, -0.6, -1.6], R: mel([-1.75, -0.55, -1.75], [-0.55, 0.45, -0.05], b), J: [[-0.1, 0.15], [0.2, 0.15]], mains: ['poing', 'lame'], p: [[0, 0, 0], [0, 1.5 * b, 0]], lueur: 1 - b, regardHaut: 0.1 }; },
  ilian: (t) => ({ L: [-1.2, 0.3, -1.85], R: [-1.2, -0.3, -1.85], J: [[0, 0.05], [0.1, 0.1]], mains: ['equerre', 'equerre'], p: [[0.6, 1.5, 0], [0.6, -1.5, 0]], tordre: Math.sin(t * 0.9) * 0.25, lueur: 0.4 }),
  oriane: (t) => ({ L: [-1.05, 0.62, -1.75], R: [-1.05, -0.62, -1.75], J: [[0, 0.05], [0.05, 0.05]], mains: ['ouverte', 'ouverte'], p: [[-0.9, 1.2, 0], [-0.9, -1.2, 0]], anim: 'eclore', tordre: Math.sin(t * 0.8) * 0.12, lueur: 0.5 + Math.sin(t * 2.4) * 0.3 }),
  gaspard: (t) => ({ L: [-0.2, 0.9, -2.2], R: [-0.85, -0.25, -1.9], J: [[0, 0.05], [0.05, 0.05]], mains: ['poing', 'coupe'], p: [[0, 0, 0], [0.9, 0, 0]], regardHaut: -0.3, lueur: Math.sin(t * 6) > 0 ? 0.6 : 0.2 }),
  nell: (t) => ({ L: [-2.55, -0.55, -0.35], R: [-2.55, 0.55, -0.35], J: [[-0.1, 0.15], [0.15, 0.1]], mains: ['griffe', 'griffe'], anim: 'crocs', regardHaut: -0.5 + Math.sin(t * 1.5) * 0.05, lueur: 0.6 + Math.sin(t * 3) * 0.3 }),
  clarisse: (t) => ({ L: [-2.7, 0.35, -1.0], R: [-2.7, -0.35, -1.0], J: [[0, 0.05], [0.05, 0.05]], mains: ['ouverte', 'ouverte'], anim: 'respire', regardHaut: -0.35, lueur: 0.7 + Math.sin(t * 2) * 0.3 }),
  theo: (t) => ({ L: MAIN_HANCHE_L, R: [-2.4 + Math.sin(t * 6) * 0.2, -0.2, -0.6], J: [[0, 0.05], [0.12, 0.1]], mains: ['poing', 'ouverte'], monte: 0.3 + Math.sin(t * 2) * 0.1, lueur: 0.4 }),
  margaux: (t) => ({ L: MAIN_HANCHE_L, R: [-1.2, -0.7, -2.0], J: [[0, 0.05], [0.12, 0.12]], mains: ['repos', 'pince'], tordre: 0.2, regardHaut: 0.1 + Math.sin(t * 1.5) * 0.05, lueur: 0.5 + Math.sin(t * 3) * 0.2 }),
  fergus: (t) => ({ L: [-2.75, -0.45, -0.35], R: [-0.4, 0.75, -1.9], J: [[-0.2, 0.3], [0.2, 0.3]], mains: ['poing', 'poing'], regardHaut: -0.3, pencheX: -0.1, lueur: 0.5 + Math.sin(t * 2.5) * 0.3 }),
  ombeline: (t) => ({ L: [-1.4, 0.9, -2.2], R: [0.4, -0.2, -0.3], J: [[0, 0.05], [0.1, 0.1]], mains: ['ouverte', 'griffe'], tordre: Math.sin(t * 0.7) * 0.15, lueur: 0.3 + Math.sin(t * 1.4) * 0.2 }),
  gedeon: (t) => ({ L: [-1.15, 0.62, -1.55], R: [-1.15, -0.62, -1.55], J: [[-0.25, 0.35], [0.25, 0.35]], mains: ['poing', 'poing'], pencheX: 0.1, lueur: Math.sin(t * 5) > 0 ? 0.8 : 0.3 }),
  rosalind: (t) => ({ L: [-2.9, 0.15, -0.1], R: [-2.9, -0.15, -0.1], J: [[0.2, 0.5], [0.1, 0.6]], mains: ['repos', 'repos'], monte: 0.5 + Math.sin(t * 1.5) * 0.15, pencheX: -0.2, lueur: 0.5 }),
  melisse: (t) => ({ L: MAIN_HANCHE_L, R: [-1.4, -0.3, -0.5], J: [[0, 0.05], [0.1, 0.1]], mains: ['repos', 'ouverte'], p: [[0, 0, 0], [-0.8, 3.14, 0]], regardHaut: 0.15, lueur: 0.5 + Math.sin(t * 9) * 0.2 }),
  cyprien: (t) => ({ L: [0.3 + Math.sin(t * 3) * 0.2, -1.2, -0.4], R: [0.3 + Math.sin(t * 3) * 0.2, 1.2, -0.4], J: [[0, 0.05], [0.1, 0.1]], mains: ['ouverte', 'ouverte'], regardHaut: -0.2, lueur: 0.4 }),
  pernelle: (t) => ({ L: [-1.0, 0.5, -1.5], R: [-1.2, -0.5, -1.4], J: [[0, 0.05], [0.05, 0.05]], mains: ['lame', 'lame'], p: [[1.4, 0, 0], [1.4, 3.14, 0]], anim: 'fil', pencheX: 0.15, lueur: 0.3 }),
  hector: (t) => ({ L: [-1.2, -1.0, -0.3], R: [-1.2, 1.0, -0.3], J: [[-0.2, 0.3], [0.2, 0.3]], mains: ['poing', 'poing'], regardHaut: -0.3, lueur: 0.5 + Math.sin(t * 4) * 0.3 }),
  lucie: (t) => ({ L: [-0.7, 0.3, -1.8], R: [-0.7, -0.3, -1.8], J: [[0, 0.05], [0.05, 0.05]], mains: ['coupe', 'coupe'], p: [[-0.8, 3.14, 0], [-0.8, 3.14, 0]], anim: 'respire', lueur: 0.5 + Math.sin(t * 2) * 0.3 }),
  baptiste: (t) => ({ L: MAIN_HANCHE_L, R: [-1.9, -0.3, -0.6], J: [[0, 0.05], [0.15, 0.1]], mains: ['repos', 'pince'], tordre: 0.2 + Math.sin(t * 1.2) * 0.05, regardHaut: 0.05, lueur: 0.4 }),
  wilhelmine: (t) => ({ L: [-2.4, -0.2, -0.4], R: [-1.0, -0.6, -1.8], J: [[0.15, 0.35], [0.05, 0.3]], mains: ['pince', 'ouverte'], monte: 0.4 + Math.sin(t * 1.6) * 0.12, lueur: 0.6 + Math.sin(t * 3) * 0.2 }),
  silas: (t) => ({ L: MAIN_HANCHE_L, R: [-1.4, -0.6, -2.1], J: [[0, 0.05], [0.12, 0.12]], mains: ['repos', 'pince'], regardHaut: -0.15, lueur: Math.sin(t * 1.5) > 0.5 ? 1 : 0.3 }),
  octave: (t) => ({ L: [-1.0, 0.8, -0.6], R: [-2.4 + Math.sin(t * 5) * 0.3, -0.1, -0.6], J: [[0, 0.05], [0.05, 0.05]], mains: ['ouverte', 'pince'], tordre: Math.sin(t * 2.5) * 0.12, lueur: 0.4 + Math.sin(t * 5) * 0.2 }),
  ninon: (t) => ({ L: [-1.3, 0.6, -1.4], R: [-1.3, -0.6, -1.4], J: [[0, 0.05], [0.05, 0.05]], mains: ['ouverte', 'ouverte'], p: [[0.3, 1.2, 0], [0.3, -1.2, 0]], anim: 'fil', monte: 0.25 + Math.sin(t * 1.5) * 0.08, lueur: 0.4 + Math.sin(t * 3) * 0.2 }),
  come: (t) => ({ L: MAIN_HANCHE_L, R: [-2.9, -0.2 + Math.sin(t * 3) * 0.1, -0.2], J: [[0, 0.05], [0.05, 0.05]], mains: ['repos', 'pointe'], lueur: 0.5 + Math.sin(t * 4) * 0.2, regardHaut: -0.2 }),
  barnabe: (t) => ({ L: [-2.75, -0.45, -0.35], R: [-0.4, 0.75, -1.9], J: [[-0.2, 0.3], [0.2, 0.3]], mains: ['poing', 'poing'], regardHaut: -0.2, lueur: Math.sin(t * 6) > 0 ? 0.7 : 0.3 }),
  salome: (t) => ({ L: [-1.6, 0.2, -1.8], R: [-0.4, -0.2, -0.4], J: [[0, 0.05], [0.12, 0.1]], mains: ['pince', 'repos'], tordre: 0.15, regardHaut: 0.05, lueur: 0.5 + Math.sin(t * 2) * 0.2 }),
  philemon: (t) => ({ L: [-0.9, 0.6, -1.6], R: [-0.9, -0.6, -1.6], J: [[0, 0.05], [0.05, 0.05]], mains: ['coupe', 'coupe'], p: [[-0.8, 3.14, 0], [-0.8, 3.14, 0]], anim: 'petrir', regardHaut: 0.2, lueur: 0.6 + Math.sin(t * 4) * 0.3 }),
  nihil: (t) => ({ L: [-2.0, -1.1, 0.1], R: [-2.0, 1.1, 0.1], J: [[0, 0.05], [0.05, 0.05]], mains: ['ouverte', 'ouverte'], p: [[-0.6, 3.14, 0], [-0.6, 3.14, 0]], regardHaut: -0.35, monte: 0.2 + Math.sin(t * 0.8) * 0.05, lueur: 0.3 }),
  vesna: (t) => ({ L: [-0.4, 0, -1.6], R: [-0.4, 0, -1.6], J: [[0, 0.05], [0.05, 0.05]], mains: ['griffe', 'griffe'], p: [[0.4, 0.9, 0], [0.4, -0.9, 0]], anim: 'petrir', regardHaut: -0.1, lueur: 0.5 + Math.sin(t * 4) * 0.2 }),
};

export const entree = (id, u, t) => (ENTREES[id] || ENTREES.ysolde)(clamp(u), t);
export const victoire = (id, t) => (VICTOIRES[id] || VICTOIRES.ysolde)(t);

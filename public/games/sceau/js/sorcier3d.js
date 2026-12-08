/**
 * SCEAU — les sorciers en 3D, aux proportions d'un adulte : hanches, genoux,
 * coudes et poignets articulés, visage (yeux qui s'allument, sourcils, nez,
 * mâchoire), coiffure et tenue propres à chacun (manteau long dont les pans
 * flottent, kimono, cape, gi, gilet), marques lumineuses sur la peau et aura de
 * flammes pendant l'Éveil, le signe et le Territoire.
 *
 * Tout est construit avec des formes simples (aucun modèle à charger) et animé
 * à partir de l'état du moteur. Repère : y vers le haut, le sorcier regarde +z.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { dureeIntro } from '../../../shared/sceau/regles.js';
import { entree, victoire } from './choregraphies.js';

const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- Matériaux ---------------- */

function tissu(couleur, o = {}) {
  const c = new THREE.Color(couleur);
  return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, metalness: 0, sheen: 1, sheenRoughness: 0.55, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.35), ...o });
}
const cuir = (couleur) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.48, metalness: 0.05 });
const metal = (couleur, lueur) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.32, metalness: 0.6, emissive: lueur || '#000000', emissiveIntensity: lueur ? 0.1 : 0 });
const peauMat = (couleur) => new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.52, metalness: 0, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color(couleur).lerp(new THREE.Color('#ff9a7a'), 0.4) });
const lumiere = (couleur) => new THREE.MeshBasicMaterial({ color: couleur, toneMapped: false });

/* ---------------- Le dessin de chaque sorcier ---------------- */

/**
 * taille, carrure : échelle et largeur ; f : silhouette plus fine ;
 * cheveux : pics | meches | long | tresse | plaque | crane ; tenue : long | kimono | cape | gi | gilet ;
 * col : haut | fourrure | capuche ; tete : accessoire ; marques : visage | joues | front | bras | torse.
 */
const DESSINS = {
  ysolde: { taille: 1.0, carrure: 0.94, f: true, cheveux: 'meches', tenue: 'long', manteau: '#4a0f08', chemise: '#141012', pantalon: '#1a1414', bottes: '#2b1a12', col: 'haut', gants: 'gantelets', epaulette: [1], marques: ['bras', 'joues'], tete: null },
  corentin: { taille: 1.03, carrure: 1.0, cheveux: 'pics', tenue: 'long', manteau: '#121a44', chemise: '#0a0d1c', pantalon: '#10131f', bottes: '#17171d', col: 'capuche', gants: 'bandes', marques: ['visage'], tete: null },
  maelle: { taille: 0.98, carrure: 0.9, f: true, cheveux: 'long', tenue: 'long', manteau: '#14323f', chemise: '#e8f4f8', pantalon: '#1a2a33', bottes: '#dfeef4', col: 'fourrure', gants: 'gants', marques: ['joues'], tete: 'diademe' },
  tobias: { taille: 1.1, carrure: 1.32, cheveux: 'crane', barbe: true, tenue: 'gilet', manteau: '#3b2c18', chemise: '#3b2c18', pantalon: '#2a2216', bottes: '#1f1a12', col: null, gants: 'pierre', marques: ['bras', 'torse'], tete: null },
  selene: { taille: 1.0, carrure: 0.88, f: true, cheveux: 'long', tenue: 'kimono', manteau: '#1e0c30', chemise: '#0b0510', pantalon: '#0b0510', bottes: '#120a18', col: 'capuche', capucheHaute: true, gants: null, marques: ['bras'], tete: 'masque' },
  bastien: { taille: 1.05, carrure: 1.2, cheveux: 'meches', tenue: 'gi', manteau: '#4a2f0f', chemise: '#4a2f0f', pantalon: '#2a1d0c', bottes: '#1c140a', col: null, gants: 'bandes', marques: ['bras'], tete: 'bandeau' },
  isaure: { taille: 1.0, carrure: 0.9, f: true, cheveux: 'tresse', tenue: 'cape', manteau: '#0e1838', chemise: '#1a2550', pantalon: '#121a36', bottes: '#2a2030', col: 'haut', gants: 'gants', marques: ['front'], tete: 'couronne' },
  lysandre: { taille: 1.04, carrure: 1.0, cheveux: 'tresse', tenue: 'long', manteau: '#18141a', chemise: '#2a0a0e', pantalon: '#141014', bottes: '#0e0c0e', col: 'haut', gants: 'gants', epaulette: [-1], marques: ['joues', 'bras'], tete: null },
  ilian: { taille: 1.06, carrure: 0.95, cheveux: 'meches', tenue: 'long', manteau: '#9a9ea8', chemise: '#161828', pantalon: '#262836', bottes: '#16161e', col: 'haut', gants: 'gants', marques: ['front'], tete: 'anneaux' },
  vesna: { taille: 0.98, carrure: 0.95, f: true, cheveux: 'meches', tenue: 'gi', manteau: '#5a4230', chemise: '#3a2c20', pantalon: '#2e2620', bottes: '#1e1812', col: null, gants: 'glaise', marques: ['joues'], tete: null },
  aldric: { taille: 1.05, carrure: 0.98, cheveux: 'plaque', tenue: 'long', manteau: '#20272f', chemise: '#cfd8de', pantalon: '#1a1f25', bottes: '#121519', col: 'haut', gants: 'gants', epaulette: [-1, 1], marques: ['joues'], tete: 'prisme' },
};
DESSINS.oriane = { taille: 0.97, carrure: 0.88, f: true, cheveux: 'long', tenue: 'cape', manteau: '#1e3a1c', chemise: '#2a1018', pantalon: '#1a2416', bottes: '#2a1a10', col: 'haut', gants: 'gants', marques: ['bras', 'joues'], tete: 'ronces' };
DESSINS.gaspard = { taille: 1.02, carrure: 1.06, cheveux: 'plaque', barbe: true, tenue: 'long', manteau: '#3a2c14', chemise: '#e8dcc0', pantalon: '#2a2014', bottes: '#1a140c', col: 'haut', gants: 'gants', epaulette: [1], marques: ['front'], tete: 'sablier' };
DESSINS.nell = { taille: 0.97, carrure: 0.92, f: true, cheveux: 'pics', tenue: 'cape', manteau: '#20263c', chemise: '#141826', pantalon: '#1a1e2c', bottes: '#121420', col: 'fourrure', gants: 'bandes', marques: ['visage', 'bras'], tete: 'oreilles' };
DESSINS.clarisse = { taille: 0.99, carrure: 0.88, f: true, cheveux: 'long', tenue: 'long', manteau: '#f2e4c0', chemise: '#c89a3a', pantalon: '#e8d8b0', bottes: '#a87a3a', col: 'haut', gants: 'gants', marques: ['front', 'bras'], tete: 'soleil' };
DESSINS.theo = { taille: 1.02, carrure: 0.92, cheveux: 'pics', tenue: 'cape', manteau: '#2e4a58', chemise: '#e8f0f2', pantalon: '#2a3a44', bottes: '#1a2a30', col: 'haut', gants: 'bandes', marques: ['joues'], tete: 'plume' };
DESSINS.margaux = { taille: 0.97, carrure: 0.88, f: true, cheveux: 'tresse', tenue: 'long', manteau: '#1a2414', chemise: '#3a1a3a', pantalon: '#141a10', bottes: '#0e120a', col: 'haut', gants: 'gants', marques: ['joues', 'bras'], tete: 'fiole' };
DESSINS.fergus = { taille: 1.08, carrure: 1.2, cheveux: 'meches', barbe: true, tenue: 'gilet', manteau: '#14324a', chemise: '#14324a', pantalon: '#1a2a3a', bottes: '#0e1a24', col: null, gants: 'bandes', marques: ['bras', 'torse'], tete: 'coquille' };
DESSINS.ombeline = { taille: 0.98, carrure: 0.86, f: true, cheveux: 'long', tenue: 'kimono', manteau: '#100c18', chemise: '#0a0810', pantalon: '#0a0810', bottes: '#0e0a14', col: 'haut', gants: 'gants', marques: ['visage'], tete: 'voilette' };
DESSINS.gedeon = { taille: 1.07, carrure: 1.22, cheveux: 'crane', barbe: true, tenue: 'gilet', manteau: '#3a2e2a', chemise: '#2a2220', pantalon: '#24201e', bottes: '#141210', col: null, gants: 'gantelets', epaulette: [-1, 1], marques: ['bras'], tete: 'fer' };
DESSINS.rosalind = { taille: 0.96, carrure: 0.86, f: true, cheveux: 'long', tenue: 'cape', manteau: '#4a2a5a', chemise: '#e8d8f0', pantalon: '#3a2a4a', bottes: '#2a1a34', col: 'fourrure', gants: 'gants', marques: ['joues'], tete: 'nuage' };
DESSINS.melisse = { taille: 0.97, carrure: 0.92, f: true, cheveux: 'tresse', tenue: 'gi', manteau: '#5a3a10', chemise: '#3a2408', pantalon: '#2a1a08', bottes: '#1a1006', col: null, gants: 'gants', marques: ['joues'], tete: 'ruche' };
DESSINS.cyprien = { taille: 1.05, carrure: 0.95, cheveux: 'meches', tenue: 'long', manteau: '#121218', chemise: '#2a1a30', pantalon: '#0e0e14', bottes: '#08080c', col: 'fourrure', gants: 'gants', epaulette: [1], marques: ['visage'], tete: 'bec' };
DESSINS.pernelle = { taille: 0.97, carrure: 0.86, f: true, cheveux: 'plaque', tenue: 'kimono', manteau: '#ece4d4', chemise: '#c83a30', pantalon: '#d8d0c0', bottes: '#2a2420', col: 'haut', gants: null, marques: ['joues'], tete: 'pli' };
DESSINS.hector = { taille: 1.1, carrure: 1.3, cheveux: 'meches', barbe: true, tenue: 'gi', manteau: '#2a2620', chemise: '#2a2620', pantalon: '#1a1814', bottes: '#100e0c', col: null, gants: 'bandes', epaulette: [-1], marques: ['bras', 'torse'], tete: 'cadenas' };
DESSINS.lucie = { taille: 0.96, carrure: 0.9, f: true, cheveux: 'meches', tenue: 'cape', manteau: '#2a3a2a', chemise: '#4a3a2a', pantalon: '#2a2a1e', bottes: '#1a1a12', col: 'capuche', gants: 'gants', marques: ['joues', 'bras'], tete: 'champignon' };
DESSINS.baptiste = { taille: 1.04, carrure: 0.98, cheveux: 'plaque', tenue: 'long', manteau: '#2a0a14', chemise: '#e8e0d8', pantalon: '#140a0e', bottes: '#0a0608', col: 'haut', gants: 'gants', marques: ['joues'], tete: 'haut-de-forme' };
DESSINS.wilhelmine = { taille: 0.98, carrure: 0.86, f: true, cheveux: 'long', tenue: 'long', manteau: '#1a2a3a', chemise: '#d8e8f0', pantalon: '#142030', bottes: '#0e1620', col: 'capuche', capucheHaute: true, gants: 'gants', marques: ['visage'], tete: 'lanterne' };
DESSINS.silas = { taille: 1.04, carrure: 1.02, cheveux: 'meches', barbe: true, tenue: 'long', manteau: '#2a2828', chemise: '#4a3a30', pantalon: '#1e1c1c', bottes: '#141212', col: 'haut', gants: 'gants', marques: ['bras'], tete: 'pipe' };
DESSINS.octave = { taille: 1.03, carrure: 0.95, cheveux: 'meches', tenue: 'long', manteau: '#1a1a2e', chemise: '#f0e8e0', pantalon: '#121220', bottes: '#0a0a14', col: 'haut', gants: 'gants', epaulette: [1], marques: ['joues'], tete: 'baguette' };
DESSINS.come = { taille: 0.96, carrure: 0.9, cheveux: 'meches', tenue: 'long', manteau: '#2e3b4e', chemise: '#d8dde4', pantalon: '#26262c', bottes: '#3a2a1e', col: null, gants: null, marques: [], tete: null }; // Côme Lacraie (le Voyage) : l'équipement porté passe par s.dessin
DESSINS.ninon = { taille: 0.97, carrure: 0.85, f: true, cheveux: 'long', tenue: 'long', manteau: '#2a1e34', chemise: '#e8d8f4', pantalon: '#1e1626', bottes: '#140e1a', col: 'haut', gants: 'gants', marques: ['joues'], tete: 'fuseau' };
DESSINS.barnabe = { taille: 1.06, carrure: 1.2, cheveux: 'meches', barbe: true, tenue: 'gilet', manteau: '#3a2a1a', chemise: '#c8b090', pantalon: '#2a2016', bottes: '#140e08', col: null, gants: 'gantelets', epaulette: [1], marques: ['bras'], tete: 'rouage' };
DESSINS.salome = { taille: 0.98, carrure: 0.88, f: true, cheveux: 'tresse', tenue: 'kimono', manteau: '#e4e8ec', chemise: '#7ad8ff', pantalon: '#c8ced4', bottes: '#5a6068', col: 'haut', gants: null, marques: ['visage'], tete: 'cristal' };
DESSINS.philemon = { taille: 1.03, carrure: 0.94, cheveux: 'plaque', tenue: 'long', manteau: '#1e2430', chemise: '#c8ccd4', pantalon: '#141820', bottes: '#0a0c10', col: 'haut', gants: 'gants', marques: ['joues'], tete: 'alambic' };
DESSINS.nihil = { taille: 1.08, carrure: 0.95, cheveux: 'long', tenue: 'long', manteau: '#f2f2f4', chemise: '#1a1a22', pantalon: '#e8e8ec', bottes: '#d8d8dc', col: 'haut', gants: 'gants', epaulette: [-1, 1], marques: ['visage'], tete: 'fissure' };
const DESSIN_DEFAUT = { taille: 1, carrure: 1, cheveux: 'meches', tenue: 'long', manteau: '#222222', chemise: '#111111', pantalon: '#1a1a1a', bottes: '#111111', col: 'haut', gants: null, marques: [], tete: null };

/** Les poses des bras pour chaque signe des mains : [épaule x, épaule z, coude]. */
export const SIGNES = {
  paumes: [[-1.3, 0.62, -0.35], [-1.3, -0.62, -0.35]],
  triangle: [[-2.2, 0.55, -0.5], [-2.2, -0.55, -0.5]],
  coupe: [[-0.8, 0.4, -1.45], [-0.8, -0.4, -1.45]],
  poings: [[-1.5, 0.5, -0.4], [-0.9, -0.42, -1.4]],
  croix: [[-1.45, 0.95, -0.6], [-1.45, -0.95, -0.6]],
  gong: [[-1.7, 0.2, -0.2], [-0.5, -0.9, -1.2]],
  orbite: [[-1.15, 1.3, -0.4], [-1.15, -1.3, -0.4]],
  prisme: [[-2.0, 0.25, -0.3], [-1.05, -0.25, -0.9]],
  lame: [[-1.6, 0.1, -0.05], [-0.4, -0.5, -1.7]], // un bras tendu comme une lame, l'autre au fourreau
  cadre: [[-1.2, 0.3, -1.85], [-1.2, -0.3, -1.85]], // les doigts forment un cadre devant les yeux
  modele: [[-0.4, 0, -1.6], [-0.4, 0, -1.6]], // les mains autour d'une forme invisible
  eclosion: [[-1.05, 0.62, -1.75], [-1.05, -0.62, -1.75]], // les poignets joints sous le menton
  sablier: [[-1.75, 0.45, -1.55], [-0.75, -0.42, -1.45]], // une main au-dessus de l'autre, devant le cœur
  hurle: [[-2.55, -0.55, -0.35], [-2.55, 0.55, -0.35]], // les bras levés en V vers la lune
  disque: [[-2.7, 0.35, -1.0], [-2.7, -0.35, -1.0]], // Clarisse : les bras en cercle au-dessus de la tête, un soleil
  spirale: [[-2.4, 0.2, -0.6], [-1.2, -0.4, -0.8]], // Théo : une main qui tourne au-dessus de la tête, l'autre devant
  fiole: [[-1.2, 0.7, -2.0], [-0.6, -0.3, -1.6]], // Margaux : une fiole invisible portée aux lèvres
  conque: [[-1.3, 0.75, -2.1], [-1.3, -0.75, -2.1]], // Fergus : les mains en coquillage devant la bouche
  voile: [[-1.4, 0.9, -2.2], [0.4, -0.2, -0.3]], // Ombeline : une main sur les yeux, l'autre tombe dans son dos
  poles: [[-1.5, -0.9, -0.2], [-1.5, 0.9, -0.2]], // Gédéon : les poings écartés qui se repoussent
  papillon: [[-1.2, 0.9, -1.6], [-1.2, -0.9, -1.6]], // Rosalind : les poignets croisés, les doigts en ailes
  alveole: [[-1.5, 0.5, -1.6], [-1.5, -0.5, -1.6]], // Mélisse : les doigts forment une alvéole devant le visage
  aile: [[0.3, -1.2, -0.4], [0.3, 1.2, -0.4]], // Cyprien : les bras rejetés en arrière comme des ailes
  pli: [[-1.0, 0.5, -1.5], [-1.2, -0.5, -1.4]], // Pernelle : deux mains plates qui plient une feuille invisible
  cadenas: [[-1.3, 0.8, -1.0], [-1.3, -0.8, -1.0]], // Hector : les poignets croisés, comme enchaînés
  spore: [[-0.7, 0.3, -1.8], [-0.7, -0.3, -1.8]], // Lucie : les paumes sous le menton, elle souffle
  eventail: [[-1.4, 0.4, -1.3], [0.2, -0.1, -0.4]], // Baptiste : une main en éventail de cartes, l'autre dans le dos
  lanterne: [[-2.4, -0.2, -0.4], [-1.0, -0.6, -1.8]], // Wilhelmine : une lanterne levée, l'autre main sur le cœur
  volute: [[-0.6, 0.5, -1.0], [-0.9, -0.5, -1.3]], // Silas : les mains qui roulent la fumée à hauteur de hanche
  baguette: [[-2.2, 0.1, -0.8], [-1.0, -0.8, -0.6]], // Octave : la main qui dirige, l'autre ouverte vers l'orchestre
  tisse: [[-1.3, 0.6, -1.4], [-1.3, -0.6, -1.4]], // Ninon : les doigts entrelacés devant la poitrine, qui tissent
  trace: [[-1.2, 0.5, -1.4], [-1.7, -0.3, -0.25]], // Côme : la paume ouverte sur la poitrine, l'index tendu qui dessine un cercle
  engrenage: [[-1.5, 0.4, -1.2], [-1.6, -0.6, -1.0]], // Barnabé : deux poings l'un contre l'autre, qui tournent comme des roues
  pincee: [[-1.6, 0.2, -1.8], [-0.4, -0.2, -0.4]], // Salomé : une pincée de sel levée devant le visage
  creuset: [[-0.9, 0.6, -1.6], [-0.9, -0.6, -1.6]], // Philémon : les paumes en coupe devant le ventre, comme un creuset
  vide: [[-2.0, -1.1, 0.1], [-2.0, 1.1, 0.1]], // Nihil : les bras grands ouverts, les mains vides
};

/**
 * La façon de frapper de chacun (affichage seulement) : la forme de la main
 * pour les deux premiers coups, et le troisième coup de l'enchaînement.
 */
const STYLES_FRAPPE = {
  ysolde: { main: 'poing', fin: 'pied' },
  corentin: { main: 'poing', fin: 'genou' },
  maelle: { main: 'poing', fin: 'coude' },
  tobias: { main: 'poing', fin: 'marteau' },
  selene: { main: 'lame', fin: 'pied' },
  bastien: { main: 'ouverte', fin: 'paume' },
  isaure: { main: 'ouverte', fin: 'pied' },
  aldric: { main: 'lame', fin: 'pointe' },
  lysandre: { main: 'lame', fin: 'tranche' },
  ilian: { main: 'ouverte', fin: 'paume' },
  vesna: { main: 'griffe', fin: 'marteau' },
  oriane: { main: 'griffe', fin: 'pied' },
  gaspard: { main: 'poing', fin: 'pointe' },
  nell: { main: 'griffe', fin: 'genou' },
  clarisse: { main: 'ouverte', fin: 'paume' },
  theo: { main: 'lame', fin: 'pied' },
  margaux: { main: 'griffe', fin: 'pointe' },
  fergus: { main: 'poing', fin: 'marteau' },
  ombeline: { main: 'lame', fin: 'genou' },
  gedeon: { main: 'poing', fin: 'coude' },
  rosalind: { main: 'ouverte', fin: 'pied' },
  melisse: { main: 'pointe', fin: 'paume' },
  cyprien: { main: 'griffe', fin: 'pied' },
  pernelle: { main: 'lame', fin: 'tranche' },
  hector: { main: 'poing', fin: 'marteau' },
  lucie: { main: 'ouverte', fin: 'genou' },
  baptiste: { main: 'lame', fin: 'pointe' },
  wilhelmine: { main: 'ouverte', fin: 'paume' },
  silas: { main: 'poing', fin: 'coude' },
  octave: { main: 'pointe', fin: 'pied' },
  ninon: { main: 'lame', fin: 'pied' },
  barnabe: { main: 'poing', fin: 'marteau' },
  salome: { main: 'ouverte', fin: 'paume' },
  philemon: { main: 'lame', fin: 'tranche' },
  nihil: { main: 'ouverte', fin: 'paume' },
  come: { main: 'poing', fin: 'pied' },
};

/** Longueur des phalanges : index, majeur, annulaire, auriculaire. */
const LONG_DOIGTS = [[0.034, 0.026], [0.038, 0.03], [0.035, 0.027], [0.028, 0.022]];

/** Les formes de la main : [pouce, index, majeur, annulaire, auriculaire] (0 tendu → 1 replié), écart des doigts. */
export const MAINS = {
  repos: [[0.35, 0.3, 0.35, 0.4, 0.45], 0.1],
  poing: [[0.9, 1, 1, 1, 1], 0],
  ouverte: [[0, 0, 0, 0, 0], 0.35],
  flamme: [[0.05, 0.05, 0.12, 0.22, 0.32], 1],
  pointe: [[0.85, 0, 1, 1, 1], 0],
  lame: [[0.65, 0, 0, 0, 0], 0],
  equerre: [[0, 0, 1, 1, 1], 1],
  coupe: [[0.3, 0.45, 0.42, 0.42, 0.45], 0],
  griffe: [[0.45, 0.6, 0.6, 0.6, 0.6], 0.9],
  pince: [[0.55, 0.62, 0.05, 0.05, 0.05], 0.45],
  trois: [[0.85, 0, 0, 0, 1], 0.5],
  sceau: [[0.2, 0, 0, 0.9, 0.9], 0.15],
};

/**
 * Le signe des mains propre à chaque Territoire (m : forme de chaque main ;
 * p : poignet [plier, tourner, pencher] ; anim : comment les doigts bougent).
 */
export const SIGNES_MAINS = {
  paumes: { m: ['flamme', 'flamme'], p: [[-1.2, 3.14, 0], [-1.2, 3.14, 0]], anim: 'flammes' }, // Ysolde : deux paumes ouvertes, les doigts qui ondulent comme des flammes
  triangle: { m: ['pointe', 'pointe'], p: [[0.2, 0, 0], [0.2, 0, 0]], anim: 'etincelle' }, // Corentin : deux index levés qui se touchent, un paratonnerre qui grésille
  coupe: { m: ['coupe', 'coupe'], p: [[0.6, 0.4, 0], [0.6, -0.4, 0]], anim: 'souffle' }, // Maëlle : les mains en coupe, autour d'un flocon
  poings: { m: ['poing', 'poing'], p: [[0, 0, 0], [0.3, 0, 0]], anim: 'serre' }, // Tobias : deux poings qui serrent jusqu'à trembler
  croix: { m: ['pince', 'pince'], p: [[0.4, 0, 0], [0.4, 0, 0]], anim: 'ecrit' }, // Sélène : chaque main tient un pinceau invisible et trace
  gong: { m: ['ouverte', 'poing'], p: [[1.2, 0, 0], [0.2, 0, 0]], anim: 'vibre' }, // Bastien : une paume qui vibre, l'autre poing armé
  orbite: { m: ['griffe', 'griffe'], p: [[0.7, 1.3, 0], [0.7, -1.3, 0]], anim: 'respire' }, // Isaure : paumes vers le ciel, qui retiennent un astre
  prisme: { m: ['trois', 'ouverte'], p: [[0.3, 0, 0], [1.0, 0.6, 0]], anim: 'tourne' }, // Aldric : trois doigts levés (le prisme), une paume plate (le miroir)
  lame: { m: ['lame', 'poing'], p: [[0, 1.5, 0], [0.2, 0, 0]], anim: 'fil' }, // Lysandre : la main en lame qui montre son tranchant, l'autre à la garde
  cadre: { m: ['equerre', 'equerre'], p: [[0.6, 1.5, 0], [0.6, -1.5, 0]], anim: 'cadre' }, // Ilian : deux équerres qui cadrent l'horizon devant ses yeux
  modele: { m: ['griffe', 'griffe'], p: [[0.4, 0.9, 0], [0.4, -0.9, 0]], anim: 'petrir' }, // Vesna : les doigts qui pétrissent une forme invisible
  eclosion: { m: ['ouverte', 'ouverte'], p: [[-0.9, 1.2, 0], [-0.9, -1.2, 0]], anim: 'eclore' }, // Oriane : les doigts s'ouvrent comme une fleur, puis se referment en bouton
  sablier: { m: ['coupe', 'coupe'], p: [[-0.5, 3.14, 0], [0.7, 0, 0]], anim: 'sable' }, // Gaspard : la main du haut laisse filer le sable, celle du bas le recueille
  hurle: { m: ['griffe', 'griffe'], p: [[-0.4, 0, 0], [-0.4, 0, 0]], anim: 'crocs' }, // Nell : les griffes vers la lune, qui tressaillent
  disque: { m: ['ouverte', 'ouverte'], p: [[-0.6, 0, 0], [-0.6, 0, 0]], anim: 'respire' }, // Clarisse : les doigts ouverts en rayons
  spirale: { m: ['ouverte', 'lame'], p: [[0.2, 0, 0], [0.4, 1.2, 0]], anim: 'tourne' }, // Théo : la paume qui fait tourner le vent
  fiole: { m: ['pince', 'coupe'], p: [[0.6, 0, 0], [0.6, 0.4, 0]], anim: 'souffle' }, // Margaux : deux doigts tiennent la fiole, l'autre main la recueille
  conque: { m: ['coupe', 'coupe'], p: [[0.4, 0.6, 0], [0.4, -0.6, 0]], anim: 'souffle' }, // Fergus : les mains en coquillage
  voile: { m: ['ouverte', 'griffe'], p: [[1.2, 0, 0], [0, 0, 0]], anim: 'cadre' }, // Ombeline : la paume qui voile le regard
  poles: { m: ['poing', 'poing'], p: [[0, 0, 0], [0, 0, 0]], anim: 'serre' }, // Gédéon : deux poings qui tremblent de se repousser
  papillon: { m: ['ouverte', 'ouverte'], p: [[-0.6, 1.2, 0], [-0.6, -1.2, 0]], anim: 'eclore' }, // Rosalind : les doigts battent comme des ailes
  alveole: { m: ['equerre', 'equerre'], p: [[0.4, 1.2, 0], [0.4, -1.2, 0]], anim: 'cadre' }, // Mélisse : les pouces et les index forment l'alvéole
  aile: { m: ['ouverte', 'ouverte'], p: [[0.3, 0, 0], [0.3, 0, 0]], anim: 'flammes' }, // Cyprien : les doigts écartés comme des rémiges
  pli: { m: ['lame', 'lame'], p: [[1.4, 0, 0], [1.4, 3.14, 0]], anim: 'fil' }, // Pernelle : deux mains plates, l'une plie sur l'autre
  cadenas: { m: ['poing', 'poing'], p: [[0.3, 0, 0], [0.3, 0, 0]], anim: 'serre' }, // Hector : les poings serrés, poignets croisés
  spore: { m: ['coupe', 'coupe'], p: [[-0.8, 3.14, 0], [-0.8, 3.14, 0]], anim: 'respire' }, // Lucie : les paumes vers le ciel, pleines de spores
  eventail: { m: ['ouverte', 'repos'], p: [[0.3, 1.2, 0], [0, 0, 0]], anim: 'tourne' }, // Baptiste : la main qui déploie les cartes
  lanterne: { m: ['pince', 'ouverte'], p: [[0, 0, 0], [1.2, 0, 0]], anim: 'vibre' }, // Wilhelmine : deux doigts tiennent l'anse de la lanterne
  volute: { m: ['ouverte', 'ouverte'], p: [[0.4, 0.9, 0], [0.4, -0.9, 0]], anim: 'petrir' }, // Silas : les doigts roulent la fumée
  baguette: { m: ['pince', 'ouverte'], p: [[0.2, 0, 0], [0.8, -0.6, 0]], anim: 'ecrit' }, // Octave : la baguette entre deux doigts, qui bat la mesure
  tisse: { m: ['ouverte', 'ouverte'], p: [[0.3, 1.2, 0], [0.3, -1.2, 0]], anim: 'fil' }, // Ninon : les doigts qui passent le fil
  trace: { m: ['ouverte', 'pointe'], p: [[0.2, 1.0, 0], [0, 0, 0]], anim: 'ecrit' }, // Côme : il dessine le sceau dans l'air
  engrenage: { m: ['poing', 'poing'], p: [[0, 0, 0], [0, 1.57, 0]], anim: 'tourne' }, // Barnabé : les poings qui s'engrènent
  pincee: { m: ['pince', 'repos'], p: [[0.4, 0, 0], [0, 0, 0]], anim: 'vibre' }, // Salomé : deux doigts serrés sur le sel
  creuset: { m: ['coupe', 'coupe'], p: [[-0.8, 3.14, 0], [-0.8, 3.14, 0]], anim: 'petrir' }, // Philémon : le métal qui bout dans ses paumes
  vide: { m: ['ouverte', 'ouverte'], p: [[-0.6, 3.14, 0], [-0.6, 3.14, 0]], anim: 'respire' }, // Nihil : des paumes qui ne tiennent rien
};

/** Les doigts qui bougent pendant le signe. Renvoie [courbures, écart, poignet] modifiés. */
function animerSigne(anim, c, s, p, t, i) {
  c = c.slice(); p = p.slice();
  const sens = i ? -1 : 1;
  if (anim === 'flammes') for (let d = 1; d < 5; d++) c[d] += 0.22 * (0.5 + 0.5 * Math.sin(t * 9 + d * 1.3 + i));
  else if (anim === 'etincelle') { for (let d = 2; d < 5; d++) c[d] -= Math.sin(t * 37 + d * 5) > 0.7 ? 0.35 : 0; p[2] += Math.sin(t * 61) * 0.04; }
  else if (anim === 'souffle') for (let d = 0; d < 5; d++) c[d] += 0.12 * Math.sin(t * 2.2);
  else if (anim === 'serre') p[2] += Math.sin(t * 47) * 0.05;
  else if (anim === 'ecrit') { p[0] += Math.sin(t * 4.5 + i) * 0.35; p[2] += Math.cos(t * 3.1 + i) * 0.3; }
  else if (anim === 'vibre') { if (!i) p[0] += Math.sin(t * 55) * 0.05; else c[0] = 0.9 + Math.sin(t * 6) * 0.1; }
  else if (anim === 'respire') { for (let d = 0; d < 5; d++) c[d] += 0.18 * Math.sin(t * 1.8 + d * 0.4); s += 0.2 * Math.sin(t * 1.8); }
  else if (anim === 'tourne') p[1] += Math.sin(t * 1.6 + i) * 0.5 * sens;
  else if (anim === 'fil') { if (!i) p[1] += Math.sin(t * 1.4) * 0.5; }
  else if (anim === 'cadre') p[2] += Math.sin(t * 1.5) * 0.12 * sens;
  else if (anim === 'eclore') { const o = 0.5 + 0.5 * Math.sin(t * 2.4); for (let d = 0; d < 5; d++) c[d] = 0.85 * (1 - o) + d * 0.02; s = 0.1 + o * 0.9; }
  else if (anim === 'sable') { if (!i) for (let d = 1; d < 5; d++) c[d] += 0.25 * Math.max(0, Math.sin(t * 7 + d * 1.1)); else p[1] += Math.sin(t * 1.2) * 0.15; }
  else if (anim === 'crocs') { for (let d = 1; d < 5; d++) c[d] += Math.sin(t * 23 + d * 2 + i) > 0.6 ? 0.3 : 0; p[0] += Math.sin(t * 3 + i) * 0.12; }
  else if (anim === 'petrir') for (let d = 0; d < 5; d++) c[d] += 0.38 * (0.5 + 0.5 * Math.sin(t * 4 - d * 0.9 + i * 1.5)) - 0.2;
  return [c.map((v) => Math.max(0, Math.min(1, v))), Math.max(0, s), p];
}

/* ---------------- Formes ---------------- */

/** Un membre : tronc de cône arrondi, qui part de l'origine vers le bas. */
function membre(rHaut, rBas, long, matiere) {
  const g = new THREE.CapsuleGeometry((rHaut + rBas) / 2, long - (rHaut + rBas) / 2, 4, 14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const u = THREE.MathUtils.clamp(0.5 - y / long, 0, 1); // 0 en haut, 1 en bas
    const k = lerp(rHaut, rBas, u) / ((rHaut + rBas) / 2);
    pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
  }
  g.translate(0, -long / 2, 0);
  g.computeVertexNormals();
  return new THREE.Mesh(g, matiere);
}
function boule(r, matiere, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), matiere);
  m.scale.set(sx, sy, sz);
  return m;
}
function boite(l, h, p, matiere) { return new THREE.Mesh(new THREE.BoxGeometry(l, h, p), matiere); }
/** Oriente un objet (axe +y) dans la direction d. */
function pointer(o, d) { o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); return o; }

/* ---------------- La tête ---------------- */

/** Un halo rond (dégradé), partagé par les lueurs des yeux. */
let HALO = null;
function halo() {
  if (HALO) return HALO;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.25, 'rgba(255,255,255,0.55)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  return (HALO = new THREE.CanvasTexture(cv));
}

function construireTete(D, c, mats) {
  const tete = new THREE.Group();
  const { peau, cheveux, glow } = mats;
  const f = D.f ? 0.93 : 1;
  const crane = boule(0.105, peau, 0.9 * f, 1.1, 1.0);
  const machoire = boule(0.08, peau, 1.0 * f, 0.82, 0.95);
  machoire.position.set(0, -0.062, 0.026);
  const menton = boule(0.03, peau, 1.1 * f, 0.8, 0.9);
  menton.position.set(0, -0.112, 0.06);
  const nez = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.046, 8), peau);
  nez.rotation.x = Math.PI / 2 + 0.35; nez.position.set(0, -0.012, 0.107);
  tete.add(crane, machoire, menton, nez);
  for (const k of [-1, 1]) {
    const oreille = boule(0.024, peau, 0.4, 1, 0.7); oreille.position.set(k * 0.096, -0.005, -0.005);
    const pommette = boule(0.024, peau, 1, 0.6, 0.6); pommette.position.set(k * 0.05, -0.025, 0.07);
    tete.add(oreille, pommette);
  }
  // Les yeux : le blanc, l'iris qui s'allume, la paupière, le sourcil froncé.
  const iris = [], halos = [], sourcils = [], paupieres = [];
  const blanc = new THREE.MeshStandardMaterial({ color: '#e8e4de', roughness: 0.25 });
  const irisMat = lumiere(c.accent);
  const paupiere = peau.clone(); paupiere.color.multiplyScalar(0.78);
  const lunule = new THREE.SpriteMaterial({ map: halo(), color: c.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const k of [-1, 1]) {
    const o = boule(0.017, blanc, 1.15, 0.8, 0.55); o.position.set(k * 0.038, 0.012, 0.087);
    const i = boule(0.0095, irisMat, 1, 1, 0.5); i.position.set(k * 0.038, 0.011, 0.0955);
    const p = boite(0.042, 0.009, 0.022, paupiere); p.position.set(k * 0.038, 0.025, 0.09); p.rotation.set(0.3, 0, k * 0.12);
    const s = boite(0.046, 0.009, 0.014, cheveux); s.position.set(k * 0.04, 0.041, 0.096); s.rotation.set(0.1, 0, k * 0.28);
    const h = new THREE.Sprite(lunule); h.position.set(k * 0.038, 0.011, 0.11); h.scale.setScalar(0.09);
    tete.add(o, i, p, s, h);
    iris.push(i); halos.push(h);
    sourcils.push({ m: s, k, y: s.position.y, rz: s.rotation.z }); paupieres.push({ m: p, k, y: p.position.y });
  }
  const bouche = boite(0.036, 0.006, 0.01, new THREE.MeshStandardMaterial({ color: '#2a0e0c', roughness: 0.6 }));
  bouche.position.set(0, -0.062, 0.1);
  // Les dents, qu'on voit quand il crie ou serre la mâchoire.
  const dents = boite(0.03, 0.005, 0.006, new THREE.MeshStandardMaterial({ color: '#efe8dc', roughness: 0.4 }));
  dents.position.set(0, -0.0595, 0.1035); dents.visible = false;
  tete.add(bouche, dents);

  // Les marques lumineuses du visage.
  const trait = (l, x, y, z, rz, ep = 0.005) => { const b = boite(l, ep, 0.004, glow); b.position.set(x, y, z); b.rotation.z = rz; tete.add(b); };
  if (D.marques.includes('visage')) { // un éclair qui fend l'œil gauche
    trait(0.04, 0.045, 0.06, 0.092, 1.2); trait(0.035, 0.035, 0.018, 0.1, -0.9); trait(0.05, 0.048, -0.02, 0.095, 1.1);
  }
  if (D.marques.includes('joues')) for (const k of [-1, 1]) { trait(0.035, k * 0.055, -0.02, 0.09, k * 0.5); trait(0.025, k * 0.06, -0.04, 0.086, k * 0.5); }
  if (D.marques.includes('front')) { const l = boite(0.018, 0.018, 0.004, glow); l.rotation.z = Math.PI / 4; l.position.set(0, 0.065, 0.098); tete.add(l); }

  // La coiffure.
  const calotte = (r = 0.114, ouv = 0.56) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, Math.PI * ouv), cheveux);
    m.rotation.x = -0.3; m.position.set(0, 0.014, -0.01); m.scale.set(0.93 * f, 1, 1.04);
    return m;
  };
  const meche = (r, h, pos, dir) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), cheveux); m.position.copy(pos); pointer(m, dir); tete.add(m); return m; };
  const type = D.cheveux;
  if (type === 'crane') {
    const ras = calotte(0.108, 0.55); ras.material = cheveux.clone(); ras.material.color.lerp(new THREE.Color(c.peau), 0.45); tete.add(ras);
    const chignon = boule(0.03, cheveux); chignon.position.set(0, 0.11, -0.06); tete.add(chignon);
  } else tete.add(calotte());
  if (type === 'pics') {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, e = 0.35 + (i % 3) * 0.2;
      const d = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e) - 0.35).normalize();
      meche(0.03, 0.1 + (i % 4) * 0.025, d.clone().multiplyScalar(0.095).add(V(0, 0.02, 0)), d.clone().add(V(0, 0.75, -0.55)));
    }
    for (const x of [-0.04, 0, 0.04]) meche(0.018, 0.08, V(x, 0.07, 0.085), V(x * 3, -1, 0.5));
  } else if (type === 'meches') {
    for (let i = 0; i < 6; i++) meche(0.026, 0.11, V(-0.06 + i * 0.024, 0.045, 0.088), V(0.25 - i * 0.12, -1, 0.7));
    for (let i = 0; i < 8; i++) { const a = Math.PI * (0.6 + i * 0.1); meche(0.03, 0.09, V(Math.sin(a) * 0.09, 0.05, Math.cos(a) * 0.09), V(Math.sin(a) * 0.6, -1, Math.cos(a) * 0.6 - 0.2)); }
  } else if (type === 'long' || type === 'tresse') {
    for (let i = 0; i < 5; i++) meche(0.022, 0.1, V(-0.05 + i * 0.025, 0.075, 0.082), V(i < 2 ? 0.4 : -0.4, -1, 0.35));
    if (type === 'long') {
      const L = 0.5;
      const rideau = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.15, L, 18, 4, true, Math.PI / 2 + 0.15, Math.PI - 0.3), cheveux);
      rideau.material = cheveux.clone(); rideau.material.side = THREE.DoubleSide;
      rideau.position.set(0, 0.04 - L / 2, -0.02);
      tete.add(rideau);
      for (const k of [-1, 1]) { const m = boite(0.02, 0.28, 0.035, cheveux); m.position.set(k * 0.092, -0.08, 0.04); m.rotation.z = k * 0.08; tete.add(m); }
    } else {
      for (let i = 0; i < 9; i++) { const b = boule(0.032 - i * 0.002, cheveux, 1, 1.35, 1); b.position.set(Math.sin(i * 1.6) * 0.008, -0.03 - i * 0.055, -0.11 - i * 0.012); tete.add(b); }
      const lien = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.007, 6, 14), metal(c.accent, c.accent)); lien.rotation.x = Math.PI / 2; lien.position.set(0, -0.5, -0.215); tete.add(lien);
    }
  } else if (type === 'plaque') {
    for (let i = 0; i < 7; i++) meche(0.028, 0.12, V(-0.06 + i * 0.02, 0.06, -0.02 - Math.abs(i - 3) * 0.01), V(0, 0.15, -1));
  }
  if (D.barbe) {
    const barbe = boule(0.075, cheveux, 1.05, 0.75, 0.9); barbe.position.set(0, -0.095, 0.035); tete.add(barbe);
    const moustache = boite(0.05, 0.012, 0.015, cheveux); moustache.position.set(0, -0.045, 0.104); tete.add(moustache);
  }

  // L'accessoire.
  let orbite = null;
  const brille = (coul, o = 0.8) => new THREE.MeshStandardMaterial({ color: coul, emissive: coul, emissiveIntensity: o, roughness: 0.15, metalness: 0.3 });
  if (D.tete === 'diademe') {
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.006, 6, 30), metal('#dfefff', '#bff3ff')); cercle.rotation.x = Math.PI / 2 - 0.25; cercle.position.y = 0.06; tete.add(cercle);
    for (let i = -2; i <= 2; i++) {
      const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.018 + (2 - Math.abs(i)) * 0.01), brille(c.accent, 0.9));
      p.scale.y = 2.4; p.position.set(Math.sin(i * 0.4) * 0.105, 0.09 + (2 - Math.abs(i)) * 0.018, Math.cos(i * 0.4) * 0.1); p.rotation.x = -0.3;
      tete.add(p);
    }
  } else if (D.tete === 'bandeau') {
    const tour = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.011, 8, 30), metal('#9a6a24', c.accent)); tour.rotation.x = Math.PI / 2 - 0.15; tour.position.y = 0.035; tete.add(tour);
    const gong = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 20), brille(c.accent, 0.7)); gong.rotation.x = Math.PI / 2; gong.position.set(0, 0.05, 0.11); tete.add(gong);
    for (const s of [-1, 1]) { const pan = boite(0.022, 0.2, 0.004, tissu(c.accent)); pan.geometry.translate(0, -0.1, 0); pan.position.set(s * 0.025, 0.03, -0.11); pan.rotation.set(0.6, 0, s * 0.2); pan.name = 'pan'; tete.add(pan); }
  } else if (D.tete === 'couronne') {
    orbite = new THREE.Group();
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.018 + (i % 3) * 0.006, 0), brille(c.accent)); p.position.set(Math.cos(a) * 0.19, 0.1 + Math.sin(a * 2) * 0.025, Math.sin(a) * 0.19); orbite.add(p); }
    tete.add(orbite);
  } else if (D.tete === 'prisme') {
    const verre = new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.5, roughness: 0.05, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 4; i++) { const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), verre); cr.scale.set(0.6, 3 - i * 0.5, 0.6); cr.position.set(0.1, 0.03 + i * 0.012, -0.03 - i * 0.03); cr.rotation.set(-0.8, 0, -0.4); tete.add(cr); }
    const monocle = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 6, 18), metal('#c9d4dc', c.accent)); monocle.position.set(-0.038, 0.011, 0.1); tete.add(monocle);
  } else if (D.tete === 'anneaux') {
    // Des anneaux de lumière autour des yeux, et un halo plat qui tourne au-dessus de la tête.
    for (const k of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0025, 6, 24), lumiere(c.accent)); a.position.set(k * 0.038, 0.011, 0.099); tete.add(a); }
    orbite = new THREE.Group();
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.004, 6, 48), lumiere(c.accent));
    halo.rotation.x = Math.PI / 2; orbite.add(halo);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), lumiere('#ffffff')); const a = (i / 3) * Math.PI * 2; b.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17); orbite.add(b); }
    orbite.position.y = 0.17; orbite.rotation.z = 0.25;
    tete.add(orbite);
  } else if (D.tete === 'ronces') {
    // Une couronne de ronces, une rose ouverte sur le côté.
    const bois = new THREE.MeshStandardMaterial({ color: '#2a3a18', roughness: 0.8 });
    const tour = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.008, 6, 30), bois); tour.rotation.x = Math.PI / 2 - 0.2; tour.position.y = 0.05; tete.add(tour);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const ep = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.035, 4), bois); ep.position.set(Math.cos(a) * 0.114, 0.05 + Math.sin(a) * 0.022, Math.sin(a) * 0.114); ep.rotation.z = -Math.cos(a) * 1.2; ep.rotation.x = Math.sin(a) * 1.2; tete.add(ep); }
    const rose = new THREE.Group(); rose.position.set(0.1, 0.06, 0.05);
    for (let i = 0; i < 5; i++) { const pe = boule(0.02, brille(c.accent, 0.5), 1, 0.5, 1.3); const a = (i / 5) * Math.PI * 2; pe.position.set(Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014); pe.rotation.y = -a; rose.add(pe); }
    rose.add(boule(0.012, brille('#ffd0e0', 0.9))); tete.add(rose);
  } else if (D.tete === 'sablier') {
    // Un petit sablier de lumière qui tourne au-dessus de la tête.
    orbite = new THREE.Group();
    const or = metal('#c8a050', c.accent);
    for (const y of [-0.04, 0.04]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 16), or); d.position.y = y; orbite.add(d); }
    const verreS = new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: c.accent, emissiveIntensity: 0.6, transparent: true, opacity: 0.6, roughness: 0.05 });
    for (const k of [-1, 1]) { const cn = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.038, 14), verreS); cn.rotation.x = k > 0 ? Math.PI : 0; cn.position.y = k * 0.019; orbite.add(cn); }
    orbite.position.set(0, 0.2, -0.02); orbite.rotation.z = 0.3;
    tete.add(orbite);
    const monocle = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 6, 18), or); monocle.position.set(0.038, 0.011, 0.1); tete.add(monocle);
  } else if (D.tete === 'oreilles') {
    // Deux oreilles de loup sur la tête, un croissant de lune au front.
    for (const k of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 4), new THREE.MeshStandardMaterial({ color: c.cheveux, roughness: 0.9 })); o.position.set(k * 0.065, 0.12, -0.01); o.rotation.set(-0.15, 0, -k * 0.3); tete.add(o);
      const in_ = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), new THREE.MeshStandardMaterial({ color: '#c89090', roughness: 0.9 })); in_.position.set(k * 0.065, 0.115, 0.004); in_.rotation.set(-0.15, 0, -k * 0.3); tete.add(in_);
    }
    const lune = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 16, Math.PI * 1.2), lumiere(c.accent)); lune.position.set(0, 0.06, 0.104); lune.rotation.z = -0.6; tete.add(lune);
  } else if (D.tete === 'soleil') {
    // Un disque de rayons dorés derrière la tête, qui tourne lentement.
    orbite = new THREE.Group();
    orbite.add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 6, 40), lumiere(c.accent)));
    for (let i = 0; i < 12; i++) { const r = boite(0.008, 0.06 + (i % 2) * 0.03, 0.004, lumiere(i % 2 ? '#fff4c0' : c.accent)); const a = (i / 12) * Math.PI * 2; r.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0); r.rotation.z = a - Math.PI / 2; orbite.add(r); }
    orbite.position.set(0, 0.05, -0.12);
    tete.add(orbite);
  } else if (D.tete === 'plume') {
    // Un bandeau et une grande plume qui flotte au vent.
    const tour = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 30), tissu(c.accent)); tour.rotation.x = Math.PI / 2 - 0.15; tour.position.y = 0.04; tete.add(tour);
    const plume = boule(0.03, brille('#ffffff', 0.3), 0.35, 2.6, 0.12); plume.position.set(0.1, 0.1, -0.05); plume.rotation.z = -0.5; plume.name = 'pan'; tete.add(plume);
  } else if (D.tete === 'fiole') {
    // Des fioles de poison en boucles d'oreilles, une épingle verte dans la tresse.
    for (const k of [-1, 1]) { const f = new THREE.Group(); f.add(boule(0.012, brille(c.accent, 0.8))); const col = boite(0.005, 0.012, 0.005, metal('#8a8a8a')); col.position.y = 0.014; f.add(col); f.position.set(k * 0.105, -0.045, 0); tete.add(f); }
    const ep = boite(0.006, 0.006, 0.09, metal('#c8c8c8', c.accent)); ep.position.set(0.04, 0.08, -0.07); ep.rotation.x = 0.6; tete.add(ep);
  } else if (D.tete === 'coquille') {
    // Un diadème de coquillages et de corail.
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.007, 6, 30), metal('#c8b8a0', c.accent)); cercle.rotation.x = Math.PI / 2 - 0.2; cercle.position.y = 0.05; tete.add(cercle);
    for (let i = -1; i <= 1; i++) { const co = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.03, 8), new THREE.MeshStandardMaterial({ color: '#f4e0d0', roughness: 0.4 })); co.position.set(Math.sin(i * 0.5) * 0.105, 0.085, Math.cos(i * 0.5) * 0.1); co.rotation.x = -0.4; tete.add(co); }
    const perle = boule(0.012, brille(c.accent, 0.7)); perle.position.set(0, 0.06, 0.112); tete.add(perle);
  } else if (D.tete === 'voilette') {
    // Une voilette noire sur les yeux, une lune noire au front.
    const voile = new THREE.Mesh(new THREE.SphereGeometry(0.104, 18, 8, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.32, Math.PI * 0.2), new THREE.MeshStandardMaterial({ color: '#08060c', roughness: 0.6, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    voile.position.y = 0.005; tete.add(voile);
    const lune = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 16, Math.PI * 1.3), lumiere(c.accent)); lune.position.set(0, 0.07, 0.1); lune.rotation.z = 0.8; tete.add(lune);
  } else if (D.tete === 'fer') {
    // Des lunettes de forgeron sur le front, aux verres rouge et bleu.
    const bande = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 30), cuir('#2a1a10')); bande.rotation.x = Math.PI / 2 - 0.1; bande.position.y = 0.05; tete.add(bande);
    [['#ff4a3a', -1], ['#4a8aff', 1]].forEach(([coul, k]) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 16), metal('#6a6a70')); v.rotation.x = Math.PI / 2 - 0.3; v.position.set(k * 0.035, 0.065, 0.1); tete.add(v); const g = new THREE.Mesh(new THREE.CircleGeometry(0.017, 16), lumiere(coul)); g.position.set(k * 0.035, 0.068, 0.111); g.rotation.x = -0.3; tete.add(g); });
  } else if (D.tete === 'nuage') {
    // Un petit nuage qui flotte au-dessus de la tête, et des étoiles autour.
    orbite = new THREE.Group();
    for (let i = 0; i < 5; i++) { const b = boule(0.03 + (i % 2) * 0.01, brille('#f4ecff', 0.35)); b.position.set((i - 2) * 0.03, Math.sin(i) * 0.01, 0); orbite.add(b); }
    for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.01), lumiere(c.accent)); const a = (i / 3) * Math.PI * 2; e.position.set(Math.cos(a) * 0.1, 0.03, Math.sin(a) * 0.1); orbite.add(e); }
    orbite.position.set(0, 0.22, -0.02);
    tete.add(orbite);
  } else if (D.tete === 'ruche') {
    // Des épingles en abeilles dans la tresse, une goutte de miel au front.
    for (let i = 0; i < 3; i++) { const ab = new THREE.Group(); ab.add(boule(0.012, new THREE.MeshStandardMaterial({ color: '#2a1a08' }), 1, 1, 1.5)); const r = boule(0.0125, brille(c.accent, 0.6), 1, 1, 0.5); ab.add(r); const a = 0.6 + i * 0.5; ab.position.set(Math.cos(a) * 0.1, 0.06 + i * 0.015, -Math.sin(a) * 0.08); tete.add(ab); }
    const goutte = boule(0.012, brille(c.accent, 0.9), 1, 1.4, 1); goutte.position.set(0, 0.06, 0.105); tete.add(goutte);
  } else if (D.tete === 'bec') {
    // Une couronne de plumes noires, deux plumes violettes qui brillent.
    for (let i = 0; i < 9; i++) { const a = -0.9 + (i / 8) * 1.8; const p = boule(0.02, i % 4 === 0 ? brille(c.accent, 0.6) : new THREE.MeshStandardMaterial({ color: '#0a0a10', roughness: 0.5 }), 0.4, 2.2, 0.15); p.position.set(Math.sin(a) * 0.1, 0.1, -Math.cos(a) * 0.09); p.rotation.set(-0.5, a, 0); tete.add(p); }
  } else if (D.tete === 'pli') {
    // Une grue de papier posée dans le chignon.
    const grue = new THREE.Group();
    const papier = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.7, side: THREE.DoubleSide, flatShading: true });
    const corps = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), papier); corps.scale.set(0.6, 0.6, 1.6); grue.add(corps);
    for (const k of [-1, 1]) { const aile = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 3), papier); aile.rotation.z = k * 1.2; aile.position.x = k * 0.035; grue.add(aile); }
    const cou = boite(0.006, 0.05, 0.006, papier); cou.position.set(0, 0.025, 0.035); cou.rotation.x = -0.6; grue.add(cou);
    grue.position.set(0.04, 0.12, -0.05); grue.rotation.y = 0.6; tete.add(grue);
    const sceau = boule(0.01, lumiere(c.accent)); sceau.position.set(0, 0.06, 0.106); tete.add(sceau);
  } else if (D.tete === 'cadenas') {
    // Une chaîne autour du cou, un cadenas qui pend sur la poitrine.
    const or = metal('#b8904a', c.accent);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const ma = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.004, 4, 10), or); ma.position.set(Math.cos(a) * 0.1, -0.15 + Math.sin(a) * 0.01, Math.sin(a) * 0.085); ma.rotation.y = -a + (i % 2) * Math.PI / 2; tete.add(ma); }
    const cad = boite(0.035, 0.03, 0.012, or); cad.position.set(0, -0.2, 0.1); tete.add(cad);
    const anse = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 4, 12, Math.PI), or); anse.position.set(0, -0.185, 0.1); tete.add(anse);
  } else if (D.tete === 'champignon') {
    // Un chapeau de champignon tacheté, qui luit dans le noir.
    const chap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c84a3a', roughness: 0.6, emissive: '#3a0a08', emissiveIntensity: 0.4 }));
    chap.scale.y = 0.55; chap.position.y = 0.065; tete.add(chap);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const t = boule(0.014, lumiere(c.accent), 1, 0.4, 1); t.position.set(Math.cos(a) * 0.1, 0.11, Math.sin(a) * 0.1); tete.add(t); }
  } else if (D.tete === 'haut-de-forme') {
    // Un haut-de-forme, une carte glissée dans le ruban.
    const noir = new THREE.MeshStandardMaterial({ color: '#141014', roughness: 0.5 });
    const bord = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.008, 24), noir); bord.position.y = 0.075; tete.add(bord);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 24), noir); cyl.position.y = 0.155; tete.add(cyl);
    const ruban = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.025, 24, 1, true), tissu(c.accent)); ruban.position.y = 0.095; tete.add(ruban);
    const carte = boite(0.03, 0.045, 0.002, new THREE.MeshStandardMaterial({ color: '#fff8f0' })); carte.position.set(0.07, 0.12, 0.07); carte.rotation.set(0, 0.8, 0.3); tete.add(carte);
  } else if (D.tete === 'lanterne') {
    // Un feu follet qui flotte près de la tête, dans une petite lanterne.
    orbite = new THREE.Group();
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 6, 1, true), new THREE.MeshStandardMaterial({ color: '#2a3a4a', metalness: 0.6, roughness: 0.4, wireframe: true }));
    const feu = boule(0.02, lumiere(c.accent));
    orbite.add(cage, feu);
    orbite.position.set(0.18, 0.12, 0);
    tete.add(orbite);
  } else if (D.tete === 'pipe') {
    // Une longue pipe au coin des lèvres, la braise allumée.
    const bois = new THREE.MeshStandardMaterial({ color: '#4a2a1a', roughness: 0.6 });
    const tuyau = boite(0.006, 0.006, 0.09, bois); tuyau.position.set(0.03, -0.065, 0.14); tuyau.rotation.y = 0.4; tete.add(tuyau);
    const fourneau = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.01, 0.028, 10), bois); fourneau.position.set(0.05, -0.055, 0.18); tete.add(fourneau);
    const braise = boule(0.009, lumiere(c.accent)); braise.position.set(0.05, -0.04, 0.18); tete.add(braise);
  } else if (D.tete === 'baguette') {
    // Des notes de lumière qui tournent autour de la tête.
    orbite = new THREE.Group();
    for (let i = 0; i < 4; i++) { const n = new THREE.Group(); n.add(boule(0.012, lumiere(c.accent), 1.3, 1, 0.6)); const q = boite(0.003, 0.035, 0.003, lumiere(c.accent)); q.position.set(0.012, 0.018, 0); n.add(q); const a = (i / 4) * Math.PI * 2; n.position.set(Math.cos(a) * 0.17, Math.sin(a * 2) * 0.02, Math.sin(a) * 0.17); orbite.add(n); }
    orbite.position.y = 0.12;
    tete.add(orbite);
  } else if (D.tete === 'fuseau') {
    // Un fuseau d'argent piqué dans les cheveux, et des fils de soie qui tournent autour de la tête.
    const ep = boite(0.006, 0.006, 0.12, metal('#d8d8e0', c.accent)); ep.position.set(0.05, 0.1, -0.07); ep.rotation.set(0.6, 0, 0.4); tete.add(ep);
    orbite = new THREE.Group();
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.16 + i * 0.02, 0.0018, 4, 48), lumiere(c.accent)); f.rotation.set(Math.PI / 2 + (i - 1) * 0.35, i * 0.6, 0); orbite.add(f); }
    orbite.position.y = 0.04;
    tete.add(orbite);
  } else if (D.tete === 'rouage') {
    // Une loupe d'horloger sur l'œil, et un engrenage qui tourne au-dessus de la tête.
    const cuivre = metal('#b8864a', c.accent);
    const loupe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.03, 14), cuivre); loupe.rotation.x = Math.PI / 2; loupe.position.set(0.035, 0.02, 0.112); tete.add(loupe);
    const verre = new THREE.Mesh(new THREE.CircleGeometry(0.019, 14), lumiere(c.accent)); verre.position.set(0.035, 0.02, 0.128); tete.add(verre);
    orbite = new THREE.Group();
    const roue = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 24), cuivre); orbite.add(roue);
    for (let i = 0; i < 10; i++) { const d = boite(0.018, 0.02, 0.016, cuivre); const a = (i / 10) * Math.PI * 2; d.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0); d.rotation.z = a; orbite.add(d); }
    orbite.position.set(0, 0.2, -0.04);
    tete.add(orbite);
  } else if (D.tete === 'cristal') {
    // Une couronne de cristaux de sel, une goutte bleue au front.
    const sel = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0.1, emissive: '#a8d8f0', emissiveIntensity: 0.25, flatShading: true });
    for (let i = 0; i < 7; i++) { const a = -1.2 + (i / 6) * 2.4; const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.022 + (i % 2) * 0.012), sel); k.scale.y = 1.8; k.position.set(Math.sin(a) * 0.1, 0.1 + (i % 2) * 0.02, -Math.cos(a) * 0.06 + 0.02); tete.add(k); }
    const g = boule(0.01, lumiere(c.accent), 1, 1.4, 1); g.position.set(0, 0.06, 0.106); tete.add(g);
  } else if (D.tete === 'alambic') {
    // Trois gouttes de vif-argent qui tournent autour de la tête, et une fiole à la tempe.
    orbite = new THREE.Group();
    const argent = new THREE.MeshStandardMaterial({ color: '#e8eef8', metalness: 1, roughness: 0.05 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const g = boule(0.022 - i * 0.004, argent); g.position.set(Math.cos(a) * 0.17, Math.sin(a * 2) * 0.03, Math.sin(a) * 0.17); orbite.add(g); }
    orbite.position.y = 0.06;
    tete.add(orbite);
    const fiole = boule(0.014, brille(c.accent, 0.6), 1, 1.3, 1); fiole.position.set(-0.1, 0.03, 0.02); tete.add(fiole);
  } else if (D.tete === 'fissure') {
    // Un anneau noir derrière la tête, comme un trou dans le monde, et une fêlure noire au front.
    const noir = new THREE.MeshBasicMaterial({ color: '#000000' });
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 48), noir); anneau.position.set(0, 0.08, -0.14); tete.add(anneau);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.214, 0.235, 48), lumiere('#ffffff')); halo.position.set(0, 0.08, -0.141); tete.add(halo);
    for (let i = 0; i < 3; i++) { const f = boite(0.004, 0.035 - i * 0.008, 0.002, noir); f.position.set((i - 1) * 0.012, 0.075 + (i % 2) * 0.01, 0.106); f.rotation.z = (i - 1) * 0.5; tete.add(f); }
  } else if (D.tete === 'masque') {
    const masque = new THREE.Mesh(new THREE.SphereGeometry(0.098, 18, 10, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.55, Math.PI * 0.3), new THREE.MeshStandardMaterial({ color: '#0d0814', roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }));
    masque.scale.set(1.05, 1.1, 1.12); masque.position.set(0, -0.01, 0.006); tete.add(masque);
    const fente = boite(0.07, 0.004, 0.004, glow); fente.position.set(0, -0.05, 0.11); tete.add(fente);
  } else if (D.tete === 'cornes') {
    // Le démon du Cinéma : deux grandes cornes noires recourbées vers l'arrière, à la pointe rougeoyante.
    const os = new THREE.MeshStandardMaterial({ color: '#1a1210', roughness: 0.5, metalness: 0.2, emissive: '#3a0a02', emissiveIntensity: 0.6 });
    for (const k of [-1, 1]) {
      const base = new THREE.Group(); base.position.set(k * 0.07, 0.085, 0.01); base.rotation.set(-0.5, 0, k * -0.55); tete.add(base);
      let h = 0;
      for (let i = 0; i < 4; i++) {
        const r = 0.032 * (1 - i * 0.22), l = 0.07;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r, l, 8), i === 3 ? lumiere('#ff5a1a') : os);
        seg.position.set(0, h + l / 2, -i * i * 0.012); seg.rotation.x = -i * 0.32; base.add(seg); h += l * 0.92;
      }
    }
  }
  if (D.col === 'capuche' && D.capucheHaute) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 14, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0, Math.PI * 0.72), tissu(D.manteau, { side: THREE.DoubleSide }));
    cap.position.set(0, 0.0, -0.012); cap.scale.set(0.95, 1.05, 1.05); tete.add(cap);
  }
  return { tete, iris, halos, orbite, sourcils, paupieres, bouche, dents, pans: tete.children.filter((o) => o.name === 'pan') };
}

/* ---------------- L'aura de flammes ---------------- */

function auraFlammes(couleur) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, force: { value: 0 }, couleur: { value: new THREE.Color(couleur) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform float t; uniform float force; uniform vec3 couleur; varying vec2 vUv;',
      'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }',
      'void main(){',
      '  vec2 p = vec2(vUv.x * 14.0, vUv.y * 3.0 - t * 2.4);',
      '  float f = n(p) * 0.6 + n(p * 2.3 + 7.0) * 0.4;',
      '  float langue = smoothstep(vUv.y * 1.15, vUv.y * 1.15 + 0.35, f);',
      '  float a = langue * (1.0 - vUv.y) * force;',
      '  vec3 col = mix(couleur, vec3(1.0), langue * (1.0 - vUv.y) * 0.3);',
      '  gl_FragColor = vec4(col * 1.15, a * 0.7);',
      '}',
    ].join('\n'),
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 2.3, 32, 1, true), mat);
  m.position.y = 1.1;
  m.renderOrder = 5;
  return m;
}

/* ---------------- Le sorcier ---------------- */

export function creerSorcier3d(s) {
  const c = s.couleurs;
  const D = { ...DESSIN_DEFAUT, ...(DESSINS[s.id] || {}), ...(s.dessin || {}) };
  const w = D.carrure, ep = D.f ? 0.86 * w : w; // largeur des épaules
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  const gabarit = new THREE.Group();
  gabarit.scale.setScalar(D.taille);
  racine.add(corps);
  corps.add(gabarit);

  const peau = peauMat(c.peau);
  const cheveux = new THREE.MeshPhysicalMaterial({ color: c.cheveux, roughness: 0.45, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color(c.cheveux).lerp(new THREE.Color('#ffffff'), 0.5) });
  const manteau = tissu(D.manteau), chemise = tissu(D.chemise), pantalon = tissu(D.pantalon), bottes = cuir(D.bottes);
  const bord = new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.55, roughness: 0.4 });
  const glow = lumiere(c.accent);
  const manches = D.tenue === 'gilet' ? peau : D.tenue === 'cape' ? chemise : manteau;
  const avantBrasMat = D.tenue === 'gi' ? peau : manches;

  /* Le bassin et les jambes. */
  const bassin = new THREE.Group();
  bassin.position.y = 0.95;
  gabarit.add(bassin);
  const hanches = boule(0.13, pantalon, 1.22 * (D.f ? 1.08 : 1) * w, 0.75, 0.85);
  hanches.position.y = 0.02;
  bassin.add(hanches);
  const ceinture = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 30), D.tenue === 'gi' ? tissu(c.accent) : cuir('#1a1210'));
  ceinture.rotation.x = Math.PI / 2; ceinture.scale.set(1.08 * w, 0.85, 1); ceinture.position.y = 0.07;
  const boucle = boite(0.05, 0.04, 0.012, metal('#b8b0a0', c.accent)); boucle.position.set(0, 0.07, 0.13);
  bassin.add(ceinture, boucle);
  const jambes = [];
  for (const k of [-1, 1]) {
    const hanche = new THREE.Group(); hanche.position.set(k * 0.095 * w, 0, 0);
    const cuisse = membre(0.078 * w, 0.056, 0.45, pantalon);
    const genou = new THREE.Group(); genou.position.y = -0.45;
    const rotule = boule(0.055, pantalon); rotule.position.z = 0.005;
    const tibia = membre(0.054, 0.042, 0.43, pantalon);
    const tige = membre(0.06, 0.05, 0.27, bottes); tige.position.y = -0.16;
    const revers = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 6, 18), bottes); revers.rotation.x = Math.PI / 2; revers.position.y = -0.16;
    const cheville = new THREE.Group(); cheville.position.y = -0.43;
    const pied = boite(0.092, 0.07, 0.25, bottes); pied.position.set(0, -0.022, 0.055);
    const bout = boule(0.046, bottes, 1, 0.75, 1); bout.position.set(0, -0.03, 0.17);
    const semelle = boite(0.096, 0.016, 0.27, cuir('#0c0a09')); semelle.position.set(0, -0.06, 0.06);
    cheville.add(pied, bout, semelle);
    genou.add(rotule, tibia, tige, revers, cheville);
    hanche.add(cuisse, genou);
    bassin.add(hanche);
    jambes.push({ hanche, genou, cheville, rx: 0, gx: 0 });
  }

  /* Le torse. */
  const torse = new THREE.Group(); torse.position.y = 0.06;
  bassin.add(torse);
  const habit = D.tenue === 'gilet' ? peau : chemise;
  const ventre = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.12, 4, 16), habit);
  ventre.scale.set(1.12 * w, 1, 0.8); ventre.position.y = 0.13;
  const poitrine = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.1, 4, 18), habit);
  poitrine.scale.set(1.32 * ep, 1, 0.78); poitrine.position.y = 0.32;
  torse.add(ventre, poitrine);
  // Le manteau sur le torse, ouvert devant (ou le gilet, le gi, le kimono).
  if (D.tenue !== 'cape') {
    // Un tour (lathe) qui suit le torse, ouvert devant (phi = 0 regarde +z).
    const ouvert = D.tenue === 'gilet' ? 0.75 : D.tenue === 'gi' ? 0.42 : 0.5;
    const profil = [[0.135, -0.01], [0.128, 0.08], [0.137, 0.2], [0.148, 0.32], [0.143, 0.4], [0.115, 0.47], [0.07, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
    const dessus = new THREE.Mesh(new THREE.LatheGeometry(profil, 26, ouvert, Math.PI * 2 - ouvert * 2), manteau.clone());
    dessus.material.side = THREE.DoubleSide;
    dessus.scale.set(1.3 * ep, 1, 0.82);
    torse.add(dessus);
    // Les revers lumineux qui bordent l'ouverture.
    for (const k of [-1, 1]) {
      const r = boite(0.012, 0.4, 0.008, bord);
      r.position.set(k * Math.sin(ouvert) * 0.142 * 1.3 * ep, 0.23, Math.cos(ouvert) * 0.142 * 0.82 + 0.004);
      r.rotation.z = -k * 0.08;
      torse.add(r);
    }
  }
  if (D.tenue === 'gi') { const sash = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 28), tissu(c.accent)); sash.rotation.x = Math.PI / 2; sash.scale.set(1.12 * w, 0.85, 1); sash.position.y = 0.04; torse.add(sash); }
  if (D.marques.includes('torse')) for (let i = 0; i < 3; i++) { const t = boite(0.008, 0.12 - i * 0.025, 0.004, glow); t.position.set(-0.05 + i * 0.05, 0.33, 0.112); t.rotation.z = (i - 1) * 0.3; torse.add(t); }
  // Le cou, le col.
  const cou = membre(0.048, 0.055, 0.12, peau); cou.position.y = 0.57; torse.add(cou);
  if (D.col === 'haut') {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.09, 0.1, 22, 1, true, 0.6, Math.PI * 2 - 1.2), manteau.clone());
    col.material.side = THREE.DoubleSide; col.position.y = 0.5; col.scale.set(1.15 * ep, 1, 1.05); torse.add(col);
  } else if (D.col === 'fourrure') {
    const four = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.055, 10, 26), new THREE.MeshPhysicalMaterial({ color: '#eef6fa', roughness: 1, sheen: 1, sheenRoughness: 1, sheenColor: new THREE.Color('#ffffff') }));
    four.rotation.x = Math.PI / 2; four.scale.set(1.2 * ep, 1, 0.9); four.position.y = 0.47; torse.add(four);
  } else if (D.col === 'capuche' && !D.capucheHaute) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), manteau.clone());
    cap.material.side = THREE.DoubleSide; cap.rotation.x = -2.2; cap.scale.set(1.1 * ep, 0.8, 0.7); cap.position.set(0, 0.5, -0.1); torse.add(cap);
  }
  // Les épaulettes.
  for (const k of D.epaulette || []) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), metal(D.tenue === 'long' && s.id === 'aldric' ? '#a9c8c4' : '#3a3836', c.accent));
    e.scale.set(1.15, 0.9, 1.1); e.position.set(k * 0.2 * ep, 0.45, 0); e.rotation.z = -k * 0.35;
    torse.add(e);
    if (s.id === 'aldric') { const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), new THREE.MeshStandardMaterial({ color: c.accent, emissive: c.accent, emissiveIntensity: 0.7, roughness: 0.05, transparent: true, opacity: 0.9 })); cr.scale.y = 2.5; cr.position.set(k * 0.24 * ep, 0.52, -0.02); cr.rotation.z = -k * 0.5; torse.add(cr); }
  }

  /* La tête. */
  const T = construireTete(D, c, { peau, cheveux, glow });
  const tete = T.tete;
  tete.position.y = 0.63;
  torse.add(tete);

  /* Les bras. */
  const bras = [];
  for (const k of [-1, 1]) {
    const epaule = new THREE.Group(); epaule.position.set(k * 0.205 * ep, 0.44, 0);
    const delto = boule(0.058 * Math.max(1, w * 0.9), manches); delto.position.y = -0.01;
    const haut = membre(0.058 * Math.max(1, w * 0.9), 0.046, 0.29, manches);
    const coude = new THREE.Group(); coude.position.y = -0.29;
    const avant = membre(0.047, 0.036, 0.26, avantBrasMat);
    coude.add(avant);
    // Manches de kimono : une grande manche évasée qui pend sous l'avant-bras.
    if (D.tenue === 'kimono') {
      const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 0.24, 18, 1, true), manteau.clone());
      manche.material.side = THREE.DoubleSide; manche.position.set(0, -0.12, -0.02); manche.rotation.x = 0.25; coude.add(manche);
    } else if (D.tenue === 'long' || D.tenue === 'cape') {
      const poignet = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.01, 6, 18), D.tenue === 'long' ? bord : manteau);
      poignet.rotation.x = Math.PI / 2; poignet.position.y = -0.2; coude.add(poignet);
    }
    if (D.gants === 'gantelets' || D.gants === 'pierre') {
      const g = membre(0.054, 0.045, 0.16, D.gants === 'pierre' ? new THREE.MeshStandardMaterial({ color: '#6b6150', roughness: 0.95, flatShading: true }) : metal('#2e2a28', c.accent));
      g.position.y = -0.1; coude.add(g);
      for (let i = 0; i < 2; i++) { const l = boite(0.006, 0.12, 0.004, glow); l.position.set((i - 0.5) * 0.03, -0.17, 0.05); coude.add(l); }
    } else if (D.gants === 'glaise') {
      // La glaise qui couvre l'avant-bras et la main, craquelée de lumière.
      const g = membre(0.056, 0.05, 0.2, new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.95 }));
      g.position.y = -0.06; coude.add(g);
      for (let i = 0; i < 3; i++) { const l = boite(0.005, 0.06, 0.004, glow); l.position.set((i - 1) * 0.022, -0.1 - (i % 2) * 0.05, 0.053); l.rotation.z = (i - 1) * 0.6; coude.add(l); }
    } else if (D.gants === 'bandes') {
      for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.044 - i * 0.002, 0.008, 5, 16), tissu('#e6dccb')); b.rotation.set(Math.PI / 2 + (i % 2 ? 0.2 : -0.2), 0, 0); b.position.y = -0.1 - i * 0.03; coude.add(b); }
    }
    if (D.marques.includes('bras')) {
      const surBras = D.tenue === 'gilet' ? haut : null;
      for (let i = 0; i < 3; i++) {
        const l = boite(0.006, 0.07, 0.004, glow);
        l.position.set(Math.sin(i * 2.1) * 0.03, -0.06 - i * 0.05, 0.043); l.rotation.z = (i % 2 ? 0.5 : -0.5);
        if (D.tenue === 'gi' || D.tenue === 'kimono' || D.tenue === 'gilet') coude.add(l);
      }
      if (surBras) for (let i = 0; i < 3; i++) { const l = boite(0.006, 0.09, 0.004, glow); l.position.set(0, -0.08 - i * 0.07, 0.055); l.rotation.z = i % 2 ? 0.6 : -0.6; epaule.add(l); }
      if (D.tenue === 'long') { // des braises qui percent les gantelets
        const l = boite(0.03, 0.006, 0.004, glow); l.position.set(0, -0.05, 0.047); coude.add(l);
      }
    }
    // La main : paume, doigts repliés, pouce.
    const poignet = new THREE.Group(); poignet.position.y = -0.26;
    const mainMat = D.gants === 'gants' ? cuir('#15161a') : D.gants === 'gantelets' ? metal('#2e2a28', c.accent) : D.gants === 'glaise' ? new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.95 }) : peau;
    const paume = boite(0.072, 0.075, 0.03, mainMat); paume.position.y = -0.045;
    // Quatre doigts de deux phalanges (index près du pouce), et le pouce.
    const doigts = [];
    for (let i = 0; i < 4; i++) {
      const xo = -k * (0.026 - i * 0.0173), r = i === 3 ? 0.0075 : 0.0088;
      const [l1, l2] = LONG_DOIGTS[i];
      const f1 = new THREE.Group(); f1.position.set(xo, -0.079, 0.002);
      f1.add(membre(r, r * 0.92, l1, mainMat));
      const f2 = new THREE.Group(); f2.position.y = -l1 + r * 0.6;
      f2.add(membre(r * 0.9, r * 0.75, l2, mainMat));
      f1.add(f2); poignet.add(f1);
      doigts.push({ f1, f2, xo });
    }
    const p1 = new THREE.Group(); p1.position.set(-k * 0.034, -0.022, 0.012);
    p1.add(membre(0.012, 0.011, 0.032, mainMat));
    const p2 = new THREE.Group(); p2.position.y = -0.03; p2.add(membre(0.0105, 0.009, 0.028, mainMat)); p1.add(p2);
    const lueur = boule(0.1, new THREE.MeshBasicMaterial({ color: c.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    lueur.position.y = -0.07;
    poignet.add(paume, p1, lueur);
    coude.add(poignet);
    epaule.add(delto, haut, coude);
    torse.add(epaule);
    bras.push({ k, epaule, coude, poignet, doigts, pouce: [p1, p2], lueur, main: paume, rx: 0, rz: k * 0.12, cx: -0.3, mc: [0.7, 0.8, 0.8, 0.8, 0.8], ms: 0, mp: [0, 0, 0] });
  }

  /* Les pans du manteau (ou de la cape) qui flottent. */
  const pans = [];
  const ajouterPans = (parent, n, a0, a1, r, L, larg, y, matiere) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (n === 1 ? 0.5 : i / (n - 1));
      const pivot = new THREE.Group();
      pivot.position.set(Math.sin(a) * r * w, y, Math.cos(a) * r * 0.85);
      pivot.rotation.y = a;
      const pan = boite(larg, L, 0.012, matiere); pan.geometry.translate(0, -L / 2, 0);
      const ourlet = boite(larg, 0.018, 0.016, bord); ourlet.position.y = -L + 0.01;
      pivot.add(pan, ourlet);
      parent.add(pivot);
      pans.push({ pivot, a, x: 0, ph: i * 1.7 });
    }
  };
  if (D.tenue === 'long') ajouterPans(bassin, 9, 0.75, Math.PI * 2 - 0.75, 0.17, 0.78, 0.115, 0.08, manteau);
  else if (D.tenue === 'kimono') ajouterPans(bassin, 11, 0.45, Math.PI * 2 - 0.45, 0.17, 0.86, 0.1, 0.08, manteau);
  else if (D.tenue === 'gi') ajouterPans(bassin, 8, 0.5, Math.PI * 2 - 0.5, 0.165, 0.3, 0.11, 0.06, manteau);
  else if (D.tenue === 'gilet') ajouterPans(bassin, 7, 0.9, Math.PI * 2 - 0.9, 0.165, 0.34, 0.12, 0.08, manteau);
  else if (D.tenue === 'cape') {
    ajouterPans(torse, 7, Math.PI * 0.62, Math.PI * 1.38, 0.15, 1.3, 0.13, 0.47, manteau);
    const doublure = new THREE.MeshStandardMaterial({ color: '#06081a', emissive: c.accent, emissiveIntensity: 0.06, roughness: 0.6 });
    for (const p of pans) { const d = boite(0.12, 1.26, 0.004, doublure); d.geometry.translate(0, -0.63, 0); d.position.z = 0.009; p.pivot.add(d);
      for (let i = 0; i < 4; i++) { const e = boite(0.008, 0.008, 0.003, glow); e.position.set((Math.sin(i * 7.3 + p.a * 5) * 0.05), -0.15 - i * 0.28, 0.012); p.pivot.add(e); } }
    ajouterPans(bassin, 6, 0.6, Math.PI * 2 - 0.6, 0.16, 0.5, 0.12, 0.08, chemise);
  }

  /* L'aura, l'ombre, la lueur au sol, les étoiles du sonné, l'orbe d'Isaure. */
  const aura = auraFlammes(c.accent);
  racine.add(aura);
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02;
  const cercle = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 40), new THREE.MeshBasicMaterial({ color: c.accent, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cercle.rotation.x = -Math.PI / 2; cercle.position.y = 0.03;
  racine.add(ombre, cercle);
  const etoiles = new THREE.Group();
  for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffe08a })); e.position.set(Math.cos(i * 2.1) * 0.25, 0, Math.sin(i * 2.1) * 0.25); etoiles.add(e); }
  etoiles.position.y = 1.95 * D.taille; etoiles.visible = false;
  racine.add(etoiles);
  const orbe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }));
  const orbeHalo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  orbe.add(orbeHalo); orbe.visible = false;
  racine.add(orbe);

  let ko = 0, angle = 0, foulee = 0, souffle = 0, corpsRx = 0;
  const glowBase = new THREE.Color(c.accent);
  const posesBras = (L, R) => [L, R];

  let eclatFait = false, pvAvant = null, douleur = 0, ouvre = 0, videAvant = false;
  const moi = {
    eclat: false,
    racine, tete, couleur: new THREE.Color(c.accent), mains: bras.map((b) => b.main),
    /** p : l'état du sorcier (moteur) ; m : le combat ; t : le temps (s). */
    maj(p, m, dt, t) {
      const cible = Math.atan2(p.fx, p.fy);
      let d = cible - angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      angle += d * Math.min(1, dt * 14);
      racine.rotation.y = angle;
      const v = Math.hypot(p.vx, p.vy), vs = Math.min(1, v / 6);
      const avant = (p.vx * p.fx + p.vy * p.fy) / 8, cote = (p.vx * -p.fy + p.vy * p.fx) / 8;
      foulee += v * dt * 2.3 * (avant < -0.05 ? -1 : 1);
      souffle += dt;
      const ph = foulee;
      const a = p.action;
      const dash = p.dashT > 0;

      /* Les jambes : garde, course, saut, élan. */
      let J = [[-0.12, 0.22], [0.05, 0.16]]; // [cuisse, genou] gauche, droite
      if (vs > 0.05) {
        J = [
          [lerp(-0.12, -Math.sin(ph) * 0.8 - 0.1, vs), lerp(0.22, 0.2 + vs * (0.35 + 1.0 * Math.max(0, Math.cos(ph))), vs)],
          [lerp(0.05, Math.sin(ph) * 0.8 - 0.1, vs), lerp(0.16, 0.2 + vs * (0.35 + 1.0 * Math.max(0, -Math.cos(ph))), vs)],
        ];
      }
      if (!p.sol) J = [[-1.0, 1.4], [-0.35, 0.9]];
      if (dash) J = [[-0.95, 0.5], [0.65, 1.1]];

      /* Les bras : garde de combat, course, et chaque action. */
      const garde = posesBras([-0.45, 0.28, -1.75], [-0.25, -0.22, -1.5]);
      const course = posesBras([Math.sin(ph) * 0.7, 0.18, -1.4], [-Math.sin(ph) * 0.7, -0.18, -1.4]);
      let L = garde[0].map((x, i) => lerp(x, course[0][i], vs)), R = garde[1].map((x, i) => lerp(x, course[1][i], vs));
      let lueur = p.eveil > 0 ? 0.5 + Math.sin(t * 12) * 0.2 : 0;
      let tordre = 0, pencheX = 0, regardHaut = 0;
      if (!p.sol) { L = [-0.5, 0.8, -0.5]; R = [-0.5, -0.8, -0.5]; }
      if (dash) { L = [0.9, 0.3, -0.2]; R = [0.9, -0.3, -0.2]; }
      if (a) {
        if (a.k === 'frappe') {
          const u = Math.min(1, a.t / a.impact), apres = a.t - a.impact;
          const tendu = apres < 0 ? 0 : apres < 6 ? 1 : Math.max(0, 1 - (apres - 6) / 8);
          if (a.n === 1) { R = apres < 0 ? [lerp(-0.25, 0.15, u), -0.25, lerp(-1.5, -2.0, u)] : [lerp(-0.25, -1.55, tendu), lerp(-0.22, 0.05, tendu), lerp(-1.5, -0.05, tendu)]; tordre = apres < 0 ? 0.25 * u : -0.45 * tendu; }
          else if (a.n === 2) { L = apres < 0 ? [lerp(-0.45, 0.15, u), 0.25, lerp(-1.75, -2.0, u)] : [lerp(-0.45, -1.55, tendu), lerp(0.28, -0.05, tendu), lerp(-1.75, -0.05, tendu)]; tordre = apres < 0 ? -0.25 * u : 0.45 * tendu; }
          else { // le troisième coup, propre à chacun
            const k = apres < 0 ? u * 0.4 : tendu;
            const fin = (STYLES_FRAPPE[s.id] || STYLES_FRAPPE.ysolde).fin;
            if (fin === 'genou') { // le genou qui monte, les mains qui tirent la nuque
              J[1] = [lerp(0.05, -1.55, k), lerp(0.3, 1.9, k)]; J[0] = [0.1, 0.2];
              L = [lerp(-1.4, -0.9, k), 0.35, -1.3]; R = [lerp(-1.4, -0.9, k), -0.35, -1.3]; pencheX = 0.15 * k;
            } else if (fin === 'coude') { // le coude qui fauche à hauteur de visage
              R = [lerp(-0.25, -1.45, k), lerp(-0.6, 0.55, k), -2.45]; L = [-0.6, 0.3, -1.8]; tordre = lerp(0.35, -0.55, k);
              J = [[-0.25, 0.4], [0.3, 0.35]];
            } else if (fin === 'marteau') { // les deux poings levés qui s'abattent
              const haut = apres < 0;
              L = haut ? [lerp(-0.45, -2.8, u), 0.25, -0.5] : [lerp(-2.8, -1.0, tendu), 0.2, -0.25];
              R = haut ? [lerp(-0.25, -2.8, u), -0.25, -0.5] : [lerp(-2.8, -1.0, tendu), -0.2, -0.25];
              pencheX = haut ? -0.15 * u : 0.35 * tendu; J = [[-0.35, 0.55], [0.3, 0.5]];
            } else if (fin === 'paume') { // les deux paumes qui poussent droit devant
              L = apres < 0 ? [-0.3, 0.3, -1.9] : [lerp(-0.3, -1.5, tendu), 0.32, lerp(-1.9, -0.1, tendu)];
              R = apres < 0 ? [-0.3, -0.3, -1.9] : [lerp(-0.3, -1.5, tendu), -0.32, lerp(-1.9, -0.1, tendu)];
              pencheX = 0.12 * k; J = [[-0.4, 0.55], [0.35, 0.3]];
            } else if (fin === 'tranche') { // la main-lame qui fauche en arc, de l'épaule opposée vers le dehors
              R = apres < 0 ? [-1.4, lerp(-0.22, -1.1, u), -0.3] : [-1.5, lerp(-1.1, 0.95, tendu), -0.05];
              L = [-0.3, 0.3, -1.6]; tordre = apres < 0 ? 0.5 * u : lerp(0.5, -0.6, tendu); J = [[-0.3, 0.45], [0.35, 0.35]];
            } else if (fin === 'pointe') { // l'estoc : un bras tendu comme une rapière, l'autre en arrière
              R = [lerp(-0.6, -1.6, k), lerp(-0.4, -0.05, k), lerp(-1.6, 0, k)]; L = [0.45, 0.25, -0.4];
              pencheX = 0.18 * k; tordre = -0.45 * k; J = [[-0.55, 0.7], [0.55, 0.15]];
            } else { // le coup de pied haut, bras ouverts
              J[1] = [lerp(0.05, -1.65, k), lerp(0.6, 0.05, k)];
              J[0] = [0.1, 0.25];
              L = [-0.4, 1.1, -0.6]; R = [0.3, -0.9, -0.4];
              pencheX = -0.28 * k; tordre = -0.3 * k;
            }
          }
          lueur = Math.max(lueur, apres >= 0 && apres < 6 ? 1 : 0.3);
          if (a.felure) lueur = 1;
        } else if (a.k === 'charge') {
          const u = Math.min(1, a.t / 60);
          L = [-1.35, 0.45, -0.25]; R = [-1.35, -0.45, -0.25]; lueur = 0.4 + u * 0.6; pencheX = 0.08;
          J = [[-0.35, 0.5], [0.3, 0.4]];
        } else if (a.k === 'bouclier') { L = [-1.45, 0.8, -1.3]; R = [-1.45, -0.8, -1.3]; lueur = 0.6; J = [[-0.3, 0.45], [0.25, 0.4]]; }
        else if (a.k === 'garde') { L = [-1.1, 0.5, -1.0]; R = [-0.3, -0.35, -1.6]; lueur = 0.7; tordre = 0.3; J = [[-0.35, 0.55], [0.3, 0.5]]; }
        else if (a.k === 'lance') { const u = a.t / a.fin; R = [lerp(-1.75, -0.9, u), -0.05, -0.05]; L = [-0.2, 0.4, -1.4]; tordre = -0.4 * (1 - u); lueur = 1 - u; }
        else if (a.k === 'signe') {
          const pose = SIGNES[s.territoire?.signe] || SIGNES.paumes;
          L = pose[0]; R = pose[1]; lueur = 0.6 + Math.sin(t * 20) * 0.4; regardHaut = -0.1;
        }
      }
      if (T.orbite) T.orbite.rotation.y = t * 1.4;
      orbe.visible = !!p.orbite;
      if (p.orbite) {
        const coulOrbe = p.orbite.k === 'feu' ? '#ff8a2a' : p.orbite.k === 'givre' ? '#bff3ff' : '#c9b48a';
        orbe.material.color.set(coulOrbe); orbeHalo.material.color.set(coulOrbe);
        const ao = t * 4.5;
        orbe.position.set(Math.cos(ao) * 1.05, 1.25 + Math.sin(t * 3) * 0.15, Math.sin(ao) * 1.05);
        orbe.rotation.set(t * 3, t * 2, 0);
        orbe.scale.setScalar(p.orbite.t < 60 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 14)) : 1);
      }
      const enDome = !!(m.territoire && m.territoire.phase === 'dome' && m.territoire.e === p.e);
      const sonTerr = !!(m.territoire && m.territoire.e === p.e && m.territoire.phase === 'actif');
      // Dans son Atelier, la sculptrice grandit (ses frappes portent plus loin).
      const grande = sonTerr && s.territoire?.k === 'atelier' ? 1.35 : 1;
      const tg = gabarit.scale.x + (D.taille * grande - gabarit.scale.x) * Math.min(1, dt * 3);
      gabarit.scale.setScalar(tg);
      if (enDome) { const pose = SIGNES[s.territoire?.signe] || SIGNES.paumes; L = pose[0]; R = pose[1]; lueur = 0.75 + Math.sin(t * 9) * 0.25; J = [[-0.2, 0.3], [0.15, 0.25]]; }
      if (p.etourdi > 0 && !(a && a.k === 'signe') && !enDome) { L = [0.25, 0.3, -0.2]; R = [0.25, -0.3, -0.2]; J = [[0.05, 0.35], [-0.1, 0.4]]; }

      /* L'entrée en scène (intro de la manche) et la pose de victoire. */
      let sc = null;
      // Les cinématiques de l'histoire imposent une pose (p.pose = { k: 'entree', u } ou { k: 'victoire' }).
      if (p.pose) {
        sc = p.pose.k === 'entree' ? entree(s.id, p.pose.u, t) : p.pose.k === 'victoire' ? victoire(s.id, t) : null;
        if (sc && sc.eclat && !eclatFait) { eclatFait = true; moi.eclat = true; }
      } else if (m.phase === 'intro' && p.kind !== 'boss') {
        // En première manche, chacun son tour (moitié de l'intro chacun) ; ensuite, tous les deux ensemble.
        const D0 = dureeIntro(m), u = (m.t || 0) / D0;
        sc = entree(s.id, D0 > 150 ? u * 2.2 - (p.e ? 1.05 : 0) : u, t);
        if (sc.eclat && !eclatFait) { eclatFait = true; moi.eclat = true; }
      } else {
        eclatFait = false;
        const autre = m.c && m.c[1 - p.e];
        const gagne = m.phase === 'fin' ? m.gagnant === p.e : m.phase === 'fin-manche' && (m.t || 0) > 35 && p.pv > 0 && autre && (autre.pv <= 0 || p.pv / p.pvMax > autre.pv / autre.pvMax);
        if (gagne) sc = victoire(s.id, t);
      }
      if (sc) {
        L = sc.L; R = sc.R; J = sc.J;
        pencheX = sc.pencheX ?? 0; tordre = sc.tordre ?? 0; regardHaut = sc.regardHaut ?? 0;
        lueur = sc.lueur ?? 0;
      }
      racine.scale.setScalar(lerp(racine.scale.x, sc?.echelle ?? 1, Math.min(1, dt * 20)));

      // À terre : les bras et les jambes relâchés, immobiles.
      if (p.pv <= 0 && !sc) { L = [-0.15, -0.35, -0.25]; R = [-0.15, -0.35, -0.25]; J = [[0.08, 0.12], [-0.05, 0.2]]; lueur = 0; tordre = 0; pencheX = 0; regardHaut = 0; }
      /* On pose tout, en douceur. */
      const k = Math.min(1, dt * 18), kd = Math.min(1, dt * 12);
      // Les mains : le signe du Territoire (doigts qui bougent), sinon poing serré, ou main ouverte quand elle brûle.
      const SM = (a && a.k === 'signe') || enDome ? SIGNES_MAINS[s.territoire?.signe] || SIGNES_MAINS.paumes : null;
      for (const [i, cb] of [[0, L], [1, R]]) {
        const b = bras[i];
        b.rx = lerp(b.rx, cb[0], k); b.rz = lerp(b.rz, cb[1], k); b.cx = lerp(b.cx, cb[2], k);
        b.epaule.rotation.set(b.rx, 0, b.rz);
        b.coude.rotation.set(b.cx, 0, 0);
        let cible, ecart, pg;
        if (SM) { const f = MAINS[SM.m[i]]; [cible, ecart, pg] = animerSigne(SM.anim, f[0], f[1], SM.p[i], t, i); }
        else if (a && a.k === 'frappe' && !sc) { const f = MAINS[(STYLES_FRAPPE[s.id] || STYLES_FRAPPE.ysolde).main]; cible = f[0]; ecart = f[1]; pg = [0, 0, 0]; }
        else if (sc?.mains) { const f = MAINS[sc.mains[i]] || MAINS.poing; [cible, ecart, pg] = sc.anim ? animerSigne(sc.anim, f[0], f[1], sc.p?.[i] || [0, 0, 0], t, i) : [f[0], f[1], sc.p?.[i] || [0, 0, 0]]; }
        else { const f = MAINS[p.pv <= 0 ? 'repos' : lueur > 0.5 ? 'ouverte' : 'poing']; cible = f[0]; ecart = f[1]; pg = [0, 0, 0]; }
        for (let d = 0; d < 5; d++) b.mc[d] = lerp(b.mc[d], cible[d], kd);
        b.ms = lerp(b.ms, ecart, kd);
        for (let d = 0; d < 3; d++) b.mp[d] = lerp(b.mp[d], pg[d], kd);
        b.doigts.forEach((dg, d) => { const cc = b.mc[d + 1]; dg.f1.rotation.set(-cc * 1.45, 0, b.ms * dg.xo * 9 * (1 - cc * 0.6)); dg.f2.rotation.x = -cc * 1.7; });
        const c0 = b.mc[0];
        b.pouce[0].rotation.set(-0.3 - c0 * 0.7, 0, b.k * (-0.45 - b.ms * 0.5 + c0 * 0.95));
        b.pouce[1].rotation.x = -c0 * 1.1;
        b.poignet.rotation.set((b.cx < -1 ? 0.3 : 0) + b.mp[0], b.mp[1], b.mp[2]);
        b.lueur.material.opacity = lerp(b.lueur.material.opacity, SM ? lueur * 0.35 : lueur, k);
        b.lueur.scale.setScalar(SM || sc ? 0.6 : 1);
      }
      for (const [i, cj] of [[0, J[0]], [1, J[1]]]) {
        const j = jambes[i];
        j.rx = lerp(j.rx, cj[0], k); j.gx = lerp(j.gx, cj[1], k);
        j.hanche.rotation.set(j.rx, 0, (i ? 1 : -1) * 0.05);
        j.genou.rotation.x = j.gx;
        j.cheville.rotation.x = -(j.rx + j.gx) * (p.sol ? 0.9 : 0.4);
      }
      // Le bassin descend quand les genoux plient (la jambe la plus tendue touche le sol), le torse respire, se tord, penche.
      const hauteur = (j) => Math.cos(j.rx) * 0.45 + Math.cos(j.rx + j.gx) * 0.43;
      const plie = Math.max(hauteur(jambes[0]), hauteur(jambes[1]));
      bassin.position.y = p.sol ? Math.max(0.68, plie + 0.075) + Math.abs(Math.sin(ph)) * 0.035 * vs : 0.95;
      if (sc?.monte) bassin.position.y += sc.monte / D.taille;
      torse.rotation.y = lerp(torse.rotation.y, tordre, k);
      torse.rotation.x = lerp(torse.rotation.x, pencheX + vs * 0.12, k);
      torse.scale.set(1, 1 + Math.sin(souffle * 2.4) * 0.008, 1 + Math.sin(souffle * 2.4) * 0.012);
      // La bascule du KO s'ajoute plus bas : on garde l'inclinaison à part (sinon elle s'additionne à chaque image et le corps tremble).
      corpsRx = lerp(corpsRx, dash ? avant * 0.9 : avant * 0.25, Math.min(1, dt * 10));
      corps.rotation.x = corpsRx;
      corps.rotation.z = lerp(corps.rotation.z, -cote * 0.3, Math.min(1, dt * 10));
      corps.position.y = 0;
      tete.rotation.x = lerp(tete.rotation.x, regardHaut - vs * 0.1 - pencheX * 0.5, k);
      tete.rotation.y = lerp(tete.rotation.y, -tordre * 0.6, k);
      tete.rotation.z = p.etourdi > 0 ? Math.sin(t * 8) * 0.2 : 0;
      for (const pa of T.pans) pa.rotation.x = 0.6 + vs * 0.8 + Math.sin(t * 8 + pa.position.x * 40) * 0.12;

      // Les pans du manteau traînent derrière la course et ondulent.
      for (const pn of pans) {
        const dehors = Math.sin(pn.a) * cote + Math.cos(pn.a) * avant;
        const traine = Math.max(0, -dehors) * 1.6 + (p.sol ? 0 : 0.5) + (dash ? 0.6 : 0);
        const vise = -(0.1 + traine + Math.sin(t * 6 + pn.ph) * (0.05 + traine * 0.12)) - Math.max(0, -jambes[0].rx, -jambes[1].rx) * 0.35 * Math.max(0, Math.cos(pn.a));
        pn.x = lerp(pn.x, Math.max(-1.35, vise), Math.min(1, dt * 9));
        pn.pivot.rotation.x = pn.x;
      }

      // Le visage : il crie (signe, dôme, Fêlure, coup porté, victoire), grimace quand il prend un coup, ferme les yeux sonné ou à terre.
      if (pvAvant !== null && p.pv < pvAvant - 0.5) douleur = 0.45;
      pvAvant = p.pv;
      douleur = Math.max(0, douleur - dt);
      const frappeNette = a && a.k === 'frappe' && a.t >= a.impact && a.t < a.impact + 8;
      const enChoc = !!(m.territoire && (m.territoire.phase === 'choc' || (m.territoire.phase === 'bataille' && (m.territoire.t ?? 0) < 130)));
      const cri = Math.max((a && a.k === 'signe') || enDome || enChoc ? 1 : 0, a && a.felure ? 1 : 0, frappeNette ? 0.7 : 0, a && a.k === 'charge' ? Math.min(1, a.t / 60) * 0.6 : 0, sc && sc.lueur > 0.6 ? 0.8 : 0, douleur > 0 ? 0.5 : 0);
      ouvre = lerp(ouvre, cri, Math.min(1, dt * 16));
      T.bouche.scale.set(1 - ouvre * 0.15, 1 + ouvre * 3.2, 1);
      T.bouche.position.y = -0.062 - ouvre * 0.008;
      T.dents.visible = ouvre > 0.25 || !!(a && a.k === 'charge');
      const ferme = p.pv <= 0 ? 1 : p.etourdi > 0 ? 0.7 : douleur > 0.3 ? 0.6 : 0;
      for (const pp of T.paupieres) { pp.m.position.y = lerp(pp.m.position.y, pp.y - ferme * 0.013, Math.min(1, dt * 20)); pp.m.scale.y = 1 + ferme * 1.2; }
      const surpris = douleur > 0 || p.etourdi > 0 ? 1 : 0, rage = Math.max(cri, p.eveil > 0 ? 0.6 : 0);
      for (const sl of T.sourcils) {
        sl.m.rotation.z = lerp(sl.m.rotation.z, sl.rz * (1 + rage * 0.6) - sl.k * surpris * 0.55, Math.min(1, dt * 14));
        sl.m.position.y = lerp(sl.m.position.y, sl.y - rage * 0.004 + surpris * 0.006, Math.min(1, dt * 14));
      }

      // Les yeux, les marques, l'aura : ça brûle pendant l'Éveil, le signe et le Territoire.
      const pouvoir = Math.max(p.eveil > 0 ? 0.75 : 0, a && a.k === 'signe' ? 1 : 0, enDome ? 1.2 : 0, sonTerr ? 0.55 : 0, a && a.felure ? 1 : 0);
      for (const h of T.halos) { h.material.opacity = lerp(h.material.opacity, Math.min(1, 0.15 + pouvoir), k); h.scale.setScalar(0.07 + pouvoir * 0.09 + Math.sin(t * 17) * 0.01 * pouvoir); }
      // « Vidé » par Nihil (l'histoire) : des yeux blancs, sans iris.
      if (!!p.vide !== videAvant) { videAvant = !!p.vide; T.iris[0].material.color.set(videAvant ? '#ffffff' : s.couleurs.accent); for (const h of T.halos) h.material.color.set(videAvant ? '#ffffff' : s.couleurs.accent); }
      if (videAvant) for (const h of T.halos) { h.material.opacity = 0.85; h.scale.setScalar(0.1 + Math.sin(t * 3) * 0.01); }
      glow.color.copy(glowBase).multiplyScalar(0.7 + pouvoir * 1.1 + Math.sin(t * (4 + pouvoir * 8)) * 0.25);
      aura.material.uniforms.t.value = t;
      aura.material.uniforms.force.value = lerp(aura.material.uniforms.force.value, pouvoir, Math.min(1, dt * 6));
      aura.visible = aura.material.uniforms.force.value > 0.02;
      aura.scale.set(1 + pouvoir * 0.15, 1 + pouvoir * 0.1, 1 + pouvoir * 0.15);

      // Sonné : les étoiles tournent.
      etoiles.visible = p.etourdi > 0 && p.pv > 0;
      etoiles.rotation.y = t * 6;
      // Hors combat : à terre.
      ko = lerp(ko, p.pv <= 0 ? 1 : 0, Math.min(1, dt * 5));
      corps.rotation.x -= ko * 1.45;
      corps.position.y += ko * 0.22;
      if (ko > 0.5) { bassin.position.y = 0.95; for (const j of jambes) { j.hanche.rotation.x = 0; j.genou.rotation.x = 0.1; } }
      cercle.material.opacity = (p.eveil > 0 ? 0.75 : 0.22) + Math.sin(t * 5) * 0.08;
      cercle.scale.setScalar(p.eveil > 0 ? 1.3 + Math.sin(t * 9) * 0.1 : 1);
      ombre.position.y = 0.02 - p.z;
      ombre.scale.setScalar(Math.max(0.4, 1 - p.z * 0.15));
      cercle.position.y = 0.03 - p.z;
      aura.position.y = 1.1 - p.z * 0.3;
      racine.visible = !p.cache && !(p.iframe > 0 && dash && Math.floor(t * 40) % 2 === 0);
    },
  };
  return moi;
}

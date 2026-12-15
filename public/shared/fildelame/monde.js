/**
 * FIL DE LAME — le monde de la série (tout est inventé).
 * Chaque vie est un fil. Quand un regret le défait, la personne devient un Défait : elle oublie qui elle était
 * et dévore les fils des autres. La Maison du Fil forme des chasseurs dont la lame est nouée d'une corde sacrée ;
 * chacun maîtrise un Nœud (un style, des formes numérotées). Le Dénoueur, le premier Défait, et ses sept Effilochés
 * veulent défaire la Grande Trame que tisse la Tisserande.
 *
 * PERSOS[cle] : nom, court (ce qui s'affiche), visage (pour visage.js), noeud (clé de NOEUDS) ou pouvoirs (les Défaits),
 *   couleur (l'accent : sous-titres, aura), taille (1 = normal), voix (le timbre : grave, aigu, vieux, enfant, rauque, doux).
 * visage : peau, cheveux { coupe, couleur }, yeux { couleur, forme }, marque, tenue { col, haori, motif }, femme (traits plus fins).
 */

export const NOEUDS = {
  encre: { nom: 'Nœud de l’Encre', couleurs: ['#0d0d12', '#e8b52a'], effet: 'encre', formes: ['Premier trait', 'Goutte suspendue', 'Lavis', 'Calligraphie du vent', 'Tache qui dévore', 'Pinceau sec', 'Signature'] },
  rendu: { nom: 'Nœud Rendu', couleurs: ['#fff4d6', '#ff5a6e'], effet: 'rendu', formes: ['Renouer'] },
  sel: { nom: 'Nœud du Sel', couleurs: ['#f4f8ff', '#8fd3ff'], effet: 'sel', formes: ['Grain', 'Saline', 'Croûte de mer', 'Embrun', 'Marais salant', 'Pierre de sel'] },
  verre: { nom: 'Nœud du Verre', couleurs: ['#bff6ff', '#c78bff'], effet: 'verre', formes: ['Éclat', 'Vitrail', 'Prisme', 'Miroir brisé', 'Verre soufflé', 'Cathédrale de verre'] },
  heron: { nom: 'Nœud du Héron', couleurs: ['#ffffff', '#9fb7c9'], effet: 'heron', formes: ['Bec', 'Patte immobile', 'Envol', 'Plongée', 'Héron cendré'] },
  lierre: { nom: 'Nœud du Lierre', couleurs: ['#2f8f3a', '#b6f27a'], effet: 'lierre', formes: ['Vrille', 'Racine', 'Mur vivant', 'Étreinte', 'La forêt se referme'] },
  cendre: { nom: 'Nœud de la Cendre', couleurs: ['#5a5a5a', '#ff7a2a'], effet: 'cendre', formes: ['Braise couverte', 'Retombée', 'Foyer', 'Volcan éteint'] },
  givre: { nom: 'Nœud du Givre', couleurs: ['#e6fbff', '#5ec8ff'], effet: 'givre', formes: ['Fleur de givre', 'Verglas', 'Stalactite', 'Silence blanc'] },
  ambre: { nom: 'Nœud de l’Ambre', couleurs: ['#ffb31a', '#7a3d00'], effet: 'ambre', formes: ['Goutte de résine', 'Fossile', 'Mille ans'] },
  corbeau: { nom: 'Nœud du Corbeau', couleurs: ['#101018', '#6b4dff'], effet: 'corbeau', formes: ['Plume noire', 'Bec-de-corbin', 'Nuée', 'Ciel de deuil'] },
  papier: { nom: 'Nœud du Papier', couleurs: ['#fffaf0', '#e0464e'], effet: 'papier', formes: ['Pli', 'Grue', 'Mille grues', 'Serpent de papier'] },
  sable: { nom: 'Nœud du Sable', couleurs: ['#e7c27d', '#9b6a2f'], effet: 'sable', formes: ['Sablier', 'Dune', 'Vent du désert', 'Engloutir'] },
  eclipse: { nom: 'Nœud de l’Éclipse', couleurs: ['#000000', '#fff1b0'], effet: 'eclipse', formes: ['Couronne', 'Ombre portée', 'Totalité'] },
};

// Les visages : raccourcis.
const V = (peau, coupe, cheveux, yeux, forme, extra = {}) => ({ peau, cheveux: { coupe, couleur: cheveux }, yeux: { couleur: yeux, forme }, ...extra });
const H = (haori, motif, col = '#1b1f2e') => ({ col, haori, motif });

export const PERSOS = {
  /* ---- Les héros ---- */
  mio: { nom: 'Mio Tsurugaya', court: 'Mio', couleur: '#e8b52a', noeud: 'encre', taille: 0.95, voix: 'doux',
    visage: V('#f6d9c3', 'queue', '#1a1420', '#d48a1e', 'rond', { femme: true, marque: 'ruban', tenue: H('#7a1d2a', 'lanternes') }) },
  genta: { nom: 'Genta Iwaoka', court: 'Genta', couleur: '#8fd3ff', noeud: 'sel', taille: 1.15, voix: 'grave',
    visage: V('#c98a5e', 'herisse', '#3a2414', '#3b2a1a', 'rond', { marque: 'bandeau', tenue: H('#2f5d7c', 'vagues') }) },
  sho: { nom: 'Shō Mikagura', court: 'Shō', couleur: '#c78bff', noeud: 'verre', taille: 1.05, voix: 'froid',
    visage: V('#f3e0d6', 'long', '#dfe6f2', '#8a6cff', 'fin', { tenue: H('#e9e4f4', 'losanges') }) },
  kenta: { nom: 'Kenta Tsurugaya', court: 'Kenta', couleur: '#ffcf6b', taille: 0.65, voix: 'enfant',
    visage: V('#f6d9c3', 'court', '#1a1420', '#d48a1e', 'rond', { tenue: H(null, null, '#5c4a3a') }) },
  toji: { nom: 'Tōji Tsurugaya', court: 'Tōji', couleur: '#ff9d3a', taille: 1.05, voix: 'grave',
    visage: V('#ecc9ad', 'attache', '#2a2026', '#d48a1e', 'rond', { marque: 'barbe', tenue: H(null, null, '#6b4a2e') }) },
  obe: { nom: 'Ōbe Sennosuke', court: 'Ōbe', couleur: '#b6f27a', noeud: 'lierre', taille: 0.95, voix: 'vieux',
    visage: V('#e2bf9c', 'chauve', '#d8d8d8', '#cfd6d8', 'aveugle', { marque: 'barbe-blanche', tenue: H('#3d4a2a', 'cordes', '#2a2a22') }) },
  tisserande: { nom: 'La Tisserande', court: 'La Tisserande', couleur: '#f2d6ff', taille: 0.85, voix: 'vieille',
    visage: V('#f1dccd', 'chignon', '#f4f4f4', '#b9a2d6', 'endormi', { femme: true, marque: 'rides', tenue: H('#3a1d52', 'fils', '#f2ecdf') }) },
  grue: { nom: 'La grue de papier', court: 'Grue', couleur: '#ffffff', taille: 0.4, voix: 'aigu', objet: 'grue' },
  ibuki: { nom: 'Mère Ibuki', court: 'Ibuki', couleur: '#ff9d5a', taille: 0.8, voix: 'vieille',
    visage: V('#d9a882', 'chignon', '#9a9a9a', '#5a3a2a', 'endormi', { femme: true, marque: 'rides', tenue: H('#5a2a1a', 'braises', '#2a1a12') }) },
  fusa: { nom: 'Grand-mère Fusa', court: 'Fusa', couleur: '#d6b98a', taille: 0.8, voix: 'vieille',
    visage: V('#e8c8a8', 'chignon', '#cfcfcf', '#6a5a4a', 'endormi', { femme: true, marque: 'rides', tenue: H(null, null, '#6a5a7a') }) },
  villageois: { nom: 'Un villageois', court: 'Villageois', couleur: '#c8b89a', taille: 1, voix: 'grave',
    visage: V('#d9b08c', 'rase', '#3a2a1a', '#4a3a2a', 'rond', { tenue: H(null, null, '#5a6a4a') }) },
  villageoise: { nom: 'Une villageoise', court: 'Villageoise', couleur: '#e0b0c0', taille: 0.95, voix: 'doux',
    visage: V('#f0d0b8', 'chignon', '#2a1a1a', '#5a3a2a', 'rond', { femme: true, tenue: H(null, null, '#7a4a5a') }) },
  enfant: { nom: 'Un enfant', court: 'Enfant', couleur: '#ffd9a0', taille: 0.6, voix: 'enfant',
    visage: V('#f4d4b8', 'court', '#3a2a1a', '#5a3a2a', 'rond', { tenue: H(null, null, '#4a6a8a') }) },
  candidat: { nom: 'Un candidat', court: 'Candidat', couleur: '#aab0c0', taille: 1, voix: 'grave',
    visage: V('#e0c0a0', 'meches', '#4a3a2a', '#3a4a5a', 'fin', { tenue: H(null, null, '#2a2a3a') }) },
  'hisae-h': { nom: 'Hisae', court: 'Hisae', couleur: '#ffb0c8', taille: 1.0, voix: 'doux',
    visage: V('#f4dccb', 'long', '#3a2a3a', '#7a5a4a', 'rond', { femme: true, tenue: H(null, null, '#8a6a7a') }) },
  'yuu-h': { nom: 'Yū', court: 'Yū', couleur: '#ffd1e0', taille: 0.65, voix: 'enfant',
    visage: V('#f6dac6', 'court', '#2a2a2a', '#5a4a3a', 'rond', { tenue: H(null, null, '#4a5a6a') }) },
  'ren-h': { nom: 'Ren Mikagura', court: 'Ren', couleur: '#c8b8ff', taille: 1.05, voix: 'froid',
    visage: V('#f3e0d6', 'long', '#dfe6f2', '#8a6cff', 'fin', { tenue: H('#e9e4f4', 'losanges') }) },
  'akane-h': { nom: 'Akane', court: 'Akane', couleur: '#ff8a9a', taille: 1.0, voix: 'doux',
    visage: V('#f6e0d8', 'chignon', '#4a1a1a', '#8a4a3a', 'rond', { femme: true, tenue: H('#c84a5a', 'fils') }) },
  'kotone-h': { nom: 'Kotone', court: 'Kotone', couleur: '#ffc0e0', taille: 0.8, voix: 'enfant',
    visage: V('#f8e4ea', 'couettes', '#5a3a2a', '#7a5a4a', 'rond', { femme: true, tenue: H('#e8a0c0', 'notes') }) },
  sayaka: { nom: 'Sayaka Tsurugaya', court: 'Sayaka', couleur: '#ffb0a0', taille: 0.95, voix: 'doux',
    visage: V('#f6d9c3', 'long', '#1a1420', '#d48a1e', 'rond', { femme: true, marque: 'ruban', tenue: H('#c84a3a', 'lanternes') }) },
  mizue: { nom: 'Mizue, la lanternière de Tōrō', court: 'Mizue', couleur: '#ffcf8a', taille: 0.95, voix: 'doux',
    visage: V('#eed0b8', 'chignon', '#4a2a1a', '#6a4a2a', 'rond', { femme: true, tenue: H('#a8542a', 'lanternes', '#3a2418') }) },
  bonze: { nom: 'Le bonze du temple', court: 'Le bonze', couleur: '#e8c070', taille: 1.0, voix: 'vieux',
    visage: V('#e0b894', 'chauve', '#cfcfcf', '#5a4a3a', 'endormi', { marque: 'rides', tenue: H('#c8781a', null, '#7a3a10') }) },
  'utsuro-h': { nom: 'Utsuro', court: 'Utsuro', couleur: '#e8e0ff', taille: 1.1, voix: 'calme',
    visage: V('#f1dccd', 'long', '#2a2030', '#b9a2d6', 'fin', { tenue: H('#3a1d52', 'fils', '#f2ecdf') }) },

  /* ---- Les Neuf Nœuds (les maîtres) ---- */
  kagero: { nom: 'Kagerō Itsuse', court: 'Kagerō', couleur: '#cfe3f0', noeud: 'heron', taille: 1.1, voix: 'calme',
    visage: V('#f0d8c4', 'long-attache', '#e8ecf0', '#6f8fa8', 'fin', { tenue: H('#f4f6f8', 'plumes') }) },
  sayo: { nom: 'Sayo Minase', court: 'Sayo', couleur: '#b6f27a', noeud: 'lierre', taille: 1.0, voix: 'doux',
    visage: V('#f5dcc8', 'carre', '#2c4a2a', '#6fbf4a', 'rond', { femme: true, tenue: H('#2f6b35', 'feuilles') }) },
  bunta: { nom: 'Bunta Ōgai', court: 'Bunta', couleur: '#ff7a2a', noeud: 'cendre', taille: 1.3, voix: 'rauque',
    visage: V('#b97a52', 'rase', '#2a2a2a', '#ff7a2a', 'fin', { marque: 'cicatrice-joue', tenue: H('#3a3a3a', 'braises') }) },
  rokuro: { nom: 'Rokurō Fuyuge', court: 'Rokurō', couleur: '#5ec8ff', noeud: 'givre', taille: 1.05, voix: 'froid',
    visage: V('#eef2f6', 'meches', '#bfe8ff', '#5ec8ff', 'endormi', { tenue: H('#cfe9f5', 'flocons') }) },
  chiyo: { nom: 'Chiyo Hanabusa', court: 'Chiyo', couleur: '#ffb31a', noeud: 'ambre', taille: 0.9, voix: 'aigu',
    visage: V('#f8dcc4', 'couettes', '#c8641a', '#ffb31a', 'rond', { femme: true, marque: 'lunettes', tenue: H('#7a3d00', 'gouttes') }) },
  juzo: { nom: 'Jūzō Karasuma', court: 'Jūzō', couleur: '#6b4dff', noeud: 'corbeau', taille: 1.05, voix: 'moqueur',
    visage: V('#e9cdb6', 'pics', '#14101c', '#6b4dff', 'fin', { tenue: H('#101018', 'plumes-noires') }) },
  tsubaki: { nom: 'Tsubaki Mori', court: 'Tsubaki', couleur: '#e0464e', noeud: 'papier', taille: 0.95, voix: 'doux',
    visage: V('#f7e0d0', 'long', '#1a1a1a', '#e0464e', 'fin', { femme: true, tenue: H('#fffaf0', 'grues') }) },
  isamu: { nom: 'Isamu Kōda', court: 'Isamu', couleur: '#e7c27d', noeud: 'sable', taille: 1.2, voix: 'grave',
    visage: V('#a8744c', 'bandeau', '#2a1a0a', '#9b6a2f', 'rond', { marque: 'bandeau', tenue: H('#9b6a2f', 'dunes') }) },
  kuon: { nom: 'Kuon Shirasagi', court: 'Kuon', couleur: '#fff1b0', noeud: 'eclipse', taille: 1.1, voix: 'calme',
    visage: V('#f4e6da', 'meches', '#0a0a0a', '#f5d76e', 'fin', { marque: 'grain', tenue: H('#000000', 'soleil') }) },

  /* ---- Les Défaits (pouvoirs : la liste de leurs attaques) ---- */
  hisae: { nom: 'Hisae', court: 'La mère', couleur: '#ff8fb0', taille: 1.0, voix: 'doux', defait: true, redevient: 'hisae-h',
    pouvoirs: [['Berceau d’épines', 'epines'], ['Bras de saule', 'saule']],
    visage: V('#c9d3d6', 'long', '#3a2a3a', '#ff3b6b', 'fente', { femme: true, marque: 'fissures', tenue: H(null, null, '#5a4a5a') }) },
  kagami: { nom: 'Le Maître des miroirs', court: 'Kagami', couleur: '#d6f0ff', taille: 1.05, voix: 'moqueur', defait: true,
    pouvoirs: [['Reflet qui mord', 'miroir'], ['Couloir sans fin', 'miroir']],
    visage: V('#dfe7ec', 'court', '#9aa7b0', '#ff3b6b', 'fente', { marque: 'fissures', tenue: H('#6c7a86', 'losanges') }) },
  yuu: { nom: 'Yū', court: 'Yū', couleur: '#ffd1e0', taille: 0.65, voix: 'enfant', defait: true, redevient: 'yuu-h',
    pouvoirs: [['Toupie de fil', 'fil']],
    visage: V('#d6dde0', 'court', '#2a2a2a', '#ff3b6b', 'fente', { marque: 'fissures', tenue: H(null, null, '#4a5a6a') }) },
  montagnard: { nom: 'Un Défait', court: 'Le Défait', couleur: '#ff5a5a', taille: 1.25, voix: 'rauque', defait: true,
    pouvoirs: [['Griffes', 'griffes'], ['Bond', 'griffes']],
    visage: V('#b8c0b4', 'herisse', '#2a2a2a', '#ff3b3b', 'fente', { marque: 'fissures', tenue: H(null, null, '#3a3a3a') }) },
  noyee: { nom: 'La Noyée du port', court: 'La Noyée', couleur: '#6fc7c0', taille: 1.0, voix: 'doux', defait: true,
    pouvoirs: [['Filets', 'eau'], ['Lame de fond', 'eau']],
    visage: V('#a9c4c4', 'long', '#1a3a3a', '#ff3b6b', 'fente', { femme: true, marque: 'fissures', tenue: H(null, null, '#2a4a4a') }) },
  ren: { nom: 'Ren Mikagura', court: 'Ren', couleur: '#a98bff', taille: 1.05, voix: 'froid', defait: true, redevient: 'ren-h',
    pouvoirs: [['Verre noir', 'verre-noir'], ['Vitrail brisé', 'verre-noir']],
    visage: V('#d9d4e6', 'long', '#bfc6d4', '#ff3b6b', 'fente', { marque: 'fissures', tenue: H('#4a3a6a', 'losanges') }) },

  porteur: { nom: 'Un porteur de lanterne', court: 'Le porteur', couleur: '#ffb35a', taille: 1.05, voix: 'rauque', defait: true,
    pouvoirs: [['Mèche', 'lanternes'], ['Papier brûlant', 'lanternes']],
    visage: V('#c4bcb0', 'rase', '#2a2a2a', '#ff7a1a', 'fente', { marque: 'fissures', tenue: H(null, null, '#4a2a10') }) },

  /* ---- Les sept Effilochés et le Dénoueur ---- */
  kotone: { nom: 'Kotone la Berceuse', court: 'Kotone', couleur: '#ff9ad5', taille: 0.95, voix: 'aigu', defait: true, effiloche: 1, redevient: 'kotone-h',
    pouvoirs: [['Berceuse', 'notes'], ['Dernière note', 'notes'], ['Boîte à musique', 'notes']],
    visage: V('#efd9e4', 'couettes', '#ff9ad5', '#ff2f8f', 'fente', { femme: true, marque: 'fil-joue', tenue: H('#5a1a4a', 'notes') }) },
  mumyo: { nom: 'Mumyō le Sans-Visage', court: 'Mumyō', couleur: '#f0f0f0', taille: 1.1, voix: 'calme', defait: true, effiloche: 2,
    pouvoirs: [['Masque de joie', 'masques'], ['Masque de colère', 'masques'], ['Cent visages', 'masques']],
    visage: V('#f4f4f4', 'long', '#111111', '#ff2f2f', 'masque', { marque: 'masque', tenue: H('#1a1a1a', 'masques') }) },
  haguruma: { nom: 'Haguruma l’Horloger', court: 'Haguruma', couleur: '#d9b44a', taille: 1.0, voix: 'vieux', defait: true, effiloche: 3,
    pouvoirs: [['Seconde volée', 'rouages'], ['Ressort', 'rouages'], ['Minuit', 'rouages']],
    visage: V('#d8ccb8', 'chauve', '#cccccc', '#ffcc33', 'fente', { marque: 'monocle', tenue: H('#3a2a10', 'rouages') }) },
  ise: { nom: 'Ise la Marée noire', court: 'Ise', couleur: '#2a6cff', taille: 1.1, voix: 'doux', defait: true, effiloche: 4,
    pouvoirs: [['Marée noire', 'eau-noire'], ['Ressac', 'eau-noire']],
    visage: V('#a8b4c8', 'long', '#0a1430', '#2a6cff', 'fente', { femme: true, marque: 'fil-joue', tenue: H('#0a1430', 'vagues') }) },
  gomon: { nom: 'Gōmon le Collectionneur', court: 'Gōmon', couleur: '#c0ff6a', taille: 1.25, voix: 'rauque', defait: true, effiloche: 5,
    pouvoirs: [['Nom volé', 'lettres'], ['Registre', 'lettres']],
    visage: V('#b4b8a0', 'rase', '#222222', '#c0ff6a', 'fente', { marque: 'fil-joue', tenue: H('#2a3010', 'lettres') }) },
  akane: { nom: 'Akane la Fileuse rouge', court: 'Akane', couleur: '#ff2a3a', taille: 1.0, voix: 'doux', defait: true, effiloche: 6, redevient: 'akane-h',
    pouvoirs: [['Fil rouge', 'fil'], ['Cocon', 'fil'], ['Destin noué', 'fil']],
    visage: V('#f0d4d4', 'chignon', '#8a0a1a', '#ff2a3a', 'fente', { femme: true, marque: 'fil-joue', tenue: H('#8a0a1a', 'fils') }) },
  lanternier: { nom: 'Le Lanternier', court: 'Le Lanternier', couleur: '#ff9d3a', taille: 1.1, voix: 'grave', defait: true, effiloche: 7, redevient: 'toji',
    pouvoirs: [['Lanterne qui brûle', 'lanternes'], ['Mille lanternes', 'lanternes'], ['Flamme oubliée', 'lanternes']],
    visage: V('#c8b4a4', 'attache', '#2a2026', '#ff6a00', 'fente', { marque: 'fissures', tenue: H('#3a1a0a', 'lanternes') }) },
  utsuro: { nom: 'Utsuro le Dénoueur', court: 'Utsuro', couleur: '#ffffff', taille: 1.15, voix: 'calme', defait: true, effiloche: 0, redevient: 'utsuro-h',
    pouvoirs: [['Dénouer', 'denouer'], ['Le Vide', 'denouer'], ['Trame défaite', 'denouer']],
    visage: V('#f6f2ee', 'long', '#f4f4f4', '#000000', 'vide', { marque: 'fil-joue', tenue: H('#ffffff', 'fils') }) },
};

/** Les lieux : le décor (decor.js) et son nom. */
export const LIEUX = {
  kasumizato: 'Kasumizato, le village des lanternes', atelier: 'L’atelier de lanternes', foret: 'La forêt', cordier: 'La cabane du cordier',
  cascade: 'La cascade', brume: 'L’Escalier de brume', forge: 'Le village des forgerons', maison: 'La Maison du Fil', trame: 'La salle de la Trame',
  ville: 'Tōrō, la ville des lanternes', manoir: 'Le manoir aux miroirs', port: 'Le port de Shiogama', plage: 'La plage', temple: 'Le temple',
  rizieres: 'Les rizières', pont: 'Le pont suspendu', bobine: 'La Bobine', interieur: 'Une chambre', route: 'La route', camp: 'Le camp d’entraînement',
  neige: 'Le col enneigé', desert: 'Les dunes de Kōsa', horloge: 'La tour de l’Horloger',
};

/** Les attaques d'un personnage : les formes de son Nœud ou ses pouvoirs. */
export function attaquesDe(cle) {
  const p = PERSOS[cle];
  if (!p) return [];
  if (p.pouvoirs) return p.pouvoirs.map(([nom, effet]) => ({ nom, effet }));
  const n = NOEUDS[p.noeud];
  return n ? n.formes.map((f, i) => ({ nom: f, forme: i + 1, effet: n.effet, noeud: p.noeud })) : [];
}

/** Le nom affiché d'une technique : « Nœud de l'Encre · Troisième forme : Lavis ». */
const RANGS = ['Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième'];
export function nomTechnique(cle, forme, noeud) {
  const p = PERSOS[cle];
  if (!p) return '';
  if (p.pouvoirs) { const a = p.pouvoirs[(forme || 1) - 1] || p.pouvoirs[0]; return { titre: a[0], sous: p.effiloche ? `Effiloché n° ${p.effiloche}` : p.effiloche === 0 ? 'Le Dénoueur' : 'Défait' }; }
  const n = NOEUDS[noeud || p.noeud];
  if (!n) return { titre: '', sous: '' };
  const f = Math.max(1, Math.min(n.formes.length, forme || 1));
  return { titre: n.formes[f - 1], sous: n.formes.length > 1 ? `${n.nom} · ${RANGS[f - 1]} forme` : n.nom };
}

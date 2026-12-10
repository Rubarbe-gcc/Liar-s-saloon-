/**
 * VESTIAIRE — les clubs et les personnages de la série (tout est inventé).
 * Les clubs ont la même forme que ceux de PLEIN STADE (shared/foot/equipes.js) : la série les prête
 * au moteur du foot le temps d'un épisode (`preterClubs`), sans les ajouter aux 16 équipes du jeu.
 * Chaque joueur a une clé (`cle`) : les scènes parlent de « isaac », « valcour »…
 */

const j = (cle, nom, numero, vedette = null) => ({ cle, nom, numero, vedette });

export const CLUBS = {
  moineaux: {
    id: 'v-moineaux', nom: 'Corbeaux de Saint-Gravier', court: 'Corbeaux', abr: 'CSG', ville: 'Saint-Gravier',
    devise: 'Cinq solitudes qui se mettent d’accord.',
    maillot: { fond: '#1b2a5c', motif: 'bande', motifC: '#ffd400', short: '#1b2a5c', bas: '#ffd400', num: '#ffd400' },
    exterieur: { fond: '#ffd400', motif: 'uni', motifC: '#1b2a5c', short: '#1b2a5c', bas: '#ffd400', num: '#1b2a5c' },
    gardien: '#ff7a1a',
    ecusson: { forme: 'bouclier', fond: '#1b2a5c', fond2: '#2c3f7a', motif: 'uni', symbole: 'aile', symboleC: '#ffd400', bord: '#ffd400' },
    style: 'court',
    notes: { vitesse: 80, tir: 78, passe: 84, defense: 76, gardien: 79 },
    joueurs: [j('bilal', 'Bilal Sow', 1), j('jonas', 'Jonas Prévert', 4), j('adem', 'Adem Kaci', 8, 'passe'), j('kenzo', 'Kenzo Varenne', 11, 'tir'), j('isaac', 'Isaac Morel', 9)],
  },
  quairouge: {
    id: 'v-quairouge', nom: 'Requins de Quai-Rouge', court: 'Quai-Rouge', abr: 'RQR', ville: 'Quai-Rouge',
    devise: 'On ne recule que pour prendre de l’élan.',
    maillot: { fond: '#8a1c12', motif: 'rayures', motifC: '#2b2b2b', short: '#2b2b2b', bas: '#8a1c12', num: '#ffffff' },
    exterieur: { fond: '#d9d4c7', motif: 'uni', motifC: '#8a1c12', short: '#2b2b2b', bas: '#d9d4c7', num: '#8a1c12' },
    gardien: '#3ad1c4',
    ecusson: { forme: 'hexagone', fond: '#2b2b2b', fond2: '#8a1c12', motif: 'demi', symbole: 'ancre', symboleC: '#ffffff', bord: '#8a1c12' },
    style: 'physique',
    notes: { vitesse: 74, tir: 76, passe: 70, defense: 88, gardien: 78 },
    joueurs: [j('lacaze', 'Dimitri Lacaze', 1), j('ferret', 'Ousmane Ferret', 3, 'defense'), j('brac', 'Paolo Brac', 6), j('marlin', 'Théo Marlin', 8), j('rives', 'Joachim Rives', 9)],
  },
  cometes: {
    id: 'v-cometes', nom: 'Éclairs du Plateau', court: 'Comètes', abr: 'EDP', ville: 'Le Plateau',
    devise: 'Personne ne rattrape une comète.',
    maillot: { fond: '#f2f2f2', motif: 'bande', motifC: '#18a7d9', short: '#18a7d9', bas: '#f2f2f2', num: '#18a7d9' },
    exterieur: { fond: '#18a7d9', motif: 'uni', motifC: '#f2f2f2', short: '#0d3c58', bas: '#18a7d9', num: '#ffffff' },
    gardien: '#ff4fa3',
    ecusson: { forme: 'rond', fond: '#0d3c58', fond2: '#18a7d9', motif: 'uni', symbole: 'eclair', symboleC: '#ffffff', bord: '#18a7d9' },
    style: 'contre',
    notes: { vitesse: 90, tir: 77, passe: 78, defense: 72, gardien: 75 },
    joueurs: [j('morgat', 'Ilan Morgat', 1), j('varin', 'Noam Varin', 2), j('saunier', 'Elio Saunier', 7), j('clair', 'Matis Clair', 10), j('bensalem', 'Ryad Bensalem', 9, 'vitesse')],
  },
  hautmont: {
    id: 'v-hautmont', nom: 'Lames de Hautmont', court: 'Hautmont', abr: 'LDH', ville: 'Hautmont',
    devise: 'Une lame ne partage pas.',
    maillot: { fond: '#f5f5f5', motif: 'bande', motifC: '#c8102e', short: '#111111', bas: '#c8102e', num: '#c8102e' },
    exterieur: { fond: '#111111', motif: 'bande', motifC: '#c8102e', short: '#111111', bas: '#111111', num: '#ffffff' },
    gardien: '#8bd450',
    ecusson: { forme: 'bouclier', fond: '#111111', fond2: '#f5f5f5', motif: 'demi', symbole: 'couronne', symboleC: '#c8102e', bord: '#c8102e' },
    style: 'pressing',
    notes: { vitesse: 84, tir: 86, passe: 82, defense: 84, gardien: 84 },
    joueurs: [j('escande', 'Tom Escande', 1), j('delorme', 'Sacha Delorme', 5), j('bertin', 'Yohan Bertin', 6), j('craon', 'Maël Craon', 7), j('valcour', 'Lior Valcour', 10, 'tir')],
  },
  toursgrises: {
    id: 'v-toursgrises', nom: 'Titans des Tours-Grises', court: 'Tours-Grises', abr: 'TTG', ville: 'Les Tours-Grises',
    devise: 'Du béton et du cœur.',
    maillot: { fond: '#5f6b73', motif: 'cerceaux', motifC: '#7fd18b', short: '#2e3439', bas: '#7fd18b', num: '#ffffff' },
    exterieur: { fond: '#7fd18b', motif: 'uni', motifC: '#2e3439', short: '#2e3439', bas: '#7fd18b', num: '#2e3439' },
    gardien: '#ffcc00',
    ecusson: { forme: 'hexagone', fond: '#2e3439', fond2: '#5f6b73', motif: 'uni', symbole: 'tour', symboleC: '#7fd18b', bord: '#7fd18b' },
    style: 'equilibre',
    notes: { vitesse: 78, tir: 76, passe: 76, defense: 78, gardien: 76 },
    joueurs: [j('aubry', 'Hugo Aubry', 1), j('renaud', 'Basile Renaud', 2), j('sorel', 'Félix Sorel', 6), j('lemoine', 'Nils Lemoine', 8), j('gauthier', 'Yanis Gauthier', 9)],
  },
  saintgravier: {
    id: 'v-saintgravier', nom: 'Corbeaux de Saint-Gravier', court: 'Saint-Gravier', abr: 'CSG', ville: 'Saint-Gravier',
    devise: 'Cinq solitudes.',
    maillot: { fond: '#1b2a5c', motif: 'bande', motifC: '#ffd400', short: '#1b2a5c', bas: '#ffd400', num: '#ffd400' },
    exterieur: { fond: '#ffd400', motif: 'uni', motifC: '#1b2a5c', short: '#1b2a5c', bas: '#ffd400', num: '#1b2a5c' },
    gardien: '#ff3b3b',
    ecusson: { forme: 'bouclier', fond: '#1b2a5c', fond2: '#ffd400', motif: 'uni', symbole: 'aile', symboleC: '#ffd400', bord: '#ffd400' },
    style: 'contre',
    notes: { vitesse: 84, tir: 84, passe: 84, defense: 84, gardien: 84 },
    joueurs: [j('bilal', 'Bilal Sow', 1), j('valcour', 'Lior Valcour', 10, 'passe'), j('adem', 'Adem Kaci', 8, 'passe'), j('kenzo', 'Kenzo Varenne', 11, 'tir'), j('isaac', 'Isaac Morel', 9, 'tir')],
  },
  montardent: {
    id: 'v-montardent', nom: 'Volcans de Mont-Ardent', court: 'Mont-Ardent', abr: 'VMA', ville: 'Mont-Ardent',
    devise: 'Rien ne passe.',
    maillot: { fond: '#ff6a00', motif: 'cerceaux', motifC: '#141414', short: '#ff6a00', bas: '#141414', num: '#141414' },
    exterieur: { fond: '#141414', motif: 'uni', motifC: '#ff6a00', short: '#ff6a00', bas: '#141414', num: '#ff6a00' },
    gardien: '#ffe000',
    ecusson: { forme: 'hexagone', fond: '#ff6a00', fond2: '#141414', motif: 'uni', symbole: 'flamme', symboleC: '#141414', bord: '#141414' },
    style: 'physique',
    notes: { vitesse: 84, tir: 84, passe: 84, defense: 84, gardien: 84 },
    joueurs: [j('gaspard', 'Gaspard Morvan', 1), j('bastide', 'Rémi Bastide', 3, 'defense'), j('cayrol', 'Jules Cayrol', 6), j('mazel', 'Simon Mazel', 8), j('teyssier', 'Axel Teyssier', 9, 'tir')],
  },
  rivehaute: {
    id: 'v-rivehaute', nom: 'Krakens de Rive-Haute', court: 'Rive-Haute', abr: 'KRH', ville: 'Rive-Haute',
    devise: 'On vous noie.',
    maillot: { fond: '#0f6b4f', motif: 'rayures', motifC: '#f2f2f2', short: '#0f6b4f', bas: '#f2f2f2', num: '#f2f2f2' },
    exterieur: { fond: '#f2f2f2', motif: 'uni', motifC: '#0f6b4f', short: '#0f6b4f', bas: '#f2f2f2', num: '#0f6b4f' },
    gardien: '#ff9f1c',
    ecusson: { forme: 'rond', fond: '#0f6b4f', fond2: '#f2f2f2', motif: 'uni', symbole: 'vague', symboleC: '#f2f2f2', bord: '#f2f2f2' },
    style: 'dribble',
    notes: { vitesse: 83, tir: 83, passe: 83, defense: 83, gardien: 83 },
    joueurs: [j('lebrun', 'Marius Lebrun', 1), j('haddou', 'Sami Haddou', 5, 'defense'), j('vernier', 'Léo Vernier', 7, 'passe'), j('garnier', 'Noé Garnier', 10, 'tir'), j('benamar', 'Malik Benamar', 9)],
  },
  portlumiere: {
    id: 'v-portlumiere', nom: 'Spectres de Port-Lumière', court: 'Port-Lumière', abr: 'SPL', ville: 'Port-Lumière',
    devise: 'On ne nous voit pas venir.',
    maillot: { fond: '#f2f7f7', motif: 'chevron', motifC: '#1fb8bd', short: '#f2f7f7', bas: '#1fb8bd', num: '#0b5c60' },
    exterieur: { fond: '#1fb8bd', motif: 'uni', motifC: '#f2f7f7', short: '#f2f7f7', bas: '#1fb8bd', num: '#f2f7f7' },
    gardien: '#2b2b2b',
    ecusson: { forme: 'bouclier', fond: '#f2f7f7', fond2: '#1fb8bd', motif: 'uni', symbole: 'mouette', symboleC: '#1fb8bd', bord: '#1fb8bd' },
    style: 'court',
    notes: { vitesse: 87, tir: 87, passe: 87, defense: 87, gardien: 87 },
    joueurs: [j('kerdran', 'Malo Kerdran', 1), j('penvern', 'Tanguy Penvern', 4, 'defense'), j('toullec', 'Yann Toullec', 6), j('riou', 'Gwen Riou', 8, 'passe'), j('soren', 'Soren Lagarde', 7, 'tir')],
  },
  abysse: {
    id: 'v-abysse', nom: 'Le Phare · Abysse', court: 'Abysse', abr: 'ABY', ville: 'Le Phare',
    devise: 'Tout en bas, il n’y a que nous.',
    maillot: { fond: '#0a0d14', motif: 'uni', motifC: '#d4af37', short: '#0a0d14', bas: '#d4af37', num: '#d4af37' },
    exterieur: { fond: '#d4af37', motif: 'uni', motifC: '#0a0d14', short: '#0a0d14', bas: '#d4af37', num: '#0a0d14' },
    gardien: '#7fd18b',
    ecusson: { forme: 'bouclier', fond: '#0a0d14', fond2: '#d4af37', motif: 'uni', symbole: 'tour', symboleC: '#d4af37', bord: '#d4af37' },
    style: 'pressing',
    notes: { vitesse: 90, tir: 90, passe: 90, defense: 90, gardien: 90 },
    joueurs: [j('delmas', 'Arno Delmas', 1), j('lenoir', 'Matéo Lenoir', 5, 'defense'), j('haddad', 'Ilyes Haddad', 8, 'passe'), j('soren', 'Soren Lagarde', 7, 'tir'), j('kenzo', 'Kenzo Varenne', 11, 'tir')],
  },
  tonnerre: {
    id: 'v-tonnerre', nom: 'Le Phare · Tonnerre', court: 'Tonnerre', abr: 'TON', ville: 'Le Phare',
    devise: 'Avant l’éclair, le silence.',
    maillot: { fond: '#f4f2ff', motif: 'bande', motifC: '#5b2bd6', short: '#f4f2ff', bas: '#5b2bd6', num: '#5b2bd6' },
    exterieur: { fond: '#5b2bd6', motif: 'uni', motifC: '#f4f2ff', short: '#f4f2ff', bas: '#5b2bd6', num: '#f4f2ff' },
    gardien: '#ffd400',
    ecusson: { forme: 'rond', fond: '#f4f2ff', fond2: '#5b2bd6', motif: 'uni', symbole: 'eclair', symboleC: '#5b2bd6', bord: '#5b2bd6' },
    style: 'direct',
    notes: { vitesse: 88, tir: 88, passe: 88, defense: 88, gardien: 88 },
    joueurs: [j('rocher', 'Bastien Rocher', 1), j('vial', 'Enzo Vial', 2, 'defense'), j('perrin', 'Lucas Perrin', 6), j('sabatier', 'Hugo Sabatier', 8, 'passe'), j('ancel', 'Victor Ancel', 10, 'tir')],
  },
  cendre: {
    id: 'v-cendre', nom: 'Le Phare · Cendre', court: 'Cendre', abr: 'CEN', ville: 'Le Phare',
    devise: 'On renaît de ce qui brûle.',
    maillot: { fond: '#3b3b3f', motif: 'demi', motifC: '#ff4d1a', short: '#3b3b3f', bas: '#ff4d1a', num: '#ff4d1a' },
    exterieur: { fond: '#ff4d1a', motif: 'uni', motifC: '#3b3b3f', short: '#3b3b3f', bas: '#ff4d1a', num: '#3b3b3f' },
    gardien: '#1fb8bd',
    ecusson: { forme: 'hexagone', fond: '#3b3b3f', fond2: '#ff4d1a', motif: 'uni', symbole: 'etoile', symboleC: '#ff4d1a', bord: '#ff4d1a' },
    style: 'contre',
    notes: { vitesse: 86, tir: 86, passe: 86, defense: 86, gardien: 86 },
    joueurs: [j('gaspard', 'Gaspard Morvan', 1), j('brehat', 'Nolan Bréhat', 4, 'defense'), j('timeo', 'Timéo Lasserre', 6), j('valcour', 'Lior Valcour', 10, 'passe'), j('isaac', 'Isaac Morel', 9, 'tir')],
  },
  revenants: {
    id: 'v-revenants', nom: 'Les Revenants', court: 'Revenants', abr: 'REV', ville: 'Saint-Gravier',
    devise: 'Personne n’est jamais fini.',
    maillot: { fond: '#151515', motif: 'uni', motifC: '#b6ff3b', short: '#151515', bas: '#b6ff3b', num: '#b6ff3b' },
    exterieur: { fond: '#b6ff3b', motif: 'uni', motifC: '#151515', short: '#151515', bas: '#b6ff3b', num: '#151515' },
    gardien: '#ff3bd4',
    ecusson: { forme: 'rond', fond: '#151515', fond2: '#b6ff3b', motif: 'uni', symbole: 'lune', symboleC: '#b6ff3b', bord: '#b6ff3b' },
    style: 'contrepress',
    notes: { vitesse: 85, tir: 85, passe: 85, defense: 85, gardien: 85 },
    joueurs: [j('bilal', 'Bilal Sow', 1), j('ferret', 'Ousmane Ferret', 3, 'defense'), j('jonas', 'Jonas Prévert', 4), j('adem', 'Adem Kaci', 8, 'passe'), j('bensalem', 'Ryad Bensalem', 9, 'tir')],
  },
};

/**
 * Les visages (dessinés en SVG par games/grand-ecran/vestiaire/visage.js) : peau, cheveux, coiffure, yeux, accent (la couleur de son « ego »).
 * coiffure : meche, pics, boucles, court, rase, queue, longs, chauve ; yeux : vif, fin, rond, fatigue, lunettes.
 */
export const PERSOS = {
  isaac: { nom: 'Isaac Morel', role: 'attaquant des Moineaux, le 9 qui passe toujours', peau: '#f2d3b8', cheveux: '#151515', coiffure: 'meche', yeux: 'vif', accent: '#ffd400' },
  kenzo: { nom: 'Kenzo Varenne', role: 'l’attaquant venu d’ailleurs', peau: '#e9c29b', cheveux: '#f1f1f1', coiffure: 'pics', yeux: 'fin', accent: '#ff3b3b' },
  adem: { nom: 'Adem Kaci', role: 'le milieu qui ne parle pas', peau: '#d9a77c', cheveux: '#24150d', coiffure: 'boucles', yeux: 'fatigue', accent: '#4cc9f0' },
  jonas: { nom: 'Jonas Prévert', role: 'le capitaine', peau: '#f0cfae', cheveux: '#6b4a2b', coiffure: 'court', yeux: 'rond', accent: '#9be15d' },
  bilal: { nom: 'Bilal Sow', role: 'le gardien', peau: '#7a4a2e', cheveux: '#111111', coiffure: 'rase', yeux: 'rond', accent: '#ff9f1c' },
  tarnier: { nom: 'Ilse Tarnier', role: 'l’entraîneuse', peau: '#f3dcc8', cheveux: '#b9b9c2', coiffure: 'queue', yeux: 'lunettes', accent: '#e8e8ff', femme: true },
  lucien: { nom: 'Lucien Ferrand', role: 'le fondateur du club', peau: '#e6c3a3', cheveux: '#dcdcdc', coiffure: 'chauve', yeux: 'rond', accent: '#ffd400', vieux: true },
  valcour: { nom: 'Lior Valcour', role: 'le meneur des Lames de Hautmont', peau: '#f4dcc6', cheveux: '#6d0f1f', coiffure: 'longs', yeux: 'fin', accent: '#ff2a6d' },
  ferret: { nom: 'Ousmane Ferret', role: 'le mur de Quai-Rouge', peau: '#5c3a24', cheveux: '#0d0d0d', coiffure: 'rase', yeux: 'fin', accent: '#ff5533', cicatrice: true },
  soren: { nom: 'Soren Lagarde', role: 'le Miroir de Port-Lumière', peau: '#f5e1d0', cheveux: '#dfe9f0', coiffure: 'longs', yeux: 'fin', accent: '#2de2e6' },
  gaspard: { nom: 'Gaspard Morvan', role: 'le gardien géant de Mont-Ardent', peau: '#e8b896', cheveux: '#b5471b', coiffure: 'rase', yeux: 'rond', accent: '#ff6a00' },
  vasseur: { nom: 'Hector Vasseur', role: 'le directeur du Phare', peau: '#ead0b8', cheveux: '#8a8a8a', coiffure: 'court', yeux: 'lunettes', accent: '#d4af37', vieux: true },
  ancel: { nom: 'Victor Ancel', role: 'le prodige du Phare', peau: '#f1d2b4', cheveux: '#e9c46a', coiffure: 'meche', yeux: 'vif', accent: '#7b4dff' },
  haddad: { nom: 'Ilyes Haddad', role: 'le capitaine d’Abysse', peau: '#c98d62', cheveux: '#141414', coiffure: 'court', yeux: 'fatigue', accent: '#d4af37' },
  timeo: { nom: 'Timéo Lasserre', role: 'le petit dernier de Cendre', peau: '#e2b48f', cheveux: '#a0522d', coiffure: 'boucles', yeux: 'rond', accent: '#ff4d1a' },
  bensalem: { nom: 'Ryad Bensalem', role: 'la flèche des Comètes', peau: '#c9946a', cheveux: '#1d1d1d', coiffure: 'court', yeux: 'vif', accent: '#18a7d9' },
};

/**
 * Le banc : trois remplaçants par club (cinq aux Moineaux : au tout début, presque personne n'est encore arrivé). Quand un joueur n'est pas là (pas encore arrivé dans l'histoire, éliminé, ou cité dans `absents`
 * d'une scène), c'est un remplaçant qui joue à sa place : il est ravi, c'est sa chance de compter et de grimper au classement (etoffer.js).
 */
export const BANC = {
  moineaux: [['loris', 'Loris Danjou', 12], ['nael', 'Naël Ferrier', 14], ['malo', 'Malo Treguer', 17], ['baptiste', 'Baptiste Cordier', 21], ['adrien', 'Adrien Lemaire', 23]],
  quairouge: [['dorian', 'Dorian Mallet', 12], ['sekou', 'Sékou Bah', 15], ['yanis', 'Yanis Roche', 19]],
  cometes: [['elias', 'Elias Vidal', 13], ['rayan', 'Rayan Achour', 16], ['tom', 'Tom Leclerc', 18]],
  hautmont: [['aurele', 'Aurèle Dupin', 12], ['ismael', 'Ismaël Tazi', 14], ['basile', 'Basile Royer', 21]],
  toursgrises: [['mathis', 'Mathis Grand', 13], ['kylian', 'Kylian Morin', 15], ['enzo', 'Enzo Faure', 20]],
  saintgravier: [['amine', 'Amine Lahlou', 12], ['hugo', 'Hugo Marchal', 16], ['noe', 'Noé Bertrand', 22]],
  montardent: [['cyprien', 'Cyprien Lacroix', 12], ['wassim', 'Wassim Haddi', 17], ['jules', 'Jules Pruvost', 19]],
  rivehaute: [['marius', 'Marius Deloche', 13], ['ilan', 'Ilan Kessler', 15], ['sacha', 'Sacha Pereira', 18]],
  portlumiere: [['gael', 'Gaël Le Bihan', 12], ['yann', 'Yann Cornec', 14], ['erwan', 'Erwan Guivarc’h', 20]],
  abysse: [['lenny', 'Lenny Marchetti', 13], ['zakaria', 'Zakaria Ouali', 16], ['oscar', 'Oscar Vallet', 19]],
  tonnerre: [['axel', 'Axel Brunel', 12], ['mehdi', 'Mehdi Saïdi', 15], ['victor', 'Victor Gaillot', 21]],
  cendre: [['milo', 'Milo Arnaud', 12], ['samy', 'Samy Benhamou', 14], ['louka', 'Louka Fabre', 18]],
  revenants: [['ange', 'Ange Moretti', 13], ['idriss', 'Idriss Camara', 16], ['paul', 'Paul Germain', 20]],
};

/** Les armes : le talent qui définit un joueur, celui qu'on voit dans ses actions (les dribbleurs font des gestes fous). */
export const ARMES = {
  dribble: 'le dribble', frappe: 'la frappe', vitesse: 'la vitesse', passe: 'la passe', vision: 'la Ligne',
  volee: 'la volée', miroir: 'le miroir', defense: 'le mur', gardien: 'les réflexes',
};
const ARME_DE = { isaac: 'vision', kenzo: 'frappe', adem: 'passe', jonas: 'defense', bilal: 'gardien', valcour: 'dribble', ferret: 'defense', soren: 'miroir', gaspard: 'gardien', ancel: 'volee', haddad: 'passe', timeo: 'dribble', bensalem: 'vitesse' };
for (const [k, a] of Object.entries(ARME_DE)) PERSOS[k].arme = a;

/**
 * Les autres joueurs (les coéquipiers sans visage dessiné et les remplaçants) : un visage tiré de leur nom, toujours le même,
 * une arme, et `second` (ils ne sont pas dans les génériques). Ils peuvent parler pendant un face-à-face.
 */
const hache = (t) => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const PEAUX = ['#f2d3b8', '#e9c29b', '#d9a77c', '#c98d62', '#a86b45', '#7a4a2e', '#5c3a24', '#f5e1d0'];
const TEINTES = ['#151515', '#24150d', '#4a2c18', '#6b4a2b', '#a0522d', '#c9a227', '#1d1d1d', '#3b3b46'];
const COIFFES = ['meche', 'pics', 'boucles', 'court', 'rase', 'queue', 'longs', 'court'];
const YEUX = ['vif', 'fin', 'rond', 'fatigue'];
const ACCENTS = ['#ff3b3b', '#ffd400', '#4cc9f0', '#9be15d', '#ff9f1c', '#c77dff', '#2de2e6', '#ff5ca8'];
const ARMES_AUTRES = ['dribble', 'frappe', 'vitesse', 'passe', 'dribble', 'defense', 'vitesse', 'frappe'];
function figurant(cle, nom, club, banc) {
  const h = hache(cle + nom);
  PERSOS[cle] = {
    nom, role: banc ? `remplaçant, ${club.court}` : `joueur, ${club.court}`, second: true,
    peau: PEAUX[h % 8], cheveux: TEINTES[(h >>> 3) % 8], coiffure: COIFFES[(h >>> 6) % 8], yeux: YEUX[(h >>> 9) % 4], accent: ACCENTS[(h >>> 11) % 8],
    arme: (h >>> 14) % 9 === 0 ? 'gardien' : ARMES_AUTRES[(h >>> 15) % 8],
  };
}
for (const [k, c] of Object.entries(CLUBS)) {
  c.joueurs.forEach((jo, i) => { if (!PERSOS[jo.cle]) { figurant(jo.cle, jo.nom, c, false); if (i === 0) PERSOS[jo.cle].arme = 'gardien'; } });
  c.banc = (BANC[k] || []).map(([cle, nom, numero]) => { figurant(cle, nom, c, true); return { cle, nom, numero }; });
}

/** Les personnages principaux (pas les autres joueurs ni les remplaçants). */
export const estPrincipal = (cle) => !!PERSOS[cle] && !PERSOS[cle].second;

/** Les deux clubs d'un match (clés de CLUBS). */
export const equipesDuMatch = (sc) => sc.equipes || [sc.nous || 'moineaux', sc.match === 'entrainement' ? (sc.contre || 'quairouge') : sc.match];

/** Les personnages de la série gardent leur tête en 3D (vestiaire/joueur-anime.js). */
for (const c of Object.values(CLUBS)) for (const j of [...c.joueurs, ...c.banc]) j.look = PERSOS[j.cle];

/** Les clubs dans le moteur du foot : leur id (préfixé « v- ») → l'objet. */
export const CLUBS_MOTEUR = Object.fromEntries(Object.values(CLUBS).map((c) => [c.id, c]));

/** Prête les clubs de la série au moteur du foot (EQUIPE de shared/foot/equipes.js), sans toucher la liste des 16 équipes du jeu. */
export function preterClubs(EQUIPE) { for (const c of Object.values(CLUBS)) EQUIPE[c.id] = c; }

/**
 * VESTIAIRE — le Fort du Ressac : ses ailes (des « clubs » pour le moteur du foot), les équipes du dehors et les personnages.
 * Tout est inventé. Les clubs ont la même forme que ceux de PLEIN STADE (shared/foot/equipes.js) : la série les prête
 * au moteur du foot le temps d'un épisode (`preterClubs`), sans les ajouter aux 16 équipes du jeu.
 * Le moteur joue à cinq : dans une aile de onze numéros, les cinq premiers du Tableau jouent, les autres sont sur le banc.
 * Chaque joueur a une clé (`cle`) : les scènes parlent de « noe », « raphael »…
 */

const j = (cle, nom, numero, vedette = null) => ({ cle, nom, numero, vedette });
const kit = (fond, motif, motifC, short, bas, num) => ({ fond, motif, motifC, short, bas, num });

export const CLUBS = {
  grise: {
    id: 'v-grise', nom: 'Aile Grise', court: 'Aile Grise', abr: 'GRI', ville: 'Fort du Ressac',
    devise: 'On n’a rien. Donc on prend.',
    maillot: kit('#4a4f57', 'uni', '#1e3a8a', '#2b2f35', '#4a4f57', '#2f6bff'),
    exterieur: kit('#1e3a8a', 'uni', '#4a4f57', '#2b2f35', '#1e3a8a', '#e8e8e8'),
    gardien: '#ff7a1a',
    ecusson: { forme: 'bouclier', fond: '#2b2f35', fond2: '#4a4f57', motif: 'uni', symbole: 'vague', symboleC: '#2f6bff', bord: '#2f6bff' },
    style: 'contre',
    notes: { vitesse: 82, tir: 80, passe: 78, defense: 78, gardien: 78 },
    joueurs: [j('gaillard', 'Titouan Gaillard', 1), j('bastien', 'Bastien Rouaud', 4, 'defense'), j('malik', 'Malik Ferhat', 11, 'vitesse'), j('elio', 'Elio Marchand', 7, 'tir'), j('noe', 'Noé Varenne', 9, 'tir')],
  },
  chasubles: {
    id: 'v-chasubles', nom: 'Aile Grise · chasubles', court: 'Chasubles', abr: 'CHA', ville: 'Fort du Ressac',
    devise: 'Ceux qui attendent un numéro.',
    maillot: kit('#c6ff3b', 'uni', '#2b2f35', '#2b2f35', '#c6ff3b', '#2b2f35'),
    exterieur: kit('#2b2f35', 'uni', '#c6ff3b', '#2b2f35', '#2b2f35', '#c6ff3b'),
    gardien: '#3ad1c4',
    ecusson: { forme: 'rond', fond: '#2b2f35', fond2: '#c6ff3b', motif: 'uni', symbole: 'vague', symboleC: '#c6ff3b', bord: '#c6ff3b' },
    style: 'pressing',
    notes: { vitesse: 78, tir: 74, passe: 74, defense: 76, gardien: 74 },
    joueurs: [j('lemaire', 'Victor Lemaire', 1), j('dubois', 'Antoine Dubois', 2, 'defense'), j('rivault', 'Teddy Rivault', 3), j('ouedraogo', 'Sami Ouédraogo', 8), j('lefort', 'Gabin Lefort', 14)],
  },
  blanche: {
    id: 'v-blanche', nom: 'Aile Blanche', court: 'Aile Blanche', abr: 'BLA', ville: 'Fort du Ressac',
    devise: 'Le centre du monde.',
    maillot: kit('#f7f5ef', 'bande', '#d4af37', '#f7f5ef', '#d4af37', '#b8902a'),
    exterieur: kit('#d4af37', 'uni', '#f7f5ef', '#f7f5ef', '#d4af37', '#ffffff'),
    gardien: '#7b4dff',
    ecusson: { forme: 'bouclier', fond: '#f7f5ef', fond2: '#d4af37', motif: 'uni', symbole: 'couronne', symboleC: '#d4af37', bord: '#d4af37' },
    style: 'direct',
    notes: { vitesse: 84, tir: 90, passe: 82, defense: 80, gardien: 82 },
    joueurs: [j('aubert', 'Florian Aubert', 1), j('kessel', 'Dimitri Kessel', 3, 'defense'), j('belkadi', 'Yassine Belkadi', 8, 'passe'), j('clement', 'Arthur Clément', 7), j('raphael', 'Raphaël Desmarais', 10, 'tir')],
  },
  noire: {
    id: 'v-noire', nom: 'Aile Noire', court: 'Aile Noire', abr: 'NOI', ville: 'Fort du Ressac',
    devise: 'Vous êtes déjà où on vous attend.',
    maillot: kit('#121418', 'uni', '#bfe3f0', '#121418', '#bfe3f0', '#bfe3f0'),
    exterieur: kit('#bfe3f0', 'uni', '#121418', '#121418', '#bfe3f0', '#121418'),
    gardien: '#ffd400',
    ecusson: { forme: 'hexagone', fond: '#121418', fond2: '#bfe3f0', motif: 'uni', symbole: 'etoile', symboleC: '#bfe3f0', bord: '#bfe3f0' },
    style: 'court',
    notes: { vitesse: 80, tir: 80, passe: 90, defense: 84, gardien: 82 },
    joueurs: [j('roy', 'Maxence Roy', 1), j('toure', 'Ibrahim Touré', 5, 'defense'), j('caron', 'Lenny Caron', 8), j('menard', 'Jules Ménard', 11, 'vitesse'), j('octave', 'Octave Delaunay', 6, 'passe')],
  },
  rouge: {
    id: 'v-rouge', nom: 'Aile Rouge', court: 'Aile Rouge', abr: 'ROU', ville: 'Fort du Ressac',
    devise: 'Plus fort, plus haut, plus tôt.',
    maillot: kit('#a3161a', 'rayures', '#2b2b2b', '#2b2b2b', '#a3161a', '#ffffff'),
    exterieur: kit('#2b2b2b', 'uni', '#a3161a', '#2b2b2b', '#2b2b2b', '#a3161a'),
    gardien: '#3ad1c4',
    ecusson: { forme: 'hexagone', fond: '#2b2b2b', fond2: '#a3161a', motif: 'demi', symbole: 'flamme', symboleC: '#ffffff', bord: '#a3161a' },
    style: 'physique',
    notes: { vitesse: 80, tir: 84, passe: 76, defense: 86, gardien: 80 },
    joueurs: [j('lopes', 'Bryan Lopes', 1), j('girard', 'Mattéo Girard', 4, 'defense'), j('thierry', 'Romain Thierry', 7), j('petit', 'Nolan Petit', 10), j('kassim', 'Kassim N’Diaye', 9, 'tir')],
  },
  // Saison 2 : les 33 survivants mélangés en trois équipes.
  houle: {
    id: 'v-houle', nom: 'Équipe Houle', court: 'Houle', abr: 'HOU', ville: 'Fort du Ressac',
    devise: 'Trois rois, un seul ballon.',
    maillot: kit('#0f2a4a', 'bande', '#d4af37', '#0f2a4a', '#d4af37', '#ffffff'),
    exterieur: kit('#f7f5ef', 'bande', '#0f2a4a', '#0f2a4a', '#f7f5ef', '#0f2a4a'),
    gardien: '#ff4fa3',
    ecusson: { forme: 'rond', fond: '#0f2a4a', fond2: '#d4af37', motif: 'uni', symbole: 'vague', symboleC: '#d4af37', bord: '#d4af37' },
    style: 'direct',
    notes: { vitesse: 86, tir: 90, passe: 88, defense: 82, gardien: 84 },
    joueurs: [j('aubert', 'Florian Aubert', 1), j('toure', 'Ibrahim Touré', 5, 'defense'), j('octave', 'Octave Delaunay', 6, 'passe'), j('raphael', 'Raphaël Desmarais', 10, 'tir'), j('noe', 'Noé Varenne', 9, 'tir')],
  },
  ecume: {
    id: 'v-ecume', nom: 'Équipe Écume', court: 'Écume', abr: 'ECU', ville: 'Fort du Ressac',
    devise: 'On mousse, on déborde.',
    maillot: kit('#e8f7ff', 'chevron', '#18a7d9', '#18a7d9', '#e8f7ff', '#0d3c58'),
    exterieur: kit('#18a7d9', 'uni', '#e8f7ff', '#0d3c58', '#18a7d9', '#ffffff'),
    gardien: '#ff9f1c',
    ecusson: { forme: 'bouclier', fond: '#0d3c58', fond2: '#18a7d9', motif: 'uni', symbole: 'mouette', symboleC: '#e8f7ff', bord: '#18a7d9' },
    style: 'contre',
    notes: { vitesse: 90, tir: 86, passe: 82, defense: 82, gardien: 82 },
    joueurs: [j('roy', 'Maxence Roy', 1), j('kessel', 'Dimitri Kessel', 3, 'defense'), j('belkadi', 'Yassine Belkadi', 8, 'passe'), j('malik', 'Malik Ferhat', 11, 'vitesse'), j('kassim', 'Kassim N’Diaye', 9, 'tir')],
  },
  brisant: {
    id: 'v-brisant', nom: 'Équipe Brisant', court: 'Brisant', abr: 'BRI', ville: 'Fort du Ressac',
    devise: 'Tout se casse sur nous.',
    maillot: kit('#3b3b3f', 'demi', '#ff4d1a', '#3b3b3f', '#ff4d1a', '#ff4d1a'),
    exterieur: kit('#ff4d1a', 'uni', '#3b3b3f', '#3b3b3f', '#ff4d1a', '#3b3b3f'),
    gardien: '#1fb8bd',
    ecusson: { forme: 'hexagone', fond: '#3b3b3f', fond2: '#ff4d1a', motif: 'uni', symbole: 'tour', symboleC: '#ff4d1a', bord: '#ff4d1a' },
    style: 'physique',
    notes: { vitesse: 84, tir: 84, passe: 80, defense: 88, gardien: 84 },
    joueurs: [j('lopes', 'Bryan Lopes', 1), j('girard', 'Mattéo Girard', 4, 'defense'), j('caron', 'Lenny Caron', 8), j('menard', 'Jules Ménard', 11, 'vitesse'), j('clement', 'Arthur Clément', 7)],
  },
  cormorans: {
    id: 'v-cormorans', nom: 'Académie des Cormorans', court: 'Cormorans', abr: 'COR', ville: 'Port-Sablé',
    devise: 'Nous ne jouons pas. Nous travaillons.',
    maillot: kit('#0a0d14', 'uni', '#e6e6e6', '#0a0d14', '#0a0d14', '#e6e6e6'),
    exterieur: kit('#e6e6e6', 'uni', '#0a0d14', '#0a0d14', '#e6e6e6', '#0a0d14'),
    gardien: '#b6ff3b',
    ecusson: { forme: 'bouclier', fond: '#0a0d14', fond2: '#e6e6e6', motif: 'uni', symbole: 'aile', symboleC: '#e6e6e6', bord: '#e6e6e6' },
    style: 'pressing',
    notes: { vitesse: 92, tir: 90, passe: 92, defense: 92, gardien: 90 },
    joueurs: [j('faucher', 'Jérôme Faucher', 1), j('masson', 'Owen Masson', 4, 'defense'), j('blanc', 'Kérian Blanc', 8, 'passe'), j('ferreira', 'Tiago Ferreira', 11, 'vitesse'), j('lestrade', 'Hugo Lestrade', 10, 'tir')],
  },
  // Le film : le Onze du Ressac contre la Sélection.
  onze: {
    id: 'v-onze', nom: 'Le Onze du Ressac', court: 'Ressac', abr: 'RES', ville: 'Fort du Ressac',
    devise: 'Il n’y a que onze numéros.',
    maillot: kit('#14161a', 'bande', '#2f6bff', '#14161a', '#2f6bff', '#ffffff'),
    exterieur: kit('#2f6bff', 'uni', '#14161a', '#14161a', '#2f6bff', '#ffffff'),
    gardien: '#ff7a1a',
    ecusson: { forme: 'bouclier', fond: '#14161a', fond2: '#2f6bff', motif: 'uni', symbole: 'tour', symboleC: '#2f6bff', bord: '#ffffff' },
    style: 'direct',
    notes: { vitesse: 90, tir: 92, passe: 90, defense: 86, gardien: 86 },
    joueurs: [j('aubert', 'Florian Aubert', 1), j('malik', 'Malik Ferhat', 11, 'vitesse'), j('octave', 'Octave Delaunay', 6, 'passe'), j('raphael', 'Raphaël Desmarais', 10, 'tir'), j('noe', 'Noé Varenne', 9, 'tir')],
  },
  selection: {
    id: 'v-selection', nom: 'La Sélection · moins de 19 ans', court: 'Sélection', abr: 'SEL', ville: 'Le continent',
    devise: 'Le meilleur de tout le pays.',
    maillot: kit('#f2f2f2', 'bande', '#c8102e', '#1b2a5c', '#c8102e', '#1b2a5c'),
    exterieur: kit('#1b2a5c', 'uni', '#f2f2f2', '#1b2a5c', '#1b2a5c', '#ffffff'),
    gardien: '#8bd450',
    ecusson: { forme: 'rond', fond: '#1b2a5c', fond2: '#f2f2f2', motif: 'demi', symbole: 'etoile', symboleC: '#c8102e', bord: '#f2f2f2' },
    style: 'pressing',
    notes: { vitesse: 92, tir: 92, passe: 92, defense: 92, gardien: 92 },
    joueurs: [j('royer', 'Mathis Royer', 1), j('diallo', 'Ousmane Diallo', 4, 'defense'), j('fontaine', 'Lucas Fontaine', 9), j('elio', 'Elio Marchand', 7, 'tir'), j('kerval', 'Adrien Kerval', 10, 'tir')],
  },
  // Le film : les équipes de la Coupe de l'Estuaire, chacune avec ses stars.
  hvide: {
    id: 'v-hvide', nom: 'Académie de Hvide', court: 'Hvide', abr: 'HVI', ville: 'Hvide, le Grand Nord',
    devise: 'Le froid ne pardonne rien.',
    maillot: kit('#eef6ff', 'cerceaux', '#7cc4ff', '#eef6ff', '#7cc4ff', '#1d3c6e'),
    exterieur: kit('#1d3c6e', 'uni', '#eef6ff', '#1d3c6e', '#1d3c6e', '#eef6ff'),
    gardien: '#ffcf33',
    ecusson: { forme: 'bouclier', fond: '#1d3c6e', fond2: '#eef6ff', motif: 'uni', symbole: 'etoile', symboleC: '#7cc4ff', bord: '#eef6ff' },
    style: 'physique',
    notes: { vitesse: 93, tir: 90, passe: 88, defense: 95, gardien: 90 },
    joueurs: [j('nyland', 'Erik Nyland', 1), j('aldahl', 'Sven Aldahl', 5, 'defense'), j('berg', 'Mats Berg', 8, 'passe'), j('lund', 'Isko Lund', 11, 'vitesse'), j('holm', 'Viggo Holm', 9, 'tir')],
  },
  volcans: {
    id: 'v-volcans', nom: 'Les Volcans de Kaïra', court: 'Volcans', abr: 'KAI', ville: 'Kaïra, l’île noire',
    devise: 'Ce qui brûle ne s’éteint pas.',
    maillot: kit('#151012', 'rayures', '#ff5a1f', '#151012', '#ff5a1f', '#ffb000'),
    exterieur: kit('#ff5a1f', 'uni', '#151012', '#151012', '#ff5a1f', '#151012'),
    gardien: '#36e0ff',
    ecusson: { forme: 'rond', fond: '#151012', fond2: '#ff5a1f', motif: 'uni', symbole: 'flamme', symboleC: '#ff5a1f', bord: '#ffb000' },
    style: 'direct',
    notes: { vitesse: 92, tir: 97, passe: 90, defense: 88, gardien: 89 },
    joueurs: [j('tanoa', 'Ilan Tanoa', 1), j('cabral', 'Davi Cabral', 4, 'defense'), j('amaru', 'Tiko Amaru', 8, 'passe'), j('bel', 'Joaquín Bel', 7, 'tir'), j('saro', 'Teodor Saro', 9, 'tir')],
  },
};

/**
 * Les visages (dessinés en SVG par games/grand-ecran/vestiaire/visage.js) : peau, cheveux, coiffure, yeux, accent (la couleur de sa « marée »).
 * coiffure : meche, pics, boucles, court, rase, queue, longs, chauve ; yeux : vif, fin, rond, fatigue, lunettes.
 */
export const PERSOS = {
  noe: { nom: 'Noé Varenne', role: 'le 9 de l’Aile Grise, celui qui passait toujours', peau: '#ecc6a2', cheveux: '#4a2c18', coiffure: 'meche', yeux: 'vif', accent: '#2f6bff', cicatrice: true },
  raphael: { nom: 'Raphaël Desmarais', role: 'le Prince, numéro 1 du Tableau', peau: '#f5e1d0', cheveux: '#f1e6b8', coiffure: 'court', yeux: 'fin', accent: '#d4af37' },
  elio: { nom: 'Elio Marchand', role: 'le Clandestin, arrivé à la nage', peau: '#5c3a24', cheveux: '#111111', coiffure: 'boucles', yeux: 'rond', accent: '#9ff3ff' },
  octave: { nom: 'Octave Delaunay', role: 'le Géomètre de l’Aile Noire', peau: '#f2d3b8', cheveux: '#111111', coiffure: 'court', yeux: 'fin', accent: '#bfe3f0' },
  lhermitte: { nom: 'Augustin Lhermitte', role: 'le Gardien du Phare, directeur du Fort', peau: '#e6c3a3', cheveux: '#9a9a9a', coiffure: 'queue', yeux: 'fatigue', accent: '#fff3b0' },
  malik: { nom: 'Malik Ferhat', role: 'la flèche de l’Aile Grise', peau: '#c98d62', cheveux: '#111111', coiffure: 'rase', yeux: 'vif', accent: '#9be15d' },
  bastien: { nom: 'Bastien Rouaud', role: 'le Verrou de l’Aile Grise, cuisinier de l’aile', peau: '#e8b896', cheveux: '#6b4a2b', coiffure: 'boucles', yeux: 'rond', accent: '#ff9f1c' },
  kassim: { nom: 'Kassim N’Diaye', role: 'le canon de l’Aile Rouge', peau: '#7a4a2e', cheveux: '#0d0d0d', coiffure: 'pics', yeux: 'fin', accent: '#ff3b3b', cicatrice: true },
  lestrade: { nom: 'Hugo Lestrade', role: 'le capitaine des Cormorans', peau: '#f1d2b4', cheveux: '#3b3b46', coiffure: 'longs', yeux: 'fin', accent: '#e6e6e6' },
  kerval: { nom: 'Adrien Kerval', role: 'le capitaine de la Sélection', peau: '#e2b48f', cheveux: '#a0522d', coiffure: 'meche', yeux: 'vif', accent: '#c8102e' },
  lou: { nom: 'Lou Varenne', role: 'le petit frère de Noé', peau: '#ecc6a2', cheveux: '#4a2c18', coiffure: 'boucles', yeux: 'rond', accent: '#2f6bff' },
  saro: { nom: 'Teodor Saro', role: 'l’Éruption, le 9 des Volcans de Kaïra', peau: '#8a5a3c', cheveux: '#1a0f0a', coiffure: 'pics', yeux: 'fin', accent: '#ff5a1f' },
  bel: { nom: 'Joaquín Bel', role: 'le Funambule, le 7 des Volcans de Kaïra', peau: '#d9a77c', cheveux: '#2b1a10', coiffure: 'queue', yeux: 'rond', accent: '#ffb000' },
  aldahl: { nom: 'Sven Aldahl', role: 'le Géant blanc, capitaine de Hvide', peau: '#f6e3d6', cheveux: '#f4f0e0', coiffure: 'rase', yeux: 'fatigue', accent: '#7cc4ff' },
  lund: { nom: 'Isko Lund', role: 'l’Éclair, le 11 de Hvide', peau: '#f1d6c2', cheveux: '#e8c27a', coiffure: 'meche', yeux: 'vif', accent: '#c9f3ff' },
  desmarais: { nom: 'Jean Desmarais', role: 'l’ancien arbitre', peau: '#ead0b8', cheveux: '#dcdcdc', coiffure: 'court', yeux: 'lunettes', accent: '#d4af37', vieux: true },
};

/**
 * Le banc : les numéros d'une aile qui ne jouent pas. Quand un joueur n'est pas là (pas encore arrivé dans l'histoire, éliminé,
 * ou cité dans `absents` d'une scène), un remplaçant joue à sa place : il est ravi, c'est sa chance de grimper au Tableau (etoffer.js).
 */
export const BANC = {
  grise: [['vidal', 'Elias Vidal', 2], ['picard', 'Ethan Picard', 5], ['breal', 'Nathan Bréal', 3], ['achour', 'Rayan Achour', 6], ['leclerc', 'Tom Leclerc', 8]],
  chasubles: [['tazi', 'Ismaël Tazi', 18], ['grand', 'Mathis Grand', 19], ['faure', 'Enzo Faure', 20]],
  blanche: [['lacroix', 'Cyprien Lacroix', 2], ['haddi', 'Wassim Haddi', 5], ['pruvost', 'Jules Pruvost', 11]],
  noire: [['kessler', 'Ilan Kessler', 2], ['pereira', 'Sacha Pereira', 7], ['bihan', 'Gaël Le Bihan', 9]],
  rouge: [['cornec', 'Yann Cornec', 2], ['marchetti', 'Lenny Marchetti', 6], ['ouali', 'Zakaria Ouali', 11]],
  houle: [['vallet', 'Oscar Vallet', 2], ['brunel', 'Axel Brunel', 7], ['saidi', 'Mehdi Saïdi', 8]],
  ecume: [['gaillot', 'Victor Gaillot', 2], ['arnaud', 'Milo Arnaud', 6], ['benhamou', 'Samy Benhamou', 7]],
  brisant: [['fabre', 'Louka Fabre', 3], ['moretti', 'Ange Moretti', 9], ['camara', 'Idriss Camara', 10]],
  cormorans: [['germain', 'Paul Germain', 7], ['danjou', 'Loris Danjou', 9], ['ferrier', 'Naël Ferrier', 14]],
  onze: [['gaillard', 'Titouan Gaillard', 16], ['kessel', 'Dimitri Kessel', 3], ['kassim', 'Kassim N’Diaye', 19]],
  selection: [['treguer', 'Malo Treguer', 12], ['cordier', 'Baptiste Cordier', 14], ['roche', 'Yanis Roche', 18]],
  hvide: [['strand', 'Oskar Strand', 3], ['lindqvist', 'Aksel Lindqvist', 14], ['eide', 'Jonas Eide', 17]],
  volcans: [['moana', 'Rafe Moana', 5], ['quispe', 'Leo Quispe', 10], ['nkosi', 'Sipho Nkosi', 15]],
};

/** Les armes : le talent qui définit un joueur, celui qu'on voit dans ses actions (les dribbleurs font des gestes fous). */
export const ARMES = {
  dribble: 'le dribble sauvage', frappe: 'la frappe totale', vitesse: 'la ligne droite', passe: 'la passe prédictive', vision: 'le Dernier Pas',
  volee: 'la volée', miroir: 'le miroir', defense: 'le Verrou', gardien: 'les réflexes',
};
const ARME_DE = { noe: 'vision', raphael: 'frappe', elio: 'dribble', octave: 'passe', malik: 'vitesse', bastien: 'defense', kassim: 'volee', lestrade: 'miroir', kerval: 'frappe', saro: 'frappe', bel: 'dribble', aldahl: 'defense', lund: 'vitesse' };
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
  if (PERSOS[cle]) return;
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
export const equipesDuMatch = (sc) => sc.equipes || [sc.nous || 'grise', sc.match === 'entrainement' ? (sc.contre || 'chasubles') : sc.match];

/** Les personnages de la série gardent leur tête en 3D (vestiaire/joueur-anime.js). */
for (const c of Object.values(CLUBS)) for (const j of [...c.joueurs, ...c.banc]) j.look = PERSOS[j.cle];

/** Les clubs dans le moteur du foot : leur id (préfixé « v- ») → l'objet. */
export const CLUBS_MOTEUR = Object.fromEntries(Object.values(CLUBS).map((c) => [c.id, c]));

/** Prête les clubs de la série au moteur du foot (EQUIPE de shared/foot/equipes.js), sans toucher la liste des 16 équipes du jeu. */
export function preterClubs(EQUIPE) { for (const c of Object.values(CLUBS)) EQUIPE[c.id] = c; }

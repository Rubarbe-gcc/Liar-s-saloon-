/**
 * SCEAU — les sorciers jouables et les boss (tous inventés).
 *
 * Chaque sorcier a son élément, son style (des multiplicateurs), sa frappe,
 * son Territoire (des règles qui changent quand il se referme sur l'arène)
 * et son signe des mains pour l'ouvrir.
 *
 * Module partagé, sans DOM.
 */

export const SORCIERS = [
  {
    id: 'ysolde', nom: 'Ysolde Brasefer', surnom: 'la Forge', element: 'feu',
    couleurs: { robe: '#7a1c10', accent: '#ff7a1a', peau: '#e9b48c', cheveux: '#2a120c' }, chapeau: 'pointu',
    style: 'Puissance : des étincelles en éventail, la boule de feu qui se charge, un mur qui brûle, un bond qui explose.',
    mult: { pv: 1, vitesse: 0.96, frappe: 1.1, sorts: 1.55, feu: 1.1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 9, feu: 0.5, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
    frappe: 'Paume de braise', sorts: ['etincelles', 'boule-feu', 'mur-flammes', 'bond-braise'],
    territoire: { k: 'forge', nom: 'La Forge Ardente', effet: 'Le sol brûle l’adversaire ; tout ce que tu charges part chargé à fond.', signe: 'paumes', ciel: '#2b0700', brume: '#5a1405', sol: '#3a1006', lumiere: '#ff6a1a' },
    devise: 'Tout ce qui tient debout finit par fondre.',
  },
  {
    id: 'corentin', nom: 'Corentin Vif', surnom: 'l’Orage', element: 'foudre',
    couleurs: { robe: '#1b2a6b', accent: '#6fe3ff', peau: '#d9a57c', cheveux: '#e9e3c8' }, chapeau: 'capuche',
    style: 'Vitesse : des éclairs instantanés (ils brisent ce qui se prépare), la foudre qui frappe deux fois, un champ qui paralyse, un pas d’éclair.',
    mult: { pv: 0.88, vitesse: 1.08, frappe: 0.95, feu: 0.85, eclair: 1.1, givre: 1, mur: 0.9, mine: 1, dash: 1, recEclair: 0.82 },
    ia: { distance: 11, feu: 0.2, eclair: 0.6, givre: 0.15, mine: 0.1, mur: 0.05 },
    frappe: 'Revers d’étincelles', sorts: ['eclair', 'chaine', 'statique', 'pas-eclair'],
    territoire: { k: 'ciel', nom: 'Le Ciel Fendu', effet: 'Tes éclairs ne se rechargent presque plus et sonnent à chaque fois.', signe: 'triangle', ciel: '#06081f', brume: '#1a2366', sol: '#141a3a', lumiere: '#7fe9ff' },
    devise: 'Le tonnerre arrive toujours après moi.',
  },
  {
    id: 'maelle', nom: 'Maëlle Givrenuit', surnom: 'Nuit Blanche', element: 'givre',
    couleurs: { robe: '#1d4a5e', accent: '#bff3ff', peau: '#f1d2bd', cheveux: '#f4fbff' }, chapeau: 'diademe',
    style: 'Contrôle : des aiguilles et une lance qui ralentissent, un mur de glace, un sol gelé autour d’elle.',
    mult: { pv: 1.3, vitesse: 1.02, frappe: 1, sorts: 2, feu: 1.05, eclair: 1.05, givre: 1.6, mur: 1.1, mine: 1, dash: 0, recGivre: 0.55, lent: 1.3 },
    ia: { distance: 10, feu: 0.25, eclair: 0.3, givre: 0.5, mine: 0.15, mur: 0.1 },
    frappe: 'Coude de verglas', sorts: ['aiguilles', 'lance-givre', 'mur-glace', 'sol-gele'],
    territoire: { k: 'lac', nom: 'Le Lac Immobile', effet: 'L’adversaire s’enlise et ne peut plus esquiver ; ce qui le ralentit le fige net.', signe: 'coupe', ciel: '#0d1c2a', brume: '#9fd8ee', sol: '#bfe6f5', lumiere: '#d8f6ff' },
    devise: 'Le silence a la couleur de la neige.',
  },
  {
    id: 'tobias', nom: 'Tobias Racine', surnom: 'le Menhir', element: 'pierre',
    couleurs: { robe: '#4a3b22', accent: '#e0b25a', peau: '#b07a52', cheveux: '#1d1711' }, chapeau: 'large',
    style: 'Résistance : plus de vie, des pierres qui repoussent, un rocher qui se charge, un rempart solide, un séisme à sauter.',
    mult: { pv: 1.35, vitesse: 0.95, frappe: 1.2, sorts: 1.3, feu: 0.9, eclair: 0.9, givre: 0.9, mur: 2, mine: 1, dash: 0, recMur: 0.6 },
    ia: { distance: 3, feu: 0.15, eclair: 0.2, givre: 0.1, mine: 0.15, mur: 0.2 },
    frappe: 'Poing de granit', sorts: ['jet-pierre', 'rocher', 'rempart', 'seisme'],
    territoire: { k: 'menhirs', nom: 'Le Cercle des Menhirs', effet: 'Tu encaisses moins de la moitié des coups ; l’adversaire, lourd comme la pierre, ne saute plus.', signe: 'poings', ciel: '#1d1a12', brume: '#6b5a3a', sol: '#5a4a30', lumiere: '#f0c060' },
    devise: 'Je ne recule pas. Le monde contourne.',
  },
  {
    id: 'selene', nom: 'Sélène Filencre', surnom: 'l’Encre', element: 'encre',
    couleurs: { robe: '#2a1240', accent: '#c56bff', peau: '#c99a86', cheveux: '#0d0612' }, chapeau: 'voile',
    style: 'Pièges : un trait rapide, quatre mines, un fil qui ramène l’adversaire, une plongée vers sa mine.',
    mult: { pv: 1.05, vitesse: 1.1, frappe: 1.2, feu: 0.95, eclair: 1.05, givre: 1, mur: 1, mine: 1.2, dash: 0, mines: 4 },
    ia: { distance: 2.5, feu: 0.15, eclair: 0.25, givre: 0.2, mine: 0.3, mur: 0.05 },
    frappe: 'Griffe d’encre', sorts: ['trait-encre', 'mine-encre', 'fil', 'plongee'],
    territoire: { k: 'encre', nom: 'La Toile d’Encre', effet: 'Des mines éclosent sous les pas de l’adversaire ; tes coups te soignent.', signe: 'croix', ciel: '#0a0410', brume: '#3a1458', sol: '#140820', lumiere: '#c56bff' },
    devise: 'Chaque pas laisse une tache. Je la lis.',
  },
  {
    id: 'bastien', nom: 'Bastien Poingfer', surnom: 'le Gong', element: 'onde', passif: 'resonance',
    couleurs: { robe: '#5a3a12', accent: '#ffc94a', peau: '#c68a62', cheveux: '#3a2410' }, chapeau: 'bandeau',
    style: 'Bagarreur : chaque coup qui touche fait vibrer le suivant (jusqu’à +48 %) ; paume d’onde, Grand Gong à charger, ruée, garde qui rend les coups.',
    mult: { pv: 1.05, vitesse: 1.1, frappe: 0.92, feu: 0.9, eclair: 1, givre: 0.95, mur: 1, mine: 0.9, dash: 1 },
    ia: { distance: 2.2, feu: 0.15, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
    frappe: 'Gong de bronze', sorts: ['paume', 'gong', 'ruee', 'garde'],
    territoire: { k: 'echos', nom: 'L’Arène des Échos', effet: 'Chacun de tes coups frappe une seconde fois, une demi-seconde plus tard.', signe: 'gong', ciel: '#1f1404', brume: '#6a4a12', sol: '#2a1c08', lumiere: '#ffd36a' },
    devise: 'Un coup, c’est un son. Moi, je joue la chanson.',
  },
  {
    id: 'isaure', nom: 'Isaure Lointaine', surnom: 'l’Astre', element: 'gravité', passif: 'orbite',
    couleurs: { robe: '#13204a', accent: '#ffb37a', peau: '#8a5a3e', cheveux: '#a2381f' }, chapeau: 'couronne',
    style: 'Gravité : un sort lancé sur elle se met en orbite autour d’elle, Sort 1 le relance ; météore, petit puits, allègement, pas d’étoile.',
    mult: { pv: 1, vitesse: 1, frappe: 0.9, sorts: 1.6, feu: 1, eclair: 0.95, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 10, feu: 0.4, eclair: 0.3, givre: 0.15, mine: 0.2, mur: 0.05 },
    frappe: 'Paume de marée', sorts: ['meteore', 'puits', 'allegement', 'pas-etoile'],
    territoire: { k: 'puits', nom: 'Le Puits des Étoiles', effet: 'L’adversaire flotte et glisse vers toi ; ton esquive devient un saut d’étoile (vers ta mine, ou dans son dos).', signe: 'orbite', ciel: '#020616', brume: '#1b2a5a', sol: '#060a1e', lumiere: '#ffb37a' },
    devise: 'Tout finit par tomber. Surtout vers moi.',
  },
  {
    id: 'aldric', nom: 'Aldric Miroitant', surnom: 'le Prisme', element: 'verre', passif: 'prisme',
    couleurs: { robe: '#2d3640', accent: '#9ffcd8', peau: '#e4c2a8', cheveux: '#5b6470' }, chapeau: 'prisme',
    style: 'Ricochets : tous ses projectiles rebondissent ; éclat, rayon qui traverse tout, mur miroir qui renvoie, pas de côté.',
    mult: { pv: 0.88, vitesse: 1, frappe: 0.95, sorts: 0.95, feu: 0.95, eclair: 0.95, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 9, feu: 0.35, eclair: 0.3, givre: 0.3, mine: 0.1, mur: 0.05 },
    frappe: 'Tranche de prisme', sorts: ['eclat', 'prisme', 'mur-miroir', 'reflet'],
    territoire: { k: 'miroirs', nom: 'Le Palais des Miroirs', effet: 'Chacun de tes sorts part deux fois : un reflet le relance depuis le dos de l’adversaire.', signe: 'prisme', ciel: '#0c1418', brume: '#5fa89a', sol: '#1a2a2e', lumiere: '#b8fff0' },
    devise: 'Regarde bien. Lequel de nous deux est le vrai ?',
  },
];
export const SORCIER = Object.fromEntries(SORCIERS.map((s) => [s.id, s]));
/** Les incantations, dites pendant que le dôme se referme (trois lignes, la dernière nomme le Territoire). */
export const INCANTATIONS = {
  forge: ['Le fer se souvient du feu.', 'Que chaque braise devienne une enclume.', 'Referme-toi, Forge Ardente.'],
  ciel: ['La foudre ne demande jamais la permission.', 'Le ciel a une fissure, et c’est moi qui la tiens.', 'Ouvre-toi, Ciel Fendu.'],
  lac: ['L’eau qui dort ne pardonne rien.', 'Sous la glace, le temps se couche.', 'Fige-toi, Lac Immobile.'],
  menhirs: ['Les pierres étaient là avant nous.', 'Elles seront encore là après toi.', 'Lève-toi, Cercle des Menhirs.'],
  encre: ['Chaque mot que j’écris est un piège.', 'Chaque pas que tu fais, je l’ai déjà dessiné.', 'Déplie-toi, Toile d’Encre.'],
  echos: ['Frappe une cloche, elle répond.', 'Frappe-moi, et c’est toi qui sonnes.', 'Résonne, Arène des Échos.'],
  puits: ['Les étoiles ne courent jamais.', 'Elles attendent que tout tombe vers elles.', 'Creuse-toi, Puits des Étoiles.'],
  miroirs: ['Un reflet ne ment pas.', 'Il arrive juste de l’autre côté.', 'Éclaire-toi, Palais des Miroirs.'],
};
export const TERRITOIRES = Object.fromEntries(SORCIERS.map((s) => [s.territoire.k, { ...s.territoire, sorcier: s.id, couleur: s.couleurs.accent, incantation: INCANTATIONS[s.territoire.k] }]));

/** Les trois difficultés des boss : W allonge (ou raccourcit) les préparations, dg règle ses dégâts. */
export const DIFFICULTES = [
  { nom: 'Facile', W: 1.35, dg: 0.7 },
  { nom: 'Normal', W: 1, dg: 1 },
  { nom: 'Difficile', W: 0.78, dg: 1.3 },
];

/** Les boss (d'autres suivront : une entrée ici, et ses attaques dans combat.js). */
export const BOSS = {
  megalithe: {
    id: 'megalithe', nom: 'Mégalithe', titre: 'le Géant des Runes',
    pv: [1100, 1600, 2200], r: 2, h: 6.5, vitesse: 2.4,
    couleurs: { pierre: '#77705f', mousse: '#4d6b30', rune: '#ffb347' },
    texte: 'Un géant de pierres levées, réveillé par les runes gravées dans ses os. Saute ses ondes, renvoie ses rochers au bouclier.',
  },
};

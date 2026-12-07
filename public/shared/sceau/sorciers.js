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
    mult: { pv: 1.0, vitesse: 1.1, frappe: 0.92, feu: 0.9, eclair: 1, givre: 0.95, mur: 1, mine: 0.9, dash: 1 },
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
  {
    id: 'lysandre', nom: 'Lysandre Taillevent', surnom: 'la Lame', element: 'tranchant', passif: 'entaille',
    couleurs: { robe: '#1c1a22', accent: '#ff3d4a', peau: '#d8a888', cheveux: '#0c0a0e' }, chapeau: 'catogan',
    style: 'Tranchant : ses frappes et ses croissants ouvrent une entaille qui saigne ; croissants d’air en éventail, entaille au sol à sauter, tourbillon de lames à charger, pas tranchant qui coupe au passage.',
    mult: { pv: 0.95, vitesse: 1.06, frappe: 1.05, sorts: 1.3, feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 5, feu: 0.35, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
    frappe: 'Revers tranchant', sorts: ['croissants', 'entaille', 'tourbillon', 'pas-tranchant'],
    territoire: { k: 'epees', nom: 'Le Champ des Mille Épées', effet: 'Chacun de tes coups ouvre une entaille qui saigne fort ; des épées tombent du ciel sur l’adversaire.', signe: 'lame', ciel: '#2a0508', brume: '#6a1a1a', sol: '#3a0c0c', lumiere: '#ff4a3a' },
    devise: 'Je ne frappe qu’une fois. Le reste, c’est le vent.',
  },
  {
    id: 'ilian', nom: 'Ilian Vasteval', surnom: 'l’Horizon', element: 'espace',
    couleurs: { robe: '#8e929c', accent: '#7a8cff', peau: '#e2b896', cheveux: '#5a1a1e' }, chapeau: 'anneaux',
    style: 'Espace : ses portails lancent ses sorts depuis le dos de l’adversaire ; portail, repli en arrière, lentille (rayon), écrasement (zone qui ralentit et broie).',
    mult: { pv: 0.92, vitesse: 1.02, frappe: 0.9, sorts: 1.15, feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 10, feu: 0.4, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
    frappe: 'Paume du lointain', sorts: ['portail', 'repli', 'lentille', 'ecrasement'],
    territoire: { k: 'horizon', nom: 'L’Horizon Plié', effet: 'Les sorts de l’adversaire sont avalés par des portails et lui reviennent dessus ; les tiens partent de son dos.', signe: 'cadre', ciel: '#0a0c22', brume: '#3a3f7a', sol: '#151832', lumiere: '#9aa8ff' },
    devise: 'La distance, c’est juste un pli que personne n’a encore fait.',
  },
  {
    id: 'vesna', nom: 'Vesna Pétrisse', surnom: 'la Sculptrice', element: 'glaise',
    couleurs: { robe: '#6a5240', accent: '#ffa36a', peau: '#c99070', cheveux: '#c8c4bc' }, chapeau: 'glaise',
    style: 'Métamorphose : son bras s’allonge pour attraper, des éclats de glaise qui ralentissent, des statuettes-pièges, une peau de pierre qui rend les coups.',
    mult: { pv: 0.9, vitesse: 0.96, frappe: 0.95, sorts: 1.1, feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 3, feu: 0.3, eclair: 0.25, givre: 0.2, mine: 0.25, mur: 0.05 },
    frappe: 'Poing modelé', sorts: ['bras-long', 'eclats-glaise', 'statuette', 'peau-pierre'],
    territoire: { k: 'atelier', nom: 'L’Atelier des Formes', effet: 'Tu grandis : tes frappes portent plus loin et tu encaisses moins ; l’adversaire se fige peu à peu dans la glaise.', signe: 'modele', ciel: '#1e140c', brume: '#6a4a30', sol: '#3a2a1c', lumiere: '#ffb37a' },
    devise: 'Tout a une forme. Je choisis laquelle.',
  },
  {
    id: 'oriane', nom: 'Oriane Sèveronce', surnom: 'la Ronce', element: 'végétal',
    couleurs: { robe: '#1e4a24', accent: '#ff5a9a', peau: '#e8b896', cheveux: '#3a6a2a' }, chapeau: 'ronces',
    style: 'Emprise : des épines qui ralentissent, une liane qui attrape, une haie qui griffe, une floraison qui pousse sous l’adversaire.',
    mult: { pv: 0.95, vitesse: 1, frappe: 0.95, sorts: 1.3, feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 8, feu: 0.4, eclair: 0.25, givre: 0.2, mine: 0.1, mur: 0.05 },
    frappe: 'Fouet d’épines', sorts: ['epines', 'liane', 'haie', 'floraison'],
    territoire: { k: 'jardin', nom: 'Le Jardin des Ronces', effet: 'Des ronces jaillissent sous l’adversaire et le retiennent ; toi, tu reprends des forces.', signe: 'eclosion', ciel: '#0c1a0c', brume: '#2a4a2a', sol: '#1a2a14', lumiere: '#ff7ab0' },
    devise: 'Tout ce qui pousse finit par serrer.',
  },
  {
    id: 'gaspard', nom: 'Gaspard Clepsydre', surnom: 'le Sablier', element: 'temps',
    couleurs: { robe: '#4a3a1a', accent: '#ffd06a', peau: '#d8a47e', cheveux: '#e8e0d0' }, chapeau: 'sablier',
    style: 'Le temps : des grains qui filent par deux, un sable mouvant qui englue, un retour en arrière pour fuir, l’heure qui sonne et éclate.',
    mult: { pv: 1.05, vitesse: 0.98, frappe: 1.05, sorts: 2, feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 10, feu: 0.45, eclair: 0.25, givre: 0.2, mine: 0.15, mur: 0.05 },
    frappe: 'Revers de l’aiguille', sorts: ['grains', 'sable-mouvant', 'retour', 'heure'],
    territoire: { k: 'clepsydre', nom: 'Le Sablier Renversé', effet: 'L’adversaire bouge au ralenti ; tes sorts se rechargent deux fois plus vite.', signe: 'sablier', ciel: '#1a140a', brume: '#5a4a2a', sol: '#3a2e18', lumiere: '#ffd06a' },
    devise: 'Tu as tout ton temps. C’est moi qui le tiens.',
  },
  {
    id: 'nell', nom: 'Nell Fauvelune', surnom: 'la Meute', element: 'lune',
    couleurs: { robe: '#2a3048', accent: '#a8d8ff', peau: '#e4b494', cheveux: '#d8dce8' }, chapeau: 'oreilles',
    style: 'La chasse : un loup-esprit qui traque, des griffes de près, un bond de fauve qui renverse, un hurlement qui court au sol.',
    mult: { pv: 0.9, vitesse: 1.08, frappe: 1.05, sorts: 1.2, feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
    ia: { distance: 4, feu: 0.35, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
    frappe: 'Griffe de lune', sorts: ['loup', 'griffes', 'bond-fauve', 'hurlement'],
    territoire: { k: 'meute', nom: 'La Nuit de la Meute', effet: 'Tu cours plus vite ; des loups-esprits sortent de la nuit et chassent l’adversaire.', signe: 'hurle', ciel: '#060a18', brume: '#1a2440', sol: '#10162a', lumiere: '#bfe4ff' },
    devise: 'Je ne chasse jamais seule.',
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
  epees: ['Une lame ne demande jamais pourquoi.', 'Mille lames ne demandent plus rien.', 'Plante-toi, Champ des Mille Épées.'],
  horizon: ['Tout ce qui est loin peut se replier.', 'Tout ce que tu lances finit par revenir.', 'Referme-toi, Horizon Plié.'],
  atelier: ['Chaque chose attend sa forme.', 'Toi, je vais te finir à la main.', 'Ouvre-toi, Atelier des Formes.'],
  jardin: ['Une graine ne demande que de la patience.', 'La mienne a attendu sous tes pieds.', 'Fleuris, Jardin des Ronces.'],
  clepsydre: ['Chaque grain tombe à son heure.', 'La tienne vient de sonner.', 'Retourne-toi, Sablier Renversé.'],
  meute: ['La lune ne chasse pas.', 'Elle éclaire ceux qui chassent pour elle.', 'Lève-toi, Nuit de la Meute.'],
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

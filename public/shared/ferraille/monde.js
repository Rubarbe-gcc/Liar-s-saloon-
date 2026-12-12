/**
 * FERRAILLE — le monde de la série (tout est inventé : personnages, robots, ligue, villes).
 * Dans un futur proche, les humains ne boxent plus : les robots boxent à leur place, des parkings de foire jusqu'à
 * la grande Ligue des Machines. Nadia Ferrand, ancienne boxeuse ruinée, pilote des robots de casse dans les combats
 * clandestins. Cet été, elle doit garder Léo, son neveu de onze ans. Dans la casse de Gaspard, ils trouvent le Moineau,
 * un vieux robot d'entraînement fait pour encaisser.
 *
 * PERSOS[cle] (les humains) : nom, court, couleur (l'accent), voix, visage (le format de fildelame/visage.js :
 *   peau, cheveux { coupe, couleur }, yeux { couleur, forme }, marque, femme, tenue { moderne, col, veste, capuche }).
 * ROBOTS[cle] : nom, court, couleur, modele, style (STYLES de la boxe), categorie, notes [puissance, vitesse, endurance,
 *   défense, menton], couleurs [short, gants, liseré], robot { corps, plaque, yeux, forme, crete }, tete (pour le portrait :
 *   'rond', 'carre', 'casque', 'monolithe', 'machoire', 'triple'), pilote.
 */

import { BOXEUR } from '../boxe/boxeurs.js';

const V = (peau, coupe, cheveux, yeux, forme, extra = {}) => ({ peau, cheveux: { coupe, couleur: cheveux }, yeux: { couleur: yeux, forme }, ...extra });
const M = (col, extra = {}) => ({ moderne: true, col, ...extra });

export const PERSOS = {
  nadia: { nom: 'Nadia Ferrand', court: 'Nadia', couleur: '#ff6b3d', voix: 'femme',
    visage: V('#e9c2a2', 'carre', '#2a1d1a', '#6b4a2e', 'fin', { femme: true, marque: 'cicatrice-joue', tenue: M('#30343c', { veste: '#5a3424' }) }) },
  leo: { nom: 'Léo Castel', court: 'Léo', couleur: '#ffd23f', voix: 'enfant',
    visage: V('#f3d3b8', 'pics', '#7a4a22', '#3c8dd8', 'rond', { tenue: M('#f2c230', { capuche: true }) }) },
  gaspard: { nom: 'Gaspard Okoye', court: 'Gaspard', couleur: '#8fd16a', voix: 'vieux',
    visage: V('#6e4a32', 'chauve', '#e8e8e8', '#3a2a1a', 'rond', { marque: 'barbe-blanche', tenue: M('#3d5a7a', { veste: '#24384e' }) }) },
  sabatier: { nom: 'Ricky Sabatier', court: 'Sabatier', couleur: '#d4af37', voix: 'grave',
    visage: V('#e0b896', 'long-attache', '#141414', '#2a2a2a', 'fin', { marque: 'barbe', tenue: M('#141414', { veste: '#5a1a2a' }) }) },
  kessler: { nom: 'Ilse Kessler', court: 'Kessler', couleur: '#bfe6ff', voix: 'froid',
    visage: V('#f4e2d8', 'carre', '#eef2f6', '#7fb8d8', 'fin', { femme: true, marque: 'lunettes', tenue: M('#f4f6f8', { veste: '#dfe6ee' }) }) },
  morel: { nom: 'Augustin Morel', court: 'Morel', couleur: '#e05a5a', voix: 'grave',
    visage: V('#efcdb4', 'court', '#6a6a6a', '#4a5a6a', 'fin', { marque: 'rides', tenue: M('#1d2433', { veste: '#2a3346' }) }) },
  camille: { nom: 'Camille Castel', court: 'Camille', couleur: '#7fd6c8', voix: 'doux',
    visage: V('#efcfb6', 'queue', '#2a1d1a', '#3c8dd8', 'rond', { femme: true, tenue: M('#2a6a8a', { veste: '#e8e2d0' }) }) },
  dede: { nom: 'Dédé Lagrange', court: 'Dédé', couleur: '#ff9a3d', voix: 'rauque',
    visage: V('#e8b08a', 'rase', '#8a5a2a', '#4a3a2a', 'rond', { marque: 'barbe', tenue: M('#8a2a2a') }) },
  veuve: { nom: 'La Veuve', court: 'La Veuve', couleur: '#b04aff', voix: 'froid',
    visage: V('#e8d0c4', 'long', '#0e0e14', '#a04aff', 'fin', { femme: true, tenue: M('#0e0e14', { veste: '#2a1a3a' }) }) },
  selma: { nom: 'Selma Ortiz', court: 'Selma', couleur: '#ff4f6e', voix: 'doux',
    visage: V('#c99470', 'couettes', '#1a1210', '#2a1a10', 'rond', { femme: true, tenue: M('#f4f4f4', { veste: '#c81e3c' }) }) },
  bruno: { nom: 'Bruno Kalache', court: 'Bruno', couleur: '#9a7aff', voix: 'grave',
    visage: V('#d8a880', 'herisse', '#2a1a2a', '#2a1a2a', 'rond', { marque: 'bandeau', tenue: M('#3a2a5a') }) },
  roche: { nom: 'Ivan Roche', court: 'Roche', couleur: '#c8a8ff', voix: 'rauque',
    visage: V('#d8b090', 'rase', '#3a3a3a', '#5a4a7a', 'fin', { marque: 'cicatrice-joue', tenue: M('#2a1a4a', { veste: '#4a2a8a' }) }) },
  speaker: { nom: 'Le speaker', court: 'Speaker', couleur: '#ffffff', voix: 'speaker',
    visage: V('#efcdb4', 'court', '#1a1a1a', '#2a2a2a', 'rond', { tenue: M('#101010', { veste: '#7a1020' }) }) },
  journaliste: { nom: 'Une journaliste', court: 'Journaliste', couleur: '#c8d0e0', voix: 'doux',
    visage: V('#f0d0b8', 'chignon', '#4a2a1a', '#4a3a2a', 'rond', { femme: true, tenue: M('#3a4a6a') }) },
  homme: { nom: 'Un homme de main', court: 'Homme de main', couleur: '#8a8a8a', voix: 'grave',
    visage: V('#c89a78', 'rase', '#1a1a1a', '#1a1a1a', 'fin', { tenue: M('#202020') }) },
  arbitre: { nom: 'L’arbitre', court: 'Arbitre', couleur: '#f4f4f4', voix: 'grave',
    visage: V('#e8c0a0', 'court', '#9a9a9a', '#3a3a3a', 'rond', { tenue: M('#f4f4f4') }) },
};

const R = (nom, court, couleur, modele, style, categorie, notes, couleurs, robot, tete, pilote, devise) => ({ nom, court, couleur, modele, style, categorie, notes, couleurs, robot, tete, pilote, devise });

export const ROBOTS = {
  moineau: R('Moineau', 'Moineau', '#ffd23f', 'SP-7, robot d’entraînement (deuxième génération)', 'contreur', 'leger', [70, 78, 92, 82, 96],
    ['#3d5a7a', '#ffd23f', '#ffd23f'], { corps: '#8a98a8', plaque: '#5d7088', yeux: '#ffd23f', forme: 'fin' }, 'rond', 'leo', 'Il encaisse. Il apprend.'),
  bouledogue: R('Bouledogue', 'Bouledogue', '#e0362c', 'Lutteur de foire, rafistolé', 'cogneur', 'lourd', [76, 58, 70, 60, 70],
    ['#7a1d1d', '#e0362c', '#2a2a2a'], { corps: '#9a4a3a', plaque: '#6a2a22', yeux: '#ff4a2a', forme: 'trapu' }, 'machoire', 'nadia', 'Tout droit.'),
  machoire: R('Mâchoire', 'Mâchoire', '#ff9a3d', 'Démolisseur de chantier reconverti', 'bagarreur', 'lourd', [82, 60, 80, 56, 80],
    ['#6a3a12', '#ff9a3d', '#3a1a08'], { corps: '#a8642e', plaque: '#6a3a12', yeux: '#ff7a1a', forme: 'lourd' }, 'machoire', 'dede', 'Je mords.'),
  vipere: R('Vipère', 'Vipère', '#4ad66a', 'Robot de livraison trafiqué', 'mobile', 'plume', [62, 94, 82, 76, 66],
    ['#0e3a1e', '#4ad66a', '#0e3a1e'], { corps: '#2a8a4a', plaque: '#0e5a2a', yeux: '#c8ff4a', forme: 'fin', crete: true }, 'casque', 'bruno', 'Tu ne me verras pas venir.'),
  rouille: R('Rouille-Brûlée', 'Rouille-Brûlée', '#c8501a', 'Champion de la Fosse, trente combats, trente ferrailles', 'cogneur', 'lourd', [88, 62, 78, 62, 84],
    ['#1a0e08', '#c8501a', '#ff7a1a'], { corps: '#4a2a1a', plaque: '#2a1408', yeux: '#ff3a0a', forme: 'lourd' }, 'carre', 'veuve', 'La Fosse ne rend rien.'),
  calligraphe: R('Calligraphe', 'Calligraphe', '#ff4f6e', 'Prototype d’école, la plus jeune pilote de la Ligue', 'technicien', 'moyen', [74, 86, 82, 86, 74],
    ['#f4f4f4', '#ff4f6e', '#c81e3c'], { corps: '#e8e8ec', plaque: '#c81e3c', yeux: '#ff4f6e', forme: 'fin', crete: true }, 'casque', 'selma', 'Chaque coup est un trait.'),
  cerbere: R('Cerbère', 'Cerbère', '#9a7aff', 'Poids lourd de la Ligue, trois blindages', 'corps', 'lourd', [86, 60, 88, 78, 88],
    ['#2a1a4a', '#9a7aff', '#4a2a8a'], { corps: '#5a4a8a', plaque: '#2a1a4a', yeux: '#c8a8ff', forme: 'lourd' }, 'triple', 'roche', 'Trois fois plus de métal.'),
  obelisque: R('Obélisque', 'Obélisque', '#f4f4f4', 'Champion du monde de la Ligue des Machines, invaincu', 'contreur', 'lourd', [96, 76, 92, 94, 96],
    ['#0a0a0c', '#f4f4f4', '#f4f4f4'], { corps: '#18181c', plaque: '#0a0a0c', yeux: '#f4f4f4', forme: 'lourd' }, 'monolithe', 'kessler', 'Aucun robot n’a jamais tenu cinq rounds.'),
};

/** Les boxeurs humains d'avant les robots (les souvenirs de Nadia). */
export const HUMAINS = {
  'h-nadia': { nom: 'Nadia Ferrand', surnom: 'La Comète', categorie: 'moyen', style: 'technicien', notes: [80, 86, 84, 84, 82], couleurs: ['#ff6b3d', '#ff6b3d', '#ffffff'] },
  'h-ines': { nom: 'Inès Varga', surnom: 'La Forge', categorie: 'moyen', style: 'cogneur', notes: [86, 72, 84, 74, 84], couleurs: ['#1d3a6a', '#f4f4f4', '#1d3a6a'] },
};

/** Les robots entrent dans le moteur de la boxe (comme des boxeurs, avec leur habillage de robot). */
export function preterRobots() {
  for (const [id, r] of Object.entries(ROBOTS)) {
    if (BOXEUR[`r-${id}`]) continue;
    const [puissance, vitesse, endurance, defense, menton] = r.notes;
    const [short, gants, liseré] = r.couleurs;
    BOXEUR[`r-${id}`] = { id: `r-${id}`, nom: r.nom, surnom: r.court, ville: '', categorie: r.categorie, style: r.style,
      notes: { puissance, vitesse, endurance, defense, menton }, couleurs: { short, gants, liseré }, devise: r.devise,
      taille: { plume: 0.95, leger: 1, moyen: 1.04, lourd: 1.12 }[r.categorie], robot: r.robot };
  }
  for (const [id, h] of Object.entries(HUMAINS)) {
    if (BOXEUR[id]) continue;
    const [puissance, vitesse, endurance, defense, menton] = h.notes;
    const [short, gants, liseré] = h.couleurs;
    BOXEUR[id] = { id, nom: h.nom, surnom: h.surnom, ville: '', categorie: h.categorie, style: h.style,
      notes: { puissance, vitesse, endurance, defense, menton }, couleurs: { short, gants, liseré }, devise: '', taille: 0.97 };
  }
  return BOXEUR;
}

/** L'identifiant d'un combattant dans le moteur : un robot (moineau → r-moineau) ou un humain (h-nadia). */
export const idBoxeur = (cle) => (ROBOTS[cle] ? `r-${cle}` : cle);

export const LIEUX = {
  foire: 'La fête foraine de Saint-Gilles', garage: 'Le garage de Nadia', casse: 'La casse de Gaspard', route: 'La nationale',
  parking: 'Le parking du Marché-Neuf', fosse: 'La Fosse', motel: 'Le motel des Trois-Pins', toit: 'Sur le toit du garage',
  palais: 'Le Palais des Machines', presse: 'La salle de presse', quai: 'Le port de Saint-Gilles', salle: 'La vieille salle de boxe',
  tour: 'La tour Kessler', hopital: 'L’hôpital',
};

export const nomDe = (cle) => PERSOS[cle]?.court || ROBOTS[cle]?.court || '';
export const couleurDe = (cle) => PERSOS[cle]?.couleur || ROBOTS[cle]?.couleur || '#ffffff';
export const estRobot = (cle) => !!ROBOTS[cle];

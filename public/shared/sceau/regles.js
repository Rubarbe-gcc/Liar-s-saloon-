/**
 * SCEAU — les chiffres du combat de sorciers (tout ce qui se règle est ici).
 *
 * Les longueurs sont en mètres, les durées en images (60 par seconde).
 * Le sol est le plan (x, y) ; z est la hauteur.
 *
 * Module partagé (navigateur et serveur), sans DOM.
 */

export const FPS = 60;
export const DT = 1 / FPS;

/** Les touches : un nombre de 14 bits (c'est aussi ce qui part en ligne). */
export const T = {
  g: 1, d: 2, h: 4, b: 8, // gauche, droite, avancer (vers l'adversaire), reculer
  J: 16,    // saut (deux en l'air)
  D: 32,    // esquive (dash)
  A: 64,    // frappe au corps à corps
  E: 128,   // éclair
  F: 256,   // boule de feu (tenir pour charger)
  B: 512,   // bouclier (tenir)
  M: 1024,  // mur de pierre
  N: 2048,  // mine
  I: 4096,  // givre
  U: 8192,  // Territoire
};
export const MASQUE = 0x3fff;

/** Le rayon de l'arène, selon le mode. */
export const ARENE = { duel: 15, boss: 18, bac: 20 };
export const CORPS = { r: 0.45, h: 1.8 };

export const MOUV = { vitesse: 6.2, sol: 0.35, air: 0.09, saut: 7.6, saut2: 6.8, gravite: 22 };
/** L'esquive : un bond rapide, intouchable un court instant ; les charges reviennent seules. */
export const DASH = { duree: 13, vitesse: 17, iframe: 11, charges: 2, recharge: 100 };

/** La frappe au corps à corps : trois coups enchaînés (l'impact, la fin, les dégâts, le recul, l'étourdissement). */
export const FRAPPE = {
  impact: [8, 8, 11], fin: [19, 19, 28], portee: 2.1, elan: 6, vElan: 11,
  dg: [6, 6, 10], recul: [2.5, 2.5, 7], etourdi: [14, 14, 24],
};

/**
 * La FÊLURE : relancer la frappe pile au moment où la précédente touche (à `fenetre` images près)
 * fend l'air d'un éclair de couleur. Coup critique, arrêt sur image, et l'Éveil quelques secondes.
 */
export const FELURE = { fenetre: 3, mult: 2.5, gel: 14, eveil: 360, jauge: 25, recul: 12, eveilDg: 1.25 };

export const SORTS = {
  eclair: { rec: 72, dg: 5, portee: 30, etourdi: 18 },
  feu: { rec: 150, charge: 72, max: 100, dgMin: 8, dgMax: 30, v: 20, interrompu: 60 },
  bouclier: { max: 90, rec: 54, parade: 10, frappe: 0.3 },
  mur: { rec: 300, pv: 60, vie: 480, demi: 2.1, ep: 0.35, h: 3, distance: 2.6, max: 2, monte: 12 },
  mine: { rec: 120, arme: 36, rayon: 1.5, dg: 16, vie: 1500, max: 3, souffle: 2.2 },
  givre: { rec: 210, dg: 5, v: 26, lent: 150, k: 0.45, lance: 10 },
};
export const NOMS_SORTS = { eclair: 'Éclair', feu: 'Boule de feu', bouclier: 'Bouclier', mur: 'Mur de pierre', mine: 'Mine', givre: 'Givre' };

/** Le Territoire : le signe (interruptible), la cinématique (le monde attend), puis les règles changent. */
export const TERRITOIRE = { signe: 50, dome: 210, duree: 600, choc: 180, donne: 1, recu: 0.6, parade: 8, brise: 50 };
/** Les plans de la cinématique du dôme (en images depuis son début) : les mains, le regard, le dôme qui se ferme, le nom. */
export const CINE = { regard: 70, dome: 115, ferme: 180, nom: 172, lignes: [8, 38, 74] };

/**
 * Les pouvoirs propres de certains sorciers (passifs) et de leurs Territoires.
 * resonance : +pas par coup qui touche (au plus max), oublié après tient images sans toucher.
 * orbite : un sort ennemi qui passe à moins de rayon est capturé (toutes les rec images), garde vie images, relancé ×mult.
 * prisme : rebonds de ses projectiles. echos : le coup refrappe après delai images, ×part. puits : gravité de l'adversaire ×grav, attirance (m/s).
 * miroirs : le reflet relance le sort à ×part, à distance derrière l'adversaire.
 */
export const PASSIFS = {
  resonance: { pas: 0.12, max: 4, tient: 110 },
  orbite: { rayon: 2.2, rec: 300, vie: 300, mult: 1.1 },
  prisme: { rebonds: 1 },
  echos: { delai: 30, part: 0.5 },
  puits: { grav: 0.35, attire: 1.6 },
  miroirs: { part: 0.6, distance: 2.5 },
  // Lysandre : ses frappes et ses lames ouvrent une entaille (dg toutes les 30 images, pendant t images) ; plus fort dans son Champ.
  entaille: { dg: 0.7, t: 90, dgTerr: 1, tTerr: 120 },
  // Le Champ des Mille Épées : une épée tombe toutes les `toutes` images.
  epees: { toutes: 80, dg: 4, hauteur: 9, v: 26, avance: 0.35 },
  // L'Horizon Plié : un sort ennemi à moins de `rayon` m d'Ilian est avalé et ressort derrière son lanceur.
  horizon: { rayon: 4, distance: 2.5 },
  // L'Atelier des Formes : dégâts reçus ×recu, frappe +portee m, l'adversaire ralentit de lentMin à lentMax.
  atelier: { recu: 0.6, portee: 1.2, lentMin: 0.15, lentMax: 0.8 },
  // Le Jardin des Ronces : toutes les `toutes` images, une ronce pousse sous l'adversaire et jaillit `delai` images plus tard ; Oriane regagne `soin` PV par seconde.
  jardin: { toutes: 75, delai: 28, rayon: 1.4, dg: 7, pris: 50, lentK: 0.65, soin: 1.6, avance: 0.3 },
  // Le Sablier Renversé : l'adversaire ralenti de lentK, recharges ×rec.
  clepsydre: { lentK: 0.35, rec: 0.5 },
  // La Nuit de la Meute : Nell court ×vitesse ; un loup-esprit chasse l'adversaire toutes les `toutes` images.
  meute: { vitesse: 1.25, toutes: 70, dg: 5, v: 17, guide: 0.07, distance: 9 },
};

export const MANCHE = { duree: 99 * 60, victoires: 2, fin: 170, intro: 110, entree: 210 };
/** La première manche d'un duel commence par l'entrée en scène des deux sorciers (plus longue). */
export const dureeIntro = (m) => (m.mode === 'duel' && m.manche === 1 ? MANCHE.entree : MANCHE.intro);

/** Le hasard du combat : un nombre dans [0, 1), tiré de l'état (le même sur les deux appareils). */
export function hasard(m) {
  let t = (m.alea = (m.alea + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist2 = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));

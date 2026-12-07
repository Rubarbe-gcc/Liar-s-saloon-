/**
 * SCEAU — les sorts propres à chaque sorcier (tous inventés).
 *
 * Chaque sorcier a quatre sorts à lui, sur les touches Sort 1 à Sort 4
 * (K, L, I, O par défaut) ; la frappe, le saut, l'esquive, le bouclier et le
 * Territoire sont communs à tous.
 *
 * Un sort est fait d'un « genre » (ce que le moteur sait faire) et de ses
 * chiffres :
 *   rayon      instantané, de la main à l'adversaire (arrêté par murs et piliers, sauf traverse)
 *   projectile part droit devant (charge : on tient la touche ; nombre : en éventail)
 *   mur        se lève devant (brule, renvoie, lent : ce qu'il fait au contact)
 *   mine       posée sous soi, saute quand l'autre passe
 *   onde       un cercle qui court au sol depuis soi (on la saute)
 *   souffle    un coup de zone, tout de suite (angle : cosinus du cône, -1 = tout autour)
 *   bond       se déplacer d'un coup (ruee : on fonce et on frappe au passage ; sinon on apparaît ailleurs)
 *   attire     tire l'adversaire jusqu'à soi
 *   zone       une flaque qui reste (lent, attire, dg régulier)
 *   garde      une posture : le prochain coup reçu est rendu
 *
 * ia : { poids, dMin, dMax } pour l'ordinateur. look : pour l'affichage.
 * Module partagé, sans DOM.
 */

export const SORTS_PERSO = {
  /* ---- Ysolde, le feu ---- */
  etincelles: { nom: 'Étincelles', icone: '✨', genre: 'projectile', rec: 66, dg: 5, v: 26, r: 0.22, nombre: 3, ecart: 0.12, guide: 0.02, vie: 60, look: 'etincelle', ia: { poids: 0.45, dMin: 3, dMax: 14 } },
  'boule-feu': { nom: 'Boule de feu', icone: '🔥', genre: 'projectile', rec: 150, charge: { duree: 72, max: 100, dgMin: 8, dgMax: 30, rMin: 0.35, rMax: 0.85 }, v: 20, guide: 0.03, ex: 1.5, exMax: 3, vie: 150, look: 'feu', ia: { poids: 0.5, dMin: 5, dMax: 20 } },
  'mur-flammes': { nom: 'Mur de flammes', icone: '🧱', genre: 'mur', rec: 320, pv: 40, vie: 330, brule: 2, look: 'flamme', ia: { poids: 0.1, dMin: 4, dMax: 12 } },
  'bond-braise': { nom: 'Bond de braise', icone: '💥', genre: 'bond', rec: 240, vers: 'avant', distance: 6, explose: { dg: 9, rayon: 2.2 }, iframe: 12, ia: { poids: 0.2, dMin: 5, dMax: 9 } },

  /* ---- Corentin, la foudre ---- */
  eclair: { nom: 'Éclair', icone: '⚡', genre: 'rayon', rec: 90, dg: 3, etourdi: 12, portee: 30, look: 'foudre', ia: { poids: 0.5, dMin: 0, dMax: 28 } },
  chaine: { nom: 'Foudre en chaîne', icone: '🌩️', genre: 'rayon', rec: 240, dg: 4, etourdi: 10, portee: 22, double: 14, look: 'foudre', ia: { poids: 0.3, dMin: 0, dMax: 20 } },
  statique: { nom: 'Champ statique', icone: '💠', genre: 'mine', rec: 200, dg: 6, rayon: 1.8, etourdi: 45, kbz: 2, max: 2, look: 'statique', ia: { poids: 0.15, dMin: 0, dMax: 6 } },
  'pas-eclair': { nom: 'Pas d’éclair', icone: '💨', genre: 'bond', rec: 170, vers: 'mouvement', distance: 6.5, iframe: 14, ia: { poids: 0.1, dMin: 0, dMax: 4 } },

  /* ---- Maëlle, le givre ---- */
  aiguilles: { nom: 'Aiguilles de givre', icone: '❄️', genre: 'projectile', rec: 66, dg: 4, v: 30, r: 0.22, nombre: 3, ecart: 0.07, guide: 0.02, vie: 70, lent: 70, lentK: 0.3, look: 'aiguille', ia: { poids: 0.45, dMin: 3, dMax: 18 } },
  'lance-givre': { nom: 'Lance de givre', icone: '🧊', genre: 'projectile', rec: 160, dg: 12, v: 28, r: 0.32, guide: 0.02, vie: 90, lent: 170, lentK: 0.5, look: 'givre', ia: { poids: 0.4, dMin: 3, dMax: 22 } },
  'mur-glace': { nom: 'Mur de glace', icone: '🧱', genre: 'mur', rec: 300, pv: 70, vie: 480, lent: 90, look: 'glace', ia: { poids: 0.1, dMin: 5, dMax: 14 } },
  'sol-gele': { nom: 'Sol gelé', icone: '🌨️', genre: 'zone', rec: 360, ou: 'soi', rayon: 4.5, vie: 200, lent: 0.5, look: 'givre', ia: { poids: 0.2, dMin: 0, dMax: 4 } },

  /* ---- Tobias, la pierre ---- */
  'jet-pierre': { nom: 'Jet de pierre', icone: '🪨', genre: 'projectile', rec: 78, dg: 7, v: 19, r: 0.4, guide: 0.02, vie: 90, kb: 7, etourdi: 10, look: 'pierre', ia: { poids: 0.4, dMin: 3, dMax: 16 } },
  rocher: { nom: 'Rocher', icone: '⛰️', genre: 'projectile', rec: 210, charge: { duree: 80, max: 110, dgMin: 10, dgMax: 28, rMin: 0.55, rMax: 1 }, v: 15, guide: 0.025, ex: 2, exMax: 3, vie: 160, kb: 8, look: 'rocher', ia: { poids: 0.35, dMin: 4, dMax: 18 } },
  rempart: { nom: 'Rempart', icone: '🧱', genre: 'mur', rec: 200, pv: 130, vie: 520, demi: 2.6, look: 'pierre', ia: { poids: 0.15, dMin: 5, dMax: 16 } },
  seisme: { nom: 'Séisme', icone: '🌋', genre: 'onde', rec: 300, dg: 12, v: 11, portee: 11, kbz: 6, etourdi: 22, look: 'pierre', ia: { poids: 0.3, dMin: 2, dMax: 9 } },

  /* ---- Sélène, l'encre ---- */
  'trait-encre': { nom: 'Trait d’encre', icone: '🖋️', genre: 'projectile', rec: 66, dg: 5, v: 30, r: 0.24, guide: 0.02, vie: 60, lent: 45, lentK: 0.25, look: 'encre', ia: { poids: 0.4, dMin: 3, dMax: 16 } },
  'mine-encre': { nom: 'Mine d’encre', icone: '💠', genre: 'mine', rec: 110, dg: 12, rayon: 1.5, etourdi: 20, kbz: 7, max: 4, look: 'encre', ia: { poids: 0.3, dMin: 0, dMax: 6 } },
  fil: { nom: 'Fil d’encre', icone: '🪝', genre: 'attire', rec: 260, portee: 12, dg: 3, etourdi: 22, look: 'encre', ia: { poids: 0.35, dMin: 5, dMax: 12 } },
  plongee: { nom: 'Plongée d’ombre', icone: '🕳️', genre: 'bond', rec: 220, vers: 'mine', distance: 5, iframe: 16, ia: { poids: 0.1, dMin: 0, dMax: 5 } },

  /* ---- Bastien, l'onde ---- */
  paume: { nom: 'Paume d’onde', icone: '🔔', genre: 'souffle', rec: 70, dg: 7, portee: 4.5, angle: 0.6, kb: 9, etourdi: 14, look: 'onde', ia: { poids: 0.5, dMin: 0, dMax: 4.2 } },
  gong: { nom: 'Grand Gong', icone: '🥁', genre: 'souffle', rec: 210, charge: { duree: 70, max: 100, dgMin: 8, dgMax: 22, rMin: 3, rMax: 6.5 }, angle: -1, kb: 10, kbz: 5, etourdi: 20, look: 'onde', ia: { poids: 0.3, dMin: 0, dMax: 5 } },
  ruee: { nom: 'Ruée', icone: '🦬', genre: 'bond', rec: 170, vers: 'ruee', distance: 7.5, dg: 10, kb: 8, etourdi: 22, iframe: 6, ia: { poids: 0.4, dMin: 4, dMax: 9 } },
  garde: { nom: 'Garde de bronze', icone: '🛎️', genre: 'garde', rec: 240, duree: 50, contre: 12, etourdi: 34, ia: { poids: 0, dMin: 0, dMax: 3 } },

  /* ---- Isaure, la gravité ---- */
  meteore: { nom: 'Météore', icone: '☄️', genre: 'projectile', rec: 70, dg: 6, v: 26, r: 0.35, guide: 0.02, vie: 80, look: 'meteore', ia: { poids: 0.45, dMin: 3, dMax: 20 } },
  puits: { nom: 'Petit puits', icone: '🌀', genre: 'zone', rec: 260, ou: 'cible', rayon: 3, vie: 130, attire: 3.6, lent: 0.25, look: 'puits', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  allegement: { nom: 'Allègement', icone: '🎈', genre: 'rayon', rec: 210, dg: 4, etourdi: 36, kbz: 10, portee: 20, look: 'gravite', ia: { poids: 0.25, dMin: 0, dMax: 18 } },
  'pas-etoile': { nom: 'Pas d’étoile', icone: '🌠', genre: 'bond', rec: 260, vers: 'dos', distance: 2, iframe: 12, ia: { poids: 0.1, dMin: 3, dMax: 12 } },

  /* ---- Aldric, le verre ---- */
  eclat: { nom: 'Éclat', icone: '🔷', genre: 'projectile', rec: 60, dg: 5, v: 26, r: 0.24, guide: 0.02, vie: 90, rebonds: 1, look: 'eclat', ia: { poids: 0.45, dMin: 3, dMax: 20 } },
  prisme: { nom: 'Rayon prismatique', icone: '🌈', genre: 'rayon', rec: 190, dg: 7, etourdi: 12, portee: 26, traverse: true, look: 'prisme', ia: { poids: 0.35, dMin: 0, dMax: 25 } },
  'mur-miroir': { nom: 'Mur miroir', icone: '🪞', genre: 'mur', rec: 320, pv: 50, vie: 360, renvoie: true, look: 'miroir', ia: { poids: 0.15, dMin: 6, dMax: 16 } },
  reflet: { nom: 'Pas de côté', icone: '👥', genre: 'bond', rec: 200, vers: 'cote', distance: 4.5, iframe: 16, ia: { poids: 0.1, dMin: 0, dMax: 5 } },

  /* ---- Lysandre, le tranchant ---- */
  croissants: { nom: 'Croissants d’air', icone: '🌙', genre: 'projectile', rec: 70, dg: 5, v: 32, r: 0.26, nombre: 3, ecart: 0.1, guide: 0.02, vie: 55, look: 'lame', ia: { poids: 0.45, dMin: 3, dMax: 15 } },
  entaille: { nom: 'Entaille', icone: '〰️', genre: 'onde', rec: 220, dg: 10, v: 18, portee: 14, kbz: 3, etourdi: 14, look: 'lame', ia: { poids: 0.3, dMin: 2, dMax: 12 } },
  tourbillon: { nom: 'Tourbillon de lames', icone: '⚔️', genre: 'souffle', rec: 220, charge: { duree: 60, max: 90, dgMin: 7, dgMax: 19, rMin: 2.6, rMax: 5 }, angle: -1, kb: 7, kbz: 3, etourdi: 16, look: 'lame', ia: { poids: 0.3, dMin: 0, dMax: 4.5 } },
  'pas-tranchant': { nom: 'Pas tranchant', icone: '🗡️', genre: 'bond', rec: 180, vers: 'ruee', distance: 8, dg: 9, kb: 6, etourdi: 16, iframe: 8, ia: { poids: 0.35, dMin: 4, dMax: 9 } },

  /* ---- Ilian, l'espace ---- */
  portail: { nom: 'Portail', icone: '🌌', genre: 'projectile', rec: 90, dg: 7, v: 22, r: 0.32, guide: 0.03, vie: 70, dos: true, look: 'portail', ia: { poids: 0.45, dMin: 2, dMax: 22 } },
  repli: { nom: 'Repli', icone: '↩️', genre: 'bond', rec: 200, vers: 'arriere', distance: 6, iframe: 14, ia: { poids: 0.1, dMin: 0, dMax: 3.5 } },
  lentille: { nom: 'Lentille', icone: '🔭', genre: 'rayon', rec: 150, dg: 7, etourdi: 14, portee: 26, look: 'espace', ia: { poids: 0.4, dMin: 0, dMax: 24 } },
  ecrasement: { nom: 'Écrasement', icone: '🔻', genre: 'zone', rec: 280, ou: 'cible', rayon: 2.6, vie: 120, lent: 0.45, dg: 3, look: 'espace', ia: { poids: 0.3, dMin: 4, dMax: 18 } },

  /* ---- Vesna, la glaise ---- */
  'bras-long': { nom: 'Bras de glaise', icone: '🤲', genre: 'attire', rec: 240, portee: 11, dg: 5, etourdi: 20, look: 'glaise', ia: { poids: 0.35, dMin: 4, dMax: 11 } },
  'eclats-glaise': { nom: 'Éclats de glaise', icone: '🟤', genre: 'projectile', rec: 72, dg: 5, v: 26, r: 0.28, nombre: 2, ecart: 0.08, guide: 0.02, vie: 70, lent: 50, lentK: 0.25, look: 'glaise', ia: { poids: 0.45, dMin: 3, dMax: 17 } },
  statuette: { nom: 'Statuette', icone: '🗿', genre: 'mine', rec: 150, dg: 11, rayon: 1.6, etourdi: 26, kbz: 3, max: 3, look: 'glaise', ia: { poids: 0.25, dMin: 0, dMax: 6 } },
  'peau-pierre': { nom: 'Peau de pierre', icone: '💎', genre: 'garde', rec: 230, duree: 55, contre: 13, etourdi: 30, ia: { poids: 0, dMin: 0, dMax: 3 } },

  /* ---- Oriane, le végétal ---- */
  epines: { nom: 'Épines', icone: '🌵', genre: 'projectile', rec: 68, dg: 5, v: 27, r: 0.24, nombre: 2, ecart: 0.06, guide: 0.02, vie: 70, lent: 55, lentK: 0.3, look: 'epine', ia: { poids: 0.45, dMin: 3, dMax: 17 } },
  liane: { nom: 'Liane', icone: '🌿', genre: 'attire', rec: 250, portee: 12, dg: 4, etourdi: 24, look: 'ronce', ia: { poids: 0.35, dMin: 5, dMax: 12 } },
  haie: { nom: 'Haie de ronces', icone: '🌹', genre: 'mur', rec: 300, pv: 60, vie: 420, brule: 1.5, lent: 60, look: 'ronce', ia: { poids: 0.12, dMin: 4, dMax: 12 } },
  floraison: { nom: 'Floraison', icone: '🌸', genre: 'zone', rec: 270, ou: 'cible', rayon: 2.8, vie: 140, lent: 0.35, dg: 3, look: 'fleur', ia: { poids: 0.3, dMin: 4, dMax: 18 } },

  /* ---- Gaspard, le temps ---- */
  grains: { nom: 'Grains de sable', icone: '⏳', genre: 'projectile', rec: 64, dg: 5, v: 27, r: 0.24, nombre: 2, ecart: 0.1, guide: 0.02, vie: 70, look: 'sable', ia: { poids: 0.45, dMin: 3, dMax: 18 } },
  'sable-mouvant': { nom: 'Sable mouvant', icone: '🏜️', genre: 'zone', rec: 280, ou: 'cible', rayon: 3, vie: 150, lent: 0.5, attire: 1.2, look: 'sable', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  retour: { nom: 'Retour en arrière', icone: '⌛', genre: 'bond', rec: 190, vers: 'arriere', distance: 5.5, iframe: 16, ia: { poids: 0.12, dMin: 0, dMax: 4 } },
  heure: { nom: 'L’heure sonne', icone: '🕰️', genre: 'projectile', rec: 170, dg: 13, r: 0.6, v: 17, guide: 0.035, ex: 2.2, vie: 150, etourdi: 18, look: 'horloge', ia: { poids: 0.4, dMin: 5, dMax: 20 } },

  /* ---- Nell, la lune ---- */
  loup: { nom: 'Loup-esprit', icone: '🐺', genre: 'projectile', rec: 95, dg: 7, v: 19, r: 0.36, guide: 0.07, vie: 110, kb: 5, look: 'loup', ia: { poids: 0.45, dMin: 3, dMax: 20 } },
  griffes: { nom: 'Griffes', icone: '🐾', genre: 'souffle', rec: 62, dg: 6, portee: 4, angle: 0.5, kb: 6, etourdi: 10, look: 'lune', ia: { poids: 0.5, dMin: 0, dMax: 3.8 } },
  'bond-fauve': { nom: 'Bond fauve', icone: '🌕', genre: 'bond', rec: 175, vers: 'ruee', distance: 8, dg: 8, kb: 7, kbz: 3, etourdi: 16, iframe: 8, ia: { poids: 0.35, dMin: 4, dMax: 9 } },
  hurlement: { nom: 'Hurlement', icone: '🌘', genre: 'onde', rec: 250, dg: 8, v: 14, portee: 12, kbz: 2, etourdi: 28, look: 'lune', ia: { poids: 0.3, dMin: 2, dMax: 10 } },
};

/** Le rocher du boss (même moteur que les projectiles des sorciers). */
export const ROCHER_BOSS = { nom: 'Rocher', genre: 'projectile', dg: 20, v: 15, r: 0.9, guide: 0.025, ex: 2, vie: 160, kb: 7, look: 'rocher' };

/** Les sorts d'un sorcier, dans l'ordre des touches. */
export const sortsDe = (s) => s.sorts.map((id) => ({ id, ...SORTS_PERSO[id] }));

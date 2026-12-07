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
  /* ---- Clarisse, le soleil ---- */
  'rayon-midi': { nom: 'Rayon de midi', icone: '☀️', genre: 'rayon', rec: 92, dg: 4, etourdi: 10, portee: 26, look: 'soleil', ia: { poids: 0.5, dMin: 0, dMax: 25 } },
  'eclat-solaire': { nom: 'Éclat solaire', icone: '🌞', genre: 'projectile', rec: 140, charge: { duree: 60, max: 100, dgMin: 7, dgMax: 24, rMin: 0.3, rMax: 0.7 }, v: 24, guide: 0.03, ex: 1.4, exMax: 2.6, vie: 120, look: 'soleil', ia: { poids: 0.45, dMin: 5, dMax: 20 } },
  halo: { nom: 'Halo', icone: '😇', genre: 'souffle', rec: 220, dg: 7, portee: 3.2, angle: -1, kb: 8, etourdi: 18, look: 'soleil', ia: { poids: 0.35, dMin: 0, dMax: 3 } },
  'mirage-dore': { nom: 'Mirage doré', icone: '✨', genre: 'bond', rec: 170, vers: 'cote', distance: 4, iframe: 14, ia: { poids: 0.15, dMin: 0, dMax: 6 } },

  /* ---- Théo, le vent ---- */
  rafale: { nom: 'Rafale', icone: '🌬️', genre: 'projectile', rec: 66, dg: 4, v: 30, r: 0.22, nombre: 3, ecart: 0.15, guide: 0.01, vie: 45, kb: 4, look: 'vent', ia: { poids: 0.45, dMin: 2, dMax: 13 } },
  tornade: { nom: 'Tornade', icone: '🌪️', genre: 'souffle', rec: 200, dg: 8, portee: 3.6, angle: -1, kb: 10, kbz: 6, etourdi: 16, look: 'vent', ia: { poids: 0.35, dMin: 0, dMax: 3.4 } },
  courant: { nom: 'Courant d’air', icone: '🍃', genre: 'bond', rec: 140, vers: 'mouvement', distance: 6, iframe: 10, ia: { poids: 0.12, dMin: 0, dMax: 5 } },
  bourrasque: { nom: 'Bourrasque', icone: '💨', genre: 'onde', rec: 240, dg: 7, v: 18, portee: 14, kbz: 2, etourdi: 22, look: 'vent', ia: { poids: 0.3, dMin: 2, dMax: 12 } },

  /* ---- Margaux, le poison ---- */
  dard: { nom: 'Dards', icone: '🦂', genre: 'projectile', rec: 68, dg: 4, v: 28, r: 0.2, nombre: 2, ecart: 0.05, guide: 0.02, vie: 70, lent: 40, lentK: 0.2, look: 'poison', ia: { poids: 0.45, dMin: 3, dMax: 17 } },
  'nuee-toxique': { nom: 'Nuée toxique', icone: '☁️', genre: 'zone', rec: 260, ou: 'cible', rayon: 2.8, vie: 160, lent: 0.25, dg: 4, look: 'poison', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  fiole: { nom: 'Fiole', icone: '🧪', genre: 'projectile', rec: 150, dg: 10, v: 18, r: 0.4, guide: 0.03, ex: 2.4, vie: 110, lent: 60, lentK: 0.35, look: 'poison', ia: { poids: 0.4, dMin: 5, dMax: 18 } },
  mue: { nom: 'Mue', icone: '🐍', genre: 'garde', rec: 230, duree: 50, contre: 12, etourdi: 30, ia: { poids: 0, dMin: 0, dMax: 3 } },

  /* ---- Fergus, la marée ---- */
  'jet-eau': { nom: 'Jet d’eau', icone: '💧', genre: 'rayon', rec: 88, dg: 4, etourdi: 8, portee: 22, look: 'eau', ia: { poids: 0.5, dMin: 0, dMax: 21 } },
  vague: { nom: 'Vague', icone: '🌊', genre: 'onde', rec: 220, dg: 9, v: 15, portee: 13, kbz: 2, etourdi: 20, look: 'eau', ia: { poids: 0.35, dMin: 2, dMax: 11 } },
  remous: { nom: 'Remous', icone: '🌀', genre: 'zone', rec: 280, ou: 'cible', rayon: 3, vie: 150, lent: 0.3, attire: 1.4, look: 'eau', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  deferlante: { nom: 'Déferlante', icone: '🏄', genre: 'bond', rec: 180, vers: 'ruee', distance: 7, dg: 9, kb: 8, kbz: 2, etourdi: 14, iframe: 8, ia: { poids: 0.35, dMin: 4, dMax: 8 } },

  /* ---- Ombeline, l'ombre ---- */
  'dague-ombre': { nom: 'Dagues d’ombre', icone: '🗡️', genre: 'projectile', rec: 64, dg: 5, v: 30, r: 0.2, nombre: 2, ecart: 0.08, guide: 0.02, vie: 60, look: 'ombre', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  'pas-ombre': { nom: 'Pas d’ombre', icone: '👣', genre: 'bond', rec: 200, vers: 'dos', distance: 1.8, iframe: 12, ia: { poids: 0.25, dMin: 3, dMax: 12 } },
  etreinte: { nom: 'Étreinte', icone: '🖤', genre: 'attire', rec: 240, portee: 12, dg: 5, etourdi: 26, look: 'ombre', ia: { poids: 0.35, dMin: 5, dMax: 12 } },
  'voile-noir': { nom: 'Voile noir', icone: '🌑', genre: 'zone', rec: 270, ou: 'cible', rayon: 2.6, vie: 140, lent: 0.4, dg: 2, look: 'ombre', ia: { poids: 0.3, dMin: 4, dMax: 18 } },

  /* ---- Gédéon, l'aimant ---- */
  limaille: { nom: 'Limaille', icone: '⚙️', genre: 'projectile', rec: 70, dg: 4, v: 26, r: 0.2, nombre: 3, ecart: 0.14, guide: 0.05, vie: 70, look: 'fer', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  aimant: { nom: 'Aimant', icone: '🧲', genre: 'attire', rec: 230, portee: 13, dg: 4, etourdi: 22, look: 'fer', ia: { poids: 0.35, dMin: 5, dMax: 13 } },
  plaque: { nom: 'Plaque de fer', icone: '🛡️', genre: 'mur', rec: 300, pv: 80, vie: 360, look: 'fer', ia: { poids: 0.12, dMin: 6, dMax: 16 } },
  clou: { nom: 'Clou', icone: '📌', genre: 'projectile', rec: 160, dg: 14, v: 34, r: 0.3, guide: 0.02, vie: 80, kb: 6, etourdi: 16, look: 'fer', ia: { poids: 0.4, dMin: 4, dMax: 20 } },

  /* ---- Rosalind, le rêve ---- */
  papillons: { nom: 'Papillons', icone: '🦋', genre: 'projectile', rec: 80, dg: 4, v: 16, r: 0.22, nombre: 3, ecart: 0.2, guide: 0.06, vie: 120, look: 'reve', ia: { poids: 0.45, dMin: 3, dMax: 18 } },
  berceuse: { nom: 'Berceuse', icone: '🎐', genre: 'rayon', rec: 200, dg: 3, etourdi: 40, portee: 18, look: 'reve', ia: { poids: 0.35, dMin: 0, dMax: 17 } },
  leurre: { nom: 'Leurre', icone: '🪞', genre: 'bond', rec: 160, vers: 'cote', distance: 4, iframe: 16, ia: { poids: 0.15, dMin: 0, dMax: 6 } },
  songe: { nom: 'Songe', icone: '💤', genre: 'zone', rec: 270, ou: 'cible', rayon: 2.6, vie: 140, lent: 0.45, look: 'reve', ia: { poids: 0.3, dMin: 4, dMax: 18 } },

  /* ---- Mélisse, l'essaim ---- */
  essaim: { nom: 'Essaim', icone: '🐝', genre: 'projectile', rec: 85, dg: 3, v: 18, r: 0.18, nombre: 4, ecart: 0.18, guide: 0.05, vie: 100, look: 'abeille', ia: { poids: 0.45, dMin: 3, dMax: 18 } },
  miel: { nom: 'Miel', icone: '🍯', genre: 'zone', rec: 270, ou: 'cible', rayon: 3, vie: 160, lent: 0.55, look: 'miel', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  'dard-royal': { nom: 'Dard royal', icone: '👑', genre: 'rayon', rec: 120, dg: 6, etourdi: 10, portee: 20, look: 'abeille', ia: { poids: 0.45, dMin: 0, dMax: 19 } },
  ruche: { nom: 'Ruche', icone: '🏠', genre: 'mine', rec: 210, dg: 7, rayon: 1.9, etourdi: 30, kbz: 2, max: 2, look: 'miel', ia: { poids: 0.15, dMin: 0, dMax: 6 } },

  /* ---- Cyprien, les corbeaux ---- */
  plumes: { nom: 'Plumes', icone: '🪶', genre: 'projectile', rec: 66, dg: 4, v: 28, r: 0.2, nombre: 3, ecart: 0.1, guide: 0.02, vie: 60, look: 'plume', ia: { poids: 0.45, dMin: 3, dMax: 15 } },
  corbeau: { nom: 'Corbeau', icone: '🐦‍⬛', genre: 'projectile', rec: 110, dg: 8, v: 20, r: 0.35, guide: 0.06, vie: 120, kb: 4, look: 'corbeau', ia: { poids: 0.4, dMin: 3, dMax: 20 } },
  envol: { nom: 'Envol', icone: '🕊️', genre: 'bond', rec: 180, vers: 'arriere', distance: 6, iframe: 16, ia: { poids: 0.12, dMin: 0, dMax: 4 } },
  serre: { nom: 'Serre', icone: '🦅', genre: 'attire', rec: 240, portee: 12, dg: 5, etourdi: 24, look: 'corbeau', ia: { poids: 0.35, dMin: 5, dMax: 12 } },

  /* ---- Pernelle, le papier ---- */
  grues: { nom: 'Grues de papier', icone: '🕊️', genre: 'projectile', rec: 70, dg: 5, v: 24, r: 0.22, nombre: 2, ecart: 0.12, guide: 0.04, vie: 80, look: 'papier', ia: { poids: 0.45, dMin: 3, dMax: 17 } },
  coupure: { nom: 'Coupure', icone: '📄', genre: 'rayon', rec: 95, dg: 4, etourdi: 8, portee: 22, look: 'papier', ia: { poids: 0.5, dMin: 0, dMax: 21 } },
  paravent: { nom: 'Paravent', icone: '🎎', genre: 'mur', rec: 280, pv: 55, vie: 380, brule: 1, look: 'papier', ia: { poids: 0.12, dMin: 4, dMax: 12 } },
  pliage: { nom: 'Pliage', icone: '📐', genre: 'bond', rec: 150, vers: 'mouvement', distance: 6, iframe: 12, ia: { poids: 0.12, dMin: 0, dMax: 5 } },

  /* ---- Hector, les chaînes ---- */
  maillon: { nom: 'Maillon', icone: '🔗', genre: 'projectile', rec: 72, dg: 6, v: 26, r: 0.25, guide: 0.02, vie: 60, kb: 3, look: 'chaine', ia: { poids: 0.45, dMin: 3, dMax: 15 } },
  grappin: { nom: 'Grappin', icone: '🪝', genre: 'attire', rec: 220, portee: 14, dg: 5, etourdi: 26, look: 'chaine', ia: { poids: 0.4, dMin: 5, dMax: 14 } },
  fleau: { nom: 'Fléau', icone: '⛓️', genre: 'souffle', rec: 70, dg: 7, portee: 4.2, angle: 0.3, kb: 7, etourdi: 12, look: 'chaine', ia: { poids: 0.5, dMin: 0, dMax: 4 } },
  entrave: { nom: 'Entrave', icone: '🔒', genre: 'mine', rec: 200, dg: 4, rayon: 2, etourdi: 55, max: 2, look: 'chaine', ia: { poids: 0.15, dMin: 0, dMax: 6 } },

  /* ---- Lucie, les spores ---- */
  spores: { nom: 'Spores', icone: '🍄', genre: 'projectile', rec: 74, dg: 4, v: 20, r: 0.22, nombre: 3, ecart: 0.15, guide: 0.03, vie: 90, lent: 30, lentK: 0.2, look: 'spore', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  champignon: { nom: 'Champignon', icone: '🍄‍🟫', genre: 'mine', rec: 190, dg: 7, rayon: 2, etourdi: 30, kbz: 2, max: 3, look: 'spore', ia: { poids: 0.15, dMin: 0, dMax: 6 } },
  mycelium: { nom: 'Mycélium', icone: '🕸️', genre: 'onde', rec: 240, dg: 7, v: 12, portee: 12, kbz: 1, etourdi: 26, look: 'spore', ia: { poids: 0.3, dMin: 2, dMax: 10 } },
  vesse: { nom: 'Vesse-de-loup', icone: '💥', genre: 'souffle', rec: 210, dg: 6, portee: 3.4, angle: -1, kb: 6, etourdi: 20, look: 'spore', ia: { poids: 0.35, dMin: 0, dMax: 3.2 } },

  /* ---- Baptiste, la chance ---- */
  cartes: { nom: 'Cartes', icone: '🃏', genre: 'projectile', rec: 68, dg: 5, v: 30, r: 0.2, nombre: 3, ecart: 0.1, guide: 0.02, vie: 60, look: 'carte', ia: { poids: 0.45, dMin: 3, dMax: 15 } },
  atout: { nom: 'Atout', icone: '♠️', genre: 'rayon', rec: 140, dg: 9, etourdi: 12, portee: 24, look: 'carte', ia: { poids: 0.45, dMin: 0, dMax: 23 } },
  'tour-de-main': { nom: 'Tour de main', icone: '🎩', genre: 'bond', rec: 150, vers: 'cote', distance: 4, iframe: 14, ia: { poids: 0.15, dMin: 0, dMax: 6 } },
  joker: { nom: 'Joker', icone: '🤡', genre: 'mine', rec: 220, dg: 9, rayon: 1.8, etourdi: 30, kbz: 3, max: 2, look: 'carte', ia: { poids: 0.15, dMin: 0, dMax: 6 } },

  /* ---- Wilhelmine, les feux follets ---- */
  follets: { nom: 'Feux follets', icone: '🕯️', genre: 'projectile', rec: 80, dg: 5, v: 15, r: 0.26, nombre: 2, ecart: 0.25, guide: 0.07, vie: 130, look: 'follet', ia: { poids: 0.45, dMin: 3, dMax: 18 } },
  traversee: { nom: 'Traversée', icone: '👻', genre: 'bond', rec: 170, vers: 'avant', distance: 6, iframe: 18, ia: { poids: 0.2, dMin: 5, dMax: 9 } },
  glas: { nom: 'Glas', icone: '🔔', genre: 'onde', rec: 250, dg: 7, v: 13, portee: 12, kbz: 1, etourdi: 30, look: 'follet', ia: { poids: 0.3, dMin: 2, dMax: 10 } },
  frisson: { nom: 'Frisson', icone: '❄️', genre: 'rayon', rec: 160, dg: 5, etourdi: 22, portee: 20, traverse: true, look: 'follet', ia: { poids: 0.4, dMin: 0, dMax: 19 } },

  /* ---- Silas, la fumée ---- */
  volute: { nom: 'Volute', icone: '💨', genre: 'projectile', rec: 72, dg: 5, v: 22, r: 0.3, guide: 0.03, vie: 80, nombre: 2, ecart: 0.1, look: 'fumee', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  ecran: { nom: 'Écran de fumée', icone: '🌫️', genre: 'zone', rec: 260, ou: 'cible', rayon: 3, vie: 160, lent: 0.35, dg: 2, look: 'fumee', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  'braise-cachee': { nom: 'Braise cachée', icone: '🔥', genre: 'mine', rec: 200, dg: 8, rayon: 1.8, etourdi: 28, kbz: 2, max: 2, look: 'braise', ia: { poids: 0.15, dMin: 0, dMax: 6 } },
  evanouir: { nom: 'S’évanouir', icone: '🫥', genre: 'bond', rec: 190, vers: 'arriere', distance: 5.5, iframe: 18, ia: { poids: 0.12, dMin: 0, dMax: 4 } },

  /* ---- Octave, la musique ---- */
  notes: { nom: 'Notes', icone: '🎵', genre: 'projectile', rec: 70, dg: 4, v: 24, r: 0.2, nombre: 3, ecart: 0.16, guide: 0.03, vie: 70, look: 'note', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  crescendo: { nom: 'Crescendo', icone: '🎺', genre: 'projectile', rec: 150, charge: { duree: 66, max: 100, dgMin: 7, dgMax: 26, rMin: 0.3, rMax: 0.75 }, v: 21, guide: 0.03, ex: 1.5, exMax: 2.8, vie: 140, look: 'note', ia: { poids: 0.45, dMin: 5, dMax: 20 } },
  accord: { nom: 'Accord', icone: '🎼', genre: 'onde', rec: 230, dg: 8, v: 16, portee: 13, kbz: 2, etourdi: 22, look: 'note', ia: { poids: 0.3, dMin: 2, dMax: 11 } },
  soupir: { nom: 'Soupir', icone: '🎶', genre: 'garde', rec: 230, duree: 50, contre: 12, etourdi: 30, ia: { poids: 0, dMin: 0, dMax: 3 } },
  /* ---- Ninon, la soie (histoire) ---- */
  'fil-soie': { nom: 'Fils de soie', icone: '🧵', genre: 'projectile', rec: 72, dg: 4, v: 24, r: 0.2, nombre: 3, ecart: 0.12, guide: 0.03, vie: 70, lent: 30, lentK: 0.25, look: 'soie', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  toile: { nom: 'Toile', icone: '🕸️', genre: 'zone', rec: 260, ou: 'cible', rayon: 3, vie: 160, lent: 0.55, dg: 1, look: 'soie', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  'fil-tire': { nom: 'Fil tiré', icone: '🪡', genre: 'attire', rec: 230, portee: 13, dg: 5, etourdi: 24, look: 'soie', ia: { poids: 0.35, dMin: 5, dMax: 13 } },
  cocon: { nom: 'Cocon', icone: '🐛', genre: 'garde', rec: 230, duree: 50, contre: 12, etourdi: 30, ia: { poids: 0, dMin: 0, dMax: 3 } },

  /* ---- Barnabé, les rouages (histoire) ---- */
  engrenage: { nom: 'Engrenage', icone: '⚙️', genre: 'projectile', rec: 80, dg: 7, v: 22, r: 0.38, guide: 0.02, vie: 80, kb: 5, look: 'rouage', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  piston: { nom: 'Piston', icone: '🔩', genre: 'souffle', rec: 75, dg: 8, portee: 4, angle: 0.35, kb: 10, etourdi: 12, look: 'rouage', ia: { poids: 0.5, dMin: 0, dMax: 3.8 } },
  ressort: { nom: 'Ressort', icone: '🌀', genre: 'bond', rec: 170, vers: 'ruee', distance: 7, dg: 8, kb: 7, kbz: 3, etourdi: 14, iframe: 8, ia: { poids: 0.35, dMin: 4, dMax: 8 } },
  boulon: { nom: 'Boulon piégé', icone: '🔧', genre: 'mine', rec: 210, dg: 8, rayon: 1.9, etourdi: 28, kbz: 3, max: 2, look: 'rouage', ia: { poids: 0.15, dMin: 0, dMax: 6 } },

  /* ---- Salomé, le sel (histoire) ---- */
  'cristal-sel': { nom: 'Cristaux de sel', icone: '🧂', genre: 'projectile', rec: 74, dg: 5, v: 28, r: 0.22, nombre: 2, ecart: 0.08, guide: 0.02, vie: 60, etourdi: 6, look: 'sel', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  'poignee-sel': { nom: 'Poignée de sel', icone: '✋', genre: 'souffle', rec: 200, dg: 5, portee: 4.2, angle: 0.6, kb: 4, etourdi: 34, look: 'sel', ia: { poids: 0.4, dMin: 0, dMax: 4 } },
  'pilier-sel': { nom: 'Pilier de sel', icone: '🗿', genre: 'mur', rec: 280, pv: 70, vie: 400, look: 'sel', ia: { poids: 0.12, dMin: 5, dMax: 16 } },
  saumure: { nom: 'Saumure', icone: '🫧', genre: 'zone', rec: 260, ou: 'cible', rayon: 2.8, vie: 150, lent: 0.3, dg: 4, look: 'sel', ia: { poids: 0.3, dMin: 4, dMax: 18 } },

  /* ---- Philémon, le vif-argent (histoire) ---- */
  'perles-mercure': { nom: 'Perles d’argent', icone: '🪩', genre: 'projectile', rec: 78, dg: 4, v: 20, r: 0.24, nombre: 3, ecart: 0.2, guide: 0.06, vie: 100, look: 'mercure', ia: { poids: 0.45, dMin: 3, dMax: 18 } },
  'miroir-liquide': { nom: 'Miroir liquide', icone: '🪞', genre: 'garde', rec: 220, duree: 50, contre: 12, etourdi: 30, ia: { poids: 0, dMin: 0, dMax: 3 } },
  coulee: { nom: 'Coulée', icone: '💧', genre: 'bond', rec: 140, vers: 'mouvement', distance: 6, iframe: 14, ia: { poids: 0.12, dMin: 0, dMax: 5 } },
  'flaque-argent': { nom: 'Flaque d’argent', icone: '🥈', genre: 'mine', rec: 200, dg: 7, rayon: 2, etourdi: 30, kbz: 2, max: 2, look: 'mercure', ia: { poids: 0.15, dMin: 0, dMax: 6 } },

  /* ---- Aurèle Nihil, le néant (histoire) ---- */
  'eclat-vide': { nom: 'Éclat de vide', icone: '⚫', genre: 'projectile', rec: 140, charge: { duree: 64, max: 100, dgMin: 7, dgMax: 25, rMin: 0.3, rMax: 0.75 }, v: 22, guide: 0.03, ex: 1.4, exMax: 2.7, vie: 130, look: 'vide', ia: { poids: 0.45, dMin: 5, dMax: 20 } },
  effacement: { nom: 'Effacement', icone: '➖', genre: 'rayon', rec: 150, dg: 6, etourdi: 14, portee: 22, traverse: true, look: 'vide', ia: { poids: 0.45, dMin: 0, dMax: 21 } },
  absence: { nom: 'Absence', icone: '🫥', genre: 'bond', rec: 200, vers: 'dos', distance: 1.8, iframe: 12, ia: { poids: 0.25, dMin: 3, dMax: 12 } },
  gouffre: { nom: 'Gouffre', icone: '🕳️', genre: 'zone', rec: 280, ou: 'cible', rayon: 3, vie: 150, lent: 0.3, attire: 1.4, dg: 2, look: 'vide', ia: { poids: 0.3, dMin: 4, dMax: 18 } },

  /* ---- Côme Lacraie, le héros du Voyage : ses sorts s'achètent de ville en ville (voyage.js) ---- */
  'trait-craie': { nom: 'Trait de craie', icone: '✏️', genre: 'projectile', rec: 62, dg: 5, v: 26, r: 0.2, nombre: 2, ecart: 0.1, guide: 0.03, vie: 70, look: 'craie', ia: { poids: 0.45, dMin: 3, dMax: 16 } },
  'pas-trace': { nom: 'Pas tracé', icone: '👣', genre: 'bond', rec: 150, vers: 'mouvement', distance: 6, iframe: 12, ia: { poids: 0.12, dMin: 0, dMax: 5 } },
  'cercle-craie': { nom: 'Cercle piégé', icone: '⭕', genre: 'mine', rec: 200, dg: 8, rayon: 1.9, etourdi: 26, kbz: 2, max: 2, look: 'craie', ia: { poids: 0.15, dMin: 0, dMax: 6 } },
  'mur-trace': { nom: 'Mur dessiné', icone: '🧱', genre: 'mur', rec: 260, pv: 60, vie: 360, look: 'craie', ia: { poids: 0.12, dMin: 5, dMax: 16 } },
  'fleche-craie': { nom: 'Flèche tracée', icone: '➶', genre: 'rayon', rec: 140, dg: 7, etourdi: 10, portee: 20, look: 'craie', ia: { poids: 0.45, dMin: 0, dMax: 19 } },
  gomme: { nom: 'Coup de gomme', icone: '🧽', genre: 'souffle', rec: 90, dg: 8, portee: 4, angle: 0.45, kb: 8, etourdi: 10, look: 'craie', ia: { poids: 0.5, dMin: 0, dMax: 3.8 } },
  'craie-lourde': { nom: 'Craie lourde', icone: '🪨', genre: 'projectile', rec: 140, charge: { duree: 60, max: 100, dgMin: 7, dgMax: 24, rMin: 0.3, rMax: 0.7 }, v: 22, guide: 0.03, ex: 1.4, exMax: 2.6, vie: 130, look: 'craie', ia: { poids: 0.45, dMin: 5, dMax: 20 } },
  'lasso-trace': { nom: 'Lasso tracé', icone: '➰', genre: 'attire', rec: 220, portee: 13, dg: 5, etourdi: 22, look: 'craie', ia: { poids: 0.35, dMin: 5, dMax: 13 } },
  constellation: { nom: 'Constellation', icone: '✨', genre: 'projectile', rec: 110, dg: 4, v: 20, r: 0.22, nombre: 5, ecart: 0.18, guide: 0.04, vie: 90, look: 'craie', ia: { poids: 0.45, dMin: 3, dMax: 17 } },
  'onde-craie': { nom: 'Onde de poussière', icone: '🌫️', genre: 'onde', rec: 220, dg: 8, v: 16, portee: 13, kbz: 2, etourdi: 20, look: 'craie', ia: { poids: 0.3, dMin: 2, dMax: 11 } },
  esquisse: { nom: 'Esquisse', icone: '📝', genre: 'garde', rec: 220, duree: 50, contre: 12, etourdi: 30, ia: { poids: 0, dMin: 0, dMax: 3 } },
  'grand-cercle': { nom: 'Grand cercle', icone: '🔵', genre: 'zone', rec: 260, ou: 'cible', rayon: 3, vie: 150, lent: 0.35, attire: 1, dg: 3, look: 'craie', ia: { poids: 0.3, dMin: 4, dMax: 18 } },
  'double-trace': { nom: 'Double trait', icone: '🔀', genre: 'bond', rec: 190, vers: 'dos', distance: 1.8, iframe: 12, ia: { poids: 0.25, dMin: 3, dMax: 12 } },
};

/** Un emplacement de sort encore vide (le héros du Voyage n'a pas encore ses quatre sorts). */
export const SORT_VIDE = { id: '', nom: '—', icone: '·', genre: 'aucun', rec: 0, vide: true, ia: { poids: 0, dMin: 0, dMax: 0 } };

/** Le rocher du boss (même moteur que les projectiles des sorciers). */
export const PERLE_BOSS = { nom: 'Perle d’orage', genre: 'projectile', dg: 12, v: 10, r: 0.6, guide: 0.035, vie: 200, kb: 4, look: 'perle' };
export const ROCHER_BOSS = { nom: 'Rocher', genre: 'projectile', dg: 20, v: 15, r: 0.9, guide: 0.025, ex: 2, vie: 160, kb: 7, look: 'rocher' };

/**
 * Les sorts éveillés : dans son propre Territoire, chaque sort devient plus fort (dégâts ×1,25 et un
 * bonus selon son genre). Fonction pure : le moteur la garde en cache par sorcier.
 */
export function eveiller(sp) {
  const K = 1.25;
  const e = { ...sp, nom: `${sp.nom} ✦`, eveille: true };
  if (e.dg != null) e.dg *= K;
  if (e.charge) e.charge = { ...e.charge, dgMin: e.charge.dgMin * K, dgMax: e.charge.dgMax * K, rMax: e.charge.rMax * 1.2 };
  if (e.explose) e.explose = { ...e.explose, dg: e.explose.dg * K, rayon: e.explose.rayon * 1.3 };
  switch (e.genre) {
    case 'projectile':
      if (!e.charge) { e.nombre = (e.nombre || 1) + 1; e.ecart = e.ecart ?? 0.12; }
      e.v *= 1.15; if (e.r) e.r *= 1.2; if (e.ex) e.ex *= 1.3;
      break;
    case 'rayon': e.etourdi = (e.etourdi || 0) + 12; e.traverse = true; e.portee = Math.max(e.portee, 34); break;
    case 'mur': e.pv *= 1.6; e.vie = Math.round((e.vie || 300) * 1.3); e.brule = (e.brule || 0) + 1.5; break;
    case 'mine': e.rayon *= 1.4; e.max = (e.max || 2) + 1; e.etourdi = (e.etourdi || 0) + 12; break;
    case 'onde': e.v *= 1.2; e.portee = (e.portee || 14) * 1.3; e.etourdi = (e.etourdi || 18) + 10; break;
    case 'souffle': if (e.portee) e.portee *= 1.3; if (e.angle > 0) e.angle *= 0.7; e.kb = (e.kb || 0) + 3; break;
    case 'bond': e.distance *= 1.2; e.iframe = (e.iframe || 0) + 8; if (!e.explose && e.vers !== 'ruee') e.explose = { dg: 7, rayon: 2.4 }; break;
    case 'attire': e.portee *= 1.3; e.etourdi = (e.etourdi || 0) + 18; break;
    case 'zone': e.rayon *= 1.3; e.vie = Math.round(e.vie * 1.3); if (e.lent) e.lent = Math.min(0.8, e.lent * 1.3); break;
    case 'garde': e.contre *= 1.5; e.duree = Math.round(e.duree * 1.3); break;
    default:
  }
  return e;
}

/**
 * Les techniques secrètes : une par sorcier, une seule fois par Territoire (touche Territoire pendant
 * le sien). Un genre de sort et ses chiffres ; salves : [nombre, images entre deux]. Les dégâts sont
 * les mêmes pour tous (le moteur retire le multiplicateur de sorts du sorcier).
 */
export const SECRETS = {
  ysolde: { nom: 'Soleil de Forge', texte: 'Un soleil de métal fondu qui suit sa cible et explose.', genre: 'projectile', dg: 44, v: 16, r: 1.4, ex: 4, guide: 0.06, vie: 170, kb: 9, etourdi: 30, look: 'feu' },
  corentin: { nom: 'Mille Éclairs', texte: 'Six éclairs d’affilée, rien ne les arrête.', genre: 'rayon', dg: 6, etourdi: 9, portee: 40, traverse: true, salves: [6, 10], look: 'foudre' },
  maelle: { nom: 'Hiver Éternel', texte: 'Une tempête de neuf aiguilles qui gèle sur place.', genre: 'projectile', dg: 4.4, v: 30, r: 0.3, nombre: 9, ecart: 0.12, guide: 0.03, vie: 90, lent: 140, lentK: 0.65, look: 'aiguille' },
  tobias: { nom: 'Chute de la Montagne', texte: 'Un rocher grand comme une maison.', genre: 'projectile', dg: 40, v: 14, r: 1.8, ex: 4.5, guide: 0.06, vie: 170, kb: 10, etourdi: 36, look: 'rocher' },
  selene: { nom: 'Raz-de-marée d’Encre', texte: 'Deux vagues d’encre noire : il faut sauter les deux.', genre: 'onde', dg: 19, v: 12, portee: 18, etourdi: 30, kbz: 6, salves: [2, 22], look: 'encre' },
  bastien: { nom: 'Gong du Monde', texte: 'Un coup de gong qui renverse tout autour.', genre: 'souffle', angle: -1, portee: 7, dg: 36, kb: 14, kbz: 6, etourdi: 40, look: 'onde' },
  isaure: { nom: 'Pluie d’Étoiles', texte: 'Cinq étoiles filantes qui explosent.', genre: 'projectile', dg: 8, v: 18, r: 0.5, ex: 2, nombre: 5, ecart: 0.18, guide: 0.05, vie: 150, look: 'meteore' },
  aldric: { nom: 'Cathédrale de Verre', texte: 'Trois rayons de prisme qui traversent tout.', genre: 'rayon', dg: 12, etourdi: 20, portee: 40, traverse: true, salves: [3, 12], look: 'prisme' },
  lysandre: { nom: 'Mille Lames', texte: 'Sept croissants d’acier en éventail, qui font saigner.', genre: 'projectile', dg: 5.6, v: 30, r: 0.3, nombre: 7, ecart: 0.1, guide: 0.03, vie: 80, look: 'lame' },
  ilian: { nom: 'Effondrement', texte: 'Trois sphères d’espace qui sortent d’un portail, dans son dos.', genre: 'projectile', dg: 12, v: 16, r: 0.7, ex: 2.5, nombre: 3, ecart: 0.2, guide: 0.05, vie: 140, dos: true, look: 'portail' },
  vesna: { nom: 'Le Colosse', texte: 'Elle fonce, géante de glaise, et écrase tout.', genre: 'bond', vers: 'ruee', distance: 10, dg: 34, kb: 14, etourdi: 40, iframe: 22 },
  oriane: { nom: 'Forêt Vivante', texte: 'Une vague de racines qui enlace et retient longtemps.', genre: 'onde', dg: 25, v: 9, portee: 16, etourdi: 60, kbz: 2, look: 'ronce' },
  gaspard: { nom: 'Arrêt du Temps', texte: 'Le temps s’arrête : l’autre reste figé presque deux secondes.', genre: 'rayon', dg: 10, etourdi: 110, portee: 40, traverse: true, look: 'horloge' },
  nell: { nom: 'Chasse de la Pleine Lune', texte: 'Quatre loups qui traquent sans relâche.', genre: 'projectile', dg: 10, v: 16, r: 0.5, nombre: 4, ecart: 0.25, guide: 0.08, vie: 220, look: 'loup' },
  clarisse: { nom: 'Midi Absolu', texte: 'Un seul rayon de soleil, aveuglant, qui traverse tout.', genre: 'rayon', dg: 36, etourdi: 26, portee: 40, traverse: true, look: 'soleil' },
  theo: { nom: 'Ouragan', texte: 'Deux tourbillons qui projettent en l’air.', genre: 'souffle', angle: -1, portee: 8, dg: 15, kb: 18, kbz: 8, etourdi: 30, salves: [2, 25], look: 'vent' },
  margaux: { nom: 'Brume Mortelle', texte: 'Un grand nuage toxique sous l’autre, qui ronge et ralentit.', genre: 'zone', ou: 'cible', rayon: 4.5, vie: 300, dg: 4.5, lent: 0.45, look: 'poison' },
  fergus: { nom: 'Grand Ressac', texte: 'Une vague immense qui balaie l’arène.', genre: 'onde', dg: 24, v: 14, portee: 20, kbz: 7, etourdi: 30, look: 'eau' },
  ombeline: { nom: 'Nuit Totale', texte: 'Elle surgit dans son dos et l’ombre éclate.', genre: 'bond', vers: 'dos', distance: 1.6, iframe: 22, explose: { dg: 29, rayon: 3 } },
  gedeon: { nom: 'Tempête de Fer', texte: 'Neuf clous aimantés en rafale.', genre: 'projectile', dg: 4.5, v: 26, r: 0.25, nombre: 9, ecart: 0.1, guide: 0.04, vie: 90, look: 'fer' },
  rosalind: { nom: 'Sommeil Profond', texte: 'Une berceuse qui endort deux secondes.', genre: 'rayon', dg: 8, etourdi: 120, portee: 40, traverse: true, look: 'reve' },
  melisse: { nom: 'Reine de l’Essaim', texte: 'Dix abeilles qui piquent sans lâcher.', genre: 'projectile', dg: 3.1, v: 14, r: 0.25, nombre: 10, ecart: 0.15, guide: 0.07, vie: 200, look: 'abeille' },
  cyprien: { nom: 'Volée Noire', texte: 'Six corbeaux qui fondent sur leur proie.', genre: 'projectile', dg: 6.5, v: 18, r: 0.4, nombre: 6, ecart: 0.2, guide: 0.06, vie: 180, look: 'corbeau' },
  pernelle: { nom: 'Mille Grues', texte: 'Huit grues de papier tranchantes.', genre: 'projectile', dg: 5, v: 20, r: 0.3, nombre: 8, ecart: 0.13, guide: 0.05, vie: 140, look: 'papier' },
  hector: { nom: 'Prison de Fer', texte: 'Des chaînes qui ramènent et enchaînent longtemps.', genre: 'attire', portee: 30, dg: 14, etourdi: 55, look: 'chaine' },
  lucie: { nom: 'Éclosion', texte: 'Une onde de spores qui assomme.', genre: 'onde', dg: 22, v: 8, portee: 14, etourdi: 45, kbz: 3, look: 'spore' },
  baptiste: { nom: 'Quinte Royale', texte: 'Cinq cartes qui ricochent.', genre: 'projectile', dg: 8, v: 28, r: 0.3, nombre: 5, ecart: 0.14, guide: 0.03, vie: 120, rebonds: 1, look: 'carte' },
  wilhelmine: { nom: 'Glas des Âmes', texte: 'Trois coups de glas qui traversent les murs.', genre: 'rayon', dg: 11, etourdi: 30, portee: 40, traverse: true, salves: [3, 14], look: 'follet' },
  silas: { nom: 'Fournaise Cachée', texte: 'La fumée s’embrase d’un coup tout autour.', genre: 'souffle', angle: -1, portee: 6.5, dg: 40, kbz: 6, kb: 8, etourdi: 30, look: 'braise' },
  octave: { nom: 'Symphonie Finale', texte: 'Trois ondes de musique, de plus en plus fortes.', genre: 'onde', dg: 12, v: 12, portee: 18, etourdi: 20, kbz: 4, salves: [3, 18], look: 'note' },
  ninon: { nom: 'Cocon Éternel', texte: 'Un fil immense qui ramène l’autre et l’enferme dans un cocon.', genre: 'attire', portee: 30, dg: 16, etourdi: 65, look: 'soie' },
  barnabe: { nom: 'Grand Rouage', texte: 'Trois roues dentées géantes qui roulent sur l’arène.', genre: 'onde', dg: 15, v: 13, portee: 18, etourdi: 22, kbz: 5, salves: [3, 16], look: 'rouage' },
  salome: { nom: 'Statue de Sel', texte: 'Un nuage de sel qui pétrifie l’autre sur place.', genre: 'rayon', dg: 12, etourdi: 100, portee: 40, traverse: true, look: 'sel' },
  philemon: { nom: 'Transmutation', texte: 'Sept gouttes d’argent qui suivent leur cible.', genre: 'projectile', dg: 5.5, v: 18, r: 0.35, nombre: 7, ecart: 0.18, guide: 0.07, vie: 180, look: 'mercure' },
  nihil: { nom: 'Page Blanche', texte: 'Un trait de néant qui efface tout sur son passage.', genre: 'rayon', dg: 38, etourdi: 30, portee: 40, traverse: true, look: 'vide' },
};

/** Les sorts d'un sorcier, dans l'ordre des touches. */
export const sortsDe = (s) => [0, 1, 2, 3].map((i) => { const id = s.sorts[i]; return id && SORTS_PERSO[id] ? { id, ...SORTS_PERSO[id] } : { ...SORT_VIDE }; });

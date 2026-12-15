/**
 * FIL DE LAME — le catalogue des gestes : ce que fait le corps quand une technique part.
 * Chaque Nœud a sa gestuelle (STYLES : la posture d'attente, l'aura de la charge, le trait de la lame),
 * chaque forme numérotée son geste (GESTES), chaque pouvoir de Défait le sien (POUVOIRS). Tout est inventé.
 *
 * Un geste : { charge, trajet, trace, coups, fx, cadrage, fin, tempo }.
 *   charge  : la pose pendant la charge (POSES_GESTE).
 *   trajet  : le déplacement pendant la frappe (TRAJETS).
 *   trace   : le dessin de la lame dans l'air (TRACES), coups : combien de traits (1 à 7).
 *   fx      : la forme que prend l'effet (FX), cadrage : la caméra (CADRAGES), fin : la pose d'arrivée, tempo : vif, normal, lent.
 * gesteDe(cle, forme) → le geste complet (style + forme), signature(geste), arcsDe(geste) → les traits de lame à l'écran.
 * Lu par lecteur.js (2D), combat3d.js (3D) et effets.js ; testé dans test/fildelame.test.js.
 */

import { PERSOS, NOEUDS } from './monde.js';

export const POSES_GESTE = ['haute', 'iai', 'pointe', 'basse', 'dos', 'ciel', 'heron', 'tapi', 'ouvert', 'large', 'droite', 'penchee', 'plantee', 'griffe', 'garde'];
export const TRAJETS = ['droit', 'saut', 'plonge', 'tour', 'glisse', 'eclair', 'immobile', 'zigzag', 'recul', 'vrille'];
export const TRACES = ['horizontal', 'vertical', 'montant', 'diagonal', 'estoc', 'croix', 'cercle', 'eventail', 'spirale', 'griffes'];
export const FX = ['jet', 'pluie', 'mur', 'anneau', 'spirale', 'vague', 'nuee', 'eclats', 'trainee', 'colonne', 'gel'];
export const CADRAGES = ['suivi', 'contre', 'plongee', 'large', 'serre', 'tournant', 'profil', 'dos'];
export const FINS = ['coupe', 'rengaine', 'genou', 'pointe', 'haute', 'garde', 'tapi', 'heron', 'ouvert', 'griffe'];
export const TEMPOS = { vif: 0.32, normal: 0.46, lent: 0.6 };   // le moment où la lame touche (fraction de la frappe)
export const AURAS = ['tourne', 'flotte', 'monte', 'pulse', 'tombe', 'sol', 'aspire', 'spirale', 'eclate', 'vole', 'plie', 'souffle', 'couronne'];
export const TRAITS = ['pinceau', 'double', 'large', 'fin', 'plume', 'vrille', 'flamme', 'givre', 'goutte', 'dechire', 'pli', 'grain', 'halo'];

/** La gestuelle de chaque Nœud : posture d'attente, aura de la charge, trait de la lame. */
export const STYLES = {
  encre: { posture: 'basse', aura: 'tourne', trait: 'pinceau' },     // la lame traîne comme un pinceau
  rendu: { posture: 'ouvert', aura: 'flotte', trait: 'double' },
  sel: { posture: 'large', aura: 'monte', trait: 'large' },          // ancré, jambes écartées
  verre: { posture: 'droite', aura: 'pulse', trait: 'fin' },         // droit, la lame devant le visage
  heron: { posture: 'heron', aura: 'tombe', trait: 'plume' },        // sur une jambe
  lierre: { posture: 'tapi', aura: 'sol', trait: 'vrille' },         // au ras du sol
  cendre: { posture: 'haute', aura: 'aspire', trait: 'flamme' },     // la lame au-dessus de la tête
  givre: { posture: 'iai', aura: 'spirale', trait: 'givre' },        // la main sur la poignée, lame au fourreau
  ambre: { posture: 'pointe', aura: 'eclate', trait: 'goutte' },     // la pointe vers l'ennemi
  corbeau: { posture: 'dos', aura: 'vole', trait: 'dechire' },       // la lame cachée dans le dos
  papier: { posture: 'penchee', aura: 'plie', trait: 'pli' },        // penché, prêt à se déplier
  sable: { posture: 'plantee', aura: 'souffle', trait: 'grain' },    // la lame plantée dans le sol
  eclipse: { posture: 'ciel', aura: 'couronne', trait: 'halo' },     // la lame vers le ciel
};
/** Les Défaits : une gestuelle de bête. */
export const STYLE_DEFAIT = { posture: 'griffe', aura: 'pulse', trait: 'dechire' };

// « charge trajet trace coups fx cadrage fin tempo »
const g = (s) => { const [charge, trajet, trace, coups, fx, cadrage, fin, tempo] = s.split(' '); return { charge, trajet, trace, coups: +coups, fx, cadrage, fin, tempo }; };

/** Le geste de chaque forme, dans l'ordre des formes de NOEUDS. */
export const GESTES = {
  encre: [
    g('basse droit horizontal 1 trainee profil coupe vif'),          // Premier trait : un seul trait, net
    g('ciel saut vertical 1 pluie contre genou lent'),               // Goutte suspendue : elle tombe du ciel
    g('basse glisse eventail 3 vague large tapi normal'),            // Lavis : la couleur qui s'étale au sol
    g('haute tour spirale 4 spirale tournant haute vif'),            // Calligraphie du vent
    g('tapi immobile cercle 1 anneau plongee garde lent'),           // Tache qui dévore
    g('iai eclair diagonal 2 eclats dos rengaine vif'),              // Pinceau sec
    g('dos zigzag croix 7 colonne serre rengaine lent'),             // Signature
  ],
  rendu: [g('ouvert immobile cercle 1 colonne plongee ouvert lent')],
  sel: [
    g('pointe droit estoc 1 eclats suivi pointe vif'),               // Grain
    g('haute saut vertical 1 mur contre genou normal'),              // Saline
    g('basse immobile montant 1 mur large garde lent'),              // Croûte de mer : un mur de sel sort du sol
    g('haute zigzag eventail 5 pluie profil coupe vif'),             // Embrun
    g('tapi glisse horizontal 2 vague plongee tapi normal'),         // Marais salant
    g('ciel plonge vertical 1 anneau contre genou lent'),            // Pierre de sel
  ],
  verre: [
    g('pointe eclair estoc 1 eclats serre rengaine vif'),            // Éclat
    g('haute immobile croix 4 mur large pointe normal'),             // Vitrail
    g('droite tour eventail 3 jet tournant haute vif'),              // Prisme : la lumière se partage en rayons
    g('iai eclair croix 2 eclats dos rengaine normal'),              // Miroir brisé
    g('dos recul cercle 1 anneau profil garde lent'),                // Verre soufflé
    g('ciel vrille spirale 6 colonne contre haute lent'),            // Cathédrale de verre
  ],
  heron: [
    g('heron droit estoc 1 trainee profil pointe vif'),              // Bec
    g('heron immobile montant 1 gel large heron lent'),              // Patte immobile
    g('heron saut montant 2 nuee contre haute normal'),              // Envol
    g('ciel plonge vertical 1 colonne plongee genou vif'),           // Plongée
    g('heron vrille cercle 3 spirale tournant heron lent'),          // Héron cendré
  ],
  lierre: [
    g('tapi tour spirale 2 spirale suivi coupe vif'),                // Vrille
    g('tapi immobile montant 3 mur contre tapi normal'),             // Racine
    g('ouvert recul eventail 3 mur large garde lent'),               // Mur vivant
    g('ouvert zigzag cercle 2 anneau serre ouvert normal'),          // Étreinte
    g('ciel immobile eventail 5 colonne plongee haute lent'),        // La forêt se referme
  ],
  cendre: [
    g('iai droit montant 1 trainee contre coupe vif'),               // Braise couverte
    g('haute saut vertical 1 pluie plongee genou lent'),             // Retombée
    g('basse tour horizontal 2 anneau tournant garde normal'),       // Foyer
    g('plantee immobile montant 1 colonne contre haute lent'),       // Volcan éteint
  ],
  givre: [
    g('iai immobile cercle 6 gel serre rengaine lent'),              // Fleur de givre : six pétales
    g('basse glisse horizontal 1 vague profil tapi vif'),            // Verglas
    g('ciel plonge estoc 3 pluie contre pointe vif'),                // Stalactite
    g('iai eclair horizontal 1 gel dos rengaine lent'),              // Silence blanc
  ],
  ambre: [
    g('pointe saut estoc 1 pluie suivi pointe normal'),              // Goutte de résine
    g('dos immobile croix 2 gel large tapi lent'),                 // Fossile
    g('ciel tour spirale 3 anneau tournant haute lent'),             // Mille ans
  ],
  corbeau: [
    g('dos zigzag diagonal 1 nuee suivi rengaine vif'),              // Plume noire
    g('haute plonge estoc 1 eclats plongee pointe vif'),             // Bec-de-corbin
    g('ouvert eclair eventail 6 nuee tournant ouvert vif'),          // Nuée
    g('ciel vrille croix 4 pluie contre haute lent'),                // Ciel de deuil
  ],
  papier: [
    g('pointe droit vertical 2 trainee profil garde vif'),           // Pli
    g('ouvert saut diagonal 2 nuee contre ouvert normal'),           // Grue
    g('ouvert immobile eventail 7 nuee large haute normal'),         // Mille grues
    g('basse zigzag spirale 3 vague suivi coupe normal'),            // Serpent de papier
  ],
  sable: [
    g('haute immobile croix 2 pluie serre garde lent'),              // Sablier
    g('basse glisse montant 1 vague profil tapi normal'),            // Dune
    g('dos tour horizontal 3 spirale tournant coupe vif'),           // Vent du désert
    g('plantee recul cercle 1 spirale plongee genou lent'),          // Engloutir
  ],
  eclipse: [
    g('ciel saut cercle 1 anneau contre haute normal'),              // Couronne
    g('iai eclair diagonal 1 trainee dos rengaine vif'),             // Ombre portée
    g('ouvert immobile cercle 1 colonne large ouvert lent'),         // Totalité
  ],
};

/** Le geste de chaque pouvoir de Défait (par son nom). */
export const POUVOIRS = {
  'Berceau d’épines': g('griffe immobile montant 3 mur contre ouvert lent'),
  'Bras de saule': g('ouvert droit horizontal 2 trainee suivi ouvert normal'),
  'Reflet qui mord': g('ouvert recul griffes 2 eclats serre griffe normal'),
  'Couloir sans fin': g('ouvert zigzag croix 3 eclats tournant garde normal'),
  'Toupie de fil': g('griffe tour spirale 4 spirale tournant ouvert vif'),
  Griffes: g('griffe droit griffes 1 eclats suivi griffe vif'),
  Bond: g('griffe saut griffes 2 jet contre tapi vif'),
  Filets: g('ouvert immobile eventail 4 pluie large ouvert lent'),
  'Lame de fond': g('tapi glisse montant 1 vague profil haute normal'),
  'Verre noir': g('griffe eclair estoc 2 eclats serre pointe vif'),
  'Vitrail brisé': g('ouvert vrille croix 4 pluie contre griffe normal'),
  'Mèche': g('griffe droit montant 1 trainee contre griffe vif'),
  'Papier brûlant': g('ouvert immobile eventail 3 nuee plongee ouvert normal'),
  Berceuse: g('ouvert immobile cercle 1 gel serre ouvert lent'),
  'Dernière note': g('griffe eclair estoc 1 colonne dos griffe vif'),
  'Boîte à musique': g('tapi tour cercle 3 anneau tournant ouvert normal'),
  'Masque de joie': g('ouvert zigzag montant 2 eclats serre ouvert vif'),
  'Masque de colère': g('griffe droit vertical 2 jet contre griffe normal'),
  'Cent visages': g('ouvert eclair eventail 7 nuee tournant garde vif'),
  'Seconde volée': g('tapi eclair horizontal 1 gel profil griffe vif'),
  Ressort: g('tapi saut montant 1 mur contre tapi vif'),
  Minuit: g('ciel immobile vertical 1 colonne plongee haute lent'),
  'Marée noire': g('ouvert immobile horizontal 1 vague large ouvert lent'),
  Ressac: g('griffe recul eventail 2 vague profil garde normal'),
  'Nom volé': g('griffe eclair griffes 3 nuee serre pointe vif'),
  Registre: g('ouvert immobile croix 2 pluie plongee ouvert normal'),
  'Fil rouge': g('pointe droit estoc 1 trainee suivi pointe vif'),
  Cocon: g('ouvert tour spirale 2 spirale tournant ouvert lent'),
  'Destin noué': g('ciel immobile croix 1 anneau contre haute lent'),
  'Lanterne qui brûle': g('haute droit vertical 1 colonne suivi griffe normal'),
  'Mille lanternes': g('ouvert immobile eventail 6 pluie large haute normal'),
  'Flamme oubliée': g('tapi eclair montant 2 colonne dos griffe vif'),
  'Dénouer': g('ciel immobile cercle 1 anneau large ouvert lent'),
  'Le Vide': g('griffe eclair horizontal 1 anneau dos garde vif'),
  'Trame défaite': g('ciel vrille spirale 7 colonne tournant ouvert lent'),
};

const PAR_DEFAUT = g('garde droit horizontal 1 jet suivi coupe normal');
export const CHAMPS = ['charge', 'trajet', 'trace', 'coups', 'fx', 'cadrage', 'fin', 'tempo'];
export const signature = (geste) => CHAMPS.map((k) => geste[k]).join(' ');

/** Le geste complet d'une technique : la gestuelle du Nœud (ou du Défait) et le geste de la forme. */
export function gesteDe(cle, forme = 1, noeud) {
  const p = PERSOS[cle] || {};
  if (p.pouvoirs) {
    const a = p.pouvoirs[Math.max(0, Math.min(p.pouvoirs.length - 1, (forme || 1) - 1))];
    return { ...STYLE_DEFAIT, ...(POUVOIRS[a[0]] || PAR_DEFAUT), nom: a[0], forme: forme || 1 };
  }
  const n = noeud || p.noeud;
  const liste = GESTES[n];
  if (!liste) return { ...STYLE_DEFAIT, posture: 'garde', trait: 'fin', ...PAR_DEFAUT, forme: 1 };
  const f = Math.max(1, Math.min(liste.length, forme || 1));
  return { ...STYLES[n], ...liste[f - 1], noeud: n, forme: f, nom: NOEUDS[n].formes[f - 1] };
}

/**
 * Les traits de lame à dessiner à l'écran (fractions de l'écran, angles en radians), dans l'ordre, avec leur retard (s).
 * vers : 1 si l'attaquant va vers la droite, -1 sinon.
 */
export function arcsDe(geste, vers = 1) {
  const n = Math.max(1, geste.coups || 1), out = [];
  const m = (a) => (vers > 0 ? a : Math.PI - a);   // retourne un angle de gauche à droite
  const arcM = (x, y, r, a0, a1, retard, ep = 1) => out.push({ x: vers > 0 ? x : 1 - x, y, r, a0: m(a0), a1: m(a1), retard, ep });
  const pas = n > 1 ? Math.min(0.12, 0.5 / n) : 0;
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) - 0.5 : 0, t = i * pas;
    switch (geste.trace) {
      case 'horizontal': arcM(0.5, 0.55 + k * 0.2, 0.42, -2.7, -0.45, t); break;
      case 'vertical': arcM(0.5 + k * 0.2, 0.5, 0.36, -1.9, 0.6, t); break;
      case 'montant': arcM(0.5 + k * 0.15, 0.45, 0.34, 1.9, -0.7, t); break;
      case 'diagonal': arcM(0.5, 0.5 + k * 0.15, 0.4, -2.4, 0.3, t); break;
      case 'estoc': arcM(0.2 + i * 0.06, 0.52 + k * 0.1, 3.2, -0.012, 0.012, t, 0.6); break;   // un rayon presque droit
      case 'croix': arcM(0.5, 0.5, 0.38, i % 2 ? -0.7 : -2.4, i % 2 ? 2.2 : 0.8, t); break;
      case 'cercle': arcM(0.5, 0.52, 0.3 + i * 0.03, -1.57, 4.71, t, 0.8); break;
      case 'eventail': arcM(0.42, 0.62, 0.25 + i * 0.05, -1.6 - k * 1.2, -0.2 - k * 0.6, t, 0.7); break;
      case 'spirale': arcM(0.5, 0.52, 0.12 + i * 0.08, i * 1.4, i * 1.4 + 3.6, t, 0.7); break;
      case 'griffes': for (let j = -1; j <= 1; j++) arcM(0.5 + j * 0.05, 0.5 + k * 0.1, 0.36, -2.2, 0.2, t + 0.02 * (j + 1), 0.45); break;
      default: arcM(0.5, 0.55, 0.42, -2.6, 0.4, t);
    }
  }
  return out;
}

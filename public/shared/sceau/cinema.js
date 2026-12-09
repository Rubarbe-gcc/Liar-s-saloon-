/**
 * SCEAU — le Cinéma : la série « Les Carnets de Côme » (saison 1 en entier, puis un épisode chaque mercredi et chaque samedi) et le film « La Nuit sans Craie ».
 * Des scènes de cinématique (S, R, D), plus les scènes d'action : { combat: { niveaux, regles, heros } }
 * = un vrai combat entre deux ordinateurs, filmé par la caméra du jeu, avec des répliques par-dessus.
 * Tout est inventé : personnages, lieux, histoire.
 */

import { pas, mettreATerre, camp, ajouter, ouvrirChoc, cleTerritoire, forcerUlti, forcerSort, abattreSbires, echanger } from './combat.js';
import { MANCHE, DASH, TERRITOIRE, BATAILLE, REGLES_T } from './regles.js';
import { SORCIER, INCANTATIONS, TERRITOIRES } from './sorciers.js';

/* ---------------- Les sbires ---------------- */
/** Des hommes de main inventés, masqués et encapuchonnés : le moteur leur prête le corps et les sorts d'un sorcier (id),
 *  l'écran montre leur nom. Dans une scène, on les nomme comme des acteurs ('brumeux'…). Ils restent à terre une fois K.O. */
const capuche = (robe, accent, manteau, sombre) => ({ couleurs: { robe, accent, cheveux: '#111' }, dessin: { manteau, chemise: sombre, pantalon: sombre, bottes: '#0a0a0c', col: 'capuche', capucheHaute: true, tete: 'masque', marques: [], barbe: null } });
export const SBIRES = {
  brumeux: { id: 'silas', nom: 'Brumeux', surnom: 'homme de fumée de Silas', tenue: capuche('#3a3444', '#b8a8ff', '#2c2834', '#18161c') },
  chefbrume: { id: 'hector', nom: 'Capitaine des Brumeux', surnom: 'le bras droit de Silas', tenue: capuche('#2a2030', '#ff6a8a', '#22182a', '#120c16') },
  ferrailleur: { id: 'gedeon', nom: 'Ferrailleur', surnom: 'mineur aimanté', tenue: capuche('#5a3a22', '#ff9a3a', '#4a2e1a', '#2a1a10') },
  corbeau: { id: 'cyprien', nom: 'Corbeau de Freux', surnom: 'gamin à plumes', tenue: capuche('#141418', '#4ad8ff', '#0e0e12', '#08080a') },
  // Pas un sbire : Maîtresse Odile (corps de Salomé, tenue de craie), nommée, qui se relève.
  odile: { id: 'salome', nom: 'Maîtresse Odile', surnom: 'la maîtresse de Côme', nomme: true, tenue: { couleurs: { robe: '#ece6d6', accent: '#fffaf0', peau: '#e2c0a4', cheveux: '#e8e8ee' } } },
  efface: { id: 'nihil', nom: 'Effacé', surnom: 'ce qu’il reste d’un sorcier vidé', tenue: capuche('#e8e8ec', '#ffffff', '#dcdce0', '#c8c8cc') },
};
export const idDe = (a) => SBIRES[a]?.id ?? a;

/* ---------------- Le démon du Cinéma ---------------- */
/** Malcendre, le Démon du Cratère (inventé) : Odile l'a scellé sous le Cratère il y a quarante ans ; la page blanche efface
 *  le sceau à la fin du film 1. Pas jouable (pas dans SORCIERS). Son Territoire, la Fournaise sans Fin, ne se referme pas
 *  tout seul (une heure) : seule une bataille de Territoires le recouvre. */
export const DEMON = 'malcendre';
SORCIER[DEMON] = {
  id: DEMON, nom: 'Malcendre', surnom: 'le Démon du Cratère', element: 'cendre',
  couleurs: { robe: '#1a0a08', accent: '#ff4a0a', peau: '#4a3430', cheveux: '#0a0606' },
  style: 'Le feu qui ne s’éteint pas : des boules de braise, des murs de flammes, la terre qui tremble, des bonds qui explosent.',
  mult: { pv: 1.4, vitesse: 1, frappe: 1.3, sorts: 1.7, feu: 1.1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: 0 },
  ia: { distance: 8, feu: 0.5, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
  frappe: 'Griffe de cendre', sorts: ['boule-feu', 'mur-flammes', 'seisme', 'bond-braise'],
  dessin: { taille: 1.12, carrure: 1.55, cheveux: 'pics', tenue: 'cape', manteau: '#120a08', chemise: '#2a0c06', pantalon: '#140a08', bottes: '#0a0504', col: 'fourrure', gants: 'gantelets', epaulette: [-1, 1], marques: ['visage', 'bras', 'torse'], tete: 'cornes' },
  territoire: { k: 'fournaise', nom: 'La Fournaise sans Fin', effet: 'Un four qui ne se referme jamais : il brûle, il attire, et il se nourrit de ce qu’il brûle.', signe: 'paumes', ciel: '#160402', brume: '#3a0a04', sol: '#200604', lumiere: '#ff3a0a', duree: 60 * 60 * 60 },
  devise: 'Tout ce qui brûle me nourrit.',
};
INCANTATIONS.fournaise = ['Tout ce qui brûle me nourrit.', 'Tout ce que je nourris brûle encore.', 'Ne te referme jamais, Fournaise sans Fin.'];
TERRITOIRES.fournaise = { ...SORCIER[DEMON].territoire, sorcier: DEMON, couleur: '#ff4a0a', incantation: INCANTATIONS.fournaise };
REGLES_T.fournaise = { dg: 1.2, recu: 0.7, attire: 0.5, brule: { toutes: 30, dg: 1.2 } };

/* ---------------- Les quatre niveaux de maîtrise ---------------- */
/** Ce que le Cinéma raconte : chaque niveau est une marche au-dessus du précédent. */
export const NIVEAUX_MAITRISE = [
  { n: 1, nom: 'La maîtrise du Sceau', texte: 'Les sorts seulement. Les apprentis et les sbires en restent là.' },
  { n: 2, nom: 'Le Territoire', texte: 'Ouvrir son monde, quelques secondes.' },
  { n: 3, nom: 'Le Territoire constant', texte: 'Le tenir aussi longtemps qu’on respire : Clarisse, le démon Malcendre, Nihil ; Côme à la fin du film.' },
  { n: 4, nom: 'Le Territoire éveillé', texte: 'Une autre forme du même monde, avec de nouveaux pouvoirs : Nihil (la Page Arrachée), puis Côme (le Tableau Vivant).' },
];
/** Niveau 3 : ceux qui tiennent leur Territoire (au Cinéma, il dure CONSTANT fois plus longtemps). Côme y arrive avec le Tableau complet (terr 3). */
export const CONSTANTS = ['clarisse', 'nihil'];
export const CONSTANT = 15;
/** Niveau 4 : la forme éveillée de leur Territoire (combattant.terrK), qui ne se referme pas de la scène. */
export const EVEILS = { nihil: 'page', come: 'vivant' };
export const EVEIL_DUREE = 30;
INCANTATIONS.page = ['Avant le blanc…', '…il y avait la page.', 'Éveille-toi, Monde Blanc. La Page Arrachée.'];
TERRITOIRES.page = { k: 'page', nom: 'La Page Arrachée', effet: 'Le Monde Blanc éveillé : un envers sans fond où des pages arrachées tombent vers le haut. Il attire, efface, et chaque page qui touche fait mal.',
  signe: 'vide', ciel: '#d8d8dc', brume: '#9a9aa4', sol: '#f0f0f2', lumiere: '#b8b8ff', sorcier: 'nihil', couleur: '#9a9aff', incantation: INCANTATIONS.page };
REGLES_T.page = { dg: 1.4, recu: 0.6, lentK: 0.35, attire: 1.3, brule: { toutes: 45, dg: 1.5 }, pluie: { toutes: 40, dg: 6, look: 'papier', bord: true, v: 22, guide: 0.06, r: 0.4, kb: 5 } };
INCANTATIONS.vivant = ['Un trait, puis un autre.', 'Ce que je dessine respire.', 'Éveille-toi, Tableau Vivant.'];
TERRITOIRES.vivant = { k: 'vivant', nom: 'Le Tableau Vivant', effet: 'Le Grand Tableau éveillé : ses dessins sortent de l’ardoise et vivent. La craie de cinq couleurs pleut, soigne Côme, et chaque coup lui rend de la vie.',
  signe: 'trace', ciel: '#0c1714', brume: '#2a4a40', sol: '#14241e', lumiere: '#ffe08a', sorcier: 'come', couleur: '#ffd34a', incantation: INCANTATIONS.vivant };
REGLES_T.vivant = { dg: 1.35, recu: 0.65, lentK: 0.3, vol: 0.25, soin: 1.5, pluie: { toutes: 35, dg: 6, look: 'craie', v: 24, r: 0.35, guide: 0.07 }, piege: { toutes: 90, dg: 9, look: 'craie' } };
/** Les sorciers d'une scène pour le moteur, et les tenues de tous ses combattants (acteurs, puis alliés et sbires de `combat.avec`). */
export function distribuer(sc) {
  const tous = [...sc.acteurs, ...(sc.combat?.avec || []).map((x) => x.qui)];
  return { ids: sc.acteurs.map(idDe), tenues: tous.map((a, i) => SBIRES[a]?.tenue || (i < 2 && sc.tenues?.[i]) || false) };
}
/** Après creerCombat : les sbires parmi les acteurs, puis les renforts et alliés de `combat.avec` ({ qui, camp, niveau, pv, attente }). */
export function renforcer(m, sc) {
  sc.acteurs.forEach((a, e) => { if (SBIRES[a] && m.c[e]) { m.c[e].sbire = !SBIRES[a].nomme; m.c[e].nomCine = SBIRES[a].nom; } });
  for (const x of sc.combat?.avec || []) {
    const c = ajouter(m, idDe(x.qui), { ...x, sbire: !!SBIRES[x.qui] && !SBIRES[x.qui].nomme });
    if (SBIRES[x.qui]) c.nomCine = SBIRES[x.qui].nom;
    if (x.vide) c.vide = true;
  }
}

/* ---------------- La hiérarchie des Territoires ---------------- */
/** Du moins au plus développé. Au Choc, dans le Cinéma, le plus développé l'emporte toujours : on voit SON ouverture,
 *  son monde s'étend et recouvre l'autre (le Sceau du plus faible se brise). Côme monte avec l'histoire (terr 1 → 3). */
export const HIERARCHIE = [
  ['cyprien', 'La Nuée — Cyprien'], ['wilhelmine', 'Les Limbes — Wilhelmine'], ['lucie', 'La Sporée — Lucie'],
  ['come1', 'Le Grand Tableau en esquisse — Côme, épisodes 3 et 4 (il ne tient pas)'],
  ['theo', 'La Tempête — Théo'], ['pernelle', 'La Ville de Papier — Pernelle'], ['gedeon', 'Le Pôle — Gédéon'], ['ombeline', 'L’Éclipse — Ombeline'],
  ['tobias', 'Les Menhirs — Tobias, Gardien de Brume-Haute'], ['fergus', 'La Marée Haute — Fergus, Gardien de Port-Lanterne'],
  ['aldric', 'Le Palais des Miroirs — Aldric, Gardien de Cristalbourg'],
  ['come2', 'Le Grand Tableau — Côme, à partir de l’épisode 5 (la leçon d’Isaure ; il bat Aldric, puis Fergus)'],
  ['hector', 'La Geôle — Hector'], ['silas', 'Le Brouillard — Silas'], ['rosalind', 'La Rêverie — Rosalind'], ['isaure', 'Le Puits — Isaure, Gardienne de Haute-Étoile'],
  ['malcendre', 'La Fournaise sans Fin — Malcendre, le démon du Cratère (film 1 : elle ne se referme jamais)'],
  ['clarisse', 'Le Zénith — Clarisse, la Grande Gardienne d’Ivoire'], ['come3', 'Le Grand Tableau étoilé — Côme, le film final (un an plus tard)'],
  ['nihil', 'Le Monde Blanc — Aurèle Nihil (constant)'], ['come4', 'Le Grand Tableau complet — Côme, la fin du film (constant)'],
  ['page', 'La Page Arrachée — le Monde Blanc éveillé'], ['vivant', 'Le Tableau Vivant — le Grand Tableau éveillé'],
];
const RANG = Object.fromEntries(HIERARCHIE.map(([k], i) => [k, i]));

/* ---------------- Le classement de puissance ---------------- */
/** Tous les combattants du Cinéma, du plus faible au plus fort (puissance sur 100). Côme monte avec l'histoire (come1 → come4),
 *  et une forme éveillée (page, vivant) compte comme le personnage le plus fort. */
export const CLASSEMENT = [
  // Saison 1 : des apprentis (10 à 16 au départ), Côme sans Territoire (12), puis les Gardiens (36 à 40), Silas (48), Isaure (52), Odile (60).
  // Le film 1 : Malcendre (66). La saison 2 et le film final : Clarisse (72), Côme un an plus tard (74), Nihil (86) et les formes ultimes.
  // Les apprentis (APPRENTIS) partent 6 points plus bas et prennent +6 par niveau de maîtrise gagné.
  ['brumeux', 3, 'Brumeux, homme de fumée de Silas'], ['efface', 6, 'Effacé, sorcier vidé par Nihil'],
  ['ferrailleur', 8, 'Ferrailleur, mineur aimanté'],
  ['cyprien', 16, 'Cyprien'], ['wilhelmine', 17, 'Wilhelmine'], ['lucie', 18, 'Lucie'],
  ['theo', 20, 'Théo'], ['come1', 20, 'Côme, le Territoire en esquisse (épisodes 3 et 4)'],
  ['chefbrume', 21, 'Capitaine des Brumeux'], ['pernelle', 21, 'Pernelle'], ['gedeon', 22, 'Gédéon'],
  ['ombeline', 30, 'Ombeline'],
  ['tobias', 36, 'Tobias, Gardien de Brume-Haute'], ['fergus', 38, 'Fergus, Gardien de Port-Lanterne'], ['aldric', 40, 'Aldric, Gardien de Cristalbourg'],
  ['come2', 42, 'Côme, le Grand Tableau (de l’épisode 5 à la fin de la saison 1)'],
  ['gaspard', 44, 'Gaspard'], ['hector', 44, 'Hector'], ['silas', 48, 'Silas'], ['rosalind', 50, 'Rosalind'],
  ['isaure', 52, 'Isaure, Gardienne de Haute-Étoile'], ['odile', 60, 'Maîtresse Odile'],
  ['malcendre', 66, 'Malcendre, le Démon du Cratère'],
  ['clarisse', 72, 'Clarisse, la Grande Gardienne d’Ivoire'], ['come3', 74, 'Côme, un an plus tard (le film final)'],
  ['nihil', 86, 'Aurèle Nihil'], ['come4', 88, 'Côme, le Tableau complet'],
  ['page', 94, 'Nihil éveillé (la Page Arrachée)'], ['vivant', 100, 'Côme éveillé (le Tableau Vivant)'],
];
const PUISSANCE = Object.fromEntries(CLASSEMENT.map(([k, p]) => [k, p]));
const EVEILS_K = new Set(Object.values(EVEILS));
/** La puissance du combattant cle (clé du Cinéma : 'brumeux', 'come'…) à ce moment de l'histoire. */
export function puissanceDe(cle, heros, terrK) {
  if (terrK && PUISSANCE[terrK] !== undefined) return PUISSANCE[terrK];
  if (cle === 'come') return PUISSANCE[heros?.rangT ?? ['come1', 'come1', 'come3', 'come4'][heros?.terr ?? 1]];
  return PUISSANCE[cle] ?? PUISSANCE[idDe(cle)] ?? 40;
}
/** Ouvrir son Territoire : ses chances de gagner augmentent de 30 % (puissance 0) à 80 % (puissance 100). */
export const avantageTerritoire = (p) => 0.3 + 0.5 * Math.max(0, Math.min(100, p)) / 100;
/** Ce que ça change à l'écran, Territoire ouvert : chances 50 % × (1 + avantage), soit un rapport de forces r = p / (1 − p),
 *  partagé entre les coups qu'il donne (× √r) et ceux qu'il reçoit (÷ √r). De ×1,36 (puissance 0) à ×3 (puissance 100). */
export const forceTerritoire = (a) => { const p = Math.min(0.95, 0.5 * (1 + a)); return Math.sqrt(p / (1 - p)); };
/** Le rang du Territoire de l'acteur id. Côme : heros.rangT (son étape dans l'histoire), sinon d'après son Territoire (terr 1 → esquisse, 2 → étoilé, 3 → complet). */
export const rangTerritoire = (id, heros) => RANG[id === 'come' ? heros?.rangT ?? ['come1', 'come1', 'come3', 'come4'][heros?.terr ?? 1] : idDe(id)] ?? RANG.gedeon;

/* ---------------- L'arbitre ---------------- */
/**
 * Le combat filmé suit le scénario (combat.gagnant) :
 * - 0 ou 1 : ce combattant gagne. Avant la finale (debutFinale : les plans muets après la dernière réplique), personne n'est mis K.O. :
 *   celui qui tombe se relève sur place (CHUTE de regles.js). En finale, le perdant reste sous 30 % de sa vie, n'ouvre plus de Territoire,
 *   prend des coups ×3, et son K.O. finit le combat ; le vainqueur garde au moins 45 % de sa vie (l'ordinateur blessé fuit).
 * - 'nul' : en finale, les deux s'écroulent ensemble (double K.O.).
 * - 'stop' : un combat interrompu (quelqu'un s'interpose) : personne ne finit à terre, la scène suit ses plans.
 * Pas de fin au temps ; après le K.O., le combat ne repart pas (pas de manche suivante, personne ne revient à sa place).
 */
export function debutFinale(sc) {
  let i = sc.plans.length;
  while (i > 0 && !sc.plans[i - 1].t) i--;
  return Math.min(i, sc.plans.length - 1);
}
/** Pendant les dialogues, la part des dégâts qui compte (une ou deux chutes par combat, pas une toutes les dix secondes). */
const ENCAISSE = 0.1;
/** Pour montrer l'écart entre deux sorciers (o, pris dans le combat de la scène) :
 *  intouchable: e → e esquive tout (pas de côté, image fantôme) et ne perd jamais de vie ;
 *  tient: s → au Choc, le Territoire le plus faible s'ouvre quand même et tient s secondes avant que l'autre le recouvre. */
export function arbitre(m, gagnant, { intouchable = -1, tient = 0, heros, cles = [], sansTerr = [], bataille = false, eveilles = [], maitrise = {}, puissances = {} } = {}) {
  // La puissance de chacun à ce moment de l'histoire (le classement vivant : tout le monde peut monter ou descendre) ;
  // une forme éveillée compte pour la sienne, Côme suit son étape (heros).
  const puis = (e) => { const c = m.c[e], k = cles[e] ?? c.id; if (c.terrK && EVEILS_K.has(c.terrK)) return PUISSANCE[c.terrK]; if (idDe(k) === 'come') return puissanceDe('come', heros, c.terrK); return puissances[k] ?? puissanceDe(k, heros, c.terrK); };
  const rang = puis;
  let ultiAttente = -1;
  let sorts = [];   // les sorts du narrateur qui attendent que leur lanceur soit debout   // une ulti du scénario qui attend que son lanceur soit debout
  m.terrScenario = true;   // un Territoire ouvert tient toute la scène (sauf s'il est recouvert, brisé, ou que son maître tombe)
  m.sansUlti = true;   // les films suivent leur scénario : l'ulti part quand une réplique le dit ({ ulti: e }), jamais d'elle-même
  // Niveau 3 : un Territoire constant dure CONSTANT fois plus longtemps. Niveau 4 : déjà éveillé (une scène précédente).
  m.c.forEach((c, e) => { if (idDe(c.id) === 'come' ? (heros?.terr ?? 1) >= 3 : (maitrise[cles[e]] ?? (CONSTANTS.includes(idDe(c.id)) ? 3 : 2)) >= 3) c.dureeT = TERRITOIRE.duree * CONSTANT; });
  for (const e of eveilles) { const c = m.c[e], k = c && EVEILS[idDe(c.id)]; if (k) { c.terrK = k; c.dureeT = TERRITOIRE.duree * EVEIL_DUREE; } }
  // Ceux qui n'ont pas encore de Territoire (APPRENTIS pas encore passés par leur première fois, et tous les sbires).
  const verrou = new Set();
  cles.forEach((k, e) => { if (sansTerr.includes(k)) verrou.add(e); });
  m.c.forEach((c, e) => { if (c.sbire) verrou.add(e); });   // (après renforcer : les sbires sont marqués)
  const bloque = (e) => verrou.has(e);
  let attente = -1;   // un Territoire du scénario qui attend son moment (l'acteur à terre, ou le Territoire d'un plus fort ouvert)
  /** Ouvre le Territoire en attente si c'est possible maintenant (voir ouvre). */
  function tenter(evs) {
    const e = attente, c = m.c[e], tr = m.territoire;
    if (e < 0 || !c || c.pv <= 0 || c.releve > 0 || m.phase !== 'combat' || tr?.phase === 'bataille' || tr?.phase === 'choc' || tr?.phase === 'signe') return;
    if (tr?.e === e && (tr.phase === 'dome' || tr.phase === 'actif')) { attente = -1; return; }   // déjà ouvert
    const autre = tr && (tr.phase === 'dome' || tr.phase === 'actif') ? tr : null;
    if (autre?.phase === 'dome') return;   // on attend que son dôme se referme
    for (const x of m.c) if (x.action?.k === 'signe') x.action = null;
    attente = -1;
    if (autre && bataille && !bat && e < 2 && autre.e < 2) {
      // La grande bataille du scénario : le Choc des deux Territoires, puis seul le gagnant du Choc s'ouvre.
      // Le futur perdant domine d'abord (il gagne le Choc) ; le vainqueur percera plus tard (perce, eveille) et recouvrira son monde.
      for (const x of m.c) x.jauge = 0;
      const ga = gagnant === 0 || gagnant === 1 ? gagnant : e;
      bat = { ga, perce: null };
      ouvrirChoc(m, e, autre.e, 1 - ga);
      evs.push({ type: 'choc', joueur: e, nom: m.territoire.ka, texte: m.territoire.kb });
      return;
    }
    if (autre && rang(e) <= rang(autre.e)) {
      // Au Cinéma les Territoires ne s'usent pas : si le scénario dit qu'il ouvre le sien, celui qui était ouvert se referme d'abord.
      if (autre.phase !== 'actif') { attente = e; return; }
      evs.push({ type: 'territoire-fin', joueur: autre.e, nom: autre.k });
      m.territoire = null;
      c.jauge = 0;
      ouvrir(e, evs, false);
      return;
    }
    c.jauge = 0;
    ouvrir(e, evs, !!autre);
  }
  let bat = null;     // la grande bataille de Territoires du scénario (un Choc) : { ga, perce }
  const avales = new Set();   // ceux dont le Territoire a été recouvert : ils ne le rouvrent plus de la scène
  let relais = null;   // { fort, f } : le plus fort ouvrira le sien à l'image f, par-dessus celui du plus faible
  /** Le Territoire de e s'ouvre (signe passé, le dôme se referme : la cinématique d'ouverture) ; celui de l'autre est avalé. */
  function ouvrir(e, evs, briser = true) {
    const tr = m.territoire, f = m.c[1 - e], c = m.c[e], k = cleTerritoire(c);
    const recouvre = tr && tr.phase === 'actif' ? tr.k : null;   // (le sien, quand il s'éveille)   // son monde reste visible jusqu'à ce que le dôme du plus fort se ferme
    if (briser) { evs.push({ type: 'sceau-brise', joueur: f.e }); avales.add(f.e); }
    for (const x of m.c) { if (x.action?.k === 'signe') x.action = null; x.jauge = 0; }
    m.territoire = { e, k, phase: 'dome', t: 0, ticks: 0, recouvre };
    m.proj = [];
    evs.push({ type: 'territoire', joueur: e, nom: k });
  }
  m.duree = Infinity;
  const stop = gagnant === 'stop';
  const perdant = gagnant === 0 || gagnant === 1 ? 1 - gagnant : -1;
  m.regles.tenir = [true, true];
  const calme = [0, 0];   // après s'être relevé, 25 s où l'on encaisse encore mieux (pas deux chutes coup sur coup)
  return {
    perdant, stop,
    /** Le combat est fini (K.O. de la finale). */
    tombe: () => !stop && m.phase === 'fin-manche',
    /** e n'a pas (encore) le droit d'ouvrir son Territoire dans cette scène. */
    verrouille: (e) => bloque(e),
    /** Le scénario : e ouvre son Territoire (sa première fois, ou le Territoire d'un démon). Contre un Territoire déjà ouvert :
     *  la grande bataille si la scène en a une, sinon il le recouvre s'il est plus développé, ou attend qu'il se referme. */
    ouvre(e) {
      if (!m.c[e]) return [];
      verrou.delete(e);
      attente = e;
      const evs = [];
      tenter(evs);
      return evs;
    },
    /** Le scénario : e éveille son Territoire (niveau 4) : ouvert, il change de forme sous nos yeux ; pendant une bataille, son côté change ;
     *  fermé, il s'ouvre directement sous sa forme éveillée. */
    /** Le scénario : e lance son ulti (la réplique qui la nomme porte { ulti: e }). */
    ulti(e) { const evs = forcerUlti(m, e); ultiAttente = evs.length ? -1 : e; return evs; },
    /** Le narrateur : ceux qu'il nomme lancent le sort dont il parle (s'ils sont à terre, dès qu'ils se relèvent). */
    fait(liste, texte) { const evs = []; sorts = []; for (const f of liste) { const u = forcerSort(m, f.e, texte, f.touche); if (u) evs.push(...u); else sorts.push({ ...f, texte, f: m.f + 240 }); } return evs; },
    /** Un échange de coups façon combat d'anime entre e et l'ennemi le plus proche ; le gagnant de la scène place le dernier coup. */
    rafale(e = 0) {
      const c = m.c[e]; if (!c || c.pv <= 0 || m.rafale || m.phase !== 'combat') return [];
      let b = -1, bd = Infinity;
      m.c.forEach((o, i) => { if (camp(o) === camp(c) || o.hors || o.renfort > 0 || o.pv <= 0) return; const d = (o.x - c.x) ** 2 + (o.y - c.y) ** 2; if (d < bd) { bd = d; b = i; } });
      if (b < 0 || m.c[b].releve > 0 || c.releve > 0) return [];
      const g = gagnant === e || gagnant === b ? gagnant : (m.f % 2 ? e : b);
      m.rafale = { a: e, b, t: 0, n: 0, fin: 210, g, final: false, pend: null };
      return [];
    },
    /** Le narrateur : « ils tombent » : des sbires tombent. */
    abat(e) { return abattreSbires(m, e, 2); },
    eveille(e) {
      const c = m.c[e], k = c && EVEILS[idDe(c.id)];
      if (!k || c.terrK === k) return [];
      c.terrK = k; c.dureeT = TERRITOIRE.duree * EVEIL_DUREE;
      verrou.delete(e); avales.delete(e);
      const tr = m.territoire, evs = [];
      if (tr?.phase === 'choc') {
        if (e === 0) tr.ka = k; else tr.kb = k;
        if (tr.e === e) tr.k = k;
      } else if (tr && tr.e === e && (tr.phase === 'actif' || tr.phase === 'dome')) ouvrir(e, evs, false);
      else { attente = e; tenter(evs); }
      return evs;
    },
    /** Le scénario : la bataille bascule, e prend le dessus et son Territoire recouvre l'autre monde. */
    perce(e) {
      const evs = [], tr = m.territoire;
      if (!bat || bat.perce !== null || !m.c[e]) return evs;
      bat.perce = m.f;
      if (tr?.phase === 'choc') { tr.force = e; return evs; }   // le Choc n'est pas fini : il le gagne
      if (tr && tr.e === e && (tr.phase === 'dome' || tr.phase === 'actif')) return evs;   // c'est déjà son monde (éveillé)
      verrou.delete(e); avales.delete(e);
      ouvrir(e, evs, true);
      return evs;
    },
    /** Le scénario : e tente d'ouvrir le sien, et son Sceau se brise contre le Territoire déjà ouvert. */
    tente(e) { const c = m.c[e]; if (!c || c.pv <= 0) return []; c.jauge = 0; c.etourdi = Math.max(c.etourdi, 40); return [{ type: 'sceau-brise', joueur: e }]; },
    /** Le scénario fait tomber e : il se relèvera sur place. Rend l'événement à montrer. */
    chute(e) {
      const c = m.c[e];
      m.rafale = null;
      if (m.phase !== 'combat') return [];
      if (c.pv <= 0) return c.releve > 0 ? [{ type: 'ko', joueur: e, src: 1 - e, x: c.x, y: c.y, chute: true, deja: true }] : [];   // déjà à terre : la chute a eu lieu
      mettreATerre(m, c);
      return [{ type: 'ko', joueur: e, src: 1 - e, x: c.x, y: c.y, chute: true }];
    },
    pas(final) {
      if (m.phase === 'fin-manche' && m.t >= MANCHE.fin - 2) return [];
      final = final && !stop;
      if (final && m.phase === 'combat') {
        for (const c of m.c) if (perdant < 0 || camp(c) === perdant) { if (c.pv > 0) c.pv = Math.min(c.pv, c.pvMax * 0.3); c.jauge = 0; m.regles.tenir[c.e] = false; }   // tout le camp perdant
        if (perdant >= 0) { const v = m.c[gagnant]; if (v.pv > 0) v.pv = Math.max(v.pv, v.pvMax * 0.45); }
      }
      for (const e of avales) m.c[e].jauge = Math.min(m.c[e].jauge, 90);
      m.c.forEach((c, e) => { if (bloque(e)) c.jauge = 0; });
      const I = m.c[intouchable];
      if (I) I.intouchable = I.pv > 0;
      const avant = m.c.map((c) => c.pv), trAvant = m.territoire;
      let evR = [];
      if (m.rafale) { const n0 = m.evs.length; if (!echanger(m, m.rafale)) m.rafale = null; evR = m.evs.splice(n0); }
      const evs = pas(m, [0, 0]);
      evs.unshift(...evR);
      if (m.rafale && evs.some((x) => x.type === 'ko' || x.type === 'territoire' || x.type === 'choc')) m.rafale = null;
      if (sorts.length) sorts = sorts.filter((f) => { if (m.f > f.f) return false; const u = forcerSort(m, f.e, f.texte, f.touche); if (u) evs.push(...u); return !u; });
      if (ultiAttente >= 0) { const u = forcerUlti(m, ultiAttente); if (u.length) { ultiAttente = -1; evs.push(...u); } }
      for (const ev of evs) if (ev.type === 'choc-fin' && bat) avales.add(1 - ev.joueur);   // le perdant du Choc ne rouvre pas le sien (sauf le scénario)
      if (I) for (const ev of evs.slice()) if (ev.type === 'esquive' && ev.joueur === intouchable && I.dashT <= 0 && I.pv > 0) {
        // Un coup de près : il recule d'un bond hors de portée. Un sort : un pas de côté, comme on écarte une mouche.
        const A = m.c[ev.src] || m.c[1 - intouchable], dx = I.x - A.x, dy = I.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        const cote = m.f & 1 ? 1 : -1, pres = ev.coup === 'frappe' || ev.coup === 'souffle' || d < 3.5;
        const vx = pres ? dx / d : -dy / d * cote, vy = pres ? dy / d : dx / d * cote;
        I.dashT = DASH.duree; I.vx = vx * DASH.vitesse; I.vy = vy * DASH.vitesse;
        evs.push({ type: 'dash', joueur: intouchable, x: I.x, y: I.y });
      }
      // Le Choc : pas de martèlement au Cinéma, le plus développé prend le dessus.
      const iChoc = m.territoire?.force !== undefined ? -1 : evs.findIndex((ev) => ev.type === 'choc');
      if (iChoc >= 0) {
        evs.splice(iChoc, 1);
        const r0 = rang(0), r1 = rang(1);
        let fort = r0 !== r1 ? (r0 > r1 ? 0 : 1) : gagnant === 0 || gagnant === 1 ? gagnant : m.territoire.a;
        if (bloque(fort)) fort = 1 - fort;   // celui qui n'a pas encore de Territoire ne l'emporte pas
        const deja = trAvant && (trAvant.phase === 'dome' || trAvant.phase === 'actif') ? trAvant : null;
        if (bloque(fort)) {   // aucun des deux n'en a : rien ne s'ouvre
          for (const x of m.c) if (x.action?.k === 'signe') x.action = null;
          m.territoire = deja;
        } else if (deja) {   // un Territoire est déjà ouvert : il reste ; la tentative de l'autre se brise contre lui
          const autre = m.c[1 - deja.e];
          for (const x of m.c) if (x.action?.k === 'signe') x.action = null;
          autre.jauge = 0;
          m.territoire = deja;
          if (deja.e === fort) evs.push({ type: 'sceau-brise', joueur: autre.e });
          if ((m.c[deja.e].dureeT || SORCIER[m.c[deja.e].id]?.territoire.duree || 0) > TERRITOIRE.duree * 4) avales.add(autre.e);   // contre un Territoire sans fin, on ne retente pas
        } else if (tient > 0 && !relais && !bloque(1 - fort)) {   // le plus faible ouvre le sien et tient un moment
          const faible = m.c[1 - fort], k = cleTerritoire(faible);
          for (const x of m.c) { if (x.action?.k === 'signe') x.action = null; }
          faible.jauge = 0;
          m.territoire = { e: faible.e, k, phase: 'dome', t: 0, ticks: 0 };
          m.proj = [];
          evs.push({ type: 'territoire', joueur: faible.e, nom: k });
          relais = { fort, f: m.f + TERRITOIRE.dome + tient * 60 };
        } else ouvrir(fort, evs, !bloque(1 - fort));
      }
      if (relais && m.f >= relais.f && m.phase === 'combat' && m.c[0].pv > 0 && m.c[1].pv > 0 && !(m.territoire?.phase === 'dome')) { ouvrir(relais.fort, evs); relais = null; }   // (attend qu'aucun ne soit à terre)
      tenter(evs);
      for (const ev of evs) if (ev.type === 'bataille-fin') avales.add(1 - ev.joueur);   // le monde recouvert ne se rouvre plus
      for (const ev of evs) if (ev.type === 'releve') calme[ev.joueur] = m.f + 25 * 60;
      // Un Territoire ouvert : son maître domine, selon sa puissance (CLASSEMENT, avantageTerritoire).
      const trF = m.territoire?.phase === 'actif' ? m.territoire : null, maitre = trF && m.c[trF.e];
      const kT = maitre ? forceTerritoire(avantageTerritoire(puis(trF.e))) : 1;
      m.c.forEach((c, e) => {
        let d = avant[e] - c.pv;
        if (e === intouchable && c.pv > 0) { c.pv = avant[e]; return; }
        if (c.pv <= 0 || d <= 0) return;
        if (maitre) d = camp(c) === camp(maitre) ? d / kT : d * kT;
        if (c.sbire) { c.pv = Math.max(0.5, avant[e] - d * (m.regles.tenir[camp(c)] === false ? 1.5 : 1)); return; }   // un sbire encaisse tout (et plus encore en finale)
        if (!(m.regles.tenir[e] ?? m.regles.tenir[camp(c)])) c.pv = Math.max(0.5, avant[e] - d * 3);    // en finale
        else c.pv = Math.max(0.5, avant[e] - d * ENCAISSE * (m.f < calme[e] ? 0.3 : 1)); // pendant les dialogues : on encaisse longtemps
      });
      // Double K.O. : le second s'écroule avec le premier.
      if (gagnant === 'nul' && m.phase === 'fin-manche') for (const c of m.c) if (c.pv > 0) { c.pv = 0; evs.push({ type: 'ko', joueur: c.e, src: 1 - c.e, x: c.x, y: c.y }); }
      return evs;
    },
  };
}

/* ---------------- Les briques ---------------- */
// Récit (pas de nom au-dessus du texte) et réplique (q = 0 ou 1, l'acteur qui parle).
const R = (cam, d, t = '', x = {}) => ({ cam, d, t, ...x });
const D = (q, cam, d, t, x = {}) => ({ cam, d, q, t, ...x });
const S = (acteurs, arene, plans, x = {}) => ({ acteurs, arene, plans, ...x });
/**
 * Une scène d'action : `duree` secondes de vrai combat, les lignes réparties à intervalles égaux ('' = silence).
 * Une ligne : 'récit', [q, 'réplique'], [q, 'réplique', { … }] ou { t: 'récit', … } ; en plus : chute: e (le scénario fait tomber e,
 * il se relève sur place), eveil: e (e entre dans une colère qui l'éveille : plus fort et plus rapide jusqu'à la fin du combat).
 */
// Ce que dit le narrateur se passe à l'écran : qui il nomme (ou ce qu'il décrit de lui) lance le sort dont il parle.
const SIGNES = {
  come: /Côme|craie|cercle|constellation/, pernelle: /Pernelle|grues?|papier/, theo: /Théo|vent|tourbillons?|tempête|tuiles volent/,
  cyprien: /Cyprien|corbeaux|plumes noires/, wilhelmine: /Wilhelmine|flamme bleue|feu follet/, fergus: /Fergus|la mer|vagues?|marée/,
  lucie: /Lucie|spores/, gedeon: /Gédéon|rails|clous|métal/, aldric: /Aldric|reflets|miroirs?|éclats de verre/, chefbrume: /Capitaine/,
  ombeline: /Ombeline|ombre/, isaure: /Isaure|météores/, silas: /Silas|fumée/, odile: /Odile/, tobias: /Tobias|[Mm]enhirs?/,
  malcendre: /Malcendre|soleil noir/, clarisse: /Clarisse|rayon de soleil|soleil d’Ivoire|lumière d’Ivoire/, nihil: /Nihil|Néant|Aurèle/,
  gaspard: /Gaspard|sable/, rosalind: /Rosalind|rêve/, hector: /Hector|chaînes/,
};
const DECOR = /Territoire|Tableau|Palais|Voûte|Ville de Papier|Fournaise|Monde Blanc|Nuit d’Ombeline|s’ouvre|recouvre|Blanc.$/;
const TOUCHE = /touche (enfin|en pleine)|effleur|frappe|traverse|tranchent|plongent|fondent sur|trouent|clouent|endort/;
const RATE = /ne touche|le vide|se perd|évite/;
const TOMBENT = /tombent(?! du ciel)|s’endorment|endorment|s’envolent|clouent|tombe dans le noir/;
const COMBAT_LONG = 2.2;
function narrer(plans, cles) {
  plans.forEach((p, j) => {
    if (p.q !== undefined || !p.t || p.chute !== undefined || p.fait) return;
    const avant = plans.slice(Math.max(0, j - 2), j);
    if (avant.some((x) => x.ulti !== undefined || x.chute !== undefined)) return;   // il décrit l'ulti ou la chute qui vient de partir
    if (DECOR.test(p.t) && !/touche enfin|effleur|arrache les toits/.test(p.t)) return;
    const qui = [];
    cles.forEach((k, e) => { if (SIGNES[k]?.test(p.t) && !qui.some((x) => x.k === k)) qui.push({ e, k, pos: p.t.search(SIGNES[k]) }); });
    qui.sort((x, y) => x.pos - y.pos);
    const touche = TOUCHE.test(p.t) && !RATE.test(p.t);
    if (qui.length) p.fait = qui.slice(0, 3).map(({ e }) => ({ e, touche }));
    if (TOMBENT.test(p.t) && cles.some((k) => SBIRES[k])) p.abat = qui[0]?.e ?? 0;
  });
  return plans;
}

function A(a, b, arene, duree, lignes, { heros, niveaux = [1, 1], pv = [2.4, 2.4], regles = {}, vide, graine, gagnant, intouchable, tient, avec, bataille, eveilles, paliers } = {}) {
  const d = duree / lignes.length;
  // Les moments sans texte, c'est le combat qui parle : ils durent COMBAT_LONG fois plus (les répliques gardent leur durée).
  let vides = 0;
  const dc = (p, j, l) => {
    if (!(p.t === '' && p.q === undefined && p.chute === undefined)) return p;
    // Un moment sur trois sans texte : un échange de coups (pas juste après une ulti, un Territoire ou une chute, ni à la toute fin).
    const av = l.slice(Math.max(0, j - 2), j), calme = !av.some((x) => x.ulti !== undefined || x.ouvre !== undefined || x.eveille !== undefined || x.chute !== undefined || x.perce !== undefined);
    const rafale = vides++ % 3 === 1 && calme && j < l.length - 3 && !l.slice(j + 1, j + 5).some((x) => x.chute !== undefined || x.eveil !== undefined);
    return { ...p, d: d * COMBAT_LONG, ...(rafale ? { rafale: 0 } : {}) };
  };
  return {
    acteurs: [a, b], arene, vide,
    combat: { heros, niveaux, graine, gagnant, intouchable, tient, avec, bataille, eveilles, paliers, cles: [a, b, ...(avec || []).map((x) => x.qui)], regles: { pv, ...regles } },
    plans: narrer(lignes.map((l) => (typeof l === 'string' ? { cam: 'jeu', d, t: l } : Array.isArray(l) ? { cam: 'jeu', d, q: l[0], t: l[1], ...l[2] } : { cam: 'jeu', d, ...l })), [a, b, ...(avec || []).map((x) => x.qui)]).map(dc),
  };
}
const ko = (e) => ({ pose: { [e]: 'ko' } });
const so = (e) => ({ pose: { [e]: 'sonne' } });
const vi = (e) => ({ pose: { [e]: 'victoire' } });
const en = (e) => ({ pose: { [e]: 'entree' } });
const ca = { pose: { 1: 'cache' } };

// Côme selon l'avancée de l'histoire : ses sorts, ce qu'il porte, son Territoire.
const H1 = { sorts: ['trait-craie', 'pas-trace'] };
const H2 = { sorts: ['trait-craie', 'cercle-craie', 'gomme', 'pas-trace'], porte: { chapeau: 'bandeau-laine', tenue: 'veste-voyage' } };
const H3 = { sorts: ['fleche-craie', 'gomme', 'mur-trace', 'pas-trace'], porte: { chapeau: 'plume-marin', tenue: 'ciré', gants: 'mitaines' }, terr: 1 };
const HF = { sorts: ['constellation', 'fleche-craie', 'grand-cercle', 'double-trace'], porte: { chapeau: 'chapeau-astres', tenue: 'cape-nuit', gants: 'gants-comete', amulette: 'astrolabe' }, terr: 2 };
const HX = { sorts: ['constellation', 'craie-lourde', 'grand-cercle', 'double-trace'], porte: { chapeau: 'couronne-ivoire', tenue: 'robe-sceaux', gants: 'gants-maitre', amulette: 'craie-doree' }, terr: 3 };
/** Donne à chaque scène où joue Côme sa tenue du moment (si elle n'en a pas déjà une). */
const avec = (H, scenes) => scenes.map((s) => (s.acteurs.includes('come') && !s.heros && !s.combat?.heros ? { ...s, heros: H } : s));

/* ================================================================== */
/* La série : Les Carnets de Côme                                       */
/* ================================================================== */

const EP1 = avec(H1, [
  S(['come'], 'village', [
    R('titre', 7, 'Brume-Haute. Le village dort encore sous son manteau de nuages.'),
    R('large', 5),
    D(0, 'approche0', 4, 'Un trait. Puis un autre. Maîtresse Odile dit que tout commence comme ça.', en(0)),
    D(0, 'face0', 4, 'Mille traits chaque matin. Ça fait combien de bâtons de craie par an, ça ?'),
    R('contre0', 4, 'Côme Lacraie, seize ans. Apprenti du dernier atelier de sceaux de la montagne.'),
    D(0, 'face0', 4, 'Aujourd’hui, Odile choisit celui qui partira pour le Voyage des Cinq Pages.'),
    D(0, 'bas0', 3, 'Ce sera moi. Forcément moi.', vi(0)),
  ]),
  S(['come', 'pernelle'], 'village', [
    R('large', 4, 'Une grue de papier se pose sur son épaule. Puis dix. Puis cent.', ca),
    D(1, 'approche1', 4, 'Forcément toi ? Tu parles tout seul, maintenant, Lacraie ?', en(1)),
    D(0, 'face0', 3, 'Pernelle. Évidemment.'),
    R('contre1', 4, 'Pernelle Origami. L’autre apprentie. Celle qui plie le vent en quatre.'),
    D(1, 'face1', 4, 'La craie, ça s’efface. Le papier, ça se plie, ça se replie, et ça revient toujours.'),
    D(0, 'face0', 3, 'Le papier, ça se déchire.'),
    D(1, 'face1', 4, 'Viens essayer. Le perdant porte les seaux d’eau jusqu’à l’hiver.'),
    D(0, 'affrontement', 3, 'Marché conclu.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'pernelle', 'village', 100, [
    [1, 'Tu dessines trop lentement !'], '', [0, 'Et toi, tu plies trop large !'], '',
    'Les grues de papier tournoient au-dessus des toits.', '', [1, 'Pas mal… pour un gribouilleur.'], '', [0, 'Encore un trait !'], '',
  ], { gagnant: 'nul', heros: H1, pv: [2.4, 2.4] }),
  S(['come', 'pernelle'], 'village', [
    R('large', 5, 'Midi. La place est couverte de confettis et de poussière blanche.', { pose: { 0: 'sonne', 1: 'sonne' } }),
    D(1, 'face1', 3, 'Match… nul ?', { pose: { 0: 'sonne', 1: 'sonne' } }),
    D(0, 'face0', 4, 'Match nul. Mais j’ai gagné aux points.', { pose: { 0: 'sonne', 1: 'sonne' } }),
    D(1, 'face1', 3, 'Tu n’as gagné à rien du tout.'),
    R('titre', 6, 'Sur le seuil de l’atelier, Maîtresse Odile les regarde. Elle ne dit rien. Puis elle hoche la tête.'),
    R('approche0', 4, 'Elle tend un carnet de cinq pages blanches. À Côme.'),
    D(0, 'face0', 3, 'À… moi ?'),
    D(1, 'face1', 4, '…'),
    D(1, 'contre1', 5, 'Félicitations, Lacraie. Ne te perds pas en chemin.'),
    R('dos1', 5, 'Pernelle s’éloigne. Ses grues de papier, pour une fois, restent au sol.'),
    D(0, 'face0', 3, 'Pernelle, attends !', ca),
  ]),
  S(['come', 'theo'], 'toits', [
    R('ciel', 6, 'La nuit. Le vent se lève sur Brume-Haute. Un vent qui siffle un air moqueur.'),
    D(0, 'large', 4, 'Le carnet ! Il était sur ma table !', ca),
    R('approche1', 4, 'Sur les toits, une silhouette tient le carnet du bout des doigts.', en(1)),
    D(1, 'face1', 5, 'Théo Brisevent, pour te servir. Joli carnet. Cinq pages, hein ? Ça vaut cher, en bas.'),
    D(0, 'face0', 3, 'Rends-le. Tout de suite.'),
    D(1, 'face1', 5, 'Viens le chercher. Mais sur les toits, le vent pousse toujours du mauvais côté.'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'theo', 'toits', 90, [
    [1, 'Trop lent, l’artiste !'], '', [0, 'Je n’ai pas besoin d’aller vite. Juste de viser juste.'], '',
    'Les tuiles volent. Les cheminées tremblent.', '', [1, 'Hé ! Tu m’as presque eu !'], '',
  ], { gagnant: 1, heros: H1, pv: [2, 2.2] }),
  S(['come', 'theo'], 'toits', [
    R('deux', 4, 'Côme glisse. Le carnet s’envole vers le précipice.', so(0)),
    D(0, 'vertigo0', 3, 'Non !', so(0)),
    R('ciel', 5, 'Une nuée de grues de papier fond sur le carnet et le rattrape au vol.'),
  ]),
  S(['pernelle', 'theo'], 'toits', [
    D(0, 'approche0', 5, 'Personne ne vole le carnet de mon rival. Personne, à part moi.', en(0)),
    D(1, 'face1', 3, 'Deux apprentis ? Ça devient intéressant.'),
    D(0, 'face0', 4, 'Lacraie, recule. Celui-là, il est pour moi.'),
  ]),
  A('pernelle', 'theo', 'toits', 150, [
    [0, 'Le vent, ça se plie aussi !'], '',
    [1, 'Plie donc ça, si tu peux ! Ouragan !', { ulti: 1 }], '', 'Deux tourbillons arrachent les tuiles du toit. Pernelle s’accroche à une cheminée.', '', [0, 'C’est tout ? Mes grues volent mieux dans la tempête.'], '', 'Le papier contre le vent : une danse au-dessus du vide.', '', [1, 'D’accord, d’accord ! Elle est douée, celle-là !'], '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2, 1.8] }),
  S(['come', 'pernelle'], 'toits', [
    R('large', 5, 'Théo a filé avec la première bourrasque. Le carnet est intact.'),
    D(0, 'face0', 3, 'Merci, Pernelle.'),
    D(1, 'face1', 6, 'Ne me remercie pas. Va au bout de ton voyage. Comme ça, quand je te battrai, ça comptera.'),
    D(0, 'face0', 4, 'Alors on se revoit à la fin du voyage.'),
    D(1, 'contre1', 4, 'À la fin du voyage. Et apporte des seaux.'),
    R('dos1', 6, 'Mais quand Côme se retourne, Pernelle regarde le carnet. Longtemps. Comme on regarde ce qu’on vous a volé.'),
    R('titre', 7, 'À l’aube, Côme Lacraie quitte Brume-Haute, un carnet vide sous le bras.', { pose: { 0: 'victoire', 1: 'cache' } }),
  ], { bande: 'pernelle' }),
  S(['silas'], 'village', [
    R('ciel', 6, 'Sur la crête, quelqu’un regarde l’apprenti s’éloigner. De la fumée monte de ses manches, là où il n’y a pas de feu.', en(0)),
    D(0, 'yeux0', 3, 'L’apprenti d’Odile. Enfin.'),
    D(0, 'bas0', 6, 'Vingt ans que j’attends, Odile. Je vais t’enlever ce que tu aimes. Page par page.'),
  ], { bande: 'silas' }),
]);

const EP2 = avec(H2, [
  S(['odile', 'come'], 'village', [
    R('titre', 4, 'Il y a dix ans. Brume-Haute.'),
    D(0, 'approche0', 5, 'Tiens ta craie comme un oiseau. Trop fort, tu l’étouffes. Trop doucement, il s’envole.', en(0)),
    D(1, 'face1', 3, 'Elle casse tout le temps !'),
    D(0, 'face0', 6, 'Parce que tu appuies avec ta colère. Appuie avec ton cœur. Un trait fait avec le cœur ne s’efface jamais tout à fait.'),
    R('contre1', 4, 'Le petit Côme trace un trait. Pour la première fois, la craie ne casse pas.', { pose: { 1: 'signe' } }),
  ], { bande: 'odile' }),
  S(['come'], 'lanternes', [
    R('titre', 7, 'Avant de quitter la montagne, Côme a affronté Tobias, le Gardien de Brume-Haute. Il a gagné sa première signature. De justesse.'),
    R('titre', 7, 'Le canal des Mille Lanternes. Trois jours de barque jusqu’à Port-Lanterne.'),
    R('ciel', 5, 'Ici, le brouillard est si épais qu’on ne voit pas ses propres mains. Seules les lanternes guident les bateaux.'),
    D(0, 'face0', 4, 'Une page signée. Tobias m’a dit d’acheter un vrai chapeau.', vi(0)),
    D(0, 'face0', 4, 'J’ai acheté un bandeau. C’est presque un chapeau.'),
    R('large', 5, 'Devant la barque, une lanterne s’éteint. Puis une autre. Puis toute une rangée.'),
    D(0, 'contre0', 3, 'Qu’est-ce que… ?'),
  ]),
  S(['come', 'wilhelmine'], 'lanternes', [
    R('approche1', 5, 'Une flamme bleue flotte au ras de l’eau. Elle prend la forme d’une femme.', en(1)),
    D(1, 'face1', 5, 'Wilhelmine Feufollet. Gardienne des lanternes de ce canal. Et toi, tu es en retard.'),
    D(0, 'face0', 3, 'En retard pour quoi ?'),
    D(1, 'face1', 6, 'Pour m’aider. Quelqu’un vole mes lanternes, une par une. Sans elles, les barques se perdent dans la brume.'),
    D(1, 'face1', 4, 'Et dans cette brume, on ne retrouve jamais les barques perdues.'),
    D(0, 'face0', 4, 'D’accord. On cherche qui ?'),
    D(1, 'contre1', 4, 'Écoute. Tu entends ces croassements ?'),
  ]),
  S(['come', 'cyprien'], 'marche', [
    R('titre', 6, 'Le marché de nuit du canal. Des épices, des filets, des poissons qui brillent.', ca),
    R('ciel', 4, 'Au-dessus des étals, un vol de corbeaux. Chacun tient une lanterne dans son bec.', ca),
    R('approche1', 4, 'Sur un mât, un garçon les attend, une cape de plumes sur les épaules.', en(1)),
    D(1, 'face1', 4, 'Cyprien Freux. Et ces lanternes, maintenant, sont à mes corbeaux.'),
    D(0, 'face0', 4, 'Rends-les. Des gens vont se perdre.'),
    D(1, 'face1', 4, 'Des gens se perdent déjà. Ailleurs. Mais ça, personne ne s’en soucie.'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'cyprien', 'marche', 100, [
    [1, 'Mes corbeaux voient tout !'], '', [0, 'Ils ne voient pas la craie au sol.'], '',
    'Les plumes noires et la poussière blanche se mélangent au-dessus des étals.', '', [1, 'Tu ne sais pas ce que tu défends !'], '', [0, 'Alors explique-moi !'], '',
  ], { gagnant: 0, heros: H2, pv: [2.4, 2.4] }),
  S(['come', 'cyprien'], 'marche', [
    R('deux', 4, 'Cyprien recule. Une lanterne tombe de son sac et roule à ses pieds.', so(1)),
    D(1, 'face1', 5, 'Freux-les-Marais. Mon village. Le marais a avalé le soleil il y a trois hivers.'),
    D(1, 'face1', 5, 'Depuis, nos enfants ne savent plus à quoi ressemble une flamme.'),
    D(1, 'contre1', 4, 'Alors oui, je prends des lanternes. Une par nuit.'),
    D(0, 'face0', 4, 'Une par nuit… et une barque perdue par nuit.'),
    D(1, 'face1', 3, 'Je sais.'),
  ]),
  S(['wilhelmine', 'cyprien'], 'lanternes', [
    R('ciel', 4, 'La flamme bleue fond sur le marché. Elle est furieuse.', en(0)),
    D(0, 'face0', 5, 'Mes lanternes guident les vivants, petit corbeau. Et elles éclairent ceux qui ne reviennent pas.'),
    D(1, 'face1', 3, 'Je n’ai pas le choix !'),
    D(0, 'contre0', 3, 'Alors moi non plus.', { fx: 'flash' }),
  ]),
  A('wilhelmine', 'cyprien', 'lanternes', 80, [
    'Le feu follet contre les corbeaux. Le canal s’illumine de bleu.', '', [1, 'Elle ne lâche rien !'], '', [0, 'Rends-moi mes flammes !'], '',
  ], { gagnant: 'stop', pv: [2, 2] }),
  S(['come', 'wilhelmine'], 'lanternes', [
    D(0, 'approche0', 3, 'Arrêtez ! Tous les deux !', en(0)),
    D(1, 'face1', 4, 'Pousse-toi, apprenti. Ça ne te regarde pas.'),
    D(0, 'face0', 5, 'Une lanterne qu’on vole, ça s’éteint. Mais une lanterne qu’on dessine ?'),
    D(1, 'face1', 4, 'Une lanterne de craie ? Ça n’éclaire rien.'),
    D(0, 'face0', 4, 'Laisse-moi te le prouver. Un combat, et si mes dessins tiennent, tu m’écoutes.'),
    D(1, 'contre1', 3, 'Soit.'),
  ]),
  A('come', 'wilhelmine', 'lanternes', 85, [
    [1, 'Tes traits sont pâles !'], '', [0, 'Pâles, mais ils tiennent.'], '', 'Au fil du combat, les traits de craie se mettent à luire.', '',
  ], { gagnant: 0, heros: H2, pv: [2.2, 2] }),
  S(['come', 'brumeux'], 'lanternes', [
    R('large', 5, 'Le brouillard se lève d’un coup. Il a des yeux. Puis des mains.', ca),
    D(1, 'approche1', 4, 'Le carnet d’Odile. Donne-le.', en(1)),
    D(0, 'face0', 3, 'Qui vous envoie ?'),
    D(1, 'face1', 4, 'La fumée n’a qu’un seul maître.'),
    D(0, 'affrontement', 3, 'Wilhelmine, avec moi !'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'brumeux', 'lanternes', 70, [
    [0, 'Ils sont combien ?!'], '', 'Dos à dos, la flamme bleue et la craie blanche.', '', [1, 'Le carnet… donne le carnet…'], '',
    'Un troisième Brumeux sort de l’eau noire du canal.', '', [0, 'Wilhelmine, derrière toi !'], '',
  ], { gagnant: 0, heros: H2, niveaux: [1, 0], pv: [2.4, 0.8], avec: [{ qui: 'wilhelmine', camp: 0, niveau: 1, sbire: false }, {qui: 'brumeux', camp: 1, niveau: 0, pv: 0.6, attente: 0}, {qui: 'brumeux', camp: 1, niveau: 0, pv: 0.6, attente: 1500}] }),
  S(['come', 'wilhelmine'], 'lanternes', [
    R('large', 5, 'Les Brumeux se dissipent. Il ne reste que trois masques qui flottent sur le canal.'),
    D(1, 'face1', 5, 'Des Brumeux. Les hommes de fumée de Silas Fumerolle.'),
    D(0, 'face0', 3, 'Silas qui ?'),
    D(1, 'face1', 6, 'Un sorcier qui hait ta maîtresse depuis vingt ans. S’il veut ton carnet, c’est pour lui faire mal à travers toi.'),
    R('contre0', 5, 'Côme serre le carnet contre lui. Pour la première fois, il a peur. Pas pour lui. Pour Odile.'),
  ]),
  S(['come', 'cyprien'], 'lanternes', [
    R('titre', 6, 'Sur les murs du canal, cent lanternes dessinées brillent d’une lumière douce et blanche.', vi(0)),
    D(1, 'face1', 3, 'Elles… brillent.'),
    D(0, 'face0', 6, 'Ma maîtresse dit qu’un trait fait avec le cœur ne s’efface jamais tout à fait. Tiens.'),
    R('approche1', 4, 'Côme lui tend un bâton de craie. Le plus beau de sa boîte.'),
    D(1, 'face1', 5, 'Je les dessinerai sur chaque porte de Freux-les-Marais. Merci, Lacraie.'),
    D(0, 'face0', 4, 'Rends les vraies lanternes, d’accord ?'),
    D(1, 'contre1', 3, 'Toutes. Promis.'),
  ]),
  S(['come', 'fergus'], 'marche', [
    R('large', 5, 'À l’aube, la barque touche le quai de Port-Lanterne.', ca),
    R('approche1', 4, 'Un vieux marin observe les lanternes dessinées, les bras croisés.', en(1)),
    D(1, 'face1', 5, 'C’est toi qui as gribouillé mon canal ? La marée efface tout, petit. Même ça.'),
    D(0, 'face0', 4, 'Je viens pour la deuxième page. Vous êtes le Gardien, non ?'),
    D(1, 'face1', 4, 'Fergus Ressac. Et ma page, elle se gagne.'),
    D(0, 'affrontement', 3, 'Alors en garde !'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'fergus', 'marche', 112, [
    [0, 'Prends ça !'], '', 'Le vieux marin bouge à peine. Un pas de côté, et la craie frappe le vide.', '',
    [1, 'Tu frappes l’eau, petit. L’eau ne sent rien.'], '', [0, 'Pourquoi… je n’arrive pas à le toucher ?'], '', [1, 'Tu veux voir une vraie vague, petit ?'], '', [1, 'Grand Ressac !', { ulti: 1 }], '', [0, 'Elle est haute comme une maison !'], '', [1, 'Assez. La mer monte.'], '',
  ], { gagnant: 1, heros: H2, niveaux: [1, 2], pv: [2, 3], intouchable: 1, regles: { jauges: [0, 100] } }),
  S(['come', 'fergus'], 'marche', [
    R('zenith0', 5, 'La Marée Haute a tout recouvert en un instant. Côme n’a rien pu dessiner.', ko(0)),
    D(1, 'face1', 5, 'Pas de Territoire, pas de page. Toi, tu dessines des traits. Moi, j’ai un océan.', ko(0)),
    D(0, 'face0', 3, 'Je… reviendrai.', so(0)),
    D(1, 'contre1', 4, 'Je sais. Ils reviennent tous. Peu repartent.'),
  ]),
]);

const EP3 = avec(H2, [
  S(['come'], 'mine', [
    R('titre', 9, 'Trois jours de suite, Côme a défié Fergus. Trois jours de suite, il a fini dans le canal. Le quatrième, ses lanternes de craie ont tenu face à la marée.'),
    R('titre', 6, 'Fergus a signé la deuxième page, en grognant : « Pour l’entêtement. »'),
    R('titre', 7, 'Pour rejoindre Cristalbourg, Côme prend le vieux tunnel des mineurs.'),
    D(0, 'face0', 4, 'Un raccourci. Une demi-journée de gagnée, au moins.'),
    R('large', 3, '', { fx: 'secousse' }),
    R('ciel', 5, 'Derrière lui, la galerie s’effondre dans un grondement.'),
    D(0, 'face0', 4, '…Bon. Plus de raccourci.', so(0)),
    R('large', 6, 'Plus bas, les parois s’allument. Des champignons qui brillent, bleus et verts, par milliers.'),
  ]),
  S(['come', 'lucie'], 'mine', [
    D(1, 'approche1', 4, 'Tu marches sur mes champignons.', en(1)),
    D(0, 'face0', 4, 'Pardon ! Je cherche la sortie vers Cristalbourg.'),
    D(1, 'face1', 5, 'Lucie Mycèle. Et tu mens. Tu es un arracheur. Comme les autres.'),
    D(0, 'face0', 3, 'Un quoi ?'),
    D(1, 'face1', 4, 'Les spores, elles, ne mentent jamais. Dors.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'lucie', 'mine', 90, [
    [0, 'Je… ne suis pas… un arracheur !'], '', [1, 'Tu tiens debout. C’est rare.'], '', 'Les spores dansent dans la lumière des champignons.', '', [0, 'Écoute-moi, juste une seconde !'], '',
  ], { gagnant: 'stop', heros: H2, pv: [2.2, 2.2] }),
  S(['come', 'lucie'], 'mine', [
    D(1, 'face1', 5, 'Un arracheur aurait déjà fui. Toi, tu protèges mes champignons en te battant.'),
    D(0, 'face0', 3, 'Ils sont jolis, tes champignons.'),
    D(1, 'face1', 5, 'Quelqu’un arrache tout le fer de la montagne. Les rails, les étais, les clous.'),
    D(1, 'face1', 5, 'Sans son fer, la montagne n’a plus d’os. Les galeries s’effondrent les unes après les autres.'),
    D(0, 'face0', 4, 'Comme mon tunnel. Qui fait ça ?'),
    D(1, 'contre1', 3, 'Suis le bruit du métal.'),
  ]),
  S(['come', 'ferrailleur'], 'mine', [
    R('large', 5, 'Dans la galerie, des silhouettes aux casques rouillés arrachent les rails à mains nues.', ca),
    D(1, 'approche1', 3, 'Personne ne passe. Ordre de Gédéon.', en(1)),
    D(0, 'face0', 3, 'On passe quand même.'),
    D(0, 'affrontement', 3, 'Lucie, à gauche !'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'ferrailleur', 'mine', 75, [
    [1, 'Écrasez-les !'], '', 'Les spores de Lucie endorment les premiers. Les autres arrivent par les puits.', '', [0, 'Encore deux !'], '',
    'Le plus grand des Ferrailleurs arrache un étai entier.', '', [0, 'Attention, le plafond !'], '',
  ], { gagnant: 0, heros: H2, niveaux: [1, 0], pv: [2.4, 0.8], avec: [{ qui: 'lucie', camp: 0, niveau: 1, sbire: false }, {qui: 'ferrailleur', camp: 1, niveau: 0, pv: 0.6, attente: 0}, {qui: 'ferrailleur', camp: 1, niveau: 0, pv: 0.6, attente: 900}, {qui: 'ferrailleur', camp: 1, niveau: 1, pv: 1, attente: 1700}] }),
  S(['come', 'lucie'], 'mine', [
    R('deux', 4, 'Le dernier Ferrailleur fait tomber l’étai. Lucie pousse Côme hors du passage.', so(1)),
    R('zenith1', 5, 'Les pierres tombent. Quand la poussière retombe, Lucie ne se relève pas.', ko(1)),
    D(0, 'vertigo0', 3, 'Lucie ! LUCIE !'),
    D(1, 'face1', 5, 'Ça va… Mes champignons amortissent tout. Presque tout.', ko(1)),
    D(1, 'face1', 4, 'Va. Arrête-le avant que la montagne tombe.', so(1)),
    R('contre0', 5, 'Côme l’adosse à la paroi, au milieu des champignons qui brillent. Ses mains tremblent. De colère.'),
  ]),
  S(['come', 'gedeon'], 'faille', [
    R('titre', 6, 'La grande faille. Des rails tordus montent vers le plafond, comme aspirés.', ca),
    R('approche1', 4, 'Au centre, un homme lève les bras. Tout le métal de la montagne vient à lui.', en(1)),
    D(1, 'face1', 5, 'Gédéon Limaille. Le fer appartient à celui qui sait l’attirer.'),
    D(0, 'face0', 4, 'Si tu continues, la montagne va s’écrouler. Sur toi aussi.'),
    D(0, 'face0', 3, 'Pourquoi tu fais ça ?'),
    D(1, 'face1', 6, 'Il y a vingt ans, la guilde de Cristalbourg a fermé cette galerie. Avec mon père dedans. Pour sauver un filon.'),
    D(1, 'face1', 5, 'Alors je reprends leur fer. Clou par clou. Jusqu’à ce que leur ville tombe, comme est tombé mon père.'),
    D(0, 'face0', 4, 'Et les gens d’en dessous ? Ils n’ont rien fermé, eux.'),
    D(1, 'face1', 4, 'Les montagnes ne tombent jamais sur les aimants, petit. Elles tombent sur les gêneurs.'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'gedeon', 'faille', 160, [
    [1, 'Tes bâtons de craie ne contiennent pas une once de fer !'], '', [0, 'Justement : tu ne peux pas les attirer.'], '',
    'Des éclats de métal sifflent dans la faille.', '', [1, 'Tempête de Fer !', { ulti: 1 }], '', 'Neuf clous aimantés fondent sur Côme. Il en évite trois.', '', [0, 'Les autres… je ne les ai même pas vus venir…'], '', [1, 'Assez joué !'], '', [0, 'Il est trop fort…'], '',
  ], { gagnant: 1, heros: H2, niveaux: [1, 2], pv: [2, 2.6] }),
  S(['come', 'gedeon'], 'faille', [
    R('zenith0', 4, 'Côme tombe à genoux. Au-dessus, le plafond se fend.', so(0)),
    D(1, 'face1', 3, 'Tu vois ? Les gêneurs.', so(0)),
    R('contre0', 5, 'Côme essaie de tracer un signe, comme Odile. La craie s’effrite entre ses doigts. Rien ne s’ouvre.', { pose: { 0: 'signe' } }),
    D(1, 'bas1', 3, 'Un apprenti qui joue au maître ?'),
    R('face0', 6, 'Dans sa tête, la voix de Maîtresse Odile : « Quand un dessin ne suffit plus… dessine le monde autour. »', so(0)),
    D(0, 'face0', 3, 'Le monde… autour.'),
    R('contre0', 4, 'Côme se relève. Ses mains tracent un signe qu’il n’a jamais appris.', { pose: { 0: 'signe' } }),
    D(0, 'face0', 4, 'Un trait, puis un autre. Ce que je dessine devient vrai.', { pose: { 0: 'signe' } }),
    D(0, 'tour0', 3, 'Ouvre-toi… Grand Tableau !', { fx: 'territoire0', heros: H3 }),
    R('large', 6, 'Pour la première fois, la faille devient un immense tableau noir.', { fx: 'territoire0' }),
    D(1, 'face1', 3, 'Un… Territoire ? Un apprenti ?', { fx: 'territoire0' }),
  ], { heros: H3 }),
  A('come', 'gedeon', 'faille', 80, [
    'Le Grand Tableau tremble, plein de trous. Mais il tient.', '', [0, 'Je dessine les étais. Je dessine la montagne !'], '', [1, 'Le fer… ne m’obéit plus !'], '',
  ], { gagnant: 0, heros: H3, niveaux: [2, 1], pv: [1.8, 1.8], regles: { jauges: [100, 0] } }),
  S(['come', 'lucie'], 'mine', [
    R('large', 6, 'Gédéon a fui par un puits d’aérage. Les étais dessinés tiennent. La montagne respire.', { heros: H3 }),
    R('contre0', 6, 'Au fond de la galerie, derrière les rails arrachés, Côme trouve une vieille lampe de mineur. Un nom gravé : Limaille.'),
    D(0, 'face0', 4, 'Son père… Il était vraiment là-dessous.'),
    D(1, 'face1', 5, 'Ce que tu as fait là-bas, c’était un Territoire. Il a failli t’avaler tout entier.'),
    D(0, 'face0', 3, 'Je ne sais même pas comment je l’ai ouvert.'),
    D(1, 'face1', 5, 'Au dojo de Cristalbourg, ils t’apprendront à le tenir. Viens, je connais le chemin.'),
    D(0, 'face0', 4, 'Merci, Lucie. Et pardon pour tes champignons.'),
    D(1, 'contre1', 3, 'Ils repousseront. C’est ce qu’ils font de mieux.'),
    R('titre', 7, 'Au bout de la galerie, une lumière cristalline. Cristalbourg.', { pose: { 0: 'victoire', 1: 'cache' } }),
  ], { heros: H3 }),
]);

const EP4 = avec(H3, [
  S(['come', 'lucie'], 'jardins', [
    R('titre', 8, 'Cristalbourg. Une ville taillée dans le cristal, qui chante quand le vent passe.'),
    D(1, 'face1', 5, 'Le dojo est là-haut. Le maître ne reçoit personne. Sauf ceux qui insistent.', en(1)),
    D(0, 'face0', 3, 'Insister, je sais faire.'),
    R('large', 5, 'Le jardin du dojo. Des miroirs entre les arbres. Dans chacun, un Côme un peu différent.', ca),
  ]),
  S(['come', 'aldric'], 'jardins', [
    R('approche1', 4, 'Un homme sort d’un reflet, comme on sort d’une pièce.', en(1)),
    D(1, 'face1', 6, 'Aldric Miroitant, Gardien de Cristalbourg. Lucie dit que tu as ouvert un Territoire. Montre-moi.'),
    D(0, 'face0', 3, 'Ici ? Maintenant ?'),
    D(1, 'bas1', 5, 'Un Territoire qu’on n’ouvre que quand on a le temps, ce n’est pas un Territoire.'),
    D(0, 'affrontement', 3, 'D’accord. Mais je vous préviens, il est grand !'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'aldric', 'jardins', 45, [
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Le Sceau de Côme se brise. Le Palais des Miroirs s’ouvre et recouvre tout.', '', [1, 'Il est grand. Et il est vide.'], '',
  ], { gagnant: 1, heros: H3, niveaux: [1, 2], pv: [1.8, 3], intouchable: 1, regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'aldric'], 'jardins', [
    R('zenith0', 5, 'Le Grand Tableau n’a même pas eu le temps de s’ouvrir.', ko(0)),
    D(0, 'face0', 4, 'Je ne l’ai même pas touché. Pas une fois.', so(0)),
    D(1, 'face1', 6, 'Ton Territoire, c’est une salle vide avec un tableau au mur. Le mien est rempli de tout ce que je suis.'),
    D(1, 'face1', 4, 'Et toi, qu’est-ce que tu dessines, dedans ?'),
    D(0, 'face0', 3, 'Je… je ne sais pas.'),
    D(1, 'contre1', 4, 'Alors tu restes. Jusqu’à ce que tu saches.'),
  ]),
  S(['come', 'aldric'], 'jardins', [
    R('titre', 6, 'Premier jour. Le Grand Tableau s’ouvre. Une seconde. Puis le Palais des Miroirs l’avale.', so(0)),
    R('large', 6, 'Quatrième jour. Deux secondes. Côme s’endort sur le sol du dojo, la craie à la main.', so(0)),
    R('titre', 6, 'Dixième jour. Trois secondes. Ses mains tremblent moins.', { pose: { 0: 'signe' } }),
    D(1, 'face1', 3, 'Encore.'),
    D(0, 'face0', 3, 'Encore.'),
  ]),
  S(['come', 'chefbrume'], 'jardins', [
    R('ciel', 5, 'Onzième nuit. Le jardin du dojo est trop calme.'),
    R('large', 5, 'La brume monte entre les miroirs. Dans chaque reflet, une silhouette masquée.', ca),
    D(1, 'approche1', 4, 'Seul, l’apprenti ? Le Gardien dort, à cette heure.', en(1)),
    D(0, 'face0', 4, 'Je ne suis pas seul. J’ai dix jours d’entraînement avec moi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'chefbrume', 'jardins', 95, [
    [1, 'Tous ensemble !'], '', 'Ils sont six. Côme ne recule pas d’un pas.', '', [0, 'Un trait… puis un autre !'], '',
    'Les Brumeux tombent un à un. Les dix jours ont laissé des traces.', '', [1, 'Il a appris… trop vite.'], '', [0, 'À ton tour !'], '',
  ], { gagnant: 0, heros: H3, niveaux: [2, 2], pv: [2.4, 1.3], avec: [{qui: 'brumeux', camp: 1, niveau: 0, pv: 0.6, attente: 0}, {qui: 'brumeux', camp: 1, niveau: 0, pv: 0.6, attente: 0}, {qui: 'brumeux', camp: 1, niveau: 0, pv: 0.6, attente: 900}, {qui: 'brumeux', camp: 1, niveau: 0, pv: 0.6, attente: 1500}, {qui: 'brumeux', camp: 1, niveau: 1, pv: 0.9, attente: 2200}] }),
  S(['come', 'chefbrume'], 'jardins', [
    R('large', 4, 'Le Capitaine des Brumeux tombe à genoux. Sa fumée se disperse.', so(1)),
    D(1, 'face1', 4, 'Silas te fait dire une chose, apprenti.', so(1)),
    D(1, 'bas1', 6, 'Ta maîtresse a reçu sa lettre. Il arrive à Brume-Haute avant toi.', so(1)),
    D(0, 'yeux0', 3, '…Odile.'),
    R('ciel', 5, 'Le Capitaine se dissout dans la brume. Il ne reste qu’un masque sur l’herbe.', { pose: { 1: 'cache' } }),
  ]),
  S(['come', 'silas'], 'jardins', [
    R('large', 5, 'Le masque sur l’herbe se met à fumer. Dans le grand miroir du jardin, la fumée dessine un visage.', en(1)),
    D(1, 'approche1', 5, 'Bonsoir, l’apprenti. Non, je ne suis pas vraiment là. Je n’ai pas besoin d’y être.', en(1)),
    D(0, 'face0', 3, 'Silas.'),
    D(1, 'face1', 5, 'Tu crois qu’Odile t’a choisi parce que tu es le meilleur ?'),
    D(1, 'face1', 7, 'Elle m’a dit les mêmes mots, un jour. « Ce sera toi, Silas. Forcément toi. » Puis le carnet est parti dans d’autres mains.'),
    D(0, 'face0', 3, 'Tu mens.'),
    D(1, 'bas1', 5, 'Demande-lui. Quand tu la reverras. Si tu la revois.'),
    R('contre0', 5, 'Le miroir se brouille. Côme frappe la fumée. Il ne touche que son propre reflet.', so(0)),
  ], { bande: 'silas' }),
  S(['come'], 'jardins', [
    R('ciel', 7, 'Côme ne dort pas. Au-dessus du jardin, le ciel de Cristalbourg est si clair qu’on voit toutes les étoiles.'),
    D(0, 'face0', 5, 'Tiens bon, Odile. J’arrive. Mais pas comme ça. Pas aussi faible.'),
    D(0, 'face0', 5, 'Des points… et des traits entre eux. Odile appelait ça des constellations.'),
    D(0, 'yeux0', 4, 'Un dessin fait de lumière, qu’on voit depuis n’importe où.'),
    R('contre0', 5, 'Pour la première fois, Côme sait ce qu’il veut dessiner dans son Tableau.', { pose: { 0: 'signe' } }),
  ]),
  S(['come', 'aldric'], 'jardins', [
    D(0, 'face0', 3, 'Maître Aldric. Encore une fois.'),
    D(1, 'face1', 4, 'Tu as quelque chose dans les yeux, ce matin.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'aldric', 'jardins', 70, [
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Sur le tableau noir, des étoiles s’allument et se relient.', '', 'Le Grand Tableau s’ouvre et tient. Deux secondes. Quatre. Six.', '',
    [1, 'Mieux.'], '', 'Puis le Palais des Miroirs s’étend et le recouvre. Mais une flèche de craie a effleuré la joue d’Aldric.', '',
  ], { gagnant: 1, heros: H3, niveaux: [2, 2], pv: [2.2, 2.6], tient: 7, regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'aldric'], 'jardins', [
    R('large', 5, 'Côme est à terre. Mais il sourit.', ko(0)),
    D(1, 'face1', 5, 'Sept secondes. Il y a dix jours, il ne s’ouvrait même pas.'),
    R('approche1', 4, 'Aldric touche sa joue. Une fine trace de craie blanche.'),
    D(1, 'face1', 5, 'Et tu m’as touché. Personne ne m’avait touché depuis des années.'),
    D(0, 'face0', 3, 'Alors… la troisième page ?'),
    D(1, 'contre1', 5, 'Quand ton Tableau tiendra une minute entière. Pas avant.'),
    D(0, 'face0', 4, 'Silas marche sur Brume-Haute. Je n’ai pas le temps !'),
    D(1, 'face1', 7, 'Odile a tenu tête à bien pire que Silas. Elle tiendra une semaine. Toi, contre lui, tu ne tiendrais pas une minute.'),
    D(0, 'bas0', 3, 'Une minute. D’accord.', vi(0)),
  ]),
]);

// Côme après la nuit des astres : la constellation, l'astrolabe d'Isaure, un Tableau qui tient (au-dessus d'Aldric, sous Isaure).
const H4 = { sorts: ['constellation', 'fleche-craie', 'mur-trace', 'pas-trace'], porte: { chapeau: 'plume-marin', tenue: 'ciré', gants: 'mitaines', amulette: 'astrolabe' }, terr: 2, rangT: 'come2' };
// Après l'entraînement de Tobias : le grand cercle, qui enferme la fumée.
const H5 = { sorts: ['constellation', 'fleche-craie', 'grand-cercle', 'pas-trace'], porte: { chapeau: 'plume-marin', tenue: 'ciré', gants: 'mitaines', amulette: 'astrolabe' }, terr: 2, rangT: 'come2' };
const brumeux = (n, { pv = 0.6, pas = 700, debut = 0, chef = false } = {}) => [
  ...(chef ? [{ qui: 'chefbrume', camp: 1, niveau: 1, pv: 1 }] : []),
  ...Array.from({ length: n }, (_, i) => ({ qui: 'brumeux', camp: 1, niveau: i === n - 1 ? 1 : 0, pv: i === n - 1 ? 0.9 : pv, attente: debut + Math.floor(i / 2) * pas })),
];

const EP5 = avec(H3, [
  S(['come', 'lucie'], 'jardins', [
    R('titre', 8, 'Cristalbourg, le lendemain. Le Grand Tableau tient sept secondes. Il en faut soixante.'),
    D(1, 'face1', 5, 'Maître Aldric t’envoie à Haute-Étoile. Chez l’Astre. Isaure Lointaine.', en(1)),
    D(0, 'face0', 4, 'Je n’ai pas le temps ! Silas marche sur Brume-Haute !'),
    D(1, 'face1', 6, 'Il a dit : « Celui qui veut dessiner un ciel doit d’abord en regarder un. » Et il a dit aussi que tu dirais ça.'),
    D(0, 'face0', 3, 'Tu ne viens pas ?'),
    D(1, 'contre1', 5, 'La montagne a besoin de ses champignons. Et toi, tu as besoin d’apprendre sans moi.'),
    R('dos1', 5, 'Lucie lui glisse un champignon bleu dans la poche. « Pour éclairer la route. » Puis elle s’en va.'),
  ]),
  S(['come'], 'observatoire', [
    R('ciel', 7, 'Haute-Étoile. Le plus haut observatoire du monde. Ici, la nuit tombe plus tôt qu’ailleurs.'),
    R('large', 6, 'Et cette nuit, il tombe autre chose. Des étoiles. Une à une, elles glissent du ciel comme des larmes.'),
    D(0, 'face0', 4, 'Ce n’est pas normal… Le ciel se vide.'),
  ]),
  S(['come', 'isaure'], 'observatoire', [
    R('approche1', 5, 'Sous la coupole, une femme flotte, les bras levés. Elle retient le ciel. Ses mains tremblent.', en(1)),
    D(1, 'face1', 5, 'Ne marche pas sur les étoiles tombées, petit. Elles sont encore chaudes.'),
    D(0, 'face0', 4, 'Isaure Lointaine ? Maître Aldric m’envoie. Je dois apprendre à…'),
    D(1, 'face1', 5, 'À tenir un ciel ? Regarde-moi. Je n’y arrive plus toute seule.'),
    D(1, 'face1', 5, 'Chaque nuit, quelqu’un vole une étoile. Et chaque étoile volée en fait tomber dix.'),
    D(0, 'face0', 3, 'Qui ?'),
    D(1, 'contre1', 4, 'Quelqu’un qui aime le noir.'),
  ]),
  S(['come', 'ombeline'], 'cimetiere', [
    R('titre', 6, 'Au pied de l’observatoire, le vieux cimetière des sceaux brisés.', ca),
    R('large', 5, 'Les étoiles tombées roulent dans l’herbe. Une ombre les avale, une par une.', ca),
    D(1, 'approche1', 5, 'Ombeline Nocte. Tu fais beaucoup de bruit, pour un garçon qui dessine à la craie.', en(1)),
    D(0, 'face0', 4, 'Rends les étoiles. Isaure est à bout.'),
    D(1, 'face1', 6, 'Un certain Silas m’a promis une nuit sans fin. Ici, plus d’Astre pour courir au secours de ta maîtresse.'),
    D(1, 'face1', 4, 'Et moi, je n’ai jamais aimé le jour.'),
    D(0, 'face0', 3, 'Silas… encore lui.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'ombeline', 'cimetiere', 75, [
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Le Tableau s’ouvre. Trois secondes. Puis la Nuit d’Ombeline coule dessus comme de l’encre.', '',
    [1, 'Ton tableau noir… dans ma nuit, on ne le voit même pas.'], '', [0, 'Je ne vois plus rien…'], '',
  ], { gagnant: 1, heros: H3, niveaux: [1, 2], pv: [2, 2.6], regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'isaure'], 'observatoire', [
    R('zenith0', 5, 'Côme se réveille sous la coupole. Isaure l’a ramené. Le ciel est un peu plus vide.', ko(0)),
    D(1, 'face1', 5, 'Tu as ouvert ton Territoire contre elle. Courageux. Et complètement idiot.'),
    D(0, 'face0', 4, 'Il est grand, mon Tableau. Mais il est noir. Il s’éteint dès qu’on souffle dessus.'),
    D(1, 'face1', 6, 'Parce que tu y dessines des murs. Un Territoire, ce n’est pas une forteresse. C’est un ciel.'),
    D(1, 'face1', 5, 'Un ciel, ça ne se défend pas. Ça s’allume. Point par point.'),
    R('ciel', 6, 'Isaure trace un point de lumière dans l’air. Puis un autre. Puis un trait entre les deux. Le dessin reste suspendu.'),
    D(0, 'yeux0', 4, 'Une constellation… Maîtresse Odile me les montrait, quand j’étais petit.'),
    D(1, 'face1', 6, 'Odile. Bien sûr. C’est elle qui m’a appris celle-là. Il y a vingt ans, nous étions trois apprentis, Odile, moi…'),
    D(1, 'contre1', 4, '…et Silas.'),
    D(0, 'face0', 3, 'Silas était… apprenti ? Avec elle ?'),
    D(1, 'face1', 5, 'Ça, c’est à Odile de te le raconter. Pour l’instant, dessine-moi un ciel. Toute la nuit s’il le faut.'),
  ]),
  S(['odile', 'come'], 'toits', [
    R('ciel', 5, 'Il y a huit ans. Sur le toit de l’atelier, une nuit d’été.'),
    D(0, 'face0', 5, 'Tu vois ces trois étoiles ? Seules, elles ne sont rien. Reliées, c’est un chariot.'),
    D(1, 'face1', 3, 'Et celles-là ? Toutes petites ?'),
    D(0, 'face0', 5, 'Celles-là, personne ne les a encore reliées. Un jour, ce sera toi.'),
    R('ciel', 4, 'Le petit Côme s’endort sur le toit, le doigt encore levé vers le ciel.'),
  ], { bande: 'odile' }),
  S(['come', 'isaure'], 'observatoire', [
    R('titre', 6, 'Toute la nuit, Côme dessine. Des points. Des traits. Les premiers s’effacent. Les suivants tiennent un peu plus.', { pose: { 0: 'signe' } }),
    R('large', 6, 'À l’aube, une petite constellation flotte au-dessus de lui. Elle ne tombe pas.', { pose: { 0: 'signe' } }),
    D(1, 'face1', 4, 'Tu vois ? Une étoile seule, ça tombe. Reliées, elles se tiennent.'),
    R('approche1', 5, 'Isaure lui passe un astrolabe de cuivre autour du cou. « Pour ne jamais perdre le nord. »', { heros: H4 }),
    D(0, 'face0', 3, 'Merci.', { heros: H4 }),
    R('ciel', 4, 'Dehors, la brume remonte la colline. Elle a des yeux.', { fx: 'secousse' }),
  ], { heros: H4 }),
  S(['come', 'brumeux'], 'observatoire', [
    D(1, 'approche1', 4, 'L’Astre et l’apprenti, ensemble. Le maître sera content.', en(1)),
    D(0, 'face0', 3, 'Isaure, gardez le ciel. Je m’occupe d’eux.'),
    D(0, 'affrontement', 3, 'Une étoile seule, ça tombe. Pas nous.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { heros: H4 }),
  A('come', 'brumeux', 'observatoire', 80, [
    [0, 'Point… trait… point !'], '', 'Les flèches de craie relient les Brumeux comme des étoiles, et les clouent sur place.', '',
    [1, 'Encore ! Ils sont encore là !'], '', 'Là-haut, Isaure tient le ciel d’une main, et de l’autre, elle fait pleuvoir des météores.', '', [0, 'Le dernier !'], '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 0], pv: [2.4, 0.8], avec: [{ qui: 'isaure', camp: 0, niveau: 1, sbire: false }, ...brumeux(4, { pas: 800 })] }),
  S(['come', 'ombeline'], 'cimetiere', [
    R('large', 5, 'Les Brumeux dissipés, il reste une silhouette au milieu des tombes.', en(1)),
    D(1, 'face1', 4, 'Tu reviens ? Tu n’as pas assez dormi la première fois ?'),
    D(0, 'face0', 5, 'Hier, j’ai dessiné un mur. Ce soir, je vais dessiner un ciel. Avec toutes les étoiles que tu as volées.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { heros: H4 }),
  A('come', 'ombeline', 'cimetiere', 85, [
    [1, 'Ma nuit avale tout !'], '', [0, 'Ouvre-toi… Grand Tableau !'], '',
    'La Nuit d’Ombeline s’étend. Mais sur le tableau noir, des étoiles s’allument, une à une, et la percent.', '',
    [1, 'Non… Il fait jour dans ma nuit…'], '', [0, 'Reliées, elles tiennent !'], '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 2], pv: [2.4, 2.4], tient: 6, regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'ombeline'], 'cimetiere', [
    R('ciel', 6, 'Le Tableau étoilé se referme. Au-dessus du cimetière, les étoiles volées remontent lentement vers le ciel.', so(1)),
    D(1, 'face1', 5, 'Pour la première fois de ma vie… la nuit m’a fait mal aux yeux.', so(1)),
    D(0, 'face0', 4, 'Pourquoi aimer le noir à ce point ?'),
    D(1, 'face1', 6, 'Dans le noir, personne ne te regarde de travers. Silas a promis que tout le monde serait comme moi.'),
    D(0, 'face0', 5, 'Moi, je t’ai regardée. Et je ne t’ai pas trouvée de travers. Juste triste.'),
    R('dos1', 5, 'Ombeline ne répond pas. Elle s’efface dans l’ombre d’une tombe. Mais sans emporter une seule étoile.', { pose: { 1: 'cache' } }),
  ], { heros: H4 }),
  S(['come', 'isaure'], 'observatoire', [
    R('titre', 6, 'Haute-Étoile, à l’aube. Le ciel est plein.', { heros: H4 }),
    D(1, 'face1', 5, 'Ta quatrième page, je la signerai. Mais pas avant que tu aies la troisième.'),
    D(0, 'face0', 3, 'Aldric. Une minute.'),
    D(1, 'face1', 4, 'Une minute ? Avec ce ciel-là, tu tiendras une heure.'),
    D(1, 'contre1', 5, 'Et dis à Odile… dis-lui que l’Astre se souvient. Elle comprendra.'),
  ], { heros: H4 }),
  S(['pernelle', 'silas'], 'village', [
    R('ciel', 6, 'Au même moment, très loin, Brume-Haute. Une fumée grise descend la montagne. Elle ne sent pas le feu.'),
    R('approche1', 5, 'Sur la place, un homme marche. De ses manches, la fumée coule comme de l’eau.', en(1)),
    D(0, 'face0', 5, 'Personne n’entre dans l’atelier de Maîtresse Odile.', en(0)),
    D(1, 'face1', 4, 'Une apprentie. Seule. Où est l’autre ? Celui qui a le carnet ?'),
    D(0, 'face0', 5, 'Il arrive. Et d’ici là, il faudra passer sur moi.'),
    D(1, 'bas1', 4, 'Comme tu voudras, petite.'),
  ], { bande: 'silas' }),
]);

const EP6 = avec(H4, [
  S(['come', 'aldric'], 'jardins', [
    R('titre', 7, 'Cristalbourg. Le dojo des miroirs. Dans chaque reflet, un Côme qui a vu les étoiles.'),
    D(1, 'face1', 4, 'Tu es revenu vite.', en(1)),
    D(0, 'face0', 5, 'Brume-Haute brûle, peut-être. Alors aujourd’hui, mon Tableau tient une minute. Ou je ne pars pas.'),
    D(1, 'face1', 5, 'Tu as changé. Dans tes yeux, il y a des points. Et des traits entre eux.'),
    D(1, 'bas1', 4, 'Montre-moi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'aldric', 'jardins', 120, [
    [1, 'Palais des Miroirs !'], '', 'Le Palais s’ouvre le premier. Mille reflets d’Aldric, partout.', '',
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Les étoiles s’allument sur le tableau noir. Puis elles se relient. Et les miroirs, un à un, reflètent le ciel de Côme.', '',
    [1, 'Il recouvre… mon Palais ?'], '', 'Vingt secondes. Quarante.', '', [0, 'Cette fois, je vous vois !'], '',
    'Une minute. Le Grand Tableau tient. Et la craie de Côme touche enfin le Gardien.', '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 2], pv: [2.6, 2.6], tient: 8, regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'aldric'], 'jardins', [
    R('large', 6, 'Le dôme se referme. Aldric est à genoux, une trace de craie sur chaque joue.', so(1)),
    D(1, 'face1', 4, 'Une minute et neuf secondes.', so(1)),
    D(0, 'face0', 3, 'Je vous ai touché. Vraiment touché.'),
    D(1, 'face1', 6, 'Le premier jour, ton Tableau ne s’ouvrait même pas. Aujourd’hui, il a recouvert le mien. Tu sais ce que ça veut dire ?'),
    D(0, 'face0', 3, 'Que je suis plus fort que vous ?'),
    D(1, 'face1', 5, 'Que tu as enfin quelque chose à y mettre. Donne-moi ce carnet.'),
    R('approche0', 5, 'Troisième page. La signature d’Aldric, nette comme un éclat de cristal.', vi(0)),
    D(1, 'contre1', 4, 'Et maintenant, cours.'),
  ]),
  S(['come', 'cyprien'], 'jardins', [
    R('ciel', 5, 'Un corbeau traverse le jardin et se pose sur l’épaule de Côme. Puis Cyprien descend d’un miroir.', en(1)),
    D(1, 'face1', 4, 'Lacraie ! Mes corbeaux ont vu Brume-Haute.'),
    D(1, 'face1', 6, 'La fumée couvre tout le village. Les gens dorment dans la rue et ne se réveillent pas.'),
    D(1, 'face1', 5, 'Il y a une fille aux grues de papier qui garde une porte. Seule. Depuis cinq jours.'),
    D(0, 'yeux0', 3, 'Pernelle…'),
    D(1, 'contre1', 4, 'Et sur le pont de la ville, la brume t’attend.'),
  ]),
  S(['come', 'chefbrume'], 'toits', [
    R('large', 5, 'Le grand pont de Cristalbourg. La seule route vers le canal. Il est noir de Brumeux.', ca),
    D(1, 'approche1', 4, 'On se retrouve, apprenti. Cette fois, j’ai amené tout le monde.', en(1)),
    D(0, 'face0', 3, 'Moi aussi.'),
    R('ciel', 4, 'Derrière Côme, des miroirs s’allument sur le pont. Et des champignons bleus poussent entre les pavés.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'chefbrume', 'toits', 95, [
    [0, 'Maître Aldric ! Lucie !'], '', 'Les reflets d’Aldric frappent de partout. Les spores de Lucie endorment les rangs.', '',
    [1, 'Ils sont trois ! Ils ne sont que trois !'], '', 'Les Brumeux arrivent encore, par vagues, sortis de la brume du canal.', '',
    [0, 'Il en vient toujours plus…'], '', 'Aldric se place devant Côme, sans un mot.', '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 1], pv: [2.4, 1.4], avec: [{ qui: 'aldric', camp: 0, niveau: 2, sbire: false }, { qui: 'lucie', camp: 0, niveau: 1, sbire: false }, ...brumeux(6, { pas: 700 })] }),
  S(['come', 'aldric'], 'toits', [
    R('large', 5, 'Le Capitaine a fui. Mais la brume du canal se remet à bouillonner.', so(0)),
    D(1, 'face1', 4, 'Va. Lucie et moi, on tient le pont.'),
    D(0, 'face0', 3, 'Je ne vous laisse pas !'),
    D(1, 'face1', 6, 'Tu as un Tableau qui tient une minute. Moi, j’ai un Palais qui tient une nuit. Va, apprenti. Ou plutôt… va, Maître des Sceaux.'),
    R('contre0', 5, 'Côme court. Derrière lui, les miroirs du pont s’allument tous en même temps.'),
  ]),
  S(['odile', 'silas'], 'village', [
    R('ciel', 5, 'Brume-Haute. Troisième nuit. Contre la porte de l’atelier, Pernelle s’est enfin endormie.'),
    R('approche1', 5, 'Silas entre sans un bruit. Dans son anneau de fumée, Odile ouvre les yeux.', en(1)),
    D(0, 'face0', 3, 'Tu as vieilli, Silas.'),
    D(1, 'face1', 5, 'Toi aussi. Donne-moi le carnet, Odile, et je pars ce soir. Tu ne me reverras jamais.'),
    D(0, 'face0', 5, 'Il n’est plus à moi. Il est à un garçon qui arrive toujours en retard.'),
    D(1, 'face1', 3, 'Il te ressemble ?'),
    D(0, 'face0', 4, 'Il te ressemble. À toi, avant.'),
    R('contre1', 7, 'La fumée de ses manches s’arrête. Une seconde. Silas tend la main vers l’anneau gris… puis la referme.'),
    D(1, 'bas1', 5, 'Demain. Ou après-demain. J’ai attendu vingt ans, je peux attendre encore.'),
  ], { bande: 'silas' }),
]);

const EP7 = avec(H4, [
  S(['odile', 'come'], 'village', [
    R('titre', 4, 'Il y a six ans.'),
    D(0, 'face0', 4, 'Côme Lacraie ! Où sont les seaux d’eau ?'),
    D(1, 'face1', 4, 'J’ai dessiné un puits, Maîtresse ! Il marche presque !'),
    D(0, 'face0', 5, 'Un Maître des Sceaux qui oublie ses seaux d’eau, ça n’existe pas. File.'),
    R('dos1', 6, 'Il part en courant. Odile sourit. Elle ne le lui dira jamais, mais le puits marchait.'),
  ], { bande: 'odile' }),
  S(['come', 'cyprien'], 'lanternes', [
    R('titre', 7, 'Le canal des Mille Lanternes. Le plus court chemin vers Brume-Haute.'),
    R('large', 5, 'Les lanternes dessinées par Côme brillent encore sur les murs. Mais au bout du canal, le ciel est gris.'),
    D(1, 'face1', 5, 'Mes corbeaux disent que Port-Lanterne est tombé hier soir. Les Brumeux ont brûlé les barques.', en(1)),
    D(0, 'face0', 3, 'Et Fergus ?'),
    D(1, 'contre1', 4, 'Le vieux marin se bat encore. Seul. À marée basse.'),
  ]),
  S(['come', 'fergus'], 'marche', [
    R('ciel', 5, 'Le port est à sec. La mer s’est retirée loin, très loin. Les bateaux sont couchés dans la vase.', ca),
    R('approche1', 5, 'Au milieu des quais, Fergus. Essoufflé. Sans la mer, il n’est qu’un vieil homme.', en(1)),
    D(1, 'face1', 5, 'Tiens. Le gribouilleur. Tu arrives au pire moment, petit.'),
    D(0, 'face0', 4, 'Je n’arrive jamais au bon moment. Je commence à m’y faire.'),
    D(1, 'face1', 5, 'Ils ont attendu la marée basse. Ils savaient. Quelqu’un leur a dit.'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'brumeux', 'marche', 90, [
    [0, 'Fergus, Wilhelmine, avec moi !'], '', 'La flamme bleue de Wilhelmine sort de la dernière lanterne du port.', '',
    [1, 'Le carnet ! Prenez le carnet !'], '', 'Fergus frappe avec ce qu’il reste de mer dans ses poings. Ça suffit encore.', '',
    [0, 'Ils sont des dizaines !'], '', 'Les corbeaux de Cyprien plongent sur les Brumeux, par centaines.', '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 0], pv: [2.4, 0.8], avec: [{ qui: 'fergus', camp: 0, niveau: 1, sbire: false }, { qui: 'wilhelmine', camp: 0, niveau: 1, sbire: false }, ...brumeux(6, { pas: 650 })] }),
  S(['come', 'fergus'], 'marche', [
    R('large', 5, 'Les derniers Brumeux se dissipent. Fergus s’assoit sur une caisse. Il se tient le côté.', so(1)),
    D(0, 'face0', 3, 'Vous êtes blessé !'),
    D(1, 'face1', 5, 'J’ai été blessé avant ta naissance, petit. Ça passe toujours. La marée remonte ce soir.'),
    D(1, 'face1', 6, 'Écoute. Je t’ai signé cette page pour ton entêtement. Mais tu ne m’as jamais touché. Pas une fois.'),
    D(1, 'face1', 4, 'Ça me gratte. Depuis des semaines.'),
    D(0, 'face0', 3, 'Vous voulez une revanche ? Maintenant ?'),
    R('ciel', 5, 'Au loin, un grondement. La mer revient. Vite. Comme si elle avait entendu.'),
    D(1, 'bas1', 5, 'La marée remonte. Je serai au mieux de ma forme. Et toi, tu montreras ce que tu vaux. Pas avant de partir.'),
  ]),
  A('come', 'fergus', 'marche', 110, [
    [1, 'Marée Haute !'], '', 'La mer revient d’un coup et engloutit le port. Le vieux marin est chez lui.', '',
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Au-dessus de l’océan de Fergus, un ciel s’allume. Les étoiles se reflètent dans chaque vague.', '',
    [1, 'Qu’est-ce que… Ma mer reflète son ciel ?'], '', [0, 'Cette fois, je ne frappe pas l’eau. Je frappe vous !'], '',
    'Et pour la première fois, la craie de Côme touche Fergus Ressac en pleine poitrine.', '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 2], pv: [2.6, 2.6], tient: 10, regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'fergus'], 'marche', [
    R('zenith1', 5, 'Fergus est assis dans l’eau jusqu’à la taille. Il rit. D’un grand rire de marin.', so(1)),
    D(1, 'face1', 5, 'Touché. Touché, petit ! Trente ans que personne ne m’avait mouillé le premier.', so(1)),
    D(1, 'face1', 5, 'Ta page, cette fois, tu l’as vraiment gagnée. Je la resigne. Plus gros.'),
    D(0, 'face0', 4, 'C’est la même page, vous savez.'),
    D(1, 'contre1', 4, 'C’est pas la même signature.'),
    R('large', 5, 'Fergus pousse vers l’eau la seule barque qui n’a pas brûlé.'),
    D(1, 'face1', 6, 'Le canal te mène au pied de la montagne en une nuit. Va. Et dis à Odile que Fergus Ressac paie toujours ses dettes.'),
  ]),
  S(['come', 'cyprien'], 'lanternes', [
    R('ciel', 6, 'La nuit, sur le canal. Les lanternes de craie s’allument au passage de la barque.'),
    D(1, 'face1', 5, 'Freux-les-Marais a des lanternes sur chaque porte, maintenant. Les enfants dessinent des flammes partout.', en(1)),
    D(1, 'face1', 4, 'Je viens avec toi. Mes corbeaux voient dans la fumée.'),
    D(0, 'face0', 3, 'Merci, Cyprien.'),
    R('contre0', 6, 'Côme regarde le carnet. Trois pages. Il pense à Pernelle, seule devant une porte, depuis sept jours.'),
  ]),
  S(['pernelle', 'silas'], 'village', [
    R('ciel', 5, 'Brume-Haute. Septième jour.'),
    R('large', 5, 'Pernelle tient encore la porte de l’atelier. Ses grues de papier sont grises de fumée.', so(0)),
    D(1, 'face1', 4, 'Pourquoi tiens-tu autant à lui ? Odile l’a choisi. Pas toi.'),
    D(0, 'face0', 5, 'Parce qu’elle avait raison de le choisir. C’est ça le pire.', so(0)),
    D(1, 'bas1', 5, 'Je connais cette voix. C’était la mienne, il y a vingt ans.'),
  ], { bande: 'silas' }),
]);

const EP8 = avec(H4, [
  S(['come'], 'village', [
    R('titre', 8, 'Brume-Haute. Le village où tout a commencé.'),
    R('large', 7, 'Une fumée grise couvre les toits. Dans les rues, les gens dorment, debout, assis, couchés. Ils respirent à peine.'),
    D(0, 'face0', 4, 'Monsieur Basile… La boulangère… Ils dorment tous.'),
    R('contre0', 5, 'Sur la place, devant l’atelier, quelqu’un est assis contre la porte. Entouré de grues de papier grises.'),
  ]),
  S(['odile', 'come'], 'village', [
    R('titre', 4, 'Il y a un mois. La veille du départ.'),
    D(0, 'face0', 3, 'Tu pars demain. Tu as peur ?'),
    D(1, 'face1', 2, 'Non.'),
    D(0, 'face0', 6, 'Menteur. Moi, j’ai peur. Pour toi. C’est comme ça qu’on sait qu’on tient à quelqu’un.'),
    D(1, 'face1', 4, 'Je reviendrai avant l’hiver. Promis.'),
  ], { bande: 'odile' }),
  S(['come', 'pernelle'], 'village', [
    D(1, 'face1', 4, 'Tu es en retard, Lacraie.', so(1)),
    D(0, 'face0', 4, 'J’ai apporté des seaux.'),
    R('approche1', 5, 'Pernelle rit. Puis elle pleure. Puis les deux à la fois.', so(1)),
    D(1, 'face1', 6, 'Huit jours. J’ai tenu huit jours. Odile est à l’intérieur. Elle se bat contre lui depuis le premier soir.'),
    D(1, 'face1', 4, 'Elle est fatiguée, Côme. Je l’entends tousser à travers la porte.'),
    D(0, 'face0', 4, 'Maintenant, on est deux. On la sort de là.'),
    R('ciel', 4, 'La fumée se met à bouger. Elle a des masques.', { fx: 'secousse' }),
  ], { bande: 'pernelle' }),
  A('come', 'brumeux', 'village', 110, [
    [0, 'Pernelle, dos à dos !'], '', 'La craie et le papier. Comme dans la cour de l’atelier, quand ils avaient dix ans.', '',
    [1, 'Encore ! La fumée ne s’arrête jamais !'], '', 'Du haut des toits, les corbeaux de Cyprien plongent dans la fumée.', '',
    [0, 'Tu plies trop large !'], '', 'Pernelle éclate de rire au milieu du combat.', '', [0, 'Il en reste un !'], '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 0], pv: [2.4, 0.8], avec: [{ qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, { qui: 'cyprien', camp: 0, niveau: 1, sbire: false }, ...brumeux(7, { pas: 650 })] }),
  S(['come', 'pernelle'], 'village', [
    D(1, 'face1', 5, 'Attends, Côme. Chez lui, il est plus fort. On attend l’aube, on cherche Tobias sous la montagne…'),
    D(0, 'face0', 4, 'Elle est juste derrière cette porte ! Je n’ai pas le temps !'),
    D(1, 'face1', 2, 'Côme, attends !'),
    R('dos0', 4, 'Côme n’attend pas.'),
  ]),
  S(['come', 'silas'], 'village', [
    R('large', 5, 'La porte de l’atelier s’ouvre toute seule. La fumée sort, lentement, comme un soupir.', ca),
    R('approche1', 6, 'Silas Fumerolle. Derrière lui, au milieu de l’atelier, une vieille femme dans un anneau de fumée. Elle ne bouge plus.', en(1)),
    D(0, 'yeux0', 3, 'Maîtresse Odile !'),
    D(1, 'face1', 5, 'Elle dort. Elle a résisté huit jours. Personne n’a jamais résisté huit jours.'),
    D(1, 'face1', 4, 'Le carnet, apprenti. Donne-le-moi, et je la réveille.'),
    D(0, 'face0', 5, 'Ce carnet, je ne l’ai pas volé. Il a fallu le gagner. Page par page.'),
    D(1, 'bas1', 4, 'Alors je vais le gagner aussi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { bande: 'silas' }),
  A('come', 'silas', 'village', 128, [
    [0, 'Prends ça !'], '', 'La flèche de craie traverse Silas… et ne touche que de la fumée.', '',
    [1, 'On ne frappe pas la fumée, petit. On la respire.'], '', [0, 'Encore… pourquoi il ne tombe pas…'], '',
    [1, 'Respire bien, alors. Fournaise Cachée !', { ulti: 1 }], '', 'La fumée s’embrase d’un coup. La place devient un four.', '', [0, 'Il cachait du feu… dans sa fumée…'], '',
    'Chaque coup de Côme se perd dans un nuage gris. Comme avec Fergus. Comme avec Aldric.', '', [1, 'Tu as appris à toucher les Gardiens. Pas moi.'], '',
  ], { gagnant: 1, heros: H4, niveaux: [2, 2], pv: [2.2, 3], intouchable: 1 }),
  S(['come', 'silas'], 'village', [
    R('zenith0', 5, 'Côme est à terre, au milieu de la place.', ko(0)),
    D(1, 'face1', 5, 'Trois pages. Et toujours un apprenti.', ko(0)),
    R('approche0', 5, 'Silas se penche pour prendre le carnet. Une grue de papier lui entaille la main.', ko(0)),
    D(0, 'face0', 4, 'Ne le touche pas.', { pose: { 0: 'ko' } }),
  ]),
  S(['pernelle', 'silas'], 'village', [
    D(0, 'face0', 5, 'Il faudra passer sur moi. Encore. Je te l’ai déjà dit, huit fois.', en(0)),
    D(1, 'face1', 5, 'Tu me ressembles. Tu le sais, ça ?'),
    D(0, 'face0', 3, 'Non.'),
    D(1, 'face1', 6, 'Si. Odile l’a choisi lui. Et toi, tu as passé une heure à le détester. Je le vois sur ton visage.'),
    D(0, 'face0', 5, 'Une heure. Et toi ? Combien d’années ?'),
    R('contre1', 5, 'Silas la regarde longtemps. La fumée de ses manches se calme une seconde.'),
    D(1, 'face1', 6, 'Demain, à l’aube. Le carnet, ou Odile ne se réveillera plus.'),
    D(1, 'face1', 3, 'Et pour la grue de tout à l’heure…'),
    R('contre0', 6, 'La fumée s’enroule autour de la main droite de Pernelle. Quand elle se retire, la main est grise. Froide. Immobile.', so(0)),
    D(0, 'face0', 3, 'Mes doigts… Je ne sens plus mes doigts…', so(0)),
    D(1, 'bas1', 3, 'Un pli, ça se défait aussi.'),
    R('large', 5, 'La fumée l’emporte. L’atelier reste fermé, l’anneau gris autour d’Odile aussi.'),
  ]),
  S(['come', 'tobias'], 'village', [
    R('ciel', 6, 'La nuit. Un grondement sous la place. Les pavés se soulèvent.', { fx: 'secousse' }),
    R('approche1', 5, 'Un homme de pierre sort du sol. Tobias Racine, le Gardien de Brume-Haute.', en(1)),
    D(1, 'face1', 5, 'J’étais enfermé sous la montagne. La fumée m’a pris par surprise. Toi, tu m’as réveillé en tombant.'),
    D(0, 'face0', 4, 'Je n’arrive pas à le toucher. Comme si je frappais un nuage.'),
    D(1, 'face1', 5, 'Parce que tu frappes. La fumée, on ne la frappe pas.'),
    D(1, 'contre1', 4, 'On l’enferme.'),
  ]),
]);

const EP9 = avec(H4, [
  S(['come', 'tobias'], 'mine', [
    R('titre', 7, 'Sous Brume-Haute, la caverne de Tobias. Pernelle dort enfin, sur une couverture de mousse.'),
    D(1, 'face1', 5, 'Tu veux savoir qui est Silas ? Alors écoute. C’était il y a vingt ans.', en(1)),
    D(1, 'face1', 6, 'L’atelier avait trois apprentis. Isaure, qui regardait le ciel. Odile, qui dessinait mieux que tout le monde.'),
    D(1, 'face1', 5, 'Et Silas. Qui travaillait plus que tout le monde.'),
    D(0, 'face0', 3, 'Et le maître a choisi Odile.'),
    D(1, 'contre1', 4, 'Le maître a choisi Odile.'),
  ]),
  S(['odile', 'silas'], 'cimetiere', [
    R('titre', 7, 'Il y a vingt ans. La nuit du départ.', { fx: 'flash' }),
    R('approche1', 5, 'Un jeune homme entre dans l’atelier. Ses mains sentent encore le feu de la forge.', en(1)),
    D(1, 'face1', 4, 'Donne-moi le carnet, Odile. Il aurait dû être à moi.'),
    D(0, 'face0', 5, 'Silas… On partira ensemble. Je te l’ai dit. Le carnet est à moi, mais le voyage est à nous deux.', en(0)),
    D(1, 'face1', 4, 'Je ne veux pas ta moitié. Je veux ce qui me revient.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { bande: 'silas' }),
  A('odile', 'silas', 'cimetiere', 105, [
    [1, 'Je travaillais la nuit ! Toi, tu dormais !'], '', [0, 'Silas, arrête !'], '',
    'Le feu de Silas monte jusqu’au toit de l’atelier.', '', [1, 'Regarde ce que je sais faire, moi ! Fournaise Cachée !', { ulti: 1 }], '', [0, 'Ce n’est pas une technique, Silas. C’est de la colère.'], '', [0, 'Tu vas tout brûler !'], '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.4, 2.2] }),
  S(['odile', 'silas'], 'cimetiere', [
    R('large', 6, 'Le feu s’éteint d’un coup. Il ne reste que la fumée. Et le Sceau de Silas, brisé en deux sur le sol.', so(1)),
    D(0, 'face0', 4, 'Silas… Je suis désolée.', so(0)),
    D(1, 'face1', 5, 'Ne le sois pas. Désolée, c’est pour ceux qui ont perdu quelque chose.', so(1)),
    R('dos1', 6, 'Silas part dans la nuit. Depuis ce jour, il ne fait plus de feu. Seulement de la fumée.', { pose: { 1: 'cache' } }),
  ], { bande: 'silas' }),
  S(['come', 'pernelle'], 'mine', [
    R('large', 5, 'Pernelle ne dormait pas. Elle a tout entendu.'),
    D(1, 'face1', 3, 'C’est… nous. C’est exactement nous.'),
    D(0, 'face0', 3, 'Pernelle…'),
    D(1, 'face1', 6, 'Le jour où Odile t’a donné le carnet, j’ai ressenti ce qu’il a ressenti. Exactement. Pendant une heure.'),
    D(1, 'face1', 5, 'Et si ça avait duré vingt ans ? Si demain, c’était moi qui faisais de la fumée ?'),
    D(0, 'face0', 6, 'Le soir où Théo a volé le carnet, tu aurais pu le laisser tomber dans le vide. Tu l’as rattrapé.'),
    D(0, 'face0', 4, 'C’est toute la différence entre toi et lui.'),
    D(1, 'face1', 4, 'Promets-moi. Si un jour je deviens comme lui, arrête-moi.'),
    D(0, 'contre0', 4, 'Promis. Et toi, pareil pour moi.'),
    R('contre1', 5, 'Pernelle essaie de plier un coin de sa couverture avec sa main grise. Rien. Les doigts ne bougent pas.'),
    D(0, 'face0', 4, 'Ta main… C’est ma faute. Je ne t’ai pas attendue.'),
    D(1, 'face1', 4, 'Oui. Un peu ta faute. Surtout la sienne.'),
    D(1, 'face1', 5, 'Il me reste une main. Je plierai avec celle-là. Mais la prochaine fois, tu m’attends.'),
    D(0, 'contre0', 3, 'Je t’attendrai. Toujours.'),
  ]),
  S(['come', 'tobias'], 'mine', [
    R('titre', 6, 'Il reste une nuit. Tobias trace un cercle sur le sol de la caverne.', { pose: { 1: 'signe' } }),
    D(1, 'face1', 6, 'Un trait, ça se traverse. Un mur, ça se contourne. Mais un cercle fermé, rien n’en sort. Même pas la fumée.'),
    D(0, 'face0', 3, 'Un cercle. Le premier dessin d’Odile.'),
    D(1, 'face1', 4, 'Et le plus difficile. Il doit être parfait. Montre-moi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'tobias', 'mine', 80, [
    [1, 'Trop petit !'], '', [0, 'Encore !'], '', 'Le cercle de craie se referme autour du Menhir. Puis il éclate.', '',
    [1, 'Ton cercle a un trou. La fumée passe par les trous.'], '', [0, 'Encore. Un trait, puis un autre…'], '',
  ], { gagnant: 'stop', heros: H4, niveaux: [2, 2], pv: [2.4, 2.4] }),
  S(['come', 'tobias'], 'mine', [
    R('titre', 6, 'Avant l’aube, le cercle de Côme se referme autour de Tobias. Parfait. Et il tient.', { pose: { 0: 'signe' }, heros: H5 }),
    D(1, 'face1', 4, 'Voilà. Un Grand Cercle.'),
    D(1, 'face1', 6, 'Tu sais, petit, c’est moi qui ai signé ta première page. Je t’ai trouvé trop jeune. J’avais tort.'),
    D(0, 'face0', 3, 'Vous m’avez dit d’acheter un vrai chapeau.'),
    D(1, 'contre1', 4, 'Ça, je ne retire pas.'),
  ], { heros: H5 }),
  S(['come', 'pernelle'], 'toits', [
    R('ciel', 7, 'Le haut de la montagne. Le ciel de Brume-Haute, au-dessus de la fumée. Les dernières étoiles.', { heros: H5 }),
    D(1, 'face1', 4, 'Tu as peur ?'),
    D(0, 'face0', 4, 'Oui. Et toi ?'),
    D(1, 'face1', 4, 'Oui. Ça rassure, d’avoir peur à deux.'),
    D(0, 'face0', 5, 'À la fin du voyage, on se bat. Tu te souviens ? Le perdant porte les seaux.'),
    D(1, 'contre1', 5, 'Alors il faut que tu reviennes de demain. Sinon, qui portera les seaux ?'),
    R('large', 6, 'L’aube se lève sur Brume-Haute. Sur la place, la fumée se rassemble. Silas attend.', { heros: H5 }),
  ], { bande: 'pernelle', heros: H5 }),
]);

const EP10 = avec(H5, [
  S(['come', 'silas'], 'village', [
    R('titre', 8, 'L’aube. Brume-Haute. Le dernier jour de la fumée.'),
    R('large', 6, 'Silas attend au milieu de la place. Derrière lui, cent Brumeux. Devant l’atelier, Odile dort dans son anneau gris.', en(1)),
    D(1, 'face1', 4, 'Le carnet, apprenti.'),
    D(0, 'face0', 4, 'Le voilà.'),
    R('approche0', 5, 'Côme lève le carnet. Trois pages signées. Il le range. Et il sort sa craie.', vi(0)),
    D(0, 'face0', 5, 'Je ne suis pas venu seul, cette fois.'),
    R('ciel', 6, 'La terre gronde : Tobias. Le ciel croasse : Cyprien. Et cent grues de papier se posent sur les toits.'),
  ]),
  A('come', 'chefbrume', 'village', 110, [
    [0, 'Tout le monde, ensemble !'], '', 'Le Menhir, les corbeaux, le papier et la craie. Tout Brume-Haute qui se bat pour son atelier.', '',
    [1, 'Repoussez-les ! Le maître l’a ordonné !'], '', 'Les Brumeux tombent par rangs entiers. Il en sort toujours de la fumée.', '',
    [0, 'Pernelle, à gauche !'], '', 'Pernelle plie d’une seule main. Ses grues sont tordues. Elles tranchent la brume quand même.', '', [1, 'Non… Ils ne reculent pas…'], '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 1], pv: [2.6, 1.4], avec: [{ qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, { qui: 'tobias', camp: 0, niveau: 2, sbire: false }, ...brumeux(8, { pas: 600 })] }),
  S(['come', 'silas'], 'village', [
    R('large', 5, 'Le Capitaine tombe. La place est couverte de masques vides.', ca),
    R('approche1', 5, 'Silas n’a pas bougé. Il regarde Côme comme on regarde une vieille photo.', en(1)),
    D(1, 'face1', 5, 'Tu sais qui j’étais, maintenant. Tobias a toujours trop parlé.'),
    D(0, 'face0', 5, 'Je sais qui tu étais. Je ne sais pas qui tu es.'),
    D(1, 'face1', 4, 'Moi non plus. Depuis vingt ans.'),
    D(1, 'bas1', 4, 'Viens. Finissons-en.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'silas', 'village', 150, [
    [1, 'Brouillard Noir !'], '', 'La fumée de Silas devient un Territoire. Une nuit grise, sans haut ni bas, où l’on étouffe.', '',
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Dans le brouillard, des étoiles s’allument. Une, puis dix, puis cent. Elles se relient.', '',
    [1, 'Odile… Elle dessinait le ciel exactement comme ça…'], '', [0, 'Un trait… puis un autre… Grand Cercle !'], '',
    'Le cercle de craie se referme autour de Silas. Parfait. La fumée n’a nulle part où fuir.', '',
    [1, 'Tu m’as… touché ?'], '', [0, 'Pour Odile ! Pour Pernelle ! Pour toi aussi, Silas !'], '',
    'Pernelle entre dans le cercle, aux côtés de Côme. Les deux apprentis, ensemble.', '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 2], pv: [3, 3], tient: 14, regles: { jauges: [100, 100], choc: 60 }, avec: [{ qui: 'pernelle', camp: 0, niveau: 1, sbire: false, attente: 7600 }] }),
  S(['come', 'silas'], 'village', [
    R('zenith1', 6, 'Le Grand Tableau se referme. Silas est à genoux au milieu du cercle. Pour la première fois en vingt ans, il ne sort plus de fumée de ses manches.', so(1)),
    D(1, 'face1', 4, 'C’est fini, alors.', so(1)),
    R('ciel', 6, 'Autour de la place, la fumée se lève. Les gens du village ouvrent les yeux, un à un, comme un matin ordinaire.'),
    R('large', 5, 'Devant l’atelier, l’anneau gris se défait. Une vieille femme se relève, lentement.', { fx: 'flash' }),
  ]),
  S(['odile', 'silas'], 'village', [
    D(0, 'approche0', 4, 'Silas.', en(0)),
    D(1, 'face1', 4, 'Odile. Tu as l’air fatiguée.'),
    D(0, 'face0', 4, 'Huit jours à te tenir tête. Tu n’as rien perdu.'),
    D(1, 'face1', 5, 'J’ai tout perdu. Il y a vingt ans. Et j’ai passé vingt ans à essayer de te le faire perdre aussi.'),
    D(0, 'face0', 6, 'Tu étais mon ami, Silas. Le meilleur de nous trois. Je t’ai attendu, au bout du voyage. Longtemps.'),
    D(1, 'face1', 3, '…Tu m’as attendu ?'),
    D(0, 'face0', 6, 'Et je te dois une vérité. Ce soir-là, je t’avais dit « Ce sera toi ». Je le pensais. C’est le maître qui a choisi.'),
    D(1, 'face1', 4, 'Pourquoi tu ne me l’as jamais dit ?'),
    D(0, 'face0', 4, 'Parce que j’avais honte d’être contente.'),
    D(0, 'face0', 5, 'Isaure t’attend encore. Elle regarde le ciel tous les soirs. Elle dit que l’Astre se souvient.'),
    R('contre1', 6, 'Silas ne répond pas. Il se relève. Il passe devant Odile sans la regarder. Puis il s’arrête.'),
    D(1, 'face1', 4, 'Ton apprenti dessine le ciel comme toi.'),
    D(0, 'face0', 4, 'Non. Il le dessine mieux.'),
    R('dos1', 7, 'Silas Fumerolle prend le chemin de la montagne. Vers Haute-Étoile. Sans fumée.', { pose: { 1: 'cache' } }),
  ], { bande: 'silas' }),
  S(['come', 'odile'], 'village', [
    R('approche1', 5, 'Odile se tourne vers ses deux apprentis. Côme. Pernelle. Couverts de suie.', en(1)),
    D(1, 'face1', 5, 'Côme Lacraie. Trois pages en un mois. Et un ciel entier dans ton Tableau.'),
    D(0, 'face0', 4, 'Maîtresse Odile… J’ai eu tellement peur pour vous.'),
    D(1, 'face1', 6, 'Moi, je n’ai pas eu peur une seconde. Je savais que tu viendrais. Tu n’as jamais su arriver à l’heure, mais tu viens toujours.'),
    D(1, 'face1', 5, 'Il te reste deux pages. Haute-Étoile. Et Ivoire, la cité blanche.'),
    D(0, 'face0', 3, 'Ivoire… La Grande Gardienne.'),
    D(1, 'contre1', 5, 'Personne ne l’a jamais battue. Ce sera ton prochain voyage.'),
  ], { bande: 'odile' }),
  S(['come', 'pernelle'], 'village', [
    D(1, 'face1', 4, 'Tu repars, alors.'),
    D(0, 'face0', 4, 'Tu ne viens pas ?'),
    D(1, 'face1', 6, 'Quelqu’un doit rester avec Odile. Et moi, je dois réapprendre à plier. D’une main. Ça prendra un an, peut-être.'),
    D(0, 'face0', 3, 'On ne s’est pas encore battus. C’est moi qui devais les porter.'),
    D(1, 'face1', 5, 'À la fin du voyage, Lacraie. Le vrai. Je t’attendrai. Comme Odile a attendu.'),
    D(0, 'face0', 3, 'Pas vingt ans.', vi(0)),
    D(1, 'contre1', 4, 'Pas vingt ans. Promis.', vi(1)),
  ], { bande: 'pernelle' }),
  S(['come'], 'village', [
    R('titre', 8, 'Le lendemain, Côme Lacraie quitte Brume-Haute pour la deuxième fois. Trois pages sous le bras. Et un astrolabe autour du cou.', vi(0)),
    R('ciel', 7, 'Ainsi se termine la première partie des Carnets de Côme : le Voyage des Cinq Pages.'),
    R('large', 7, 'Loin, très loin, dans une cité toute blanche, une femme regarde le soleil de midi.'),
    R('ciel', 7, '« Le petit à la craie… Qu’il vienne. » Saison 2 : « La Cité d’Ivoire ».'),
  ]),
]);

/* ---------------- L'opening et le générique de fin ---------------- */
/** L'opening de chaque partie de la série (sans paroles, sur son thème : bande). Il change quand le grand méchant de la partie
 *  tombe : Partie 1 « Le Voyage des Cinq Pages » (Silas Fumerolle et ses Brumeux), Partie 2 « La Cité d’Ivoire » (saison 2 : les deux dernières pages). */
const PARTIES = {
  1: { titre: 'Partie 1 · Le Voyage des Cinq Pages', bande: 'op1', scenes: [
    S(['come'], 'village', [R('ciel', 3.4), R('approche0', 2.6, '', en(0)), R('bas0', 2.4, '', { pose: { 0: 'signe' } })]),
    S(['pernelle', 'theo'], 'toits', [R('deux', 2.2, '', { fx: 'flash' }), R('face0', 1.8, '', en(0)), R('face1', 1.8, '', en(1))]),
    S(['wilhelmine', 'cyprien'], 'lanternes', [R('large', 2.2), R('tour0', 2.4, '', { pose: { 0: 'signe' } })]),
    S(['lucie', 'gedeon'], 'faille', [R('deux', 2), R('crash1', 1.6, '', { pose: { 1: 'signe' } })]),
    S(['come', 'aldric'], 'jardins', [R('affrontement', 2.4, '', { fx: 'flash' }), R('yeux1', 1.6)]),
    S(['come', 'silas'], 'cimetiere', [R('large', 2.6, '', { pose: { 1: 'signe' } }), R('yeux1', 2), R('vertigo0', 2.2, '', { fx: 'secousse' })]),
    S(['come', 'pernelle'], 'village', [R('affrontement', 2.4, '', { fx: 'flash' }), R('zenith0', 2.4, '', { pose: { 0: 'victoire', 1: 'victoire' } }),
      R('titre', 5.5, '', { carton: ['Partie 1 · Le Voyage des Cinq Pages', 'LES CARNETS DE CÔME'], pose: { 0: 'victoire', 1: 'victoire' } })]),
  ] },
  2: { titre: 'Partie 2 · La Cité d’Ivoire', bande: 'op2', scenes: [
    S(['clarisse'], 'citadelle', [R('ciel', 3.4), R('yeux0', 2, '', en(0))]),
    S(['come', 'aldric'], 'jardins', [R('tour0', 2.6, '', { pose: { 0: 'signe' } }), R('crash1', 1.6)]),
    S(['come', 'isaure'], 'observatoire', [R('deux', 2.2, '', { fx: 'flash' }), R('bas1', 2)]),
    S(['come', 'fergus'], 'marche', [R('affrontement', 2.4), R('vertigo0', 2, '', { fx: 'secousse' })]),
    S(['come', 'clarisse'], 'colisee', [R('approche1', 2.2, '', en(1)), R('zenith0', 2.2)]),
    S(['come', 'pernelle'], 'village', [R('bas0', 2.4, '', { pose: { 0: 'signe' } }), R('affrontement', 2.2, '', { fx: 'flash' }),
      R('titre', 5.5, '', { carton: ['Partie 2 · La Cité d’Ivoire', 'LES CARNETS DE CÔME'], pose: { 0: 'victoire', 1: 'victoire' } })]),
  ] },
};
const nomDe = (a) => (a === 'come' ? 'Côme' : SBIRES[a]?.nom || SORCIER[a]?.nom || a);
/** Le générique de fin : un plan calme, les noms qui défilent (ceux qu'on a vus), le prochain rendez-vous. */
function generique(titre, sousTitre, scenes, suite, { arene = 'village', acteurs = ['come'], duree = 18 } = {}) {
  const vus = [];
  for (const sc of scenes) for (const a of [...sc.acteurs, ...(sc.combat?.avec || []).map((x) => x.qui)]) if (!vus.includes(a)) vus.push(a);
  const lignes = [titre.toUpperCase(), sousTitre, '', 'AVEC', ...vus.map(nomDe), '', 'MUSIQUE', 'Thèmes originaux', '', 'VOIX', 'Synthèse vocale Gemini', '', 'RÉALISATION', 'SCEAU · Insert Coin', '', ...(suite ? ['PROCHAINEMENT', suite] : ['FIN'])];
  return S(acteurs, arene, [R('ciel', duree, '', { credits: lignes })], { gen: 'fin', bande: 'fin' });
}
/** « Précédemment, dans Les Carnets de Côme » : deux plans racontés au début de chaque épisode (gen 'prec'). */
const PRECEDEMMENT = {
  2: [[['come', 'theo'], 'toits', 'Précédemment. Côme Lacraie a reçu le carnet aux cinq pages. Pernelle l’a aidé à le reprendre au voleur des toits.'], [['silas'], 'village', 'Mais sur la crête, un homme qui fume sans feu a juré de prendre à Odile tout ce qu’elle aime.']],
  3: [[['come', 'cyprien'], 'marche', 'Précédemment. Sur le canal, Côme a rallumé cent lanternes de craie. Et il a découvert les Brumeux, les hommes de Silas.'], [['come', 'fergus'], 'marche', 'Face au vieux Fergus, il n’a pas réussi à le toucher. Pas une seule fois.']],
  4: [[['come', 'gedeon'], 'faille', 'Précédemment. Sous la montagne, Lucie a été blessée. Et face à Gédéon, Côme a ouvert son Territoire pour la première fois.'], [['come', 'lucie'], 'mine', 'Le Grand Tableau. Fragile, plein de trous. Mais à lui.']],
  5: [[['come', 'aldric'], 'jardins', 'Précédemment. Le Palais d’Aldric a recouvert le Grand Tableau. Sept secondes : c’est tout ce qu’il a tenu.'], [['come', 'silas'], 'jardins', 'Et dans un miroir, Silas a semé un doute : Odile lui avait promis le carnet, à lui aussi.']],
  6: [[['come', 'isaure'], 'observatoire', 'Précédemment. À Haute-Étoile, Isaure a appris à Côme à relier les étoiles. Son Tableau s’est allumé.'], [['pernelle', 'silas'], 'village', 'Pendant ce temps, à Brume-Haute, Pernelle s’est dressée seule devant Silas.']],
  7: [[['come', 'aldric'], 'jardins', 'Précédemment. Le Grand Tableau a tenu une minute. Aldric a signé la troisième page.'], [['odile', 'silas'], 'village', 'Et la nuit, Silas est venu voir Odile. Il a tendu la main. Puis il l’a refermée.']],
  8: [[['come', 'fergus'], 'marche', 'Précédemment. Pour la première fois, Côme a touché le vieux Fergus. Et la marée l’a porté jusqu’à la montagne.'], [['pernelle', 'silas'], 'village', 'À Brume-Haute, Pernelle tient la porte depuis sept jours.']],
  9: [[['come', 'silas'], 'village', 'Précédemment. Côme a foncé seul contre Silas. Il ne l’a pas touché.'], [['pernelle', 'silas'], 'village', 'Et c’est Pernelle qui a payé. Sa main droite ne plie plus.']],
  10: [[['odile', 'silas'], 'cimetiere', 'Précédemment. Il y a vingt ans, Silas a voulu prendre le carnet. Son Sceau s’est brisé ce soir-là.'], [['come', 'tobias'], 'mine', 'Cette nuit, Côme a appris le Grand Cercle : le seul dessin qui enferme la fumée.']],
};
const herosDe = (scenes, dernier = false) => { const l = scenes.filter((x) => x.heros || x.combat?.heros); const x = dernier ? l.at(-1) : l[0]; return x?.heros || x?.combat?.heros; };
const avecHeros = (acteurs, heros) => (acteurs.includes('come') && heros ? { heros } : {});
/** La bande-annonce du prochain épisode (gen 'ba') : des plans muets de ses combats, puis son titre. */
function bandeAnnonce(apres, ep) {
  const cams = ['affrontement', 'crash1', 'tour0', 'yeux1'];
  if (!apres) {
    if (ep.n !== FIN_SAISON1) return [];
    return [
      S(['clarisse'], 'citadelle', [R('ciel', 2.2), R('yeux0', 1.6, '', en(0))], { gen: 'ba', bande: 'op2' }),
      S(['come', 'isaure'], 'observatoire', [R('affrontement', 1.6, '', { fx: 'flash' }), R('crash1', 1.4)], { gen: 'ba', bande: 'op2', heros: herosDe(ep.scenes, true) }),
      S(['come'], 'citadelle', [R('titre', 4.5, '', { carton: ['Saison 2 · samedi 2 janvier 2027', 'LA CITÉ D’IVOIRE'] })], { gen: 'ba', bande: 'op2', heros: herosDe(ep.scenes, true) }),
    ];
  }
  const k = PARTIES[apres.partie || 1].bande;
  const plans = apres.scenes.filter((x) => x.combat).slice(0, 4).map((x, i) =>
    S(x.acteurs, x.arene, [R(cams[i % cams.length], 1.5, '', { fx: i % 2 ? 'secousse' : 'flash' })], { gen: 'ba', bande: k, vide: x.vide, ...avecHeros(x.acteurs, x.combat.heros || x.heros) }));
  const fin = apres.scenes.at(-1);
  return [...plans, S(['come'], fin.arene, [R('titre', 4.5, '', { carton: ['Prochain épisode', `« ${apres.titre} »`] })], { gen: 'ba', bande: k, ...avecHeros(['come'], herosDe(apres.scenes, true)) })];
}
/** Un épisode avec son opening (celui de sa partie), son « Précédemment », son générique de fin et la bande-annonce du suivant. */
function habiller(ep, suite, avant, apres) {
  const heros = herosDe(ep.scenes);
  const P = PARTIES[ep.partie || 1];
  const op = P.scenes.map((x) => ({ ...x, gen: 'op', bande: P.bande, ...avecHeros(x.acteurs, heros) }));
  const hAvant = avant ? herosDe(avant.scenes, true) : heros;
  const prec = (PRECEDEMMENT[ep.n] || []).map(([acteurs, arene, t], i) => S(acteurs, arene, [
    ...(i === 0 ? [R('titre', 2.6, '', { carton: ['Précédemment', 'LES CARNETS DE CÔME'] })] : []),
    R(i ? 'large' : 'deux', Math.max(5, Math.round(t.length / 13)), t),
  ], { gen: 'prec', ...avecHeros(acteurs, hAvant) }));
  return { ...ep, scenes: [...op, ...prec, ...ep.scenes, generique('Les Carnets de Côme', `Épisode ${ep.n} · ${ep.titre}`, ep.scenes, suite, { acteurs: ['come'], arene: ep.scenes.at(-1).arene }), ...bandeAnnonce(apres, ep)] };
}

/** Les épisodes : sortis le `date`. partie : leur opening (= leur saison).
 *  Saison 1 : les épisodes 1 à 10, tous sortis. Saison 2 : à partir du samedi 2 janvier 2027 (SAISON2), un chaque mercredi et chaque samedi. */
const EPISODES_BRUTS = [
  { n: 1, titre: 'La craie qui ne casse pas', date: '2026-12-05', resume: 'Brume-Haute. Avant le Voyage, Côme et Pernelle se disputent le carnet aux cinq pages. Puis le vent vole le carnet.', scenes: EP1 },
  { n: 2, titre: 'Le canal des lanternes', date: '2026-12-05', resume: 'Sur le canal de Port-Lanterne, les lanternes s’éteignent une à une. Un voleur à plumes, une gardienne de flammes, cent lanternes de craie… et un vieux marin que Côme n’arrive pas à toucher.', scenes: EP2 },
  { n: 3, titre: 'Sous la montagne', date: '2026-12-05', resume: 'Perdu sous la montagne, Côme rencontre Lucie et ses champignons, affronte l’homme qui vole le fer… et ouvre son Territoire pour la première fois.', scenes: EP3 },
  { n: 4, partie: 1, titre: 'Le dojo des miroirs', date: '2026-12-05', resume: 'À Cristalbourg, le Territoire d’Aldric recouvre le Grand Tableau avant même qu’il s’ouvre. Dix jours d’entraînement, une nuit d’étoiles, et une revanche.', scenes: EP4 },
  { n: 5, partie: 1, titre: 'La nuit des astres', date: '2026-12-05', resume: 'Haute-Étoile. Les étoiles tombent, et une ombre les ramasse. Isaure Lointaine apprend à Côme qu’un Territoire n’est pas un mur : c’est un ciel.', scenes: EP5 },
  { n: 6, partie: 1, titre: 'Une minute', date: '2026-12-05', resume: 'Retour au dojo des miroirs. Le Grand Tableau doit tenir une minute face à Aldric. Puis un pont noir de Brumeux.', scenes: EP6 },
  { n: 7, partie: 1, titre: 'Marée basse', date: '2026-12-05', resume: 'Port-Lanterne est tombé. Côme revient défier le vieux Fergus, celui qu’il n’avait jamais réussi à toucher.', scenes: EP7 },
  { n: 8, partie: 1, titre: 'Brume-Haute sous la fumée', date: '2026-12-05', resume: 'Le village dort sous la fumée. Pernelle garde la porte depuis huit jours. Et Silas ne se laisse pas toucher.', scenes: EP8 },
  { n: 9, partie: 1, titre: 'Trois apprentis', date: '2026-12-05', resume: 'Il y a vingt ans, l’atelier avait trois apprentis. Une nuit, un cercle de craie, et une promesse sur un toit.', scenes: EP9 },
  { n: 10, partie: 1, titre: 'La dernière fumée', date: '2026-12-05', resume: 'L’aube sur Brume-Haute. Tout le village se bat. Côme et Pernelle face à Silas, pour la dernière page de fumée.', scenes: EP10 },
];
/** Le titre des épisodes annoncés (pas encore là). */
// (EPISODES, habillés de leur opening et de leur générique, est construit plus bas, après A_VENIR.)
// L'arc de Côme : un Territoire appris pas à pas (avalé en 1 s, puis 7 s), jusqu'aux revanches où il touche enfin ceux qu'il ne touchait pas.
export const A_VENIR = {
  11: { titre: 'Le chemin d’Ivoire', resume: '12 épisodes. Deux pages encore : Haute-Étoile, puis Ivoire, la cité blanche, et sa Grande Gardienne que personne n’a jamais battue.', saison: 2 },
};
/** La saison 1 finit à l'épisode 10 ; la saison 2 commence deux jours après le film 1. */
export const FIN_SAISON1 = 10, SAISON2 = '2027-01-02', FIN_SAISON2 = 22;
/** Les films : le film 1 sort le 31 décembre 2026, entre les deux saisons ; le film final, deux semaines après la saison 2 (épisode 22, le 10/02/2027). */
export const FILM_1 = '2026-12-31', FILM_FINAL = '2027-02-24';
export const saisonDe = (n) => (n <= FIN_SAISON1 ? 1 : 2);
export const PREMIER_SAMEDI = '2026-12-12';
const brut = (n) => EPISODES_BRUTS.find((x) => x.n === n);
const titreDe = (n) => { const x = brut(n) || A_VENIR[n]; return x && `Épisode ${n} · ${x.titre}`; };
export const EPISODES = EPISODES_BRUTS.map((ep) => habiller(ep, titreDe(ep.n + 1), brut(ep.n - 1), brut(ep.n + 1)));
export { PARTIES };

/** La date de sortie de l'épisode n (saison 2 : en alternance samedi, mercredi, samedi… à partir de SAISON2). */
export function dateEpisode(n) {
  const e = EPISODES.find((x) => x.n === n);
  if (e) return e.date;
  const d = new Date(`${n <= FIN_SAISON1 ? PREMIER_SAMEDI : SAISON2}T12:00:00Z`);
  const k = n - FIN_SAISON1 - 1;
  d.setUTCDate(d.getUTCDate() + (n <= FIN_SAISON1 ? 7 * (n - 4) : 7 * Math.floor(k / 2) + (k % 2 ? 4 : 0)));
  return d.toISOString().slice(0, 10);
}
/** Un épisode se regarde si sa date est passée et qu'il est écrit. */
export const episodeDispo = (n, jour) => !!EPISODES.find((x) => x.n === n) && dateEpisode(n) <= jour;
/** Le prochain épisode attendu : { n, date, titre? }. */
export function prochainEpisode(jour) {
  let n = EPISODES.length + 1;   // les épisodes écrits ont déjà leur carte (🔒 tant que leur jour n'est pas venu)
  while (dateEpisode(n) < jour) n += 1;
  return { n, date: dateEpisode(n), ...(A_VENIR[n] || {}) };
}

/* ================================================================== */
/* Le film : La Nuit sans Craie                                         */
/* ================================================================== */

const VN = { vide: [false, true] };   // l'adversaire est vidé (yeux blancs)
const effaces = (n, { pas = 600, debut = 0, pv = 0.6 } = {}) => Array.from({ length: n }, (_, i) => ({ qui: 'efface', camp: 1, niveau: i === n - 1 ? 1 : 0, pv: i === n - 1 ? 0.9 : pv, attente: debut + Math.floor(i / 2) * pas, vide: true }));
const FILM_SCENES = avec(HF, [
  // ---------------- Prologue ----------------
  S(['nihil'], 'faille', [
    R('ciel', 8, 'Avant les sceaux, avant les villes, avant le premier trait…'),
    R('titre', 8, '…il y avait le Blanc. Une page immense, où rien n’était encore écrit.'),
    R('approche0', 6, 'Et quelqu’un, au milieu du Blanc, qui se souvenait de tout.', en(0)),
    D(0, 'face0', 6, 'Ils ont tout écrit. Les villes, les noms, les guerres, les promesses.', { vide: [true, false] }),
    D(0, 'face0', 6, 'Il est temps de tourner la page.', { vide: [true, false], fx: 'vide' }),
  ], { vide: [true, false] }),
  S(['come'], 'citadelle', [
    R('titre', 9, 'SCEAU — LA NUIT SANS CRAIE'),
    R('large', 7, 'Un an après le Voyage des Cinq Pages.'),
    R('ciel', 7, 'Ivoire, la cité blanche, fête le jour des Sceaux. Des rubans sur chaque tour.'),
    D(0, 'approche0', 5, 'Un an déjà. Maîtresse Odile ne m’a toujours pas cru, d’ailleurs.', en(0)),
    D(0, 'face0', 5, 'Elle a dit : « Un Maître des Sceaux qui oublie ses seaux d’eau, ça n’existe pas. »'),
    R('contre0', 6, 'Côme Lacraie, Maître des Sceaux. Toujours un bâton de craie derrière l’oreille.'),
    D(0, 'face0', 5, 'Le carnet est plein maintenant. Cinq signatures. Cinq Gardiens.', vi(0)),
  ]),
  S(['come'], 'citadelle', [
    R('large', 6, 'Sur la grand-place, des enfants entourent Côme. Ils ont entendu parler du garçon qui a battu le soleil.'),
    D(0, 'face0', 4, 'Un soleil ? D’accord. Mais un petit. Les grands, ça fait mal aux yeux.'),
    R('approche0', 6, 'Il trace un soleil sur les pavés. Les enfants le remplissent de couleurs, chacun la sienne. Il ne ressemble à rien. Il est magnifique.', { pose: { 0: 'signe' } }),
    D(0, 'face0', 4, 'Voilà. Celui-là, personne ne pourra vous le prendre.'),
  ]),
  S(['come', 'clarisse'], 'citadelle', [
    R('approche1', 5, 'La lumière se plie. La Grande Gardienne descend des marches d’or.', en(1)),
    D(1, 'face1', 5, 'Côme Lacraie. Tu es venu. Tout Ivoire voulait voir le seul qui m’a battue.'),
    D(0, 'face0', 4, 'Je n’ai pas gagné. Votre soleil s’est voilé, c’est tout.'),
    D(1, 'face1', 5, 'C’est exactement ce qu’on appelle gagner, à Ivoire.'),
    R('ciel', 6, 'Au-dessus de la cité, le soleil de midi pâlit. Puis il devient blanc. Tout blanc.'),
    D(1, 'contre1', 3, 'Ce n’est pas moi.'),
    R('large', 6, 'Sur les murs, les fresques s’effacent. Les noms gravés disparaissent. Les rubans perdent leur couleur.', { fx: 'vide' }),
    D(0, 'face0', 3, 'Mon carnet…'),
  ]),
  S(['clarisse', 'nihil'], 'citadelle', [
    R('approche1', 6, 'Au milieu de la grand-place, un homme. Ses yeux n’ont pas de couleur.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 6, 'Aurèle Nihil. Je ne viens rien prendre. Je viens rendre au monde sa première page.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Personne n’efface Ivoire. Pas sous mon soleil.'),
    D(1, 'bas1', 4, 'Ton soleil aussi est écrit, Gardienne.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('clarisse', 'nihil', 'citadelle', 270, [
    [0, 'Zénith !'], '', 'La lumière d’Ivoire contre le Blanc.', '', [1, 'Tu brilles. Mais une lumière, ça éclaire seulement ce qui existe.'], '',
    [0, 'Alors je vais t’éclairer en entier. Midi Absolu !', { ulti: 0 }], '', 'Un seul rayon de soleil traverse le Blanc. Pour un instant, Nihil a une ombre.', '', [1, 'Une ombre. Ça faisait longtemps. Merci, Gardienne.'], '',
    [0, 'Il absorbe tout…'], '', 'Les tours d’Ivoire se décolorent une à une.', '', [1, 'Tu fatigues, Gardienne.'], '',
  ], { gagnant: 1, niveaux: [1, 2], pv: [2.4, 3], ...VN }),
  S(['come', 'nihil'], 'citadelle', [
    R('zenith0', 5, 'Clarisse tombe. Pour la première fois, Ivoire n’a plus de soleil.', { pose: { 1: 'victoire' }, vide: [false, true] }),
    D(0, 'face0', 3, 'Clarisse !', { vide: [false, true] }),
    R('approche1', 5, 'Nihil marche vers Côme. Il ne se presse pas. Il n’a jamais eu besoin de se presser.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Le petit à la craie. J’ai beaucoup entendu parler de toi.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Ton carnet. Cinq signatures. Cinq liens. Cinq fils qui tiennent ce monde écrit.', { vide: [false, true] }),
    R('vertigo0', 5, 'Il pose un doigt sur le carnet. Les cinq pages redeviennent blanches.', { fx: 'vide', vide: [false, true] }),
    D(0, 'face0', 3, 'Non…', { vide: [false, true] }),
    R('contre0', 5, 'Le bâton de craie, derrière son oreille, tombe en poussière.', { vide: [false, true] }),
    D(1, 'face1', 6, 'Une signature effacée, c’est un Gardien sans défense. Je vais aller les chercher. Un par un.', { vide: [false, true] }),
    D(0, 'contre0', 3, 'Rends-les !', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'nihil', 'citadelle', 165, [
    [0, 'Je n’ai plus de craie… alors je dessine avec la poussière !'], '', [1, 'Tu trembles.'], '', 'Chaque trait de Côme pâlit à peine tracé.', '', [1, 'Ça suffit.'], '',
  ], { gagnant: 1, heros: HF, niveaux: [0, 2], pv: [1.8, 3.2], ...VN }),
  S(['come', 'clarisse'], 'citadelle', [
    R('titre', 7, 'Le soir tombe sur une Ivoire sans couleurs. Nihil est parti vers les quatre autres villes.', ko(0)),
    D(1, 'face1', 4, 'Côme. Debout.', ko(0)),
    D(0, 'face0', 4, 'Il a effacé mon carnet. Et ma craie. Je ne sers plus à rien.', so(0)),
    D(1, 'face1', 6, 'Une page effacée, ça se réécrit. Si tu bats chaque Gardien vidé, sa signature reviendra.'),
    D(1, 'face1', 5, 'Remonte le Voyage à l’envers. Haute-Étoile, Cristalbourg, Port-Lanterne, Brume-Haute.'),
    D(0, 'face0', 3, 'Et ensuite ?'),
    D(1, 'contre1', 5, 'Ensuite, tu reviens ici avec quatre pages. Et tu écris la cinquième sur lui.'),
    R('approche1', 5, 'Clarisse lui tend un bâton de craie dorée. Le dernier d’Ivoire.'),
    D(0, 'face0', 3, 'Merci.', vi(0)),
  ], { heros: HF }),
  S(['come', 'clarisse'], 'citadelle', [
    R('ciel', 5, 'Minuit. Dans les rues d’Ivoire, des pas. Lents. Tous au même rythme.'),
    R('large', 6, 'Les habitants. Le boulanger, les lavandières, les enfants du chœur. Leurs yeux sont blancs.'),
    D(1, 'face1', 5, 'Nihil les a vidés. Ce sont des Effacés, maintenant. Et ils viennent pour toi.'),
    D(0, 'face0', 3, 'Je ne peux pas me battre contre eux !'),
    D(1, 'contre1', 6, 'Tu ne te bats pas contre eux. Tu te bats pour eux. Endors-les. Sans les blesser.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { heros: HF }),
  A('come', 'efface', 'citadelle', 155, [
    [0, 'Pardon… pardon !'], '', 'Dos à dos, la craie et le soleil retiennent toute une ville.', '',
    'Un enfant du chœur tend la main vers Côme. Puis il s’endort sur les pavés.', '', [0, 'Clarisse, il en vient encore !'], '',
  ], { gagnant: 0, heros: HF, niveaux: [1, 0], pv: [2.4, 0.7], vide: [false, true], avec: [{ qui: 'clarisse', camp: 0, niveau: 1, sbire: false }, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 0, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 0, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 900, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 1600, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 2300, vide: true}] }),
  S(['come', 'clarisse'], 'citadelle', [
    R('large', 6, 'À l’aube, toute une ville dort sur les pavés. Personne n’est blessé.'),
    D(1, 'face1', 5, 'Tu leur as dessiné des oreillers. À tous. Un par un.'),
    D(0, 'face0', 4, 'Odile aurait fait pareil.'),
    D(1, 'contre1', 4, 'Non. Odile aurait fait plus vite.'),
    R('approche0', 5, 'Pour la première fois depuis la chute d’Ivoire, Côme sourit.'),
  ], { heros: HF }),
  S(['come', 'clarisse'], 'colisee', [
    R('titre', 7, 'Trois jours. Clarisse lui donne trois jours pour réapprendre à dessiner.'),
    D(1, 'face1', 5, 'Ta craie ne vient pas de ta main. Elle vient de ce que tu veux protéger.'),
    D(0, 'face0', 3, 'Alors montrez-moi.'),
    D(1, 'contre1', 3, 'En garde.'),
  ]),
  A('come', 'clarisse', 'colisee', 170, [
    [1, 'Encore !'], '', [0, 'Je n’y arrive pas !'], '', 'Le soleil d’Ivoire, à moitié revenu, chauffe le sable du colisée.', '',
    [1, 'Tu dessines pour gagner. Dessine pour protéger.'], '', [0, 'Pour protéger…'], '', 'Le trait de Côme se met à briller d’or.', '',
  ], { gagnant: 0, heros: HF, pv: [2.6, 2.6] }),
  S(['come', 'clarisse'], 'colisee', [
    R('large', 6, 'Au soir du troisième jour, la craie dorée laisse enfin une trace qui ne pâlit pas.', vi(0)),
    D(1, 'face1', 4, 'Maintenant, va. Haute-Étoile d’abord.'),
  ]),
  // ---------------- Haute-Étoile ----------------
  S(['come', 'clarisse'], 'colisee', [
    R('large', 5, 'Le soir du troisième jour. Clarisse et Côme sont assis sur les marches du Colisée, couverts de sable.'),
    D(1, 'face1', 5, 'Tu sais pourquoi j’ai perdu contre toi, il y a un an ? Mon soleil s’est voilé parce qu’il t’a trouvé… attachant.'),
    D(0, 'face0', 3, 'Un soleil, ça trouve les gens attachants ?'),
    D(1, 'face1', 5, 'Le mien, oui. Il éclaire ceux qui éclairent les autres. Il m’a fallu cent ans pour le comprendre.'),
    D(1, 'contre1', 4, 'Va. Haute-Étoile d’abord. Je garde Ivoire. Ce qu’il en reste.'),
  ]),
  S(['come', 'efface'], 'cimetiere', [
    R('large', 6, 'Le chemin de Haute-Étoile passe par le vieux cimetière des sceaux brisés. Cette nuit, les tombes sont blanches.', { vide: [false, true] }),
    R('approche1', 5, 'Entre les tombes, des silhouettes se lèvent. Des pèlerins, des gardiens, des astronomes. Tous vidés.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Laissez-moi passer. Je ne veux pas vous faire de mal.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'efface', 'cimetiere', 155, [
    [0, 'Je relie… je ne frappe pas !'], '', 'Côme trace des cercles autour d’eux, un par un. Ils s’endorment dedans, comme des enfants.', '',
    'Il en vient encore. Il en viendra toujours.', '', [0, 'Encore un cercle… encore un…'], '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.4, 0.8], vide: [false, true], avec: effaces(6, { pas: 650 }) }),
  S(['come', 'isaure'], 'observatoire', [
    R('large', 6, 'Sous la coupole, la table est renversée. Un balai traîne par terre. Trois tasses de thé, brisées.', ca),
    D(0, 'face0', 4, 'Trois tasses… Silas venait ici, tous les soirs.', ca),
    R('contre0', 6, 'Côme ramasse un morceau de tasse. Il est blanc. Avant, il avait des étoiles peintes dessus.', ca),
    D(0, 'face0', 4, 'Où est-il ? Où êtes-vous tous ?', ca),
  ]),
  S(['come', 'isaure'], 'observatoire', [
    R('ciel', 8, 'Haute-Étoile. Cette nuit, les étoiles tombent. Une par une, comme des larmes.', { heros: HF }),
    R('approche1', 5, 'Sur la coupole, Isaure flotte. Ses yeux sont blancs.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Isaure ! C’est moi, Côme !', { vide: [false, true] }),
    D(1, 'face1', 4, 'Je ne connais aucun Côme. Il n’est écrit nulle part.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'secousse', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'isaure', 'observatoire', 190, [
    [0, 'Tu m’as appris à faire tenir une constellation en l’air !'], '', [1, 'Je n’ai rien appris à personne.'], '', 'Les météores d’Isaure tombent comme une pluie d’argent.', '',
    [0, 'Alors je vais te rappeler.'], '', 'Une constellation de craie s’accroche au ciel.', '', [1, 'Cette lumière…'], '',
  ], { gagnant: 0, heros: HF, pv: [2.6, 2.6], ...VN }),
  S(['come', 'isaure'], 'observatoire', [
    R('large', 5, 'Isaure retombe sur la coupole. Dans ses yeux, une étoile se rallume.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 3, 'Côme… ? Qu’est-ce que j’ai fait ?', so(1)),
    D(0, 'face0', 4, 'Rien de grave. Tu as juste essayé de me rayer du ciel.'),
    R('face0', 5, 'Dans le carnet, la quatrième page se remplit d’encre bleue. La signature d’Isaure.', vi(0)),
    D(1, 'face1', 5, 'Il s’appelle Aurèle Nihil. Les vieilles cartes du ciel parlent de lui.'),
    D(1, 'face1', 6, 'Le premier sorcier. Celui qui a tracé le tout premier sceau, avant que le monde ait un nom.'),
    D(0, 'face0', 4, 'Et pourquoi veut-il tout effacer ?'),
    D(1, 'contre1', 5, 'Les cartes ne le disent pas. Mais je connais quelqu’un qui lit dans les rêves.'),
  ], { heros: HF }),
  S(['come', 'isaure'], 'observatoire', [
    D(1, 'face1', 5, 'Silas était là quand ils sont venus. Il faisait le thé. Il a jeté la théière sur le premier.'),
    D(0, 'face0', 3, 'Et ensuite ?'),
    D(1, 'face1', 6, 'Ensuite, il s’est mis devant moi. Sans fumée. Sans rien. Il a duré dix secondes. Les plus longues de sa vie, je crois.'),
    D(1, 'face1', 4, 'Ils l’ont emmené vers la mer. Vers Port-Lanterne.'),
    D(0, 'face0', 4, 'Alors je passerai par Port-Lanterne. Et je ramènerai les trois tasses.'),
  ], { bande: 'silas' }),
  S(['come', 'rosalind'], 'nuages', [
    R('titre', 7, 'Au-dessus des nuages, un jardin flotte. On dit qu’il n’existe que si on y croit.', { ...ca, heros: HF }),
    R('approche1', 5, 'Une femme dort debout, au bord du vide. Elle sourit.', en(1)),
    D(1, 'face1', 5, 'Rosalind Songe. Tu veux voir le rêve d’Aurèle Nihil. Je le sais : je t’ai rêvé.'),
    D(0, 'face0', 3, 'Alors montre-moi.'),
    D(1, 'face1', 5, 'D’abord, il faut traverser ta propre peur. Dans un rêve, elle a toujours un visage.'),
    D(0, 'face0', 3, 'Quel visage ?'),
    D(1, 'contre1', 3, 'Le mien.', { fx: 'flash' }),
  ], { heros: HF }),
  A('come', 'rosalind', 'nuages', 170, [
    'Dans le rêve, les nuages deviennent des escaliers.', '', [1, 'Tu as peur de ne pas être à la hauteur.'], '', [0, 'Tout le monde a peur de ça !'], '',
    [1, 'Oui. Mais toi, tu as peur que ce soit vrai.'], '', [0, 'Même si c’est vrai, je continue.'], '',
  ], { gagnant: 0, heros: HF, pv: [2.4, 2.4] }),
  S(['nihil'], 'bibliotheque', [
    R('titre', 8, 'Le rêve s’ouvre. Une bibliothèque immense, il y a mille ans.'),
    R('approche0', 6, 'Un jeune homme écrit. Il ne s’arrête jamais. Des villes, des rivières, des noms.', en(0)),
    D(0, 'face0', 6, 'Si je dessine une rivière, elle coule. Si je dessine une ville, des gens y naissent.'),
    D(0, 'face0', 5, 'Alors je vais tout dessiner. Pour que personne ne manque de rien.'),
    R('large', 7, 'Mais chaque chose écrite a ses ombres. Les rivières débordent. Les villes se font la guerre.'),
    D(0, 'contre0', 6, 'Je n’ai pas écrit ça… Pourquoi le monde écrit-il des choses que je n’ai pas voulues ?'),
    R('face0', 6, 'Alors le jeune homme a posé sa craie. Et il a commencé à gommer.', { fx: 'vide', vide: [true, false] }),
    D(0, 'face0', 5, 'Une page blanche ne fait de mal à personne.', { vide: [true, false] }),
  ]),
  S(['nihil', 'gaspard'], 'bibliotheque', [
    R('titre', 7, 'Il y a mille ans. La Grande Bibliothèque, avant les villes.'),
    R('approche0', 6, 'Un jeune copiste. Il recopie les livres des autres, jour et nuit. Personne ne connaît son nom.', en(0)),
    D(1, 'face1', 5, 'Aurèle. Tiens-toi droit. Aujourd’hui, je trace le premier sceau du monde. Et il faut quelqu’un pour le porter.', en(1)),
    D(0, 'face0', 3, 'Moi, Maître ?'),
    D(1, 'face1', 5, 'Toi. Tu n’as pas de nom à toi, pas de famille, pas d’histoire. Tu es une page parfaite.'),
    R('contre0', 7, 'Le vieux maître trace le premier sceau sur la poitrine du copiste. Une lumière. Puis tous les noms du monde passent à travers lui.', { fx: 'flash' }),
    D(0, 'face0', 4, 'Ça brûle… Maître, ça brûle…'),
    D(1, 'face1', 5, 'C’est le monde qui s’écrit, Aurèle. Grâce à toi, tout le monde aura un nom. Tout le monde. Sauf toi.'),
  ], { bande: 'silas' }),
  A('nihil', 'gaspard', 'bibliotheque', 248, [
    [0, 'Rendez-moi mon nom !'], '', 'Le premier porteur contre le premier maître. Les étagères s’effondrent.', '',
    [1, 'Tu n’en as jamais eu, Aurèle !'], '', [1, 'Reste tranquille une seconde. Arrêt du Temps !', { ulti: 1 }], '', 'Le sable s’arrête de couler. Aurèle reste figé, un pied en l’air.', '', [0, 'Le temps… Tu crois que ça m’arrête, le temps ?'], '', 'Chaque page qu’Aurèle touche devient blanche.', '', [0, 'Alors personne n’en aura.'], '',
  ], { gagnant: 0, niveaux: [2, 2], pv: [2.6, 2.4], vide: [true, false] }),
  S(['nihil'], 'bibliotheque', [
    R('large', 7, 'Quand le silence revient, la bibliothèque est blanche. Le vieux maître n’a plus de nom. Il ne se souvient même plus d’avoir enseigné.', { vide: [true, false] }),
    D(0, 'face0', 6, 'Mille ans que je porte vos noms. Mille ans que personne ne prononce le mien.', { vide: [true, false] }),
    D(0, 'yeux0', 5, 'Quand tout sera blanc, je serai comme tout le monde. Enfin.', { vide: [true, false], fx: 'vide' }),
  ], { bande: 'silas' }),
  S(['come', 'rosalind'], 'nuages', [
    R('large', 5, 'Côme se réveille. Il a de la craie plein les mains.', { heros: HF }),
    D(0, 'face0', 4, 'C’était un apprenti. Un apprenti à la craie. Comme moi.'),
    D(1, 'face1', 5, 'Comme toi. Il a eu peur de ce qu’il dessinait. Toi, tu n’as pas encore eu peur.'),
    D(0, 'face0', 3, 'Ça viendra ?'),
    D(1, 'contre1', 4, 'Ça vient toujours. Ce qui compte, c’est ce que tu dessines après.'),
  ], { heros: HF }),
  // ---------------- Cristalbourg ----------------
  S(['come', 'rosalind'], 'nuages', [
    D(1, 'face1', 5, 'Il y a un an, j’ai gardé une étoile dans le rêve d’Isaure. Elle rêvait de toi, tu sais.', en(1)),
    D(0, 'face0', 3, 'C’était vous ? Dans le cocon ?'),
    D(1, 'face1', 6, 'Je t’avais rêvé avant de te voir. Le garçon qui relie au lieu d’écrire. Je savais que tu viendrais le jour où le blanc serait partout.'),
    D(1, 'contre1', 5, 'Je suis réveillée, maintenant. Pour la première fois depuis longtemps. Ça fait bizarre.'),
  ]),
  S(['come', 'lucie'], 'mine', [
    R('titre', 7, 'Cristalbourg. Les cristaux ne chantent plus. Ils sont blancs, comme de la neige sale.', { heros: HF }),
    D(1, 'approche1', 4, 'Lacraie ! Par ici, vite !', en(1)),
    D(0, 'face0', 3, 'Lucie ! Tu n’es pas vidée ?'),
    D(1, 'face1', 5, 'Les spores, ça pousse même dans le Blanc. Mais Aldric… Aldric n’est plus lui-même.'),
    D(1, 'face1', 5, 'Et il n’est pas seul. Un homme enchaîné garde la galerie des miroirs.'),
    D(0, 'contre0', 3, 'Je m’occupe d’Aldric.'),
    D(1, 'contre1', 3, 'Alors je m’occupe des chaînes.'),
  ], { heros: HF }),
  A('lucie', 'hector', 'mine', 240, [
    [0, 'Mes champignons ont besoin de leur montagne !'], '', 'Les chaînes d’Hector claquent dans la galerie.', '', [1, '…'], '', 'Hector lève les deux bras. Toutes les chaînes de la mine se dressent à la fois.', '', { t: 'Prison de Fer.', q: 1, ulti: 1 }, '', [0, 'Même vidé, il se souvient de sa plus grosse attaque…'], '', [0, 'Mes champignons… vous m’entendez ? Alors poussez. Sporée !', { ouvre: 0 }], '', 'Pour la première fois, la galerie se couvre de lumière bleue. Lucie a ouvert son Territoire.', '', [0, 'Même vidé, il frappe fort !'], '',
  ], { gagnant: 0, pv: [2.2, 2.2], ...VN }),
  S(['come', 'lucie'], 'mine', [
    R('large', 6, 'Lucie est assise au milieu de ses champignons. Ils sont tous blancs. Pas un ne brille.', so(1)),
    D(1, 'face1', 5, 'Ils ont été les premiers à s’éteindre. Avant moi. Ils m’ont protégée jusqu’au bout.', so(1)),
    D(0, 'face0', 5, 'Ils repousseront. C’est ce qu’ils font de mieux. C’est toi qui me l’as dit.'),
    D(1, 'face1', 4, 'Tu te souviens de ça ?'),
    D(0, 'face0', 4, 'Je me souviens de tout. C’est pour ça qu’il ne m’a pas encore effacé.'),
    R('contre1', 6, 'Lucie sourit. Sur la paroi, un tout petit champignon bleu s’allume. Puis un deuxième.'),
  ]),
  A('come', 'efface', 'mine', 155, [
    [0, 'Les miroirs… ils sont pleins !'], '', 'Les Effacés sortent des reflets, des dizaines. Les élèves du dojo d’Aldric.', '',
    [0, 'Lucie, les spores !'], '', 'Les spores bleues endorment les rangs. Les cercles de craie font le reste.', '', [0, 'On passe !'], '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.4, 0.8], vide: [false, true], avec: [{ qui: 'lucie', camp: 0, niveau: 1, sbire: false }, ...effaces(6, { pas: 650 })] }),
  S(['come', 'aldric'], 'mine', [
    R('approche1', 5, 'La galerie des miroirs. Dans chaque reflet, une page blanche.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'Un dessin, c’est un reflet sans lumière. Et maintenant, il n’y a plus de lumière.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Tu m’as dit ça la première fois. J’ai rayé ton verre, ce jour-là.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Raye-le encore.', { vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'aldric', 'mine', 190, [
    [1, 'Chaque sort part deux fois.'], '', [0, 'Alors je dessine deux fois plus vite !'], '', 'Les éclats de verre et la craie dorée se croisent dans le noir.', '',
    [0, 'Reviens, Aldric !'], '', [1, 'Je… vois quelque chose.'], '', 'Un miroir se fend. Puis un autre.', '',
  ], { gagnant: 0, heros: HF, pv: [2.6, 2.6], ...VN }),
  S(['come', 'aldric'], 'mine', [
    R('large', 5, 'Les miroirs se fendent. Dans chacun, un reflet de Côme, en couleurs.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 4, 'Ta craie a rayé mon verre. Encore.', so(1)),
    R('face0', 5, 'Troisième page. La signature d’Aldric, nette comme un éclat.', vi(0)),
    D(1, 'face1', 6, 'Écoute-moi. Pernelle est passée par ici il y a deux jours. Elle le traque. Seule.'),
    D(0, 'face0', 3, 'Pernelle ? Elle est folle !'),
    D(1, 'contre1', 5, 'Elle a dit la même chose de toi. Ensuite elle est partie vers Port-Lanterne.'),
  ], { heros: HF }),
  S(['come', 'aldric'], 'jardins', [
    R('large', 6, 'Le jardin du dojo. Les miroirs ont retrouvé leurs reflets. Aldric s’appuie sur l’épaule de Côme.'),
    D(1, 'face1', 5, 'Une minute. Tu te souviens ? Je t’ai dit que tu ne tiendrais pas une minute contre Silas.'),
    D(0, 'face0', 3, 'Je m’en souviens.'),
    D(1, 'face1', 6, 'Contre lui, là-bas, il te faudra plus qu’une minute. Il te faudra tenir aussi longtemps que tout le monde aura besoin de toi.'),
    D(0, 'face0', 3, 'Combien de temps ?'),
    D(1, 'contre1', 4, 'Toujours, Maître des Sceaux. C’est ça, le métier.'),
  ]),
  S(['come', 'gedeon'], 'faille', [
    R('titre', 6, 'En quittant Cristalbourg, Côme repasse par la grande faille.', ca),
    R('approche1', 5, 'Gédéon Limaille. Les yeux blancs. Il arrache le fer de la montagne, encore.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 5, 'Toi encore. Cette fois, tu ne sais même pas pourquoi tu le fais.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Le fer… appartient… au Blanc.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'gedeon', 'faille', 160, [
    [0, 'La dernière fois, j’ai dessiné les étais de la montagne !'], '', 'Les rails tordus sifflent dans la faille.', '', [1, '…'], '',
    [0, 'Cette fois, je dessine la sortie !'], '', 'Le métal retombe, inerte, dans la poussière.', '',
  ], { gagnant: 0, heros: HF, pv: [2.4, 2.4], ...VN }),
  S(['come', 'gedeon'], 'faille', [
    R('large', 5, 'Gédéon s’effondre. Ses yeux retrouvent leur couleur de rouille.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 5, 'Le petit à la craie… Je te dois une montagne, on dirait.', so(1)),
    D(0, 'face0', 4, 'Rends-lui son fer, et on est quittes.'),
  ]),
  // ---------------- Port-Lanterne ----------------
  S(['come', 'gedeon'], 'faille', [
    R('large', 6, 'Gédéon est assis contre un rail tordu. Dans ses mains, une vieille lampe de mineur. Elle est blanche, mais il la serre.', so(1)),
    D(1, 'face1', 5, 'Il m’a tout pris. Même le visage de mon père. Mais pas ça. Je ne la lâchais pas.'),
    R('contre0', 6, 'Côme pose sa craie dorée contre le verre de la lampe. Une flamme. Minuscule. Orange.'),
    D(1, 'face1', 4, 'Sa petite étoile…'),
    D(0, 'face0', 5, 'Garde-la allumée. Quand tout sera blanc, il faudra des gens pour rallumer le reste.'),
    D(1, 'face1', 3, 'J’y serai.'),
  ]),
  S(['come', 'wilhelmine'], 'lanternes', [
    R('ciel', 8, 'Le canal des Mille Lanternes. Toutes les flammes sont blanches et froides.', { heros: HF }),
    R('approche1', 5, 'Une flamme bleue, une seule, résiste au milieu du canal.', en(1)),
    D(1, 'face1', 4, 'L’apprenti aux lanternes de craie. Tu tombes bien.'),
    D(0, 'face0', 4, 'Wilhelmine ! Tes lanternes…'),
    D(1, 'face1', 5, 'Une ombre les éteint. Une femme qui marche dans le Blanc comme chez elle.'),
    D(1, 'contre1', 4, 'Va au port. Fergus a besoin de toi. L’ombre, je la garde pour moi.'),
  ], { heros: HF }),
  A('wilhelmine', 'ombeline', 'lanternes', 256, [
    'La lanterne contre l’ombre.', '', [0, 'Une flamme, même petite, fait toujours une ombre plus petite qu’elle.'], '', [1, '…'], '', 'Ombeline disparaît. Elle surgit dans le dos de Wilhelmine, et l’ombre éclate.', '', { t: 'Nuit Totale.', q: 1, ulti: 1 }, '', [0, 'Tu frappais déjà comme ça, il y a cent ans. Toujours dans le dos.'], '', [0, 'Cent ans que j’attends de savoir le faire. Limbes, ouvrez-vous !', { ouvre: 0 }], '', 'Le canal se rallume, une lanterne après l’autre.', '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.2, 2.2], ...VN }),
  S(['come', 'ombeline'], 'lanternes', [
    R('large', 5, 'Ombeline est assise au bord du canal. Ses yeux sont redevenus noirs. Elle regarde ses mains.', so(1)),
    D(1, 'face1', 5, 'Dans le blanc, il n’y a pas d’ombre. Pour la première fois de ma vie, j’avais peur de ne plus en avoir.'),
    D(0, 'face0', 4, 'Tu m’as gardé la forêt, il y a un an. Personne n’est passé derrière nous.'),
    D(1, 'face1', 4, 'Et toi, tu m’as regardée. Ça, je ne l’ai pas oublié. Même vidée.'),
    R('ciel', 5, 'Sur le canal, le brouillard blanc remonte. Il a des centaines de silhouettes.', { fx: 'secousse' }),
    D(1, 'face1', 4, 'Va, Côme. Cette fois, c’est moi qui te regarde partir. Et je les retiens.'),
  ]),
  A('come', 'efface', 'lanternes', 165, [
    [0, 'Ensemble, alors !'], '', 'La flamme bleue de Wilhelmine, l’ombre d’Ombeline, la craie de Côme. Le canal brûle de trois couleurs.', '',
    'Les lanternes se rallument une à une, et chaque flamme repousse le blanc.', '', [0, 'Il en reste !'], '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.4, 0.8], vide: [false, true], avec: [{ qui: 'wilhelmine', camp: 0, niveau: 1, sbire: false }, { qui: 'ombeline', camp: 0, niveau: 1, sbire: false }, ...effaces(6, { pas: 650 })] }),
  S(['come', 'efface'], 'lanternes', [
    R('titre', 7, 'Freux-les-Marais. Le village de Cyprien. Tout est blanc : les maisons, les barques, le marais.', { vide: [false, true] }),
    R('large', 7, 'Tout, sauf les portes. Sur chaque porte, une lanterne dessinée à la craie. Elles brillent encore. Tordues, têtues.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Les dessins des enfants… Il n’a pas pu les effacer.', { vide: [false, true] }),
    R('contre0', 6, 'Derrière les portes, des enfants. Ils se sont cachés derrière leurs propres dessins. Et le blanc n’a pas pu entrer.', { vide: [false, true] }),
    R('approche1', 5, 'Mais dans les ruelles, les Effacés tournent. Ils attendent que les lanternes s’éteignent.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Elles ne s’éteindront pas.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'efface', 'lanternes', 175, [
    [0, 'Restez derrière vos portes !'], '', 'Côme court de lanterne en lanterne. Chaque trait qu’il repasse brille plus fort.', '',
    'Une petite fille ouvre sa porte. Elle tient une craie. Elle dessine une lanterne de plus, sur le mur d’en face.', '',
    [0, 'Un trait fait avec le cœur… ne s’efface jamais tout à fait !'], '', 'Les Effacés reculent devant la lumière. Puis ils s’arrêtent. Et ils s’assoient.', '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.4, 0.8], vide: [false, true], avec: effaces(7, { pas: 650 }) }),
  S(['come'], 'lanternes', [
    R('large', 6, 'Le jour se lève sur Freux-les-Marais. Les maisons sont toujours blanches. Les portes, non.'),
    R('approche0', 6, 'La petite fille tend à Côme son bout de craie, tout usé. C’est la sienne. Celle qu’il avait laissée l’an dernier.'),
    D(0, 'face0', 5, 'Garde-la. Quand ce sera fini, viens me voir à Brume-Haute. Je t’apprendrai à tenir ta craie comme un oiseau.'),
  ], { bande: 'odile' }),
  S(['come', 'fergus'], 'marche', [
    R('titre', 7, 'Port-Lanterne. La marée monte, blanche. Elle avale les quais, les barques, les noms des bateaux.', { ...ca, heros: HF }),
    R('approche1', 5, 'Fergus est debout dans l’eau. Il n’a pas l’air de la sentir.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'La marée efface tout ce qu’on dessine sur le sable, petit. Tout.', { vide: [false, true] }),
    D(0, 'face0', 5, 'Tu m’as dit ça la première fois. Et mes dessins ont tenu.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Pas cette fois.', { vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'efface', 'marche', 155, [
    [0, 'Les marins… ils sont tous vidés !'], '', 'Les Effacés montent des barques blanches, en silence, comme une marée.', '',
    [0, 'Je n’ai pas le temps de tous les endormir…'], '', 'Les lanternes de craie du canal s’allument une à une, jusqu’au port.', '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.4, 0.8], vide: [false, true], avec: effaces(6, { pas: 650 }) }),
  A('come', 'fergus', 'marche', 190, [
    [1, 'Chaque vague emporte un peu plus.'], '', [0, 'Alors je dessine un peu plus vite que chaque vague !'], '', 'La marée blanche cogne contre les murs de craie.', '',
    [1, 'Petit… ?'], '', [0, 'Je suis là, Fergus. Remonte !'], '', 'L’eau reprend sa couleur, du bleu au vert.', '',
  ], { gagnant: 0, heros: HF, pv: [2.6, 2.6], ...VN }),
  S(['come', 'fergus'], 'marche', [
    R('large', 5, 'La marée redescend. Les noms des bateaux reviennent, lettre par lettre.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 5, 'Tes dessins ont tenu face à la vague. Deux fois, maintenant. Je commence à y croire.', so(1)),
    R('face0', 5, 'Deuxième page. La signature de Fergus, qui sent le sel.', vi(0)),
    D(0, 'face0', 3, 'Et Pernelle ? Tu l’as vue ?'),
    D(1, 'contre1', 5, 'Elle est montée vers Brume-Haute. Elle a dit : « C’est chez nous qu’il ira. »'),
  ], { heros: HF }),
  S(['come', 'fergus'], 'marche', [
    D(1, 'face1', 5, 'Tu m’as encore mouillé le premier. Deux fois en un an. Ça devient une habitude.', so(1)),
    D(0, 'face0', 3, 'Vous n’avez rien perdu ?'),
    D(1, 'face1', 6, 'J’ai perdu le nom de mon premier bateau. Je ne m’en souviens plus. Je l’avais appelé… je ne sais plus.'),
    D(0, 'face0', 4, 'Alors le prochain, appelez-le « Marée basse ».'),
    D(1, 'contre1', 5, 'Ha ! « Marée basse ». Le plus beau nom de bateau du monde. Va, petit. Je te le construis.'),
  ]),
  S(['cyprien', 'silas'], 'marche', [
    R('ciel', 6, 'Mais derrière les quais, une fumée blanche monte du port. Elle étouffe tout ce qu’elle touche.', { vide: [false, true] }),
    R('approche0', 5, 'Un vol de corbeaux descend du ciel. Une cape de plumes.', { ...en(0), vide: [false, true] }),
    D(0, 'face0', 5, 'Freux-les-Marais a des lanternes de craie sur chaque porte. Je dois une dette à Lacraie.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Va, l’artiste ! Je tiens le port.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('cyprien', 'silas', 'marche', 256, [
    'Les corbeaux contre la fumée.', '', [0, 'Mes corbeaux voient à travers n’importe quel brouillard !'], '', [1, '…'], '', [0, 'Tu m’as dit un jour que je n’en aurais jamais. Regarde-moi, Silas ! La Nuée !', { ouvre: 0 }], '', 'Le port retrouve ses couleurs, toit après toit.', '',
    [0, 'Et maintenant, mes corbeaux ont faim. Volée Noire !', { ulti: 0 }], '', 'Six corbeaux fondent sur la fumée. Ils la trouent comme une voile.', '', [1, '…'], '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.2, 2.2], ...VN }),
  // ---------------- Brume-Haute ----------------
  S(['cyprien', 'silas'], 'marche', [
    R('large', 6, 'La fumée blanche se dissipe. Silas est assis sur le quai. Ses yeux sont gris. Ordinaires. Fatigués.', so(1)),
    D(1, 'face1', 4, 'Il m’a rendu ma fumée. Blanche. Je me suis battu contre un enfant…', so(1)),
    D(0, 'face0', 4, 'Je ne suis plus un enfant. Et c’est moi qui ai gagné.'),
    D(1, 'face1', 3, 'Le petit à la craie… Il est passé ?'),
    D(0, 'face0', 3, 'Il est parti vers Brume-Haute.'),
    D(1, 'face1', 6, 'Brume-Haute… Odile. La troisième tasse.'),
    R('contre1', 6, 'Silas se lève. Il chancelle. Il ne se rassoit pas.'),
    D(1, 'face1', 4, 'Rassemble tes corbeaux, gamin. On a une dernière dette à payer.'),
  ], { bande: 'silas' }),
  S(['come', 'theo'], 'toits', [
    R('ciel', 7, 'Sur les toits de Brume-Haute, le vent siffle. Le même air moqueur. Mais plus froid.', { vide: [false, true] }),
    R('approche1', 5, 'Théo Brisevent. Il tient une page blanche du bout des doigts.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Théo ? Même toi ?', { vide: [false, true] }),
    D(1, 'face1', 5, 'Viens la chercher… Sur les toits, le vent pousse toujours du mauvais côté.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'theo', 'toits', 185, [
    [0, 'Cette fois, je n’ai pas besoin d’aller vite.'], '', 'Les tuiles volent, comme la première nuit.', '', [1, 'Trop… lent… l’artiste…'], '', [0, 'Je vise juste, Théo. Comme avant.'], '',
  ], { gagnant: 0, heros: HF, pv: [2.4, 2.4], ...VN }),
  S(['come', 'theo'], 'toits', [
    R('large', 5, 'La bourrasque retombe. Théo cligne des yeux, comme au sortir d’un long rêve.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 4, 'Lacraie ? J’ai encore volé quelque chose, c’est ça ?', so(1)),
    D(0, 'face0', 4, 'Presque. Va dire au village de rester à l’abri.'),
  ]),
  S(['come', 'tobias'], 'village', [
    R('titre', 8, 'Brume-Haute. Le village de Côme. À moitié effacé, comme un dessin sous la pluie.', { ...ca, heros: HF }),
    D(0, 'face0', 4, 'L’atelier… L’atelier de Maîtresse Odile n’est plus là.', ca),
    R('approche1', 5, 'Sur la place, un colosse de granit attend, les bras croisés. Ses yeux sont blancs.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 4, 'Un apprenti, hein ? Voyons si ta craie se casse.', { vide: [false, true] }),
    D(0, 'face0', 5, 'Tu m’as dit exactement ça. Il y a un an. Au même endroit.', { vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'efface', 'village', 165, [
    [0, 'Monsieur Basile… La boulangère…'], '', 'Les villageois de Brume-Haute, vidés, marchent vers Côme. Il les connaît tous.', '',
    [0, 'Je vous endors, juste un peu. Pardon. Pardon.'], '', 'Chaque cercle de craie qu’il trace autour d’eux est plus doux que le précédent.', '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.4, 0.8], vide: [false, true], avec: effaces(6, { pas: 650 }) }),
  A('come', 'tobias', 'village', 190, [
    [1, 'Pierre contre craie.'], '', [0, 'La craie, c’est de la pierre aussi, Tobias !'], '', 'Les menhirs sortent du sol de la place.', '',
    [1, 'Petit… ?'], '', [0, 'Rappelle-toi ! Le chapeau ! Tu m’as dit d’acheter un vrai chapeau !'], '', 'Le granit reprend sa couleur, gris, chaud, vivant.', '',
  ], { gagnant: 0, heros: HF, pv: [2.6, 2.8], ...VN }),
  S(['come', 'tobias'], 'village', [
    R('large', 5, 'Tobias pose un genou dans la poussière. Et éclate de rire, comme la première fois.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 5, 'Tu as fini par l’acheter, ce chapeau. Il te va bien.', so(1)),
    R('face0', 5, 'Première page. La signature de Tobias, lourde comme un rocher.', vi(0)),
    D(0, 'face0', 3, 'Tobias… Où est Maîtresse Odile ?'),
    D(1, 'face1', 5, 'Quand il est arrivé, elle s’est mise devant les enfants. Elle a tracé un cercle autour d’eux. Le plus beau que j’aie vu.', so(1)),
    D(1, 'face1', 4, 'Les enfants sont vivants. Elle… il l’a effacée, petit. Il ne reste rien. Même pas son nom sur la porte.', so(1)),
    R('vertigo0', 6, 'Côme ne dit rien. Il serre si fort la craie dorée qu’elle se fend dans sa main.', so(0)),
    D(0, 'yeux0', 3, 'Où est-il.'),
    D(1, 'face1', 5, 'Reparti vers Ivoire. Mais ton amie aux papiers est restée devant l’atelier. Elle n’est plus elle-même.'),
  ], { heros: HF }),
  S(['come', 'pernelle'], 'village', [
    R('approche1', 6, 'Devant l’atelier effacé, une silhouette. Des grues de papier tombent autour d’elle, blanches et mortes.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Pernelle…', { vide: [false, true] }),
    D(1, 'face1', 4, 'Qui ? Je ne connais personne de ce nom.', { vide: [false, true] }),
    D(0, 'face0', 5, 'Tu devais me battre à la fin du voyage. Tu te souviens ? Les seaux d’eau ?', { vide: [false, true] }),
    D(1, 'face1', 3, 'Une page blanche ne se souvient de rien.', { vide: [false, true] }),
    D(0, 'bas0', 5, 'Alors on va faire ce combat. Celui qu’on s’était promis. Mais pas comme ça.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'pernelle', 'village', 220, [
    [1, 'Le papier se plie. Et revient toujours.'], '', [0, 'C’est toi qui as dit ça ! C’était ta phrase !'], '', 'Les grues blanches contre la craie dorée.', '',
    [0, 'Rappelle-toi la place ! Les confettis ! Le match nul !'], '', [1, 'Le… match nul ?'], '', 'Une grue de papier, une seule, reprend sa couleur.', '',
    [0, 'J’ai gagné aux points, Pernelle !'], '', [1, 'Tu n’as gagné… à rien du tout.'], '',
  ], { gagnant: 0, heros: HF, pv: [3, 3], ...VN }),
  S(['come', 'pernelle'], 'village', [
    R('large', 6, 'Les grues se relèvent. Rouges, bleues, jaunes. Des centaines.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 4, 'Lacraie… Tu as une tête affreuse.', so(1)),
    D(0, 'face0', 4, 'Toi aussi. Tu m’as fait peur.'),
    D(1, 'face1', 5, 'Je voulais l’arrêter seule. Pour te prouver que je pouvais.'),
    D(0, 'face0', 4, 'Tu n’as rien à me prouver. Tu ne l’as jamais eu.'),
    D(1, 'face1', 3, 'Tu n’as pas apporté les seaux.'),
    D(0, 'face0', 3, 'Je savais que j’oubliais un truc.'),
    R('face0', 5, 'Dans le carnet, les quatre pages sont pleines. Il reste la cinquième.', vi(0)),
    D(1, 'face1', 4, 'J’ai vu Odile disparaître, Côme. J’étais là. Je n’ai rien pu faire.'),
    D(1, 'contre1', 5, 'Alors je vais le gommer. Ligne par ligne. Comme il l’a gommée, elle.'),
    D(0, 'face0', 4, '…Oui. Il va payer.'),
    D(1, 'contre1', 4, 'Il attend à Ivoire. Dans son Monde Blanc. On y va ensemble.'),
  ], { heros: HF }),
  S(['odile', 'nihil'], 'village', [
    R('titre', 6, 'Il y a sept jours. Brume-Haute. Pernelle raconte.', { vide: [false, true] }),
    R('approche1', 6, 'L’homme sans couleurs traverse la place. Les maisons blanchissent derrière lui, comme des pages qu’on tourne.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 4, 'Pernelle. Prends le carnet de Côme. Les vieux carnets. Tout. Et va-t’en.', { vide: [false, true] }),
    D(1, 'face1', 5, 'La maîtresse d’Odile. Non… L’apprentie de mon dernier maître. Ta main sent encore son sceau.', { vide: [false, true] }),
    D(0, 'face0', 5, 'Je ne suis l’apprentie de personne, ce soir. Je suis la maîtresse de deux enfants qui ne sont pas encore prêts.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { bande: 'odile', vide: [false, true] }),
  A('odile', 'nihil', 'village', 160, [
    [0, 'Un trait… puis un autre !'], '', 'Odile dessine plus vite que Côme ne l’a jamais vue dessiner. Chaque trait tient une seconde de plus.', '',
    [1, 'Tu gagnes du temps. Pour qui ?'], '', [0, 'Pour celle qui court, derrière moi. Et pour celui qui arrive toujours en retard.'], '',
    'Une seconde. Puis une autre. Pernelle franchit le col avec les carnets.', '', [0, 'Cours, Pernelle ! Ne te retourne pas !'], '',
  ], { gagnant: 1, niveaux: [2, 2], pv: [2.4, 3], ...VN }),
  S(['odile', 'nihil'], 'village', [
    R('large', 6, 'Odile est à genoux. Autour d’elle, l’atelier blanchit. Les murs, les tables, les cent ans de craie.', { ...so(0), vide: [false, true] }),
    D(1, 'face1', 4, 'Tu sais que tu vas t’effacer.', { vide: [false, true] }),
    D(0, 'face0', 6, 'Je sais. Mais ce que j’ai appris aux enfants, tu ne peux pas l’effacer. C’est écrit chez eux, maintenant.', { vide: [false, true] }),
    R('contre0', 7, 'Odile prend sa craie. Elle trace sur le seuil un tout petit cercle. Le dernier. Puis elle ferme les yeux.', { pose: { 0: 'signe' }, vide: [false, true] }),
    R('ciel', 7, 'Quand Nihil est reparti, le cercle était toujours là. Blanc sur blanc. Mais il était là.', { vide: [false, true] }),
  ], { bande: 'odile', vide: [false, true] }),
  S(['come', 'pernelle'], 'village', [
    R('large', 6, 'La nuit. Dans l’atelier effacé, Côme dessine sur la table blanche. Trois tasses. Puis une quatrième. Puis une cinquième.'),
    D(1, 'face1', 3, 'Pour qui, toutes ces tasses ?'),
    D(0, 'face0', 5, 'Odile, Isaure, Silas. Toi. Moi. Et demain, si on revient, il en faudra beaucoup plus.'),
    D(1, 'face1', 4, 'Tu crois qu’on reviendra ?'),
    D(0, 'face0', 4, 'Je crois qu’il faudra faire la vaisselle. Donc oui.'),
    R('contre1', 6, 'Pernelle rit, et pleure, et rit. Puis elle plie, avec ses deux mains, une grue pour chaque tasse.'),
  ], { bande: 'pernelle' }),
  S(['come', 'pernelle'], 'faille', [
    R('ciel', 7, 'Le bord de la faille. En bas, des centaines d’Effacés montent la garde. Tous les vidés des cinq villes.'),
    D(1, 'face1', 5, 'Tu comptais descendre seul ? Tu as toujours été nul en calcul, Lacraie.', en(1)),
    D(0, 'face0', 3, 'Pernelle…'),
    D(1, 'face1', 6, 'Le jour où Odile t’a donné le carnet, je t’ai détesté. Une heure entière.'),
    D(1, 'face1', 6, 'Après, j’ai décidé de te suivre partout. Pour te battre à la fin. Pas avant.'),
    D(0, 'face0', 4, 'Alors promets-moi. À la fin. Pas avant.'),
    D(1, 'contre1', 3, 'Promis. Dos à dos ?'),
    D(0, 'affrontement', 3, 'Dos à dos.'),
  ], { heros: HF }),
  A('come', 'efface', 'faille', 135, [
    [0, 'Pernelle, à ta gauche !'], '', 'Les grues de papier et les traits de craie tournent ensemble, comme une seule danse.', '',
    'Il en sort encore du brouillard blanc. Toujours plus.', '', [0, 'On ne lâche rien !'], '', 'Au fond de la faille, quelque chose ouvre les yeux.', '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 1], pv: [2.6, 0.8], vide: [false, true], avec: [{ qui: 'pernelle', camp: 0, niveau: 2, sbire: false }, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 0, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 0, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 800, vide: true}, {qui: 'efface', camp: 1, niveau: 1, pv: 0.6, attente: 1500, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 2200, vide: true}, {qui: 'efface', camp: 1, niveau: 1, pv: 1, attente: 2900, vide: true}] }),
  // ---------------- Le Monde Blanc ----------------
  S(['come', 'clarisse'], 'faille', [
    R('large', 6, 'Le bord de la faille. Devant eux, une armée blanche monte des profondeurs. Des milliers.', { vide: [false, true] }),
    D(0, 'face0', 3, 'On n’y arrivera jamais. Pas à deux.', { vide: [false, true] }),
    R('ciel', 6, 'Une lumière d’or traverse le ciel. Puis des étoiles. Puis des miroirs, des vagues, des corbeaux, une fumée grise.', { fx: 'flash', vide: [false, true] }),
    D(1, 'approche1', 5, 'Pas à deux, Maître des Sceaux. Tu as regagné cinq pages. Cinq Gardiens. Et tous ceux qu’ils ont amenés.', { ...en(1), vide: [false, true] }),
    R('contre0', 7, 'Clarisse. Isaure. Aldric. Fergus. Silas et ses corbeaux. Derrière eux, tous ceux que Côme a ramenés en chemin.', { vide: [false, true] }),
    D(0, 'face0', 3, 'Alors… ensemble.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'efface', 'faille', 260, [
    [0, 'Tous ensemble !'], '', 'Le soleil d’Ivoire, le ciel de Haute-Étoile, le Palais des Miroirs, la Marée Haute. Contre le Blanc.', '',
    [0, 'Silas, à droite !'], '', 'La fumée grise de Silas enveloppe les Effacés et les endort sans les blesser.', '',
    'Fergus rit à pleins poumons au milieu des vagues. Aldric ne dit rien. Il n’en a pas besoin.', '', [0, 'Il en vient encore !'], '',
    'Isaure fait tomber les étoiles, une à une, et chacune rallume un visage.', '', [0, 'Le chemin est ouvert !'], '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 0], pv: [2.8, 0.9], vide: [false, true], avec: [{ qui: 'clarisse', camp: 0, niveau: 2, sbire: false }, { qui: 'isaure', camp: 0, niveau: 2, sbire: false }, { qui: 'aldric', camp: 0, niveau: 2, sbire: false, attente: 1500 }, { qui: 'fergus', camp: 0, niveau: 2, sbire: false, attente: 1500 }, { qui: 'silas', camp: 0, niveau: 1, sbire: false, attente: 3600 }, ...effaces(10, { pas: 700 })] }),
  S(['come', 'silas'], 'faille', [
    R('large', 5, 'La voie est libre, jusqu’au fond de la faille. Les Gardiens restent en haut, pour tenir.', { vide: [false, true] }),
    D(1, 'face1', 4, 'Va, petit. Nous, on tient le bord.', { vide: [false, true] }),
    D(0, 'face0', 3, 'Silas… Odile…', { vide: [false, true] }),
    D(1, 'face1', 5, 'Je sais. Pernelle m’a raconté. Va lui rendre son cercle. Le dernier qu’elle a tracé.', { vide: [false, true] }),
    D(1, 'contre1', 4, 'Et ne fais pas bouillir l’eau.', { vide: [false, true] }),
  ], { bande: 'silas', vide: [false, true] }),
  S(['come', 'nihil'], 'faille', [
    R('ciel', 8, 'Sous Ivoire, la cité a laissé place à une faille. Au fond, il n’y a rien. Rien du tout.', { heros: HF, vide: [false, true] }),
    R('approche1', 6, 'Aurèle Nihil attend, assis sur le vide, les mains ouvertes.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'Quatre pages. Tu es têtu, apprenti.', { vide: [false, true] }),
    D(0, 'face0', 5, 'J’ai vu ton rêve. Tu étais comme moi. Tu dessinais pour que personne ne manque de rien.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Et le monde a écrit la guerre, la faim, la peur. Avec mes traits.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Une page blanche ne fait de mal à personne.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Une page blanche ne fait de bien à personne non plus.', { vide: [false, true] }),
    D(1, 'yeux1', 3, 'Assez parlé.', { vide: [false, true], fx: 'flash' }),
  ], { heros: HF, vide: [false, true] }),
  A('pernelle', 'nihil', 'faille', 272, [
    [0, 'Lacraie, prépare ton Tableau ! Je gagne du temps !', { ouvre: 0 }], '',
    [0, 'Une main suffit. Ville de Papier… et cette fois, ne te replie pas !'], '',
    'Des rues de papier se déplient autour du Néant. Elles ne se replient pas. Elles ne se replieront plus.', '',
    [1, 'Un Territoire constant… À ton âge.'], '', [0, 'Et ce n’est pas tout ! Mille Grues !', { ulti: 0 }], '', 'Huit grues de papier tranchantes plongent sur le Néant.', '', [1, 'Huit grues. Huit pages blanches de plus.'], '', [0, 'J’ai eu un an pour m’entraîner. Et une seule main, ça oblige à tenir.'], '',
    [1, 'Le papier aussi était blanc, avant.'], '', 'Les grues de papier tourbillonnent autour du Néant.', '',
  ], { gagnant: 1, niveaux: [2, 1], pv: [2, 3], paliers: { pernelle: 3 }, ...VN }),
  S(['come', 'nihil'], 'faille', [
    R('zenith0', 5, 'Les grues de papier retombent, une à une, comme une neige grise.', { vide: [false, true] }),
    D(0, 'yeux0', 5, 'Pernelle… Tu avais promis. À la fin. Pas avant.', { vide: [false, true] }),
    D(0, 'contre0', 4, 'Un trait, puis un autre. Ce que je dessine devient vrai.', { pose: { 0: 'signe' }, vide: [false, true] }),
    D(1, 'face1', 4, 'Et ce que j’efface n’a jamais existé.', { pose: { 1: 'signe' }, vide: [false, true] }),
    R('deux', 5, 'Deux Territoires s’ouvrent. Le Grand Tableau d’abord. Puis, autour de lui, le Monde Blanc.', { fx: 'bataille', vide: [false, true] }),
    D(0, 'face0', 4, 'Le noir du tableau… contre le blanc du néant.', { fx: 'bataille', vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'nihil', 'faille', 320, [
    'Le Grand Tableau s’ouvre. Tout autour, le Monde Blanc attend, comme une marée.', '', [1, 'Ton tableau tient. Pour l’instant.'], '', [0, 'Pas encore !'], '',
    'Puis le Monde Blanc s’étend. Il ronge le tableau noir par les bords.', '', [0, 'Je ne lâche pas !'], '', [1, 'Le Blanc finit toujours par gagner.'], '', [0, 'Pas aujourd’hui !'], '',
    [0, 'Il devrait déjà se refermer… Pourquoi il ne faiblit pas ?'], '', [1, 'Parce qu’il ne se referme pas. Plus depuis mille ans. Un Territoire constant, apprenti.'], '',
    [1, 'Et tu n’as vu que la première page.'], '', [1, 'Éveille-toi, Monde Blanc… La Page Arrachée.', { eveille: 1 }], '',
    'Le blanc se déchire comme une feuille. Derrière, il n’y a même plus de blanc : un envers sans fond, où des pages arrachées tombent vers le haut.',
    { t: 'Les pages fondent sur Côme. Chacune efface un peu de lui.', chute: 0 }, '', [0, 'Qu’est-ce que… c’est que ça…'], '',
    [1, 'Le dernier palier. Un Territoire éveillé. Personne ne l’a atteint depuis moi.'], '', '',
  ], { gagnant: 1, heros: HF, niveaux: [1, 2], pv: [3, 3.4], tient: 25, regles: { jauges: [100, 100], choc: 200 }, ...VN }),
  S(['odile', 'come'], 'faille', [
    R('ciel', 7, 'Tout est blanc. Il n’y a plus de haut, plus de bas, plus de nom. Côme flotte.', { vide: [false, false], fx: 'vide' }),
    R('approche0', 6, 'Quelqu’un est assis dans le blanc. Une vieille femme, avec une tasse.', en(0)),
    D(1, 'face1', 3, 'Maîtresse Odile ?'),
    D(0, 'face0', 5, 'Tu es en retard, Côme. Tu es toujours en retard. Mais tu viens toujours.'),
    D(1, 'face1', 4, 'Je n’y arrive pas. Il efface tout. Même ce que je dessine dans ma tête.'),
    D(0, 'face0', 6, 'Alors arrête de dessiner pour toi. Dessine pour eux. Un trait fait avec le cœur ne s’efface jamais tout à fait.'),
    D(1, 'face1', 3, 'Vous allez revenir ?'),
    D(0, 'face0', 5, 'Non, mon grand. Ce qui est effacé ne revient pas. Mais ce qu’on a appris, si.'),
    R('contre1', 6, 'Elle pose la tasse dans ses mains. Elle est chaude. Puis le blanc se referme.'),
  ], { bande: 'odile' }),
  S(['come', 'clarisse'], 'faille', [
    R('zenith0', 5, 'Côme tombe. Le Monde Blanc recouvre tout. Le carnet glisse de ses mains.', { ...ko(0), heros: HF }),
    R('ciel', 6, 'Alors, au-dessus de la faille, une lumière. Le soleil d’Ivoire, qui revient.', ko(0)),
    D(1, 'bas1', 5, 'Debout, Maître des Sceaux. Tu n’as pas fait tout ce chemin pour t’arrêter à la dernière page.', { ...en(1), ...ko(0) }),
    D(1, 'face1', 6, 'Écoute. Il y a quatre marches. La première, c’est le Sceau : tes sorts. La deuxième, le Territoire : ton monde, quelques secondes.', ko(0)),
    D(1, 'face1', 6, 'La troisième, c’est le Territoire constant : un monde qu’on tient aussi longtemps qu’on respire. Le mien. Celui du démon. Le sien.', ko(0)),
    D(1, 'bas1', 6, 'Et tout en haut, le Territoire éveillé : le même monde, sous une autre forme, avec d’autres pouvoirs. Lui seul y est arrivé.', ko(0)),
    D(0, 'face0', 4, 'Et moi… je suis encore sur la deuxième marche.', ko(0)),
    D(1, 'face1', 4, 'Alors monte. Pas tout seul.', ko(0)),
    R('large', 7, 'Derrière elle, les voix des Gardiens. Tobias, Fergus, Aldric, Isaure. Et Lucie, Cyprien, Wilhelmine.', ko(0)),
    R('face0', 6, 'Les cinq Gardiens lui lancent chacun un bâton de craie. Gris, bleu, transparent, argenté. Et le dernier, doré.', so(0)),
    D(0, 'face0', 4, 'Cinq villes. Cinq couleurs. Un seul trait.', { heros: HX }),
    D(0, 'tour0', 5, 'Grand Tableau… complet !', { fx: 'territoire0', pose: { 0: 'signe' }, heros: HX }),
    D(0, 'face0', 4, 'Il ne se refermera plus. Plus jamais.', { fx: 'territoire0', heros: HX }),
  ], { heros: HF }),
  S(['come', 'pernelle'], 'faille', [
    R('large', 6, 'Dans le blanc, Côme tombe. Il ne sait plus depuis combien de temps.', { vide: [false, false], fx: 'vide' }),
    R('approche1', 5, 'Une main l’attrape. Une main à deux doigts.', { vide: [false, false] }),
    D(1, 'face1', 4, 'Tu croyais que j’allais te laisser y aller seul ? Encore ?', { vide: [false, false] }),
    D(0, 'face0', 4, 'Pernelle… Comment tu…', { vide: [false, false] }),
    D(1, 'face1', 6, 'Une grue de papier. Pliée d’une main. Elle a suivi ton trait de craie jusqu’ici. Elle sait toujours où tu es.', { vide: [false, false] }),
    D(1, 'contre1', 5, 'Je ne peux pas me battre ici. Mais je peux te tenir. Alors je te tiens.', { vide: [false, false] }),
    D(0, 'face0', 3, '…Merci.', { vide: [false, false] }),
    R('ciel', 6, 'Autour d’eux, des centaines de grues de papier. Chacune porte un nom, écrit à la main. Les noms des gens de Brume-Haute.', { vide: [false, false] }),
    D(1, 'face1', 4, 'Ils t’attendent tous. Va le chercher, ton Aurèle.', { vide: [false, false] }),
  ], { bande: 'pernelle', vide: [false, false] }),
  S(['come', 'nihil'], 'faille', [
    R('large', 6, 'Côme se relève, une tasse invisible entre les mains. En face, l’homme sans couleurs attend.', { vide: [false, true] }),
    D(1, 'face1', 4, 'Tu reviens encore. Tu ne te lasses jamais ?', { vide: [false, true] }),
    D(0, 'face0', 3, 'Aurèle.', { vide: [false, true] }),
    R('contre1', 6, 'L’homme sans couleurs ne bouge plus. Le Monde Blanc, autour d’eux, tremble.', { vide: [false, true] }),
    D(1, 'face1', 4, 'Qu’est-ce que tu as dit ?', { vide: [false, true] }),
    D(0, 'face0', 6, 'Aurèle. C’est ton nom. Le copiste de la bibliothèque. Rosalind me l’a montré. Personne ne te l’a dit depuis mille ans.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Tais-toi… Un nom, ça s’efface… Tout s’efface…', { vide: [false, true], fx: 'vide' }),
    D(0, 'face0', 4, 'Pas celui-là. Je viens de l’écrire. Avec le cœur.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'nihil', 'faille', 360, [
    [0, 'Grand Tableau… complet !', { ouvre: 0 }], '', 'Le Tableau complet. La pluie de craie redouble.', '',
    [1, 'Ces couleurs… je les avais oubliées.'], '', [0, 'Tu ne les as pas oubliées. Tu as eu peur de les revoir !'], '',
    [1, 'Alors je vais les arracher. Une par une. La Page Arrachée !', { ouvre: 1 }], '',
    'Deux mondes se heurtent au fond de la faille : un tableau noir qui ne se referme plus, et l’envers du Monde Blanc.', '',
    { t: 'Nihil frappe. Côme roule dans la poussière blanche.', chute: 0 }, [1, 'Ta maîtresse aussi est tombée comme ça. Sans un bruit.'],
    [0, 'Ne parle pas d’elle… NE PARLE PAS D’ELLE !', { eveil: 0 }], 'La craie de Côme brûle. Ses yeux aussi.', '',
    [0, 'Ce n’est plus un tableau… C’est un monde qui respire. Éveille-toi… Tableau Vivant !', { eveille: 0 }], '',
    'Les dessins sortent de l’ardoise. Les grues de Pernelle, les loups de craie, les étoiles d’Isaure. Ils courent, ils volent, ils vivent. En cinq couleurs.', '',
    [1, 'Un éveil… Toi aussi ?', { perce: 0 }], '',
    'Chaque trait rend un peu de couleur à la faille.', '', [1, 'Arrête… Page Blanche !', { ulti: 1 }], '', [0, 'Le Dernier Trait !', { ulti: 0 }], '', 'Le monde retient son souffle.', '', '',
  ], { gagnant: 0, heros: HX, niveaux: [2, 1], pv: [3, 3], regles: { jauges: [100, 0] }, bataille: true, eveilles: [1], ...VN }),
  S(['come', 'nihil'], 'faille', [
    R('large', 6, 'Le Monde Blanc se fend, comme une coquille. Derrière, il y a des couleurs.', { fx: 'fissure', heros: HX, ...so(1), vide: [false, true] }),
    D(1, 'face1', 4, 'Alors efface-moi. C’est ton tour.', { ...so(1), vide: [false, true] }),
    R('large', 5, 'Côme lève sa craie. Pour Odile. Pour les cinq villes. Son bras tremble.', { ...so(1), vide: [false, true], pose: { 0: 'signe', 1: 'sonne' } }),
    D(0, 'face0', 5, 'Je suis venu jusqu’ici pour te faire payer. J’y pense depuis Brume-Haute. À chaque combat.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Je sais. C’est comme ça que j’ai commencé, moi aussi. En voulant réparer une seule chose, très fort.', { ...so(1), vide: [false, true] }),
    R('face0', 6, 'Dans sa tête, une dernière fois, la voix d’Odile : « Un trait fait avec le cœur ne s’efface jamais tout à fait. »', { vide: [false, true] }),
    D(0, 'yeux0', 3, 'Non.', { vide: [false, true] }),
    R('approche0', 6, 'Côme ouvre le carnet. Cinq pages signées. Et derrière, une sixième. Qui n’était pas là avant.', { vide: [false, true] }),
    D(0, 'face0', 5, 'La sixième page. Je l’ai dessinée pour toi.', { vide: [false, true] }),
    D(0, 'face0', 6, 'Tout ce qu’on écrit a ses ombres. Alors on écrit aussi les lanternes. Les étais. Les seaux d’eau.', { vide: [false, true] }),
    R('face1', 6, 'Aurèle Nihil regarde la page longtemps. Puis il prend la craie. Ses yeux reprennent une couleur : un gris très doux.', { fx: 'flash' }),
    D(1, 'face1', 4, 'Un trait. Puis un autre.'),
    D(1, 'contre1', 4, 'J’avais oublié que ça commençait comme ça.'),
  ], { heros: HX }),
  // ---------------- Épilogue ----------------
  S(['come', 'pernelle'], 'village', [
    R('titre', 8, 'Brume-Haute, au printemps. L’atelier de Maîtresse Odile a été redessiné. Il est un peu de travers.', { heros: HX }),
    R('large', 7, 'Odile n’est pas revenue. Ce qui est effacé ne revient pas. Mais sur le seuil, quelqu’un a tracé un cercle. Le plus beau du village.'),
    D(0, 'face0', 5, 'Tous les matins, j’en refais un. Pour qu’elle ait toujours un endroit où rentrer.'),
    D(1, 'approche1', 4, 'Lacraie. Les seaux.', en(1)),
    D(0, 'face0', 4, 'J’ai sauvé le monde, Pernelle.'),
    D(1, 'face1', 4, 'Et moi, je t’ai sauvé deux fois. Les seaux.'),
    D(0, 'face0', 4, 'Un dernier combat. Celui qu’on s’était promis. Le perdant porte les seaux.'),
    D(1, 'contre1', 3, 'Enfin une bonne idée.'),
  ], { heros: HX }),
  S(['silas', 'isaure'], 'observatoire', [
    R('titre', 7, 'Haute-Étoile. Les tasses ont été recollées. On voit les fêlures. Silas dit que c’est plus joli comme ça.'),
    D(1, 'face1', 4, 'Ton thé est presque buvable, Silas.'),
    D(0, 'face0', 4, 'L’eau ne bout pas. J’ai mis vingt et un ans à comprendre.'),
    R('ciel', 6, 'Sur la table, il y a trois tasses. La troisième reste pleine. Tous les soirs, ils la remplissent quand même.'),
  ], { bande: 'odile' }),
  S(['gedeon', 'lucie'], 'mine', [
    R('large', 6, 'Sous la montagne, la mine de Gédéon a rouvert. Les champignons de Lucie éclairent les galeries.'),
    D(0, 'face0', 4, 'Plus personne ne descend sans lampe. Plus jamais.'),
    D(1, 'face1', 4, 'Et plus personne n’arrache mes champignons.'),
    D(0, 'face0', 3, 'Ça, je ne promets rien.'),
  ]),
  S(['ombeline', 'wilhelmine'], 'lanternes', [
    R('ciel', 6, 'Sur le canal, la nuit, deux gardiennes. L’une allume les lanternes. L’autre veille sur l’ombre entre elles.'),
    D(1, 'face1', 4, 'Tu sais que tu fais peur aux bateliers ?'),
    D(0, 'face0', 4, 'Je sais. Mais ils me saluent, maintenant. Ils me regardent.'),
  ]),
  S(['theo', 'cyprien'], 'toits', [
    R('large', 6, 'Sur les toits de Brume-Haute, un garçon à plumes et un voleur de vent jouent aux cartes. Ils trichent tous les deux.'),
    D(0, 'face0', 4, 'Ma sœur veut devenir sorcière de la craie. À cause de lui. Elle dessine sur les vaches.'),
    D(1, 'face1', 4, 'Chez moi aussi. C’est une épidémie.'),
  ]),
  S(['come', 'clarisse'], 'citadelle', [
    R('titre', 7, 'Ivoire. La cité a retrouvé ses couleurs. Les fresques ont été repeintes, un peu différentes. Par des enfants.'),
    D(1, 'face1', 5, 'Ta cinquième page s’est remplie toute seule, cette nuit-là. Ma signature est revenue quand ses yeux ont changé de couleur.'),
    D(0, 'face0', 4, 'Et la sixième ? Celle que j’ai dessinée pour lui ?'),
    D(1, 'contre1', 5, 'Celle-là, personne ne la signe. Elle est à lui. C’est la seule chose qu’il ait jamais eue.'),
  ]),
  A('come', 'pernelle', 'village', 145, [
    [1, 'Cette fois, pas de match nul !'], '', [0, 'Cette fois, je gagne aux points ET pour de vrai !'], '', 'Sur le seuil de l’atelier, le cercle de craie brille un peu plus fort.', '',
  ], { gagnant: 'nul', heros: HX, pv: [2.2, 2.2] }),
  S(['come', 'pernelle'], 'village', [
    R('large', 6, 'Le soir tombe sur Brume-Haute. Deux anciens apprentis portent chacun un seau. Personne n’a gagné.', { heros: HX, pose: { 0: 'victoire', 1: 'victoire' } }),
    R('ciel', 7, 'Quelque part, un homme aux yeux gris dessine une rivière. Une petite. Prudemment.'),
    R('titre', 8, 'FIN'),
    R('ciel', 6, 'SCEAU — La Nuit sans Craie. Une histoire inventée pour INSERT COIN.'),
    R('large', 6, 'Avec Côme Lacraie, Pernelle Origami, Aurèle Nihil et Clarisse Midi.'),
    R('ciel', 6, 'Et Isaure, Aldric, Fergus, Tobias, Rosalind, Lucie, Wilhelmine, Cyprien.'),
    R('large', 6, 'Les Carnets de Côme continuent : un nouvel épisode chaque mercredi et chaque samedi, dans le Cinéma.'),
  ], { heros: HX }),
]);

FILM_SCENES.push(generique('La Nuit sans Craie', 'Un film des Carnets de Côme', FILM_SCENES, null, { acteurs: ['come', 'pernelle'], duree: 30 }));
FILM_SCENES.push(S(['come', 'pernelle'], 'village', [
  R('titre', 7, 'Brume-Haute. Un an plus tard. Quelqu’un frappe à la porte de l’atelier.', { heros: HX }),
  R('large', 6, 'Sur le seuil, une petite fille de Freux-les-Marais. Elle tient un bout de craie tout usé.', { heros: HX }),
  D(1, 'face1', 4, 'Côme ! Il y a une apprentie pour toi. Elle dit que tu lui as promis.'),
  D(0, 'face0', 4, 'Je lui ai promis. Entre.', { heros: HX }),
  R('approche0', 7, 'Il s’accroupit devant elle. Il prend sa petite main, et la craie dedans.', { heros: HX }),
  D(0, 'face0', 6, 'Tiens ta craie comme un oiseau. Trop fort, tu l’étouffes. Trop doucement, il s’envole.', { heros: HX }),
  R('ciel', 8, 'Elle trace un trait. Puis un autre. La craie ne casse pas. Et quelque part, une vieille femme sourit.', { heros: HX }),
], { bande: 'odile', heros: HX }));
export const FILM = { id: 'film', titre: 'La Nuit sans Craie', date: FILM_FINAL, petit: 'SCEAU · le film final', resume: 'Le film final, à voir après la saison 2 : il clôt la saga. Un an après le Voyage, le Néant efface le monde, page après page. Côme doit regagner ses cinq signatures, à l’envers, et écrire la dernière sur celui qui a tracé le tout premier sceau.', scenes: FILM_SCENES };

/* ---------------- La durée ---------------- */
/** Durée d'un plan (s) : au moins d, et le temps d'écrire le texte (40 lettres/s) + 0,6 s. */
export const dureePlan = (p) => Math.max(p.d, (p.t?.length || 0) / 40 + 0.6);
/** Durée d'une œuvre (s), fondus compris. */
export const dureeDe = (scenes) => scenes.reduce((s, sc) => s + 0.5 + sc.plans.reduce((a, p) => a + dureePlan(p), 0), 0);
/** Avancée (0 à 1) d'après la scène, le plan et le temps du plan. */
export function avancee(scenes, iScene, iPlan, tp) {
  let fait = 0;
  for (let i = 0; i < iScene && i < scenes.length; i++) fait += 0.5 + scenes[i].plans.reduce((a, p) => a + dureePlan(p), 0);
  const sc = scenes[iScene];
  if (sc) for (let j = 0; j < iPlan && j < sc.plans.length; j++) fait += dureePlan(sc.plans[j]);
  if (sc?.plans[iPlan]) fait += Math.min(tp, dureePlan(sc.plans[iPlan]));
  return fait / dureeDe(scenes);
}

/* ================================================================== */
/* Le film 1 : Le Pacte de Fumée (entre la saison 1 et la saison 2)    */
/* ================================================================== */
// Les Cendreux : les Brumeux sans maître, rallumés par une page blanche (même corps, yeux vides).
const cendreux = (n, { pas = 600, debut = 0, pv = 0.7 } = {}) => Array.from({ length: n }, (_, i) => ({ qui: 'brumeux', camp: 1, niveau: i === n - 1 ? 1 : 0, pv: i === n - 1 ? 1 : pv, attente: debut + Math.floor(i / 2) * pas, vide: true }));
const FILM1_SCENES = avec(H5, [
  // ---------------- Prologue ----------------
  S(['chefbrume'], 'caldeira', [
    R('ciel', 7, 'Trois jours après la chute de Silas Fumerolle. Le Cratère des Cendres, au bout du monde.'),
    R('large', 7, 'Les Brumeux n’ont plus de maître. Sans sa fumée, ils s’effilochent. Un bras. Un masque. Un souffle.', en(0)),
    D(0, 'face0', 5, 'Nous étions sa fumée. Sans lui, nous nous effaçons.'),
    D(0, 'bas0', 4, 'Je ne veux pas m’effacer.'),
  ]),
  S(['chefbrume', 'brumeux'], 'caldeira', [
    R('approche1', 5, 'À ses pieds, un Brumeux tout jeune. Il n’a déjà plus de jambes. Juste de la brume.', en(1)),
    D(1, 'face1', 4, 'Capitaine… Je ne sens plus rien…'),
    D(0, 'face0', 4, 'Tiens bon. Le maître reviendra. Il revient toujours.'),
    D(1, 'face1', 4, 'Il ne reviendra pas. Il a perdu. Je l’ai vu.'),
    R('contre0', 7, 'Le jeune Brumeux s’efface entre ses bras. Il ne reste que son masque. Le Capitaine le serre contre lui, longtemps.'),
  ]),
  S(['chefbrume', 'nihil'], 'caldeira', [
    R('approche1', 6, 'Au bord du cratère, un homme. Ses yeux n’ont pas de couleur. Il tient une feuille de papier.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'Une page blanche. Écris ton nom dessus. Tu n’auras plus jamais besoin de maître.', { vide: [false, true] }),
    D(0, 'face0', 3, 'Qui êtes-vous ?', { vide: [false, true] }),
    D(1, 'face1', 4, 'Quelqu’un qui aime les pages blanches.', { vide: [false, true] }),
    R('contre0', 6, 'Le Capitaine prend la page. Ses yeux deviennent blancs. Et la fumée revient, plus froide qu’avant.', { vide: [true, true], fx: 'vide' }),
    R('ciel', 5, 'Quand il relève la tête, l’homme sans couleurs n’est plus là.', { vide: [true, false], pose: { 1: 'cache' } }),
  ], { bande: 'silas' }),
  S(['odile', 'come'], 'village', [
    R('large', 6, 'Brume-Haute, dix jours après la chute de Silas. Le village sent encore un peu la fumée.'),
    D(0, 'face0', 4, 'Tu passes par Haute-Étoile, n’est-ce pas ? Pour la quatrième page.', en(0)),
    D(1, 'face1', 2, 'Oui.'),
    R('approche0', 5, 'Odile sort une lettre de sa manche. Pliée en quatre. Fermée d’un petit cercle de craie.'),
    D(0, 'face0', 5, 'Pour Silas. Il est chez Isaure. Il n’a nulle part ailleurs où aller. Il n’a jamais eu nulle part ailleurs.'),
    D(1, 'face1', 4, 'Vous lui écrivez ? Après tout ce qu’il a fait ?'),
    D(0, 'face0', 3, 'Surtout après.'),
    D(1, 'face1', 3, 'Qu’est-ce qu’il y a dedans ?'),
    D(0, 'contre0', 5, 'Ce que je n’ai pas su lui dire il y a vingt ans. Et une recette de thé.'),
  ], { bande: 'odile' }),
  S(['come', 'pernelle'], 'village', [
    R('large', 5, 'Au puits, Pernelle plie une grue. Une main, un genou, les dents. La grue tombe en morceaux.'),
    D(1, 'face1', 4, 'Quatre cent douze. Ne dis rien.'),
    D(0, 'face0', 4, 'Je ne disais rien. Je regardais. Elle était presque bien, celle-là.'),
    D(1, 'face1', 5, 'Va chercher ta page, Lacraie. Si quelqu’un te vole quelque chose en route, je le rattraperai. Comme d’habitude.'),
  ], { bande: 'pernelle' }),
  S(['come'], 'observatoire', [
    R('titre', 9, 'SCEAU — LE PACTE DE FUMÉE'),
    R('large', 7, 'Haute-Étoile. Deux semaines après la chute de Silas.'),
    D(0, 'approche0', 5, 'Trois pages. Il en reste deux. Isaure d’abord.', en(0)),
    D(0, 'face0', 5, 'Et après, Ivoire. La Grande Gardienne que personne n’a jamais battue.'),
    R('contre0', 5, 'Côme Lacraie, apprenti. Trois signatures, un astrolabe, et toujours pas de vrai chapeau.'),
  ]),
  // ---------------- Acte 1 : l'observatoire ----------------
  S(['come', 'isaure'], 'observatoire', [
    D(1, 'approche1', 4, 'Te voilà. Tu tombes bien : j’ai un invité. Et il ne sait pas faire le thé.', en(1)),
    D(0, 'face0', 3, 'Un invité ?'),
    D(1, 'face1', 5, 'Il est arrivé il y a dix jours. À pied. Sans un mot. Il a pris un balai, et il balaie.'),
    D(1, 'contre1', 4, 'Il balaie la poussière d’étoiles. Toute la journée.'),
  ]),
  S(['come', 'silas'], 'observatoire', [
    R('approche1', 6, 'Sous la coupole, un homme balaie. Ses manches sont propres. Pas un fil de fumée.', en(1)),
    D(0, 'yeux0', 3, 'Toi.'),
    D(1, 'face1', 4, 'L’apprenti. Tu as grandi, en deux semaines.'),
    D(0, 'face0', 5, 'Pernelle ne sent toujours pas ses doigts. Tu le savais, ça ? Elle ne peut plus plier.'),
    D(1, 'face1', 3, 'Je le savais.'),
    D(0, 'face0', 3, 'Et c’est tout ?'),
    R('contre1', 6, 'Silas pose le balai. Il regarde ses mains. Longtemps. Comme s’il ne les avait jamais vues.'),
    D(1, 'face1', 5, 'Je suis désolé. C’est la première fois que je le dis depuis vingt ans. Ça ne répare rien.'),
    D(0, 'face0', 3, 'Non. Ça ne répare rien.'),
    R('dos0', 5, 'Côme sort de la coupole. Il ne se retourne pas.'),
  ], { bande: 'silas' }),
  S(['come', 'isaure'], 'observatoire', [
    R('large', 5, 'L’après-midi. Isaure attend Côme au milieu de la coupole ouverte.'),
    D(1, 'face1', 5, 'Tu veux ta quatrième page ? Montre-moi ton ciel. Le vrai. Pas celui que tu as dessiné contre Ombeline.'),
    D(0, 'face0', 3, 'Contre vous ? Maintenant ?'),
    D(1, 'face1', 4, 'Un ciel, ça s’ouvre quand on a le temps, petit ? Je croyais qu’Aldric t’avait appris ça.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'isaure', 'observatoire', 110, [
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Les étoiles de Côme s’allument. Puis, au-dessus d’elles, d’autres étoiles. Plus hautes. Plus vieilles.', '',
    [1, 'Ton ciel est beau. Le mien est plus grand.'], '', 'La Voûte d’Isaure s’étend et recouvre le Tableau, doucement, comme une couverture.', '',
    [0, 'Je ne vois plus le haut…'], '',
  ], { gagnant: 1, heros: H5, niveaux: [2, 2], pv: [2.4, 2.8], tient: 8, regles: { jauges: [100, 100], choc: 60 } }),
  S(['come', 'isaure'], 'observatoire', [
    R('zenith0', 5, 'Côme est allongé sur le dos, au milieu de la coupole. Il regarde le vrai ciel.', so(0)),
    D(1, 'face1', 5, 'Pas encore, Côme. Tu as relié des étoiles. Il te reste à comprendre ce qui les tient.'),
    D(0, 'face0', 3, 'Les traits.'),
    D(1, 'face1', 4, 'Tu le dis. Tu ne le sais pas encore.'),
  ]),
  S(['isaure', 'silas'], 'observatoire', [
    R('titre', 6, 'Il y a vingt-deux ans. Sur le toit de l’atelier de Brume-Haute, trois apprentis regardaient le ciel.'),
    D(0, 'face0', 4, 'Celle-là, c’est la mienne. La plus brillante.'),
    D(1, 'face1', 5, 'Tu dis ça de toutes. Odile, réveille-toi, Isaure a encore volé une étoile.'),
    R('large', 5, 'Entre eux, une troisième apprentie dort, la craie à la main. Elle sourit en dormant.'),
    D(0, 'face0', 4, 'Silas. Promets-moi qu’on restera trois. Quoi qu’il arrive.'),
    D(1, 'face1', 3, 'Promis. Toujours trois.'),
    R('ciel', 6, 'Deux ans plus tard, le maître choisissait Odile. Et Silas partait dans la nuit.'),
  ], { bande: 'odile' }),
  S(['come', 'isaure'], 'observatoire', [
    R('ciel', 6, 'La nuit. Sur la terrasse, Côme regarde les étoiles. Isaure s’assoit à côté de lui.'),
    D(1, 'face1', 5, 'Tu as le droit d’être en colère. Moi aussi, je l’ai été. Vingt ans.'),
    D(0, 'face0', 4, 'Et maintenant, vous lui faites du thé.'),
    D(1, 'face1', 6, 'Il fait du thé affreux. Mais il vient le boire avec moi, tous les soirs, en regardant le ciel. Comme avant.'),
    D(1, 'contre1', 5, 'Ta constellation, tu sais ce qui la tient ? Pas les étoiles. Les traits entre elles.'),
    R('ciel', 5, 'Une étoile s’éteint. Puis dix. Le ciel se couvre d’une fumée blanche.', { fx: 'secousse' }),
  ]),
  S(['isaure', 'chefbrume'], 'observatoire', [
    R('large', 5, 'Ils sortent de la fumée par dizaines. Des masques. Et derrière les masques, des yeux tout blancs.', { ...ca, vide: [false, true] }),
    D(1, 'approche1', 4, 'Bonsoir, l’Astre. Nous venons chercher le maître.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 4, 'Le maître, comme tu dis, balaie mon observatoire. Il est occupé.', { vide: [false, true] }),
    D(1, 'face1', 4, 'Alors nous prendrons quelque chose qui compte pour lui.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ]),
  A('isaure', 'chefbrume', 'observatoire', 150, [
    [0, 'Pluie d’étoiles !'], '', 'Les météores d’Isaure tombent sur la colline. Mais chaque étoile qui touche le Capitaine… disparaît.', '',
    [1, 'Une page blanche boit tout ce qu’on écrit dessus.'], '', [0, 'Mes étoiles… Il les efface ?'], '',
    'Côme arrive en courant, la craie à la main. Trop tard.', '', [1, 'Dors, l’Astre.'], '',
  ], { gagnant: 1, niveaux: [2, 2], pv: [2.4, 3], ...VN }),
  S(['come', 'chefbrume'], 'observatoire', [
    R('zenith0', 5, 'Isaure tombe. La fumée blanche l’enroule comme un cocon.', { vide: [false, true] }),
    D(0, 'face0', 3, 'Lâche-la !', { vide: [false, true] }),
    D(1, 'face1', 4, 'L’apprenti d’Odile. Même pas besoin de toi. Mais puisque tu insistes.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ]),
  A('come', 'chefbrume', 'observatoire', 80, [
    [0, 'Flèche de craie !'], '', 'La flèche touche le Capitaine. La craie s’efface dans sa poitrine, comme de l’eau dans le sable.', '',
    [1, 'Tu écris. J’efface. Tu ne gagneras jamais à ce jeu-là.'], '', [0, 'Il absorbe tout…'], '',
  ], { gagnant: 1, heros: H5, niveaux: [2, 2], pv: [2.2, 3], intouchable: 1, ...VN }),
  S(['silas', 'chefbrume'], 'observatoire', [
    R('large', 5, 'Côme est à terre. Silas sort de la coupole, un balai à la main. Rien d’autre.', { ...ko(0), vide: [false, true] }),
    D(1, 'face1', 4, 'Maître. Vous avez vieilli, sans votre fumée.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Qu’est-ce qu’on t’a fait ? Tes yeux…', { vide: [false, true] }),
    D(1, 'face1', 6, 'On m’a donné ce que vous ne m’avez jamais donné. Ma propre page. Maintenant, je veux le reste : votre fumée. Toute.', { vide: [false, true] }),
    D(1, 'face1', 6, 'Au Cratère des Cendres. Dans trois jours. Apportez-la, ou l’Astre ne se réveillera plus.', { vide: [false, true] }),
    R('ciel', 6, 'La fumée blanche se retire. Elle emporte Isaure dans son cocon.', { vide: [false, true] }),
  ], { bande: 'silas' }),
  // ---------------- Le pacte ----------------
  S(['come', 'silas'], 'observatoire', [
    R('titre', 6, 'L’aube. La coupole est vide. Le thé d’Isaure refroidit sur la table.'),
    D(0, 'face0', 4, 'Ta fumée. Où est-elle ?'),
    D(1, 'face1', 6, 'Dans ton cercle. Le Grand Cercle que tu as tracé autour de moi, à Brume-Haute. Elle n’en est jamais sortie.'),
    D(1, 'face1', 4, 'Tant que ton cercle tient, je ne suis qu’un vieil homme avec un balai.'),
    D(0, 'face0', 3, 'Alors il tiendra.'),
    D(1, 'face1', 5, 'Seul, tu ne le battras pas. Tu l’as vu : il efface ce que tu écris.'),
    D(0, 'face0', 5, 'Et je devrais te rendre ta fumée ? Celle qui a pris la main de Pernelle ?'),
    D(1, 'face1', 5, 'Non. Dessine-moi un cercle plus petit. Juste assez grand pour qu’elle ne touche que lui.'),
    R('contre0', 6, 'Côme regarde ses mains. La craie. Le carnet. Trois pages. Il pense à Isaure dans son cocon. Il pense à Pernelle.'),
    D(0, 'face0', 5, 'Si tu touches à quelqu’un d’autre, un seul, je referme tout. Pour toujours.'),
    D(1, 'face1', 3, 'Marché conclu.'),
    R('approche0', 5, 'Côme sort la lettre d’Odile. Il la pose sur la table, à côté du thé froid.'),
    D(0, 'face0', 3, 'C’est d’Odile. Pour toi.'),
    D(1, 'face1', 5, 'Pas maintenant. Si je l’ouvre maintenant, je ne pourrai plus me battre.'),
    R('large', 7, 'Ils ne se serrent pas la main. Mais Côme trace, autour du poignet de Silas, un tout petit cercle de craie.', { pose: { 0: 'signe' } }),
  ], { bande: 'silas' }),
  // ---------------- Acte 2 : la route ----------------
  S(['come', 'cyprien'], 'lucioles', [
    R('ciel', 6, 'La Forêt des Lucioles. Le chemin le plus court vers le Cratère.'),
    R('approche1', 5, 'Un corbeau se pose sur l’épaule de Côme. Puis un garçon à plumes descend d’un arbre.', en(1)),
    D(1, 'face1', 4, 'Mes corbeaux ont vu la fumée blanche passer cette nuit. Ils ont eu peur. Mes corbeaux n’ont jamais peur.'),
    D(1, 'face1', 4, 'Alors j’ai prévenu quelqu’un.'),
    D(0, 'face0', 3, 'Qui ?'),
    R('large', 6, 'Une nuée de grues de papier sort du sous-bois. Elles sont tordues, mal pliées. Elles volent quand même.'),
  ]),
  S(['pernelle', 'silas'], 'lucioles', [
    D(0, 'approche0', 4, 'Lacraie. Tu as oublié de m’attendre. Encore.', en(0)),
    R('approche1', 5, 'Puis elle voit l’homme derrière Côme. Sa main grise se serre.', en(1)),
    D(0, 'face0', 3, 'Lui.'),
    D(1, 'face1', 3, 'Pernelle.'),
    D(0, 'face0', 5, 'Tu sais combien de grues j’ai ratées, ces deux semaines ? Quatre cent douze. Je les ai comptées.'),
    D(1, 'face1', 4, 'Je n’ai rien à dire qui t’aiderait.'),
    D(0, 'face0', 5, 'Alors ne dis rien. Marche devant. Que je puisse te voir.'),
  ], { bande: 'pernelle' }),
  A('come', 'brumeux', 'lucioles', 160, [
    [0, 'Embuscade !'], '', 'Les Cendreux sortent des troncs, des racines, de la lumière même des lucioles.', '',
    [1, 'L’apprenti… effacez l’apprenti…'], '', 'Pernelle plie d’une main, un genou à terre. Ses grues tordues tranchent quand même.', '',
    [0, 'Silas, derrière toi !'], '', 'Silas se bat avec son balai. Sans fumée. Il prend un coup qui était pour Pernelle.', '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 0], pv: [2.4, 0.9], avec: [{ qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, { qui: 'cyprien', camp: 0, niveau: 1, sbire: false }, ...cendreux(6, { pas: 650 })], vide: [false, true] }),
  S(['pernelle', 'silas'], 'lucioles', [
    R('large', 5, 'Les Cendreux se dissipent. Silas est assis contre un arbre. Il saigne à l’épaule.', so(1)),
    D(0, 'face0', 4, 'Pourquoi tu as fait ça ? Ce coup était pour moi.'),
    D(1, 'face1', 4, 'Justement.'),
    R('contre0', 6, 'Pernelle le regarde longtemps. Puis, de sa bonne main, elle déchire un pan de sa manche et lui bande l’épaule. Mal. Mais elle le fait.'),
    D(0, 'face0', 4, 'Ça ne veut pas dire que je te pardonne.'),
    D(1, 'face1', 3, 'Je sais.'),
  ], { bande: 'pernelle' }),
  S(['come', 'pernelle'], 'lucioles', [
    R('ciel', 7, 'La nuit, autour d’un feu. Les lucioles tournent au-dessus d’eux. Silas dort, ou fait semblant.'),
    D(1, 'face1', 5, 'Tu lui as rendu sa fumée. Un petit peu. Je l’ai vu, le cercle sur son poignet.'),
    D(0, 'face0', 4, 'Pour Isaure. Je n’avais pas le choix.'),
    D(1, 'face1', 5, 'On a toujours le choix. Tu as choisi de lui faire confiance. Ça, c’est plus difficile que de le battre.'),
    D(0, 'face0', 3, 'Tu m’en veux ?'),
    D(1, 'face1', 6, 'Non. Je m’en veux à moi. Parce que tout à l’heure, quand il a pris le coup, j’ai eu peur pour lui. Et je ne voulais pas.'),
    R('contre1', 6, 'Pernelle essaie de plier une grue avec sa main grise. Le petit doigt bouge. À peine. Elle ne dit rien. Côme non plus.'),
  ], { bande: 'pernelle' }),
  S(['come', 'ombeline'], 'lucioles', [
    R('ciel', 6, 'Plus tard dans la nuit, les lucioles s’éteignent toutes en même temps.', ca),
    R('approche1', 5, 'Une ombre s’assoit de l’autre côté du feu. Elle ne vient pas se battre.', en(1)),
    D(1, 'face1', 4, 'Tu m’as dit que je n’étais pas de travers. Juste triste.'),
    D(0, 'face0', 3, 'Ombeline.'),
    D(1, 'face1', 5, 'Personne ne m’avait jamais regardée assez longtemps pour le voir. Alors je suis venue te prévenir.'),
    D(1, 'face1', 4, 'Ils arrivent. Par le noir. Et le noir, c’est chez moi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'brumeux', 'lucioles', 130, [
    [1, 'Effacez… le feu…'], '', 'Ombeline avale la lumière. Les Cendreux ne voient plus rien. Côme, si : des étoiles de craie au sol.', '',
    [0, 'Point… trait… point !'], '', 'Les Cendreux tombent dans le noir, un à un, sans comprendre d’où vient le coup.', '', [0, 'Merci, Ombeline !'], '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 0], pv: [2.4, 0.9], avec: [{ qui: 'ombeline', camp: 0, niveau: 2, sbire: false }, ...cendreux(5, { pas: 700 })], vide: [false, true] }),
  S(['come', 'ombeline'], 'lucioles', [
    R('large', 5, 'Les lucioles se rallument, une à une. Ombeline recule vers le bord de la lumière.'),
    D(0, 'face0', 3, 'Viens avec nous.'),
    D(1, 'face1', 5, 'Non. Mais le noir de cette forêt, je le garde pour toi. Personne ne passera derrière vous.'),
    R('dos1', 5, 'Elle disparaît. Pour la première fois, Côme trouve que le noir a l’air gentil.', { pose: { 1: 'cache' } }),
  ]),
  S(['silas', 'chefbrume'], 'cimetiere', [
    R('titre', 6, 'Cette nuit-là, Silas ne dort pas. Il raconte, à voix basse, à personne en particulier.'),
    R('large', 6, 'Il y a quinze ans. Un village brûlé, au pied du Cratère. Dans les cendres, un garçon. Il tremble.', ca),
    D(0, 'approche0', 4, 'Tu as un nom ?', en(0)),
    D(1, 'face1', 3, 'Plus maintenant.', en(1)),
    R('contre0', 6, 'Silas lui tend un masque. Un masque de fumée, le premier qu’il ait jamais fait.'),
    D(0, 'face0', 5, 'Avec ça, personne ne verra que tu as peur. Même pas toi.'),
    R('ciel', 7, '« Je lui ai appris à se cacher. Je ne lui ai jamais appris à vivre sans masque. Ce qu’il est devenu, c’est moi qui l’ai plié. »'),
  ], { bande: 'silas' }),
  S(['come', 'cyprien'], 'lanternes', [
    R('titre', 7, 'Freux-les-Marais. Le village de Cyprien, au bord des marais. Celui qui avait perdu son soleil.'),
    R('large', 6, 'Sur chaque porte, une lanterne dessinée à la craie. Des centaines. Certaines de travers, dessinées par des enfants.'),
    D(1, 'face1', 5, 'Ils ont pris ta craie et ils ont dessiné partout. Même sur les vaches. Surtout sur les vaches.', en(1)),
    D(0, 'face0', 4, 'Elles brillent. Toutes.'),
    D(1, 'face1', 5, 'Le soir, les enfants s’assoient devant les portes. Ils disent que c’est le soleil qui est revenu en petits morceaux.'),
    R('approche0', 6, 'Une petite fille tire la manche de Côme. Elle lui tend un dessin : un garçon avec un bâton de craie. Et un très grand chapeau.'),
    D(0, 'face0', 3, '…Même elle.'),
    R('ciel', 5, 'Le soir tombe. Sur le marais, une fumée blanche avance. Les enfants rentrent en courant.', { fx: 'secousse' }),
  ]),
  A('come', 'brumeux', 'lanternes', 140, [
    [0, 'Cyprien, les enfants !'], '', 'Les Cendreux entrent dans le village. Puis ils s’arrêtent devant les portes.', '',
    [1, 'La lumière… elle nous brûle…'], '', 'Les lanternes de craie s’allument toutes en même temps. Une lumière douce, blanche, têtue.', '',
    [0, 'Un trait fait avec le cœur ne s’efface jamais tout à fait !'], '', 'Les corbeaux plongent. Les grues de Pernelle les suivent. Le village tient.', '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 0], pv: [2.4, 0.9], avec: [{ qui: 'cyprien', camp: 0, niveau: 2, sbire: false }, { qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, ...cendreux(6, { pas: 650 })], vide: [false, true] }),
  S(['come', 'cyprien'], 'lanternes', [
    R('large', 5, 'La fumée blanche recule dans le marais. Pas une porte n’a été franchie.'),
    D(1, 'face1', 5, 'Tu vois ? Une lanterne qu’on vole, ça s’éteint. Une lanterne qu’on dessine…'),
    D(0, 'face0', 3, '…ça ne s’efface pas.'),
    D(1, 'face1', 5, 'C’est toi qui m’as dit ça. Sur le canal. Je ne l’ai jamais oublié.'),
    R('contre0', 6, 'Côme plie le dessin de la petite fille et le range dans le carnet. Entre la deuxième et la troisième page.'),
  ]),
  S(['come'], 'lanternes', [
    R('ciel', 6, 'La nuit, à Freux-les-Marais. Côme écrit à la lueur d’une lanterne de craie.'),
    D(0, 'face0', 5, 'Maîtresse Odile. J’ai donné votre lettre. Il ne l’a pas ouverte. Il dit qu’après, il ne pourrait plus se battre.'),
    D(0, 'face0', 5, 'Je lui ai rendu un peu de sa fumée. Je ne sais pas si j’ai eu raison. Pernelle dit qu’on a toujours le choix.'),
    D(0, 'face0', 5, 'Les enfants d’ici dessinent des lanternes sur les vaches. Vous auriez ri. Vous auriez dit que les traits étaient de travers.'),
    D(0, 'yeux0', 4, 'J’ai peur. Je vous le dis à vous parce que vous m’avez appris que c’était comme ça qu’on savait qu’on tenait à quelqu’un.'),
  ], { bande: 'odile' }),
  S(['come', 'theo'], 'nuages', [
    R('titre', 7, 'L’Île des Nuages. Pour passer la mer de nuages, il faut un vent. Et le vent, ici, a un propriétaire.'),
    R('approche1', 5, 'Sur un rocher, un garçon fait tourner une plume au bout de son doigt.', en(1)),
    D(1, 'face1', 4, 'Tiens ! L’artiste ! Et la fille aux grues ! Ça fait une éternité !'),
    D(0, 'face0', 4, 'Théo. On doit traverser. C’est urgent.'),
    D(1, 'face1', 5, 'Tout est urgent, avec toi. Le passage, c’est un carnet. Ou un combat. Je préfère le combat, c’est moins lourd à porter.'),
    D(0, 'face0', 3, 'Très bien. Je…'),
    R('large', 4, 'Une main grise se pose sur l’épaule de Côme. Pernelle passe devant lui.'),
  ]),
  S(['pernelle', 'theo'], 'nuages', [
    D(0, 'face0', 5, 'Sur les toits, je t’ai battu avec deux mains. Voyons ce que ça donne avec une seule.'),
    D(1, 'face1', 4, 'Une revanche ! J’adore les revanches !'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { bande: 'pernelle' }),
  A('pernelle', 'theo', 'nuages', 115, [
    [1, 'Tu plies de travers !'], '', [0, 'Le vent aussi, ça se plie de travers !'], '',
    'Les grues tordues prennent le vent n’importe comment. Théo ne sait jamais d’où elles arrivent.', '', [1, 'C’est de la triche ! C’est génial !'], '',
    'Pernelle ferme les yeux. Elle n’a jamais réussi. Pas une seule fois. Même avec deux mains.', '',
    [0, 'Une main… suffit. Ouvre-toi, Ville de Papier !', { ouvre: 0 }], '',
    'Une ville de papier se déplie autour d’eux. De travers, toute tordue. Mais debout. Son tout premier Territoire.', '',
    [1, 'Hé ! Moi aussi ! Moi aussi, je veux ! Tempête !', { ouvre: 1 }], '',
    'Le vent de Théo arrache les toits de papier. Deux premiers Territoires, dans le même ciel, le même soir.', '',
    [0, 'Une main suffit !'], '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.2, 2] }),
  S(['pernelle', 'theo'], 'nuages', [
    R('large', 5, 'Théo est assis sur un nuage, échevelé. Il rit.', so(1)),
    D(1, 'face1', 5, 'Avec une seule main ! Je vais devoir raconter ça à tout le monde.'),
    D(0, 'face0', 4, 'Raconte. Et donne-nous un vent.'),
    D(1, 'face1', 5, 'Un vent ? Je vous donne une tempête. Et je viens avec vous. Les histoires où on gagne avec une main, je veux voir la fin.'),
  ]),
  A('come', 'brumeux', 'nuages', 130, [
    [0, 'Ils volent, maintenant ?!'], '', 'Les Cendreux tombent du ciel comme une neige blanche. Théo les renvoie d’un coup de vent.', '',
    [1, 'Effacez… le vent…'], '', 'Pernelle plie au-dessus du vide. Une main. Les grues tiennent.', '', [0, 'Accrochez-vous !'], '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 0], pv: [2.4, 0.9], avec: [{ qui: 'theo', camp: 0, niveau: 1, sbire: false }, { qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, ...cendreux(6, { pas: 650 })], vide: [false, true] }),
  S(['come', 'chefbrume'], 'nuages', [
    R('approche1', 5, 'Sur le dernier nuage, le Capitaine les attend. Seul. Il veut voir.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 4, 'Montre-moi ton fameux cercle, l’apprenti. Celui qui a enfermé mon maître.', { vide: [false, true] }),
    D(0, 'face0', 3, 'Avec plaisir.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ]),
  A('come', 'chefbrume', 'nuages', 90, [
    [0, 'Grand Cercle !'], '', 'Le cercle se referme autour du Capitaine. Parfait. Puis la craie pâlit, trait après trait, et disparaît.', '',
    [1, 'Ta craie a bon goût.'], '', [1, 'Garde tes forces pour le Cratère.'], '',
  ], { gagnant: 'stop', heros: H5, niveaux: [2, 2], pv: [2.4, 3], intouchable: 1, ...VN }),
  S(['come', 'pernelle'], 'nuages', [
    R('large', 5, 'Le Capitaine est reparti. Côme reste assis au bord du nuage, la craie entre les doigts.'),
    D(0, 'face0', 4, 'Mon plus beau cercle. Il l’a bu comme un verre d’eau.'),
    D(0, 'face0', 4, 'Qu’est-ce que je vais faire, au Cratère ? Je n’ai rien d’autre.'),
    D(1, 'face1', 5, 'Tu sais combien de fois je t’ai vu dire ça ? Sur les toits. Au canal. Sous la montagne. Devant Silas.'),
    D(1, 'face1', 5, 'Et à chaque fois, le lendemain, tu as trouvé un dessin que personne n’avait jamais fait.'),
    D(0, 'face0', 3, 'Et si cette fois, il n’y en a pas ?'),
    D(1, 'face1', 5, 'Alors on le cherchera à deux. Une main chacun. Ça fait deux mains. C’est déjà ça.'),
    R('contre0', 5, 'Côme rit. Un tout petit rire. Mais il range la craie derrière son oreille, comme avant.'),
  ], { bande: 'pernelle' }),
  S(['come', 'silas'], 'nuages', [
    R('ciel', 7, 'La traversée. La mer de nuages, rouge sous le soleil couchant. Au loin, la colonne de fumée du Cratère.'),
    D(0, 'face0', 4, 'Pourquoi il veut ta fumée ? Il en a déjà une.'),
    D(1, 'face1', 6, 'La sienne est blanche. Empruntée. La page boit tout ce qu’il est. Il lui faut quelque chose à écrire dessus, sinon elle finira par le boire, lui.'),
    D(1, 'face1', 5, 'Celui qui lui a donné cette page le sait. Il ne lui a pas fait un cadeau.'),
    D(0, 'face0', 3, 'Qui est-ce ?'),
    D(1, 'face1', 5, 'Je ne sais pas. Mais j’ai déjà vu ces yeux-là. Une fois. Dans un livre très ancien, à l’atelier.'),
  ], { bande: 'silas' }),
  S(['come', 'theo'], 'nuages', [
    R('large', 5, 'À la proue du nuage, Théo fait tourner sa plume. Il ne rit pas, pour une fois.'),
    D(1, 'face1', 4, 'Tu sais pourquoi j’avais volé ton carnet, sur les toits ?'),
    D(0, 'face0', 3, 'Pour le vendre en bas.'),
    D(1, 'face1', 6, 'Pour le vendre en bas. Ma petite sœur toussait tout l’hiver. Le guérisseur de la vallée voulait cinq pièces d’or. Ton carnet en valait dix.'),
    D(0, 'face0', 3, 'Et elle ?'),
    D(1, 'face1', 5, 'Le vent a tourné cet hiver-là. Un vent chaud. J’ai passé trois nuits à le pousser jusqu’à chez nous. Elle va bien.'),
    D(1, 'contre1', 4, 'Depuis, je ne vole plus de carnets. Juste du vent.'),
  ]),
  S(['pernelle', 'silas'], 'nuages', [
    R('large', 5, 'Pernelle s’acharne sur une grue. La feuille glisse. Silas la regarde sans rien dire, puis s’approche.'),
    D(1, 'face1', 5, 'Odile pliait avec une seule main, quand l’autre tenait la craie. Le pouce fait le premier pli. Le genou tient la feuille.'),
    D(0, 'face0', 4, 'Je ne t’ai rien demandé.'),
    D(1, 'face1', 3, 'Je sais.'),
    R('contre0', 7, 'Il s’éloigne. Pernelle attend qu’il ait le dos tourné. Le pouce. Le genou. La grue tient. Presque droite.'),
    D(0, 'face0', 3, '…Merci.'),
    R('dos1', 4, 'Silas ne se retourne pas. Mais il a entendu.'),
  ], { bande: 'pernelle' }),
  S(['come', 'silas'], 'nuages', [
    R('ciel', 6, 'Minuit, au milieu de la mer de nuages. Côme ne dort pas. Silas non plus.'),
    D(0, 'face0', 4, 'Apprends-moi comment pense la fumée.'),
    D(1, 'face1', 4, 'Tu veux que je t’apprenne ? Moi ?'),
    D(0, 'face0', 5, 'Tu es le seul à le savoir. Et je ne veux pas perdre une troisième fois.'),
    D(1, 'face1', 3, 'Alors attaque-moi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { bande: 'silas' }),
  A('come', 'silas', 'nuages', 120, [
    [1, 'La fumée ne se bat pas. Elle attend que tu te fatigues.'], '', [0, 'Alors je ne me fatigue pas !'], '',
    'Le vieux sorcier et l’apprenti tournent sur le nuage. Personne ne gagne. Ce n’est pas le but.', '',
    [1, 'Tu frappes encore là où je suis. Frappe là où je vais aller.'], '', [0, 'Comme une constellation… Les traits, pas les étoiles…'], '',
  ], { gagnant: 'stop', heros: H5, niveaux: [2, 2], pv: [2.4, 2.4] }),
  S(['come', 'silas'], 'nuages', [
    R('large', 5, 'Ils s’assoient, essoufflés, au bord du nuage.'),
    D(1, 'face1', 5, 'Tu sais ce qui me rendait fou, à l’atelier ? Odile ne travaillait jamais aussi dur que moi. Et elle était meilleure.'),
    D(0, 'face0', 4, 'Pernelle dit la même chose de moi. Moi, je ne travaille pas moins. Je suis juste têtu.'),
    D(1, 'face1', 5, 'Non. Toi, tu regardes les autres. Moi, je ne regardais que le carnet.'),
    R('ciel', 6, 'À l’horizon, la colonne blanche du Cratère monte jusqu’aux étoiles.'),
  ], { bande: 'silas' }),
  S(['isaure', 'rosalind'], 'nuages', [
    R('ciel', 7, 'Pendant ce temps, dans le cocon blanc, Isaure rêve. Un rêve tout blanc, sans haut ni bas.', { fx: 'vide' }),
    R('approche1', 5, 'Quelqu’un marche dans son rêve. Une femme aux cheveux pleins de brume.', en(1)),
    D(1, 'face1', 5, 'Rosalind Songe. N’aie pas peur, l’Astre. Je passe d’un rêve à l’autre. Je garde les dormeurs.'),
    D(0, 'face0', 4, 'Je n’arrive pas à me réveiller. Tout est blanc.'),
    D(1, 'face1', 5, 'Alors pense à quelque chose de très lumineux. Je tiendrai le blanc à distance.'),
    D(0, 'face0', 4, 'Un garçon. Avec une craie. Il relie les étoiles.'),
    D(1, 'face1', 6, 'Je l’ai déjà rêvé, ce garçon. Un jour, il viendra me voir. Le jour où le blanc sera partout.'),
    R('ciel', 5, 'Dans le rêve d’Isaure, une petite étoile s’allume. Elle tient.'),
  ], { vide: [false, false] }),
  // ---------------- Acte 3 : le Cratère ----------------
  S(['come', 'gedeon'], 'caldeira', [
    R('titre', 7, 'Le Cratère des Cendres. Des rails tordus descendent vers le fond, là où la fumée blanche tourne.'),
    R('approche1', 5, 'Au bord du cratère, un homme garde le chemin. Tout le métal de la montagne flotte autour de lui.', en(1)),
    D(1, 'face1', 4, 'Le gamin à la craie. Tu as poussé, depuis la faille.'),
    D(0, 'face0', 3, 'Gédéon. Tu travailles pour lui ?'),
    D(1, 'face1', 6, 'Il m’a promis une page blanche. Une page pour effacer le jour où la galerie s’est refermée. Où mon père est resté dedans.'),
    D(0, 'face0', 5, 'Une page blanche n’efface pas ce qui est arrivé. Elle efface celui qui l’a vécu.'),
    D(1, 'bas1', 3, 'Tais-toi et bats-toi.'),
    R('deux', 2, '', { fx: 'secousse' }),
  ]),
  A('come', 'gedeon', 'caldeira', 140, [
    [1, 'Le fer est à moi !'], '',
    [1, 'Mon père l’ouvrait au fond de la mine. Moi, jamais. Pas une fois…'], '',
    [1, 'Mais ce soir, la montagne m’écoute. Pôle de Fer !', { ouvre: 1 }], '',
    'Pour la première fois, le Territoire de Gédéon s’ouvre. Tout le fer du cratère se tourne vers lui.', '',
    'Les rails se lèvent comme des serpents. Côme ne recule pas.', '',
    [0, 'Grand Cercle !'], '', 'Le cercle de craie se referme autour de Gédéon. Les rails retombent, un à un.', '', [1, 'Il y a un mois, tu ne tenais pas debout…'], '',
    [0, 'Il y a un mois, je ne savais pas pourquoi je me battais.'], '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 2], pv: [2.4, 2.4] }),
  S(['come', 'gedeon'], 'caldeira', [
    R('large', 5, 'Gédéon est à genoux dans le cercle.', so(1)),
    R('approche0', 6, 'Côme ouvre son sac. Il en sort une vieille lampe de mineur. Il l’a portée depuis la montagne. Un nom gravé : Limaille.'),
    D(0, 'face0', 5, 'Elle était au fond de la galerie. Je l’ai gardée. Je ne savais pas pourquoi. Maintenant, je sais.'),
    R('contre1', 7, 'Gédéon prend la lampe. Ses mains tremblent. L’homme qui attirait tout le fer de la montagne n’arrive plus à la tenir droite.'),
    D(1, 'face1', 4, 'Il l’allumait tous les matins. Il disait que c’était sa petite étoile.', so(1)),
    D(1, 'face1', 5, 'Va. Le Capitaine est au fond. Et l’homme qui lui a donné sa page… il est revenu hier. Il regardait. Juste regarder.'),
  ]),
  S(['come', 'silas'], 'caldeira', [
    R('large', 6, 'Le bord du cratère. En bas, la fumée blanche tourne comme un œil.'),
    D(1, 'face1', 5, 'Écoute-moi bien. Si je perds la tête, là-dedans… si je touche à quelqu’un d’autre…'),
    D(1, 'face1', 4, 'Tu refermes le cercle. Sur moi. Pour toujours. Sans hésiter.'),
    D(0, 'face0', 3, 'Je n’hésiterai pas.'),
    D(1, 'face1', 4, 'Menteur. Tu es comme elle. Tu hésites toujours. C’est pour ça que je te fais confiance.'),
    R('contre0', 5, 'Ils descendent. Derrière eux, Pernelle, Cyprien, Théo. Et cent grues tordues.'),
  ], { bande: 'silas' }),
  S(['silas', 'chefbrume'], 'caldeira', [
    R('ciel', 6, 'Le fond du Cratère. Au centre, le cocon d’Isaure flotte dans la fumée blanche.', { vide: [false, true] }),
    R('approche1', 5, 'Le Capitaine attend. Derrière lui, tous les Cendreux du monde.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 4, 'Maître. Vous avez apporté la fumée ?', { vide: [false, true] }),
    D(0, 'face0', 4, 'Je l’ai apportée. Mais pas pour toi.', { vide: [false, true] }),
    R('contre0', 6, 'Côme pose la craie sur le petit cercle du poignet de Silas. Il efface un seul trait. Le cercle s’ouvre.', { pose: { 0: 'signe' }, vide: [false, true] }),
    R('large', 6, 'La fumée sort des manches de Silas. Grise, chaude, vivante. Pour la première fois depuis vingt ans, elle sent le feu.', { fx: 'flash', vide: [false, true] }),
  ], { bande: 'silas' }),
  A('come', 'brumeux', 'caldeira', 220, [
    [0, 'Tout le monde, ensemble !'], '', 'La craie, le papier, le vent, les corbeaux et la fumée. Contre une marée de masques blancs.', '',
    [1, 'Effacez… effacez-les…'], '', 'Théo souffle sa tempête. Les Cendreux s’envolent comme des feuilles mortes.', '',
    [0, 'Silas, à gauche !'], '', 'La fumée grise de Silas protège Pernelle. Il ne touche personne d’autre. Pas un seul.', '',
    [0, 'Encore une vague !'], '', 'Les corbeaux de Cyprien plongent par centaines dans la fumée blanche.', '',
    [1, 'Ils sont trop nombreux…'], '', 'Des rails tordus tombent du bord du cratère : Gédéon descend, sa lampe allumée à la ceinture.', '', 'Le Capitaine regarde ses Cendreux tomber. Il ne bouge pas. Il attend son maître.', '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 0], pv: [2.6, 0.9], avec: [{ qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, { qui: 'silas', camp: 0, niveau: 2, sbire: false }, { qui: 'theo', camp: 0, niveau: 1, sbire: false }, { qui: 'gedeon', camp: 0, niveau: 1, sbire: false, attente: 4200 }, ...cendreux(8, { pas: 600 })], vide: [false, true] }),
  S(['silas', 'chefbrume'], 'caldeira', [
    D(1, 'face1', 4, 'Seul à seul, maître. Comme avant.', { vide: [false, true] }),
    D(0, 'face0', 6, 'Avant, je t’ai appris à te battre. Je ne t’ai jamais appris à rien d’autre. C’est ma faute, ce que tu es devenu.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Alors donnez-moi votre fumée.', { vide: [false, true] }),
    D(0, 'face0', 3, 'Viens la chercher.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { bande: 'silas' }),
  A('silas', 'chefbrume', 'caldeira', 160, [
    [0, 'Brouillard Noir !'], '', 'La fumée de Silas devient un Territoire. Mais la page blanche boit le brouillard comme de l’eau.', '',
    [1, 'Votre fumée est délicieuse, maître. Encore !', { ouvre: 1 }], '', [0, 'Il l’avale… toute…'], '',
    'Le brouillard pâlit. Silas tombe à genoux.', '',
  ], { gagnant: 1, niveaux: [2, 2], pv: [2.4, 3], tient: 5, regles: { jauges: [100, 100], choc: 60 }, ...VN }),
  S(['come', 'silas'], 'caldeira', [
    R('zenith1', 5, 'Silas est à terre. Sa fumée s’échappe vers le Capitaine, fil après fil.', { ...ko(1), vide: [false, true] }),
    D(1, 'face1', 4, 'Côme… La page… Elle boit ce qu’on écrit dessus…', { ...ko(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Alors je n’écris plus.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Quoi ?', { vide: [false, true] }),
    D(0, 'face0', 6, 'Une constellation, ce ne sont pas les étoiles. Ce sont les traits entre elles. Isaure me l’a dit. Je vais relier. Pas écrire.', { vide: [false, true] }),
    R('contre0', 5, 'Côme se relève. Il ne lève pas sa craie. Il lève les yeux.', { pose: { 0: 'signe' }, vide: [false, true] }),
  ]),
  S(['come', 'chefbrume'], 'caldeira', [
    R('approche1', 5, 'Le Capitaine marche vers lui. Toute la fumée de Silas tourne autour de sa page.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'Tu sais ce que c’est, d’attendre quinze ans qu’un maître te regarde ? Il ne regardait que le carnet de ta maîtresse.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Je sais. Il me l’a dit cette nuit, sur un nuage.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Alors tu sais pourquoi je veux tout effacer. Sa fumée. Ton carnet. Ce monde où personne ne m’a écrit.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Moi, je t’ai vu. Sur la colline, avec le masque du petit Brumeux contre toi.', { vide: [false, true] }),
    D(1, 'face1', 3, '…Tais-toi. Ouvre ton Territoire.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ]),
  A('come', 'chefbrume', 'caldeira', 240, [
    [1, 'Ton Territoire va nourrir ma page, l’apprenti !'], '', 'La page blanche s’ouvre comme un gouffre. Le Territoire volé du Capitaine aspire tout.', '',
    [0, 'Ouvre-toi… Grand Tableau !'], '', 'Il n’y a rien d’écrit sur le Tableau. Seulement des étoiles. Celles d’Isaure, tombées dans le cratère. Et des traits qui les relient.', '',
    [1, 'Je ne peux pas… boire… ce qui n’est pas écrit…'], '', [0, 'Pernelle ! Théo ! Cyprien ! Silas !'], '',
    'Chaque ami de Côme devient une étoile sur le Tableau. Les traits les relient. La constellation tient.', '',
    [1, 'Maître… Pourquoi vous m’avez donné un masque ?'], '', [0, 'Pour qu’un jour, quelqu’un te l’enlève !'], '',
    [1, 'Non… Ma page… elle se remplit…'], '', [0, 'Une page qu’on remplit d’amis, ce n’est plus une page blanche !'], '',
  ], { gagnant: 0, heros: H5, niveaux: [2, 2], pv: [3, 3], tient: 12, regles: { jauges: [100, 100], choc: 60 }, ...VN }),
  S(['come', 'chefbrume'], 'caldeira', [
    R('large', 6, 'Le Grand Tableau se referme. Le Capitaine est à genoux. Ses yeux ne sont plus blancs. Ils sont gris, ordinaires, fatigués.', { ...so(1), fx: 'flash' }),
    R('approche1', 5, 'La page tombe de sa poitrine. Elle est couverte de petites étoiles reliées par des traits.', so(1)),
    D(1, 'face1', 4, 'Je ne m’efface plus… Pourquoi je ne m’efface plus ?', so(1)),
    D(0, 'face0', 5, 'Parce que tu n’as plus besoin d’un maître. Ni d’une page. Juste de quelqu’un qui te regarde.'),
    R('ciel', 6, 'Au-dessus du cratère, le cocon blanc se déchire. Isaure tombe doucement, comme une étoile qui a décidé de revenir.'),
  ]),
  S(['come', 'chefbrume'], 'caldeira', [
    R('large', 6, 'Autour du cratère, les Cendreux s’arrêtent. Leurs masques tombent, un à un, dans les cendres.'),
    R('ciel', 7, 'Dessous, il y a des visages. Des gens. Des orphelins de villages brûlés, des mineurs perdus, des marins sans bateau.'),
    D(1, 'face1', 5, 'Ils m’ont suivi parce que je leur ai donné un masque. Comme lui me l’avait donné.'),
    D(0, 'face0', 5, 'Alors donne-leur autre chose, maintenant. Freux-les-Marais a besoin de bras. Et la mine de Gédéon aussi.'),
    D(1, 'face1', 4, 'Et moi ? Qu’est-ce que je fais, sans masque ?'),
    D(0, 'face0', 4, 'Tu apprends à avoir un nom.'),
  ]),
  // ---------------- Le démon du Cratère ----------------
  S(['come', 'chefbrume'], 'caldeira', [
    R('large', 6, 'Mais la page, tombée dans les cendres, fume encore. Elle a bu trop de choses ce soir : un brouillard, des Territoires, la peur de cent Cendreux.'),
    D(1, 'face1', 4, 'Non… Elle brûle… Elle ne devait pas brûler…', so(1)),
    R('ciel', 6, 'La page glisse vers le cœur du cratère, comme si quelqu’un l’appelait. Au fond, sur la roche noire, un cercle de craie très ancien.'),
    D(0, 'yeux0', 4, 'Ce trait… C’est celui de Maîtresse Odile.'),
    R('approche1', 6, 'La page se pose sur le cercle. Et le cercle, trait après trait, s’efface.', { fx: 'vide' }),
    D(1, 'face1', 6, 'Le Maître des Cendres… On racontait son nom aux Cendreux pour leur faire peur. Ce n’était pas une histoire…'),
    R('deux', 3, '', { fx: 'secousse' }),
  ]),
  S(['come', 'malcendre'], 'caldeira', [
    R('titre', 7, 'Le cratère se rallume. La lave monte. Et de la lave, quelque chose se lève : un géant de cendre, avec des cornes de braise.', { fx: 'flash', ...en(1) }),
    D(1, 'face1', 6, 'Quarante ans. Quarante ans sous la craie d’une gamine. Où est-elle ? Que je la remercie.', en(1)),
    D(0, 'face0', 4, 'Elle n’est plus là. Il n’y a que moi.'),
    D(1, 'contre1', 5, 'Un apprenti. Le monde a bien rapetissé, pendant que je dormais.'),
    D(1, 'bas1', 5, 'Je suis Malcendre. Tout ce qui brûle me nourrit. Et ce soir, tout brûle.'),
    R('ciel', 7, 'Un Territoire, d’habitude, tient quelques secondes. Celui-là ne se referme jamais. Il se nourrit de ce qu’il brûle.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'malcendre', 'caldeira', 170, [
    [1, 'Ne te referme jamais, Fournaise sans Fin !', { ouvre: 1 }], '',
    'Le cratère entier devient un four. L’air brûle. Au-dessus, un soleil noir cerclé de feu.', '',
    [0, 'Grand Cercle !'], '', 'Le cercle de craie fond avant même de se refermer.', '',
    'Pernelle déplie sa Ville de Papier. Le feu la dévore en une seconde. Gédéon lève son Pôle : le fer coule comme de l’eau.', '',
    [0, 'Ouvre-toi… Grand Tableau !', { tente: 0 }], '', 'Le Tableau se brise contre la Fournaise comme du verre.', '',
    { t: 'Côme est projeté dans les cendres.', chute: 0 }, '',
    [1, 'Brûlez. Tous. Ma Fournaise a tout son temps.'], '',
  ], { gagnant: 'stop', heros: H5, niveaux: [2, 3], pv: [3, 4], intouchable: 1 }),
  S(['come', 'silas'], 'caldeira', [
    R('large', 6, 'Côme est à genoux dans la cendre. Autour de lui, ses amis sont tombés, un par un. La Fournaise ne faiblit pas.'),
    D(0, 'face0', 5, 'Il ne se referme pas… Un Territoire qui ne se referme jamais… Comment on bat ça ?'),
    D(1, 'face1', 6, 'Un Territoire constant. La troisième marche, après le Sceau et le Territoire. Odile disait qu’il n’en restait plus que deux ou trois au monde.'),
    D(1, 'face1', 6, 'Un Territoire tient avec ce qu’on a dedans. Le sien est plein de tout ce qu’il a brûlé depuis des siècles.'),
    D(1, 'contre1', 5, 'Le tien est presque vide, petit. Trois pages, une craie, et beaucoup d’entêtement.'),
    D(0, 'face0', 3, 'Alors je suis fichu.'),
    D(1, 'face1', 6, 'Non. Alors remplis-le. Pas avec ce que tu brûles. Avec ce qu’on te donne.'),
  ], { bande: 'silas' }),
  S(['come', 'isaure'], 'caldeira', [
    D(1, 'face1', 5, 'Il a raison, pour une fois. Ce n’est pas un duel, Côme. Ça ne l’a jamais été.'),
    R('approche1', 6, 'Isaure pose la main sur l’épaule de Côme. Ses étoiles quittent ses doigts et entrent dans la craie.'),
    D(1, 'face1', 5, 'Prends mes étoiles. Toutes. Je n’en ai pas besoin cette nuit.'),
    R('contre1', 4, 'Elle tombe à genoux, vidée, en souriant.', so(1)),
  ], { bande: 'op1' }),
  S(['come', 'pernelle'], 'caldeira', [
    D(1, 'face1', 5, 'Je te l’ai dit. Pas avant la fin. Et ce n’est pas la fin.'),
    D(1, 'contre1', 6, 'Prends mon papier. Toute ma Ville. Je la replierai plus tard. D’une main, s’il le faut.'),
    R('approche0', 5, 'Mille grues de papier se posent sur les épaules de Côme, puis disparaissent dans la craie.'),
  ], { bande: 'op1' }),
  S(['come', 'gedeon'], 'caldeira', [
    D(1, 'face1', 5, 'Mon fer, gamin. Et la lampe de mon père, avec. Elle a assez éclairé de mines.'),
    R('approche0', 4, 'La lampe s’éteint dans la main de Gédéon. Et s’allume dans la craie.'),
  ], { bande: 'op1' }),
  S(['come', 'theo'], 'caldeira', [
    D(1, 'face1', 4, 'Mon vent ! Tout mon vent ! Je te le prête, hein. Je le veux en entier après !'),
  ], { bande: 'op1' }),
  S(['come', 'cyprien'], 'caldeira', [
    D(1, 'face1', 5, 'Mes corbeaux. Ils te suivront jusqu’au bout du feu. Ils me l’ont dit.'),
  ], { bande: 'op1' }),
  S(['come', 'silas'], 'caldeira', [
    D(1, 'face1', 4, 'Et ma fumée. Tout ce qu’il en reste.'),
    R('approche1', 5, 'Silas ouvre la main. Toute sa fumée grise s’enroule autour de la craie. Toute, sauf un fil.'),
    D(0, 'face0', 3, 'Et ce fil-là ?'),
    D(1, 'face1', 5, 'Celui-là, il est pour quelqu’un d’autre. Après. Si on s’en sort.'),
    R('large', 7, 'Ils ont tout donné. Six sorciers vidés, à genoux dans la cendre. Et un garçon debout, avec une craie plus lourde qu’une montagne.'),
    D(0, 'yeux0', 4, '…Je vous sens. Vous êtes tous là.', { fx: 'flash' }),
  ], { bande: 'op1' }),
  A('come', 'malcendre', 'caldeira', 260, [
    [1, 'Encore debout ? Ma Fournaise ne se referme jamais, apprenti.', { ouvre: 1 }], '',
    [0, 'Le mien non plus. Pas ce soir.'], '',
    [0, 'Six signatures. Une craie. Ouvre-toi… Grand Tableau !', { ouvre: 0 }], '',
    'Deux mondes se heurtent au milieu du cratère : un feu qui ne finit jamais, et un tableau noir couvert de six noms.', '',
    [1, 'Six ? Je les brûlerai un par un !'], '',
    'La Fournaise avance. Le Tableau recule, se fissure. La craie de Côme commence à fondre.', '',
    [0, 'Nngh… Tenez… Tenez bon, tous…'], '',
    'Sur le Tableau, les étoiles d’Isaure s’allument. Puis les grues de Pernelle. Le fer de Gédéon. Le vent de Théo. Les corbeaux de Cyprien. La fumée de Silas.', '',
    [0, 'Vous n’êtes pas du bois pour son feu… Vous êtes mes traits !', { perce: 0, eveil: 0 }], '',
    'Le Tableau recouvre la Fournaise. Pour la première fois depuis quarante ans, le feu du démon recule.', '',
    [1, 'Impossible… Ma Fournaise… ne se ferme pas…'], '',
    [0, 'Elle ne se ferme pas. Je dessine par-dessus !'], '',
  ], { gagnant: 0, heros: H5, niveaux: [3, 3], pv: [3, 4], bataille: true }),
  S(['come', 'malcendre'], 'caldeira', [
    R('large', 6, 'Le démon tombe à genoux dans sa propre lave. Ses cornes se fendent.', so(1)),
    D(1, 'face1', 5, 'Cette craie… Tu as sa main… La main de la gamine…', so(1)),
    D(0, 'face0', 4, 'Non. J’ai la mienne. Et la leur.'),
    R('approche0', 7, 'Côme trace un cercle. Un seul. Celui de Maîtresse Odile, trait pour trait, avec six couleurs dedans.'),
    R('ciel', 7, 'Le cercle se referme sur Malcendre. La lave redescend. Le cratère se tait. Le sceau tient, plus solide qu’avant.'),
    D(0, 'face0', 4, 'Dors bien. Cette fois, quelqu’un viendra vérifier.'),
  ], { bande: 'odile' }),
  S(['come', 'pernelle'], 'caldeira', [
    R('large', 6, 'Le jour se lève sur le cratère. Six sorciers vidés dorment dans la cendre tiède.'),
    D(1, 'face1', 5, 'Je n’arrive plus à plier une grue. Même de travers.'),
    D(0, 'face0', 5, 'Ça reviendra. Silas dit que ça revient toujours. Il faut juste du temps. Et du thé.'),
    D(1, 'face1', 4, 'Du thé de Silas ? Alors on n’est pas sortis du cratère.'),
  ]),
  S(['come', 'gedeon'], 'caldeira', [
    D(1, 'face1', 4, 'Gamin. L’homme sans couleurs… je l’ai entendu parler, une nuit, au bord du cratère.', en(1)),
    D(1, 'face1', 5, 'Il parlait tout seul. Il disait un nom. Le sien, je crois. Aurèle.'),
    D(0, 'face0', 3, 'Aurèle…'),
    D(1, 'face1', 5, 'Il disait aussi : « Le premier sceau a été tracé sur moi. » Je n’ai pas compris. Je préfère ne pas comprendre.'),
    R('contre0', 6, 'Côme ouvre le carnet. Trois pages signées. Et derrière, la couverture, toute blanche. Il la referme très vite.'),
  ]),
  S(['come', 'theo'], 'caldeira', [
    D(1, 'face1', 4, 'Bon ! Moi, je rentre. Ma sœur va vouloir l’histoire en entier. Avec les bruitages.', en(1)),
    D(0, 'face0', 3, 'Merci, Théo. Pour le vent.'),
    D(1, 'face1', 5, 'Hé, l’artiste. Le jour où tu vas à Ivoire, siffle trois fois face au vent. J’arriverai. Peut-être en retard. Comme toi.'),
    R('dos1', 5, 'Une bourrasque, et Théo n’est plus là. Il reste une plume, posée sur le carnet.'),
  ]),
  // ---------------- Épilogue ----------------
  S(['silas', 'isaure'], 'caldeira', [
    D(1, 'approche1', 4, 'Silas. Tu as encore fait un thé affreux, j’imagine.', en(1)),
    D(0, 'face0', 4, 'Je n’ai pas eu le temps. J’étais occupé à me faire battre.'),
    R('contre0', 6, 'Isaure rit. Silas aussi. Un rire rouillé, qui n’a pas servi depuis vingt ans.'),
    D(1, 'face1', 5, 'Tu as rendu ta fumée pour moi.'),
    D(0, 'face0', 4, 'Pas toute. Il m’en reste un fil. Juste un.'),
  ], { bande: 'silas' }),
  S(['pernelle', 'silas'], 'caldeira', [
    R('approche1', 5, 'Silas s’approche de Pernelle. Il tend la main vers sa main grise. Elle ne recule pas.', en(1)),
    D(1, 'face1', 5, 'Ce qui reste de ma fumée, c’est celle qui t’a prise. Je peux la reprendre. Un peu.'),
    D(0, 'face0', 3, 'Et toi ?'),
    D(1, 'face1', 4, 'Moi, je n’en aurai plus. Tant mieux.'),
    R('contre0', 8, 'Le dernier fil de fumée quitte la main de Pernelle. Elle est toujours grise. Mais le petit doigt bouge. Puis l’annulaire.', { fx: 'flash' }),
    D(0, 'face0', 4, 'Deux doigts. Deux doigts !'),
    D(1, 'face1', 4, 'Le reste, c’est toi qui le feras. Avec le temps.'),
    D(0, 'contre0', 5, 'Ça ne veut toujours pas dire que je te pardonne.'),
    D(1, 'face1', 3, 'Je sais.'),
    R('large', 5, 'Mais elle plie une grue. Une petite grue, un peu tordue. Et elle la pose dans la main de Silas.'),
  ], { bande: 'pernelle' }),
  S(['silas', 'isaure'], 'observatoire', [
    R('titre', 6, 'Haute-Étoile. Le soir. Silas ouvre enfin la lettre.'),
    R('approche0', 9, '« Silas. Je t’ai attendu au bout du voyage. Longtemps. Puis je me suis dit que tu reviendrais quand tu saurais faire le thé. »'),
    R('contre0', 9, '« L’eau ne doit pas bouillir. Tu l’as toujours fait bouillir. Tu as toujours tout fait trop fort. C’est pour ça que je t’aimais bien. »'),
    R('large', 7, '« Viens boire le thé à Brume-Haute quand tu voudras. Il y aura trois tasses. Il y a toujours eu trois tasses. — Odile »'),
    D(1, 'face1', 4, 'Tu pleures, Silas ?'),
    D(0, 'face0', 4, 'C’est la fumée.'),
    D(1, 'face1', 3, 'Tu n’en as plus.'),
    R('ciel', 7, 'Ce soir-là, Silas fait le thé. L’eau ne bout pas. Isaure dit qu’il est encore affreux. Elle en reprend deux fois.'),
  ], { bande: 'odile' }),
  S(['come', 'isaure'], 'observatoire', [
    R('titre', 7, 'Haute-Étoile, trois jours plus tard. Le ciel est plein.'),
    D(1, 'face1', 5, 'Ta quatrième page… je la signerai. Mais pas aujourd’hui.'),
    D(0, 'face0', 3, 'Encore une épreuve ?'),
    D(1, 'face1', 6, 'Une vraie. Quand tu reviendras, je ne te ferai pas de cadeau. Tu as battu une page blanche. Moi, je suis un ciel entier.'),
    D(0, 'face0', 4, 'Alors je reviendrai avec un plus grand Tableau.'),
    D(1, 'contre1', 5, 'Et un vrai chapeau, Côme. Par pitié.'),
  ]),
  S(['come', 'pernelle'], 'observatoire', [
    D(1, 'face1', 4, 'Je rentre à Brume-Haute. Odile m’attend. Et mes quatre cent douze grues ratées.'),
    D(0, 'face0', 4, 'Quatre cent treize, maintenant. Celle de Silas compte ?'),
    D(1, 'face1', 4, 'Celle-là, elle est réussie.'),
    D(0, 'face0', 4, 'À la fin du voyage, alors.'),
    D(1, 'contre1', 4, 'À la fin du voyage. Avec deux mains, cette fois.', vi(1)),
    R('titre', 8, 'Le lendemain, Côme Lacraie repart. Vers Ivoire, la cité blanche. Trois pages sous le bras. Et toujours pas de vrai chapeau.', vi(0)),
  ], { bande: 'pernelle' }),
]);
FILM1_SCENES.push(S(['odile', 'silas'], 'village', [
  R('titre', 7, 'Brume-Haute, un mois plus tard. Un matin de printemps.'),
  R('large', 6, 'Quelqu’un frappe à la porte de l’atelier. Deux personnes : un vieil homme sans fumée, et une femme qui regarde le ciel même en plein jour.'),
  D(0, 'approche0', 3, 'Silas. Isaure.', en(0)),
  D(1, 'face1', 4, 'On vient boire le thé. Si tu as encore trois tasses.'),
  D(0, 'face0', 4, 'J’ai toujours eu trois tasses.'),
  R('contre1', 7, 'Silas fait le thé. L’eau ne bout pas. Odile goûte, longtemps, sans rien dire.'),
  D(0, 'face0', 3, 'Il est affreux.'),
  D(1, 'face1', 3, 'Je sais.'),
  R('ciel', 7, 'Sur le seuil, Pernelle plie une grue. Avec ses deux mains : la droite tremble encore. La grue tient.'),
], { bande: 'odile', heros: H5 }));
FILM1_SCENES.push(generique('Le Pacte de Fumée', 'Un film des Carnets de Côme', FILM1_SCENES, 'Saison 2 · La Cité d’Ivoire · samedi 2 janvier 2027', { arene: 'observatoire', duree: 24 }));
// Après le générique : la page étoilée, dans les cendres.
FILM1_SCENES.push(S(['nihil'], 'caldeira', [
  R('large', 6, 'Le Cratère, la nuit. Dans les cendres, une page couverte de petites étoiles.', { vide: [true, false] }),
  R('approche0', 5, 'Une main la ramasse. Une main sans couleur.', { ...en(0), vide: [true, false] }),
  D(0, 'face0', 5, 'Le petit à la craie… Il relie au lieu d’écrire.', { vide: [true, false] }),
  D(0, 'yeux0', 5, 'Intéressant. Les pages blanches finissent toujours par se remplir. Et les pages pleines… par se vider.', { vide: [true, false], fx: 'vide' }),
], { bande: 'silas' }));
export const FILM1 = { id: 'film1', titre: 'Le Pacte de Fumée', date: FILM_1, petit: 'SCEAU · film 1',
  resume: 'À voir après la saison 1. Les Brumeux sans maître ont reçu une page blanche, et elle efface tout ce qu’on écrit dessus. Pour sauver Isaure, Côme doit faire un pacte avec l’homme qui a pris la main de Pernelle : Silas Fumerolle.', scenes: FILM1_SCENES };

/** Les deux films, dans l'ordre de l'histoire. Un film se regarde à partir de son jour de sortie. */
export const FILMS = [FILM1, FILM];
export const filmDispo = (f, jour) => f.date <= jour;

/** La bande-annonce d'un film : en ligne une semaine avant sa sortie (`baDispo`). */
export const debutBA = (f) => { const d = new Date(`${f.date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); };
export const baDispo = (f, jour) => debutBA(f) <= jour;
/** Les plans de la bande-annonce : des éclats de combats, trois répliques du film, puis la date de sortie (texte donné par l'écran). */
const BA_LIGNES = {
  film1: ['Quelqu’un qui aime les pages blanches.', 'Bonsoir, l’Astre. Nous venons chercher le maître.', 'Mon plus beau cercle. Il l’a bu comme un verre d’eau.'],
  film: ['Ton soleil aussi est écrit, Gardienne.', 'Je ne peux pas me battre contre eux !', 'Et le monde a écrit la guerre, la faim, la peur. Avec mes traits.'],
};
export function bandeAnnonceFilm(f, quand) {
  const bande = f.id === 'film' ? 'op2' : 'silas';
  const cams = ['affrontement', 'crash1', 'tour0', 'yeux1'];
  const vrais = f.scenes.filter((x) => !x.gen);
  const combats = vrais.filter((x) => x.combat);
  const eclat = (x, i) => S(x.acteurs, x.arene, [R(cams[i % cams.length], 1.6, '', { fx: i % 2 ? 'secousse' : 'flash' })], { gen: 'ba', bande, vide: x.vide, ...avecHeros(x.acteurs, x.combat.heros || x.heros) });
  const lignes = vrais.filter((x) => !x.combat).flatMap((x) => x.plans.filter((p) => p.q !== undefined && p.t).map((p) => ({ x, p })));
  const r = BA_LIGNES[f.id].map((t) => lignes.find((l) => l.p.t === t));
  const ligne = ({ x, p }) => S(x.acteurs, x.arene, [D(p.q, `face${p.q}`, Math.max(2.6, p.t.length / 14), p.t)], { gen: 'ba', bande, vide: x.vide, ...avecHeros(x.acteurs, x.heros) });
  const pris = (l, qs) => qs.map((q) => l[Math.floor(q * (l.length - 1))]).filter(Boolean);
  const c = pris(combats, [0.08, 0.22, 0.36, 0.5, 0.64, 0.8, 0.95]);
  const debut = vrais[0];
  return [
    S(debut.acteurs, debut.arene, [R('titre', 3.5, '', { carton: [f.id === 'film' ? 'Le film final' : 'Le premier film', 'SCEAU'] })], { gen: 'ba', bande, vide: debut.vide, ...avecHeros(debut.acteurs, debut.heros) }),
    eclat(c[0], 0), eclat(c[1], 1), ligne(r[0]), eclat(c[2], 2), eclat(c[3], 3), ligne(r[1]), eclat(c[4], 0), eclat(c[5], 1), ligne(r[2]), eclat(c[6], 2),
    S(['come'], c[6].arene, [R('titre', 5, '', { carton: [quand, f.titre.toUpperCase()] })], { gen: 'ba', bande, ...avecHeros(['come'], c[6].combat.heros || c[6].heros) }),
  ];
}

/* ---------------- Les Territoires s'apprennent ---------------- */
/** Au début, les jeunes sorciers et le Capitaine n'ont pas de Territoire (les sbires jamais). Chacun ouvre le sien pour la
 *  première fois pendant un combat (une ligne { ouvre: e }) ; ensuite, il peut l'ouvrir dans toutes les scènes qui suivent,
 *  dans l'ordre de l'histoire : la série, le film 1, (la saison 2), le film final. combat.sansTerr = qui ne l'a pas encore. */
export const APPRENTIS = ['pernelle', 'theo', 'cyprien', 'wilhelmine', 'lucie', 'gedeon', 'chefbrume'];
export const PREMIERES_FOIS = {};
{
  const appris = new Set();
  for (const o of [...EPISODES, FILM1, FILM]) o.scenes.forEach((sc, i) => {
    if (!sc.combat) return;
    sc.combat.sansTerr = APPRENTIS.filter((k) => !appris.has(k));
    for (const p of sc.plans) {
      const k = p.ouvre !== undefined && sc.combat.cles[p.ouvre];
      if (k && APPRENTIS.includes(k) && !appris.has(k)) { appris.add(k); PREMIERES_FOIS[k] = `${o.id || 'ep' + o.n}:${i}`; }
    }
  });
}

/* ---------------- Le classement vivant (écran Cinéma) ---------------- */
/** Il part du début de l'histoire et bouge avec chaque épisode ou film VU (dans l'ordre de l'histoire) :
 *  Côme monte avec ses étapes, un apprenti gagne un niveau quand il ouvre son Territoire pour la première fois,
 *  Nihil et Côme s'éveillent dans le film final, et EVOLUTION ajoute les autres changements. */
const SANS_TERRITOIRE = ['brumeux', 'efface', 'ferrailleur'];
/** Le niveau de maîtrise de départ d'un personnage du classement. */
export const niveauDe = (k) => (Object.values(EVEILS).includes(k) ? 4 : [...CONSTANTS, DEMON, 'come4'].includes(k) ? 3 : SANS_TERRITOIRE.includes(k) || APPRENTIS.includes(k) ? 1 : 2);
/** Les épisodes et les films dans l'ordre de l'histoire (le film 1 entre les deux saisons). */
export const CHRONO = [...EPISODES.map((e) => ({ cle: `ep${e.n}`, o: e, date: e.date || dateEpisode(e.n), n: e.n })), ...FILMS.map((f) => ({ cle: f.id, o: f, date: f.date, n: 0 }))]
  .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.n - b.n));
/** La progression de la maîtrise (hors Côme, qui suit son `heros`) : chaque personnage part de niveauDe, puis monte
 *  quand il ouvre son Territoire pour la première fois (→ 2), quand une scène le dit (combat.paliers : { cle: niveau }, à partir de cette scène),
 *  et quand il s'éveille (eveille → 4, il lui faut une forme dans EVEILS). Un niveau ne redescend jamais.
 *  Chaque combat reçoit combat.maitrise (le niveau de ses combattants au début de la scène) ; GAINS[épisode ou film] = { cle: [avant, après] }. */
export const GAINS = {};
{
  const niv = {};
  const de = (k) => niv[k] ?? niveauDe(k);
  const monter = (cle, k, n) => { if (k === 'come' || n <= de(k)) return; (GAINS[cle] ||= {})[k] = [GAINS[cle]?.[k]?.[0] ?? de(k), n]; niv[k] = n; };
  for (const { cle, o } of CHRONO) o.scenes.forEach((sc) => {
    if (!sc.combat) return;
    for (const [k, n] of Object.entries(sc.combat.paliers || {})) monter(cle, k, n);
    sc.combat.maitrise = Object.fromEntries(sc.combat.cles.map((k) => [k, de(k)]));
    for (const p of sc.plans) {
      const k = p.ouvre !== undefined && sc.combat.cles[p.ouvre];
      if (k && APPRENTIS.includes(k)) monter(cle, k, 2);
      if (p.eveille !== undefined) monter(cle, idDe(sc.combat.cles[p.eveille]), 4);
    }
  });
}
/** Les étapes de Côme : puissance, niveau, nom. */
const ETAPES_COME = {
  come0: [12, 1, 'Côme, l’apprenti sans Territoire'], come1: [20, 2, 'Côme, le Grand Tableau en esquisse'], come2: [42, 2, 'Côme, le Grand Tableau'],
  come3: [74, 2, 'Côme, le Grand Tableau étoilé'], come4: [88, 3, 'Côme, le Tableau complet (constant)'], vivant: [100, 4, 'Côme éveillé : le Tableau Vivant'],
};
const ORDRE_COME = Object.keys(ETAPES_COME);
/** Les autres changements, par épisode ou film vu : { cle: écart de puissance }. */
export const EVOLUTION = {
  ep6: { aldric: -2 },                        // battu par Côme en une minute
  ep10: { silas: -6, come: 6 },               // la chute de Silas ; Côme trouve le Grand Cercle
  film1: { come: 6, pernelle: 4, theo: 4, gedeon: 4, silas: 6, cyprien: 2, malcendre: -10 },   // tous donnent leur force à Côme, le démon est vaincu et rescellé
  film: { pernelle: 3, lucie: 2, wilhelmine: 2, cyprien: 2, clarisse: 2, nihil: -6 },         // la fin : Nihil vaincu (sa Page Arrachée reste à 98 avant sa chute)
};
/** Un an passe avant le film final (la saison 2 n'est pas encore écrite) : les apprentis ont grandi. Appliqué dès le début du film.
 *  Quand les épisodes de la saison 2 existeront, leurs EVOLUTION remplaceront ceci. */
export const AVANT = { film: { pernelle: 12, theo: 12, cyprien: 12, lucie: 12, wilhelmine: 12, gedeon: 12 } };
/** Un sorcier vidé par Nihil (scène vide) ne se bat plus qu'à la moitié de sa force ; le Capitaine qui porte la page blanche (film 1) boit tout, jusqu'à ce que Côme la déchire. */
const VIDE = 0.5, PAGE_BLANCHE = 55;
/** L'état du classement après les épisodes et films vus (vus : { ep1: true, film1: true… }). */
export function etatClassement(vus = {}) {
  const E = {};
  for (const [k, p, nom] of CLASSEMENT) if (!/^come[0-9]$/.test(k) && !Object.values(EVEILS).includes(k)) E[k] = { p: APPRENTIS.includes(k) ? p - 6 : p, niveau: niveauDe(k), nom };
  E.come = { p: 12, niveau: 1, nom: ETAPES_COME.come0[2], etape: 'come0' };
  const connus = new Set(['come']);
  for (const { cle, o } of CHRONO) {
    if (!vus[cle]) continue;
    for (const [k, d] of Object.entries(AVANT[cle] || {})) if (E[k]) E[k].p = Math.min(100, E[k].p + d);
    o.scenes.forEach((sc, i) => {
      for (const a of [...sc.acteurs, ...(sc.combat?.cles || [])]) connus.add(a);
      const h = sc.combat?.heros;
      const etape = h && (h.rangT ?? (h.terr >= 1 ? ['come1', 'come1', 'come3', 'come4'][h.terr] : null));
      if (etape && ORDRE_COME.indexOf(etape) > ORDRE_COME.indexOf(E.come.etape)) { const [p, niveau, nom] = ETAPES_COME[etape]; Object.assign(E.come, { p: Math.max(p, E.come.p), niveau, nom, etape }); }
      for (const pl of sc.plans) if (pl.eveille !== undefined && sc.combat) {
        const qui = idDe(sc.combat.cles[pl.eveille]);
        if (qui === 'come') Object.assign(E.come, { p: 100, niveau: 4, nom: ETAPES_COME.vivant[2], etape: 'vivant' });
      }
    });
    for (const [k, [n0, n1]] of Object.entries(GAINS[cle] || {})) {
      const x = E[k];
      if (!x || n1 <= x.niveau) continue;
      if (n1 === 4 && EVEILS[k]) Object.assign(x, { p: Math.max(x.p, PUISSANCE[EVEILS[k]]), nom: `${x.nom.split(' (')[0]} (éveillé : ${TERRITOIRES[EVEILS[k]].nom})` });
      else x.p = Math.min(100, x.p + 6 * (n1 - Math.max(n0, x.niveau)));
      x.niveau = n1; x.palier = cle;
    }
    for (const [k, d] of Object.entries(EVOLUTION[cle] || {})) if (E[k]) E[k].p = Math.max(1, Math.min(100, E[k].p + d));
  }
  for (const k in E) E[k].connu = connus.has(k);
  return E;
}
/** Le classement vivant, du plus fort au plus faible, avec les flèches depuis le dernier épisode vu (dans l'ordre de l'histoire). */
export function classementVivant(vus = {}) {
  const trier = (E) => Object.entries(E).sort((a, b) => b[1].p - a[1].p || a[0].localeCompare(b[0])).map(([cle, x]) => ({ cle, ...x, avantage: avantageTerritoire(x.p) }));
  const dernier = [...CHRONO].reverse().find((x) => vus[x.cle]);
  const maintenant = trier(etatClassement(vus));
  const avant = dernier ? trier(etatClassement({ ...vus, [dernier.cle]: false })) : maintenant;
  // Les flèches comparent seulement ceux qu'on connaissait déjà (un nouveau venu au-dessus ne fait descendre personne).
  const anciens = new Set(avant.filter((y) => y.connu).map((y) => y.cle));
  const ordre = (l) => l.filter((y) => anciens.has(y.cle)).map((y) => y.cle);
  const o0 = ordre(avant), o1 = ordre(maintenant);
  return maintenant.map((x, i) => {
    const a = avant.find((y) => y.cle === x.cle), vieux = anciens.has(x.cle);
    return { ...x, rang: i + 1, monte: vieux ? o0.indexOf(x.cle) - o1.indexOf(x.cle) : 0, dp: vieux ? x.p - a.p : 0, nouveau: x.connu && !vieux, palierNeuf: vieux && x.niveau > a.niveau };
  });
}
/** La puissance de chacun dans chaque combat filmé : le classement vivant juste avant l'épisode ou le film
 *  (+6 par niveau de maîtrise gagné plus tôt dans le même épisode). L'arbitre s'en sert pour décider quel Territoire recouvre l'autre
 *  et qui domine : alliés et méchants montent ou descendent comme Côme. */
{
  const vus = {};
  for (const { cle, o } of CHRONO) {
    const E = etatClassement(vus);
    for (const [k, d] of Object.entries(AVANT[cle] || {})) if (E[k]) E[k].p = Math.min(100, E[k].p + d);
    for (const sc of o.scenes) {
      if (!sc.combat) continue;
      sc.combat.puissances = {};
      for (const k of sc.combat.cles) {
        if (idDe(k) === 'come') continue;
        const x = E[k] ?? E[idDe(k)];
        if (!x) continue;
        const n = sc.combat.maitrise?.[k] ?? x.niveau;
        let p = Math.min(100, x.p + (n > x.niveau && n < 4 ? 6 * (n - x.niveau) : 0));
        const a = sc.acteurs.indexOf(k);
        if (a >= 0 && a < 2 && sc.vide?.[a] && idDe(k) !== 'nihil') p = cle === 'film1' && k === 'chefbrume' && sc.combat.gagnant !== 1 - a ? PAGE_BLANCHE : Math.max(1, Math.round(p * VIDE));
        sc.combat.puissances[k] = p;
      }
    }
    vus[cle] = true;
  }
}

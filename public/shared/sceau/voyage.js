/**
 * SCEAU — le Voyage de Côme : un héros inventé (Côme Lacraie, l'apprenti à la craie) traverse cinq villes.
 * Dans chacune : des combats pour gagner de l'or et de l'expérience, une boutique d'équipement, un grimoire
 * (des sorts à acheter, quatre au plus sur soi), un dojo (des épreuves qui donnent des pouvoirs) et un Gardien
 * à battre pour aller plus loin. Son Territoire, « Le Grand Tableau », s'ouvre au dojo de la 3e ville et
 * monte jusqu'au niveau 3.
 *
 * Le héros n'est pas dans SORCIERS (ni dans la grille ni en ligne) : `definirHeros(p)` écrit sa fiche
 * dans SORCIER.come à partir du profil (sorts équipés, objets, niveau, pouvoirs, Territoire).
 * Module partagé, sans DOM.
 */
import { SORCIER, TERRITOIRES, INCANTATIONS } from './sorciers.js';
import { SECRETS } from './sorts.js';
import { REGLES_T, TERRITOIRE } from './regles.js';

export const HEROS = 'come';

const BASE = {
  id: HEROS, nom: 'Côme Lacraie', surnom: 'l’Apprenti', element: 'craie', voyage: true,
  couleurs: { robe: '#2e3b4e', accent: '#bfe6ff', peau: '#e8c0a0', cheveux: '#3a2414' }, chapeau: 'pointu',
  style: 'La craie : il dessine ses sorts dans l’air, et ce qu’il dessine existe. Ses sorts s’achètent de ville en ville.',
  ia: { distance: 9, feu: 0.45, eclair: 0.3, givre: 0.15, mine: 0.1, mur: 0.05 },
  frappe: 'Bâton de craie',
  devise: 'Tout ce que je dessine finit par exister.',
};

/** Le Grand Tableau, niveau par niveau (le niveau 0 : pas encore de Territoire). */
export const TABLEAU = [
  null,
  { duree: 840, regle: { dg: 1.15, lentK: 0.15 }, effet: 'L’arène devient un immense tableau noir : tes coups font plus mal, l’autre avance dans la poussière de craie.' },
  { duree: 960, regle: { dg: 1.2, lentK: 0.2, pluie: { toutes: 55, dg: 4, look: 'craie', v: 20, r: 0.3, guide: 0.05 } }, effet: 'Le tableau dure plus longtemps, et des traits de craie tombent du ciel sur l’autre.' },
  { duree: 1080, regle: { dg: 1.25, lentK: 0.25, vol: 0.15, pluie: { toutes: 45, dg: 5, look: 'craie', v: 22, r: 0.32, guide: 0.06 } }, effet: 'Le tableau complet : la pluie de craie redouble, tes coups te rendent de la vie, et ton ulti s’éveille : Le Dernier Trait.' },
];
const SECRET = { nom: 'Le Dernier Trait', texte: 'Un trait de craie immense qui traverse tout et fige l’autre.', genre: 'rayon', dg: 30, etourdi: 50, portee: 40, traverse: true, look: 'craie' };

/* ------------------------------------------------------------------ */
/* L'équipement                                                         */
/* ------------------------------------------------------------------ */

export const EMPLACEMENTS = { chapeau: '🎩 Chapeau', tenue: '🧥 Tenue', gants: '🧤 Gants', amulette: '📿 Amulette' };

/** Un objet : { id, nom, emp, ville, prix, bonus { pv, dg, vitesse, rec, recu, sorts }, look (affichage) }. */
export const OBJETS = [
  { id: 'bandeau-laine', nom: 'Bandeau de laine', emp: 'chapeau', ville: 1, prix: 50, bonus: { pv: 0.08 }, look: { tete: 'bandeau' } },
  { id: 'veste-voyage', nom: 'Veste de voyage', emp: 'tenue', ville: 1, prix: 60, bonus: { recu: 0.05 }, look: { tenue: 'gilet', manteau: '#5a4630', chemise: '#e4d8c0' } },
  { id: 'mitaines', nom: 'Mitaines', emp: 'gants', ville: 1, prix: 60, bonus: { dg: 0.06 }, look: { gants: 'bandes' } },
  { id: 'galet-perce', nom: 'Galet percé', emp: 'amulette', ville: 1, prix: 50, bonus: { rec: 0.05 }, look: {} },

  { id: 'plume-marin', nom: 'Chapeau à plume', emp: 'chapeau', ville: 2, prix: 110, bonus: { pv: 0.15 }, look: { tete: 'plume' } },
  { id: 'ciré', nom: 'Ciré du port', emp: 'tenue', ville: 2, prix: 130, bonus: { recu: 0.1 }, look: { tenue: 'cape', manteau: '#c89a20', chemise: '#20303a' } },
  { id: 'gants-cordage', nom: 'Gants de cordage', emp: 'gants', ville: 2, prix: 130, bonus: { dg: 0.12 }, look: { gants: 'gants' } },
  { id: 'boussole', nom: 'Boussole folle', emp: 'amulette', ville: 2, prix: 120, bonus: { vitesse: 0.05 }, look: { marques: ['joues'] } },

  { id: 'lampe-mineur', nom: 'Lampe de mineur', emp: 'chapeau', ville: 3, prix: 200, bonus: { pv: 0.22 }, look: { tete: 'lanterne' } },
  { id: 'tablier-cuir', nom: 'Tablier de cuir', emp: 'tenue', ville: 3, prix: 230, bonus: { recu: 0.15 }, look: { tenue: 'gi', manteau: '#4a2e1c', chemise: '#8ad8ff' } },
  { id: 'gantelets-cristal', nom: 'Gantelets de cristal', emp: 'gants', ville: 3, prix: 230, bonus: { dg: 0.18 }, look: { gants: 'pierre' } },
  { id: 'geode', nom: 'Géode chantante', emp: 'amulette', ville: 3, prix: 220, bonus: { rec: 0.12 }, look: { marques: ['bras'] } },

  { id: 'chapeau-astres', nom: 'Chapeau des astres', emp: 'chapeau', ville: 4, prix: 320, bonus: { pv: 0.3 }, look: { tete: 'anneaux' } },
  { id: 'cape-nuit', nom: 'Cape de nuit', emp: 'tenue', ville: 4, prix: 360, bonus: { recu: 0.2 }, look: { tenue: 'cape', manteau: '#101838', chemise: '#c8d8ff' } },
  { id: 'gants-comete', nom: 'Gants de comète', emp: 'gants', ville: 4, prix: 360, bonus: { dg: 0.25 }, look: { gants: 'gantelets' } },
  { id: 'astrolabe', nom: 'Astrolabe', emp: 'amulette', ville: 4, prix: 380, bonus: { vitesse: 0.08, rec: 0.1 }, look: { marques: ['visage'] } },

  { id: 'couronne-ivoire', nom: 'Couronne d’ivoire', emp: 'chapeau', ville: 5, prix: 480, bonus: { pv: 0.4 }, look: { tete: 'couronne' } },
  { id: 'robe-sceaux', nom: 'Robe des Sceaux', emp: 'tenue', ville: 5, prix: 540, bonus: { recu: 0.28 }, look: { tenue: 'long', manteau: '#f0ece0', chemise: '#2e3b4e' } },
  { id: 'gants-maitre', nom: 'Gants du Maître', emp: 'gants', ville: 5, prix: 540, bonus: { dg: 0.35 }, look: { gants: 'glaise' } },
  { id: 'craie-doree', nom: 'Craie dorée', emp: 'amulette', ville: 5, prix: 600, bonus: { rec: 0.18, sorts: 0.1 }, look: { marques: ['visage', 'bras', 'torse'] } },
];
export const OBJET = Object.fromEntries(OBJETS.map((o) => [o.id, o]));

/** Les sorts du héros : où les acheter et leur prix (les deux premiers sont donnés au départ). */
export const SORTS_HEROS = [
  { id: 'trait-craie', ville: 0, prix: 0 }, { id: 'pas-trace', ville: 0, prix: 0 },
  { id: 'cercle-craie', ville: 1, prix: 70 }, { id: 'mur-trace', ville: 1, prix: 60 },
  { id: 'fleche-craie', ville: 2, prix: 150 }, { id: 'gomme', ville: 2, prix: 130 },
  { id: 'craie-lourde', ville: 3, prix: 240 }, { id: 'lasso-trace', ville: 3, prix: 220 },
  { id: 'constellation', ville: 4, prix: 340 }, { id: 'onde-craie', ville: 4, prix: 300 }, { id: 'esquisse', ville: 4, prix: 280 },
  { id: 'grand-cercle', ville: 5, prix: 450 }, { id: 'double-trace', ville: 5, prix: 420 },
];
export const SORT_HEROS = Object.fromEntries(SORTS_HEROS.map((s) => [s.id, s]));

/* ------------------------------------------------------------------ */
/* Le dojo                                                              */
/* ------------------------------------------------------------------ */

/**
 * Une épreuve : { id, ville, nom, but (le texte), adv (sorcier), niveau, pv (vie de l'adversaire ×), regles,
 *   test { ev, n, joueur?, min? } (n événements du joueur) | { stat, n } | { k: 'vite', s } | { k: 'intact', pv },
 *   terr (niveau de Territoire prêté pendant l'épreuve), besoin (niveau de Territoire requis),
 *   pouvoir { nom, texte, bonus?, terr? } }.
 */
export const EPREUVES = [
  { id: 'souffle', ville: 1, nom: 'Le Second Souffle', but: 'Réussis 2 Fêlures (relance la frappe pile au moment de l’impact).', adv: 'bastien', niveau: 0, pv: 1.6, test: { ev: 'felure', n: 2 }, pouvoir: { nom: 'Second souffle', texte: '+1 esquive', bonus: { dash: 1 } } },
  { id: 'pied-leger', ville: 1, nom: 'Le Pied Léger', but: 'Gagne en moins de 50 secondes.', adv: 'maelle', niveau: 0, pv: 0.7, test: { k: 'vite', s: 50 }, pouvoir: { nom: 'Pied léger', texte: '+6 % de vitesse', bonus: { vitesse: 0.06 } } },
  { id: 'main-sure', ville: 2, nom: 'La Main Sûre', but: 'Pare 3 projectiles au bouclier (lève-le juste avant l’impact).', adv: 'maelle', niveau: 0, pv: 2, test: { ev: 'parade', n: 3 }, pouvoir: { nom: 'Main sûre', texte: '+15 % à la frappe', bonus: { frappe: 0.15 } } },
  { id: 'ecriture-vive', ville: 2, nom: 'L’Écriture Vive', but: 'Lance 15 sorts dans le même combat.', adv: 'tobias', niveau: 0, pv: 2, test: { stat: 'sorts', n: 15 }, pouvoir: { nom: 'Écriture vive', texte: 'Sorts rechargés 10 % plus vite', bonus: { rec: 0.1 } } },
  { id: 'tableau', ville: 3, nom: 'L’Épreuve du Tableau', but: 'Ta jauge est pleine : ouvre ton Territoire (touche Territoire), et ne te fais pas briser pendant le signe.', adv: 'vesna', niveau: 0, pv: 2, regles: { jauges: [100, 0] }, terr: 1, test: { ev: 'territoire-actif', n: 1 }, pouvoir: { nom: 'Le Grand Tableau', texte: 'Ton Territoire s’ouvre (niveau 1)', terr: 1 } },
  { id: 'peau-craie', ville: 3, nom: 'La Peau de Craie', but: 'Gagne en gardant plus de la moitié de ta vie.', adv: 'gedeon', niveau: 0, pv: 0.8, test: { k: 'intact', pv: 0.5 }, pouvoir: { nom: 'Peau de craie', texte: '−8 % de dégâts reçus', bonus: { recu: 0.08 } } },
  { id: 'tableau2', ville: 4, nom: 'La Bataille des Tableaux', but: 'Les deux jauges sont pleines : gagne la bataille de Territoires (frappe l’autre et martèle la touche Territoire).', adv: 'theo', niveau: 1, pv: 1.5, regles: { jauges: [100, 100], choc: 60 }, besoin: 1, test: { ev: 'bataille-fin', n: 1 }, pouvoir: { nom: 'Tableau II', texte: 'Territoire niveau 2 : plus long, une pluie de craie', terr: 2 } },
  { id: 'combo', ville: 4, nom: 'La Main Qui Danse', but: 'Monte un combo ×3 (enchaîne des attaques différentes, vite).', adv: 'nell', niveau: 0, pv: 2, test: { ev: 'combo', n: 1, min: 3 }, pouvoir: { nom: 'Craie vive', texte: '+10 % aux sorts', bonus: { sorts: 0.1 } } },
  { id: 'tableau3', ville: 5, nom: 'Le Dernier Trait', but: 'Ouvre ton Territoire, puis lance ton ulti, Le Dernier Trait (touche Ulti, sa jauge est pleine).', adv: 'lucie', niveau: 1, pv: 2, regles: { jauges: [100, 0], ultis: [100, 0] }, terr: 3, besoin: 2, test: { ev: 'secret', n: 1 }, pouvoir: { nom: 'Tableau III', texte: 'Territoire niveau 3 : vol de vie et Le Dernier Trait', terr: 3 } },
  { id: 'maitre', ville: 5, nom: 'Le Maître du Dojo', but: 'Gagne contre l’ordinateur difficile.', adv: 'ilian', niveau: 2, pv: 1, test: { k: 'vite', s: 999 }, pouvoir: { nom: 'Cœur de craie', texte: '+10 % de vie', bonus: { pv: 0.1 } } },
];
export const EPREUVE = Object.fromEntries(EPREUVES.map((e) => [e.id, e]));

/* ------------------------------------------------------------------ */
/* Les villes                                                           */
/* ------------------------------------------------------------------ */

const S = (acteurs, plans, o = {}) => ({ acteurs, plans, ...o });

/**
 * Une ville : { n, id, nom, arene, texte, x, y (sur la carte, en %), combats [{ id, niveau, pv }],
 *   gardien { id, niveau, pv, victoires }, arrivee (scènes), apres (scènes) }.
 */
export const VILLES = [
  {
    n: 1, id: 'brume', nom: 'Brume-Haute', arene: 'village', x: 14, y: 72, couleur: '#9fd8a0',
    texte: 'Le village de Côme, au pied de la montagne. On y apprend à tenir une craie avant de savoir lire.',
    combats: [{ id: 'maelle', niveau: 0, pv: 0.55 }, { id: 'selene', niveau: 0, pv: 0.6 }, { id: 'bastien', niveau: 0, pv: 0.65 }],
    gardien: { id: 'tobias', niveau: 0, pv: 0.75 },
    arrivee: [S(['come', 'tobias'], [
      { cam: 'titre', d: 4.5, t: 'Brume-Haute. Un village de pierre et de colombages, accroché à la montagne.', pose: { 1: 'cache' } },
      { cam: 'face0', d: 4, q: 0, t: 'Maîtresse Odile m’a donné un bâton de craie et un carnet de cinq pages vides.', pose: { 1: 'cache' } },
      { cam: 'face0', d: 4, q: 0, t: '« Fais signer chaque page par un Gardien des cinq cités. Alors tu seras Maître des Sceaux. »', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4.5, t: 'Sur la place, un colosse de granit attend, les bras croisés.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 3.5, q: 1, t: 'Tobias, Gardien de la Pierre. Un apprenti, hein ? Voyons si ta craie se casse.' },
      { cam: 'deux', d: 3.5, q: 0, t: 'Elle ne casse pas. Elle s’use, c’est tout. Mais elle dessine jusqu’au bout.' },
    ])],
    apres: [S(['come', 'tobias'], [
      { cam: 'deux', d: 3.5, t: 'Tobias pose un genou dans la poussière, et éclate de rire.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Ta craie a tenu. Donne ton carnet… voilà, la première page est signée.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Descends le canal jusqu’à Port-Lanterne. Et achète-toi un vrai chapeau, petit.' },
      { cam: 'contre0', d: 3.5, q: 0, t: 'Une page sur cinq. Le voyage commence pour de bon.', pose: { 0: 'victoire' } },
    ]), S(['come', 'silas'], [
      { cam: 'ciel', d: 4.5, t: 'Le soir même, une fumée grise descend la rue. Elle sent le bois brûlé et la colère.', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4, t: 'Un homme en sort, un foulard sur le visage.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 4.5, q: 1, t: 'Côme Lacraie. L’apprenti d’Odile. Je m’appelle Silas Fumerolle. Retiens bien ce nom.' },
      { cam: 'face1', d: 5, q: 1, t: 'Il y a dix ans, ta maîtresse a brisé le sceau de mon maître devant tout Ivoire. Il ne s’en est jamais relevé.' },
      { cam: 'face0', d: 3.5, q: 0, t: 'Je n’étais même pas né !' },
      { cam: 'face1', d: 5, q: 1, t: 'La fumée n’oublie rien. Je te suivrai de ville en ville. Et à la dernière page, je brûlerai ton carnet.' },
      { cam: 'large', d: 4, t: 'La fumée se disperse. Sur la porte de l’atelier, une marque noire, encore chaude.', pose: { 1: 'cache' }, fx: 'secousse' },
    ])],
  },
  {
    n: 2, id: 'port', nom: 'Port-Lanterne', arene: 'marche', x: 33, y: 48, couleur: '#ffb36a',
    texte: 'Un port sur le canal, mille lanternes sur l’eau. Les marchands y vendent de tout, même des sorts.',
    combats: [{ id: 'theo', niveau: 0, pv: 0.75 }, { id: 'margaux', niveau: 0, pv: 0.8 }, { id: 'pernelle', niveau: 0, pv: 0.85 }],
    gardien: { id: 'fergus', niveau: 1, pv: 0.9 },
    arrivee: [S(['come', 'fergus'], [
      { cam: 'titre', d: 4.5, t: 'Port-Lanterne. Des barques qui ne dorment jamais, des lanternes qui ne s’éteignent pas.', pose: { 1: 'cache' } },
      { cam: 'face0', d: 3.5, q: 0, t: 'Ça sent le sel, les épices et la cire chaude. Quel vacarme !', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4.5, t: 'Un vieux marin remonte le ponton, la mer dans les yeux.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 4, q: 1, t: 'Fergus Ressac. La marée efface tout ce qu’on dessine sur le sable, petit.' },
      { cam: 'deux', d: 3.5, q: 0, t: 'Alors je dessinerai plus vite que la marée.' },
    ])],
    apres: [S(['come', 'fergus'], [
      { cam: 'deux', d: 3.5, t: 'La vague retombe. Les traits de Côme sont toujours là.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Tes dessins ont tenu face à la vague. Ça, je ne l’avais jamais vu.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Va à Cristalbourg, sous la montagne. Leur dojo t’apprendra à ouvrir un Territoire.' },
      { cam: 'contre0', d: 3.5, q: 0, t: 'Deux pages signées !', pose: { 0: 'victoire' } },
    ])],
  },
  {
    n: 3, id: 'cristal', nom: 'Cristalbourg', arene: 'mine', x: 52, y: 70, couleur: '#8ad8ff',
    texte: 'Une ville creusée dans la montagne, éclairée par des cristaux qui chantent. Son dojo garde le secret des Territoires.',
    combats: [{ id: 'gedeon', niveau: 1, pv: 0.85 }, { id: 'vesna', niveau: 1, pv: 0.9 }, { id: 'corentin', niveau: 1, pv: 0.9 }],
    gardien: { id: 'aldric', niveau: 1, pv: 1 },
    arrivee: [S(['come', 'aldric'], [
      { cam: 'titre', d: 4.5, t: 'Cristalbourg. Des galeries sans fin, et des cristaux qui chantent quand on les frôle.', pose: { 1: 'cache' } },
      { cam: 'face0', d: 3.5, q: 0, t: 'On n’y voit rien… sauf ces reflets. Partout.', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4.5, t: 'Un reflet se détache de la paroi, et devient un homme.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 4, q: 1, t: 'Aldric. Un dessin, c’est un reflet sans lumière. Que veux-tu prouver ?' },
      { cam: 'deux', d: 3.5, q: 0, t: 'Que mes dessins font de l’ombre. Et que les ombres, ça cogne.' },
    ])],
    apres: [S(['come', 'aldric'], [
      { cam: 'deux', d: 3.5, t: 'Les miroirs d’Aldric se fendent, un à un.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Ta craie a rayé mon verre. Troisième page… signée.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4.5, q: 1, t: 'Monte à Haute-Étoile. Là-haut, on lit l’avenir dans les astres. Peut-être le tien.' },
      { cam: 'contre0', d: 3.5, q: 0, t: 'Trois pages. Plus que deux.', pose: { 0: 'victoire' } },
    ]), S(['come', 'silas'], [
      { cam: 'titre', d: 4.5, t: 'Cette nuit-là, l’auberge des mineurs brûle. Côme s’échappe de justesse, le carnet contre son cœur.', fx: 'flash', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4, t: 'Dans la fumée, Silas regarde les flammes sans bouger.', pose: { 1: 'entree' } },
      { cam: 'face0', d: 3.5, q: 0, t: 'Il y avait des gens, là-dedans ! Des mineurs qui n’ont rien fait !' },
      { cam: 'face1', d: 5, q: 1, t: 'Mon maître est mort l’hiver dernier. Seul. Il répétait le nom d’Odile, comme une prière à l’envers.' },
      { cam: 'face1', d: 4, q: 1, t: 'Tout le monde a fini par perdre quelque chose. À ton tour.' },
      { cam: 'face0', d: 4, q: 0, t: 'Ce n’est pas Odile que tu brûles, Silas. C’est toi.' },
      { cam: 'large', d: 4, t: 'Il disparaît. Derrière lui, la fumée dessine un mot qui s’efface : Ivoire.', pose: { 1: 'cache' } },
    ])],
  },
  {
    n: 4, id: 'etoile', nom: 'Haute-Étoile', arene: 'observatoire', x: 70, y: 34, couleur: '#c8a8ff',
    texte: 'Un observatoire au sommet du monde, sous une coupole ouverte. Les astronomes y dessinent le ciel.',
    combats: [{ id: 'rosalind', niveau: 1, pv: 0.95 }, { id: 'octave', niveau: 1, pv: 0.95 }, { id: 'gaspard', niveau: 1, pv: 1 }],
    gardien: { id: 'isaure', niveau: 1, pv: 1.25, victoires: 2 },
    arrivee: [S(['come', 'isaure'], [
      { cam: 'titre', d: 4.5, t: 'Haute-Étoile. Si haut que les étoiles passent à portée de main.', pose: { 1: 'cache' } },
      { cam: 'ciel', d: 4, q: 0, t: 'Toutes ces constellations… Quelqu’un les a dessinées, un jour ?', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4.5, t: 'Une femme descend lentement du ciel, comme si elle n’avait pas de poids.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 4, q: 1, t: 'Isaure. Dessine-moi une constellation, apprenti. Si elle tient en l’air, je signe.' },
      { cam: 'deux', d: 3.5, q: 0, t: 'Elle tiendra. Et elle tombera sur toi.' },
    ])],
    apres: [S(['come', 'isaure'], [
      { cam: 'deux', d: 3.5, t: 'Isaure retombe sur la coupole, essoufflée, souriante.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Ta constellation a tenu. Quatrième page.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4.5, q: 1, t: 'Reste Ivoire, la cité blanche. Clarisse t’y attend. Elle n’a jamais signé pour personne.' },
      { cam: 'contre0', d: 3.5, q: 0, t: 'Alors je serai le premier.', pose: { 0: 'victoire' } },
    ])],
  },
  {
    n: 5, id: 'ivoire', nom: 'Ivoire', arene: 'citadelle', x: 88, y: 16, couleur: '#ffe28a',
    texte: 'La cité blanche, au sommet d’ivoire. La Grande Gardienne y veille sur la dernière page.',
    combats: [{ id: 'lysandre', niveau: 1, pv: 1.2 }, { id: 'ilian', niveau: 1, pv: 1.2 }, { id: 'nell', niveau: 2, pv: 1 }],
    gardien: { id: 'clarisse', niveau: 2, pv: 1.4, victoires: 2 },
    arrivee: [S(['come', 'clarisse'], [
      { cam: 'titre', d: 4.5, t: 'Ivoire. Des tours blanches sous un soleil qui ne se couche jamais.', pose: { 1: 'cache' } },
      { cam: 'face0', d: 4, q: 0, t: 'Cinq villes. Quatre pages signées. Mon bâton de craie est tout petit, maintenant.', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4.5, t: 'La lumière se plie, et la Grande Gardienne apparaît.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 4, q: 1, t: 'Clarisse Midi. Beaucoup sont venus avec quatre pages. Aucun n’est reparti avec cinq.' },
      { cam: 'deux', d: 3.5, q: 0, t: 'Il me reste juste assez de craie pour une signature.', fx: 'flash' },
    ])],
    apres: [S(['come', 'clarisse'], [
      { cam: 'deux', d: 3.5, t: 'Le soleil d’Ivoire, pour la première fois, se voile.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4.5, q: 1, t: 'Cinquième page. Tu es Maître des Sceaux, Côme Lacraie.', pose: { 1: 'sonne' } },
      { cam: 'contre0', d: 4, q: 0, t: 'Maîtresse Odile ne va jamais me croire.', pose: { 0: 'victoire' } },
    ]), S(['come', 'silas'], [
      { cam: 'large', d: 4, t: 'Sur les marches d’Ivoire, la fumée attend. Comme promis.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 4, q: 1, t: 'Cinq pages. Donne-moi ce carnet, Lacraie. Je t’avais prévenu.' },
      { cam: 'face0', d: 4.5, q: 0, t: 'Tiens. Brûle-le, si ça te rend ton maître.', pose: { 0: 'garde' } },
      { cam: 'face1', d: 3.5, q: 1, t: '…', pose: { 1: 'sonne' } },
      { cam: 'face0', d: 5, q: 0, t: 'Ta vengeance, c’est de la fumée : elle pique les yeux, elle étouffe, et à la fin il ne reste rien.' },
      { cam: 'face0', d: 4.5, q: 0, t: 'Il reste des pages blanches à la fin du carnet. Écris-y son nom. Pas pour le venger. Pour t’en souvenir.' },
      { cam: 'face1', d: 4, q: 1, t: 'Il s’appelait Ambroise. Il dessinait des oiseaux.', pose: { 1: 'sonne' } },
      { cam: 'deux', d: 4.5, t: 'Silas écrit le nom, d’une main qui tremble. Puis il rend le carnet, et s’en va sans fumée.' },
    ]), S(['come'], [
      { cam: 'ciel', d: 4.5, t: 'Sur le chemin du retour, Côme dessine une porte dans le ciel.' },
      { cam: 'face0', d: 4, q: 0, t: 'Il reste des pages blanches dans le carnet. Tant mieux.', pose: { 0: 'victoire' } },
      { cam: 'large', d: 4.5, t: 'Fin du Voyage. Les villes t’attendent toujours : reviens t’y battre et t’équiper.' },
    ], { arene: 'village' })],
  },
];
export const VILLE = Object.fromEntries(VILLES.map((v) => [v.n, v]));

/* ------------------------------------------------------------------ */
/* Le profil (sauvegardé par l'affichage)                               */
/* ------------------------------------------------------------------ */

export function nouveauProfil() {
  return { or: 60, xp: 0, ville: 1, gardiens: {}, combats: {}, objets: [], porte: {}, sorts: ['trait-craie', 'pas-trace'], equipes: ['trait-craie', 'pas-trace', null, null], epreuves: {}, terr: 0, vus: {} };
}

/** Un profil lu sur le disque : les champs manquants reprennent leur valeur de départ. */
export function profilValide(p) {
  const n = nouveauProfil();
  if (!p || typeof p !== 'object') return n;
  const q = { ...n, ...p };
  for (const k of ['gardiens', 'combats', 'porte', 'epreuves', 'vus']) if (!q[k] || typeof q[k] !== 'object') q[k] = {};
  for (const k of ['objets', 'sorts']) if (!Array.isArray(q[k])) q[k] = n[k];
  q.objets = q.objets.filter((id) => OBJET[id]);
  q.sorts = q.sorts.filter((id) => SORT_HEROS[id]);
  q.equipes = [0, 1, 2, 3].map((i) => (Array.isArray(p.equipes) && q.sorts.includes(p.equipes[i]) ? p.equipes[i] : null));
  if (!q.equipes.some(Boolean)) q.equipes = n.equipes.slice();
  for (const emp in q.porte) if (!q.objets.includes(q.porte[emp])) delete q.porte[emp];
  q.or = Math.max(0, q.or | 0); q.xp = Math.max(0, q.xp | 0);
  q.ville = Math.min(5, Math.max(1, q.ville | 0)); q.terr = Math.min(3, Math.max(0, q.terr | 0));
  return q;
}

export const NIV_MAX = 15;
/** Le niveau d'après l'expérience : 40 pour le 2, 160 pour le 3, 360 pour le 4… */
export const niveauDe = (xp) => Math.min(NIV_MAX, 1 + Math.floor(Math.sqrt(xp / 40)));
export const xpPour = (n) => 40 * (n - 1) * (n - 1);

/** Tous les bonus du héros : niveau, objets portés, pouvoirs. */
export function bonusDe(p) {
  const b = { pv: 0, dg: 0, frappe: 0, sorts: 0, vitesse: 0, rec: 0, recu: 0, dash: 0 };
  const niv = niveauDe(p.xp);
  b.pv += 0.04 * (niv - 1); b.dg += 0.025 * (niv - 1);
  const ajouter = (o) => { for (const k in o) b[k] += o[k]; };
  for (const emp in p.porte) { const o = OBJET[p.porte[emp]]; if (o) ajouter(o.bonus); }
  for (const id in p.epreuves) { const e = EPREUVE[id]; if (p.epreuves[id] && e?.pouvoir.bonus) ajouter(e.pouvoir.bonus); }
  return b;
}

/** Écrit la fiche du héros dans SORCIER.come (avec le niveau de Territoire `terr`, celui du profil par défaut). */
export function definirHeros(p, terr = p.terr) {
  const b = bonusDe(p);
  const dessin = {};
  const marques = [];
  for (const emp of Object.keys(EMPLACEMENTS)) {
    const o = OBJET[p.porte[emp]];
    if (!o) continue;
    const { marques: mq, ...reste } = o.look;
    Object.assign(dessin, reste);
    if (mq) marques.push(...mq);
  }
  if (marques.length) dessin.marques = [...new Set(marques)];
  const T = TABLEAU[terr];
  const s = {
    ...BASE,
    mult: { pv: 1.1 + b.pv, vitesse: 1 + b.vitesse, frappe: (1 + b.dg) * (1 + b.frappe), sorts: 1.45 * (1 + b.dg) * (1 + b.sorts), feu: 1, eclair: 1, givre: 1, mur: 1, mine: 1, dash: b.dash, rec: Math.max(0.5, 1 - b.rec), recu: Math.max(0.5, 1 - b.recu) },
    sorts: p.equipes.slice(0, 4),
    dessin,
    territoire: { k: 'tableau', nom: 'Le Grand Tableau', effet: T ? T.effet : 'Pas encore : le dojo de Cristalbourg t’apprendra à l’ouvrir.', signe: 'trace', ciel: '#0c1714', brume: '#22403a', sol: '#14241e', lumiere: '#e8f4ff', ferme: !T, duree: T ? T.duree : TERRITOIRE.duree, niveau: terr },
  };
  SORCIER[HEROS] = s;
  INCANTATIONS.tableau = ['Un trait, puis un autre.', 'Ce que je dessine devient vrai.', 'Ouvre-toi, Grand Tableau.'];
  TERRITOIRES.tableau = { ...s.territoire, sorcier: HEROS, couleur: s.couleurs.accent, incantation: INCANTATIONS.tableau };
  REGLES_T.tableau = T ? T.regle : {};
  if (terr >= 3) SECRETS[HEROS] = SECRET; else delete SECRETS[HEROS];
  return s;
}

/* ------------------------------------------------------------------ */
/* Ce qu'on fait dans une ville                                         */
/* ------------------------------------------------------------------ */

export const villeOuverte = (p, n) => n >= 1 && n <= p.ville;

/** Acheter un objet ou un sort : rend { ok, p, texte }. Le profil n'est pas modifié en cas d'échec. */
export function acheter(p, id) {
  const o = OBJET[id], sp = SORT_HEROS[id];
  const ville = o ? o.ville : sp ? sp.ville : 0;
  const prix = o ? o.prix : sp ? sp.prix : 0;
  if (!o && !sp) return { ok: false, p, texte: 'Inconnu.' };
  if (!villeOuverte(p, ville)) return { ok: false, p, texte: 'Pas encore dans cette ville.' };
  const deja = o ? p.objets.includes(id) : p.sorts.includes(id);
  if (deja) return { ok: false, p, texte: 'Déjà à toi.' };
  if (p.or < prix) return { ok: false, p, texte: `Il te manque ${prix - p.or} pièces.` };
  const q = { ...p, or: p.or - prix };
  if (o) { q.objets = [...p.objets, id]; q.porte = { ...p.porte, [o.emp]: id }; }
  else {
    q.sorts = [...p.sorts, id];
    const libre = p.equipes.indexOf(null);
    if (libre >= 0) { q.equipes = p.equipes.slice(); q.equipes[libre] = id; }
  }
  return { ok: true, p: q, texte: `${o ? o.nom : 'Sort appris'} !` };
}

/** Porter un objet (ou l'enlever s'il est déjà porté). */
export function porter(p, id) {
  const o = OBJET[id];
  if (!o || !p.objets.includes(id)) return p;
  const porte = { ...p.porte };
  if (porte[o.emp] === id) delete porte[o.emp]; else porte[o.emp] = id;
  return { ...p, porte };
}

/** Mettre un sort dans l'emplacement i (0 à 3) ; s'il était déjà ailleurs, les deux s'échangent. Un emplacement au moins garde un sort. */
export function equiperSort(p, i, id) {
  if (i < 0 || i > 3 || (id && !p.sorts.includes(id))) return p;
  const e = p.equipes.slice();
  const j = id ? e.indexOf(id) : -1;
  if (j >= 0) e[j] = e[i];
  e[i] = id || null;
  if (!e.some(Boolean)) return p;
  return { ...p, equipes: e };
}

/** Le combat d'une ville : k = 0, 1, 2 (combats) ou 'gardien'. Options pour creerCombat. */
export function combatVille(n, k) {
  const v = VILLE[n];
  const a = k === 'gardien' ? v.gardien : v.combats[k];
  return { mode: 'duel', sorciers: [HEROS, a.id], controles: ['humain', 'ia'], niveaux: [1, a.niveau], arene: v.arene, regles: { victoires: a.victoires || 1, pv: [1, a.pv] } };
}

/** La récompense d'une victoire (moins quand on rejoue un combat déjà gagné). */
export function recompense(p, n, k) {
  const gardien = k === 'gardien';
  const cle = `${n}-${k}`;
  const deja = gardien ? !!p.gardiens[n] : (p.combats[cle] || 0) > 0;
  let or = gardien ? 150 * n : 25 + 25 * n;
  let xp = gardien ? 120 * n : 30 + 20 * n;
  if (deja) { or = Math.round(or * 0.4); xp = Math.round(xp * 0.5); }
  return { or, xp };
}

/** Une victoire : l'or, l'expérience, la ville suivante après le Gardien. Rend { p, or, xp, niveau (nouveau niveau ou 0), ville (ville ouverte ou 0) }. */
export function gagner(p, n, k) {
  const r = recompense(p, n, k);
  const avant = niveauDe(p.xp);
  const q = { ...p, or: p.or + r.or, xp: p.xp + r.xp, gardiens: { ...p.gardiens }, combats: { ...p.combats } };
  let ville = 0;
  if (k === 'gardien') {
    q.gardiens[n] = true;
    if (n < 5 && q.ville <= n) { q.ville = n + 1; ville = n + 1; }
  } else q.combats[`${n}-${k}`] = (q.combats[`${n}-${k}`] || 0) + 1;
  const apres = niveauDe(q.xp);
  return { p: q, or: r.or, xp: r.xp, niveau: apres > avant ? apres : 0, ville };
}

/** Une épreuve du dojo est-elle ouverte ? (sa ville atteinte, le Territoire qu'il lui faut). */
export const epreuveOuverte = (p, e) => villeOuverte(p, e.ville) && (e.besoin ?? 0) <= p.terr;

/** L'épreuve réussie : le pouvoir (et le Territoire) est gagné. */
export function reussir(p, id) {
  const e = EPREUVE[id];
  if (!e) return p;
  const q = { ...p, epreuves: { ...p.epreuves, [id]: true } };
  if (e.pouvoir.terr) q.terr = Math.max(p.terr, e.pouvoir.terr);
  return q;
}

/** Le combat d'une épreuve (options pour creerCombat). */
export function combatEpreuve(e) {
  return { mode: 'duel', sorciers: [HEROS, e.adv], controles: ['humain', 'ia'], niveaux: [1, e.niveau], arene: VILLE[e.ville].arene, regles: { victoires: 1, pv: [1, e.pv], ...(e.regles || {}) } };
}

/** Le but de l'épreuve est-il atteint ? compte = nombre d'événements qui comptent ; m = le combat. fini : le combat est terminé. */
export function butAtteint(e, m, compte, fini = false) {
  const t = e.test;
  if (t.ev) return compte >= t.n;
  if (t.stat) return (m.c[0].stats[t.stat] || 0) >= t.n;
  if (!fini || m.gagnant !== 0) return false;
  if (t.k === 'vite') return t.s >= 999 || m.chrono / 60 <= t.s;
  if (t.k === 'intact') return m.c[0].pv / m.c[0].pvMax > t.pv;
  return false;
}

/** Un événement compte-t-il pour l'épreuve ? */
export const evCompte = (e, ev) => !!e.test.ev && ev.type === e.test.ev && ev.joueur === 0 && (e.test.min == null || (ev.n ?? 0) >= e.test.min);

// La fiche de départ, pour que SORCIER.come existe dès le chargement.
definirHeros(nouveauProfil());

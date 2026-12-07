/**
 * SCEAU — le mode histoire : « La Chronique des Dix Sceaux ». Dix chapitres : une cinématique avant,
 * un combat (règles du chapitre), une cinématique après ; certains débloquent un sorcier.
 *
 * Un chapitre : { n, titre, arene, heros, adversaire (sorcier) ou boss, niveau (ordinateur 0-2), difficulte (boss),
 *   regles (voir creerCombat : victoires, choc, jauges, pv), vide (l'adversaire a les yeux blancs : Nihil l'a « vidé »),
 *   tenues [héros, adversaire] (seconde tenue), debloque (id du sorcier gagné), avant, apres }.
 * Une scène : { arene?, acteurs: [id, id] (ou [id] + boss), boss?, vide?, tenues?, plans }.
 * Un plan : { cam, d (secondes), q (qui parle : 0, 1, ou rien pour le récit), t (le texte), pose { 0, 1 }, fx, pos }.
 *   cam : large, ciel, deux, face0, face1, dos0, dos1, contre0, contre1, approche0, approche1, titre.
 *   pose : garde, entree, victoire, signe, ko, sonne. fx : fissure, vide, secousse, flash, bataille, territoire0, territoire1.
 */

const S = (acteurs, plans, o = {}) => ({ acteurs, plans, ...o });

export const CHAPITRES = [
  {
    n: 1, titre: 'La Première Fêlure', arene: 'village', heros: 'ysolde', adversaire: 'ombeline', niveau: 0, regles: { victoires: 1 }, vide: true,
    avant: [S(['ysolde', 'ombeline'], [
      { cam: 'titre', d: 4.5, t: 'Il y a dix Sceaux. Dix serrures posées sur le monde, pour que la magie ne déborde pas.', pose: { 1: 'cache' } },
      { cam: 'ciel', d: 4, t: 'Cette nuit-là, au-dessus de Brume-Haute, le premier s’est fissuré.', fx: 'fissure', pose: { 1: 'cache' } },
      { cam: 'face0', d: 3.5, q: 0, t: 'Ce bruit… On dirait du verre qui casse, là-haut, dans le ciel.', pose: { 1: 'cache' } },
      { cam: 'large', d: 4.5, t: 'La forge est ouverte. Le feu brûle encore. Mais devant l’enclume, il n’y a plus personne.', pose: { 1: 'cache' } },
      { cam: 'face0', d: 3.5, q: 0, t: 'Papa ? … Papa !', pose: { 1: 'cache' } },
      { cam: 'contre0', d: 4.5, t: 'Sur l’enclume, son marteau. Et une trace blanche, comme si quelqu’un avait gommé l’air.', pose: { 1: 'cache' }, fx: 'vide' },
      { cam: 'face0', d: 4, q: 0, t: 'Qui que tu sois… je te trouverai. Et je te ferai payer.', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 5, t: 'Une silhouette sort de la brume. Ses yeux sont blancs. Vides.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 3.5, q: 1, t: 'Il n’y a… plus rien… derrière moi.' },
      { cam: 'deux', d: 4, q: 0, t: 'Ombeline ? Réveille-toi ! … Très bien. Je vais te réveiller moi-même.', fx: 'secousse' },
    ])],
    apres: [S(['ysolde', 'ombeline'], [
      { cam: 'deux', d: 4, t: 'Le blanc quitte ses yeux comme une marée qui se retire.', pose: { 1: 'ko' } },
      { cam: 'face1', d: 4, q: 1, t: 'Ysolde… Un homme tout blanc. Il m’a regardée, et j’ai oublié mon propre nom.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'face1', d: 3.5, q: 1, t: 'Il a dit qu’il effacerait les dix Sceaux. Un par un.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'face1', d: 4, q: 1, t: 'Ton père… Il s’est mis entre lui et moi. Il m’a dit de courir.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'contre0', d: 4, q: 0, t: 'Alors je protégerai les Sceaux. Un par un. Et au dernier, il paiera pour mon père.', pose: { 0: 'victoire' }, vide: [false, false] },
      { cam: 'ciel', d: 4, t: 'Très loin de là, au fond de la Faille du Néant, quelqu’un sourit.', fx: 'vide', vide: [false, false] },
    ])],
  },
  {
    n: 2, titre: 'Les Fils d’Argent', arene: 'lanternes', heros: 'ysolde', adversaire: 'ninon', niveau: 1, regles: { victoires: 1 }, vide: true, debloque: 'ninon',
    avant: [S(['ysolde', 'ninon'], [
      { cam: 'titre', d: 4, t: 'Le deuxième Sceau dort sous le Sanctuaire des Lanternes.' },
      { cam: 'contre1', d: 4, t: 'Des fils pendent de chaque lanterne. Ils vibrent, comme si quelqu’un en jouait.', pose: { 1: 'signe' } },
      { cam: 'face1', d: 3.5, q: 1, t: 'Approche. Chaque pas que tu fais tend un fil de plus.' },
      { cam: 'face0', d: 4, q: 0, t: 'Tu es la Tisseuse… Ninon. Tu gardais ce Sceau. Pourquoi le livrer ?' },
      { cam: 'face1', d: 4, q: 1, t: 'Je ne garde plus rien. On m’a… défaite. Maille après maille.' },
      { cam: 'deux', d: 3, t: 'Les lanternes s’éteignent une à une.', fx: 'secousse' },
    ])],
    apres: [S(['ysolde', 'ninon'], [
      { cam: 'deux', d: 3.5, t: 'Le dernier fil blanc se rompt.', pose: { 1: 'ko' } },
      { cam: 'face1', d: 4.5, q: 1, t: 'Il m’a retiré la mémoire comme on défait un tricot. Je me souviens de tout, maintenant.', vide: [false, false] },
      { cam: 'face1', d: 3.5, q: 1, t: 'Je viens avec toi. Cet homme me doit des fils.', pose: { 1: 'victoire' }, vide: [false, false] },
    ])],
  },
  {
    n: 3, titre: 'Le Cœur de la Machine', arene: 'mine', heros: 'ninon', adversaire: 'barnabe', niveau: 1, regles: { victoires: 1, choc: 1200 }, vide: true, debloque: 'barnabe',
    avant: [S(['ninon', 'barnabe'], [
      { cam: 'titre', d: 4, t: 'Sous la montagne, une machine bat comme un cœur. C’est le troisième Sceau.' },
      { cam: 'approche1', d: 4.5, q: 1, t: 'Tic. Tac. Le temps du monde… s’arrête… ici.', pose: { 1: 'entree' } },
      { cam: 'face0', d: 4, q: 0, t: 'Barnabé ! C’est toi qui as construit cette horloge pour garder le Sceau !' },
      { cam: 'large', d: 5, t: 'Quand deux sorciers ouvrent leur Territoire au même instant, deux mondes se heurtent. Un seul reste debout.', fx: 'bataille' },
      { cam: 'face0', d: 3.5, q: 0, t: 'Si son monde avance, le mien recule. Alors tiens bon, Ninon.', fx: 'bataille', pose: { 0: 'signe' } },
    ])],
    apres: [S(['ninon', 'barnabe'], [
      { cam: 'deux', d: 3.5, t: 'Les engrenages s’arrêtent. Puis repartent, dans le bon sens.', pose: { 1: 'ko' } },
      { cam: 'face1', d: 4, q: 1, t: 'Ma tête… Il est venu avec une gomme. Une gomme grande comme un pont.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'face1', d: 4.5, q: 1, t: 'Il s’appelle Aurèle Nihil. Il dit qu’avant les Sceaux, le monde était blanc. Propre.', vide: [false, false] },
      { cam: 'face0', d: 3.5, q: 0, t: 'Propre, vide… Pour lui, c’est pareil.', vide: [false, false] },
    ])],
  },
  {
    n: 4, titre: 'Le Sel des Larmes', arene: 'dunes', heros: 'barnabe', adversaire: 'salome', niveau: 1, regles: { victoires: 1, jauges: [40, 100] }, vide: true, debloque: 'salome',
    avant: [S(['barnabe', 'salome'], [
      { cam: 'titre', d: 4, t: 'Le quatrième Sceau est enfoui sous des ruines que le sable a mangées.' },
      { cam: 'contre1', d: 4, t: 'Une femme se tient au milieu. Tout ce qu’elle touche devient du sel.', pose: { 1: 'signe' } },
      { cam: 'face1', d: 3.5, q: 1, t: 'Le sel garde tout. Il gardera aussi ton silence.' },
      { cam: 'face0', d: 4.5, q: 0, t: 'Salomé Grisel… Tu as gardé ce Sceau pendant trois siècles. Ne le jette pas maintenant !' },
      { cam: 'face1', d: 4, q: 1, t: 'Trois siècles… C’est long, trois siècles. Il m’a promis le repos.' },
      { cam: 'deux', d: 3, t: 'Sa jauge est déjà pleine. Elle n’attendra pas.', fx: 'secousse' },
    ])],
    apres: [S(['barnabe', 'salome'], [
      { cam: 'face1', d: 4, q: 1, t: 'Le repos qu’il promet… c’est l’oubli. J’ai failli le goûter.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'face0', d: 3.5, q: 0, t: 'Viens. On a besoin de quelqu’un qui sait garder les choses.', vide: [false, false] },
      { cam: 'face1', d: 4, q: 1, t: 'Alors je garderai votre courage. Il commence à manquer de sel.', pose: { 1: 'victoire' }, vide: [false, false] },
    ])],
  },
  {
    n: 5, titre: 'La Bibliothèque Effacée', arene: 'bibliotheque', heros: 'salome', adversaire: 'philemon', niveau: 1, regles: { victoires: 1, choc: 900 }, vide: true, debloque: 'philemon',
    avant: [S(['salome', 'philemon'], [
      { cam: 'titre', d: 4.5, t: 'Dans la Grande Bibliothèque, les livres se vident. Les mots tombent des pages comme de la poussière.' },
      { cam: 'face1', d: 3.5, q: 1, t: 'Rien ne se perd… tout s’efface.' },
      { cam: 'face0', d: 3.5, q: 0, t: 'Philémon ! Tu as écrit la moitié de ces livres !' },
      { cam: 'face1', d: 3.5, q: 1, t: 'Et j’ai oublié lesquels. C’est… reposant.' },
      { cam: 'large', d: 4.5, t: 'Le sel contre l’argent : deux Territoires, un seul monde.', fx: 'bataille' },
    ])],
    apres: [S(['salome', 'philemon'], [
      { cam: 'face1', d: 4.5, q: 1, t: 'J’ai lu son nom dans le plus vieux livre d’ici. Aurèle Nihil. Le tout premier sorcier.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'face1', d: 3.5, q: 1, t: 'C’est lui qui a posé les dix Sceaux. Et il le regrette.', vide: [false, false] },
      { cam: 'face0', d: 3, q: 0, t: 'Il veut défaire son propre travail ?', vide: [false, false] },
      { cam: 'face1', d: 4.5, q: 1, t: 'Il veut revenir à la page blanche. Et il a réveillé ce qui dort sous les Sceaux.', vide: [false, false], fx: 'secousse' },
    ])],
  },
  {
    n: 6, titre: 'Le Géant Réveillé', arene: 'cirque', heros: 'philemon', boss: 'megalithe', difficulte: 1,
    avant: [S(['philemon'], [
      { cam: 'titre', d: 4, t: 'Le sixième Sceau n’est pas un objet. C’est un géant de pierre, endormi depuis toujours.' },
      { cam: 'contre1', d: 4, t: 'Nihil a effacé son sommeil.', fx: 'secousse' },
      { cam: 'face0', d: 4, q: 0, t: 'Un géant de runes… Bon. Tout se transforme. Même une montagne.' },
    ], { boss: 'megalithe' })],
    apres: [S(['philemon'], [
      { cam: 'large', d: 4, t: 'Le géant s’effondre, et se rendort sous un ciel enfin calme.' },
      { cam: 'contre0', d: 3.5, q: 0, t: 'Six Sceaux sur dix. Il en reste quatre, et il le sait.', pose: { 0: 'victoire' } },
    ], { boss: 'megalithe', bossKo: true })],
  },
  {
    n: 7, titre: 'Le Colisée des Vidés', arene: 'colisee', heros: 'corentin', adversaire: 'hector', niveau: 2, regles: { victoires: 1, pv: [1, 1.15] }, vide: true,
    avant: [S(['corentin', 'hector'], [
      { cam: 'titre', d: 4.5, t: 'Au Colisée, les gradins sont pleins. Pleins de sorciers aux yeux blancs, qui ne crient pas.' },
      { cam: 'approche1', d: 4, q: 1, t: 'Personne… ne sort… sans ma clé.', pose: { 1: 'entree' } },
      { cam: 'face0', d: 4, q: 0, t: 'Hector, c’est moi, Corentin ! On a traversé la Guerre des Orages ensemble !' },
      { cam: 'face1', d: 3, q: 1, t: 'La guerre… quelle guerre…' },
      { cam: 'contre0', d: 3, q: 0, t: 'Bon. Je vais te la rappeler.', fx: 'flash' },
    ])],
    apres: [S(['corentin', 'hector'], [
      { cam: 'face1', d: 4.5, q: 1, t: 'Je ne suis pas le seul. Il a vidé tous ceux qui gardaient un Sceau.', pose: { 1: 'sonne' }, vide: [false, false] },
      { cam: 'contre0', d: 3, q: 0, t: 'Pas tous. Il reste nous.', pose: { 0: 'victoire' }, vide: [false, false] },
    ])],
  },
  {
    n: 8, titre: 'La Méduse d’Orage', arene: 'abysses', heros: 'fergus', boss: 'meduse', difficulte: 1,
    avant: [S(['fergus'], [
      { cam: 'titre', d: 4.5, t: 'Au fond du Récif, le huitième Sceau brille dans le ventre d’une méduse géante.' },
      { cam: 'face0', d: 4, q: 0, t: 'La mer m’a appelé. Elle n’aime pas ce qui flotte dans ses abysses.' },
      { cam: 'contre1', d: 4, t: 'Nébuline s’éveille, et la foudre court dans l’eau.', fx: 'flash' },
    ], { boss: 'meduse' })],
    apres: [S(['fergus'], [
      { cam: 'large', d: 4, t: 'La méduse se dissout en mille lumières. Le Sceau remonte vers la surface.' },
      { cam: 'contre0', d: 3.5, q: 0, t: 'Huit. La marée est de notre côté, maintenant.', pose: { 0: 'victoire' } },
    ], { boss: 'meduse', bossKo: true })],
  },
  {
    n: 9, titre: 'Le Cimetière des Sceaux Brisés', arene: 'cimetiere', heros: 'ysolde', adversaire: 'ysolde', niveau: 2, regles: { victoires: 1, choc: 900 }, vide: true, tenues: [false, true],
    avant: [S(['ysolde', 'ysolde'], [
      { cam: 'titre', d: 4.5, t: 'Ici reposent les Sceaux que personne n’a su garder. Le neuvième est le dernier debout.' },
      { cam: 'approche1', d: 4, t: 'Quelqu’un l’attend devant. Quelqu’un qui a son visage.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 3.5, q: 1, t: 'Tu es fatiguée, Ysolde. Je le sais : je suis toi.' },
      { cam: 'face0', d: 3.5, q: 0, t: 'Avec quoi est-ce qu’il t’a fabriquée ? Mes doutes ?' },
      { cam: 'face1', d: 3.5, q: 1, t: 'Avec tout ce que tu as oublié. Et tu as beaucoup oublié.' },
      { cam: 'face1', d: 5, q: 1, t: 'Tu ne protèges pas les Sceaux. Tu cherches un homme à brûler. Ta Forge, maintenant, c’est la vengeance.' },
      { cam: 'face0', d: 3.5, q: 0, t: 'Tais-toi.', pose: { 0: 'sonne' } },
      { cam: 'face1', d: 4, q: 1, t: 'Si tu gagnes là-bas, tu deviendras moi. Une Ysolde qui ne fait plus que brûler.' },
      { cam: 'large', d: 4.5, t: 'Deux Forges face à face. Le même feu, deux volontés.', fx: 'bataille' },
    ], { tenues: [false, true] })],
    apres: [S(['ysolde', 'ysolde'], [
      { cam: 'face0', d: 4, q: 0, t: 'Je n’ai rien oublié. J’ai choisi ce que je gardais.', pose: { 1: 'ko' } },
      { cam: 'face0', d: 4.5, q: 0, t: 'Mon père forgeait des outils. Jamais des armes. Il disait qu’une lame, ça ne répare rien.', pose: { 1: 'ko' } },
      { cam: 'ciel', d: 4, t: 'Le ciel se déchire. Une main blanche écarte les nuages.', fx: 'fissure', pose: { 1: 'cache' } },
      { cam: 'contre0', d: 4.5, t: '« Viens, Ysolde. Le dixième Sceau t’attend. Et moi aussi. »', fx: 'vide', pose: { 1: 'cache' } },
    ], { tenues: [false, true] })],
  },
  {
    n: 10, titre: 'Le Monde Blanc', arene: 'faille', heros: 'ysolde', adversaire: 'nihil', niveau: 2, regles: { victoires: 2, choc: 240, pv: [1, 1.15] }, debloque: 'nihil',
    avant: [S(['ysolde', 'nihil'], [
      { cam: 'titre', d: 4.5, t: 'La Faille du Néant. Le bout du monde, là où la couleur s’arrête.', pose: { 1: 'cache' } },
      { cam: 'approche1', d: 4.5, t: 'Il était là avant tous les autres.', pose: { 1: 'entree' } },
      { cam: 'face1', d: 5, q: 1, t: 'J’ai posé les dix Sceaux, Ysolde. J’avais tort. Le monde déborde de bruit, de peur, de couleurs.' },
      { cam: 'face1', d: 3, q: 1, t: 'Une page blanche ne souffre pas.' },
      { cam: 'face0', d: 3.5, q: 0, t: 'Une page blanche ne vit pas non plus.' },
      { cam: 'large', d: 5, t: 'Dès le premier instant, deux mondes s’ouvrent : la Forge contre le Monde Blanc.', fx: 'bataille' },
      { cam: 'contre0', d: 3, q: 0, t: 'Brûle, Forge !', pose: { 0: 'signe' }, fx: 'bataille' },
    ])],
    apres: [S(['ysolde', 'nihil'], [
      { cam: 'deux', d: 4, t: 'Le blanc se fissure. Dedans, il y a des couleurs.', pose: { 1: 'ko' }, fx: 'fissure' },
      { cam: 'face1', d: 3.5, q: 1, t: 'Pourquoi… est-ce que c’est chaud ?', pose: { 1: 'sonne' } },
      { cam: 'contre0', d: 4, q: 0, t: 'Je pourrais te brûler. Pour mon père. Pour tous ceux que tu as vidés.', pose: { 0: 'signe', 1: 'ko' } },
      { cam: 'face1', d: 4, q: 1, t: 'Fais-le. Le blanc reviendra par toi. Il revient toujours par ceux qui se vengent.', pose: { 1: 'sonne' } },
      { cam: 'face0', d: 3.5, q: 0, t: 'Rends-moi mon père.', pose: { 1: 'sonne' } },
      { cam: 'face1', d: 4.5, q: 1, t: 'Je ne peux pas. Ce que j’efface ne revient jamais. C’est pour ça que je suis si seul.', pose: { 1: 'sonne' } },
      { cam: 'deux', d: 5, t: 'Ysolde lève la main. Les flammes montent. Puis elles retombent, lentement, comme on pose un outil.', pose: { 1: 'sonne' } },
      { cam: 'face0', d: 4.5, q: 0, t: 'C’est le feu. Il ne détruit pas tout. Parfois, il réchauffe.' },
    ]), S(['nihil', 'ysolde'], [
      { cam: 'titre', d: 5, t: 'Les dix Sceaux brillent à nouveau. Et dans la Citadelle Blanche, quelqu’un apprend à peindre.' },
      { cam: 'large', d: 5, t: 'Sa première toile : une forge, un feu, et un homme devant l’enclume. Il l’a peint de mémoire, pour Ysolde.', pose: { 1: 'cache' } },
      { cam: 'contre0', d: 4.5, q: 0, t: 'Une couleur par jour. C’est un début.', pose: { 0: 'victoire', 1: 'cache' } },
    ], { arene: 'citadelle' })],
  },
];

export const CHAPITRE = Object.fromEntries(CHAPITRES.map((c) => [c.n, c]));

/** Le chapitre est-il ouvert ? Le premier toujours, les autres quand le précédent est fait. */
export const chapitreOuvert = (n, faits) => n === 1 || faits.includes(n - 1);

/** Le chapitre qui débloque un sorcier (ou null). */
export const debloqueAu = (id) => CHAPITRES.find((c) => c.debloque === id)?.n ?? null;

/** Les options de creerCombat pour le combat d'un chapitre (le joueur est toujours à gauche). */
export function combatDe(ch) {
  if (ch.boss) return { mode: 'boss', sorciers: [ch.heros], controles: ['humain'], boss: ch.boss, difficulte: ch.difficulte ?? 1, arene: ch.arene };
  return { mode: 'duel', sorciers: [ch.heros, ch.adversaire], controles: ['humain', 'ia'], niveaux: [1, ch.niveau ?? 1], arene: ch.arene, regles: ch.regles || null };
}

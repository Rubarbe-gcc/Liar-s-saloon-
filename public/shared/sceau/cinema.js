/**
 * SCEAU — le Cinéma : la série « Les Carnets de Côme » (un épisode chaque samedi) et le film « La Nuit sans Craie ».
 * Des scènes de cinématique (S, R, D), plus les scènes d'action : { combat: { niveaux, regles, heros } }
 * = un vrai combat entre deux ordinateurs, filmé par la caméra du jeu, avec des répliques par-dessus.
 * Tout est inventé : personnages, lieux, histoire.
 */

import { pas, mettreATerre } from './combat.js';
import { MANCHE } from './regles.js';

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
export function arbitre(m, gagnant) {
  m.duree = Infinity;
  const stop = gagnant === 'stop';
  const perdant = gagnant === 0 || gagnant === 1 ? 1 - gagnant : -1;
  m.regles.tenir = [true, true];
  const calme = [0, 0];   // après s'être relevé, 25 s où l'on encaisse encore mieux (pas deux chutes coup sur coup)
  return {
    perdant, stop,
    /** Le combat est fini (K.O. de la finale). */
    tombe: () => !stop && m.phase === 'fin-manche',
    /** Le scénario fait tomber e : il se relèvera sur place. Rend l'événement à montrer. */
    chute(e) {
      const c = m.c[e];
      if (c.pv <= 0 || m.phase !== 'combat') return [];
      mettreATerre(m, c);
      return [{ type: 'ko', joueur: e, src: 1 - e, x: c.x, y: c.y, chute: true }];
    },
    pas(final) {
      if (m.phase === 'fin-manche' && m.t >= MANCHE.fin - 2) return [];
      final = final && !stop;
      if (final && m.phase === 'combat') {
        for (const e of perdant >= 0 ? [perdant] : [0, 1]) { const c = m.c[e]; if (c.pv > 0) c.pv = Math.min(c.pv, c.pvMax * 0.3); c.jauge = 0; m.regles.tenir[e] = false; }
        if (perdant >= 0) { const v = m.c[gagnant]; if (v.pv > 0) v.pv = Math.max(v.pv, v.pvMax * 0.45); }
      }
      const avant = m.c.map((c) => c.pv);
      const evs = pas(m, [0, 0]);
      for (const ev of evs) if (ev.type === 'releve') calme[ev.joueur] = m.f + 25 * 60;
      m.c.forEach((c, e) => {
        const d = avant[e] - c.pv;
        if (c.pv <= 0 || d <= 0) return;
        if (!m.regles.tenir[e]) c.pv = Math.max(0.5, c.pv - d * 2);    // en finale
        else c.pv = avant[e] - d * ENCAISSE * (m.f < calme[e] ? 0.3 : 1); // pendant les dialogues : on encaisse longtemps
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
function A(a, b, arene, duree, lignes, { heros, niveaux = [1, 1], pv = [2.4, 2.4], regles = {}, vide, graine, gagnant } = {}) {
  const d = duree / lignes.length;
  return {
    acteurs: [a, b], arene, vide,
    combat: { heros, niveaux, graine, gagnant, regles: { pv, ...regles } },
    plans: lignes.map((l) => (typeof l === 'string' ? { cam: 'jeu', d, t: l } : Array.isArray(l) ? { cam: 'jeu', d, q: l[0], t: l[1], ...l[2] } : { cam: 'jeu', d, ...l })),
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
    D(0, 'face0', 3, 'Ce sera moi. Forcément moi.', vi(0)),
  ]),
  S(['come', 'pernelle'], 'village', [
    R('large', 4, 'Une grue de papier se pose sur son épaule. Puis dix. Puis cent.', ca),
    D(1, 'approche1', 4, 'Forcément toi ? Tu parles tout seul, maintenant, Lacraie ?', en(1)),
    D(0, 'face0', 3, 'Pernelle. Évidemment.'),
    R('contre1', 4, 'Pernelle Origami. L’autre apprentie. Celle qui plie le vent en quatre.'),
    D(1, 'face1', 4, 'La craie, ça s’efface. Le papier, ça se plie, ça se replie, et ça revient toujours.'),
    D(0, 'face0', 3, 'Le papier, ça se déchire.'),
    D(1, 'face1', 4, 'Viens essayer. Le perdant porte les seaux d’eau jusqu’à l’hiver.'),
    D(0, 'deux', 3, 'Marché conclu.'),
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
    D(0, 'face0', 3, 'Non !', so(0)),
    R('ciel', 5, 'Une nuée de grues de papier fond sur le carnet et le rattrape au vol.'),
  ]),
  S(['pernelle', 'theo'], 'toits', [
    D(0, 'approche0', 5, 'Personne ne vole le carnet de mon rival. Personne, à part moi.', en(0)),
    D(1, 'face1', 3, 'Deux apprentis ? Ça devient intéressant.'),
    D(0, 'face0', 4, 'Lacraie, recule. Celui-là, il est pour moi.'),
  ]),
  A('pernelle', 'theo', 'toits', 75, [
    [0, 'Le vent, ça se plie aussi !'], '', 'Le papier contre le vent : une danse au-dessus du vide.', '', [1, 'D’accord, d’accord ! Elle est douée, celle-là !'], '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2, 1.8] }),
  S(['come', 'pernelle'], 'toits', [
    R('large', 5, 'Théo a filé avec la première bourrasque. Le carnet est intact.'),
    D(0, 'face0', 3, 'Merci, Pernelle.'),
    D(1, 'face1', 6, 'Ne me remercie pas. Va au bout de ton voyage. Comme ça, quand je te battrai, ça comptera.'),
    D(0, 'face0', 4, 'Alors on se revoit à la fin du voyage.'),
    D(1, 'contre1', 4, 'À la fin du voyage. Et apporte des seaux.'),
    R('dos1', 6, 'Mais quand Côme se retourne, Pernelle regarde le carnet. Longtemps. Comme on regarde ce qu’on vous a volé.'),
    R('titre', 7, 'À l’aube, Côme Lacraie quitte Brume-Haute, un carnet vide sous le bras.', { pose: { 0: 'victoire', 1: 'cache' } }),
    R('ciel', 6, 'Prochain épisode : « Le canal des lanternes ».'),
  ]),
]);

const EP2 = avec(H2, [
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
    D(0, 'face0', 4, 'On verra bien.'),
    R('ciel', 6, 'Prochain épisode : « Sous la montagne ».'),
  ]),
]);

const EP3 = avec(H2, [
  S(['come'], 'mine', [
    R('titre', 7, 'Les lanternes de craie ont tenu face à la marée. Fergus a signé la deuxième page, en grognant.'),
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
  A('come', 'gedeon', 'faille', 100, [
    [1, 'Tes bâtons de craie ne contiennent pas une once de fer !'], '', [0, 'Justement : tu ne peux pas les attirer.'], '',
    'Des éclats de métal sifflent dans la faille.', '', [1, 'Assez joué !'], '', [0, 'Il est trop fort…'], '',
  ], { gagnant: 1, heros: H2, niveaux: [1, 2], pv: [2, 2.6] }),
  S(['come', 'gedeon'], 'faille', [
    R('deux', 4, 'Côme tombe à genoux. Au-dessus, le plafond se fend.', so(0)),
    D(1, 'face1', 3, 'Tu vois ? Les gêneurs.', so(0)),
    R('face0', 6, 'Dans sa tête, la voix de Maîtresse Odile : « Quand un dessin ne suffit plus… dessine le monde autour. »', so(0)),
    D(0, 'face0', 3, 'Le monde… autour.'),
    R('contre0', 4, 'Côme se relève. Ses mains tracent un signe qu’il n’a jamais appris.', { pose: { 0: 'signe' } }),
    D(0, 'face0', 4, 'Un trait, puis un autre. Ce que je dessine devient vrai.', { pose: { 0: 'signe' } }),
    D(0, 'contre0', 3, 'Ouvre-toi… Grand Tableau !', { fx: 'territoire0', heros: H3 }),
    R('large', 6, 'Pour la première fois, la faille devient un immense tableau noir.', { fx: 'territoire0' }),
    D(1, 'face1', 3, 'Un… Territoire ? Un apprenti ?', { fx: 'territoire0' }),
  ], { heros: H3 }),
  A('come', 'gedeon', 'faille', 80, [
    'Le Grand Tableau. Pour la première fois.', '', [0, 'Je dessine les étais. Je dessine la montagne !'], '', [1, 'Le fer… ne m’obéit plus !'], '',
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
    R('ciel', 6, 'Prochain épisode : « La nuit des astres ».'),
  ], { heros: H3 }),
]);

/** Les épisodes : sortis le samedi `date`. Les 3 premiers sont là ; ensuite, un par samedi. */
export const EPISODES = [
  { n: 1, titre: 'La craie qui ne casse pas', date: '2026-12-05', resume: 'Brume-Haute. Avant le Voyage, Côme et Pernelle se disputent le carnet aux cinq pages. Puis le vent vole le carnet.', scenes: EP1 },
  { n: 2, titre: 'Le canal des lanternes', date: '2026-12-05', resume: 'Sur le canal de Port-Lanterne, les lanternes s’éteignent une à une. Un voleur à plumes, une gardienne de flammes, et cent lanternes de craie.', scenes: EP2 },
  { n: 3, titre: 'Sous la montagne', date: '2026-12-05', resume: 'Perdu sous la montagne, Côme rencontre Lucie et ses champignons, affronte l’homme qui vole le fer… et ouvre son Territoire pour la première fois.', scenes: EP3 },
];
/** Le titre des épisodes annoncés (pas encore là). */
export const A_VENIR = { 4: { titre: 'La nuit des astres', resume: 'Haute-Étoile. Les étoiles tombent, et quelqu’un les ramasse.' } };
export const PREMIER_SAMEDI = '2026-12-12';

/** La date de sortie de l'épisode n (n ≥ 4 : un samedi par semaine à partir du 12 décembre 2026). */
export function dateEpisode(n) {
  const e = EPISODES.find((x) => x.n === n);
  if (e) return e.date;
  const d = new Date(`${PREMIER_SAMEDI}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7 * (n - 4));
  return d.toISOString().slice(0, 10);
}
/** Un épisode se regarde si sa date est passée et qu'il est écrit. */
export const episodeDispo = (n, jour) => !!EPISODES.find((x) => x.n === n) && dateEpisode(n) <= jour;
/** Le prochain épisode attendu : { n, date, titre? }. */
export function prochainEpisode(jour) {
  let n = EPISODES.length + 1;
  while (dateEpisode(n) < jour) n += 1;
  return { n, date: dateEpisode(n), ...(A_VENIR[n] || {}) };
}

/* ================================================================== */
/* Le film : La Nuit sans Craie                                         */
/* ================================================================== */

const VN = { vide: [false, true] };   // l'adversaire est vidé (yeux blancs)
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
    D(1, 'face1', 4, 'Ton soleil aussi est écrit, Gardienne.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('clarisse', 'nihil', 'citadelle', 150, [
    [0, 'Zénith !'], '', 'La lumière d’Ivoire contre le Blanc.', '', [1, 'Tu brilles. Mais une lumière, ça éclaire seulement ce qui existe.'], '',
    [0, 'Il absorbe tout…'], '', 'Les tours d’Ivoire se décolorent une à une.', '', [1, 'Tu fatigues, Gardienne.'], '',
  ], { gagnant: 1, niveaux: [1, 2], pv: [2.4, 3], ...VN }),
  S(['come', 'nihil'], 'citadelle', [
    R('large', 5, 'Clarisse tombe. Pour la première fois, Ivoire n’a plus de soleil.', { pose: { 1: 'victoire' }, vide: [false, true] }),
    D(0, 'face0', 3, 'Clarisse !', { vide: [false, true] }),
    R('approche1', 5, 'Nihil marche vers Côme. Il ne se presse pas. Il n’a jamais eu besoin de se presser.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Le petit à la craie. J’ai beaucoup entendu parler de toi.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Ton carnet. Cinq signatures. Cinq liens. Cinq fils qui tiennent ce monde écrit.', { vide: [false, true] }),
    R('face0', 5, 'Il pose un doigt sur le carnet. Les cinq pages redeviennent blanches.', { fx: 'vide', vide: [false, true] }),
    D(0, 'face0', 3, 'Non…', { vide: [false, true] }),
    R('contre0', 5, 'Le bâton de craie, derrière son oreille, tombe en poussière.', { vide: [false, true] }),
    D(1, 'face1', 6, 'Une signature effacée, c’est un Gardien sans défense. Je vais aller les chercher. Un par un.', { vide: [false, true] }),
    D(0, 'contre0', 3, 'Rends-les !', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'nihil', 'citadelle', 100, [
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
  S(['come', 'clarisse'], 'colisee', [
    R('titre', 7, 'Trois jours. Clarisse lui donne trois jours pour réapprendre à dessiner.'),
    D(1, 'face1', 5, 'Ta craie ne vient pas de ta main. Elle vient de ce que tu veux protéger.'),
    D(0, 'face0', 3, 'Alors montrez-moi.'),
    D(1, 'contre1', 3, 'En garde.'),
  ]),
  A('come', 'clarisse', 'colisee', 140, [
    [1, 'Encore !'], '', [0, 'Je n’y arrive pas !'], '', 'Le soleil d’Ivoire, à moitié revenu, chauffe le sable du colisée.', '',
    [1, 'Tu dessines pour gagner. Dessine pour protéger.'], '', [0, 'Pour protéger…'], '', 'Le trait de Côme se met à briller d’or.', '',
  ], { gagnant: 0, heros: HF, pv: [2.6, 2.6] }),
  S(['come', 'clarisse'], 'colisee', [
    R('large', 6, 'Au soir du troisième jour, la craie dorée laisse enfin une trace qui ne pâlit pas.', vi(0)),
    D(1, 'face1', 4, 'Maintenant, va. Haute-Étoile d’abord.'),
  ]),
  // ---------------- Haute-Étoile ----------------
  S(['come', 'isaure'], 'observatoire', [
    R('ciel', 8, 'Haute-Étoile. Cette nuit, les étoiles tombent. Une par une, comme des larmes.', { heros: HF }),
    R('approche1', 5, 'Sur la coupole, Isaure flotte. Ses yeux sont blancs.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Isaure ! C’est moi, Côme !', { vide: [false, true] }),
    D(1, 'face1', 4, 'Je ne connais aucun Côme. Il n’est écrit nulle part.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'secousse', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'isaure', 'observatoire', 160, [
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
  S(['come', 'rosalind'], 'nuages', [
    R('titre', 7, 'Au-dessus des nuages, un jardin flotte. On dit qu’il n’existe que si on y croit.', { ...ca, heros: HF }),
    R('approche1', 5, 'Une femme dort debout, au bord du vide. Elle sourit.', en(1)),
    D(1, 'face1', 5, 'Rosalind Songe. Tu veux voir le rêve d’Aurèle Nihil. Je le sais : je t’ai rêvé.'),
    D(0, 'face0', 3, 'Alors montre-moi.'),
    D(1, 'face1', 5, 'D’abord, il faut traverser ta propre peur. Dans un rêve, elle a toujours un visage.'),
    D(0, 'face0', 3, 'Quel visage ?'),
    D(1, 'contre1', 3, 'Le mien.', { fx: 'flash' }),
  ], { heros: HF }),
  A('come', 'rosalind', 'nuages', 140, [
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
  S(['come', 'rosalind'], 'nuages', [
    R('large', 5, 'Côme se réveille. Il a de la craie plein les mains.', { heros: HF }),
    D(0, 'face0', 4, 'C’était un apprenti. Un apprenti à la craie. Comme moi.'),
    D(1, 'face1', 5, 'Comme toi. Il a eu peur de ce qu’il dessinait. Toi, tu n’as pas encore eu peur.'),
    D(0, 'face0', 3, 'Ça viendra ?'),
    D(1, 'contre1', 4, 'Ça vient toujours. Ce qui compte, c’est ce que tu dessines après.'),
  ], { heros: HF }),
  // ---------------- Cristalbourg ----------------
  S(['come', 'lucie'], 'mine', [
    R('titre', 7, 'Cristalbourg. Les cristaux ne chantent plus. Ils sont blancs, comme de la neige sale.', { heros: HF }),
    D(1, 'approche1', 4, 'Lacraie ! Par ici, vite !', en(1)),
    D(0, 'face0', 3, 'Lucie ! Tu n’es pas vidée ?'),
    D(1, 'face1', 5, 'Les spores, ça pousse même dans le Blanc. Mais Aldric… Aldric n’est plus lui-même.'),
    D(1, 'face1', 5, 'Et il n’est pas seul. Un homme enchaîné garde la galerie des miroirs.'),
    D(0, 'contre0', 3, 'Je m’occupe d’Aldric.'),
    D(1, 'contre1', 3, 'Alors je m’occupe des chaînes.'),
  ], { heros: HF }),
  A('lucie', 'hector', 'mine', 130, [
    [0, 'Mes champignons ont besoin de leur montagne !'], '', 'Les chaînes d’Hector claquent dans la galerie.', '', [1, '…'], '', [0, 'Même vidé, il frappe fort !'], '',
  ], { gagnant: 0, pv: [2.2, 2.2], ...VN }),
  S(['come', 'aldric'], 'mine', [
    R('approche1', 5, 'La galerie des miroirs. Dans chaque reflet, une page blanche.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'Un dessin, c’est un reflet sans lumière. Et maintenant, il n’y a plus de lumière.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Tu m’as dit ça la première fois. J’ai rayé ton verre, ce jour-là.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Raye-le encore.', { vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'aldric', 'mine', 160, [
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
  S(['come', 'gedeon'], 'faille', [
    R('titre', 6, 'En quittant Cristalbourg, Côme repasse par la grande faille.', ca),
    R('approche1', 5, 'Gédéon Limaille. Les yeux blancs. Il arrache le fer de la montagne, encore.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 5, 'Toi encore. Cette fois, tu ne sais même pas pourquoi tu le fais.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Le fer… appartient… au Blanc.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'gedeon', 'faille', 130, [
    [0, 'La dernière fois, j’ai dessiné les étais de la montagne !'], '', 'Les rails tordus sifflent dans la faille.', '', [1, '…'], '',
    [0, 'Cette fois, je dessine la sortie !'], '', 'Le métal retombe, inerte, dans la poussière.', '',
  ], { gagnant: 0, heros: HF, pv: [2.4, 2.4], ...VN }),
  S(['come', 'gedeon'], 'faille', [
    R('large', 5, 'Gédéon s’effondre. Ses yeux retrouvent leur couleur de rouille.', { fx: 'flash', ...so(1) }),
    D(1, 'face1', 5, 'Le petit à la craie… Je te dois une montagne, on dirait.', so(1)),
    D(0, 'face0', 4, 'Rends-lui son fer, et on est quittes.'),
  ]),
  // ---------------- Port-Lanterne ----------------
  S(['come', 'wilhelmine'], 'lanternes', [
    R('ciel', 8, 'Le canal des Mille Lanternes. Toutes les flammes sont blanches et froides.', { heros: HF }),
    R('approche1', 5, 'Une flamme bleue, une seule, résiste au milieu du canal.', en(1)),
    D(1, 'face1', 4, 'L’apprenti aux lanternes de craie. Tu tombes bien.'),
    D(0, 'face0', 4, 'Wilhelmine ! Tes lanternes…'),
    D(1, 'face1', 5, 'Une ombre les éteint. Une femme qui marche dans le Blanc comme chez elle.'),
    D(1, 'contre1', 4, 'Va au port. Fergus a besoin de toi. L’ombre, je la garde pour moi.'),
  ], { heros: HF }),
  A('wilhelmine', 'ombeline', 'lanternes', 140, [
    'La lanterne contre l’ombre.', '', [0, 'Une flamme, même petite, fait toujours une ombre plus petite qu’elle.'], '', [1, '…'], '', 'Le canal se rallume, une lanterne après l’autre.', '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.2, 2.2], ...VN }),
  S(['come', 'fergus'], 'marche', [
    R('titre', 7, 'Port-Lanterne. La marée monte, blanche. Elle avale les quais, les barques, les noms des bateaux.', { ...ca, heros: HF }),
    R('approche1', 5, 'Fergus est debout dans l’eau. Il n’a pas l’air de la sentir.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'La marée efface tout ce qu’on dessine sur le sable, petit. Tout.', { vide: [false, true] }),
    D(0, 'face0', 5, 'Tu m’as dit ça la première fois. Et mes dessins ont tenu.', { vide: [false, true] }),
    D(1, 'face1', 3, 'Pas cette fois.', { vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'fergus', 'marche', 160, [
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
  S(['cyprien', 'silas'], 'marche', [
    R('ciel', 6, 'Mais derrière les quais, une fumée blanche monte du port. Elle étouffe tout ce qu’elle touche.', { vide: [false, true] }),
    R('approche0', 5, 'Un vol de corbeaux descend du ciel. Une cape de plumes.', { ...en(0), vide: [false, true] }),
    D(0, 'face0', 5, 'Freux-les-Marais a des lanternes de craie sur chaque porte. Je dois une dette à Lacraie.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Va, l’artiste ! Je tiens le port.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('cyprien', 'silas', 'marche', 140, [
    'Les corbeaux contre la fumée.', '', [0, 'Mes corbeaux voient à travers n’importe quel brouillard !'], '', [1, '…'], '', 'Le port retrouve ses couleurs, toit après toit.', '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.2, 2.2], ...VN }),
  // ---------------- Brume-Haute ----------------
  S(['come', 'theo'], 'toits', [
    R('ciel', 7, 'Sur les toits de Brume-Haute, le vent siffle. Le même air moqueur. Mais plus froid.', { vide: [false, true] }),
    R('approche1', 5, 'Théo Brisevent. Il tient une page blanche du bout des doigts.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Théo ? Même toi ?', { vide: [false, true] }),
    D(1, 'face1', 5, 'Viens la chercher… Sur les toits, le vent pousse toujours du mauvais côté.', { vide: [false, true] }),
  ], { vide: [false, true] }),
  A('come', 'theo', 'toits', 120, [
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
  A('come', 'tobias', 'village', 160, [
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
    R('face0', 6, 'Côme ne dit rien. Il serre si fort la craie dorée qu’elle se fend dans sa main.', so(0)),
    D(0, 'face0', 3, 'Où est-il.'),
    D(1, 'face1', 5, 'Reparti vers Ivoire. Mais ton amie aux papiers est restée devant l’atelier. Elle n’est plus elle-même.'),
  ], { heros: HF }),
  S(['come', 'pernelle'], 'village', [
    R('approche1', 6, 'Devant l’atelier effacé, une silhouette. Des grues de papier tombent autour d’elle, blanches et mortes.', { ...en(1), vide: [false, true] }),
    D(0, 'face0', 3, 'Pernelle…', { vide: [false, true] }),
    D(1, 'face1', 4, 'Qui ? Je ne connais personne de ce nom.', { vide: [false, true] }),
    D(0, 'face0', 5, 'Tu devais me battre à la fin du voyage. Tu te souviens ? Les seaux d’eau ?', { vide: [false, true] }),
    D(1, 'face1', 3, 'Une page blanche ne se souvient de rien.', { vide: [false, true] }),
    D(0, 'contre0', 5, 'Alors on va faire ce combat. Celui qu’on s’était promis. Mais pas comme ça.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'pernelle', 'village', 190, [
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
  // ---------------- Le Monde Blanc ----------------
  S(['come', 'nihil'], 'faille', [
    R('ciel', 8, 'Sous Ivoire, la cité a laissé place à une faille. Au fond, il n’y a rien. Rien du tout.', { heros: HF, vide: [false, true] }),
    R('approche1', 6, 'Aurèle Nihil attend, assis sur le vide, les mains ouvertes.', { ...en(1), vide: [false, true] }),
    D(1, 'face1', 5, 'Quatre pages. Tu es têtu, apprenti.', { vide: [false, true] }),
    D(0, 'face0', 5, 'J’ai vu ton rêve. Tu étais comme moi. Tu dessinais pour que personne ne manque de rien.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Et le monde a écrit la guerre, la faim, la peur. Avec mes traits.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Une page blanche ne fait de mal à personne.', { vide: [false, true] }),
    D(0, 'face0', 4, 'Une page blanche ne fait de bien à personne non plus.', { vide: [false, true] }),
    D(1, 'contre1', 3, 'Assez parlé.', { vide: [false, true], fx: 'flash' }),
  ], { heros: HF, vide: [false, true] }),
  A('pernelle', 'nihil', 'faille', 90, [
    [0, 'Lacraie, prépare ton Tableau ! Je gagne du temps !'], '', [1, 'Le papier aussi était blanc, avant.'], '', 'Les grues de papier tourbillonnent autour du Néant.', '',
  ], { gagnant: 1, niveaux: [2, 1], pv: [2, 3], ...VN }),
  S(['come', 'nihil'], 'faille', [
    D(0, 'contre0', 4, 'Un trait, puis un autre. Ce que je dessine devient vrai.', { pose: { 0: 'signe' }, vide: [false, true] }),
    D(1, 'face1', 4, 'Et ce que j’efface n’a jamais existé.', { pose: { 1: 'signe' }, vide: [false, true] }),
    R('deux', 4, 'Deux Territoires s’ouvrent en même temps. Le Grand Tableau et le Monde Blanc.', { fx: 'bataille', vide: [false, true] }),
    D(0, 'face0', 4, 'Le noir du tableau… contre le blanc du néant.', { fx: 'bataille', vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'nihil', 'faille', 200, [
    'La bataille des Territoires.', '', [1, 'Ton tableau recule.'], '', [0, 'Pas encore !'], '', 'Le front entre les deux mondes avance, recule, tremble.', '',
    [0, 'Chaque coup pousse le Tableau !'], '', [1, 'Le Blanc finit toujours par gagner.'], '', [0, 'Pas aujourd’hui !'], '',
  ], { gagnant: 1, heros: HF, niveaux: [1, 2], pv: [3, 3.4], regles: { jauges: [100, 100], choc: 200 }, ...VN }),
  S(['come', 'clarisse'], 'faille', [
    R('large', 5, 'Côme tombe. Le Monde Blanc recouvre tout. Le carnet glisse de ses mains.', { ...ko(0), heros: HF }),
    R('ciel', 6, 'Alors, au-dessus de la faille, une lumière. Le soleil d’Ivoire, qui revient.', ko(0)),
    D(1, 'approche1', 5, 'Debout, Maître des Sceaux. Tu n’as pas fait tout ce chemin pour t’arrêter à la dernière page.', { ...en(1), ...ko(0) }),
    R('large', 7, 'Derrière elle, les voix des Gardiens. Tobias, Fergus, Aldric, Isaure. Et Lucie, Cyprien, Wilhelmine.', ko(0)),
    R('face0', 6, 'Les cinq Gardiens lui lancent chacun un bâton de craie. Gris, bleu, transparent, argenté. Et le dernier, doré.', so(0)),
    D(0, 'face0', 4, 'Cinq villes. Cinq couleurs. Un seul trait.', { heros: HX }),
    D(0, 'contre0', 5, 'Grand Tableau… complet !', { fx: 'territoire0', pose: { 0: 'signe' }, heros: HX }),
  ], { heros: HF }),
  A('come', 'nihil', 'faille', 260, [
    'Le Tableau complet. La pluie de craie redouble.', '', [1, 'Ces couleurs… je les avais oubliées.'], '', [0, 'Tu ne les as pas oubliées. Tu as eu peur de les revoir !'], '',
    { t: 'Nihil frappe. Côme roule dans la poussière blanche.', chute: 0 }, [1, 'Ta maîtresse aussi est tombée comme ça. Sans un bruit.'],
    [0, 'Ne parle pas d’elle… NE PARLE PAS D’ELLE !', { eveil: 0 }], 'La craie de Côme brûle. Ses yeux aussi.', '',
    'Chaque trait rend un peu de couleur à la faille.', '', [1, 'Arrête…'], '', [0, 'Le Dernier Trait !'], '', 'Le monde retient son souffle.', '', '',
  ], { gagnant: 0, heros: HX, niveaux: [2, 1], pv: [3, 3], regles: { jauges: [100, 0] }, ...VN }),
  S(['come', 'nihil'], 'faille', [
    R('large', 6, 'Le Monde Blanc se fend, comme une coquille. Derrière, il y a des couleurs.', { fx: 'fissure', heros: HX, ...so(1), vide: [false, true] }),
    D(1, 'face1', 4, 'Alors efface-moi. C’est ton tour.', { ...so(1), vide: [false, true] }),
    R('large', 5, 'Côme lève sa craie. Pour Odile. Pour les cinq villes. Son bras tremble.', { ...so(1), vide: [false, true], pose: { 0: 'signe', 1: 'sonne' } }),
    D(0, 'face0', 5, 'Je suis venu jusqu’ici pour te faire payer. J’y pense depuis Brume-Haute. À chaque combat.', { vide: [false, true] }),
    D(1, 'face1', 5, 'Je sais. C’est comme ça que j’ai commencé, moi aussi. En voulant réparer une seule chose, très fort.', { ...so(1), vide: [false, true] }),
    R('face0', 6, 'Dans sa tête, une dernière fois, la voix d’Odile : « Un trait fait avec le cœur ne s’efface jamais tout à fait. »', { vide: [false, true] }),
    D(0, 'face0', 3, 'Non.', { vide: [false, true] }),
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
  A('come', 'pernelle', 'village', 110, [
    [1, 'Cette fois, pas de match nul !'], '', [0, 'Cette fois, je gagne aux points ET pour de vrai !'], '', 'Sur le seuil de l’atelier, le cercle de craie brille un peu plus fort.', '',
  ], { gagnant: 'nul', heros: HX, pv: [2.2, 2.2] }),
  S(['come', 'pernelle'], 'village', [
    R('large', 6, 'Le soir tombe sur Brume-Haute. Deux anciens apprentis portent chacun un seau. Personne n’a gagné.', { heros: HX, pose: { 0: 'victoire', 1: 'victoire' } }),
    R('ciel', 7, 'Quelque part, un homme aux yeux gris dessine une rivière. Une petite. Prudemment.'),
    R('titre', 8, 'FIN'),
    R('ciel', 6, 'SCEAU — La Nuit sans Craie. Une histoire inventée pour INSERT COIN.'),
    R('large', 6, 'Avec Côme Lacraie, Pernelle Origami, Aurèle Nihil et Clarisse Midi.'),
    R('ciel', 6, 'Et Isaure, Aldric, Fergus, Tobias, Rosalind, Lucie, Wilhelmine, Cyprien.'),
    R('large', 6, 'Les Carnets de Côme continuent : un nouvel épisode chaque samedi, dans le Cinéma.'),
  ], { heros: HX }),
]);

export const FILM = { id: 'film', titre: 'La Nuit sans Craie', resume: 'Un an après le Voyage, le Néant efface le monde, page après page. Côme doit regagner ses cinq signatures, à l’envers, et écrire la dernière sur celui qui a tracé le tout premier sceau.', scenes: FILM_SCENES };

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

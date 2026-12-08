/**
 * SCEAU — le Cinéma : la série « Les Carnets de Côme » (un épisode chaque samedi) et le film « La Nuit sans Craie ».
 * Des scènes de cinématique (S, R, D), plus les scènes d'action : { combat: { niveaux, regles, heros } }
 * = un vrai combat entre deux ordinateurs, filmé par la caméra du jeu, avec des répliques par-dessus.
 * Tout est inventé : personnages, lieux, histoire.
 */

import { pas, mettreATerre, camp, ajouter } from './combat.js';
import { MANCHE, DASH, TERRITOIRE } from './regles.js';
import { SORCIER } from './sorciers.js';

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
  ['come1', 'Le Grand Tableau en esquisse — Côme, épisodes 3 à 5 (il ne tient pas)'],
  ['pernelle', 'La Ville de Papier — Pernelle'], ['theo', 'La Tempête — Théo'], ['cyprien', 'La Nuée — Cyprien'],
  ['lucie', 'La Sporée — Lucie'], ['wilhelmine', 'Les Limbes — Wilhelmine'], ['silas', 'Le Brouillard — Silas'], ['hector', 'La Geôle — Hector'],
  ['gedeon', 'Le Pôle — Gédéon'], ['ombeline', 'L’Éclipse — Ombeline'], ['rosalind', 'La Rêverie — Rosalind'],
  ['tobias', 'Les Menhirs — Tobias, Gardien de Brume-Haute'], ['fergus', 'La Marée Haute — Fergus, Gardien de Port-Lanterne'],
  ['aldric', 'Le Palais des Miroirs — Aldric, Gardien de Cristalbourg'],
  ['come2', 'Le Grand Tableau — Côme, à partir de l’épisode 6 « Une minute » (il bat Aldric, puis Fergus)'],
  ['isaure', 'Le Puits — Isaure, Gardienne de Haute-Étoile'],
  ['come3', 'Le Grand Tableau étoilé — Côme, le film (un an plus tard)'], ['clarisse', 'Le Zénith — Clarisse, la Grande Gardienne d’Ivoire'],
  ['nihil', 'Le Monde Blanc — Aurèle Nihil'], ['come4', 'Le Grand Tableau complet — Côme, la fin du film'],
];
const RANG = Object.fromEntries(HIERARCHIE.map(([k], i) => [k, i]));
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
export function arbitre(m, gagnant, { intouchable = -1, tient = 0, heros } = {}) {
  const rang = (e) => rangTerritoire(m.c[e].id, heros);
  const avales = new Set();   // ceux dont le Territoire a été recouvert : ils ne le rouvrent plus de la scène
  let relais = null;   // { fort, f } : le plus fort ouvrira le sien à l'image f, par-dessus celui du plus faible
  /** Le Territoire de e s'ouvre (signe passé, le dôme se referme : la cinématique d'ouverture) ; celui de l'autre est avalé. */
  function ouvrir(e, evs) {
    const tr = m.territoire, f = m.c[1 - e], c = m.c[e], k = SORCIER[c.id].territoire.k;
    const recouvre = tr && tr.e === f.e && tr.phase === 'actif' ? tr.k : null;   // son monde reste visible jusqu'à ce que le dôme du plus fort se ferme
    evs.push({ type: 'sceau-brise', joueur: f.e });
    avales.add(f.e);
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
        for (const c of m.c) if (perdant < 0 || camp(c) === perdant) { if (c.pv > 0) c.pv = Math.min(c.pv, c.pvMax * 0.3); c.jauge = 0; m.regles.tenir[c.e] = false; }   // tout le camp perdant
        if (perdant >= 0) { const v = m.c[gagnant]; if (v.pv > 0) v.pv = Math.max(v.pv, v.pvMax * 0.45); }
      }
      for (const e of avales) m.c[e].jauge = Math.min(m.c[e].jauge, 90);
      const I = m.c[intouchable];
      if (I) I.intouchable = I.pv > 0;
      const avant = m.c.map((c) => c.pv), trAvant = m.territoire;
      const evs = pas(m, [0, 0]);
      if (I) for (const ev of evs.slice()) if (ev.type === 'esquive' && ev.joueur === intouchable && I.dashT <= 0 && I.pv > 0) {
        // Un coup de près : il recule d'un bond hors de portée. Un sort : un pas de côté, comme on écarte une mouche.
        const A = m.c[ev.src] || m.c[1 - intouchable], dx = I.x - A.x, dy = I.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        const cote = m.f & 1 ? 1 : -1, pres = ev.coup === 'frappe' || ev.coup === 'souffle' || d < 3.5;
        const vx = pres ? dx / d : -dy / d * cote, vy = pres ? dy / d : dx / d * cote;
        I.dashT = DASH.duree; I.vx = vx * DASH.vitesse; I.vy = vy * DASH.vitesse;
        evs.push({ type: 'dash', joueur: intouchable, x: I.x, y: I.y });
      }
      // Le Choc : pas de martèlement au Cinéma, le plus développé prend le dessus.
      const iChoc = evs.findIndex((ev) => ev.type === 'choc');
      if (iChoc >= 0) {
        evs.splice(iChoc, 1);
        const r0 = rang(0), r1 = rang(1), fort = r0 !== r1 ? (r0 > r1 ? 0 : 1) : gagnant === 0 || gagnant === 1 ? gagnant : m.territoire.a;
        const deja = trAvant && (trAvant.phase === 'dome' || trAvant.phase === 'actif') ? trAvant : null;
        if (deja) {   // un Territoire est déjà ouvert : il reste ; la tentative de l'autre se brise contre lui
          const autre = m.c[1 - deja.e];
          for (const x of m.c) if (x.action?.k === 'signe') x.action = null;
          autre.jauge = 0;
          m.territoire = deja;
          if (deja.e === fort) evs.push({ type: 'sceau-brise', joueur: autre.e });
        } else if (tient > 0 && !relais) {   // le plus faible ouvre le sien et tient un moment
          const faible = m.c[1 - fort], k = SORCIER[faible.id].territoire.k;
          for (const x of m.c) { if (x.action?.k === 'signe') x.action = null; }
          faible.jauge = 0;
          m.territoire = { e: faible.e, k, phase: 'dome', t: 0, ticks: 0 };
          m.proj = [];
          evs.push({ type: 'territoire', joueur: faible.e, nom: k });
          relais = { fort, f: m.f + TERRITOIRE.dome + tient * 60 };
        } else ouvrir(fort, evs);
      }
      if (relais && m.f >= relais.f && m.phase === 'combat' && m.c[0].pv > 0 && m.c[1].pv > 0 && !(m.territoire?.phase === 'dome')) { ouvrir(relais.fort, evs); relais = null; }   // (attend qu'aucun ne soit à terre)
      for (const ev of evs) if (ev.type === 'releve') calme[ev.joueur] = m.f + 25 * 60;
      m.c.forEach((c, e) => {
        const d = avant[e] - c.pv;
        if (e === intouchable && c.pv > 0) { c.pv = avant[e]; return; }
        if (c.pv <= 0 || d <= 0) return;
        if (c.sbire) { if (m.regles.tenir[camp(c)] === false) c.pv = Math.max(0.5, c.pv - d * 0.5); return; }   // un sbire encaisse tout (et plus encore en finale)
        if (!(m.regles.tenir[e] ?? m.regles.tenir[camp(c)])) c.pv = Math.max(0.5, c.pv - d * 2);    // en finale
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
function A(a, b, arene, duree, lignes, { heros, niveaux = [1, 1], pv = [2.4, 2.4], regles = {}, vide, graine, gagnant, intouchable, tient, avec } = {}) {
  const d = duree / lignes.length;
  return {
    acteurs: [a, b], arene, vide,
    combat: { heros, niveaux, graine, gagnant, intouchable, tient, avec, regles: { pv, ...regles } },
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
  ]),
  S(['silas'], 'village', [
    R('ciel', 6, 'Sur la crête, quelqu’un regarde l’apprenti s’éloigner. De la fumée monte de ses manches, là où il n’y a pas de feu.', en(0)),
    D(0, 'yeux0', 3, 'L’apprenti d’Odile. Enfin.'),
    D(0, 'bas0', 6, 'Vingt ans que j’attends, Odile. Je vais t’enlever ce que tu aimes. Page par page.'),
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
  A('come', 'fergus', 'marche', 70, [
    [0, 'Prends ça !'], '', 'Le vieux marin bouge à peine. Un pas de côté, et la craie frappe le vide.', '',
    [1, 'Tu frappes l’eau, petit. L’eau ne sent rien.'], '', [0, 'Pourquoi… je n’arrive pas à le toucher ?'], '', [1, 'Assez. La mer monte.'], '',
  ], { gagnant: 1, heros: H2, niveaux: [1, 2], pv: [2, 3], intouchable: 1, regles: { jauges: [0, 100] } }),
  S(['come', 'fergus'], 'marche', [
    R('zenith0', 5, 'La Marée Haute a tout recouvert en un instant. Côme n’a rien pu dessiner.', ko(0)),
    D(1, 'face1', 5, 'Pas de Territoire, pas de page. Toi, tu dessines des traits. Moi, j’ai un océan.', ko(0)),
    D(0, 'face0', 3, 'Je… reviendrai.', so(0)),
    D(1, 'contre1', 4, 'Je sais. Ils reviennent tous. Peu repartent.'),
    R('ciel', 6, 'Prochain épisode : « Sous la montagne ».'),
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
  A('come', 'gedeon', 'faille', 100, [
    [1, 'Tes bâtons de craie ne contiennent pas une once de fer !'], '', [0, 'Justement : tu ne peux pas les attirer.'], '',
    'Des éclats de métal sifflent dans la faille.', '', [1, 'Assez joué !'], '', [0, 'Il est trop fort…'], '',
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
    R('ciel', 6, 'Prochain épisode : « Le dojo des miroirs ».'),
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
    R('ciel', 6, 'Prochain épisode : « La nuit des astres ».'),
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
    R('ciel', 6, 'Prochain épisode : « Une minute ».'),
  ]),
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
    R('ciel', 6, 'Prochain épisode : « Marée basse ».'),
  ]),
]);

const EP7 = avec(H4, [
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
    R('ciel', 6, 'Prochain épisode : « Brume-Haute sous la fumée ».'),
  ]),
]);

const EP8 = avec(H4, [
  S(['come'], 'village', [
    R('titre', 8, 'Brume-Haute. Le village où tout a commencé.'),
    R('large', 7, 'Une fumée grise couvre les toits. Dans les rues, les gens dorment, debout, assis, couchés. Ils respirent à peine.'),
    D(0, 'face0', 4, 'Monsieur Basile… La boulangère… Ils dorment tous.'),
    R('contre0', 5, 'Sur la place, devant l’atelier, quelqu’un est assis contre la porte. Entouré de grues de papier grises.'),
  ]),
  S(['come', 'pernelle'], 'village', [
    D(1, 'face1', 4, 'Tu es en retard, Lacraie.', so(1)),
    D(0, 'face0', 4, 'J’ai apporté des seaux.'),
    R('approche1', 5, 'Pernelle rit. Puis elle pleure. Puis les deux à la fois.', so(1)),
    D(1, 'face1', 6, 'Huit jours. J’ai tenu huit jours. Odile est à l’intérieur. Elle se bat contre lui depuis le premier soir.'),
    D(1, 'face1', 4, 'Elle est fatiguée, Côme. Je l’entends tousser à travers la porte.'),
    D(0, 'face0', 4, 'Maintenant, on est deux. On la sort de là.'),
    R('ciel', 4, 'La fumée se met à bouger. Elle a des masques.', { fx: 'secousse' }),
  ]),
  A('come', 'brumeux', 'village', 110, [
    [0, 'Pernelle, dos à dos !'], '', 'La craie et le papier. Comme dans la cour de l’atelier, quand ils avaient dix ans.', '',
    [1, 'Encore ! La fumée ne s’arrête jamais !'], '', 'Du haut des toits, les corbeaux de Cyprien plongent dans la fumée.', '',
    [0, 'Tu plies trop large !'], '', 'Pernelle éclate de rire au milieu du combat.', '', [0, 'Il en reste un !'], '',
  ], { gagnant: 0, heros: H4, niveaux: [2, 0], pv: [2.4, 0.8], avec: [{ qui: 'pernelle', camp: 0, niveau: 1, sbire: false }, { qui: 'cyprien', camp: 0, niveau: 1, sbire: false }, ...brumeux(7, { pas: 650 })] }),
  S(['come', 'silas'], 'village', [
    R('large', 5, 'La porte de l’atelier s’ouvre toute seule. La fumée sort, lentement, comme un soupir.', ca),
    R('approche1', 6, 'Silas Fumerolle. Derrière lui, au milieu de l’atelier, une vieille femme dans un anneau de fumée. Elle ne bouge plus.', en(1)),
    D(0, 'yeux0', 3, 'Maîtresse Odile !'),
    D(1, 'face1', 5, 'Elle dort. Elle a résisté huit jours. Personne n’a jamais résisté huit jours.'),
    D(1, 'face1', 4, 'Le carnet, apprenti. Donne-le-moi, et je la réveille.'),
    D(0, 'face0', 5, 'Ce carnet, je ne l’ai pas volé. Il a fallu le gagner. Page par page.'),
    D(1, 'bas1', 4, 'Alors je vais le gagner aussi.'),
    R('deux', 2, '', { fx: 'flash' }),
  ]),
  A('come', 'silas', 'village', 85, [
    [0, 'Prends ça !'], '', 'La flèche de craie traverse Silas… et ne touche que de la fumée.', '',
    [1, 'On ne frappe pas la fumée, petit. On la respire.'], '', [0, 'Encore… pourquoi il ne tombe pas…'], '',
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
    R('large', 5, 'La fumée l’emporte. L’atelier reste fermé, l’anneau gris autour d’Odile aussi.'),
  ]),
  S(['come', 'tobias'], 'village', [
    R('ciel', 6, 'La nuit. Un grondement sous la place. Les pavés se soulèvent.', { fx: 'secousse' }),
    R('approche1', 5, 'Un homme de pierre sort du sol. Tobias Racine, le Gardien de Brume-Haute.', en(1)),
    D(1, 'face1', 5, 'J’étais enfermé sous la montagne. La fumée m’a pris par surprise. Toi, tu m’as réveillé en tombant.'),
    D(0, 'face0', 4, 'Je n’arrive pas à le toucher. Comme si je frappais un nuage.'),
    D(1, 'face1', 5, 'Parce que tu frappes. La fumée, on ne la frappe pas.'),
    D(1, 'contre1', 4, 'On l’enferme.'),
    R('ciel', 6, 'Prochain épisode : « Trois apprentis ».'),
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
  ]),
  A('odile', 'silas', 'cimetiere', 70, [
    [1, 'Je travaillais la nuit ! Toi, tu dormais !'], '', [0, 'Silas, arrête !'], '',
    'Le feu de Silas monte jusqu’au toit de l’atelier.', '', [0, 'Tu vas tout brûler !'], '',
  ], { gagnant: 0, niveaux: [2, 1], pv: [2.4, 2.2] }),
  S(['odile', 'silas'], 'cimetiere', [
    R('large', 6, 'Le feu s’éteint d’un coup. Il ne reste que la fumée. Et le Sceau de Silas, brisé en deux sur le sol.', so(1)),
    D(0, 'face0', 4, 'Silas… Je suis désolée.', so(0)),
    D(1, 'face1', 5, 'Ne le sois pas. Désolée, c’est pour ceux qui ont perdu quelque chose.', so(1)),
    R('dos1', 6, 'Silas part dans la nuit. Depuis ce jour, il ne fait plus de feu. Seulement de la fumée.', { pose: { 1: 'cache' } }),
  ]),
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
    R('ciel', 6, 'Prochain épisode : « La dernière fumée ».'),
  ], { heros: H5 }),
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
    [0, 'Pernelle, à gauche !'], '', 'Les grues de papier tranchent la brume en lanières.', '', [1, 'Non… Ils ne reculent pas…'], '',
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
    D(0, 'face0', 5, 'Isaure t’attend encore. Elle regarde le ciel tous les soirs. Elle dit que l’Astre se souvient.'),
    R('contre1', 6, 'Silas ne répond pas. Il se relève. Il passe devant Odile sans la regarder. Puis il s’arrête.'),
    D(1, 'face1', 4, 'Ton apprenti dessine le ciel comme toi.'),
    D(0, 'face0', 4, 'Non. Il le dessine mieux.'),
    R('dos1', 7, 'Silas Fumerolle prend le chemin de la montagne. Vers Haute-Étoile. Sans fumée.', { pose: { 1: 'cache' } }),
  ]),
  S(['come', 'odile'], 'village', [
    R('approche1', 5, 'Odile se tourne vers ses deux apprentis. Côme. Pernelle. Couverts de suie.', en(1)),
    D(1, 'face1', 5, 'Côme Lacraie. Trois pages en un mois. Et un ciel entier dans ton Tableau.'),
    D(0, 'face0', 4, 'Maîtresse Odile… J’ai eu tellement peur pour vous.'),
    D(1, 'face1', 6, 'Moi, je n’ai pas eu peur une seconde. Je savais que tu viendrais. Tu n’as jamais su arriver à l’heure, mais tu viens toujours.'),
    D(1, 'face1', 5, 'Il te reste deux pages. Haute-Étoile. Et Ivoire, la cité blanche.'),
    D(0, 'face0', 3, 'Ivoire… La Grande Gardienne.'),
    D(1, 'contre1', 5, 'Personne ne l’a jamais battue. Ce sera ton prochain voyage.'),
  ]),
  S(['come', 'pernelle'], 'village', [
    D(1, 'face1', 4, 'Tu repars, alors.'),
    D(0, 'face0', 4, 'Tu ne viens pas ?'),
    D(1, 'face1', 6, 'Quelqu’un doit rester avec Odile. Et réparer le village. Et porter les seaux.'),
    D(0, 'face0', 3, 'On ne s’est pas encore battus. C’est moi qui devais les porter.'),
    D(1, 'face1', 5, 'À la fin du voyage, Lacraie. Le vrai. Je t’attendrai. Comme Odile a attendu.'),
    D(0, 'face0', 3, 'Pas vingt ans.', vi(0)),
    D(1, 'contre1', 4, 'Pas vingt ans. Promis.', vi(1)),
  ]),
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
/** Un épisode avec son opening (celui de sa partie) et son générique de fin. */
function habiller(ep, suite) {
  const H = ep.scenes.find((x) => x.heros || x.combat?.heros);
  const heros = H?.heros || H?.combat?.heros;
  const P = PARTIES[ep.partie || 1];
  const op = P.scenes.map((x) => ({ ...x, gen: 'op', bande: P.bande, ...(x.acteurs.includes('come') && heros ? { heros } : {}) }));
  return { ...ep, scenes: [...op, ...ep.scenes, generique('Les Carnets de Côme', `Épisode ${ep.n} · ${ep.titre}`, ep.scenes, suite, { acteurs: ['come'], arene: ep.scenes.at(-1).arene })] };
}

/** Les épisodes : sortis le samedi `date`. Les 3 premiers sont là ; ensuite, un par samedi. partie : leur opening (= leur saison).
 *  Saison 1 : épisodes 1 à 10 (jusqu'au 23 janvier 2027). Saison 2 : à partir du 6 février 2027 (SAISON2), un par samedi. */
const EPISODES_BRUTS = [
  { n: 1, titre: 'La craie qui ne casse pas', date: '2026-12-05', resume: 'Brume-Haute. Avant le Voyage, Côme et Pernelle se disputent le carnet aux cinq pages. Puis le vent vole le carnet.', scenes: EP1 },
  { n: 2, titre: 'Le canal des lanternes', date: '2026-12-05', resume: 'Sur le canal de Port-Lanterne, les lanternes s’éteignent une à une. Un voleur à plumes, une gardienne de flammes, cent lanternes de craie… et un vieux marin que Côme n’arrive pas à toucher.', scenes: EP2 },
  { n: 3, titre: 'Sous la montagne', date: '2026-12-05', resume: 'Perdu sous la montagne, Côme rencontre Lucie et ses champignons, affronte l’homme qui vole le fer… et ouvre son Territoire pour la première fois.', scenes: EP3 },
  { n: 4, partie: 1, titre: 'Le dojo des miroirs', date: '2026-12-12', resume: 'À Cristalbourg, le Territoire d’Aldric recouvre le Grand Tableau avant même qu’il s’ouvre. Dix jours d’entraînement, une nuit d’étoiles, et une revanche.', scenes: EP4 },
  { n: 5, partie: 1, titre: 'La nuit des astres', date: '2026-12-19', resume: 'Haute-Étoile. Les étoiles tombent, et une ombre les ramasse. Isaure Lointaine apprend à Côme qu’un Territoire n’est pas un mur : c’est un ciel.', scenes: EP5 },
  { n: 6, partie: 1, titre: 'Une minute', date: '2026-12-26', resume: 'Retour au dojo des miroirs. Le Grand Tableau doit tenir une minute face à Aldric. Puis un pont noir de Brumeux.', scenes: EP6 },
  { n: 7, partie: 1, titre: 'Marée basse', date: '2027-01-02', resume: 'Port-Lanterne est tombé. Côme revient défier le vieux Fergus, celui qu’il n’avait jamais réussi à toucher.', scenes: EP7 },
  { n: 8, partie: 1, titre: 'Brume-Haute sous la fumée', date: '2027-01-09', resume: 'Le village dort sous la fumée. Pernelle garde la porte depuis huit jours. Et Silas ne se laisse pas toucher.', scenes: EP8 },
  { n: 9, partie: 1, titre: 'Trois apprentis', date: '2027-01-16', resume: 'Il y a vingt ans, l’atelier avait trois apprentis. Une nuit, un cercle de craie, et une promesse sur un toit.', scenes: EP9 },
  { n: 10, partie: 1, titre: 'La dernière fumée', date: '2027-01-23', resume: 'L’aube sur Brume-Haute. Tout le village se bat. Côme et Pernelle face à Silas, pour la dernière page de fumée.', scenes: EP10 },
];
/** Le titre des épisodes annoncés (pas encore là). */
// (EPISODES, habillés de leur opening et de leur générique, est construit plus bas, après A_VENIR.)
// L'arc de Côme : un Territoire appris pas à pas (avalé en 1 s, puis 7 s), jusqu'aux revanches où il touche enfin ceux qu'il ne touchait pas.
export const A_VENIR = {
  11: { titre: 'Le chemin d’Ivoire', resume: 'Deux pages encore. Haute-Étoile, puis Ivoire, la cité blanche, et sa Grande Gardienne que personne n’a jamais battue.', saison: 2 },
};
/** La saison 1 finit à l'épisode 10 ; la saison 2 commence deux semaines plus tard. */
export const FIN_SAISON1 = 10, SAISON2 = '2027-02-06';
export const saisonDe = (n) => (n <= FIN_SAISON1 ? 1 : 2);
export const PREMIER_SAMEDI = '2026-12-12';
export const EPISODES = EPISODES_BRUTS.map((ep) => habiller(ep, (EPISODES_BRUTS.find((x) => x.n === ep.n + 1) || A_VENIR[ep.n + 1])?.titre && `Épisode ${ep.n + 1} · ${(EPISODES_BRUTS.find((x) => x.n === ep.n + 1) || A_VENIR[ep.n + 1]).titre}`));
export { PARTIES };

/** La date de sortie de l'épisode n (n ≥ 4 : un samedi par semaine à partir du 12 décembre 2026). */
export function dateEpisode(n) {
  const e = EPISODES.find((x) => x.n === n);
  if (e) return e.date;
  const d = new Date(`${n <= FIN_SAISON1 ? PREMIER_SAMEDI : SAISON2}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7 * (n <= FIN_SAISON1 ? n - 4 : n - FIN_SAISON1 - 1));
  return d.toISOString().slice(0, 10);
}
/** Un épisode se regarde si sa date est passée et qu'il est écrit. */
export const episodeDispo = (n, jour) => !!EPISODES.find((x) => x.n === n) && dateEpisode(n) <= jour;
/** Le prochain épisode attendu : { n, date, titre? }. */
export function prochainEpisode(jour) {
  let n = EPISODES.length + 1;   // les épisodes écrits ont déjà leur carte (🔒 tant que leur samedi n'est pas venu)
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
    D(1, 'bas1', 4, 'Ton soleil aussi est écrit, Gardienne.', { vide: [false, true] }),
    R('deux', 2, '', { fx: 'flash', vide: [false, true] }),
  ], { vide: [false, true] }),
  A('clarisse', 'nihil', 'citadelle', 150, [
    [0, 'Zénith !'], '', 'La lumière d’Ivoire contre le Blanc.', '', [1, 'Tu brilles. Mais une lumière, ça éclaire seulement ce qui existe.'], '',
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
  S(['come', 'clarisse'], 'citadelle', [
    R('ciel', 5, 'Minuit. Dans les rues d’Ivoire, des pas. Lents. Tous au même rythme.'),
    R('large', 6, 'Les habitants. Le boulanger, les lavandières, les enfants du chœur. Leurs yeux sont blancs.'),
    D(1, 'face1', 5, 'Nihil les a vidés. Ce sont des Effacés, maintenant. Et ils viennent pour toi.'),
    D(0, 'face0', 3, 'Je ne peux pas me battre contre eux !'),
    D(1, 'contre1', 6, 'Tu ne te bats pas contre eux. Tu te bats pour eux. Endors-les. Sans les blesser.'),
    R('deux', 2, '', { fx: 'flash' }),
  ], { heros: HF }),
  A('come', 'efface', 'citadelle', 90, [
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
  A('come', 'efface', 'faille', 100, [
    [0, 'Pernelle, à ta gauche !'], '', 'Les grues de papier et les traits de craie tournent ensemble, comme une seule danse.', '',
    'Il en sort encore du brouillard blanc. Toujours plus.', '', [0, 'On ne lâche rien !'], '', 'Au fond de la faille, quelque chose ouvre les yeux.', '',
  ], { gagnant: 0, heros: HF, niveaux: [2, 1], pv: [2.6, 0.8], vide: [false, true], avec: [{ qui: 'pernelle', camp: 0, niveau: 2, sbire: false }, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 0, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 0, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 800, vide: true}, {qui: 'efface', camp: 1, niveau: 1, pv: 0.6, attente: 1500, vide: true}, {qui: 'efface', camp: 1, niveau: 0, pv: 0.6, attente: 2200, vide: true}, {qui: 'efface', camp: 1, niveau: 1, pv: 1, attente: 2900, vide: true}] }),
  // ---------------- Le Monde Blanc ----------------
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
  A('pernelle', 'nihil', 'faille', 90, [
    [0, 'Lacraie, prépare ton Tableau ! Je gagne du temps !'], '', [1, 'Le papier aussi était blanc, avant.'], '', 'Les grues de papier tourbillonnent autour du Néant.', '',
  ], { gagnant: 1, niveaux: [2, 1], pv: [2, 3], ...VN }),
  S(['come', 'nihil'], 'faille', [
    R('zenith0', 5, 'Les grues de papier retombent, une à une, comme une neige grise.', { vide: [false, true] }),
    D(0, 'yeux0', 5, 'Pernelle… Tu avais promis. À la fin. Pas avant.', { vide: [false, true] }),
    D(0, 'contre0', 4, 'Un trait, puis un autre. Ce que je dessine devient vrai.', { pose: { 0: 'signe' }, vide: [false, true] }),
    D(1, 'face1', 4, 'Et ce que j’efface n’a jamais existé.', { pose: { 1: 'signe' }, vide: [false, true] }),
    R('deux', 5, 'Deux Territoires s’ouvrent. Le Grand Tableau d’abord. Puis, autour de lui, le Monde Blanc.', { fx: 'bataille', vide: [false, true] }),
    D(0, 'face0', 4, 'Le noir du tableau… contre le blanc du néant.', { fx: 'bataille', vide: [false, true] }),
  ], { heros: HF, vide: [false, true] }),
  A('come', 'nihil', 'faille', 200, [
    'Le Grand Tableau s’ouvre. Tout autour, le Monde Blanc attend, comme une marée.', '', [1, 'Ton tableau tient. Pour l’instant.'], '', [0, 'Pas encore !'], '',
    'Puis le Monde Blanc s’étend. Il ronge le tableau noir par les bords.', '', [0, 'Je ne lâche pas !'], '', [1, 'Le Blanc finit toujours par gagner.'], '', [0, 'Pas aujourd’hui !'], '',
  ], { gagnant: 1, heros: HF, niveaux: [1, 2], pv: [3, 3.4], tient: 25, regles: { jauges: [100, 100], choc: 200 }, ...VN }),
  S(['come', 'clarisse'], 'faille', [
    R('zenith0', 5, 'Côme tombe. Le Monde Blanc recouvre tout. Le carnet glisse de ses mains.', { ...ko(0), heros: HF }),
    R('ciel', 6, 'Alors, au-dessus de la faille, une lumière. Le soleil d’Ivoire, qui revient.', ko(0)),
    D(1, 'bas1', 5, 'Debout, Maître des Sceaux. Tu n’as pas fait tout ce chemin pour t’arrêter à la dernière page.', { ...en(1), ...ko(0) }),
    R('large', 7, 'Derrière elle, les voix des Gardiens. Tobias, Fergus, Aldric, Isaure. Et Lucie, Cyprien, Wilhelmine.', ko(0)),
    R('face0', 6, 'Les cinq Gardiens lui lancent chacun un bâton de craie. Gris, bleu, transparent, argenté. Et le dernier, doré.', so(0)),
    D(0, 'face0', 4, 'Cinq villes. Cinq couleurs. Un seul trait.', { heros: HX }),
    D(0, 'tour0', 5, 'Grand Tableau… complet !', { fx: 'territoire0', pose: { 0: 'signe' }, heros: HX }),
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

FILM_SCENES.push(generique('La Nuit sans Craie', 'Un film des Carnets de Côme', FILM_SCENES, null, { acteurs: ['come', 'pernelle'], duree: 26 }));
export const FILM = { id: 'film', titre: 'La Nuit sans Craie', resume: 'À voir après la saison 2 de la série. Un an après le Voyage, le Néant efface le monde, page après page. Côme doit regagner ses cinq signatures, à l’envers, et écrire la dernière sur celui qui a tracé le tout premier sceau.', scenes: FILM_SCENES };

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

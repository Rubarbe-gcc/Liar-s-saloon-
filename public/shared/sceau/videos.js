/**
 * SCEAU — les vidéos d'IA (Kling…) des combats de la saison 1 des Carnets de Côme.
 * Chaque combat filmé a deux plans vidéo : l'ouverture (les deux face à face) et le sommet (le moment le plus fort).
 * Une vidéo games/sceau/videos/<nom>.mp4 présente (listée dans videos/liste.json) se joue à ce plan, par-dessus la 3D,
 * le combat attend qu'elle finisse ; sinon, rien ne change.
 * PLANS_VIDEO : [{ nom, ep, combat, scene, plan, genre, prompt, moment }] ; videoDuPlan(plan) → le nom, ou null.
 * Les textes pour l'IA sont en anglais (c'est ce que ces outils comprennent le mieux) : node scripts/sceau-videos.mjs
 * les écrit dans docs/sceau-kling.md et met à jour la liste des vidéos présentes. Tout reste original (aucun anime copié).
 */

import { EPISODES, FIN_SAISON1 } from './cinema.js';

export const STYLE = 'Original 2D Japanese anime style, cel shading, bold outlines, dramatic rim lighting, cinematic 16:9, dynamic camera, high detail, no text, no subtitles, no logo';
export const NEGATIF = 'text, subtitles, watermark, logo, photorealistic, 3D render, extra limbs, deformed hands, blurry, low quality';

/** À quoi ressemble chaque personnage (d'après sorciers.js et sorcier3d.js). */
export const LOOK = {
  come: 'Côme, a young chalk mage, short messy dark-brown hair, long navy-blue coat over a pale grey shirt, dark trousers, brown boots, pale-blue chalk glow',
  pernelle: 'Pernelle, a young woman with a black bob, cream-white kimono-style coat with a red inner shirt, a folded-paper ornament in her hair',
  theo: 'Théo, a young man with spiky silver-white hair, teal cape with a high collar, a feather on his head, wrapped hands',
  cyprien: 'Cyprien, a tall young man with messy black hair, long black coat with a fur collar, a beak-shaped mask on his head, purple glow',
  wilhelmine: 'Wilhelmine, a pale young woman with long white-blue hair under a raised hood, dark navy long coat, a small lantern, cyan ghostly glow',
  fergus: 'Fergus, an old burly sailor with a dark beard, sleeveless navy vest, tattooed arms, a seashell ornament, blue water glow',
  lucie: 'Lucie, a young woman with messy sandy-blond hair, dark green hooded cape, a mushroom-shaped cap, mint-green glow',
  gedeon: 'Gédéon, a huge bald bearded miner, brown vest, iron gauntlets and shoulder plates, red magnetic glow',
  aldric: 'Aldric, a slim man with grey hair, dark slate coat, a prism crystal ornament, mint-green glassy glow',
  ombeline: 'Ombeline, a slender woman with long black hair, black kimono and gloves, a dark veil over her eyes, violet shadow glow',
  isaure: 'Isaure, a dark-skinned woman with deep red hair, midnight-blue robe, a small golden crown, warm orange starlight glow',
  silas: 'Silas, a middle-aged man with grey hair and a grey beard, long charcoal coat, a smoking pipe, orange ember glow',
  tobias: 'Tobias, a broad tanned man with black hair, earthy brown robe, a wide hat, golden stone glow',
  odile: 'Odile, an elderly woman with white hair, cream-white robe, calm and dignified, a piece of chalk in her hand',
  brumeux: 'the Brumeux, masked hooded figures in dark grey-purple cloaks, their bodies trailing smoke',
  chefbrume: 'the Captain of the Brumeux, a tall masked hooded figure in a dark purple cloak, pink-red glow',
  ferrailleur: 'the Ferrailleurs, masked hooded miners in rust-brown cloaks, orange glow',
};
/** Leur façon de se battre. */
export const COUP = {
  come: 'white chalk lines drawn in mid-air that turn into glowing projectiles',
  pernelle: 'a swarm of origami paper cranes and razor-thin flying paper sheets',
  theo: 'fan-shaped wind gusts and a roaring tornado',
  cyprien: 'a flock of black crows and razor feathers',
  wilhelmine: 'blue will-o-the-wisp flames that pass through everything',
  fergus: 'a high-pressure water jet and a crashing wave',
  lucie: 'glowing green spores and exploding mushrooms',
  gedeon: 'swirling magnetic iron filings and nails fired like cannonballs',
  aldric: 'glass shards and light beams ricocheting off floating mirrors',
  ombeline: 'twin shadow daggers and a creeping black veil',
  isaure: 'falling meteors and spells caught in orbit around her',
  silas: 'thick black smoke hiding glowing embers',
  tobias: 'stone menhirs bursting from the ground and an earthquake',
  odile: 'perfect white chalk circles drawn in one stroke',
  brumeux: 'smoke blades',
  chefbrume: 'violent pink-red smoke blades',
  ferrailleur: 'scrap metal pulled by magnetism',
};
/** Leur Territoire (le monde qu'ils ouvrent). */
export const TERRITOIRE = {
  come: 'a giant blackboard world where chalk drawings come to life',
  pernelle: 'a city of folding paper walls, paper cranes taking off from the rooftops',
  theo: 'the eye of a storm, walls of wind all around',
  cyprien: 'a dark sky full of diving crows',
  wilhelmine: 'a blue limbo filled with ghost lights',
  fergus: 'a rising high tide with geysers bursting up',
  lucie: 'a forest of giant glowing mushrooms',
  gedeon: 'a magnetic pole where scrap metal flies through the air',
  aldric: 'a palace of mirrors reflecting everything endlessly',
  ombeline: 'an endless eclipse',
  isaure: 'a well of stars where everything floats',
  silas: 'a black fog full of hidden embers',
  tobias: 'a circle of giant standing stones',
};
/** Les arènes. */
export const LIEU = {
  village: 'a cobbled village square at the foot of a mountain, half-timbered houses, morning mist',
  toits: 'city rooftops at night, chimneys and crates, moonlight',
  marche: 'a floating market pier on a canal at sunset, boats and crates, hanging lanterns',
  lanternes: 'a sanctuary of stone lanterns at night, glowing lanterns rising into the sky',
  mine: 'a cave full of glowing crystals',
  faille: 'a broken island floating in a white void',
  jardins: 'hanging garden terraces with flowers and waterfalls above the clouds',
  cimetiere: 'a misty graveyard of broken seals, dead trees under the moon',
  observatoire: 'under an open observatory dome, a giant telescope and rings of stars',
};
// Ce que Côme porte selon l'épisode (cinema.js : H1…H5).
const EQUIPEMENT = { 'bandeau-laine': 'a wool headband', 'veste-voyage': 'a travel jacket', 'plume-marin': 'a sailor cap with a feather', 'ciré': 'a sailor oilskin raincoat', mitaines: 'fingerless mittens', astrolabe: 'a brass astrolabe amulet' };
const MOTS_TERR = /Territoire|Tableau|Palais|Voûte|Cité de Papier|s’ouvre|recouvre/;
const SIGNES = {
  come: /Côme|craie|cercle|constellation/, pernelle: /Pernelle|grues?|papier/, theo: /Théo|vent|tourbillon|tempête/, cyprien: /Cyprien|corbeaux|plumes/,
  wilhelmine: /Wilhelmine|flamme bleue|follet/, fergus: /Fergus|la mer|vagues?|marée/, lucie: /Lucie|spores|champignon/, gedeon: /Gédéon|rails|clous|métal/,
  aldric: /Aldric|reflets|miroirs?|verre/, ombeline: /Ombeline|ombre/, isaure: /Isaure|météores|étoiles/, silas: /Silas|fumée/, tobias: /Tobias|menhirs?/, odile: /Odile/,
  chefbrume: /Capitaine/, brumeux: /Brumeux/,
};

const nomCourt = (k) => (LOOK[k] || k).split(',')[0];
function decrireCome(heros) {
  const porte = heros?.porte || {};
  const plus = Object.values(porte).map((x) => EQUIPEMENT[x]).filter(Boolean);
  return LOOK.come + (plus.length ? `, wearing ${plus.join(', ')}` : '');
}
const decrire = (k, heros) => (k === 'come' ? decrireCome(heros) : LOOK[k] || k);

/** Le plan du sommet : une ulti, sinon un Territoire raconté, sinon le dernier moment raconté. */
function sommetDe(sc) {
  const p = sc.plans;
  const ulti = p.findIndex((x) => x.ulti !== undefined);
  if (ulti > 0) return ulti;
  const terr = p.findIndex((x, j) => j > 0 && x.q === undefined && MOTS_TERR.test(x.t || ''));
  if (terr > 0) return terr;
  for (let j = p.length - 1; j > 0; j--) if (p[j].q === undefined && p[j].t) return j;
  return p.length - 1;
}

function promptOuverture(sc) {
  const [a, b] = sc.acteurs, h = sc.combat.heros;
  const allies = (sc.combat.avec || []).filter((x) => x.qui !== b && LOOK[x.qui] && x.qui !== 'brumeux' && x.qui !== 'ferrailleur').map((x) => nomCourt(x.qui));
  const foule = (sc.combat.avec || []).some((x) => x.qui === 'brumeux' || x.qui === 'ferrailleur');
  return `${STYLE}. Setting: ${LIEU[sc.arene] || sc.arene}. Wide low-angle shot: ${decrire(a, h)} faces ${decrire(b, h)}${allies.length ? `, with ${allies.join(' and ')} at their side` : ''}${foule && b !== 'brumeux' && b !== 'ferrailleur' ? `, surrounded by ${b === 'chefbrume' ? LOOK.brumeux : 'many enemies'}` : ''}. Tension before the first strike, wind in their clothes, dust and sparks in the air, the camera slowly pushes in between them. 5 seconds.`;
}
function promptSommet(sc, j) {
  const p = sc.plans[j], cles = sc.combat.cles, h = sc.combat.heros, [a, b] = sc.acteurs;
  let action;
  if (p.ulti !== undefined) {
    const x = cles[p.ulti] || a, y = x === a ? b : a;
    action = `${decrire(x, h)} unleashes their ultimate technique, ${COUP[x]}, at full power against ${nomCourt(y)}; a huge burst of light`;
  } else if (MOTS_TERR.test(p.t || '')) {
    const x = cles.find((k) => SIGNES[k]?.test(p.t)) || a;
    action = `${decrire(x, h)} opens their domain: the whole world around them turns into ${TERRITOIRE[x] || 'a world of their own'}, swallowing ${nomCourt(x === a ? b : a)}`;
  } else {
    const g = sc.combat.gagnant;
    if (g === 0 || g === 1) {
      const w = cles[g], l = cles[1 - g];
      action = `${decrire(w, h)} lands the decisive blow with ${COUP[w]}; ${nomCourt(l)} is thrown back and crashes to the ground`;
    } else if (g === 'nul') action = `${decrire(a, h)} and ${decrire(b, h)} clash at full power, ${COUP[a]} against ${COUP[b]}, the spells collide in a blinding burst`;
    else action = `${decrire(a, h)} and ${nomCourt(b)} are about to strike when the duel is suddenly interrupted: a shockwave tears the ground between them and they leap apart`;
  }
  return `${STYLE}. Setting: ${LIEU[sc.arene] || sc.arene}. Climax of the fight: ${action}. Slow motion at the moment of impact, then a fast camera move, debris and glowing particles. 5 seconds.`;
}

/** Les plans vidéo de la saison 1 (dans l'ordre des épisodes). */
export const PLANS_VIDEO = [];
const PAR_PLAN = new Map();
for (const ep of EPISODES) {
  if (ep.n > FIN_SAISON1) continue;
  let k = 0;
  ep.scenes.forEach((sc, s) => {
    if (!sc.combat || sc.gen) return;
    k++;
    const base = `s1e${String(ep.n).padStart(2, '0')}-c${k}`, j = sommetDe(sc);
    for (const [genre, plan, prompt] of [['ouverture', 0, promptOuverture(sc)], ['sommet', j, promptSommet(sc, j)]]) {
      const v = { nom: `${base}-${genre}`, ep: ep.n, combat: k, scene: s, plan, genre, acteurs: sc.acteurs, prompt, moment: sc.plans[plan].t || '' };
      PLANS_VIDEO.push(v);
      PAR_PLAN.set(sc.plans[plan], v.nom);
    }
  });
}
/** Le nom de la vidéo d'un plan (le même objet que dans EPISODES), ou null. */
export const videoDuPlan = (plan) => PAR_PLAN.get(plan) || null;

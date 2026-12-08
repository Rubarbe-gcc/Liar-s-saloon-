/**
 * SCEAU — les voix du Cinéma (film et série), enregistrées avec Gemini TTS
 * par `scripts/sceau-voix-gemini.mjs` (lancé par l'utilisateur avec sa clé).
 * Une réplique = un fichier `voix-cine/<cle>.mp3`, la clé vient du personnage et du texte :
 * changer une réplique change sa clé, il suffit de relancer le script.
 */

/** Le casting : une voix Gemini (30 voix toutes faites) et un jeu d'acteur par personnage. */
export const CASTING = {
  recit: { voix: 'Charon', style: 'narrateur de film d\'animation japonaise doublé en français, voix grave et posée, conte une légende' },
  come: { voix: 'Puck', style: 'jeune héros d\'animé doublé en français, 17 ans, courageux, sincère, un peu insolent' },
  pernelle: { voix: 'Zephyr', style: 'jeune sorcière d\'animé doublée en français, vive, blessée, rongée par la vengeance' },
  nihil: { voix: 'Enceladus', style: 'méchant d\'animé doublé en français, voix lente et vide, presque murmurée, glaçante' },
  clarisse: { voix: 'Kore', style: 'grande gardienne d\'animé doublée en français, noble, fière, solennelle' },
  isaure: { voix: 'Autonoe', style: 'sorcière d\'animé doublée en français, rêveuse et lumineuse' },
  rosalind: { voix: 'Achernar', style: 'sorcière d\'animé doublée en français, douce, mystérieuse, comme dans un rêve' },
  lucie: { voix: 'Leda', style: 'jeune sorcière d\'animé doublée en français, curieuse, un peu timide' },
  hector: { voix: 'Alnilam', style: 'colosse d\'animé doublé en français, voix grave, autoritaire' },
  aldric: { voix: 'Iapetus', style: 'sorcier d\'animé doublé en français, précis, élégant, un peu hautain' },
  gedeon: { voix: 'Algenib', style: 'guerrier d\'animé doublé en français, voix rauque et lourde, colère contenue' },
  wilhelmine: { voix: 'Vindemiatrix', style: 'sorcière fantôme d\'animé doublée en français, voix légère et mélancolique' },
  ombeline: { voix: 'Gacrux', style: 'sorcière de l\'ombre d\'animé doublée en français, voix basse, calme, inquiétante' },
  fergus: { voix: 'Orus', style: 'marin sorcier d\'animé doublé en français, voix forte, franche, chaleureuse' },
  cyprien: { voix: 'Algieba', style: 'sorcier aux corbeaux d\'animé doublé en français, voix suave, ironique' },
  silas: { voix: 'Rasalgethi', style: 'rival d\'animé doublé en français, amer, menaçant, voix enfumée' },
  theo: { voix: 'Fenrir', style: 'jeune sorcier du vent d\'animé doublé en français, excité, rapide, rieur' },
  tobias: { voix: 'Schedar', style: 'sorcier de pierre d\'animé doublé en français, voix lente, grave, solide' },
  ysolde: { voix: 'Sulafat', style: 'sorcière du feu d\'animé doublée en français, chaude, déterminée' },
  corentin: { voix: 'Umbriel', style: 'sorcier de la foudre d\'animé doublé en français, nerveux, rapide' },
  maelle: { voix: 'Despina', style: 'sorcière du givre d\'animé doublée en français, froide, posée' },
  selene: { voix: 'Erinome', style: 'sorcière de l\'encre d\'animé doublée en français, calme, énigmatique' },
  bastien: { voix: 'Sadaltager', style: 'moine combattant d\'animé doublé en français, voix profonde et sage' },
  lysandre: { voix: 'Pulcherrima', style: 'escrimeuse d\'animé doublée en français, tranchante, sûre d\'elle' },
  ilian: { voix: 'Iapetus', style: 'sorcier de l\'espace d\'animé doublé en français, distant, serein' },
  vesna: { voix: 'Aoede', style: 'sculptrice d\'animé doublée en français, patiente, chaleureuse' },
  oriane: { voix: 'Callirrhoe', style: 'sorcière des plantes d\'animé doublée en français, douce et joyeuse' },
  gaspard: { voix: 'Schedar', style: 'vieux sorcier du temps d\'animé doublé en français, voix lente et usée' },
  nell: { voix: 'Laomedeia', style: 'sorcière louve d\'animé doublée en français, sauvage, enjouée' },
  margaux: { voix: 'Gacrux', style: 'empoisonneuse d\'animé doublée en français, voix mielleuse, perfide' },
  melisse: { voix: 'Sadachbia', style: 'sorcière des abeilles d\'animé doublée en français, vive, bavarde' },
  baptiste: { voix: 'Achird', style: 'joueur d\'animé doublé en français, charmeur, sûr de sa chance' },
  octave: { voix: 'Zubenelgenubi', style: 'musicien d\'animé doublé en français, léger, théâtral' },
  ninon: { voix: 'Leda', style: 'jeune tisseuse d\'animé doublée en français, timide, attentive' },
  barnabe: { voix: 'Alnilam', style: 'mécanicien d\'animé doublé en français, bourru, franc' },
  salome: { voix: 'Kore', style: 'sorcière du sel d\'animé doublée en français, sévère, droite' },
  philemon: { voix: 'Algieba', style: 'alchimiste d\'animé doublé en français, rusé, rapide' },
  odile: { voix: 'Sulafat', style: 'vieille maîtresse sorcière d\'animé doublée en français, voix douce, ferme et chaleureuse', sansCris: true },
  malcendre: { voix: 'Algenib', style: 'démon ancien d\'animé doublé en français, voix énorme, grave et rocailleuse, lente et cruelle', sansCris: true },
  // Les sbires du Cinéma (masqués, sans cris de combat).
  brumeux: { voix: 'Algenib', style: 'homme de main masqué d\'animé doublé en français, voix étouffée et sifflante', sansCris: true },
  chefbrume: { voix: 'Schedar', style: 'capitaine des hommes de main d\'animé doublé en français, cruel, sûr de lui', sansCris: true },
  ferrailleur: { voix: 'Enceladus', style: 'brute de mine d\'animé doublée en français, voix rauque', sansCris: true },
};
const FEMMES = 'Zephyr Kore Leda Aoede Callirrhoe Autonoe Despina Erinome Laomedeia Achernar Pulcherrima Vindemiatrix Sadachbia Sulafat Gacrux'.split(' ');
export const castingDe = (id) => CASTING[id] || { voix: 'Iapetus', style: 'personnage d\'animé doublé en français' };
export const estFemme = (voix) => FEMMES.includes(voix);

/** L'émotion d'une réplique, lue dans sa ponctuation (le script la donne à Gemini). */
export function emotionDe(t) {
  if (/!!|!\s*$/.test(t) && t.length < 30) return 'crié de toutes ses forces, comme un cri de combat d\'animé';
  if (/!/.test(t)) return 'avec intensité et émotion, la voix qui monte';
  if (/…\s*$|\.\.\.\s*$/.test(t)) return 'à voix basse, hésitant, avec des silences';
  if (/\?\s*$/.test(t)) return 'interrogatif, tendu';
  return 'naturel, jeu d\'acteur sincère';
}

/** Une clé courte et stable pour (personnage, texte). */
export function cleVoix(id, texte) {
  let h = 0x811c9dc5;
  const s = `${id}|${texte}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${id}-${h.toString(36)}`;
}

/** Qui parle dans un plan : l'id du sorcier, ou 'recit' pour le narrateur. */
export const parleur = (scene, plan) => (plan.q === undefined ? 'recit' : scene.acteurs[plan.q]);

/** Toutes les répliques à enregistrer (sans doublon). */
export function repliques(listeScenes) {
  const vu = new Map();
  for (const scenes of listeScenes) for (const sc of scenes) for (const p of sc.plans || []) {
    if (!p.t) continue;
    const id = parleur(sc, p);
    const cle = cleVoix(id, p.t);
    if (!vu.has(cle)) vu.set(cle, { cle, id, texte: p.t });
  }
  return [...vu.values()];
}

/* ---------------- Les cris de combat ---------------- */
/**
 * Les cris des combats (élan, gros cri, douleur, K.O., saut), enregistrés avec la voix de chaque
 * personnage, la même que dans le Cinéma (le script les fait après les répliques). Fichiers :
 * voix-cine/<cleCri>.mp3. Changer un cri change sa clé : relancer le script.
 */
export const CRIS = {
  attaque: ['Ha !', 'Hyah !', 'Tah !'],
  fort: ['Haaaaaaa !', 'Ooraaaah !'],
  mal: ['Agh !', 'Nngh !'],
  ko: ['Aaaaargh…'],
  saut: ['Hop !'],
};
/** Le jeu d'acteur de chaque famille de cris (donné à Gemini, pas prononcé). */
export const JEU_CRIS = {
  attaque: 'cri bref et sec en portant un coup',
  fort: 'énorme cri de rage, à pleins poumons, en lâchant son attaque la plus forte',
  mal: 'cri de douleur, il vient d\'être touché',
  ko: 'long râle de défaite, il s\'effondre',
  saut: 'petit cri d\'élan en sautant',
};
export const cleCri = (id, k, i) => cleVoix(id, `cri|${k}|${CRIS[k][i]}`);
/** Tous les cris à enregistrer : chaque personnage du casting (le narrateur excepté). */
export const crisAEnregistrer = (ids = Object.keys(CASTING).filter((k) => k !== 'recit' && !CASTING[k].sansCris)) =>
  ids.flatMap((id) => Object.entries(CRIS).flatMap(([k, l]) => l.map((texte, i) => ({ cle: cleCri(id, k, i), id, texte, cri: k }))));

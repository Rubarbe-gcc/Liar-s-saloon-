/**
 * FIESTA — la partie : un plateau en boucle, des pièces, des étoiles, des objets, des mini-jeux.
 *
 * Module ISO. Toute la partie tient dans un objet JSON, hasard compris (la
 * graine avance dans `p.alea`) : elle se range et se reprend.
 *
 * Un tour :
 *   minijeu   → tout le monde joue le même mini-jeu (chacun pour soi, 2 contre 2
 *               ou 1 contre tous, voir minijeux.js) ;
 *   resultats → le classement rapporte des pièces ;
 *   des       → chacun, dans l'ordre du classement, peut se servir d'un objet,
 *               lance son dé (1 à 10) et avance sur la boucle. En passant devant
 *               l'étoile avec ${PRIX_ETOILE} pièces, on l'achète (elle part ailleurs).
 *               Les cases : bleue (+3), rouge (−3), chance, objet, boutique, orage ;
 *   boutique  → (un humain arrêté sur une boutique) il achète un objet ou passe.
 * Après le dernier tour, trois étoiles bonus ; on gagne aux étoiles, puis aux pièces.
 */

import { MINIJEUX, MINIJEU, scoreOrdinateur } from './minijeux.js';
import * as CC from './cachecache.js';
import { grapheDe, boucleSeule } from './cartes.js';

export const JOUEURS_MAX = 4;
export const NIVEAUX = ['facile', 'normal', 'expert'];
/** La durée d'une partie, en tours (le nom « longueur » est resté dans les réglages). */
export const LONGUEURS = { courte: 10, normale: 15, longue: 20 };
export const NB_CASES = 36;
export const FACES = 10;
export const PRIX_ETOILE = 20;
export const PIECES_DEPART = 10;
export const OBJETS_MAX = 3;
/** Les pièces du mini-jeu, selon le rang (chacun pour soi). En équipe : 10 aux gagnants, 5 à tous en cas d'égalité. */
export const GAINS = [10, 5, 2, 0];

/** Les cases du plateau. */
export const CASES = {
  depart: { nom: 'Départ', glyphe: '🏁', texte: 'Le début de la boucle.' },
  bleue: { nom: 'Case bleue', glyphe: '', texte: 'Gagnez 3 pièces (6 dans les trois derniers tours).' },
  rouge: { nom: 'Case rouge', glyphe: '', texte: 'Perdez 3 pièces (6 dans les trois derniers tours).' },
  chance: { nom: 'Chance', glyphe: '❓', texte: 'Un coup du sort, souvent heureux.' },
  objet: { nom: 'Cadeau', glyphe: '🎁', texte: 'Un objet gratuit.' },
  boutique: { nom: 'Boutique', glyphe: '🛒', texte: 'Achetez un objet.' },
  orage: { nom: 'Orage', glyphe: '⛈️', texte: 'Un mauvais coup : pièces perdues, objet envolé, ou l’étoile qui file ailleurs.' },
};
/** Combien de chaque case, pour une boucle de 36 (le reste est bleu). */
const MELANGE = { boutique: 2, orage: 3, chance: 4, objet: 3, rouge: 7 };

/** Les objets : un seul par tour, avant de lancer son dé. */
export const OBJETS = {
  double: { nom: 'Double dé', glyphe: '🎲', prix: 6, texte: 'Lancez deux dés.' },
  triple: { nom: 'Triple dé', glyphe: '🎰', prix: 12, texte: 'Lancez trois dés.' },
  turbo: { nom: 'Baskets turbo', glyphe: '👟', prix: 5, texte: '+5 cases à ce lancer.' },
  aimant: { nom: 'Aimant', glyphe: '🧲', prix: 8, texte: 'Volez 10 pièces au plus riche des autres.' },
  cle: { nom: 'Clé de l’étoile', glyphe: '🗝️', prix: 20, texte: 'Filez tout droit jusqu’à l’étoile.' },
};
/** Les étoiles bonus de la fin. */
export const BONUS = {
  minijeux: { nom: 'Roi des mini-jeux', glyphe: '🎮', texte: 'le plus de mini-jeux gagnés' },
  pieces: { nom: 'Roi des pièces', glyphe: '🪙', texte: 'le plus de pièces gagnées dans la partie' },
  chance: { nom: 'Roi de la chance', glyphe: '🍀', texte: 'le plus de cases Chance et Cadeau' },
};

export const COULEURS = ['#ff4d6d', '#3fa9ff', '#3ecf6e', '#ffc83d'];
export const AVATARS = ['🦊', '🐼', '🐸', '🐙', '🦄', '🐯', '🐧', '🐵', '🦁', '🐨', '🐷', '🐲', '🤖', '👽', '🦖', '🐝', '🐰', '🦉', '🐻', '🐱'];
export const NOMS_ORDI = ['Robotto', 'Pixel', 'Bip-Bop', 'Turbo', 'Gizmo', 'Néon'];

/** Les styles de mini-jeux (voir minijeux.js). */
export const FORMATS = {
  chacun: { nom: 'Chacun pour soi', glyphe: '🎯' },
  duo: { nom: '2 contre 2', glyphe: '🤝' },
  seul: { nom: '1 contre tous', glyphe: '⚔️' },
};
/** `tous` : les trois styles de mini-jeux se mêlent ; `chacun` : seulement les mini-jeux chacun pour soi. */
export const MODES = ['tous', 'chacun'];

/* ------------------------------------------------------------------ */
/* Le hasard, rangé dans la partie                                     */
/* ------------------------------------------------------------------ */

export function graineDe(texte) {
  let h = 2166136261;
  for (const c of String(texte)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export function hasard(p) {
  p.alea = (p.alea + 0x6d2b79f5) >>> 0;
  let t = p.alea;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const entier = (p, n) => Math.floor(hasard(p) * n);
const de6 = (p) => 1 + entier(p, 6);
function melanger(p, l) {
  for (let i = l.length - 1; i > 0; i--) { const j = entier(p, i + 1); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

/* ------------------------------------------------------------------ */
/* Création                                                            */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Le réseau : une grande boucle et ses raccourcis (cartes.js)          */
/* ------------------------------------------------------------------ */

const vieux = new Map();
/** Le réseau de la partie (une vieille partie, sans réseau : la boucle seule). */
export function reseau(p) {
  if (p.reseau) return grapheDe(p.carte);
  const k = `${p.carte}|${p.cases.length}`;
  if (!vieux.has(k)) vieux.set(k, boucleSeule(p.carte, p.cases.length));
  return vieux.get(k);
}

/** Les distances (en pas, dans le sens de la marche) d'une case à toutes les autres. */
function distances(g) {
  if (g.dist) return g.dist;
  const n = g.xy.length;
  g.preds = g.xy.map(() => []);
  g.suiv.forEach((ss, c) => ss.forEach((x) => g.preds[x].push(c)));
  g.dist = g.xy.map((_, de) => {
    const d = Array(n).fill(Infinity);
    d[de] = 0;
    const file = [de];
    while (file.length) { const c = file.shift(); for (const x of g.suiv[c]) if (d[x] === Infinity) { d[x] = d[c] + 1; file.push(x); } }
    return d;
  });
  return g.dist;
}

/** Combien de pas pour atteindre la case `vers` depuis `de` (sur la case même : un tour). */
export function pas(p, de, vers) {
  const g = reseau(p);
  const D = distances(g);
  if (de !== vers) return D[de]?.[vers] ?? Infinity;
  return Math.min(...g.suiv[de].map((x) => 1 + D[x][vers]));
}

/** À combien de cases de l'étoile est cette case (par le plus court chemin). */
export const distanceEtoile = (p, de) => pas(p, de, p.etoile);

/** Le plus court chemin vers l'étoile depuis une case (les cases, dans l'ordre, l'étoile comprise). */
export function cheminEtoile(p, de) {
  const g = reseau(p);
  const D = distances(g);
  const res = [];
  let c = de;
  for (let k = 0; k < 200; k++) {
    c = g.suiv[c].reduce((a, b) => (D[b][p.etoile] < D[a][p.etoile] ? b : a));
    res.push(c);
    if (c === p.etoile) break;
  }
  return res;
}

/** Un carrefour : les chemins qui en partent, avec leur nom et la distance à l'étoile par là. */
export function optionsCarrefour(p, c) {
  const g = reseau(p);
  const D = distances(g);
  return g.suiv[c].map((vers, k) => {
    const b = g.branches.find((x) => x.cases[0] === vers);
    return { k, vers, nom: b ? b.nom : 'La grande boucle', risque: !!b?.risque, raccourci: !!b, etoile: 1 + D[vers][p.etoile] };
  });
}

/**
 * Le chemin de `n` pas depuis `de`, avec les choix `choix` aux carrefours
 * (sans hasard : l'écran s'en sert pour demander). `attente` : le premier
 * carrefour où il manque un choix ({ apres, case, options }), ou null.
 */
export function parcourir(p, de, n, choix = []) {
  const g = reseau(p);
  const chemin = [];
  let c = de, k = 0;
  for (let x = 0; x < n; x++) {
    const ss = g.suiv[c];
    if (ss.length > 1) {
      const v = choix[k];
      if (!Number.isInteger(v) || v < 0 || v >= ss.length) return { chemin, attente: { apres: x, case: c, options: optionsCarrefour(p, c) } };
      c = ss[v]; k += 1;
    } else c = ss[0];
    chemin.push(c);
  }
  return { chemin, attente: null };
}

/** Le plateau : le départ, puis des cases mêlées ; deux boutiques face à face, les raccourcis risqués plus rouges. */
export function construirePlateau(p, carte = 'prairie') {
  const g = grapheDe(carte);
  distances(g);
  const n = g.xy.length, nb = g.nBoucle;
  const cases = Array(n).fill('bleue');
  const carrefour = (c) => g.suiv[c].length > 1 || g.preds[c].length > 1;
  const voisins = (c) => [...g.suiv[c], ...g.preds[c]];
  cases[0] = 'depart';
  let b1 = 6 + entier(p, 5);
  while (carrefour(b1) || carrefour((b1 + Math.round(nb / 2)) % nb)) b1 += 1;
  cases[b1] = 'boutique';
  cases[(b1 + Math.round(nb / 2)) % nb] = 'boutique';
  const compte = { orage: 0, chance: 0, objet: 0, rouge: 0 };
  // Les raccourcis : un risqué a un orage au milieu et une case rouge sur deux ; un sûr, une case chance.
  for (const b of g.branches) {
    const m = Math.floor(b.cases.length / 2);
    if (b.risque) {
      b.cases.forEach((c, k) => { if (k === m) { cases[c] = 'orage'; compte.orage += 1; } else if (k % 2 === 0) { cases[c] = 'rouge'; compte.rouge += 1; } });
    } else { cases[b.cases[m]] = 'chance'; compte.chance += 1; }
  }
  const echelle = n / NB_CASES;
  const places = melanger(p, Array.from({ length: n - 1 }, (_, i) => i + 1));
  for (const [type, k] of Object.entries(MELANGE)) {
    if (type === 'boutique') continue;
    const voulu = Math.round(k * echelle) - (compte[type] || 0);
    for (let x = 0; x < voulu; x++) {
      const at = places.findIndex((c) => cases[c] === 'bleue' && !carrefour(c) && (type === 'rouge' || voisins(c).every((v) => cases[v] === 'bleue' || cases[v] === 'rouge')));
      if (at < 0) continue;
      cases[places[at]] = type;
      places.splice(at, 1);
    }
  }
  return cases;
}

/** L'étoile se pose sur une case bleue, loin d'où elle était (et loin des joueurs si possible). */
function placerEtoile(p, loinDe = 0) {
  const loin = (i) => Math.min(pas(p, i, loinDe), pas(p, loinDe, i));
  const bleues = p.cases.map((t, i) => i).filter((i) => p.cases[i] === 'bleue');
  let choix = bleues.filter((i) => loin(i) >= 10 && p.joueurs.every((j) => j.pos !== i));
  if (!choix.length) choix = bleues.filter((i) => i !== loinDe);
  p.etoile = choix[entier(p, choix.length)];
}

/**
 * @param {{ joueurs: Array<{nom:string, avatar:string, humain:boolean}>, niveau?: string, longueur?: string, modes?: string, graine?: string|number }} o
 */
/** Les cartes : le même jeu, un décor 3D et un parcours différents (games/fiesta/js/plateau3d.js). */
export const CARTES = {
  prairie: { nom: 'Prairie des Moulins', glyphe: '🌻', texte: 'Moulins, champs de fleurs et ruisseau : la balade tranquille.' },
  ruines: { nom: 'Ruines de Jade', glyphe: '🗿', texte: 'Un temple perdu dans la jungle, et son joyau qui brille.' },
  foire: { nom: 'Foire aux Lanternes', glyphe: '🎡', texte: 'La fête foraine de nuit : grande roue, manège et lanternes.' },
  crique: { nom: 'Baie des Corsaires', glyphe: '🏴‍☠️', texte: 'Sable chaud, galion échoué et coffres au trésor.' },
  engrenages: { nom: 'Cité des Engrenages', glyphe: '⚙️', texte: 'Une ville d’usines au crépuscule : roues dentées et vapeur.' },
};

export function creerPartie({ joueurs, niveau = 'normal', longueur = 'normale', modes = 'tous', carte = 'prairie', graine = Date.now() } = {}) {
  if (!joueurs || joueurs.length < 2 || joueurs.length > JOUEURS_MAX) throw new Error('de 2 à 4 joueurs');
  const p = {
    v: 3, reseau: true, alea: graineDe(graine), niveau: NIVEAUX.includes(niveau) ? niveau : 'normal',
    longueur: LONGUEURS[longueur] ? longueur : 'normale',
    modes: MODES.includes(modes) ? modes : 'tous',
    joueurs: joueurs.map((j, i) => ({
      i, nom: String(j.nom || `Joueur ${i + 1}`).slice(0, 12), avatar: j.avatar || AVATARS[i], couleur: COULEURS[i],
      humain: !!j.humain, pos: 0, bloque: false, victoires: 0,
      pieces: PIECES_DEPART, etoiles: 0, objets: [], gagnees: 0, chances: 0,
    })),
    cases: [], etoile: 0, tours: 0, tour: 0, phase: 'minijeu', minijeu: null, format: null, dernierSeul: null, recents: [], scores: [], ordreHumains: [],
    classement: [], equipes: null, resolution: null, jeu: null, des: [], gains: [], aJouer: [], boutique: null, journal: [], bonus: [], vainqueur: null,
  };
  p.tours = LONGUEURS[p.longueur];
  p.carte = CARTES[carte] ? carte : Object.keys(CARTES)[entier(p, Object.keys(CARTES).length)];
  p.cases = construirePlateau(p, p.carte);
  placerEtoile(p, 0);
  nouveauTour(p);
  return p;
}

/** Les trois derniers tours : les cases bleues et rouges comptent double. */
export const derniersTours = (p) => p.tour > p.tours - 3;

const refus = (raison) => ({ ok: false, raison });
export const fin = (p) => p.cases.length - 1;


/* ------------------------------------------------------------------ */
/* Le mini-jeu                                                         */
/* ------------------------------------------------------------------ */

/** Un mini-jeu du style voulu, qu'on n'a pas joué récemment. */
function choisirMinijeu(p, style) {
  const duStyle = MINIJEUX.filter((m) => m.style === style);
  const frais = duStyle.filter((m) => !p.recents.includes(m.id));
  const dispo = frais.length ? frais : duStyle;
  const m = dispo[entier(p, dispo.length)];
  p.recents = [...p.recents, m.id].slice(-4);
  return m.id;
}

/** Le format du tour (une vieille partie sans format joue chacun pour soi). */
export const formatDe = (p) => p.format || { type: 'chacun', equipes: null };

/** Le nom du format, avec le bon compte (« 1 contre 3 », « 1 contre 2 »). */
export function nomFormat(p) {
  const f = formatDe(p);
  return f.type === 'seul' ? `1 contre ${p.joueurs.length - 1}` : FORMATS[f.type].nom;
}

/**
 * Le style du mini-jeu du tour, tiré au sort : à quatre, la moitié des tours
 * se jouent chacun pour soi, un quart à 2 contre 2, un quart à 1 contre 3 ;
 * à trois, un tour sur trois environ à 1 contre 2 ; à deux, toujours en duel.
 */
function choisirStyle(p) {
  const n = p.joueurs.length;
  const r = hasard(p);
  if (p.modes !== 'chacun' && n === 4) return r < 0.5 ? 'chacun' : r < 0.75 ? 'duo' : 'seul';
  if (p.modes !== 'chacun' && n === 3) return r < 0.65 ? 'chacun' : 'seul';
  return 'chacun';
}

/** Les camps du tour. Le joueur seul n'est jamais deux fois de suite le même. */
function formerEquipes(p, type) {
  const tous = p.joueurs.map((j) => j.i);
  if (type === 'duo') {
    const [a, b, c, d] = melanger(p, tous);
    return { type, equipes: [[a, b], [c, d]] };
  }
  if (type === 'seul') {
    const candidats = tous.filter((i) => i !== p.dernierSeul);
    const solo = candidats[entier(p, candidats.length)];
    p.dernierSeul = solo;
    return { type, equipes: [[solo], tous.filter((i) => i !== solo)] };
  }
  return { type, equipes: null };
}

function nouveauTour(p) {
  p.tour += 1;
  p.phase = 'minijeu';
  const style = choisirStyle(p);
  p.minijeu = choisirMinijeu(p, style);
  p.format = formerEquipes(p, style);
  p.equipes = null;
  p.resolution = null;
  p.scores = p.joueurs.map(() => null);
  p.gains = [];
  p.classement = [];
  p.des = [];
  p.aJouer = [];
  p.jeu = null;
  // Un mini-jeu qui se joue manche par manche : la partie le mène.
  if (MINIJEU[p.minijeu].interactif) {
    p.jeu = CC.nouveau(p.format.equipes[1]);
    jouerOrdis(p);
    return;
  }
  // L'ordinateur a déjà « joué » : son score attend d'être révélé.
  for (const j of p.joueurs) if (!j.humain) p.scores[j.i] = scoreOrdinateur(p.minijeu, p.niveau, () => hasard(p), contexte(p, j.i));
  // Que des ordinateurs à la table : le mini-jeu se classe tout seul.
  if (!humainSuivant(p)) classer(p);
}

/* ------------------------------------------------------------------ */
/* Le mini-jeu interactif : le cache-cache du Fantôme                  */
/* ------------------------------------------------------------------ */

const fantomeDe = (p) => formatDe(p).equipes[0][0];

/** Ce joueur doit-il agir maintenant (se cacher, ou ouvrir une porte) ? */
export function doitAgir(p, i) {
  const st = p.jeu;
  if (p.phase !== 'minijeu' || !st) return false;
  if (st.etape === 'cache') return st.libres.includes(i) && st.choix[i] === undefined;
  if (st.etape === 'cherche') return i === fantomeDe(p);
  return false;
}

/** L'ordinateur joue ce qu'il a à jouer, jusqu'à ce qu'un humain doive agir (ou la fin). */
export function jouerOrdis(p) {
  const st = p.jeu;
  if (!st || p.phase !== 'minijeu') return;
  const R = () => hasard(p);
  for (let garde = 0; garde < 60 && st.etape !== 'fini'; garde++) {
    if (st.etape === 'cache') {
      for (const i of CC.reste(st)) if (!p.joueurs[i].humain) CC.cacher(st, i, CC.cachetteAuHasard(st, R));
      if (CC.reste(st).length) return;
      CC.versRecherche(st, R);
    } else {
      if (p.joueurs[fantomeDe(p)].humain) return;
      CC.chercher(st, CC.porteOrdi(st, p.niveau, R));
    }
  }
  if (st.etape === 'fini') {
    const f = fantomeDe(p);
    p.scores = p.joueurs.map((j) => (j.i === f ? CC.attrapes(st) : CC.manchesTenues(st, j.i)));
    classer(p);
  }
}

/** Un humain agit : il se cache dans une pièce, ou (le fantôme) ouvre une porte. */
export function agir(p, i, piece) {
  if (!doitAgir(p, i)) return refus('joueur');
  const st = p.jeu;
  const r = st.etape === 'cache' ? CC.cacher(st, i, piece) : CC.chercher(st, piece);
  if (!r.ok) return r;
  jouerOrdis(p);
  return { ok: true };
}

/** L'ordinateur agit à la place d'un joueur (parti, absent, trop lent). */
function agirOrdi(p, i) {
  const st = p.jeu;
  const R = () => hasard(p);
  return agir(p, i, st.etape === 'cache' ? CC.cachetteAuHasard(st, R) : CC.porteOrdi(st, 'facile', R));
}

/** Le temps est écoulé : l'ordinateur joue tout ce qui reste, jusqu'à la fin du cache-cache. */
export function finirJeu(p) {
  for (let garde = 0; garde < 60 && p.phase === 'minijeu' && p.jeu; garde++) {
    const qui = p.joueurs.find((j) => doitAgir(p, j.i));
    if (!qui) break;
    agirOrdi(p, qui.i);
  }
}

/**
 * Le rôle d'un joueur dans le mini-jeu du tour : `chacun`, `equipe` (avec
 * son coéquipier), ou, en 1 contre tous, `solo` ou `autres` (avec la liste
 * des autres, dans l'ordre où le joueur seul les affronte).
 */
export function contexte(p, i) {
  const f = formatDe(p);
  if (f.type === 'chacun') return { role: 'chacun' };
  const [A, B] = f.equipes;
  if (f.type === 'duo') return { role: 'equipe', equipe: A.includes(i) ? A : B };
  return { role: A[0] === i ? 'solo' : 'autres', solo: A[0], autres: B };
}

/**
 * Le prochain humain qui doit jouer le mini-jeu, ou null. Dans un mini-jeu
 * où le joueur seul affronte en direct ce que les autres ont fait (le
 * gardien des tirs au but), il passe en dernier.
 */
export function humainSuivant(p) {
  if (p.jeu) return p.joueurs.find((j) => j.humain && doitAgir(p, j.i)) || null;
  const libres = p.joueurs.filter((j) => j.humain && p.scores[j.i] === null);
  const f = formatDe(p);
  if (libres.length > 1 && f.type === 'seul' && MINIJEU[p.minijeu]?.soloEnDernier) return libres.find((j) => j.i !== f.equipes[0][0]);
  return libres[0] || null;
}

/** Ce joueur seul attend que les autres aient joué (vrai seulement pour le gardien des tirs au but). */
export function attendLesAutres(p, i) {
  const f = formatDe(p);
  if (f.type !== 'seul' || !MINIJEU[p.minijeu]?.soloEnDernier || f.equipes[0][0] !== i) return false;
  return f.equipes[1].some((x) => p.scores[x] === null);
}

/** Un humain vient de finir le mini-jeu. */
export function score(p, i, valeur) {
  if (p.phase !== 'minijeu') return refus('phase');
  if (p.jeu) return refus('interactif');
  const j = p.joueurs[i];
  if (!j || !j.humain || p.scores[i] !== null) return refus('joueur');
  if (!Number.isFinite(valeur)) return refus('score');
  p.scores[i] = valeur;
  if (!humainSuivant(p)) classer(p);
  return { ok: true };
}

/**
 * L'ordinateur joue le mini-jeu à la place d'un joueur : parti, coupé du
 * réseau, ou trop lent (en ligne).
 */
export function scoreAuto(p, i, niveau = 'facile') {
  if (p.phase !== 'minijeu') return refus('phase');
  if (p.jeu) return doitAgir(p, i) ? agirOrdi(p, i) : refus('joueur');
  if (!p.joueurs[i] || p.scores[i] !== null) return refus('joueur');
  p.scores[i] = scoreOrdinateur(p.minijeu, niveau, () => hasard(p), contexte(p, i));
  if (!humainSuivant(p)) classer(p);
  return { ok: true };
}

/**
 * Le classement du mini-jeu, et les dés qu'il rapporte. Les ex æquo partagent
 * le même rang (et les mêmes dés).
 */
function classer(p) {
  if (formatDe(p).type !== 'chacun') { classerEquipes(p); return; }
  p.equipes = null;
  const sens = MINIJEU[p.minijeu].sens;
  const ordre = p.joueurs.map((j) => j.i).sort((a, b) => (sens === 'haut' ? p.scores[b] - p.scores[a] : p.scores[a] - p.scores[b]));
  const n = p.joueurs.length;
  let rang = 0;
  p.classement = ordre.map((i, k) => {
    if (k > 0 && p.scores[i] !== p.scores[ordre[k - 1]]) rang = k;
    return { i, rang, score: p.scores[i] };
  });
  // Les pièces : 10 au premier, puis 5, 2, 0 (les ex æquo partagent leur rang ; à deux ou trois, le dernier n'a rien).
  p.gains = p.classement.map(({ i, rang: r }) => ({ i, pieces: r >= n - 1 ? 0 : GAINS[r] }));
  donnerGains(p);
  for (const c of p.classement) if (c.rang === 0) p.joueurs[c.i].victoires += 1;
  p.aJouer = p.classement.map((c) => c.i);
  p.phase = 'resultats';
}

/**
 * En équipe. À 2 contre 2, les points des coéquipiers s'additionnent ; à un
 * contre tous, le mini-jeu confronte les choix de chacun (`resoudre`). Les
 * gagnants lancent deux dés chacun, les perdants un seul. Le joueur seul qui
 * bat tous les autres gagne en plus un bonus (un par adversaire). Égalité :
 * tout le monde a gagné.
 */
function classerEquipes(p) {
  const f = formatDe(p);
  const m = MINIJEU[p.minijeu];
  // La valeur de chacun, telle qu'on l'affiche (buts, arrêts… ou le score lui-même).
  let valeur = (i) => p.scores[i];
  let totaux;
  let gagnante;
  if (m.resoudre) {
    const r = m.resoudre(f.equipes[0][0], f.equipes[1], (i) => p.scores[i]);
    valeur = (i) => r.valeurs[i];
    totaux = r.equipes;
    gagnante = r.gagnante;
    p.resolution = { texte: r.texte };
  } else {
    const mieux = (a, b) => (m.sens === 'haut' ? a > b : a < b);
    totaux = f.equipes.map((membres) => membres.reduce((t, i) => t + p.scores[i], 0));
    gagnante = mieux(totaux[0], totaux[1]) ? 0 : mieux(totaux[1], totaux[0]) ? 1 : -1;
  }
  const meilleurDabord = m.resoudre || m.sens === 'haut' ? (a, b) => valeur(b) - valeur(a) : (a, b) => valeur(a) - valeur(b);
  const eqs = f.equipes.map((membres, k) => ({ membres: [...membres].sort(meilleurDabord), score: totaux[k] }));
  const [A, B] = eqs;
  eqs.forEach((e, k) => { e.gagne = gagnante === -1 || gagnante === k; e.egalite = gagnante === -1; });
  p.equipes = eqs;
  const ordre = gagnante === 1 ? [B, A] : [A, B];
  p.classement = ordre.flatMap((e) => e.membres.map((i) => ({ i, rang: e.gagne ? 0 : 1, score: valeur(i), equipe: eqs.indexOf(e) })));
  const soloGagne = f.type === 'seul' && gagnante === 0;
  // Les pièces : 10 aux gagnants (15 au joueur seul qui bat tout le monde), 5 à chacun en cas d'égalité.
  p.gains = p.classement.map(({ i, rang }) => ({ i, pieces: gagnante === -1 ? 5 : rang ? 0 : soloGagne && i === f.equipes[0][0] ? 15 : 10 }));
  donnerGains(p);
  for (const c of p.classement) if (c.rang === 0) p.joueurs[c.i].victoires += 1;
  p.aJouer = p.classement.map((c) => c.i);
  p.phase = 'resultats';
}

function gagner(j, n) { j.pieces += n; j.gagnees += n; }
const neg = (v) => (v ? -v : 0);
function perdre(j, n) { const x = Math.min(j.pieces, n); j.pieces -= x; return x; }
function donnerGains(p) {
  for (const g of p.gains) gagner(p.joueurs[g.i], g.pieces);
  // Un dé chacun ; les objets le changent.
  p.des = p.classement.map(({ i }) => ({ i, des: 1, bonus: 0, objet: null }));
}

export function versLesDes(p) {
  if (p.phase !== 'resultats') return refus('phase');
  p.phase = 'des';
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Les objets                                                          */
/* ------------------------------------------------------------------ */

export const quiLance = (p) => (p.phase === 'des' ? p.aJouer[0] ?? null : null);
export const desDe = (p, i) => p.des.find((d) => d.i === i);
const plusRicheAutre = (p, j) => [...p.joueurs].filter((x) => x !== j).sort((a, b) => b.pieces - a.pieces)[0];

/**
 * Le joueur dont c'est le tour se sert d'un objet (le k-ième de son sac),
 * avant de lancer. Un seul par tour.
 */
export function utiliser(p, k) {
  if (p.phase !== 'des') return refus('phase');
  const i = p.aJouer[0];
  const j = p.joueurs[i];
  const d = desDe(p, i);
  const id = j.objets[k];
  if (!id || !OBJETS[id]) return refus('objet');
  if (d.objet) return refus('deja');
  j.objets.splice(k, 1);
  d.objet = id;
  const effet = { id, i };
  if (id === 'double') d.des = 2;
  else if (id === 'triple') d.des = 3;
  else if (id === 'turbo') d.bonus += 5;
  else if (id === 'cle') { d.des = 0; d.bonus = distanceEtoile(p, j.pos); }
  else if (id === 'aimant') {
    const v = plusRicheAutre(p, j);
    effet.de = v.i;
    effet.pieces = perdre(v, 10);
    gagner(j, effet.pieces);
  }
  d.effet = effet;
  return { ok: true, effet };
}

/** L'ordinateur choisit l'objet du tour (ou rien). */
function objetOrdi(p, j) {
  if (!j.objets.length) return null;
  const a = distanceEtoile(p, j.pos);
  const peutPayer = j.pieces >= PRIX_ETOILE;
  const pris = (id) => { const k = j.objets.indexOf(id); return k >= 0 ? utiliser(p, k).effet : null; };
  if (peutPayer && j.objets.includes('cle')) return pris('cle');
  if (j.objets.includes('aimant') && plusRicheAutre(p, j).pieces >= 10) return pris('aimant');
  if (peutPayer && a > 6 && a <= 30 && j.objets.includes('triple')) return pris('triple');
  if (peutPayer && a > 6 && a <= 20 && j.objets.includes('double')) return pris('double');
  if (peutPayer && a > 5 && a <= 15 && j.objets.includes('turbo')) return pris('turbo');
  // En fin de partie, on ne garde rien.
  if (p.tour >= p.tours) return pris(j.objets[0]);
  return null;
}

function donnerObjet(p, j) {
  if (j.objets.length >= OBJETS_MAX) return null;
  const ids = ['double', 'double', 'triple', 'turbo', 'turbo', 'aimant', 'cle'];
  const id = ids[entier(p, ids.length)];
  j.objets.push(id);
  return id;
}

/* ------------------------------------------------------------------ */
/* Les dés, le déplacement, les cases                                  */
/* ------------------------------------------------------------------ */

/**
 * Le joueur dont c'est le tour lance son dé (ou ses dés) et avance. Renvoie
 * tout ce que l'écran doit montrer : l'objet de l'ordinateur, les dés, le
 * chemin case par case, l'étoile achetée en passant, l'effet de la case.
 *
 * `tirage` : les faces sur lesquelles un humain a arrêté ses dés (sinon, les
 * dés sont tirés ici). `choix` : ses chemins aux carrefours, dans l'ordre
 * (un choix qui manque : il reste sur la grande boucle ; l'ordinateur choisit seul).
 */
export function lancer(p, tirage = null, choix = null) {
  if (p.phase !== 'des') return refus('phase');
  const i = p.aJouer[0];
  const j = p.joueurs[i];
  const d = desDe(p, i);
  const valide = (t) => Array.isArray(t) && t.length === d.des && t.every((x) => Number.isInteger(x) && x >= 1 && x <= FACES);
  if (tirage != null && !valide(tirage)) return refus('tirage');
  if (choix != null && !(Array.isArray(choix) && choix.length <= 30 && choix.every((x) => Number.isInteger(x) && x >= 0 && x < 4))) return refus('choix');
  const auto = tirage == null;
  const objet = auto && !j.humain && !d.objet ? objetOrdi(p, j) : null;
  p.aJouer.shift();
  if (tirage == null) tirage = Array.from({ length: d.des }, () => 1 + entier(p, FACES));
  else tirage = [...tirage];
  const total = tirage.reduce((s, x) => s + x, 0) + d.bonus;
  const r = { i, tirage, bonus: d.bonus, total, chemin: [], carrefours: [], etoiles: [], effet: null, bloque: false, autres: [], objet: objet || d.effet || null, boutique: false };
  avancer(p, j, total, r, d.objet === 'cle' ? 'etoile' : auto ? 'ordi' : (choix || []));
  appliquerCase(p, j, r);
  p.journal.push(r);
  if (p.journal.length > 30) p.journal.shift();
  if (p.phase === 'des') suite(p);
  return { ok: true, resultat: r };
}

/** Après un joueur : le suivant, un nouveau tour, ou la fin. */
function suite(p) {
  if (p.aJouer.length) return;
  if (p.tour >= p.tours) finir(p);
  else nouveauTour(p);
}

/**
 * Le chemin qu'un ordinateur prend à un carrefour : droit sur l'étoile s'il
 * peut la payer (ou presque), sinon il évite plutôt les raccourcis risqués.
 */
function choixOrdi(p, j, c) {
  const opts = optionsCarrefour(p, c);
  if (j.pieces >= PRIX_ETOILE - 5) return opts.reduce((a, b) => (b.etoile < a.etoile ? b : a)).k;
  const surs = opts.filter((o) => !o.risque);
  const parmi = surs.length && hasard(p) < 0.75 ? surs : opts;
  return parmi[entier(p, parmi.length)].k;
}

/** Avance case par case ; aux carrefours, le chemin choisi ; en passant devant l'étoile, on l'achète si on peut. */
function avancer(p, j, n, r, choix) {
  const g = reseau(p);
  let k = 0;
  for (let x = 0; x < n; x++) {
    const ss = g.suiv[j.pos];
    let v = 0;
    if (ss.length > 1) {
      if (choix === 'etoile') v = optionsCarrefour(p, j.pos).reduce((a, b) => (b.etoile < a.etoile ? b : a)).k;
      else if (choix === 'ordi') v = choixOrdi(p, j, j.pos);
      else v = Number.isInteger(choix[k]) && choix[k] < ss.length ? choix[k] : 0;
      k += 1;
      r.carrefours.push({ apres: r.chemin.length, case: j.pos, k: v });
    }
    j.pos = ss[v];
    r.chemin.push(j.pos);
    if (j.pos === p.etoile) {
      const achat = j.pieces >= PRIX_ETOILE;
      if (achat) {
        j.pieces -= PRIX_ETOILE;
        j.etoiles += 1;
        const ici = p.etoile;
        placerEtoile(p, ici);
        r.etoiles.push({ apres: r.chemin.length, case: ici, nouvelle: p.etoile });
      } else r.etoiles.push({ apres: r.chemin.length, case: p.etoile, rate: true });
    }
  }
}

const CHANCES = ['cadeau', 'cadeau', 'partage', 'quete', 'echangePieces', 'echangePlace', 'objet'];
const ORAGES = ['perte', 'perte', 'objet', 'etoile'];

function appliquerCase(p, j, r) {
  const type = p.cases[j.pos];
  if (r.etoiles.some((e) => e.case === j.pos && !e.rate)) return;   // on vient d'acheter l'étoile ici
  const x2 = derniersTours(p) ? 2 : 1;
  const e = { type, case: j.pos, chemin: [] };
  r.effet = e;
  const autres = p.joueurs.filter((x) => x !== j);
  const auHasard = () => autres[entier(p, autres.length)];
  switch (type) {
    case 'bleue': gagner(j, 3 * x2); e.pieces = 3 * x2; break;
    case 'rouge': e.pieces = neg(perdre(j, 3 * x2)); break;
    case 'objet': j.chances += 1; e.objet = donnerObjet(p, j); break;
    case 'chance': {
      j.chances += 1;
      const c = CHANCES[entier(p, CHANCES.length)];
      e.sort = c;
      if (c === 'cadeau') { gagner(j, 10); e.pieces = 10; }
      else if (c === 'partage') { for (const x of autres) { const v = perdre(j, 3); gagner(x, v); r.autres.push({ i: x.i, pieces: v }); } }
      else if (c === 'quete') { for (const x of autres) { const v = perdre(x, 3); gagner(j, v); r.autres.push({ i: x.i, pieces: neg(v) }); } }
      else if (c === 'echangePieces') { const x = auHasard(); e.avec = x.i; [x.pieces, j.pieces] = [j.pieces, x.pieces]; }
      else if (c === 'echangePlace') { const x = auHasard(); e.avec = x.i; [x.pos, j.pos] = [j.pos, x.pos]; r.autres.push({ i: x.i, pos: x.pos }); e.chemin.push(j.pos); }
      else e.objet = donnerObjet(p, j);
      break;
    }
    case 'orage': {
      const c = ORAGES[entier(p, ORAGES.length)];
      e.sort = c;
      if (c === 'objet' && j.objets.length) e.objet = j.objets.splice(entier(p, j.objets.length), 1)[0];
      else if (c === 'etoile') { const ici = p.etoile; placerEtoile(p, ici); e.etoile = { de: ici, vers: p.etoile }; }
      else { e.sort = 'perte'; e.pieces = neg(perdre(j, 10)); }
      break;
    }
    case 'boutique': {
      const moinsCher = Math.min(...Object.values(OBJETS).map((o) => o.prix));
      if (j.objets.length >= OBJETS_MAX || j.pieces < moinsCher) { e.rien = true; break; }
      if (j.humain) { p.phase = 'boutique'; p.boutique = { i: j.i }; r.boutique = true; break; }
      e.achat = achatOrdi(p, j);
      break;
    }
    default: r.effet = null;
  }
}

/** Ce qu'un joueur peut acheter, avec ce qu'il a. */
export const enVente = (p, i) => Object.entries(OBJETS).map(([id, o]) => ({ id, ...o, possible: p.joueurs[i].pieces >= o.prix && p.joueurs[i].objets.length < OBJETS_MAX }));

function achatOrdi(p, j) {
  const garde = j.pieces >= PRIX_ETOILE + 6 ? PRIX_ETOILE : 0;
  const ordre = j.pieces >= 40 ? ['cle', 'triple', 'double', 'aimant', 'turbo'] : ['triple', 'double', 'aimant', 'turbo'];
  const id = ordre.find((x) => j.pieces - OBJETS[x].prix >= garde && j.pieces >= OBJETS[x].prix);
  if (!id) return null;
  j.pieces -= OBJETS[id].prix;
  j.objets.push(id);
  return id;
}

/** Un humain dans la boutique achète un objet (`id`) ou s'en va (`null`). */
export function acheter(p, id = null) {
  if (p.phase !== 'boutique') return refus('phase');
  const j = p.joueurs[p.boutique.i];
  if (id != null) {
    const o = OBJETS[id];
    if (!o || j.pieces < o.prix || j.objets.length >= OBJETS_MAX) return refus('achat');
    j.pieces -= o.prix;
    j.objets.push(id);
  }
  p.boutique = null;
  p.phase = 'des';
  suite(p);
  return { ok: true, id };
}

/** L'ordinateur fait les courses à la place d'un humain (parti, trop lent). */
export function acheterAuto(p) {
  if (p.phase !== 'boutique') return refus('phase');
  const j = p.joueurs[p.boutique.i];
  const id = ['triple', 'double', 'turbo'].find((x) => j.pieces >= OBJETS[x].prix) || null;
  return acheter(p, id);
}

/** La fin : les étoiles bonus, puis le vainqueur. */
function finir(p) {
  p.bonus = [];
  for (const [k, champ] of [['minijeux', 'victoires'], ['pieces', 'gagnees'], ['chance', 'chances']]) {
    const max = Math.max(...p.joueurs.map((j) => j[champ]));
    if (max <= 0) continue;
    const gagnants = p.joueurs.filter((j) => j[champ] === max).map((j) => j.i);
    for (const i of gagnants) p.joueurs[i].etoiles += 1;
    p.bonus.push({ id: k, gagnants, valeur: max });
  }
  p.vainqueur = podium(p)[0].i;
  p.phase = 'fin';
}

/** Le classement : les étoiles, puis les pièces, puis les mini-jeux gagnés. */
export function podium(p) {
  return [...p.joueurs].sort((a, b) => (b.etoiles - a.etoiles) || (b.pieces - a.pieces) || (b.victoires - a.victoires));
}

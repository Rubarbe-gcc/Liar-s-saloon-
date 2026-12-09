/**
 * ROQUE — les Règles spéciales.
 *
 * Une variante = une entrée de VARIANTES :
 *   id        identifiant court (sert en ligne et dans la sauvegarde) ;
 *   nom       le nom affiché ;
 *   desc      l'explication pour le joueur (une ou deux phrases) ;
 * et, au choix, des crochets sur les règles du moteur :
 *   depart(graine)            → FEN de la position de départ (graine : entier,
 *                                pour les départs tirés au hasard) ;
 *   permis(pos, coup)          → false pour interdire un coup (déjà légal aux
 *                                échecs). `pos.pile.length` = demi-coups joués ;
 *   victoire(pos, coup, prise) → BLANC, NOIR ou null, appelé juste après le
 *                                coup (`pos.tour` est alors l'adversaire de
 *                                celui qui vient de jouer) ;
 *   raison                     le texte de fin quand `victoire` décide ;
 *   progressif: true           séries de coups : 1 coup aux Blancs, 2 aux Noirs,
 *                              3 aux Blancs… (règles écossaises, voir plus bas) ;
 *   action: { id, nom, icone, permise(pos), effet(pos, graine) }
 *                              un coup spécial à la place d'un coup normal ; il
 *                              s'écrit `<id>` + graine dans l'historique (ex.
 *                              « s123456 ») : la graine est tirée au moment où on
 *                              le joue (par le serveur en ligne), et l'effet ne
 *                              dépend que d'elle. effet → { nb (plateau), glisses
 *                              [[de, a]], tombes [cases] }.
 * Le mat, le pat et les nulles restent ceux des échecs. L'ordinateur, l'analyse
 * et le serveur passent tous par ces crochets : rien d'autre à brancher.
 */

import { BLANC, NOIR, PRISE, PION, ROI, drapDe, SAUTS_R, attaquee, enEchec, SPECIAL } from './plateau.js';

function alea(g) {
  let s = (g >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** Rangée du fond tirée au hasard, en miroir, fous de couleurs opposées. */
export function rangeeMelee(graine) {
  const r = alea(graine);
  const cases = new Array(8).fill('');
  const libres = () => cases.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const pairs = [0, 2, 4, 6], impairs = [1, 3, 5, 7];
  cases[pairs[Math.floor(r() * 4)]] = 'b';
  cases[impairs[Math.floor(r() * 4)]] = 'b';
  for (const p of ['q', 'n', 'n', 'r', 'r', 'k']) {
    const l = libres();
    cases[l[Math.floor(r() * l.length)]] = p;
  }
  return cases.join('');
}

/* ------------------------------------------------------------------ */
/* Séisme                                                              */
/* ------------------------------------------------------------------ */

export const SEISME = { glisse: 0.6, chute: 0.08, essais: 40 };

/** Une secousse tirée de la graine ; null si elle exposerait le roi de celui qui la déclenche. */
function secousse(pos, graine) {
  const r = alea(graine);
  const nb = Int8Array.from(pos.b), glisses = [], tombes = [];
  const cases = [];
  for (let s = 0; s < 64; s++) if (nb[s]) cases.push(s);
  for (let i = cases.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cases[i], cases[j]] = [cases[j], cases[i]]; }
  const rois = [...pos.rois];
  const arrivees = new Uint8Array(64);
  for (const s of cases) {
    const p = nb[s], t = p & 7;
    if (!p || arrivees[s]) continue; // déjà partie, ou une pièce qui vient d'arriver ici
    if (t !== ROI && r() < SEISME.chute) { nb[s] = 0; tombes.push(s); continue; }
    if (r() >= SEISME.glisse) continue;
    // Une case voisine libre ; jamais un pion sur la première ou la dernière rangée.
    const libres = SAUTS_R[s].filter((a) => !nb[a] && !(t === PION && ((a >> 3) === 0 || (a >> 3) === 7)));
    if (!libres.length) continue;
    const a = libres[Math.floor(r() * libres.length)];
    nb[a] = p; nb[s] = 0; arrivees[a] = 1;
    glisses.push([s, a]);
    if (t === ROI) rois[p >> 3] = a;
  }
  // Les deux rois ne se touchent pas, et celui qui déclenche n'est pas mis en échec.
  if (attaquee({ b: nb }, rois[pos.tour], pos.tour ^ 1)) return null;
  return { nb, glisses, tombes };
}

export function effetSeisme(pos, graine) {
  for (let k = 0; k < SEISME.essais; k++) {
    const e = secousse(pos, (graine + Math.imul(k, 0x9E3779B1)) | 0);
    if (e) return e;
  }
  return { nb: Int8Array.from(pos.b), glisses: [], tombes: [] };
}

export const VARIANTES = [
  {
    id: 'classique',
    nom: 'Classique',
    desc: 'Les échecs, tout simplement.',
  },
  {
    id: 'melee',
    nom: 'Mêlée',
    desc: 'Les pièces de la dernière rangée sont placées au hasard, en miroir pour les deux camps. Pas de roque : il faut réfléchir dès le premier coup.',
    depart(graine) {
      const r = rangeeMelee(graine);
      return `${r}/pppppppp/8/8/8/8/PPPPPPPP/${r.toUpperCase()} w - - 0 1`;
    },
  },
  {
    id: 'premier-sang',
    nom: 'Premier sang',
    desc: 'La première prise gagne la partie. Chaque pièce laissée en prise est une défaite : on avance prudemment.',
    victoire(pos, m, prise) { return prise ? pos.tour ^ 1 : null; },
    raison: 'Premier sang',
  },
  {
    id: 'seisme',
    nom: 'Séisme',
    desc: 'À ton tour, tu peux déclencher un séisme au lieu de jouer. Tout l’échiquier tremble : la plupart des pièces glissent sur une case voisine, et quelques-unes tombent (comme si elles étaient prises). Les rois ne tombent jamais. Pas deux séismes de suite : après le tien, tu dois jouer un vrai coup. Pas de séisme quand on est en échec, et un séisme ne met jamais en échec le roi de celui qui le déclenche.',
    action: {
      id: 's', nom: 'Séisme', icone: '🌋',
      // Pas en échec, et pas si son propre coup précédent était déjà un séisme.
      permise(pos) {
        const avant = pos.pile[pos.pile.length - 2];
        return !enEchec(pos) && !(avant && avant[0] === SPECIAL);
      },
      effet: effetSeisme,
    },
  },
  {
    id: 'progressif',
    nom: '1, 2, 3… (Progressif)',
    desc: 'Les Blancs jouent 1 coup, puis les Noirs 2 coups d’affilée, les Blancs 3, les Noirs 4, et ainsi de suite. Donner échec termine ta série tout de suite. En échec au début de ta série, tu dois en sortir dès le premier coup, sinon c’est mat. Plus aucun coup possible sans être en échec : partie nulle. La prise en passant ne se fait qu’au premier coup d’une série. Nulle aussi après 10 tours sans prise ni coup de pion.',
    progressif: true,
  },
  {
    id: 'treve',
    nom: 'Trêve',
    desc: 'Aucune prise pendant les cinq premiers coups de chaque camp. On place ses pièces, puis la bataille commence.',
    permis(pos, m) { return !(drapDe(m) & PRISE) || pos.pile.length >= 10; },
  },
];

export const variante = (id) => VARIANTES.find((v) => v.id === id) || VARIANTES[0];
export { BLANC, NOIR };

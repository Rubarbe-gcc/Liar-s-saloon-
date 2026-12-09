/**
 * ROQUE — l'échiquier : position, génération des coups, jouer / défaire.
 *
 * Déterministe, sans dépendance, partagé entre le navigateur, le Web Worker
 * de l'ordinateur et le serveur en ligne.
 *
 * Cases : index = rangée * 8 + colonne, a1 = 0, h1 = 7, a8 = 56, h8 = 63.
 * Pièces : type (1 pion … 6 roi) | couleur << 3 (0 blanc, 1 noir).
 * Coup : un entier = de | à << 6 | promotion << 12 | drapeaux << 15.
 */

export const PION = 1, CAVALIER = 2, FOU = 3, TOUR = 4, DAME = 5, ROI = 6;
export const BLANC = 0, NOIR = 1;
export const PRISE = 1, EN_PASSANT = 2, ROQUE = 4, DOUBLE = 8;

export const piece = (c, t) => t | (c << 3);
export const typeDe = (p) => p & 7;
export const couleurDe = (p) => p >> 3;
export const colDe = (s) => s & 7;
export const rangDe = (s) => s >> 3;
export const nomCase = (s) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
export const caseDe = (n) => {
  const c = 'abcdefgh'.indexOf(n[0]), r = Number(n[1]) - 1;
  return c < 0 || !(r >= 0 && r < 8) ? -1 : r * 8 + c;
};

export const coup = (de, a, promo = 0, drap = 0) => de | (a << 6) | (promo << 12) | (drap << 15);
export const deDe = (m) => m & 63;
export const aDe = (m) => (m >> 6) & 63;
export const promoDe = (m) => (m >> 12) & 7;
export const drapDe = (m) => m >> 15;

/* ------------------------------------------------------------------ */
/* Tables précalculées                                                 */
/* ------------------------------------------------------------------ */

const DANS = (c, r) => c >= 0 && c < 8 && r >= 0 && r < 8;
export const SAUTS_C = [];
export const SAUTS_R = [];
/** RAYONS[s][d] : les cases dans la direction d (0-3 droites, 4-7 diagonales). */
export const RAYONS = [];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
for (let s = 0; s < 64; s++) {
  const c = s & 7, r = s >> 3;
  SAUTS_C[s] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
    .filter(([dc, dr]) => DANS(c + dc, r + dr)).map(([dc, dr]) => (r + dr) * 8 + c + dc);
  SAUTS_R[s] = DIRS.filter(([dc, dr]) => DANS(c + dc, r + dr)).map(([dc, dr]) => (r + dr) * 8 + c + dc);
  RAYONS[s] = DIRS.map(([dc, dr]) => {
    const l = [];
    for (let k = 1; DANS(c + dc * k, r + dr * k); k++) l.push((r + dr * k) * 8 + c + dc * k);
    return l;
  });
}

/** Droits de roque gardés quand une pièce part de (ou arrive sur) la case. */
const MASQUE = new Array(64).fill(15);
MASQUE[4] = 15 & ~3; MASQUE[7] = 15 & ~1; MASQUE[0] = 15 & ~2;
MASQUE[60] = 15 & ~12; MASQUE[63] = 15 & ~4; MASQUE[56] = 15 & ~8;

/* Hachage (Zobrist), deux mots de 32 bits, tirés d'une graine fixe. */
function aleaFixe(g) {
  return () => {
    g |= 0; g = (g + 0x6D2B79F5) | 0;
    let t = Math.imul(g ^ (g >>> 15), 1 | g);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
}
const za = aleaFixe(20261209);
const ZP1 = new Int32Array(16 * 64).map(() => za()), ZP2 = new Int32Array(16 * 64).map(() => za());
const ZR1 = new Int32Array(16).map(() => za()), ZR2 = new Int32Array(16).map(() => za());
const ZE1 = new Int32Array(8).map(() => za()), ZE2 = new Int32Array(8).map(() => za());
const ZT1 = za(), ZT2 = za();
/* Séries de coups (variantes) : coups restants dans la série, numéro du tour. */
const ZS1 = new Int32Array(64).map(() => za()), ZS2 = new Int32Array(64).map(() => za());
const ZN1 = new Int32Array(64).map(() => za()), ZN2 = new Int32Array(64).map(() => za());
const k64 = (v) => (v > 63 ? 63 : v);
/** Coup « spécial » d'une variante (le plateau entier change : séisme…). */
export const SPECIAL = -2;

/* ------------------------------------------------------------------ */
/* Position                                                            */
/* ------------------------------------------------------------------ */

export const FEN_DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LETTRES_FEN = ' pnbrqk';

function hacher(pos) {
  let h1 = 0, h2 = 0;
  for (let s = 0; s < 64; s++) if (pos.b[s]) { h1 ^= ZP1[pos.b[s] * 64 + s]; h2 ^= ZP2[pos.b[s] * 64 + s]; }
  h1 ^= ZR1[pos.roque]; h2 ^= ZR2[pos.roque];
  if (pos.ep >= 0) { h1 ^= ZE1[pos.ep & 7]; h2 ^= ZE2[pos.ep & 7]; }
  if (pos.tour) { h1 ^= ZT1; h2 ^= ZT2; }
  h1 ^= ZS1[k64(pos.serie)] ^ ZN1[k64(pos.tourNo)]; h2 ^= ZS2[k64(pos.serie)] ^ ZN2[k64(pos.tourNo)];
  pos.h1 = h1; pos.h2 = h2;
}

/** La prise en passant n'existe (et ne compte pour la répétition) que si un pion adverse peut la faire. */
function epUtile(b, ep, tour) {
  if (ep < 0) return -1;
  const p = piece(tour, PION), r = tour === BLANC ? ep - 8 : ep + 8;
  if ((ep & 7) > 0 && b[r - 1] === p) return ep;
  if ((ep & 7) < 7 && b[r + 1] === p) return ep;
  return -1;
}

export function depuisFen(fen = FEN_DEPART) {
  const [rangs, trait, droits = '-', ep = '-', demi = '0', num = '1'] = String(fen).trim().split(/\s+/);
  const b = new Int8Array(64);
  const lignes = rangs.split('/');
  if (lignes.length !== 8) throw new Error('FEN invalide');
  const rois = [-1, -1];
  lignes.forEach((l, i) => {
    let c = 0;
    const r = 7 - i;
    for (const ch of l) {
      if (/\d/.test(ch)) { c += Number(ch); continue; }
      const t = LETTRES_FEN.indexOf(ch.toLowerCase());
      if (t <= 0 || c > 7) throw new Error('FEN invalide');
      const coul = ch === ch.toLowerCase() ? NOIR : BLANC;
      b[r * 8 + c] = piece(coul, t);
      if (t === ROI) rois[coul] = r * 8 + c;
      c++;
    }
  });
  if (rois[0] < 0 || rois[1] < 0) throw new Error('FEN sans roi');
  let roque = 0;
  if (droits.includes('K')) roque |= 1;
  if (droits.includes('Q')) roque |= 2;
  if (droits.includes('k')) roque |= 4;
  if (droits.includes('q')) roque |= 8;
  const tour = trait === 'b' ? NOIR : BLANC;
  const pos = {
    b, tour, roque, rois,
    ep: epUtile(b, ep === '-' ? -1 : caseDe(ep), tour),
    demi: Number(demi) || 0, num: Number(num) || 1,
    h1: 0, h2: 0, pile: [],
    serie: 1, tourNo: 1,
  };
  hacher(pos);
  return pos;
}

export function versFen(pos) {
  const l = [];
  for (let r = 7; r >= 0; r--) {
    let s = '', v = 0;
    for (let c = 0; c < 8; c++) {
      const p = pos.b[r * 8 + c];
      if (!p) { v++; continue; }
      if (v) { s += v; v = 0; }
      const ch = LETTRES_FEN[typeDe(p)];
      s += couleurDe(p) === BLANC ? ch.toUpperCase() : ch;
    }
    if (v) s += v;
    l.push(s);
  }
  const d = (pos.roque & 1 ? 'K' : '') + (pos.roque & 2 ? 'Q' : '') + (pos.roque & 4 ? 'k' : '') + (pos.roque & 8 ? 'q' : '');
  return `${l.join('/')} ${pos.tour ? 'b' : 'w'} ${d || '-'} ${pos.ep >= 0 ? nomCase(pos.ep) : '-'} ${pos.demi} ${pos.num}`;
}

export function copier(pos) {
  return { ...pos, b: Int8Array.from(pos.b), rois: [...pos.rois], pile: pos.pile.map((u) => u.slice()) };
}

/* ------------------------------------------------------------------ */
/* Attaques                                                            */
/* ------------------------------------------------------------------ */

/** La case s est-elle attaquée par le camp c ? */
export function attaquee(pos, s, c) {
  const b = pos.b, col = s & 7;
  if (c === BLANC) {
    if (col > 0 && s >= 9 && b[s - 9] === 1) return true;
    if (col < 7 && s >= 7 && b[s - 7] === 1) return true;
  } else {
    if (col > 0 && s + 7 < 64 && b[s + 7] === 9) return true;
    if (col < 7 && s + 9 < 64 && b[s + 9] === 9) return true;
  }
  const cav = piece(c, CAVALIER), roi = piece(c, ROI), tour = piece(c, TOUR), fou = piece(c, FOU), dame = piece(c, DAME);
  for (const t of SAUTS_C[s]) if (b[t] === cav) return true;
  for (const t of SAUTS_R[s]) if (b[t] === roi) return true;
  const ray = RAYONS[s];
  for (let d = 0; d < 8; d++) {
    const r = ray[d];
    for (let k = 0; k < r.length; k++) {
      const p = b[r[k]];
      if (!p) continue;
      if (p === dame || p === (d < 4 ? tour : fou)) return true;
      break;
    }
  }
  return false;
}

export const enEchec = (pos, c = pos.tour) => attaquee(pos, pos.rois[c], c ^ 1);

/* ------------------------------------------------------------------ */
/* Génération                                                          */
/* ------------------------------------------------------------------ */

const PROMOS = [DAME, CAVALIER, TOUR, FOU];

/**
 * Les coups pseudo-légaux (le roi peut rester en échec) du camp au trait.
 * `prises` : seulement les prises et les promotions en dame (recherche de calme).
 */
export function pseudo(pos, prises = false, l = []) {
  const b = pos.b, c = pos.tour, adv = c ^ 1;
  const av = c === BLANC ? 8 : -8, depR = c === BLANC ? 1 : 6, promR = c === BLANC ? 7 : 0;
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!p || (p >> 3) !== c) continue;
    const t = p & 7;
    if (t === PION) {
      const a = s + av, col = s & 7;
      const promo = (a >> 3) === promR;
      if (!b[a]) {
        if (promo) { for (const q of (prises ? [DAME] : PROMOS)) l.push(coup(s, a, q)); }
        else if (!prises) {
          l.push(coup(s, a));
          if ((s >> 3) === depR && !b[a + av]) l.push(coup(s, a + av, 0, DOUBLE));
        }
      }
      for (const dc of [-1, 1]) {
        if (col + dc < 0 || col + dc > 7) continue;
        const x = a + dc, q = b[x];
        if (q && (q >> 3) === adv) {
          if (promo) for (const pr of (prises ? [DAME] : PROMOS)) l.push(coup(s, x, pr, PRISE));
          else l.push(coup(s, x, 0, PRISE));
        } else if (x === pos.ep) l.push(coup(s, x, 0, PRISE | EN_PASSANT));
      }
    } else if (t === CAVALIER || t === ROI) {
      for (const a of (t === CAVALIER ? SAUTS_C : SAUTS_R)[s]) {
        const q = b[a];
        if (!q) { if (!prises) l.push(coup(s, a)); } else if ((q >> 3) === adv) l.push(coup(s, a, 0, PRISE));
      }
    } else {
      const d0 = t === FOU ? 4 : 0, d1 = t === TOUR ? 4 : 8;
      const ray = RAYONS[s];
      for (let d = d0; d < d1; d++) {
        const r = ray[d];
        for (let k = 0; k < r.length; k++) {
          const a = r[k], q = b[a];
          if (!q) { if (!prises) l.push(coup(s, a)); continue; }
          if ((q >> 3) === adv) l.push(coup(s, a, 0, PRISE));
          break;
        }
      }
    }
  }
  if (!prises) {
    if (c === BLANC) {
      if ((pos.roque & 1) && b[7] === piece(BLANC, TOUR) && !b[5] && !b[6] && !attaquee(pos, 4, NOIR) && !attaquee(pos, 5, NOIR) && !attaquee(pos, 6, NOIR)) l.push(coup(4, 6, 0, ROQUE));
      if ((pos.roque & 2) && b[0] === piece(BLANC, TOUR) && !b[1] && !b[2] && !b[3] && !attaquee(pos, 4, NOIR) && !attaquee(pos, 3, NOIR) && !attaquee(pos, 2, NOIR)) l.push(coup(4, 2, 0, ROQUE));
    } else {
      if ((pos.roque & 4) && b[63] === piece(NOIR, TOUR) && !b[61] && !b[62] && !attaquee(pos, 60, BLANC) && !attaquee(pos, 61, BLANC) && !attaquee(pos, 62, BLANC)) l.push(coup(60, 62, 0, ROQUE));
      if ((pos.roque & 8) && b[56] === piece(NOIR, TOUR) && !b[57] && !b[58] && !b[59] && !attaquee(pos, 60, BLANC) && !attaquee(pos, 59, BLANC) && !attaquee(pos, 58, BLANC)) l.push(coup(60, 58, 0, ROQUE));
    }
  }
  return l;
}

/* ------------------------------------------------------------------ */
/* Jouer / défaire                                                     */
/* ------------------------------------------------------------------ */

const zx = (pos, p, s) => { pos.h1 ^= ZP1[p * 64 + s]; pos.h2 ^= ZP2[p * 64 + s]; };

/** Joue le coup (sans vérifier qu'il est légal). Renvoie la pièce prise (0 sinon). */
export function jouer(pos, m) {
  const b = pos.b, de = m & 63, a = (m >> 6) & 63, pr = (m >> 12) & 7, d = m >> 15;
  const c = pos.tour, p = b[de];
  let caseP = a;
  if (d & EN_PASSANT) caseP = c === BLANC ? a - 8 : a + 8;
  const prise = b[caseP];
  pos.pile.push([m, prise, pos.roque, pos.ep, pos.demi, pos.h1, pos.h2, pos.num, pos.serie, pos.tourNo]);
  if (pos.ep >= 0) { pos.h1 ^= ZE1[pos.ep & 7]; pos.h2 ^= ZE2[pos.ep & 7]; }
  pos.h1 ^= ZR1[pos.roque]; pos.h2 ^= ZR2[pos.roque];
  if (prise) { b[caseP] = 0; zx(pos, prise, caseP); }
  b[de] = 0; zx(pos, p, de);
  const np = pr ? piece(c, pr) : p;
  b[a] = np; zx(pos, np, a);
  if (d & ROQUE) {
    const tr = piece(c, TOUR);
    const [t0, t1] = a > de ? [a + 1, a - 1] : [a - 2, a + 1];
    b[t0] = 0; zx(pos, tr, t0); b[t1] = tr; zx(pos, tr, t1);
  }
  if ((p & 7) === ROI) pos.rois[c] = a;
  pos.roque &= MASQUE[de] & MASQUE[a];
  pos.h1 ^= ZR1[pos.roque]; pos.h2 ^= ZR2[pos.roque];
  pos.ep = (d & DOUBLE) ? epUtile(b, (de + a) >> 1, c ^ 1) : -1;
  if (pos.ep >= 0) { pos.h1 ^= ZE1[pos.ep & 7]; pos.h2 ^= ZE2[pos.ep & 7]; }
  pos.demi = ((p & 7) === PION || prise) ? 0 : pos.demi + 1;
  if (c === NOIR) pos.num++;
  pos.tour = c ^ 1;
  pos.h1 ^= ZT1; pos.h2 ^= ZT2;
  return prise;
}

export function defaire(pos) {
  const u = pos.pile.pop();
  const [m, prise, roque, ep, demi, h1, h2, num] = u;
  pos.serie = u[8]; pos.tourNo = u[9];
  if (m === SPECIAL) {
    pos.b.set(u[10]); pos.rois[0] = u[11][0]; pos.rois[1] = u[11][1];
    pos.tour ^= 1;
    pos.roque = roque; pos.ep = ep; pos.demi = demi; pos.h1 = h1; pos.h2 = h2; pos.num = num;
    return;
  }
  const b = pos.b, de = m & 63, a = (m >> 6) & 63, pr = (m >> 12) & 7, d = m >> 15;
  const c = pos.tour ^ 1;
  pos.tour = c;
  const p = pr ? piece(c, PION) : b[a];
  b[de] = p;
  b[a] = 0;
  if (d & EN_PASSANT) b[c === BLANC ? a - 8 : a + 8] = prise; else b[a] = prise;
  if (d & ROQUE) {
    const tr = piece(c, TOUR);
    const [t0, t1] = a > de ? [a + 1, a - 1] : [a - 2, a + 1];
    b[t1] = 0; b[t0] = tr;
  }
  if ((p & 7) === ROI) pos.rois[c] = de;
  pos.roque = roque; pos.ep = ep; pos.demi = demi; pos.h1 = h1; pos.h2 = h2; pos.num = num;
}

/** Coup nul (recherche) : on passe le trait. */
export function passer(pos) {
  pos.pile.push([-1, 0, pos.roque, pos.ep, pos.demi, pos.h1, pos.h2, pos.num, pos.serie, pos.tourNo]);
  if (pos.ep >= 0) { pos.h1 ^= ZE1[pos.ep & 7]; pos.h2 ^= ZE2[pos.ep & 7]; }
  pos.ep = -1;
  pos.tour ^= 1;
  pos.h1 ^= ZT1; pos.h2 ^= ZT2;
}
export function reprendre(pos) {
  const u = pos.pile.pop();
  pos.tour ^= 1;
  pos.roque = u[2]; pos.ep = u[3]; pos.demi = u[4]; pos.h1 = u[5]; pos.h2 = u[6]; pos.num = u[7];
  pos.serie = u[8]; pos.tourNo = u[9];
}

/** Change la série en cours (coups restants, numéro du tour), hachage compris. */
export function regler(pos, serie, tourNo) {
  pos.h1 ^= ZS1[k64(pos.serie)] ^ ZN1[k64(pos.tourNo)] ^ ZS1[k64(serie)] ^ ZN1[k64(tourNo)];
  pos.h2 ^= ZS2[k64(pos.serie)] ^ ZN2[k64(pos.tourNo)] ^ ZS2[k64(serie)] ^ ZN2[k64(tourNo)];
  pos.serie = serie; pos.tourNo = tourNo;
}

/**
 * Un coup spécial : le plateau devient `nb` d'un coup (séisme…), puis le trait
 * passe. Les droits de roque des pièces déplacées sont perdus. `defaire` le reprend.
 */
export function jouerSpecial(pos, nb, perdues = 0) {
  pos.pile.push([SPECIAL, perdues, pos.roque, pos.ep, pos.demi, pos.h1, pos.h2, pos.num, pos.serie, pos.tourNo, Int8Array.from(pos.b), [...pos.rois]]);
  for (const s of [0, 4, 7, 56, 60, 63]) if (nb[s] !== pos.b[s]) pos.roque &= MASQUE[s];
  pos.b.set(nb);
  for (let s = 0; s < 64; s++) if ((nb[s] & 7) === ROI) pos.rois[nb[s] >> 3] = s;
  pos.ep = -1;
  pos.demi = 0;
  if (pos.tour === NOIR) pos.num++;
  pos.tour ^= 1;
  hacher(pos);
}

/** Les coups légaux (sans les règles d'une variante : voir partie.js). */
export function legaux(pos, prises = false) {
  const out = [], c = pos.tour;
  for (const m of pseudo(pos, prises)) {
    jouer(pos, m);
    if (!attaquee(pos, pos.rois[c], c ^ 1)) out.push(m);
    defaire(pos);
  }
  return out;
}

/** Plus assez de pièces pour mater, d'un côté comme de l'autre. */
export function materielInsuffisant(pos) {
  let mineurs = 0, fous = [0, 0], cav = 0;
  for (let s = 0; s < 64; s++) {
    const t = pos.b[s] & 7;
    if (!t || t === ROI) continue;
    if (t === PION || t === TOUR || t === DAME) return false;
    mineurs++;
    if (t === FOU) fous[((s >> 3) + (s & 7)) & 1]++; else cav++;
  }
  if (mineurs <= 1) return true;
  return cav === 0 && (fous[0] === 0 || fous[1] === 0);
}

/** Un camp n'a plus de quoi mater, même aidé (pour la chute du drapeau). */
export function sansMat(pos, c) {
  let n = 0;
  for (let s = 0; s < 64; s++) {
    const p = pos.b[s];
    if (!p || (p >> 3) !== c || (p & 7) === ROI) continue;
    const t = p & 7;
    if (t === PION || t === TOUR || t === DAME) return false;
    n++;
  }
  return n <= 1;
}

/** Nombre de positions à la profondeur n (test de la génération). */
export function perft(pos, n) {
  if (n === 0) return 1;
  let total = 0;
  const c = pos.tour;
  for (const m of pseudo(pos)) {
    jouer(pos, m);
    if (!attaquee(pos, pos.rois[c], c ^ 1)) total += n === 1 ? 1 : perft(pos, n - 1);
    defaire(pos);
  }
  return total;
}

/* ------------------------------------------------------------------ */
/* Séries de coups (variante progressive : 1, 2, 3… coups par tour)   */
/* ------------------------------------------------------------------ */

/** Après `avancer` : vrai si le même camp rejoue (sa série continue). */
export let MEME = false;

/**
 * Joue un coup. En mode progressif, la série continue (le même camp rejoue)
 * tant qu'il lui reste des coups et que le coup ne donne pas échec ; sinon
 * l'adversaire commence une série d'un coup de plus. Renvoie la pièce prise.
 */
export function avancer(pos, m, progressif) {
  const prise = jouer(pos, m);
  MEME = false;
  if (!progressif) return prise;
  if (pos.serie > 1 && !attaquee(pos, pos.rois[pos.tour], pos.tour ^ 1)) {
    const s = pos.serie - 1, t = pos.tourNo;
    passer(pos);
    regler(pos, s, t);
    MEME = true;
  } else regler(pos, pos.tourNo + 1, pos.tourNo + 1);
  return prise;
}

/** Défait un coup joué par `avancer` (meme : la valeur de MEME juste après). */
export function reculer(pos, meme) {
  if (meme) reprendre(pos);
  defaire(pos);
}

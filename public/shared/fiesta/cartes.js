/**
 * FIESTA — les plateaux en réseau : une grande boucle et des embranchements
 * (raccourcis) qui la quittent à un carrefour et la rejoignent plus loin.
 *
 * Chaque carte : `boucle` (points [x, z] d'une courbe fermée, dans le sens de
 * la marche) et `branches` ({ nom, de, vers, par, risque }) : la branche part
 * de la case de la boucle la plus proche de `de`, passe par `par` et rejoint
 * la case la plus proche de `vers`. Une branche `risque` porte plus de cases
 * rouges et d'orages (c'est le prix du raccourci).
 *
 * `grapheDe(carte)` → { xy: [[x, z]…], suiv: [[…]…], nBoucle, branches } :
 * les cases (la boucle d'abord, de 0 à nBoucle − 1, puis les branches), et
 * pour chaque case les suivantes possibles (deux à un carrefour : la boucle
 * d'abord, puis la branche). Pur et déterministe (partagé client/serveur).
 */

export const ECART = 3;   // mètres entre deux cases

export const PLANS = {
  prairie: {
    boucle: [[-20, -10], [-8, -12], [4, -11], [16, -12], [21, -4], [19, 6], [12, 11], [0, 12], [-12, 12], [-20, 6]],
    branches: [
      { nom: 'Le pont du ruisseau', de: [4, -11], par: [[7, -3], [9, 5]], vers: [12, 11], risque: true },
      { nom: 'Le sentier des ruches', de: [-12, 12], par: [[-13, 4], [-13, -5]], vers: [-8, -12] },
    ],
  },
  ruines: {
    boucle: [[-20, -12], [-7, -12], [6, -12], [20, -12], [21, 0], [20, 12], [6, 12], [-6, 12], [-20, 12], [-21, 0]],
    branches: [
      { nom: 'L’escalier des statues', de: [6, -12], par: [[11, -4], [11, 4]], vers: [6, 12], risque: true },
      { nom: 'Le pont de lianes', de: [-6, 12], par: [[-11, 4], [-11, -4]], vers: [-7, -12], risque: true },
    ],
  },
  foire: {
    boucle: [[-20, -8], [-10, -13], [0, -12], [10, -13], [20, -8], [21, 3], [14, 11], [0, 12], [-14, 11], [-21, 3]],
    branches: [
      { nom: 'L’allée des confiseries', de: [10, -13], par: [[9, -5], [10, 4]], vers: [14, 11] },
      { nom: 'Le train fantôme', de: [-14, 11], par: [[-9, 4], [-9, -6]], vers: [-10, -13], risque: true },
    ],
  },
  crique: {
    boucle: [[-19, -9], [-8, -13], [4, -12], [16, -12], [21, -3], [18, 8], [8, 12], [-4, 12], [-15, 11], [-21, 2]],
    branches: [
      { nom: 'La passerelle du galion', de: [4, -12], par: [[10, -4], [11, 5]], vers: [8, 12], risque: true },
      { nom: 'La grotte aux coffres', de: [-15, 11], par: [[-11, 3], [-10, -6]], vers: [-8, -13] },
    ],
  },
  engrenages: {
    boucle: [[-20, -11], [-9, -12], [3, -11], [16, -12], [21, -3], [19, 9], [7, 12], [-5, 12], [-17, 12], [-21, 2]],
    branches: [
      { nom: 'Le tapis roulant', de: [-9, -12], par: [[-4, -4], [2, 3]], vers: [7, 12], risque: true },
      { nom: 'La passerelle des tuyaux', de: [3, -11], par: [[9, -3], [14, 4]], vers: [19, 9] },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Les courbes                                                          */
/* ------------------------------------------------------------------ */

/** Un point d'une courbe de Catmull-Rom (centripète) entre p1 et p2. */
function catmull(p0, p1, p2, p3, t) {
  const d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => [0, 1].map((k) => ((tb - u) * a[k] + (u - ta) * b[k]) / (tb - ta));
  const A1 = mix(p0, p1, t0, t1), A2 = mix(p1, p2, t1, t2), A3 = mix(p2, p3, t2, t3);
  const B1 = mix(A1, A2, t0, t2), B2 = mix(A2, A3, t1, t3);
  return mix(B1, B2, t1, t2);
}

/** La courbe échantillonnée finement (fermée ou ouverte). */
function dense(pts, ferme) {
  const n = pts.length;
  const at = (k) => (ferme ? pts[(k + n) % n] : pts[Math.max(0, Math.min(n - 1, k))]);
  const segs = ferme ? n : n - 1;
  const out = [];
  for (let s = 0; s < segs; s++) {
    // Aux bouts d'une courbe ouverte, on prolonge le premier et le dernier segment.
    const p0 = !ferme && s === 0 ? [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]] : at(s - 1);
    const p3 = !ferme && s === segs - 1 ? [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]] : at(s + 2);
    for (let k = 0; k < 40; k++) out.push(catmull(p0, at(s), at(s + 1), p3, k / 40));
  }
  out.push(ferme ? out[0] : pts[n - 1]);
  return out;
}

/** Des points également espacés le long d'une polyligne dense. */
function espacer(ligne, n, ferme) {
  const cumul = [0];
  for (let k = 1; k < ligne.length; k++) cumul.push(cumul[k - 1] + Math.hypot(ligne[k][0] - ligne[k - 1][0], ligne[k][1] - ligne[k - 1][1]));
  const L = cumul[cumul.length - 1];
  const res = [];
  const m = ferme ? n : n + 1;
  let j = 0;
  for (let k = ferme ? 0 : 1; k < m; k++) {
    const cible = (L * k) / m;
    while (j < cumul.length - 2 && cumul[j + 1] < cible) j++;
    const u = (cible - cumul[j]) / Math.max(1e-6, cumul[j + 1] - cumul[j]);
    res.push([ligne[j][0] + (ligne[j + 1][0] - ligne[j][0]) * u, ligne[j][1] + (ligne[j + 1][1] - ligne[j][1]) * u]);
  }
  return { points: res, longueur: L };
}

const longueurDe = (ligne) => ligne.reduce((s, q, k) => (k ? s + Math.hypot(q[0] - ligne[k - 1][0], q[1] - ligne[k - 1][1]) : 0), 0);
const arrondi = (q) => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100];

/* ------------------------------------------------------------------ */
/* Le graphe                                                            */
/* ------------------------------------------------------------------ */

const cache = new Map();

export function grapheDe(carte) {
  const id = PLANS[carte] ? carte : 'prairie';
  if (cache.has(id)) return cache.get(id);
  const plan = PLANS[id];
  const ligne = dense(plan.boucle, true);
  const nBoucle = Math.round(longueurDe(ligne) / ECART);
  const xy = espacer(ligne, nBoucle, true).points.map(arrondi);
  const suiv = xy.map((_, i) => [(i + 1) % nBoucle]);
  const proche = (q) => xy.slice(0, nBoucle).reduce((b, c, i) => ((c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 < (xy[b][0] - q[0]) ** 2 + (xy[b][1] - q[1]) ** 2 ? i : b), 0);
  const branches = [];
  for (const b of plan.branches) {
    const a = proche(b.de), z = proche(b.vers);
    const pts = [xy[a], ...b.par, xy[z]];
    const fine = dense(pts, false);
    const n = Math.max(1, Math.round(longueurDe(fine) / ECART) - 1);
    const interieur = espacer(fine, n, false).points.slice(0, n).map(arrondi);
    const ids = interieur.map((q) => { xy.push(q); suiv.push([]); return xy.length - 1; });
    suiv[a].push(ids[0]);
    ids.forEach((c, k) => { suiv[c].push(k < ids.length - 1 ? ids[k + 1] : z); });
    branches.push({ nom: b.nom, de: a, vers: z, cases: ids, risque: !!b.risque });
  }
  const g = { carte: id, xy, suiv, nBoucle, branches };
  cache.set(id, g);
  return g;
}

/** Pour une vieille partie (sans réseau) : la boucle seule, en `n` cases. */
export function boucleSeule(carte, n) {
  const plan = PLANS[carte] || PLANS.prairie;
  const xy = espacer(dense(plan.boucle, true), n, true).points.map(arrondi);
  return { carte, xy, suiv: xy.map((_, i) => [(i + 1) % n]), nBoucle: n, branches: [] };
}

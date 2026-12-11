/**
 * VESTIAIRE — la série : 2 saisons de 12 épisodes (saison1.js, saison2.js) et le film final (saison3.js, `film: true`).
 * Le Fort du Ressac : 99 attaquants sur un rocher coupé du monde par la marée, onze numéros par aile, le Tableau.
 * Histoire, clubs et personnages inventés.
 *
 * Les sorties (comme les Carnets de Côme) : la saison 1 entière le 9 décembre 2026,
 * puis un épisode chaque vendredi à partir du 11 décembre 2026 (la saison 2) ; le film sort tout de suite après la saison 1, le 11 décembre 2026 (voulu par l'utilisateur).
 *
 * Un épisode = des scènes. Une scène est soit une planche de manga ({ lieu, plans }), soit un match ({ match, stade, plans }).
 * Une case : [qui, expression, texte, options]
 *   qui : une clé de PERSOS, ou '' pour le récitatif (la voix du narrateur) ;
 *   texte entre parenthèses : une pensée (encadré, pas de bulle) ;
 *   options (mots séparés par des espaces) : gros, yeux (le cadrage), choc (traits d'impact), vitesse (lignes de vitesse),
 *   sfx (le texte est une onomatopée géante), noir (case inversée).
 * Le classement (dans une planche ou un match) : { classement: [[rang, cle, points, 'out'?], …], titre?, unite? }.
 * Dans un match, en plus :
 *   { jeu: s }                  : s secondes de vrai jeu (le moteur de PLEIN STADE, l'ordinateur des deux côtés) ;
 *   { a: 'but' | 'perte' | 'course', … } : une action mise en scène (shared/vestiaire/chore.js) ; `vision` : le monologue de l'arrêt sur image ;
 *   { score: [a, b], min } , { sifflet: n }, { titre: 'MI-TEMPS' }.
 * Un match oppose l'équipe de la saison (`nous`, à gauche) à `match` ; ou les deux clubs de `equipes` ;
 * un entraînement (`match: 'entrainement'`) n'affiche que les joueurs de `seuls` (adversaire : `contre`).
 */

import { SAISON1 } from './saison1.js';
import { SAISON2 } from './saison2.js';
import { SAISON3 } from './saison3.js';
import { equipesDuMatch, CLUBS, estPrincipal } from './clubs.js';
import { etoffer } from './etoffer.js';

export const LIEUX = {
  chaussee: 'La chaussée', phare: 'Le Phare', cercle: 'Le Cercle', cour: 'La cour du Fort', tableau: 'Le Tableau', dortoir: 'Les casemates',
  refectoire: 'Le réfectoire', vestiaire: 'Le vestiaire', nuit: 'La nuit', tribune: 'Le stade', bateau: 'Le bateau', hotel: 'L’hôtel', plage: 'La plage', terrain: 'Le terrain',
};

export const SORTIE_S1 = '2026-12-09';
export const PREMIER_VENDREDI = '2026-12-11';
export const SORTIE_FILM = '2026-12-11';

const plusJours = (d, n) => { const t = new Date(`${d}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

export const SAISONS = [SAISON1, SAISON2, SAISON3].map((s, i) => ({ ...s, n: i + 1 }));

/** Tous les épisodes, à plat : { s, n, id (s*100+n), titre, resume, date, scenes }. */
export const EPISODES = [];
let vendredi = 0;
for (const S of SAISONS) {
  S.episodes.forEach((e, k) => {
    const date = S.n === 1 ? SORTIE_S1 : S.film ? SORTIE_FILM : plusJours(PREMIER_VENDREDI, 7 * vendredi++);
    EPISODES.push({ ...e, s: S.n, n: k + 1, id: S.n * 100 + k + 1, date, scenes: e.scenes.map((sc) => ({ nous: S.nous, ...sc })) });
  });
}
// Les remplaçants, l'opposition, les face-à-face : 10 à 15 minutes par épisode (etoffer.js ; l'histoire écrite reste dans e.base).
etoffer(EPISODES);

/** Les deux clubs d'un match (clés de CLUBS). */
export { equipesDuMatch };

/** L'épisode est-il sorti à cette date (AAAA-MM-JJ) ? */
export const episodeDispo = (e, jour) => e.date <= jour;

/* ---------------- Ce qui se montre : rien avant sa sortie ---------------- */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateFr = (d) => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
/** La date du premier épisode d'une saison. */
export const debutSaison = (s) => EPISODES.find((e) => e.s === s).date;
/** La bande-annonce d'une nouvelle saison se montre une semaine avant son premier épisode. */
export const baSaisonDispo = (s, jour) => s > 1 && plusJours(debutSaison(s), -7) <= jour;
/** Une saison se montre dès sa bande-annonce (la saison 1 : dès sa sortie). */
export const saisonVisible = (s, jour) => debutSaison(s) <= jour || baSaisonDispo(s, jour);

/**
 * La bande-annonce d'une saison : quelques répliques et une action de ses deux premiers épisodes, entre des cartons.
 * Elle se joue dans le lecteur comme un épisode (n = 0).
 */
export function bandeAnnonce(s) {
  const S = SAISONS[s - 1];
  const eps = EPISODES.filter((e) => e.s === s && e.n <= 3);
  const repliques = [], actions = [];
  for (const e of eps) for (const sc of e.base) for (const p of sc.plans) {
    if (Array.isArray(p) && e.n <= 2 && !/^\(/.test(p[2]) && p[2].length <= 70 && !(p[3] || '').includes('sfx')) repliques.push(p);
    else if (p && p.a && sc.match && !actions.length) actions.push({ ...sc, plans: [{ ...p, vision: undefined }] });
  }
  const pris = [0, 2, 4, 6].map((k) => repliques[Math.min(repliques.length - 1, Math.floor((k / 8) * repliques.length))]).filter(Boolean);
  const scenes = [
    { lieu: 'nuit', nous: S.nous, plans: [{ carton: ['PROCHAINEMENT', 'VESTIAIRE'] }, ...pris.slice(0, 2)] },
    ...actions.map((a) => ({ ...a, plans: [...a.plans, { carton: [S.film ? 'LE FILM' : `SAISON ${s}`, S.titre.toUpperCase()] }] })),
    { lieu: 'vestiaire', nous: S.nous, plans: [...pris.slice(2), { carton: [`${S.film ? 'LE FILM' : `SAISON ${s}`} · ${S.titre.toUpperCase()}`, `Le ${dateFr(debutSaison(s))}`] }] },
  ];
  return { s, n: 0, id: s * 100, titre: S.film ? 'Bande-annonce du film' : `Bande-annonce de la saison ${s}`, bandeAnnonce: true, date: plusJours(debutSaison(s), -7), scenes };
}

/**
 * Le Classement vivant : le dernier classement des épisodes vus (dans l'ordre de l'histoire),
 * avec les flèches depuis le précédent. Rien de ce qu'on n'a pas vu.
 */
/**
 * Le Tableau vivant, comme le classement de SCEAU : il bouge à chaque épisode vu.
 * Les personnages du Tableau (ceux qui y apparaissent dans l'histoire) gagnent des points en marquant (+2, +1 à l'entraînement)
 * et en gagnant leurs face-à-face (+1, −1 s'ils les perdent) ; quand l'histoire montre le Tableau, ses chiffres font foi.
 * Ceux qu'on n'a pas encore rencontrés restent cachés (connu: false).
 */
/** Tous les joueurs du Fort (sans les gardiens) : le Tableau complet. */
const FORT = (() => {
  const gardiens = new Set(Object.values(CLUBS).map((c) => c.joueurs[0].cle));
  const vus = new Set(gardiens), l = [];
  for (const c of Object.values(CLUBS)) {
    if (c.ville !== 'Fort du Ressac') continue;
    const moy = Object.values(c.notes).reduce((x, y) => x + y, 0) / 5;
    for (const j of [...c.joueurs.slice(1), ...(c.banc || [])]) if (!vus.has(j.cle)) { vus.add(j.cle); l.push({ cle: j.cle, moy }); }
  }
  return l.sort((x, y) => y.moy - x.moy || (x.cle < y.cle ? -1 : 1)).map((x) => x.cle);
})();

function tableauApres(vus, jusqua = Infinity) {
  const ecrit = new Map(), delta = new Map(), rangEcrit = new Map(), out = new Set(), connus = new Set();
  let ancres = null, dernier = null, n = 0;
  const ajoute = (k, d) => delta.set(k, (delta.get(k) || 0) + d);
  for (const e of EPISODES) {
    if (!vus[e.id]) continue;
    if (n++ >= jusqua) break;
    for (const sc of e.scenes) {
      for (const k of sc.reviennent || []) out.delete(k);
      // Les joueurs qu'on a vus jouer (les principaux seulement quand ils parlent ou agissent).
      for (const l of sc.effectifs || []) for (const k of l) if (!estPrincipal(k)) connus.add(k);
      const entr = !!sc.opposition || sc.match === 'entrainement';
      for (const p of sc.plans) {
        if (Array.isArray(p)) { if (p[0]) connus.add(p[0]); continue; }
        if (!p) continue;
        if (p.classement && p.unite !== '') {
          ancres = p.classement.map(([r, , v]) => [r, v]).sort((x, y) => x[0] - y[0]);
          for (const [rang, cle, v, o] of p.classement) { ecrit.set(cle, v); rangEcrit.set(cle, rang); delta.set(cle, 0); if (o) out.add(cle); }
        }
        if (p.a) for (const c of [p.qui, p.passeur, p.contre, ...(p.dribble || [])]) if (c) connus.add(c);
        if (p.a === 'but' && (p.issue || 'but') === 'but') ajoute(p.qui, entr ? 1 : 2);
        if (p.a === 'duel' && p.contre) { const perdu = p.issue === 'perdu'; ajoute(p.qui, perdu ? -1 : 1); ajoute(p.contre, perdu ? 1 : -1); }
      }
      for (const k of sc.sortent || []) out.add(k);
    }
    dernier = e;
  }
  if (!ancres) return null;
  // Les autres joueurs prennent les places libres du Tableau (du mieux noté au moins bien), et les points qui vont avec.
  const pris = new Set([...rangEcrit.values()]);
  const libres = []; for (let r = 1; r <= 99; r++) if (!pris.has(r)) libres.push(r);
  const autres = FORT.filter((k) => !rangEcrit.has(k));
  const A = ancres[ancres.length - 1][0] < 99 ? [...ancres, [99, 0]] : ancres;
  const interp = (r) => { for (let i = 1; i < A.length; i++) if (r <= A[i][0]) { const [r0, v0] = A[i - 1], [r1, v1] = A[i]; return Math.round(v0 + (v1 - v0) * (r - r0) / Math.max(1, r1 - r0)); } return 0; };
  const base = new Map(ecrit);
  autres.forEach((k, i) => { const r = libres[Math.round(i * (libres.length - 1) / Math.max(1, autres.length - 1))] ?? 99; base.set(k, interp(r)); rangEcrit.set(k, r); });
  const pts = (k) => Math.max(0, base.get(k) + (delta.get(k) || 0));
  const lignes = [...base.keys()]
    .sort((x, y) => (out.has(x) - out.has(y)) || pts(y) - pts(x) || rangEcrit.get(x) - rangEcrit.get(y))
    .map((cle, i) => ({ rang: i + 1, cle, pts: pts(cle), out: out.has(cle), connu: connus.has(cle) }));
  return { lignes, ep: dernier, n };
}

export function classementVivant(vus) {
  const c = tableauApres(vus);
  if (!c) return null;
  const av = c.n > 1 ? tableauApres(vus, c.n - 1) : null;
  const avant = av ? new Map(av.lignes.map((x) => [x.cle, x.rang])) : null;
  return {
    titre: 'LE TABLEAU', unite: 'pts', ep: c.ep,
    lignes: c.lignes.map((x) => ({ ...x, monte: avant?.has(x.cle) ? avant.get(x.cle) - x.rang : 0, nouveau: !!avant && !avant.has(x.cle) })),
  };
}

/** Les personnages déjà rencontrés jusqu'à l'épisode `id` compris (dans l'ordre de l'histoire) : ceux qui ont parlé ou joué une action. */
export function connusJusqua(id) {
  const connus = new Set();
  for (const e of EPISODES) {
    for (const sc of e.base) for (const p of sc.plans) {
      if (Array.isArray(p) && p[0]) connus.add(p[0]);
      else if (p && p.a) for (const c of [p.qui, p.passeur, p.par, p.gardien, ...(p.dribble || [])]) if (c) connus.add(c);
    }
    if (e.id === id) break;
  }
  return connus;
}

/**
 * VESTIAIRE — la série : 3 saisons de 12 épisodes (saison1.js, saison2.js, saison3.js). Histoire, clubs et personnages inventés.
 * Le principe : des attaquants rivaux, un classement, des éliminés à chaque match ; l'égoïsme du buteur fait gagner.
 *
 * Les sorties (comme les Carnets de Côme) : la saison 1 entière le 9 décembre 2026,
 * puis un épisode chaque vendredi à partir du 11 décembre 2026 (saison 2, puis saison 3).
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

export const LIEUX = {
  vestiaire: 'Le vestiaire', terrain: 'Le terrain', rue: 'La rue', tribune: 'Les tribunes', nuit: 'La nuit', gare: 'La gare', bureau: 'Le bureau',
};

export const SORTIE_S1 = '2026-12-09';
export const PREMIER_VENDREDI = '2026-12-11';

const plusJours = (d, n) => { const t = new Date(`${d}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

export const SAISONS = [SAISON1, SAISON2, SAISON3].map((s, i) => ({ ...s, n: i + 1 }));

/** Tous les épisodes, à plat : { s, n, id (s*100+n), titre, resume, date, scenes }. */
export const EPISODES = [];
let vendredi = 0;
for (const S of SAISONS) {
  S.episodes.forEach((e, k) => {
    const date = S.n === 1 ? SORTIE_S1 : plusJours(PREMIER_VENDREDI, 7 * vendredi++);
    EPISODES.push({ ...e, s: S.n, n: k + 1, id: S.n * 100 + k + 1, date, scenes: e.scenes.map((sc) => ({ nous: S.nous, ...sc })) });
  });
}

/** Les deux clubs d'un match (clés de CLUBS). */
export const equipesDuMatch = (sc) => sc.equipes || [sc.nous || 'moineaux', sc.match === 'entrainement' ? (sc.contre || 'quairouge') : sc.match];

/** L'épisode est-il sorti à cette date (AAAA-MM-JJ) ? */
export const episodeDispo = (e, jour) => e.date <= jour;

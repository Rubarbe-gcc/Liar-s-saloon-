/**
 * FERRAILLE — les combats mis en scène avec le moteur de la boxe (CROCHET).
 * L'ordinateur boxe pour les deux robots ; la mise en scène décide de ce qui compte :
 *   jeu       : on boxe librement, personne ne tombe (la santé ne descend pas sous un plancher) et le round ne finit pas seul ;
 *   coup      : un robot va placer un coup précis (jab, crochet, upper, au corps), l'autre ne se protège pas ;
 *   tapis     : un robot tombe (un dernier crochet), et se relève au chiffre écrit (releve), ou jamais (K.-O.) ;
 *   round / cloche : la pause d'un instant, chacun dans son coin, puis la cloche ;
 *   fin       : le combat se termine (K.-O. ou aux points) sur le vainqueur écrit.
 * Tout est déterministe (la graine de l'épisode) : on peut rejouer une scène depuis le début pour y revenir (avancer).
 * Module partagé, sans DOM : les tests le font tourner.
 */

import { creerCombat, pas, FPS, T, SANTE_MAX } from '../boxe/combat.js';
import { preterRobots, idBoxeur } from './monde.js';

const PLANCHER = 34;
/** Le temps du moteur par rapport au temps de l'image : ralenti pendant un coup choisi, accéléré pendant le compte. */
export const VITESSE = { ralenti: 0.4, compte: 1.6 };

export function creerRing(combat, graine = 1, { entrainement = false } = {}) {
  preterRobots();
  const ids = combat.map(idBoxeur);
  const m = creerCombat({ boxeurs: ids, graine, minutes: 3, rounds: 12, controles: ['ia', 'ia'], niveaux: [2, 2] });
  m.t = 50;
  const R = { m, ids, cles: combat, mode: { k: 'jeu' }, f: 0, evs: [], kd: [], touches: [0, 0] };
  const indice = (cle) => (cle === combat[1] ? 1 : 0);
  const ctrl = (e, c) => { m.coins[e].ctrl = c; };

  /** Une nouvelle consigne (un plan du montage). */
  R.entrer = (p) => {
    for (const e of [0, 1]) ctrl(e, 'ia');
    if (p.k === 'coup' || p.k === 'tapis') {
      const a = p.k === 'coup' ? indice(p.qui) : 1 - indice(p.qui);
      R.mode = { k: p.k, a, type: p.k === 'tapis' ? (p.type || 'crochet') : p.type, corps: !!p.corps, ralenti: !!p.ralenti, parti: false, touche: false, releve: p.releve ?? -1, ko: p.releve == null, f0: R.f };
      if (m.phase === 'combat') { ctrl(a, 'humain'); ctrl(1 - a, 'aucun'); }
    } else if (p.k === 'round' || p.k === 'cloche') {
      // Un temps dans les coins, puis la cloche.
      if (m.phase === 'presentation') m.t = Math.min(m.t, 40);
      else if (m.phase === 'combat') { m.phase = 'repos'; m.t = 40; if (p.n) m.round = p.n - 1; }
      R.mode = { k: 'jeu' };
    } else if (p.k === 'issue') {
      R.mode = { k: 'issue', v: indice(p.vainqueur), comment: p.comment };
      if (m.phase !== 'fin' && m.phase !== 'compte') { m.phase = 'fin'; m.vainqueur = R.mode.v; m.issue = p.comment || 'points'; R.evs.push({ type: 'fin', vainqueur: m.vainqueur, issue: m.issue, round: m.round }); }
    } else R.mode = { k: 'jeu' };
  };

  /** Ce qu'appuie un robot qui veut placer son coup. */
  function entreesCoup(M) {
    const a = m.boxeurs[M.a], d = m.boxeurs[1 - M.a];
    const dx = d.x - a.x, dy = d.y - a.y, dist = Math.hypot(dx, dy);
    let k = 0;
    const portee = M.type === 'jab' ? 1.25 : 1.05;
    if (dist > portee) { if (dx > 0.15) k |= T.d; if (dx < -0.15) k |= T.g; if (dy > 0.15) k |= T.h; if (dy < -0.15) k |= T.b; }
    else if (!M.parti && !a.coup && a.sonne <= 0) {
      M.parti = true;
      k |= M.type === 'jab' ? T.A : M.type === 'upper' ? T.X : T.B;
      if (M.corps) k |= T.b;
    } else if (M.corps && a.coup) k |= T.b;
    return [M.a === 0 ? k : 0, M.a === 1 ? k : 0];
  }

  /** Une image du moteur. */
  R.pas = () => {
    const M = R.mode;
    R.f += 1;
    // Le plancher : personne ne tombe sans que l'histoire le dise ; la victime d'un « tapis » n'a plus rien.
    if (m.phase === 'combat') {
      for (const p of m.boxeurs) if (p.sante < PLANCHER) p.sante = PLANCHER;
      if (M.k === 'tapis' && !M.touche) m.boxeurs[1 - M.a].sante = 0.5;
      m.chrono = 0;
    }
    if (m.phase === 'presentation' && m.t > 40) m.t = 40;
    let entrees = [0, 0];
    if ((M.k === 'coup' || M.k === 'tapis') && m.phase === 'combat' && !M.touche) {
      if (m.coins[M.a].ctrl !== 'humain') { ctrl(M.a, 'humain'); ctrl(1 - M.a, 'aucun'); }
      entrees = entreesCoup(M);
      // Le coup est parti dans le vide (l'autre a bougé) : on recommence.
      if (M.parti && !m.boxeurs[M.a].coup && R.f - M.f0 > 6) M.parti = false;
    }
    const evs = pas(m, entrees);
    for (const ev of evs) {
      if (ev.type === 'touche' && (M.k === 'coup' || M.k === 'tapis') && ev.boxeur === M.a) {
        M.touche = true; R.touches[ev.boxeur] += 1;
        for (const e of [0, 1]) ctrl(e, 'ia');
      }
      if (ev.type === 'kd') {
        R.kd.push({ boxeur: ev.boxeur, f: R.f, voulu: M.k === 'tapis' });
        const d = m.boxeurs[ev.boxeur];
        d.kdRound = 0;
        d.seRelevera = M.k === 'tapis' ? (M.ko ? -1 : Math.max(2, M.releve)) : 3;
      }
    }
    // Pendant le compte, la victime se relève au chiffre écrit.
    if (m.phase === 'compte') { const d = m.boxeurs[m.auTapis]; if (M.k === 'tapis') d.seRelevera = M.ko ? -1 : Math.max(2, M.releve); }
    R.evs.push(...evs);
    return evs;
  };

  /** Combien d'images du moteur pour une image affichée (1 = temps réel). */
  R.vitesse = () => (m.phase === 'compte' ? VITESSE.compte : R.mode.ralenti && !R.mode.touche ? VITESSE.ralenti : 1);

  /** Avancer de dt secondes (le lecteur ; les tests). */
  let reste = 0;
  R.avancer = (dt) => {
    // Par tranches d'une image : la vitesse change en route (le compte qui commence, le coup qui part).
    const evs = [];
    for (let d = dt; d > 1e-9; d -= 1 / FPS) {
      reste += Math.min(d, 1 / FPS) * FPS * R.vitesse();
      while (reste >= 1) { reste -= 1; evs.push(...R.pas()); }
    }
    return evs;
  };
  return R;
}

/** L'image du combat pour le rendu 3D de CROCHET (la même que dans le jeu de boxe). */
export function vueRing(m) {
  return {
    f: m.f,
    phase: m.phase,
    boxeurs: m.boxeurs.map((p) => {
      const c = p.coup;
      return {
        x: p.x, y: p.y, vx: p.vx, vy: p.vy, dx: p.dx, dy: p.dy, sol: p.sol, garde: p.garde,
        coup: c ? c.type : null, corps: c ? c.corps : false, phase: c ? c.t / 40 : 0, coupT: c ? c.t : 0,
        esquive: p.esquive > 0 ? p.esquive / 16 : 0, esqCote: p.esquive > 0 ? Math.sign(p.esqX * -p.dy + p.esqY * p.dx) : 0,
        sonne: p.sonne > 0 ? Math.min(1, p.sonne / 12) : 0, etourdi: p.etourdi > 0,
        amenee: 0, aTerre: p.aTerre,
        sante: p.sante, endu: p.endu, degTete: p.degTete, degCorps: p.degCorps,
      };
    }),
    sol: null,
  };
}

export { SANTE_MAX };

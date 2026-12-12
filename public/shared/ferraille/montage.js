/**
 * FERRAILLE — le montage : un épisode écrit (des scènes) devient une suite de plans, chacun avec sa durée.
 *
 * Une scène : { lieu, moment (jour, aube, crepuscule, nuit), meteo? (pluie), musique? (combat, triste), souvenir?,
 *   combat? [rouge, bleu] (un ring en 3D, avec le moteur de la boxe), entrainement?, plans: [...] }.
 * Ce qu'on écrit dans `plans` :
 *   [qui, expression, texte, options]   une réplique ; qui = '' : le narrateur ; texte entre parenthèses : une pensée.
 *                                        Dans une scène de combat, le ring continue derrière.
 *   { robot: cle, ex }                   le gros plan d'un robot (ex : neutre, eteint, eveil, panne, combat).
 *   { round: n } / { cloche: true }      chacun dans son coin, puis la cloche (et le titre du round).
 *   { jeu: s }                           les robots boxent s secondes ; personne ne tombe.
 *   { coup: cle, type, corps?, ralenti? }   un coup choisi (jab, crochet, upper).
 *   { tapis: cle, releve? }              le robot cle tombe ; il se relève à `releve`, sinon c'est le K.-O.
 *   { fin: 'ko' | 'points', vainqueur }  le combat se termine : l'arbitre lève le bras du vainqueur.
 *
 * montage(ep) → [{ k, s (scène), d (secondes), ... }]. Le lecteur joue les plans ; les tests vérifient les durées.
 */

import { PERSOS, ROBOTS } from './monde.js';
import { VITESSE } from './ring.js';

export const DUREES = { etabli: 3.2, robot: 2.8, round: 2.6, cloche: 1.6, coup: 1.3, ralenti: 2.6, issue: 4.5, generique: 46, titreEp: 4.2, fin: 32, eyecatch: 3.5, precedent: 2.4 };

/** La durée d'une réplique (sans voix enregistrée) : le temps de la lire. */
export const dureeLigne = (texte) => Math.max(2.8, 1.8 + 0.062 * String(texte).length);
/** La durée d'une chute : le coup, puis le compte (accéléré) jusqu'au chiffre où l'on se relève, ou jusqu'à 10. */
export const dureeTapis = (releve) => 1.4 + ((releve ?? 10) + (releve == null ? 1.2 : 0.4)) / VITESSE.compte;

export function montage(ep) {
  const out = [];
  if (ep.precedent?.length) {
    out.push({ k: 'titre', s: 0, d: DUREES.precedent, texte: 'Précédemment…', noir: true });
    for (const r of ep.precedent) out.push({ k: 'ligne', s: 0, d: dureeLigne(r.texte), qui: r.qui, ex: r.ex, texte: r.texte, opts: 'souvenir', lieu: r.lieu, moment: r.moment });
  }
  const scenes = ep.scenes;
  const milieu = Math.max(2, Math.floor(scenes.length / 2));
  scenes.forEach((sc, s) => {
    if (s === milieu) { out.push({ k: 'eyecatch', s, d: DUREES.eyecatch, n: 0 }); out.push({ k: 'eyecatch', s, d: DUREES.eyecatch, n: 1 }); }
    if (s === 1) { out.push({ k: 'generique', s, d: DUREES.generique }); out.push({ k: 'titreEp', s, d: DUREES.titreEp }); }
    const ring = !!sc.combat;
    out.push({ k: 'etabli', s, d: DUREES.etabli, lieu: sc.lieu, ring });
    for (const p of sc.plans) {
      if (Array.isArray(p)) { out.push({ k: 'ligne', s, d: dureeLigne(p[2]), qui: p[0], ex: p[1] || 'neutre', texte: p[2], opts: p[3] || '', ring }); continue; }
      if (p.robot) out.push({ k: 'robot', s, d: DUREES.robot, qui: p.robot, ex: p.ex || 'neutre', ring });
      else if (p.round) out.push({ k: 'round', s, d: DUREES.round, n: p.round, ring });
      else if (p.cloche) out.push({ k: 'cloche', s, d: DUREES.cloche, ring });
      else if (p.jeu) out.push({ k: 'jeu', s, d: p.jeu, ring });
      else if (p.coup) out.push({ k: 'coup', s, d: p.ralenti ? DUREES.ralenti : DUREES.coup, qui: p.coup, type: p.type || 'crochet', corps: !!p.corps, ralenti: !!p.ralenti, ring });
      else if (p.tapis) out.push({ k: 'tapis', s, d: dureeTapis(p.releve), qui: p.tapis, releve: p.releve, ring });
      else if (p.fin) out.push({ k: 'issue', s, d: DUREES.issue, comment: p.fin, vainqueur: p.vainqueur, ring });
    }
  });
  out.push({ k: 'generiqueFin', s: scenes.length - 1, d: DUREES.fin });
  return out;
}

/** La durée totale d'un montage, en secondes. */
export const dureeTotale = (plans) => plans.reduce((t, p) => t + p.d, 0);

/** Les personnages qui parlent dans un épisode, et les robots qui combattent. */
export function presents(ep) {
  const c = new Set();
  for (const sc of ep.scenes) {
    for (const r of sc.combat || []) c.add(r);
    for (const p of sc.plans) if (Array.isArray(p) && p[0]) c.add(p[0]); else if (p.robot) c.add(p.robot);
  }
  return [...c].filter((x) => PERSOS[x] || ROBOTS[x]);
}

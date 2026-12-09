/**
 * ROQUE — le cerveau de l'ordinateur, dans un Web Worker : il calcule sans
 * figer l'écran. Messages :
 *   { t: 'coup', id, partie: { depart, coups, variante }, niveau, graine } → { t: 'coup', id, uci, score }
 *   { t: 'analyse', id, partie, prof } → { t: 'progres', id, i, n } … { t: 'analyse', id, A }
 */

import { rejouer, uci } from '../../../shared/roque/partie.js';
import { coupOrdinateur } from '../../../shared/roque/ia.js';
import { analyserPartie } from '../../../shared/roque/analyse.js';

self.onmessage = (e) => {
  const d = e.data;
  try {
    if (d.t === 'coup') {
      const P = rejouer(d.partie);
      const r = coupOrdinateur(P.pos, d.niveau, { graine: d.graine, variante: P.v });
      self.postMessage({ t: 'coup', id: d.id, uci: r.coup ? uci(r.coup) : null, score: r.score });
    } else if (d.t === 'analyse') {
      const A = analyserPartie(d.partie, { prof: d.prof, progres: (i, n) => self.postMessage({ t: 'progres', id: d.id, i, n }) });
      self.postMessage({ t: 'analyse', id: d.id, A });
    }
  } catch (err) {
    self.postMessage({ t: 'erreur', id: d.id, msg: String(err && err.message || err) });
  }
};

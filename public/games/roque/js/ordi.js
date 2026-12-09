/**
 * ROQUE — parler au cerveau (cerveau.js). Sans Web Worker de module, le
 * calcul se fait sur place (l'écran se fige un instant, mais ça marche).
 */

let w = null;
let n = 0;
const attente = new Map();

function travailleur() {
  if (w) return w;
  try {
    w = new Worker(new URL('./cerveau.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => {
      const d = e.data, a = attente.get(d.id);
      if (!a) return;
      if (d.t === 'progres') { a.progres?.(d.i, d.n); return; }
      attente.delete(d.id);
      if (d.t === 'erreur') a.non(new Error(d.msg)); else a.oui(d);
    };
    w.onerror = () => { arreter(); };
  } catch { w = null; }
  return w;
}

function demander(msg, progres) {
  const t = travailleur();
  const id = ++n;
  if (!t) return surPlace({ ...msg, id }, progres);
  return new Promise((oui, non) => { attente.set(id, { oui, non, progres }); t.postMessage({ ...msg, id }); });
}

async function surPlace(msg, progres) {
  const [{ rejouer, uci }, { coupOrdinateur }, { analyserPartie }] = await Promise.all([
    import('../../../shared/roque/partie.js'), import('../../../shared/roque/ia.js'), import('../../../shared/roque/analyse.js'),
  ]);
  await new Promise((r) => setTimeout(r, 30));
  if (msg.t === 'coup') {
    const P = rejouer(msg.partie);
    const r = coupOrdinateur(P.pos, msg.niveau, { graine: msg.graine, variante: P.v });
    return { uci: r.coup ? uci(r.coup) : null, score: r.score };
  }
  return { A: analyserPartie(msg.partie, { prof: msg.prof, progres }) };
}

/** Le coup de l'ordinateur. → { uci, score } */
export const demanderCoup = (partie, niveau, graine) => demander({ t: 'coup', partie, niveau, graine });

/** L'analyse complète. → A (voir shared/roque/analyse.js) */
export const analyser = (partie, prof, progres) => demander({ t: 'analyse', partie, prof }, progres).then((d) => d.A);

/** Tout arrêter (nouvelle partie, analyse abandonnée). Les promesses en cours ne répondront plus. */
export function arreter() {
  if (w) { try { w.terminate(); } catch { /* rien */ } }
  w = null;
  attente.clear();
}

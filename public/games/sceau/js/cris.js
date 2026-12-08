/**
 * SCEAU — les cris des sorciers (élan des coups, gros cris, douleur, K.O., saut), comme dans un animé.
 * Chacun crie avec SA voix, celle du Cinéma : les cris sont enregistrés avec Gemini par
 * scripts/sceau-voix-gemini.mjs (CRIS de shared/sceau/voixcine.js) et rangés dans voix-cine/.
 * Un sorcier dont les cris ne sont pas encore enregistrés reste muet (plus de packs de voix étrangères).
 */

import * as S from './sons.js';
import * as voixCine from './voix-cine.js';
import { CRIS, cleCri } from '../../../shared/sceau/voixcine.js';

const tampons = {};          // tampons[id][famille] = [AudioBuffer…]
const dernier = [0, 0];      // le dernier cri de chaque combattant (secondes)

function charger(id) {
  if (!id || tampons[id] || !S.contexte()) return;
  const t = (tampons[id] = {});
  voixCine.preparer().then(() => {
    for (const [k, l] of Object.entries(CRIS)) {
      t[k] = [];
      l.forEach((_, i) => voixCine.charger(cleCri(id, k, i))?.then((buf) => buf && t[k].push(buf)));
    }
  });
}

/** À l'entrée en scène : charge les cris des combattants. */
export function precharger(ids) { for (const id of ids) charger(id); }

/** Un cri du combattant `e` (0 ou 1), sorcier `id`, famille k. */
export function crier(e, id, k, { chance = 1, v = 0.55 } = {}) {
  if (!S.estActif() || !id || Math.random() > chance) return;
  const ctx = S.contexte();
  if (!ctx) return;
  if (!tampons[id]) { charger(id); return; }
  let liste = tampons[id][k];
  if (!liste?.length) liste = k === 'ko' ? tampons[id].mal : k === 'fort' ? tampons[id].attaque : null;
  if (!liste?.length) return;
  const t = ctx.currentTime;
  const prioritaire = k === 'ko' || k === 'fort';
  if (!prioritaire && t - (dernier[e] || 0) < 0.32) return;
  dernier[e] = t;
  const buf = liste[Math.floor(Math.random() * liste.length)];
  S.tampon(buf, { v: k === 'fort' || k === 'ko' ? v * 1.25 : v, vitesse: 0.98 + Math.random() * 0.04, pan: e ? 0.25 : -0.25 });
}
/** Les cris d'une liste d'événements du combat (vrais combats et Cinéma). */
export function crisDe(evs, m) {
  for (const ev of evs) {
    const id = (j) => m.c[j]?.kind === 'boss' || m.c[j]?.sbire || m.c[j]?.nomCine ? null : m.c[j]?.id;   // les sbires masqués ne crient pas avec la voix d'un autre
    switch (ev.type) {
      case 'entree': case 'manche': precharger(m.c.map((c) => c.id)); break;
      case 'frappe': crier(ev.joueur, id(ev.joueur), ev.n >= 3 ? 'fort' : 'attaque', { chance: ev.n >= 3 ? 0.8 : 0.45 }); break;
      case 'tir': if (!ev.texte || ev.texte === 'max') crier(ev.joueur, id(ev.joueur), ev.texte === 'max' ? 'fort' : 'attaque', { chance: 0.5 }); break;
      case 'eclair': case 'souffle': case 'ruee': case 'attire': crier(ev.joueur, id(ev.joueur), 'attaque', { chance: 0.5 }); break;
      case 'felure': case 'secret': case 'signe': crier(ev.joueur, id(ev.joueur), 'fort'); break;
      case 'touche': if (ev.dg >= 6) crier(ev.joueur, id(ev.joueur), 'mal', { chance: ev.dg >= 10 ? 0.9 : 0.55 }); break;
      case 'saut': crier(ev.joueur, id(ev.joueur), 'saut', { chance: 0.3, v: 0.4 }); break;
      case 'ko': crier(ev.joueur, id(ev.joueur), 'ko'); break;
    }
  }
}

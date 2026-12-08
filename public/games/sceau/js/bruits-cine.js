/** SCEAU — les sons du Cinéma : les bruits des combats filmés et des plans (aussi dans l'appli GRAND ÉCRAN). */

import * as son from './sons.js';
import { crisDe } from './cris.js';
import * as voix from './voix.js';
import { SORCIER, TERRITOIRES } from '../../../shared/sceau/sorciers.js';

const S = son.S;

/** Les bruits d'un combat filmé (Cinéma) : les coups, les sorts, les Territoires et leurs voix. */
export function bruitsFilm(evs, m) {
  crisDe(evs, m);
  for (const ev of evs) {
    const c = m.c[ev.joueur];
    switch (ev.type) {
      case 'frappe': S.frappe(); break;
      case 'touche': S.coup(ev.dg > 8); { const at = m.c[ev.src]; if (at && SORCIER[at.id]) S.timbre(SORCIER[at.id].element, ev.dg > 8); } break;
      case 'felure': S.felure(); break;
      case 'tir': S.feu(ev.texte === 'max'); break;
      case 'explosion': case 'mine-boom': S.explosion(ev.texte === 'max'); break;
      case 'eclair': S.eclair(); break;
      case 'parade': S.parade(); break;
      case 'esquive': case 'dash': case 'ruee': case 'teleport': S.dash(); break;
      case 'mur': S.mur(); break;
      case 'mur-brise': case 'decor-brise': S.casse(); break;
      case 'souffle': case 'gong': S.gong(); break;
      case 'signe': S.signe(); if (c && SORCIER[c.id]) S.timbre(SORCIER[c.id].element, true); break;
      case 'territoire': S.territoire(ev.nom); if (c && SORCIER[c.id] && TERRITOIRES[ev.nom]) voix.ouverture(c.id, ev.nom, TERRITOIRES[ev.nom].nom); break;
      case 'choc': case 'bataille': S.choc(); break;
      case 'secret': S.felure(); break;
      case 'ko': S.explosion(true); break;
    }
  }
}

export const sonCine = (k) => ({ fissure: () => S.felure(), vide: () => S.brise(), secousse: () => S.explosion(true), flash: () => S.eclair(), bataille: () => S.choc(), bip: () => S.bip() }[k] || (() => {}))();

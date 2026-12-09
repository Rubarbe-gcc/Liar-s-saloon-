/**
 * SCEAU — l'ordinateur : un sorcier (il appuie sur les mêmes touches qu'un
 * joueur, image par image) et les boss (ils choisissent leur attaque).
 *
 * Tout passe par le hasard du combat (hasard(m)) : c'est déterministe, donc
 * jouable en ligne (les deux appareils font penser l'ordinateur pareil).
 */

import { T, hasard, dist2 } from './regles.js';
import { SORCIER } from './sorciers.js';
import { sortsDe, SECRETS } from './sorts.js';

/** Les touches des quatre sorts (même ordre que le moteur). */
const SLOTS = [T.E, T.F, T.I, T.M];
const KITS = new WeakMap();
const kit = (c) => { const s = SORCIER[c.id]; let k = KITS.get(s); if (!k) KITS.set(s, (k = sortsDe(s))); return k; };

/** Les trois niveaux : le temps de réaction (images), la chance de parer, d'esquiver, de briser un sort, de réussir une Fêlure… */
export const NIVEAUX = [
  // tape : chance par image d'appuyer au Choc (≈ 3, 5 et 7 appuis par seconde) ; pousse : chance de pousser son Territoire en bataille.
  { nom: 'Facile', reaction: 36, parade: 0.03, esquive: 0.08, interrompre: 0.06, felure: 0.02, sorts: 0.18, choc: 0.1, tape: 0.05, pousse: 0.018, reflexion: 24 },
  { nom: 'Normal', reaction: 22, parade: 0.14, esquive: 0.22, interrompre: 0.22, felure: 0.08, sorts: 0.38, choc: 0.16, tape: 0.08, pousse: 0.035, reflexion: 15 },
  { nom: 'Difficile', reaction: 13, parade: 0.34, esquive: 0.42, interrompre: 0.55, felure: 0.22, sorts: 0.62, choc: 0.24, tape: 0.12, pousse: 0.06, reflexion: 10 },
];

/** Les touches de l'ordinateur pour le sorcier c, cette image. */
export function decider(m, c) {
  const k = deciderBase(m, c);
  // Pendant la bataille de Territoires, il pousse le sien de temps en temps.
  const tr = m.territoire;
  if (tr && tr.phase === 'bataille' && c.pv > 0 && !(c.prec & T.U) && hasard(m) < (NIVEAUX[c.niveau ?? 1] || NIVEAUX[1]).pousse) return k | T.U;
  return k;
}

function deciderBase(m, c) {
  const N = NIVEAUX[c.niveau ?? 1] || NIVEAUX[1];
  const ia = c.ia;
  const tr = m.territoire;
  // Un appui (la touche n'était pas tenue à l'image d'avant).
  const presse = (bit) => ((c.prec & bit) ? 0 : bit);
  if (tr && tr.phase === 'choc') return hasard(m) < N.tape ? presse(T.J) : 0;
  if (tr && tr.phase === 'dome') return 0;
  if (m.phase !== 'combat' || c.pv <= 0) return 0;
  const a = c.action;
  if (a && a.k === 'signe') return 0;
  const o = m.c.length === 2 ? m.c[1 - c.e] : (() => {   // à plusieurs (Cinéma) : l'ennemi debout le plus proche
    let best = null, bd = Infinity;
    for (const x of m.c) { if ((x.camp ?? x.e) === (c.camp ?? c.e) || x.hors || x.renfort > 0) continue; const d = (x.x - c.x) ** 2 + (x.y - c.y) ** 2 + (x.pv > 0 ? 0 : 1e6); if (d < bd) { bd = d; best = x; } }
    return best || m.c[1 - (c.camp ?? c.e)];
  })();
  const s = SORCIER[c.id];
  const d = dist2(c.x, c.y, o.x, o.y);
  let k = 0;
  const sorts = kit(c);
  if (a && a.k === 'charge' && a.t < ia.feuT) k |= SLOTS[a.slot];
  if (a && a.k === 'bouclier' && a.t < ia.boucT) k |= T.B;

  // Le déplacement : la bonne distance, et tourner autour.
  if (--ia.t <= 0) {
    ia.t = 50 + Math.floor(hasard(m) * 90);
    ia.strafe = hasard(m) < 0.5 ? 1 : -1;
    if (hasard(m) < 0.15) ia.saut = 1;
  }
  const ideal = s.ia.distance;
  if (d > ideal + 2) k |= T.h;
  else if (d < ideal - 1.5) k |= T.b;
  k |= ia.strafe > 0 ? T.d : T.g;
  if (ia.saut) { k |= presse(T.J); ia.saut = 0; }

  // 1) Un projectile arrive : parer (au dernier moment), esquiver, ou rien.
  for (const p of m.proj) {
    if (p.e === c.e) continue;
    const dx = c.x - p.x, dy = c.y - p.y, dz = c.z + 1 - p.z;
    const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const vr = (p.vx * dx + p.vy * dy + p.vz * dz) / L;
    if (vr <= 1) continue;
    const tti = ((L - c.r - p.r) / vr) * 60;
    if (ia.vu !== p.id && tti < N.reaction + 12) {
      ia.vu = p.id;
      const r = hasard(m);
      ia.plan = r < N.parade && c.rec.bouclier <= 0 ? 'parade' : r < N.parade + N.esquive && c.dash >= 1 ? 'dash' : 'rien';
    }
    if (ia.vu === p.id) {
      if (ia.plan === 'parade' && tti <= 6 && (!a || a.k !== 'bouclier')) { ia.boucT = 16; ia.plan = 'rien'; return presse(T.B); }
      if (ia.plan === 'dash' && tti <= N.reaction) { ia.plan = 'rien'; return presse(T.D) | (ia.strafe > 0 ? T.d : T.g); }
    }
    break;
  }

  // 2) L'autre prépare un sort (boule de feu, signe du Territoire) : l'éclair le brise.
  // (un rayon, ou à défaut un projectile rapide).
  const vif = sorts.findIndex((sp, i) => c.rec['s' + i] <= 0 && !sp.charge && (sp.genre === 'rayon' || (sp.genre === 'projectile' && sp.v >= 24 && d < 14)));
  if (o.action && (o.action.k === 'charge' || o.action.k === 'signe') && vif >= 0 && o.action.t >= N.reaction >> 1) {
    const cle = m.tj - o.action.t;
    if (ia.vuAction !== cle) {
      ia.vuAction = cle;
      if (hasard(m) < N.interrompre * (o.action.k === 'signe' ? 1 : 0.6) * (sorts[vif].genre === 'rayon' ? 1 : 0.7)) return presse(SLOTS[vif]) | (k & 15);
    }
  }

  // 3) L'ulti, jauge pleine : de préférence quand l'autre est sonné ou dans son propre Territoire (coup sûr), pas trop loin.
  if (c.ulti >= 100 && c.etourdi <= 0 && d < 14 && SECRETS[c.id]) {
    const sur = o.etourdi > 0 || (tr && tr.e === c.e && tr.phase === 'actif' && tr.t > 40);
    if (sur || hasard(m) < 0.025) return presse(T.R);
  }

  // 3 bis) Le Territoire, jauge pleine (ou pour répondre à celui de l'autre : le Choc).
  if (c.jauge >= 100 && c.etourdi <= 0) {
    if (!tr && d < 16) return presse(T.U);
    if (tr && tr.e !== c.e && hasard(m) < 0.03 + N.interrompre * 0.05) return presse(T.U);
  }

  // 4) Au corps à corps : frapper, et parfois relancer pile au bon moment (la Fêlure).
  if (d < 2.4 + o.r) {
    if (d > 1.5 + o.r) k = (k & ~T.b) | T.h;
    if (!a) { if (hasard(m) < 0.25) k |= presse(T.A); }
    else if (a.k === 'frappe' && !c.suite) {
      const cle = m.tj - a.t;
      if (ia.coup !== cle) {
        ia.coup = cle;
        const r = hasard(m);
        ia.quand = r < N.felure ? a.impact - 1 : r < 0.75 ? 2 + Math.floor(hasard(m) * 4) : -1;
      }
      if (a.t === ia.quand) k |= presse(T.A);
    }
  }

  // Isaure relance (Sort 1) ce qui tourne autour d'elle dès qu'elle a les mains libres.
  if (c.orbite && !a && c.orbite.t < 280 && (m.tj + c.e) % N.reflexion === 0) return k | presse(SLOTS[0]);
  // La garde (Bastien) : l'autre arme une frappe tout près.
  const garde = sorts.findIndex((sp, i) => sp.genre === 'garde' && c.rec['s' + i] <= 0);
  if (garde >= 0 && !a && o.action && o.action.k === 'frappe' && o.action.t < o.action.impact - 2 && d < 3 && hasard(m) < N.parade * 0.4) return presse(SLOTS[garde]);
  // 5) Ses sorts à lui, de temps en temps, selon la distance.
  if (!a && (m.tj + c.e * 3) % N.reflexion === 0 && hasard(m) < N.sorts) {
    const choix = [];
    sorts.forEach((sp, i) => { if (c.rec['s' + i] <= 0 && sp.ia.poids > 0 && d >= sp.ia.dMin && d <= sp.ia.dMax) choix.push([i, sp.ia.poids]); });
    let total = 0;
    for (const [, p] of choix) total += p;
    let r = hasard(m) * total;
    for (const [i, p] of choix) {
      r -= p;
      if (r <= 0) {
        if (sorts[i].charge) ia.feuT = 20 + Math.floor(hasard(m) * 70);
        k |= presse(SLOTS[i]);
        break;
      }
    }
  }
  return k;
}

/** L'attaque suivante d'un boss (selon la distance et sa phase). */
export function deciderBoss(m, b, d) {
  const ph = b.phaseB;
  let opts;
  if (b.id === 'meduse') {
    // Nébuline : le fouet de près, les perles de loin ; la foudre et l'aspiration ensuite, le plongeon partout à la fin.
    opts = d < 5 ? [['fouet', 3], ['perles', 1]] : [['perles', 3], ['plonge', ph >= 2 ? 1.5 : 0.8]];
    if (ph >= 2) opts.push(['foudre', 2], ['aspire', d < 9 ? 1.6 : 0.6]);
    if (ph >= 3) opts.push(['plonge', 1.2], ['foudre', 1]);
  } else {
    opts = d < 5.5 ? [['poing', 3], ['onde', 2]] : [['rocher', 3], ['onde', 2]];
    if (d >= 5.5 && ph >= 2) opts.push(['pluie', 2]);
    if (d >= 5.5 && ph >= 3) opts.push(['charge', 2.5]);
  }
  const liste = opts.filter(([k]) => k !== b.derniere || opts.length === 1);
  let total = 0;
  for (const [, p] of liste) total += p;
  let r = hasard(m) * total;
  for (const [k, p] of liste) { r -= p; if (r <= 0) { b.derniere = k; return k; } }
  b.derniere = liste[0][0];
  return b.derniere;
}

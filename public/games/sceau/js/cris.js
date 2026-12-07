/**
 * SCEAU — les cris des sorciers (voix enregistrées, comme dans un animé) :
 * élan des coups, gros cris (Fêlure, signe, technique secrète), douleur, K.O., saut.
 * Trois voix (packs gratuits, voir sons/cris/credits.txt) : a et b (hommes), f (femmes),
 * accordées à chaque sorcier par la hauteur de son profil (voix.js).
 */

import * as S from './sons.js';
import { PROFILS } from './voix.js';

const NOMBRE = {
  a: { attaque: 10, fort: 5, mal: 9, ko: 3, saut: 6, ext: 'wav' },
  b: { attaque: 12, fort: 8, mal: 12, ko: 6, saut: 5, ext: 'mp3' },
  f: { attaque: 5, fort: 2, mal: 3, ko: 0, saut: 4, ext: 'wav' },
};
const URL_CRIS = new URL('../sons/cris/', import.meta.url);
const tampons = {};          // tampons[voix][famille] = [AudioBuffer…]
const enCours = {};
const dernier = [0, 0];      // le dernier cri de chaque combattant (secondes)
const HOMMES = Object.keys(PROFILS).filter((id) => !PROFILS[id].f);

function voixDe(id) {
  const p = PROFILS[id];
  if (!p) return null;
  const v = p.f ? 'f' : HOMMES.indexOf(id) % 2 ? 'b' : 'a';
  // Plus haut = un peu plus aigu, sans tomber dans la voix de souris.
  const vitesse = Math.max(0.84, Math.min(1.14, 1 + (p.hauteur - 1) * (p.f ? 0.3 : 0.22)));
  return { v, vitesse };
}

function charger(v) {
  const ctx = S.contexte();
  if (!ctx || enCours[v]) return;
  enCours[v] = true;
  tampons[v] = {};
  const n = NOMBRE[v];
  for (const k of ['attaque', 'fort', 'mal', 'ko', 'saut']) {
    tampons[v][k] = [];
    for (let i = 1; i <= n[k]; i++) {
      fetch(new URL(`${v}/${k}${i}.${n.ext}`, URL_CRIS))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
        .then((b) => ctx.decodeAudioData(b))
        .then((buf) => tampons[v][k].push(buf))
        .catch(() => {});
    }
  }
}

/** À l'entrée en scène : charge les voix des combattants. */
export function precharger(ids) {
  for (const id of ids) { const d = voixDe(id); if (d) charger(d.v); }
}

/** Un cri du combattant `e` (0 ou 1), sorcier `id`, famille k. */
export function crier(e, id, k, { chance = 1, v = 0.55 } = {}) {
  if (!S.estActif() || Math.random() > chance) return;
  const d = voixDe(id);
  const ctx = S.contexte();
  if (!d || !ctx) return;
  if (!tampons[d.v]) { charger(d.v); return; }
  let liste = tampons[d.v][k];
  if (!liste?.length) liste = k === 'ko' ? tampons[d.v].mal : k === 'fort' ? tampons[d.v].attaque : null;
  if (!liste?.length) return;
  const t = ctx.currentTime;
  const prioritaire = k === 'ko' || k === 'fort';
  if (!prioritaire && t - (dernier[e] || 0) < 0.32) return;
  dernier[e] = t;
  const buf = liste[Math.floor(Math.random() * liste.length)];
  S.tampon(buf, { v: k === 'fort' || k === 'ko' ? v * 1.25 : v, vitesse: d.vitesse * (0.97 + Math.random() * 0.06), pan: e ? 0.25 : -0.25 });
}

/** Les cris d'une liste d'événements du combat (vrais combats et Cinéma). */
export function crisDe(evs, m) {
  for (const ev of evs) {
    const id = (j) => m.c[j]?.kind === 'boss' ? null : m.c[j]?.id;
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

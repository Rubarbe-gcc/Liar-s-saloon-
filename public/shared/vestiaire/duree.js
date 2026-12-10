/**
 * VESTIAIRE — la durée d'un épisode (en secondes), calculée comme la joue le lecteur
 * (games/grand-ecran/vestiaire/lecteur.js) : texte qui s'écrit puis temps de lecture, actions, vrai jeu, classements…
 * Sans les génériques. Sert à étoffer les épisodes (etoffer.js) et aux tests (10 à 15 minutes).
 */
import { choregraphie } from './chore.js';
import { CLUBS } from './clubs.js';
import { equipesDuMatch } from './clubs.js';

/** Une case : le texte s'écrit (1,4 lettre toutes les 22 ms), puis 1,1 s + 42 ms par lettre. */
export function dureeCase(c) {
  const [, , texte = '', opts = ''] = c;
  if (opts.includes('sfx')) return 1.1;
  const n = /^\(.*\)$/.test(texte) ? texte.length - 2 : texte.length;
  return 1.1 + n * 0.042 + (n / 1.4) * 0.022;
}

const effectifs = (sc) => sc.effectifs || equipesDuMatch(sc.match ? sc : { ...sc, match: 'entrainement' }).map((k) => CLUBS[k].joueurs.map((j) => j.cle));

/** La durée d'un plan dans sa scène. */
export function dureePlan(p, sc) {
  if (Array.isArray(p)) return dureeCase(p);
  if (p.classement) return 1.2 + p.classement.reduce((t, l) => t + (l[3] === 'out' ? 0.65 : 0.26), 0) + 2.6;
  if (p.carton) return 2.1;
  if ('flow' in p) return p.flow ? 1.7 : 0;
  if (p.sifflet) return p.sifflet === 3 ? 1.4 : 0.5;
  if (p.titre) return 1.8;
  let t = 0;
  if (p.jeu) t += p.jeu;
  if (p.a) {
    const ch = choregraphie(p, effectifs(sc));
    t += ch.duree + 0.25;
    if (p.vision) t += 0.9 + p.vision.reduce((s, x) => s + 0.9 + x.length * 0.045, 0);
    if (p.repliques) t += p.repliques.reduce((s, c) => s + dureeCase(c), 0);
  }
  return t;
}

export function dureeScene(sc) {
  let t = sc.match ? 0.3 : sc.lieu === 'terrain' ? 2.3 : 0;
  for (const p of sc.plans) t += dureePlan(p, sc);
  return t;
}

export const dureeEpisode = (e) => e.scenes.reduce((t, sc) => t + dureeScene(sc), 0);

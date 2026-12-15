/**
 * FIL DE LAME — le montage : un épisode écrit (des scènes) devient une suite de plans, chacun avec sa durée.
 * Le lecteur joue ces plans ; les tests vérifient les durées.
 *
 * Une scène : { lieu, moment (jour, aube, crepuscule, nuit), meteo? (pluie, neige, brume, braises), musique? (combat, triste), plans: [...] }.
 * Ce qu'on écrit dans `plans` :
 *   [qui, expression, texte, options]   une réplique ; qui = '' : le narrateur ; texte entre parenthèses : une pensée.
 *                                        options (mots) : gros, yeux (cadrage), choc (éclair), tremble, vitesse, ombre, souvenir, noir.
 *   { carton: [ligne, ligne] }           un carton noir.
 *   { titre: 'Deux ans plus tard' }      un titre sur l'image.
 *   { degaine: cle }                     la lame sort du fourreau, la corde s'allume.
 *   { tech: cle, f: forme, cible, issue, cri? }   une technique (ou un pouvoir de Défait) : charge, nom, frappe, impact, issue.
 *                                        issue : touche, pare, esquive, coupe, rate.
 *   { choc: [a, b] }                     les lames se croisent.
 *   { course: cle | [cles] }             on fonce.
 *   { pose: cle, p: pose, texte? }       un plan en pied (silhouette.js), avec une réplique possible.
 *   { duel: [a, b], tours: n, issue: a | b | 'nul' }   un échange réglé tout seul (le hasard de l'épisode, toujours le même).
 *   { fin: cle, mode: coupe | rendu | fuite, dit? }    un Défait tombe en fils, est renoué, ou s'enfuit.
 *   { chute: cle }                       quelqu'un tombe.
 *
 * montage(ep, { film }) → [{ k, s (scène), d (secondes), ... }].
 */

import { PERSOS, attaquesDe } from './monde.js';

export const DUREES = { etabli: 3.2, carton: 3.6, titre: 3, degaine: 1.8, charge: 1.4, nom: 1.9, frappe: 1.1, impact: 0.5, issue: 1.4, choc: 1.6, course: 1.7, pose: 2.4, chute: 1.5, fuite: 2.4, coupe: 3.4, rendu: 6, generique: 46, titreEp: 4.2, fin: 32, apercu: 6, eyecatch: 3.5, precedent: 2.4 };

/** La durée d'une réplique (sans voix enregistrée) : le temps de la lire. */
export const dureeLigne = (texte) => Math.max(2.8, 1.8 + 0.062 * String(texte).length);

function hasard(graine) {
  let h = graine >>> 0 || 1;
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

/** Une technique en plans : la charge, le nom crié, la frappe, l'impact, l'issue. */
function technique(o, s, out) {
  const att = attaquesDe(o.tech), a = att[Math.max(0, Math.min(att.length - 1, (o.f || 1) - 1))] || { nom: '', effet: 'encre' };
  if (o.cri) out.push({ k: 'ligne', s, d: dureeLigne(o.cri), qui: o.tech, ex: 'cri', texte: o.cri, opts: 'gros' });
  const f = o.f || 1, noeud = a.noeud;   // f et noeud : le geste de la forme (gestes.js)
  out.push({ k: 'charge', s, d: DUREES.charge, qui: o.tech, f, effet: a.effet, noeud });
  out.push({ k: 'nom', s, d: DUREES.nom, qui: o.tech, f, effet: a.effet, noeud });
  out.push({ k: 'frappe', s, d: DUREES.frappe, qui: o.tech, f, cible: o.cible, effet: a.effet, noeud });
  if (o.issue !== 'rate' && o.issue !== 'esquive') out.push({ k: 'impact', s, d: DUREES.impact, qui: o.cible, par: o.tech, f, effet: a.effet, noeud });
  out.push({ k: 'issue', s, d: DUREES.issue, qui: o.cible, par: o.tech, f, issue: o.issue || 'touche', effet: a.effet, noeud });
}

/** Un duel réglé : des échanges qui alternent, la dernière frappe du vainqueur porte. */
function duel(o, s, out, r) {
  const [a, b] = o.duel, n = o.tours || 3;
  out.push({ k: 'course', s, d: DUREES.course, qui: [a, b] });
  const formes = { [a]: 0, [b]: 0 };
  for (let i = 0; i < n; i++) {
    const att = i % 2 === 0 ? a : b, def = att === a ? b : a;
    const nb = attaquesDe(att).length || 1;
    formes[att] = (formes[att] % nb) + 1;
    const dernier = i === n - 1;
    if (!dernier && r() < 0.3) { out.push({ k: 'choc', s, d: DUREES.choc, qui: [att, def] }); continue; }
    const issue = dernier ? (o.issue === att ? 'touche' : o.issue === 'nul' ? 'pare' : 'esquive') : r() < 0.5 ? 'pare' : 'esquive';
    technique({ tech: att, f: formes[att], cible: def, issue }, s, out);
  }
  // Si le vainqueur n'a pas frappé en dernier, il conclut.
  const dernierAtt = (n - 1) % 2 === 0 ? a : b;
  if (o.issue && o.issue !== 'nul' && o.issue !== dernierAtt) technique({ tech: o.issue, f: Math.min(attaquesDe(o.issue).length, formes[o.issue] + 1) || 1, cible: o.issue === a ? b : a, issue: 'touche' }, s, out);
}

export function montage(ep, { film = false } = {}) {
  const out = [];
  const r = hasard((ep.id || 1) * 7919);
  const scenes = ep.scenes;
  // « Précédemment » : quelques répliques de l'épisode d'avant (serie.js les choisit).
  if (!film && ep.precedent?.length) {
    out.push({ k: 'titre', s: 0, d: DUREES.precedent, texte: 'Précédemment…', noir: true });
    for (const r of ep.precedent) out.push({ k: 'ligne', s: 0, d: dureeLigne(r.texte), qui: r.qui, ex: r.ex, texte: r.texte, opts: 'souvenir', lieu: r.lieu, moment: r.moment });
  }
  const milieu = Math.max(2, Math.floor(scenes.length / 2));
  scenes.forEach((sc, s) => {
    // La coupure du milieu (l'« eyecatch » des animés).
    if (s === milieu && !film) { out.push({ k: 'eyecatch', s, d: DUREES.eyecatch, n: 0 }); out.push({ k: 'eyecatch', s, d: DUREES.eyecatch, n: 1 }); }
    // Le générique de début arrive après la première scène (comme dans les séries), puis le titre de l'épisode.
    if (s === 1 && !film) { out.push({ k: 'generique', s, d: DUREES.generique }); out.push({ k: 'titreEp', s, d: DUREES.titreEp }); }
    if (s === 0 && film) out.push({ k: 'titreEp', s, d: DUREES.titreEp + 2 });
    if (!sc.sansPlan) out.push({ k: 'etabli', s, d: DUREES.etabli, lieu: sc.lieu });
    for (const p of sc.plans) {
      if (Array.isArray(p)) { out.push({ k: 'ligne', s, d: dureeLigne(p[2]), qui: p[0], ex: p[1] || 'neutre', texte: p[2], opts: p[3] || '' }); continue; }
      if (p.carton) out.push({ k: 'carton', s, d: DUREES.carton, lignes: p.carton });
      else if (p.titre) out.push({ k: 'titre', s, d: DUREES.titre, texte: p.titre });
      else if (p.degaine) out.push({ k: 'degaine', s, d: DUREES.degaine, qui: p.degaine });
      else if (p.tech) technique(p, s, out);
      else if (p.choc) out.push({ k: 'choc', s, d: DUREES.choc, qui: p.choc });
      else if (p.course) out.push({ k: 'course', s, d: DUREES.course, qui: [].concat(p.course) });
      else if (p.pose) out.push({ k: 'pose', s, d: p.texte ? dureeLigne(p.texte) : DUREES.pose, qui: p.pose, p: p.p || 'garde', texte: p.texte || '' });
      else if (p.duel) duel(p, s, out, r);
      else if (p.fin) {
        if (p.dit) out.push({ k: 'ligne', s, d: dureeLigne(p.dit), qui: p.fin, ex: p.mode === 'rendu' ? 'larmes' : 'triste', texte: p.dit, opts: 'gros' });
        out.push({ k: 'fin', s, d: DUREES[p.mode || 'coupe'] || DUREES.coupe, qui: p.fin, mode: p.mode || 'coupe' });
      } else if (p.chute) out.push({ k: 'chute', s, d: DUREES.chute, qui: p.chute });
    }
  });
  if (!film) { out.push({ k: 'fin', s: scenes.length - 1, d: DUREES.fin, generiqueFin: true }); }
  else out.push({ k: 'fin', s: scenes.length - 1, d: DUREES.fin + 20, generiqueFin: true });
  return out.map((p) => ({ ...p, k: p.generiqueFin ? 'generiqueFin' : p.k }));
}

/** La durée totale d'un montage, en secondes. */
export const dureeTotale = (plans) => plans.reduce((t, p) => t + p.d, 0);

/** Les personnages qui parlent ou agissent dans un épisode (pour les tests et les génériques). */
export function presents(ep) {
  const c = new Set();
  for (const sc of ep.scenes) for (const p of sc.plans) {
    if (Array.isArray(p)) { if (p[0]) c.add(p[0]); continue; }
    for (const k of ['degaine', 'tech', 'cible', 'pose', 'fin', 'chute']) if (typeof p[k] === 'string') c.add(p[k]);
    for (const k of ['choc', 'course', 'duel']) if (p[k]) [].concat(p[k]).forEach((x) => c.add(x));
  }
  return [...c].filter((x) => PERSOS[x]);
}

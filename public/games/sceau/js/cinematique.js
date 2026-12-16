/**
 * SCEAU — les cinématiques du Cinéma. On rejoue les scènes de shared/sceau/cinema.js avec la vraie
 * scène 3D du combat : les sorciers sont des « pantins » (pose imposée, yeux blancs des vidés, cachés),
 * la caméra suit des plans (visage, contre-plongée, travelling…), le texte s'écrit en bas, entre deux bandes noires.
 * jouerScenes(scenes, { titre, vide, qualite, sonner, fini }) : fini() à la fin ou quand on passe.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { creerCombat, camp } from '../../../shared/sceau/combat.js';
import { arbitre, debutFinale, distribuer, renforcer, SBIRES } from '../../../shared/sceau/cinema.js';
import { definirHeros, nouveauProfil } from '../../../shared/sceau/voyage.js';
import { SORCIER, BOSS } from '../../../shared/sceau/sorciers.js';
import { creerScene } from './scene3d.js';
import { creerManga } from './manga.js';
import * as voixCine from './voix-cine.js';
import { crier } from './cris.js';
import * as musique from './musique.js';
import { videoDuPlan } from '../../../shared/sceau/videos.js';

// Les vidéos d'IA des combats (shared/sceau/videos.js) : games/sceau/videos/<nom>.mp4, listées dans videos/liste.json.
const DOSSIER_VIDEOS = new URL('../videos/', import.meta.url);
let videosDispo = null, videosLues = null;
function lireVideos() {
  videosLues ||= fetch(new URL('liste.json', DOSSIER_VIDEOS)).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    .then((l) => { videosDispo = new Map((Array.isArray(l) ? l : []).map((f) => [f.replace(/\.(mp4|webm)$/i, ''), f])); });
  return videosLues;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lisse = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Le nom de celui qui parle : le prénom du sorcier, ou celui du boss. */
const prenomDe = (c) => (c.nomCine || (c.kind === 'boss' ? BOSS[c.id].nom : SORCIER[c.id].nom.split(' ')[0]));
const couleurDe = (c) => (c.kind === 'boss' ? BOSS[c.id].couleurs.rune : SORCIER[c.id].couleurs.accent);

export function jouerScenes(scenes, { titre = null, vide = false, arene = 'cirque', qualite = 'haute', sonner = () => {}, bruits = () => {}, restaurer = () => {}, progres = null, depart = 0, fini = () => {} } = {}) {
  const el = document.createElement('div');
  el.className = 'cine-h';
  el.innerHTML = `<div class="cine-scene"></div><div class="cine-bande haut"></div><div class="cine-bande bas"></div>
    <div class="cine-titre cache"><small></small><b></b></div><div class="cine-credits cache"></div>
    <div class="cine-texte cache"><span class="qui"></span><p></p><i class="suite">▼</i></div>
    <div class="cine-nav${progres ? '' : ' cache'}"><button class="cn-b cn-prec" type="button" title="Scène précédente (←)">⏮</button><div class="cine-prog"><s></s><span class="cn-bulle cache"></span></div><button class="cn-b cn-suiv" type="button" title="Scène suivante (→)">⏭</button><span class="cn-num"></span></div>
    <button class="cine-passer" type="button">${progres ? 'Quitter ✕' : 'Passer ⏭'}</button><button class="cine-saut cache" type="button"></button><div class="cine-noir"></div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const hote = $('.cine-scene');

  let iScene = depart - 1, iPlan = 0, tp = 0, m = null, scene = null, plan = null, raf = 0, avant = performance.now(), fin = false;
  let voixP = null;   // la réplique enregistrée du plan (voix-cine.js)
  voixCine.preparer();
  // Le plan attend la fin de sa voix (au plus 2,5 s de chargement).
  const voixOk = () => !voixP || (voixP.pret ? !voixP.duree || performance.now() - voixP.debut > (voixP.duree + 0.35) * 1000 : performance.now() - voixP.depuis > 2500);
  let ecrit = 0, texteComplet = '', attente = 0, noir = 1, acc = 0, herosChange = false;
  // Le calque manga, l'arrêt sur image (gelT), le ralenti (ralT), les lignes qui tiennent tout un plan.
  let mg = null, gelT = 0, ralT = 0, dernierMot = -1, horloge = 0, lignesPlan = null, debutScene = 0;
  // L'arbitre du combat filmé (le vainqueur du scénario) et le temps écoulé depuis le K.O. du perdant (-1 : pas encore).
  let arb = null, koT = -1;
  // La vidéo d'IA du plan (s'il y en a une) : elle passe par-dessus la 3D, le combat l'attend.
  let video = null;
  // La liste arrive parfois après le début du premier plan : on le rattrape s'il vient de commencer.
  lireVideos().then(() => { const n = plan && !video && !fin && tp < 1.5 && videoDuPlan(plan); if (n && videosDispo.has(n)) montrerVideo(n); });
  function couperVideo() { if (!video) return; video.pause(); video.remove(); video = null; }
  function montrerVideo(nom) {
    const v = document.createElement('video');
    v.className = 'cine-video';
    v.src = new URL(videosDispo.get(nom), DOSSIER_VIDEOS).href;
    v.playsInline = true;
    v.onended = v.onerror = () => { if (video === v) couperVideo(); };
    hote.after(v);
    video = v;
    v.play().catch(() => { v.muted = true; v.play().catch(() => { if (video === v) couperVideo(); }); });
  }

  /* ---------------- Les plans d'animé ---------------- */
  // Des plans comme dans les animés d'action (techniques de mise en scène, rien de copié) :
  // yeux (très gros plan sur le regard), heros (contre-plongée au ras du sol), tourbillon (la caméra tourne vite autour),
  // travelling (elle court à côté), zenith (vue du dessus, qui tourne), vertigo (elle recule en zoomant : le monde se creuse),
  // crash (zoom brutal), affrontement (les deux face à face, caméra au sol, grand angle).
  // k : le plan, i : le personnage, u : l'avancée du plan (0 à 1), a0 : un angle de départ, vite : tourbillon rapide.
  function planAnime(k, i, u, P, mm, a0, vite = true) {
    if (!P[i]) i = 0;   // (à plusieurs, une cible hors du duo filmé : on revient au héros)
    const c = mm.c[i] || mm.c[0];
    const face = V(c.fx, 0, c.fy).normalize(), cote = V(-face.z, 0, face.x);
    const tete = P[i].clone().add(V(0, 1.55, 0)), yeux = tete.clone().add(V(0, 0.1, 0));
    const sens = a0 > 3.14 ? 1 : -1;
    switch (k) {
      case 'yeux': return { voulu: yeux.clone().addScaledVector(face, 0.8 - u * 0.15).addScaledVector(cote, 0.06), vise: yeux, fov: 22, colle: true };
      case 'heros': return { voulu: P[i].clone().addScaledVector(face, 2.6 - u * 0.7).addScaledVector(cote, 0.5 * sens).add(V(0, 0.12, 0)), vise: tete.clone().add(V(0, 0.45, 0)), fov: 58, roulis: 0.08 * sens };
      case 'tourbillon': { const a = a0 + u * (vite ? 5.6 : 1.6) * sens, rr = vite ? 3.1 : 3.6; return { voulu: P[i].clone().add(V(Math.cos(a) * rr, 0.9 + u * 0.9, Math.sin(a) * rr)), vise: P[i].clone().add(V(0, 1.25, 0)), fov: 52, colle: vite }; }
      case 'travelling': return { voulu: P[i].clone().addScaledVector(cote, 4.2 * sens).addScaledVector(face, 0.9).add(V(0, 1.3, 0)), vise: P[i].clone().addScaledVector(face, 1.3).add(V(0, 1.15, 0)), fov: 48, colle: true };
      case 'zenith': { const a = a0 + u * 0.5; return { voulu: P[i].clone().add(V(Math.cos(a) * 1.2, 4.4 - u * 0.8, Math.sin(a) * 1.2)), vise: P[i].clone().add(V(0, 0.4, 0)), fov: 48, roulis: u * 0.15 }; }
      case 'vertigo': { const d = 2.2 + u * 4.8; return { voulu: tete.clone().addScaledVector(face, d), vise: tete, fov: (2 * Math.atan(0.72 / d) * 180) / Math.PI, colle: true }; }
      case 'crash': return { voulu: tete.clone().addScaledVector(face, 3.6).addScaledVector(cote, 0.4), vise: tete, fov: 55 - 23 * clamp(u * 4, 0, 1), colle: true };
      case 'affrontement': {
        if (mm.c.length < 2) return null;
        const mil = P[0].clone().lerp(P[1], 0.5), ab = P[1].clone().sub(P[0]).setY(0).normalize(), c2 = V(-ab.z, 0, ab.x).multiplyScalar(sens);
        return { voulu: mil.clone().addScaledVector(c2, P[0].distanceTo(P[1]) * 0.55 + 3 - u * 0.8).add(V(0, 0.3, 0)), vise: mil.clone().add(V(0, 1.05, 0)), fov: 62 };
      }
    }
    return null;
  }

  /* ---------------- Le réalisateur des combats filmés ---------------- */
  // Il coupe toutes les 2,5 à 5 s entre des plans de cinéma ; un gros coup, une Fêlure ou un K.O. imposent un gros plan.
  // (Des plans où l'on voit les deux : qui frappe, et qui le prend.)
  // Et la grammaire des combats d'anime : contre-plongée, plan très large, caméra qui suit le coup, panoramique fouetté, plan penché.
  const PLANS_ACTION = ['suivi', 'suivi', 'cote', 'cote', 'epaule0', 'epaule1', 'orbite', 'plongee', 'affrontement', 'lointain', 'penche', 'contreplongee'];
  const dir = { k: 'suivi', t: 0, duree: 3, coupe: false, cible: 0, a0: 0, prio: 0, suite: null, duo: null };
  function couper(k, duree) { dir.k = k; dir.t = 0; dir.duree = duree; dir.coupe = true; dir.a0 = Math.random() * 6.28; dir.prio = 0; dir.duo = null; }
  /** Le plus proche ennemi debout de e (celui que vise son sort). */
  function cibleDe(e) {
    const c = m?.c[e]; if (!c) return -1;
    let t = -1, bd = Infinity;
    m.c.forEach((o, i) => { if (camp(o) === camp(c) || o.hors || o.renfort > 0 || o.pv <= 0) return; const d = (o.x - c.x) ** 2 + (o.y - c.y) ** 2; if (d < bd) { bd = d; t = i; } });
    return t;
  }
  /** Un plan sur deux sorciers précis : a (qui attaque, au premier plan) et b (qui le prend). */
  function filmerDuo(a, b, k, duree, prio = 2, suite = null) {
    if (b < 0 || !m?.c[a] || !m.c[b] || a === b) return;
    if (dir.t < dir.duree && prio < dir.prio) return;
    couper(k, duree); dir.prio = prio; dir.suite = suite; dir.cible = 1; dir.duo = { a, b };
  }
  /** Une suite de plans sur le duo a → b : [[plan, durée], …] (cible : 0 = a, 1 = b). */
  function sequence(a, b, liste, prio = 2) {
    const [[k, d, ci = 1], ...reste] = liste;
    const suite = reste.reduceRight((sv, [k2, d2, c2 = 1]) => ({ k: k2, duree: d2, cible: c2, prio, duo: { a, b }, suite: sv }), null);
    filmerDuo(a, b, k, d, prio, suite);
    if (dir.duo && dir.duo.a === a && dir.duo.b === b && dir.t === 0) dir.cible = ci;
  }
  // Les enchaînements d'un sort décrit par le narrateur : on voit qui le lance, le coup qui part, et sur qui il tombe.
  const SEQ_SORT = [
    [['contreplongee', 0.9, 0], ['suiveur', 1.6]],
    [['epaule0', 1.1], ['fouet', 1.3]],
    [['suiveur', 1.8], ['impact', 0.7]],
    [['yeux', 0.6, 0], ['face', 1.6]],
    [['fouet', 1.2], ['lointain', 1.4]],
  ];
  const filmerSort = (e) => { const b = cibleDe(e); if (b >= 0) sequence(e, b, SEQ_SORT[Math.floor(Math.random() * SEQ_SORT.length)]); };
  /** Un plan voulu par l'action (prio : un plan moins important n'en coupe pas un plus important), puis éventuellement un autre (suite). */
  function filmer(k, duree, cible, prio = 2, suite = null) {
    if (cible >= 2 && m?.c[cible]) cible = camp(m.c[cible]) === camp(m.c[0]) ? 0 : 1;   // à plusieurs : la caméra ne connaît que le héros et son adversaire du moment
    if (dir.t < dir.duree && prio < dir.prio) return;
    dir.cible = cible; couper(k, duree); dir.prio = prio; dir.suite = suite;
  }
  // Les plans serrés sur un seul (la cible doit être dans l'image, l'autre peut ne pas y être).
  const SEULS = new Set(['impact', 'yeux', 'crash', 'vertigo', 'heros', 'tourbillon', 'travelling', 'contre0', 'contre1']);
  function realisateur(mm, P) {
    const r = realisateur0(mm, P);
    regie.k = r ? dir.k : 'suivi';
    if (r) { r.jeu = true; if (r.seul === undefined && SEULS.has(dir.k)) r.seul = /d$/.test(dir.k) ? +dir.k.slice(-1) : dir.cible; }
    return r;
  }
  function realisateur0(mm, P) {
    const tr = mm.territoire;
    if (mm.c.length < 2 || (tr && (tr.phase === 'dome' || tr.phase === 'choc' || tr.phase === 'signe'))) return null;
    if (dir.t >= dir.duree && dir.suite) {
      const sv = dir.suite; dir.suite = null;
      if (sv.duo && m.c[sv.duo.a]?.pv > 0 && m.c[sv.duo.b]) { filmerDuo(sv.duo.a, sv.duo.b, sv.k, sv.duree, sv.prio ?? 2, sv.suite || null); dir.cible = sv.cible ?? 1; }
      else filmer(sv.k, sv.duree, sv.cible ?? dir.cible, sv.prio ?? 2);
    }
    if (dir.t >= dir.duree) { let k; do k = PLANS_ACTION[Math.floor(Math.random() * PLANS_ACTION.length)]; while (k === dir.k); couper(k, 2.6 + Math.random() * 2.6); }
    const vif = dir.coupe; dir.coupe = false;
    const mil = P[0].clone().lerp(P[1], 0.5), d = P[0].distanceTo(P[1]);
    const face = (i) => V(mm.c[i].fx, 0, mm.c[i].fy).normalize();
    const cote = (i) => { const f = face(i); return V(-f.z, 0, f.x); };
    const tete = (i) => P[i].clone().add(V(0, 1.5, 0));
    const u = clamp(dir.t / dir.duree, 0, 1);
    const k = dir.k, i = +k.slice(-1) || 0;
    if (k === 'cote') {
      const ab = P[1].clone().sub(P[0]).setY(0).normalize();
      const c2 = V(-ab.z, 0, ab.x).multiplyScalar(dir.a0 > 3.14 ? 1 : -1);
      return { voulu: mil.clone().addScaledVector(c2, d * 0.9 + 5.5 - u * 1.5).add(V(0, 1.8, 0)), vise: mil.clone().add(V(0, 1.1, 0)), fov: 44, vif };
    }
    if (k.startsWith('epaule')) {   // par-dessus l'épaule, dans l'axe des deux (et non du regard) : l'un ne cache jamais l'autre
      const ab = P[1].clone().sub(P[0]).setY(0).normalize(), ar = i === 0 ? ab.clone().negate() : ab, lat = V(-ab.z, 0, ab.x).multiplyScalar(dir.a0 > 3.14 ? 1 : -1);
      return { voulu: P[i].clone().addScaledVector(ar, 3.4).addScaledVector(lat, 1.6).add(V(0, 2.2, 0)), vise: P[1 - i].clone().add(V(0, 1.2, 0)).lerp(P[i].clone().add(V(0, 1.2, 0)), 0.25), fov: 50, vif };
    }
    if (k.startsWith('contre')) return { voulu: P[i].clone().addScaledVector(face(i), 3.4 - u).addScaledVector(cote(i), 1.2).add(V(0, 0.25, 0)), vise: tete(i).add(V(0, 0.5, 0)), fov: 50, vif, roulis: (i ? -1 : 1) * 0.12 };
    if (k === 'orbite') { const a = dir.a0 + dir.t * 0.45, r = d * 0.6 + 6.5; return { voulu: mil.clone().add(V(Math.cos(a) * r, 3.2, Math.sin(a) * r)), vise: mil.clone().add(V(0, 1.1, 0)), fov: 46, vif }; }
    if (k === 'plongee') { const ab = P[1].clone().sub(P[0]).setY(0).normalize(), c2 = V(-ab.z, 0, ab.x).multiplyScalar(dir.a0 > 3.14 ? 1 : -1); return { voulu: mil.clone().addScaledVector(c2, d * 0.7 + 8).add(V(0, d * 0.4 + 6.5 - u * 1.5, 0)), vise: mil.clone().add(V(0, 0.8, 0)), fov: 48, vif }; }   // (de biais, jamais à la verticale : on voit les deux)
    if (k === 'affrontement') return { ...planAnime(k, 0, u, P, mm, dir.a0), vif };
    {
      const ab = P[1].clone().sub(P[0]).setY(0), L = ab.length() || 1; ab.divideScalar(L);
      const lat = V(-ab.z, 0, ab.x).multiplyScalar(dir.a0 > 3.14 ? 1 : -1), e3 = (x) => 1 - (1 - x) ** 3;
      // Contre-plongée : la caméra au ras du sol devant celui qui attaque, il domine l'image ; l'autre, petit, au fond.
      if (k === 'contreplongee') { const j = dir.cible === 1 ? 1 : 0, f = j ? ab.clone().negate() : ab; return { voulu: P[j].clone().addScaledVector(f, 3.2).addScaledVector(lat, 1.1).add(V(0, 0.15, 0)), vise: tete(j).add(V(0, 0.35 - u * 0.2, 0)), fov: 62, vif, roulis: 0.14 * (dir.a0 > 3.14 ? 1 : -1) }; }
      // La caméra suit le coup : elle file à côté, de celui qui le lance jusqu'à celui qui le prend.
      if (k === 'suiveur') { const p = P[0].clone().lerp(P[1], e3(u) * 0.5); return { voulu: p.clone().addScaledVector(lat, L * 0.55 + 3.6).add(V(0, 1.4, 0)), vise: P[0].clone().lerp(P[1], 0.35 + e3(u) * 0.3).add(V(0, 1.1, 0)), fov: 54, vif, colle: true }; }
      // Panoramique fouetté : on regarde celui qui frappe, puis la caméra pivote d'un coup vers celui qui le prend.
      if (k === 'fouet') { const w = clamp((u - 0.25) / 0.18, 0, 1), s3 = w * w * (3 - 2 * w); return { voulu: mil.clone().addScaledVector(lat, L * 0.6 + 4.5).add(V(0, 1.5, 0)), vise: tete(0).lerp(tete(1), 0.2 + s3 * 0.6), fov: 44, vif, colle: true, seul: s3 < 0.5 ? 0 : 1 }; }
      // Face à face : celui qui le prend voit arriver l'attaque droit sur lui (la caméra derrière lui, serrée sur l'autre).
      if (k === 'face') return { voulu: P[1].clone().addScaledVector(ab, 3.6).addScaledVector(lat, 1.9).add(V(0, 2.3, 0)), vise: P[0].clone().lerp(P[1], 0.3).add(V(0, 1.3, 0)), fov: 46 - u * 8, vif, colle: true };
      // Plan très large : les deux, minuscules, dans le décor.
      if (k === 'lointain') return { voulu: mil.clone().addScaledVector(lat, L * 1.3 + 15 - u * 2).add(V(0, 5, 0)), vise: mil.clone().add(V(0, 1, 0)), fov: 34, vif };
      // « suivi » : de trois quarts arrière, les deux bien séparés (la caméra du jeu, derrière l'un, cachait l'autre).
      if (k === 'suivi') return { voulu: P[0].clone().addScaledVector(ab, -4.6).addScaledVector(lat, 3 + L * 0.3).add(V(0, 2.8, 0)), vise: mil.clone().add(V(0, 1, 0)), fov: 52, vif };
      // Plan penché : les deux de côté, l'image inclinée, la tension monte.
      if (k === 'penche') return { voulu: mil.clone().addScaledVector(lat, L * 0.7 + 4.2).add(V(0, 0.6, 0)), vise: mil.clone().add(V(0, 1.3, 0)), fov: 50, vif, roulis: 0.32 * (dir.a0 > 3.14 ? 1 : -1) };
    }
    { const pa = planAnime(k, dir.cible, u, P, mm, dir.a0); if (pa) return { ...pa, vif }; }
    if (k === 'impact') { const c = P[dir.cible] ? dir.cible : 1; return { voulu: tete(c).addScaledVector(cote(c), 2.3).addScaledVector(face(c), 1.6).add(V(0, 0.1, 0)), vise: tete(c).add(V(0, -0.2, 0)), fov: 36 - u * 6, vif, roulis: 0.2 }; }
    return null;   // « suivi » : la caméra du jeu
  }
  const grosPlan = (e, duree, suite = null) => filmer('impact', duree, e, 3, suite);

  /** Les effets manga d'un combat filmé : arrêts sur image, ralentis, lignes, onomatopées, gros plans. */
  function mangaEvs(evs) {
    if (!mg) return;
    const cc = (e) => couleurDe(m.c[e] || m.c[0]);
    const mot = (k, ev, o = {}) => {
      if (horloge - dernierMot < 0.35 && !o.force) return;
      dernierMot = horloge;
      const c = m.c[ev.joueur ?? 0] || m.c[0];
      mg.onomatoSur(k, ev.x ?? c.x, ev.y ?? c.y, ev.z ?? 1.4, o);
    };
    for (const ev of evs) {
      switch (ev.type) {
        case 'touche':
          if (ev.dg >= 14 || ev.visuel === 'felure') {
            gelT = Math.max(gelT, 0.11); mg.impact(3); scene.secouer(0.7);
            mg.lignesSur(ev.x, ev.y, ev.z, 1, { couleur: cc(ev.src) });
            mot('fort', ev, { couleur: cc(ev.src), taille: 1.2 });
            if (dir.k !== 'impact' && Math.random() < 0.5) sequence(ev.src, ev.joueur, Math.random() < 0.5 ? [['face', 0.45], ['impact', 0.8]] : [['epaule0', 0.6], ['fouet', 0.9]]);
          } else if (ev.dg >= 7) {
            gelT = Math.max(gelT, 0.05); scene.secouer(0.3);
            mg.lignesSur(ev.x, ev.y, ev.z, 0.55, { couleur: cc(ev.src) });
            if (Math.random() < 0.55) mot('coup', ev, { couleur: cc(ev.src) });
          } else if (Math.random() < 0.25) mg.lignesSur(ev.x, ev.y, ev.z, 0.3, { couleur: cc(ev.src) });
          break;
        case 'felure':
          if (Math.random() < 0.5) { filmer('crash', 0.5, ev.joueur, 3, { k: 'impact', duree: 1.2, cible: 1 - ev.joueur, prio: 3 }); gelT = Math.max(gelT, 0.22); ralT = Math.max(ralT, 1.2); mg.impact(4); mg.trame(1); break; }
          gelT = Math.max(gelT, 0.22); ralT = Math.max(ralT, 1.2); mg.impact(4); mg.trame(1);
          mg.lignesSur(ev.x, ev.y, ev.z, 1.2, { noir: true });
          mot('felure', ev, { couleur: cc(ev.joueur), taille: 1.4, force: true });
          grosPlan(1 - ev.joueur, 1.4);
          break;
        case 'ko':
          gelT = Math.max(gelT, 0.25); ralT = Math.max(ralT, 2.2); mg.impact(5); mg.trame(1.4); scene.secouer(1);
          mg.lignesSur(ev.x, ev.y, 1, 1.2, { noir: true });
          mot('ko', ev, { couleur: cc(ev.src), taille: 1.7, force: true });
          // Une chute (il se relèvera) : gros plan, puis vue du dessus. Le K.O. final : la même chose, plus longue.
          grosPlan(ev.joueur, ev.chute ? 0.9 : 1.3, { k: 'cote', duree: ev.chute ? 1.6 : 2.8, cible: ev.joueur, prio: 3 });
          break;
        case 'releve': filmer('heros', 2, ev.joueur, 2); break;
        case 'sceau-brise': filmer('vertigo', 1.6, ev.joueur, 2); break;
        case 'ruee': case 'dash': if (Math.random() < (ev.type === 'ruee' ? 0.6 : 0.2)) filmer('travelling', 1.3, ev.joueur, 1); break;
        case 'secret':
          ralT = Math.max(ralT, 1.6); mg.impact(4); mg.trame(1.2);
          mg.lignesSur(ev.x, ev.y, 1.4, 1.2, { couleur: cc(ev.joueur) });
          dernierMot = horloge; mg.onomato(`✦ ${String(ev.texte || '').toUpperCase()} ✦`, undefined, undefined, { couleur: cc(ev.joueur), taille: 0.7 });
          { const b = cibleDe(ev.joueur); if (b >= 0) sequence(ev.joueur, b, [['yeux', 0.5, 0], ['contreplongee', 0.7, 0], ['tourbillon', 1.1, 0], ['suiveur', 1.2], ['impact', 1]], 3); else filmer('tourbillon', 1.7, ev.joueur, 3); }
          break;
        case 'rafale': {   // l'échange de coups : plan large, on tourne autour d'eux, face à face, plan penché, puis le gros coup
          sequence(ev.joueur, ev.cible, [['lointain', 0.6], ['orbite', 1.3], ['face', 0.6], ['penche', 0.9], ['suiveur', 0.9], ['impact', 0.7]], 2);
          mg.lignes(0.9, 0.5, 0.45, { noir: true }); dernierMot = horloge;
          const p = scene.ecranDe(ev.x, ev.y, 1.4); mg.onomato('TA-TA-TA-TA !', p.devant ? p.x : undefined, p.devant ? p.y : undefined, { taille: 0.8 });
          break;
        }
        case 'signe': mg.trame(0.8); mg.lignes(0.7, 0.5, 0.45, { couleur: cc(ev.joueur) }); break;
        case 'territoire': mg.trame(1.2); mg.impact(3); mg.lignes(1.1, 0.5, 0.45, { couleur: cc(ev.joueur) }); mot('territoire', ev, { couleur: cc(ev.joueur), taille: 1.2, force: true }); break;
        case 'choc': case 'bataille': mg.impact(3); mg.trame(1); mg.lignes(1.2, 0.5, 0.5, { noir: true }); mot('choc', ev, { taille: 1.3, force: true }); break;
        case 'bataille-fin': mg.impact(4); ralT = Math.max(ralT, 1); mg.trame(1); mg.lignes(1, 0.5, 0.45, { couleur: cc(ev.joueur) }); break;
        case 'explosion': if (ev.texte === 'max') { mg.impact(2); mg.lignesSur(ev.x, ev.y, ev.z, 0.8, { couleur: cc(ev.joueur ?? 0) }); mot('explosion', ev, { taille: 1.2 }); } break;
        case 'parade': case 'contre': gelT = Math.max(gelT, 0.08); mg.impact(2); mg.lignesSur(ev.x, ev.y, ev.z, 0.7, { couleur: cc(ev.joueur) }); mot('parade', ev, { couleur: cc(ev.joueur) }); break;
        case 'esquive': if (Math.random() < 0.2) mot('dash', ev); break;
        case 'combo': if (ev.n >= 3) { if (Math.random() < 0.5) filmer('crash', 0.8, ev.joueur, 1); dernierMot = horloge; const p = scene.ecranDe(ev.x, ev.y, ev.z); mg.onomato(`COMBO ×${ev.n} !`, p.devant ? p.x : undefined, p.devant ? p.y : undefined, { couleur: cc(ev.joueur), taille: 0.75 }); } break;
      }
    }
  }

  /* ---------------- La caméra ---------------- */
  const regie = (mm, temps, P, Rar) => {
    if (!plan) return null;
    // Un plan sur deux sorciers précis (qui attaque, et sur qui).
    const duo = dir.duo;
    regie.paire = [0, 1];
    if (duo && (!plan.cam || plan.cam === 'jeu') && mm.c[duo.a]?.pv > 0 && mm.c[duo.b] && !mm.c[duo.b].hors) { regie.paire = [duo.a, duo.b]; P = [P[duo.a], P[duo.b]]; mm = { ...mm, c: [mm.c[duo.a], mm.c[duo.b]] }; }
    // À plusieurs : on filme le héros et l'ennemi debout le plus proche de lui (les autres restent dans le champ).
    else if (mm.c.length > 2) {
      const h = mm.c[0]; let t = 1, bd = Infinity;
      mm.c.forEach((c, i) => { if (camp(c) === camp(h) || c.hors || c.renfort > 0) return; const d = (c.x - h.x) ** 2 + (c.y - h.y) ** 2; if (d < bd) { bd = d; t = i; } });
      regie.paire = [0, t]; P = [P[0], P[t]]; mm = { ...mm, c: [mm.c[0], mm.c[t]] };
    }
    regie.jeu = !plan.cam || plan.cam === 'jeu';
    if (regie.jeu) return realisateur(mm, P);
    const u = lisse(clamp(tp / plan.d, 0, 1));
    const vif = tp < 0.05;
    const n = mm.c.length;
    const boss = (i) => mm.c[i]?.kind === 'boss';
    const haut = (i) => (boss(i) ? 4.6 : 1.55);
    const tete = (i) => P[i].clone().add(V(0, haut(i), 0));
    const face = (i) => V(mm.c[i].fx, 0, mm.c[i].fy).normalize();
    const cote = (i) => { const f = face(i); return V(-f.z, 0, f.x); };
    const mil = n > 1 ? P[0].clone().lerp(P[1], 0.5) : P[0].clone();
    const cam = plan.cam;
    const i = /\d$/.test(cam) ? Math.min(n - 1, +cam.slice(-1)) : 0;
    const k = boss(i) ? 2.6 : 1;
    if (cam === 'titre') {
      const a = 0.7 + u * 0.35;
      return { voulu: V(Math.cos(a) * Rar * 1.25, 9 - u * 4, Math.sin(a) * Rar * 1.25), vise: V(0, 1.5 + u, 0), fov: 50, vif };
    }
    if (cam === 'large') {
      const a = 1.3 + u * 0.7;
      return { voulu: mil.clone().add(V(Math.cos(a) * Rar * 0.85, 4.5 - u, Math.sin(a) * Rar * 0.85)), vise: mil.clone().add(V(0, 1.3, 0)), fov: 52, vif };
    }
    if (cam === 'ciel') {
      const a = 0.4 + u * 0.5;
      return { voulu: V(Math.cos(a) * 3, 1.2, Math.sin(a) * 3), vise: V(Math.cos(a + 2.4) * 10, 24, Math.sin(a + 2.4) * 10), fov: 62, vif };
    }
    if (cam === 'deux' && n > 1) {
      const ab = P[1].clone().sub(P[0]).setY(0).normalize();
      const c2 = V(-ab.z, 0, ab.x);
      const d = P[0].distanceTo(P[1]);
      return { voulu: mil.clone().addScaledVector(c2, Math.max(6, d * 1.15) - u * 1.2).add(V(0, 2.6 + u * 0.4, 0)), vise: mil.clone().add(V(0, 1.3, 0)), fov: 46, vif };
    }
    if (cam.startsWith('face')) {
      const t = tete(i);
      return { voulu: t.clone().addScaledVector(face(i), (2.1 - u * 0.45) * k).addScaledVector(cote(i), 0.45 * k).add(V(0, -0.12 * k, 0)), vise: t, fov: 34, vif };
    }
    if (cam.startsWith('dos') && n > 1) {
      const t = tete(1 - i);
      return { voulu: P[i].clone().addScaledVector(face(i), -2.6).addScaledVector(cote(i), 0.85).add(V(0, 1.9, 0)), vise: t, fov: 44, vif };
    }
    if (cam.startsWith('contre')) {
      return { voulu: P[i].clone().addScaledVector(face(i), (3.1 - u * 0.7) * k).addScaledVector(cote(i), 0.7 * k).add(V(0, 0.25, 0)), vise: tete(i).add(V(0, 0.25 * k, 0)), fov: 42, vif };
    }
    { const m2 = /^(yeux|bas|tour|zenith|vertigo|crash)(\d)$/.exec(cam);
      if (m2) return { ...planAnime({ bas: 'heros', tour: 'tourbillon' }[m2[1]] || m2[1], Math.min(n - 1, +m2[2]), u, P, mm, 1.2, false), vif }; }
    if (cam === 'affrontement') return { ...planAnime('affrontement', 0, u, P, mm, 4), vif };
    if (cam.startsWith('approche')) {
      return { voulu: P[i].clone().addScaledVector(face(i), (10 - u * 6) * k).addScaledVector(cote(i), 0.6).add(V(0, 1.3 * k, 0)), vise: tete(i).add(V(0, -0.2, 0)), fov: 40, vif };
    }
    return null;
  };

  /* ---------------- Les scènes ---------------- */
  function construire(sc) {
    if (mg) { mg.detruire(); mg = null; }
    if (scene) { scene.detruire(); scene = null; }
    hote.innerHTML = '';
    gelT = 0; ralT = 0; lignesPlan = null;
    const { ids, tenues } = distribuer(sc);
    const ar = sc.arene || arene;
    acc = 0;
    // Une scène d'action : un vrai combat entre deux ordinateurs, filmé par la caméra du jeu.
    const cb = sc.combat;
    // Côme habillé et armé selon le moment de l'histoire (Cinéma) ; sa vraie fiche revient à la fin (restaurer).
    const hz = cb?.heros || sc.heros;
    if (hz && ids.includes('come')) {
      const p = nouveauProfil();
      p.equipes = [0, 1, 2, 3].map((i) => hz.sorts?.[i] || null);
      p.porte = hz.porte || {};
      definirHeros(p, hz.terr ?? 0);
      herosChange = true;
    }
    if (cb) {
      m = creerCombat({ mode: 'duel', sorciers: ids, controles: ['ia', 'ia'], niveaux: cb.niveaux || [1, 1], arene: ar, graine: cb.graine || 11 + iScene, regles: { victoires: 99, ...(cb.regles || {}) } });
      m.phase = 'combat'; m.t = 0;
      if (sc.vide) m.c.forEach((c, e) => { c.vide = !!sc.vide[e]; });
      renforcer(m, sc);
      arb = arbitre(m, cb.gagnant, cb); koT = -1;
      try {
        scene = creerScene(hote, m, { qualite, tenues, regie });
        scene.redimensionner();
        mg = creerManga(hote, scene);
        // La carte VS : le combat attend qu'elle soit passée ; on ouvre sur un plan large.
        const sb = (e) => SBIRES[sc.acteurs[e]];
        const nb = (k) => m.c.filter((c) => camp(c) === k).length;
        const fiche = (c) => ({ nom: (sb(c.e)?.nom || SORCIER[c.id].nom) + (nb(c.e) > 1 ? ` + ${nb(c.e) - 1}` : ''), surnom: `« ${sb(c.e)?.surnom || SORCIER[c.id].surnom} »`, couleur: couleurDe(c) });
        mg.vs(fiche(m.c[0]), fiche(m.c[1]));
        sonner('flash');
        gelT = 1.9;
        couper('affrontement', 3.5);
      } catch (err) { console.error(err); terminer(); }
      return;
    }
    arb = null;
    const opts = sc.boss
      ? { mode: 'boss', sorciers: [ids[0]], controles: ['ia'], boss: sc.boss, difficulte: 1, arene: ar, graine: 3 }
      : { mode: 'duel', sorciers: ids.length > 1 ? ids : [ids[0], ids[0]], controles: ['ia', 'ia'], arene: ar, graine: 3 };
    m = creerCombat(opts);
    m.phase = 'combat';
    sc.acteurs.forEach((a, e) => { if (SBIRES[a] && m.c[e]) m.c[e].nomCine = SBIRES[a].nom; });
    // Plus près l'un de l'autre que pour un combat, face à face.
    if (!sc.boss) { m.c[0].y = -4.2; m.c[1].y = 4.2; }
    if (ids.length === 1 && !sc.boss) m.c[1].cache = true;
    for (const c of m.c) { const o = m.c[1 - c.e] || c; const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1; c.fx = dx / d; c.fy = dy / d; }
    try {
      scene = creerScene(hote, m, { qualite, tenues, regie });
      scene.redimensionner();
      mg = creerManga(hote, scene);
    } catch (err) { console.error(err); terminer(); }
  }

  function scene0() { return scenes[iScene]; }

  function commencerPlan() {
    couperVideo();
    plan = scene0().plans[iPlan];
    const nomVideo = videosDispo && videoDuPlan(plan);
    if (nomVideo && videosDispo.has(nomVideo)) montrerVideo(nomVideo);
    tp = 0;
    texteComplet = plan.t || '';
    voixP = voixCine.dire(scene0(), plan);
    voixCine.prevoir(scenes, iScene, iPlan + 1);
    ecrit = 0;
    attente = 0;
    const boite = $('.cine-texte');
    boite.classList.toggle('cache', !texteComplet);
    boite.classList.toggle('recit', plan.q === undefined);
    const qui = plan.q !== undefined && m.c[plan.q] ? m.c[plan.q] : null;
    $('.qui').textContent = qui ? prenomDe(qui) : '';
    boite.style.setProperty('--c', qui ? couleurDe(qui) : '#e8e0ff');
    $('.cine-texte p').textContent = '';
    $('.suite').classList.add('cache');
    // La musique : l'opening, le générique, la bande-annonce et quelques scènes (thème d'un personnage) ont leur thème (scène.bande).
    if (scene0().bande) musique.jouer(scene0().bande); else musique.arreter();
    const saut = $('.cine-saut'), gen = scene0().gen;
    saut.classList.toggle('cache', !gen);
    if (gen) saut.textContent = { op: 'Passer l’opening ⏭', prec: 'Passer le résumé ⏭', fin: 'Passer le générique ⏭', ba: 'Passer la bande-annonce ⏭' }[gen] || 'Passer ⏭';
    // Le générique qui défile (plan.credits).
    const cr = $('.cine-credits');
    if (plan.credits) {
      cr.innerHTML = plan.credits.map((l) => (l ? `<p${/^[A-ZÉÈÀÂÎÔÛ «]/.test(l) && l === l.toUpperCase() ? ' class="grand"' : ''}>${l.replace(/</g, '&lt;')}</p>` : '<br>')).join('');
      cr.style.setProperty('--d', `${plan.d}s`);
      cr.classList.remove('cache', 'defile'); void cr.offsetWidth; cr.classList.add('defile');
    } else cr.classList.add('cache');
    // Le titre du chapitre, sur le tout premier plan, ou un carton (plan.carton = [petit, grand] : le titre de l'opening).
    const t = $('.cine-titre');
    const carton = plan.carton || (titre && iScene === Math.max(0, scenes.findIndex((s) => !s.gen)) && iPlan === 0 ? [titre.petit, titre.grand] : null);
    if (carton) { t.querySelector('small').textContent = carton[0]; t.querySelector('b').textContent = carton[1]; t.classList.remove('cache'); t.classList.remove('part'); void t.offsetWidth; t.classList.add('vient'); }
    else if (!t.classList.contains('cache')) { t.classList.add('part'); }
    // Les effets d'un coup.
    if (scene) {
      if (plan.fx === 'fissure') { scene.flash(0.5); scene.secouer(0.7); sonner('fissure'); }
      else if (plan.fx === 'vide') { scene.flash(0.5); scene.secouer(0.4); sonner('vide'); }
      else if (plan.fx === 'secousse') { scene.secouer(0.6); sonner('secousse'); }
      else if (plan.fx === 'flash') { scene.flash(0.45); sonner('flash'); }
      else if (plan.fx === 'bataille' && (iPlan === 0 || scene0().plans[iPlan - 1].fx !== 'bataille')) { scene.flash(0.4); scene.secouer(0.5); sonner('bataille'); }
    }
    // Le manga des dialogues : impact sur les chocs, lignes de concentration sur les cris, trame sur les entrées.
    lignesPlan = null;
    if (mg && !scene0().combat) {
      const qui = plan.q !== undefined ? m.c[plan.q] : null;
      const coul = qui ? couleurDe(qui) : '#ffffff';
      const poses = plan.pose ? Object.values(plan.pose) : [];
      const premier = (fx) => iPlan === 0 || scene0().plans[iPlan - 1].fx !== fx;
      if (['fissure', 'vide', 'secousse', 'flash'].includes(plan.fx)) { mg.impact(plan.fx === 'flash' ? 2 : 3); mg.lignes(1, 0.5, 0.45, { noir: plan.fx === 'vide' || plan.fx === 'fissure' }); mg.trame(1); }
      else if (plan.fx === 'territoire0' || plan.fx === 'territoire1' || plan.fx === 'bataille') { if (premier(plan.fx)) { mg.impact(3); mg.trame(1.2); } lignesPlan = { f: 0.55, o: { couleur: coul } }; }
      else if (qui && /!/.test(texteComplet)) { lignesPlan = { f: /!!|!$/.test(texteComplet) ? 0.6 : 0.4, o: { couleur: coul } }; if (texteComplet.length < 34) mg.trame(0.7); }
      else if (poses.includes('signe')) { lignesPlan = { f: 0.5, o: { couleur: coul } }; mg.trame(0.8); }
      else if (poses.includes('entree')) { mg.trame(0.7); mg.lignes(0.5, 0.5, 0.45, { couleur: '#ffffff' }); }
    }
    // Le scénario dans un combat filmé : une chute (il se relèvera sur place), une colère qui éveille.
    if (arb && scene && mg) {
      if (plan.chute !== undefined) { const evs = arb.chute(plan.chute); if (evs.length) { scene.evenements(evs, m); bruits(evs, m); mangaEvs(evs); } }
      if (plan.eveil !== undefined) eveiller(plan.eveil);
      // Un Territoire du scénario : une première fois, le démon, la grande bataille qui bascule, un Sceau qui se brise.
      for (const k of ['ouvre', 'eveille', 'perce', 'tente', 'ulti', 'abat', 'rafale']) if (plan[k] !== undefined) { const evs = arb[k](plan[k]); if (evs.length) { scene.evenements(evs, m); bruits(evs, m); mangaEvs(evs); } }
      // Ce que dit le narrateur se passe : le sort dont il parle part.
      if (plan.fait) { const evs = arb.fait(plan.fait, plan.t); if (evs.length) { scene.evenements(evs, m); bruits(evs, m); mangaEvs(evs); filmerSort(plan.fait[0].e); } }
    }
  }

  // La colère : l'Éveil jusqu'à la fin du combat (plus fort, plus rapide, l'aura de flammes), avec un gros plan et un cri.
  function eveiller(e) {
    const c = m.c[e];
    if (!c) return;
    c.eveil = 60 * 600;
    c.etourdi = 0;
    gelT = Math.max(gelT, 0.35); ralT = Math.max(ralT, 1.8);
    mg.impact(5); mg.trame(1.5);
    lignesPlan = { f: 0.75, o: { couleur: couleurDe(c) } };
    scene.flash(0.5); scene.secouer(1); sonner('fissure');
    filmer('yeux', 1.4, e, 3, { k: 'heros', duree: 2.4, cible: e, prio: 3 });
    crier(e, c.id, 'fort');
  }

  function sceneSuivante() {
    iScene += 1;
    if (iScene >= scenes.length) { terminer(); return; }
    debutScene = horloge;
    if (progres) $('.cn-num').textContent = `Scène ${iScene + 1} / ${scenes.length}`;
    iPlan = 0;
    noir = 1;
    construire(scene0());
    if (!fin) commencerPlan();
  }

  // Combat filmé : la finale (les plans muets après la dernière réplique) amène le K.O. du perdant ; le dernier plan l'attend
  // (une minute de plus au plus : le combat va au bout) ; 3,5 s après le K.O., on passe à la suite.
  const dernierPlan = () => iPlan >= scene0().plans.length - 1;
  const enFinale = () => iPlan >= debutFinale(scene0());
  const combatFini = () => !arb || arb.stop || !dernierPlan() || koT >= 3.5 || tp >= plan.d + 60;
  const finCombat = () => !!arb && koT >= 3.5 && scene0().plans.slice(iPlan + 1).every((p) => !p.t) && ecrit >= texteComplet.length && voixOk();

  function planSuivant() {
    iPlan += 1;
    if (iPlan >= scene0().plans.length) { noir = 0; transition = 0.0001; return; }
    commencerPlan();
  }

  // Entre deux scènes : fondu au noir, puis la scène suivante.
  let transition = 0;

  /** Les pantins : la pose du plan, les yeux blancs, cachés ou non. */
  function poser() {
    const sc = scene0();
    const vides = plan.vide || sc.vide || [false, !!vide];
    m.c.forEach((c, e) => {
      if (c.kind === 'boss') { c.pv = sc.bossKo ? 0 : c.pvMax; return; }
      const pose = plan.pose?.[e] || 'garde';
      c.pose = null; c.action = null; c.pv = c.pvMax; c.etourdi = 0;
      c.cache = pose === 'cache' || (sc.acteurs.length === 1 && e === 1);
      c.vide = !!vides[e];
      if (pose === 'entree') c.pose = { k: 'entree', u: clamp(tp / (plan.d * 0.95), 0, 0.99) };
      else if (pose === 'victoire') c.pose = { k: 'victoire' };
      else if (pose === 'signe') c.action = { k: 'signe', t: Math.round(tp * 60) };
      else if (pose === 'ko') c.pv = 0;
      else if (pose === 'sonne') c.etourdi = 999;
    });
    // Le Territoire du plan : le Choc (les deux Territoires se heurtent : le vortex, les deux faisceaux) ou un seul monde.
    const ka = SORCIER[m.c[0].id]?.territoire.k, kb = m.c[1] && SORCIER[m.c[1].id]?.territoire.k;
    if (plan.fx === 'bataille' && ka && kb) {
      const tr = m.territoire && m.territoire.phase === 'choc' ? m.territoire : (m.territoire = { phase: 'choc', t: 0, e: 0, k: ka, a: 0, b: 1, ka, kb, appuis: [0, 0] });
      tr.t += 1; const v = 20 + Math.sin(tp * 1.4) * 5; tr.appuis = [v, 40 - v];
    } else if (plan.fx === 'territoire0' || plan.fx === 'territoire1') {
      const e = +plan.fx.slice(-1), k = SORCIER[m.c[e].id]?.territoire.k;
      if (!m.territoire || m.territoire.k !== k) m.territoire = { phase: 'actif', e, k, t: 0, ticks: 0 };
      m.territoire.t += 1;
    } else m.territoire = null;
  }

  /* ---------------- La boucle ---------------- */
  function boucle(now) {
    if (fin) return;
    raf = requestAnimationFrame(boucle);
    const dt = clamp((now - avant) / 1000, 0, 0.05);
    avant = now;
    if (!scene || !plan) return;
    // Le texte s'écrit (40 lettres par seconde), puis le plan dure au moins d secondes.
    if (ecrit < texteComplet.length) {
      ecrit = Math.min(texteComplet.length, ecrit + dt * 40);
      $('.cine-texte p').textContent = texteComplet.slice(0, Math.floor(ecrit));
      if (ecrit >= texteComplet.length) $('.suite').classList.remove('cache');
    } else attente += dt;
    tp += dt;
    if (transition > 0) {
      transition += dt;
      noir = clamp(transition / 0.45, 0, 1);
      if (transition >= 0.5) { transition = 0; sceneSuivante(); }
    } else {
      noir = Math.max(0, noir - dt * 2);
      if (!video && (finCombat() || (tp >= plan.d && ecrit >= texteComplet.length && attente > 0.6 && voixOk() && combatFini()))) planSuivant();
    }
    $('.cine-noir').style.opacity = noir;
    if (fin || !scene) return;
    if (progres) $('.cine-prog s').style.width = `${clamp(progres(iScene, iPlan, tp) * 100, 0, 100)}%`;
    horloge += dt;
    let dtv = dt;
    if (video) { /* le combat attend la fin de la vidéo */ } else if (scene0().combat) {
      // Le combat se joue à 60 images par seconde ; un arrêt sur image le fige, un ralenti le passe à 30 %.
      dir.t += dt;
      ralT = Math.max(0, ralT - dt);
      const vit = ralT > 0 ? 0.3 : 1;
      if (gelT > 0) { gelT -= dt; dtv = dt * 0.04; } else {
        dtv = dt * vit;
        acc += dtv;
        for (let n = 0; acc >= 1 / 60 && n < 4; n++) {
          acc -= 1 / 60;
          const evs = arb.pas(enFinale());
          if (evs.length) { scene.evenements(evs, m); bruits(evs, m); mangaEvs(evs); if (fin || !scene) return; }
        }
      }
      if (koT < 0 && arb.tombe()) koT = 0; else if (koT >= 0) koT += dt;
    } else poser();
    if (mg) { if (lignesPlan) mg.lignes(lignesPlan.f, 0.5, 0.42, lignesPlan.o); mg.maj(dt); }
    scene.maj(m, dtv, null);
  }

  function avancer() {
    if (fin || transition > 0) return;
    if (video) { couperVideo(); return; }
    if (ecrit < texteComplet.length) { ecrit = texteComplet.length; $('.cine-texte p').textContent = texteComplet; $('.suite').classList.remove('cache'); attente = 0.6; return; }
    sonner('bip');
    planSuivant();
  }

  function terminer() {
    if (fin) return;
    fin = true;
    couperVideo();
    voixCine.taire();
    musique.arreter();
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', touche, true);
    window.removeEventListener('resize', retailler);
    if (mg) { mg.detruire(); mg = null; }
    if (scene) { scene.detruire(); scene = null; }
    if (herosChange) restaurer();
    el.remove();
    fini({ scene: iScene, complet: iScene >= scenes.length });
  }

  /* ---------------- Naviguer dans l'épisode (Cinéma) : scène précédente, suivante, ou un clic sur la barre ---------------- */
  const debuts = progres ? scenes.map((_, i) => clamp(progres(i, 0, 0), 0, 1)) : [];
  if (progres) $('.cine-prog').insertAdjacentHTML('beforeend', debuts.map((x, i) => (i ? `<i style="left:${(x * 100).toFixed(2)}%"></i>` : '')).join(''));
  const sceneA = (f) => { let i = 0; while (i + 1 < debuts.length && debuts[i + 1] <= f) i += 1; return i; };
  const extrait = (i) => { const t = scenes[i]?.plans.find((p) => p.t)?.t || ''; return t.length > 46 ? `${t.slice(0, 44)}…` : t; };
  function allerA(n) {
    if (fin) return;
    if (n >= scenes.length) { iScene = scenes.length; terminer(); return; }
    voixCine.taire();
    transition = 0;
    iScene = clamp(n, 0, scenes.length - 1) - 1;
    sonner('bip');
    sceneSuivante();
  }
  // ⏮ : au début de la scène si elle a commencé depuis plus de 3 s, sinon la scène d'avant.
  const precedente = () => allerA(horloge - debutScene > 3 ? iScene : iScene - 1);
  const suivante = () => allerA(iScene + 1);
  const fraction = (e) => { const r = $('.cine-prog').getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
  function clicNav(e) {
    if (e.target.closest('.cn-prec')) precedente();
    else if (e.target.closest('.cn-suiv')) suivante();
    else if (e.target.closest('.cine-prog')) allerA(sceneA(fraction(e)));
  }
  if (progres) {
    const bulle = $('.cn-bulle');
    $('.cine-prog').addEventListener('mousemove', (e) => {
      const f = fraction(e), i = sceneA(f);
      bulle.textContent = `Scène ${i + 1}${extrait(i) ? ` · « ${extrait(i)} »` : ''}`;
      bulle.style.left = `${f * 100}%`;
      bulle.classList.remove('cache');
    });
    $('.cine-prog').addEventListener('mouseleave', () => bulle.classList.add('cache'));
  }

  function touche(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); terminer(); }
    else if (progres && e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); precedente(); }
    else if (progres && e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); suivante(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); avancer(); }
  }
  const retailler = () => { if (scene) scene.redimensionner(); if (mg) mg.retailler(); };

  /** Passe l'opening ou le générique de fin d'un coup. */
  function sauter() {
    const gen = scene0()?.gen;
    if (!gen) return;
    while (scenes[iScene + 1]?.gen === gen) iScene += 1;
    voixCine.taire();
    sceneSuivante();
  }
  el.addEventListener('click', (e) => { if (e.target.closest('.cine-nav')) clicNav(e); else if (e.target.closest('.cine-passer')) terminer(); else if (e.target.closest('.cine-saut')) sauter(); else avancer(); });
  window.addEventListener('keydown', touche, true);
  window.addEventListener('resize', retailler);
  sceneSuivante();
  raf = requestAnimationFrame(boucle);
  return {
    passer: terminer,
    // Pour essayer : avance de s secondes d'un coup (30 images par seconde), sans attendre l'écran.
    avancer(s = 1) { for (let k = 0; k < s * 30 && !fin; k++) { boucle(avant + 1000 / 30); cancelAnimationFrame(raf); } avant = performance.now(); if (!fin) raf = requestAnimationFrame(boucle); },
    etat: () => ({ scene: iScene, plan: iPlan, cam: plan?.cam, tp, texte: texteComplet, acteurs: m?.c.map((c) => ({ id: c.id, cache: !!c.cache, vide: !!c.vide, pose: c.pose?.k, pv: c.pv, eveil: c.eveil })) }),
  };
}

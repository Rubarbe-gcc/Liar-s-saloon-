/**
 * SCEAU — les cinématiques du mode histoire. On rejoue les scènes de shared/sceau/histoire.js avec la vraie
 * scène 3D du combat : les sorciers sont des « pantins » (pose imposée, yeux blancs des vidés, cachés),
 * la caméra suit des plans (visage, contre-plongée, travelling…), le texte s'écrit en bas, entre deux bandes noires.
 * jouerScenes(scenes, { titre, vide, qualite, sonner, fini }) : fini() à la fin ou quand on passe.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { creerCombat, pas } from '../../../shared/sceau/combat.js';
import { definirHeros, nouveauProfil } from '../../../shared/sceau/voyage.js';
import { SORCIER, BOSS } from '../../../shared/sceau/sorciers.js';
import { creerScene } from './scene3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lisse = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Le nom de celui qui parle : le prénom du sorcier, ou celui du boss. */
const prenomDe = (c) => (c.kind === 'boss' ? BOSS[c.id].nom : SORCIER[c.id].nom.split(' ')[0]);
const couleurDe = (c) => (c.kind === 'boss' ? BOSS[c.id].couleurs.rune : SORCIER[c.id].couleurs.accent);

export function jouerScenes(scenes, { titre = null, vide = false, arene = 'cirque', qualite = 'haute', sonner = () => {}, bruits = () => {}, restaurer = () => {}, progres = null, depart = 0, fini = () => {} } = {}) {
  const el = document.createElement('div');
  el.className = 'cine-h';
  el.innerHTML = `<div class="cine-scene"></div><div class="cine-bande haut"></div><div class="cine-bande bas"></div>
    <div class="cine-titre cache"><small></small><b></b></div>
    <div class="cine-texte cache"><span class="qui"></span><p></p><i class="suite">▼</i></div>
    <div class="cine-pv cache"><div><b></b><i><s></s></i></div><div><b></b><i><s></s></i></div></div>
    <div class="cine-prog${progres ? '' : ' cache'}"><s></s></div>
    <button class="cine-passer" type="button">${progres ? 'Quitter ✕' : 'Passer ⏭'}</button><div class="cine-noir"></div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const hote = $('.cine-scene');

  let iScene = depart - 1, iPlan = 0, tp = 0, m = null, scene = null, plan = null, raf = 0, avant = performance.now(), fin = false;
  let ecrit = 0, texteComplet = '', attente = 0, noir = 1, acc = 0, herosChange = false;

  /* ---------------- La caméra ---------------- */
  const regie = (mm, temps, P, Rar) => {
    if (!plan || !plan.cam || plan.cam === 'jeu') return null;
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
    if (cam.startsWith('approche')) {
      return { voulu: P[i].clone().addScaledVector(face(i), (10 - u * 6) * k).addScaledVector(cote(i), 0.6).add(V(0, 1.3 * k, 0)), vise: tete(i).add(V(0, -0.2, 0)), fov: 40, vif };
    }
    return null;
  };

  /* ---------------- Les scènes ---------------- */
  function construire(sc) {
    if (scene) { scene.detruire(); scene = null; }
    hote.innerHTML = '';
    const ids = sc.acteurs;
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
      const pv = $('.cine-pv');
      pv.classList.remove('cache');
      pv.querySelectorAll('b').forEach((b, e) => { b.textContent = prenomDe(m.c[e]); b.style.color = couleurDe(m.c[e]); });
      try {
        scene = creerScene(hote, m, { qualite, tenues: sc.tenues || [false, false], regie });
        scene.redimensionner();
      } catch (err) { console.error(err); terminer(); }
      return;
    }
    $('.cine-pv').classList.add('cache');
    const opts = sc.boss
      ? { mode: 'boss', sorciers: [ids[0]], controles: ['ia'], boss: sc.boss, difficulte: 1, arene: ar, graine: 3 }
      : { mode: 'duel', sorciers: ids.length > 1 ? ids : [ids[0], ids[0]], controles: ['ia', 'ia'], arene: ar, graine: 3 };
    m = creerCombat(opts);
    m.phase = 'combat';
    // Plus près l'un de l'autre que pour un combat, face à face.
    if (!sc.boss) { m.c[0].y = -4.2; m.c[1].y = 4.2; }
    if (ids.length === 1 && !sc.boss) m.c[1].cache = true;
    for (const c of m.c) { const o = m.c[1 - c.e] || c; const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1; c.fx = dx / d; c.fy = dy / d; }
    try {
      scene = creerScene(hote, m, { qualite, tenues: sc.tenues || [false, false], regie });
      scene.redimensionner();
    } catch (err) { console.error(err); terminer(); }
  }

  function scene0() { return scenes[iScene]; }

  function commencerPlan() {
    plan = scene0().plans[iPlan];
    tp = 0;
    texteComplet = plan.t || '';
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
    // Le titre du chapitre, sur le tout premier plan.
    const t = $('.cine-titre');
    if (titre && iScene === 0 && iPlan === 0) { t.querySelector('small').textContent = titre.petit; t.querySelector('b').textContent = titre.grand; t.classList.remove('cache'); t.classList.remove('part'); void t.offsetWidth; t.classList.add('vient'); }
    else if (!t.classList.contains('cache')) { t.classList.add('part'); }
    // Les effets d'un coup.
    if (scene) {
      if (plan.fx === 'fissure') { scene.flash(1.2); scene.secouer(0.7); sonner('fissure'); }
      else if (plan.fx === 'vide') { scene.flash(1.5); scene.secouer(0.4); sonner('vide'); }
      else if (plan.fx === 'secousse') { scene.secouer(0.6); sonner('secousse'); }
      else if (plan.fx === 'flash') { scene.flash(0.9); sonner('flash'); }
      else if (plan.fx === 'bataille' && (iPlan === 0 || scene0().plans[iPlan - 1].fx !== 'bataille')) { scene.flash(0.8); scene.secouer(0.5); sonner('bataille'); }
    }
  }

  function sceneSuivante() {
    iScene += 1;
    if (iScene >= scenes.length) { terminer(); return; }
    iPlan = 0;
    noir = 1;
    construire(scene0());
    if (!fin) commencerPlan();
  }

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
    // Le Territoire du plan : une bataille (les deux mondes, le front qui oscille) ou un seul monde.
    const ka = SORCIER[m.c[0].id]?.territoire.k, kb = m.c[1] && SORCIER[m.c[1].id]?.territoire.k;
    if (plan.fx === 'bataille' && ka && kb) {
      const tr = m.territoire && m.territoire.phase === 'bataille' ? m.territoire : (m.territoire = { phase: 'bataille', t: 0, e: 0, k: ka, ka, kb, em: 0.5, ticks: 0 });
      tr.t += 1; tr.em = 0.5 + Math.sin(tp * 1.4) * 0.14; tr.e = tr.em >= 0.5 ? 0 : 1; tr.k = tr.e ? kb : ka;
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
      if (tp >= plan.d && ecrit >= texteComplet.length && attente > 0.6) planSuivant();
    }
    $('.cine-noir').style.opacity = noir;
    if (fin || !scene) return;
    if (progres) $('.cine-prog s').style.width = `${clamp(progres(iScene, iPlan, tp) * 100, 0, 100)}%`;
    if (scene0().combat) {
      // Le combat se joue à 60 images par seconde, quoi qu'il arrive à l'écran.
      acc += dt;
      for (let n = 0; acc >= 1 / 60 && n < 4; n++) {
        acc -= 1 / 60;
        const evs = pas(m, [0, 0]);
        if (evs.length) { scene.evenements(evs, m); bruits(evs, m); }
      }
      const bars = el.querySelectorAll('.cine-pv s');
      m.c.forEach((c, e) => { bars[e].style.width = `${Math.max(0, (c.pv / c.pvMax) * 100)}%`; });
    } else poser();
    scene.maj(m, dt, null);
  }

  function avancer() {
    if (fin || transition > 0) return;
    if (ecrit < texteComplet.length) { ecrit = texteComplet.length; $('.cine-texte p').textContent = texteComplet; $('.suite').classList.remove('cache'); attente = 0.6; return; }
    sonner('bip');
    planSuivant();
  }

  function terminer() {
    if (fin) return;
    fin = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', touche, true);
    window.removeEventListener('resize', retailler);
    if (scene) { scene.detruire(); scene = null; }
    if (herosChange) restaurer();
    el.remove();
    fini({ scene: iScene, complet: iScene >= scenes.length });
  }

  function touche(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); terminer(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); avancer(); }
  }
  const retailler = () => scene && scene.redimensionner();

  el.addEventListener('click', (e) => { if (e.target.closest('.cine-passer')) terminer(); else avancer(); });
  window.addEventListener('keydown', touche, true);
  window.addEventListener('resize', retailler);
  sceneSuivante();
  raf = requestAnimationFrame(boucle);
  return {
    passer: terminer,
    // Pour essayer : avance de s secondes d'un coup (30 images par seconde), sans attendre l'écran.
    avancer(s = 1) { for (let k = 0; k < s * 30 && !fin; k++) { boucle(avant + 1000 / 30); cancelAnimationFrame(raf); } avant = performance.now(); if (!fin) raf = requestAnimationFrame(boucle); },
    etat: () => ({ scene: iScene, plan: iPlan, cam: plan?.cam, tp, texte: texteComplet, acteurs: m?.c.map((c) => ({ id: c.id, cache: !!c.cache, vide: !!c.vide, pose: c.pose?.k, pv: c.pv })) }),
  };
}

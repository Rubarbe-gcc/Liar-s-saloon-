/**
 * VESTIAIRE — le lecteur d'un épisode.
 * Les planches : des cases de manga qui arrivent une à une (visage SVG, bulle ou pensée, trame, traits d'impact).
 * Les matchs : le rendu 3D de PLEIN STADE, avec du vrai jeu (le moteur du foot, l'ordinateur des deux côtés)
 * et des actions mises en scène (shared/vestiaire/chore.js). Juste avant les frappes décisives, l'arrêt sur image :
 * l'image passe en noir et blanc, la Ligne s'allume du pied du tireur jusqu'au filet, le monologue s'affiche.
 * Toucher l'écran passe à la case suivante ; ⏸ met en pause ; ✕ quitte (la reprise est gardée).
 */

import { PERSOS, CLUBS, preterClubs } from '../../../shared/vestiaire/clubs.js';
import { equipesDuMatch, LIEUX } from '../../../shared/vestiaire/serie.js';
import { choregraphie } from '../../../shared/vestiaire/chore.js';
import { visage } from './visage.js';
import { creerJoueurAnime } from './joueur-anime.js';
import { EQUIPE } from '../../../shared/foot/equipes.js';
import { creerMatch, pas } from '../../../shared/foot/match.js';
import { creerRendu } from '../../plein-stade/foot/js/trois/rendu3d.js';
import { ecussonSVG, tenues } from '../../plein-stade/commun/ecusson.js';
import * as son from '../../plein-stade/commun/son.js';

preterClubs(EQUIPE);
const JOUEURS = {};
/** La tenue d'un personnage sur son portrait : le maillot de l'équipe de la saison s'il en est, sinon de son premier club. */
function tenueDe(qui, nous) {
  if (qui === 'tarnier') return '#3a3340';
  if (qui === 'lucien' || qui === 'vasseur') return '#5a4a3a';
  const club = (CLUBS[nous]?.joueurs.some((j) => j.cle === qui) && CLUBS[nous]) || Object.values(CLUBS).find((c) => c.joueurs.some((j) => j.cle === qui));
  return club ? club.maillot.fond : '#5a4a3a';
}
for (const c of Object.values(CLUBS)) for (const j of c.joueurs) JOUEURS[j.cle] = { nom: j.nom, club: c.court || c.abr };

const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const echap = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/* ---------------- Les petits bruits (planches, impact, vision) ---------------- */
let ctx = null;
function audio() {
  if (son.estMuet()) return null;
  if (!ctx) { try { ctx = new AudioContext(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function bruit(duree, { freq = 1200, q = 0.7, vol = 0.12, glisse = 0, type = 'bandpass' } = {}) {
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * duree), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (glisse) f.frequency.linearRampToValueAtTime(freq + glisse, a.currentTime + duree);
  const g = a.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
function ton(freq, duree, { vol = 0.15, glisse = 0, type = 'sine' } = {}) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(); o.type = type; o.frequency.value = freq;
  if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + glisse), a.currentTime + duree);
  const g = a.createGain(); g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + duree);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + duree);
}
const BRUITS = {
  case: () => bruit(0.07, { freq: 2400, vol: 0.05 }),
  page: () => bruit(0.28, { freq: 900, glisse: 1800, vol: 0.09 }),
  choc: () => { ton(90, 0.35, { vol: 0.35, glisse: -50 }); bruit(0.18, { freq: 400, vol: 0.2, type: 'lowpass' }); },
  vision: () => { bruit(0.9, { freq: 300, glisse: 3500, vol: 0.08 }); ton(880, 1.2, { vol: 0.05, glisse: 440, type: 'triangle' }); setTimeout(() => ton(1320, 0.9, { vol: 0.04, type: 'sine' }), 220); },
  ligne: () => ton(1760, 0.5, { vol: 0.05, glisse: 600, type: 'sine' }),
};

/* ---------------- Les caméras des actions ---------------- */
function plan(cam, v, ch) {
  const s = ch.sens, b = v.ballon;
  const p = v.joueurs[ch.qui] || { x: b.x, y: b.y };
  switch (cam) {
    case 'suivi': return [[b.x - s * 7, b.y + 6.5, 3.6], [b.x + s * 3, b.y, 0.7]];
    case 'face': return [[p.x + s * 5.5, p.y + 1.8, 1.7], [p.x, p.y, 1.1]];
    case 'derriere': return [[p.x - s * 4, p.y + (p.y > 0 ? 1.2 : -1.2), 2], [s * 20, p.y * 0.2, 1]];
    case 'but': return [[s * 25, b.y * 0.4 + 2.4, 2.3], [b.x - s * 2, b.y, 0.9]];
    case 'celebration': return [[p.x - s * 6.5, p.y + (p.y > 0 ? -5 : 5), 3.4], [p.x, p.y, 1.2]];
    case 'reaction': return [[p.x - s * 6.5, p.y - 5.5, 3.2], [p.x, p.y, 1.1]];
    default: return null;
  }
}

/**
 * Joue un épisode dans `hote`.
 * o : { episode, depart (scène), qualite, fin(complet, scene) }
 */
export function jouerEpisode(hote, { episode, depart = 0, qualite = 'moyenne', fin }) {
  const L = el('div', 'vs-lecteur');
  L.innerHTML = `
    <div class="vs-3d"></div>
    <div class="vs-voile"></div>
    <svg class="vs-lignes" xmlns="http://www.w3.org/2000/svg"></svg>
    <div class="vs-tableau cache"></div>
    <div class="vs-vision cache"></div>
    <div class="vs-cine"></div>
    <div class="vs-classement cache"></div>
    <div class="vs-titre cache"></div>
    <div class="vs-planche"></div>
    <div class="vs-barre"><button class="vs-b" data-k="pause" aria-label="Pause">⏸</button><span class="vs-ep">Saison ${episode.s} · Épisode ${episode.n} · ${echap(episode.titre)}</span><span class="vs-prog"><s></s></span><button class="vs-b" data-k="quitter" aria-label="Quitter">✕</button></div>
    <div class="vs-pause cache"><b>PAUSE</b><small>Touche pour reprendre</small></div>`;
  hote.appendChild(L);
  const $ = (c) => L.querySelector(c);
  const planche = $('.vs-planche'), lignes = $('.vs-lignes'), tableau = $('.vs-tableau'), titre = $('.vs-titre'), visionEl = $('.vs-vision');

  let fini = false, enPause = false, passer = null, sceneCourante = depart;
  const total = episode.scenes.length;

  /* ---- Le temps : pause et « passer » ---- */
  const attendre = (ms, { passable = true } = {}) => new Promise((res) => {
    let reste = ms, prec = performance.now();
    const tic = () => {
      if (fini) return res('fin');
      const t = performance.now();
      if (!enPause) reste -= t - prec;
      prec = t;
      if (reste <= 0) { passer = null; return res('temps'); }
      requestAnimationFrame(tic);
    };
    if (passable) passer = () => { passer = null; reste = 0; };
    requestAnimationFrame(tic);
  });

  L.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (b?.dataset.k === 'quitter') { arreter(false); return; }
    if (b?.dataset.k === 'pause' || (enPause && !b)) { enPause = !enPause; $('.vs-pause').classList.toggle('cache', !enPause); return; }
    if (passer) passer();
  });
  const clavier = (e) => {
    if (e.key === 'Escape') arreter(false);
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); if (enPause) { enPause = false; $('.vs-pause').classList.add('cache'); } else if (passer) passer(); }
    else if (e.key === 'p') { enPause = !enPause; $('.vs-pause').classList.toggle('cache', !enPause); }
  };
  addEventListener('keydown', clavier);

  /* ---- La 3D ---- */
  let R = null, boucle = 0, vueCourante = null, image = null, dernier = performance.now();
  function anim() {
    if (fini) return;
    const t = performance.now(), dt = Math.min(0.05, (t - dernier) / 1000);
    dernier = t;
    if (R) {
      const r = image && !enPause ? image(dt) : null;
      if (r) vueCourante = r.vue;
      if (vueCourante) R.afficher(vueCourante, enPause ? 0 : dt, r?.vitesse ?? 1);
    }
    boucle = requestAnimationFrame(anim);
  }
  boucle = requestAnimationFrame(anim);

  function ouvrirStade(sc) {
    fermerStade();
    const ids = equipesDuMatch(sc).map((k) => CLUBS[k].id);
    const eqs = ids.map((id) => EQUIPE[id]);
    const kits = tenues(eqs[0], eqs[1]);
    R = creerRendu($('.vs-3d'), { stade: sc.stade, equipes: eqs, kits, qualite, joueur: creerJoueurAnime });
    if (!R) return null;
    const m = creerMatch({ equipes: ids, graine: (episode.n * 977 + sceneCourante * 131) >>> 0, minutes: 4, controles: ['ia', 'ia'], niveaux: [2, 2] });
    for (let k = 0; k < 400; k++) pas(m);
    vueCourante = { ...m, actifs: [-1, -1], humeurs: null, heros: -1, tab: false };
    R.camera('tele', true);
    son.public_(0.45);
    return { ids, eqs, kits, m, effectifs: equipesDuMatch(sc).map((k) => CLUBS[k].joueurs.map((j) => j.cle)) };
  }
  function fermerStade() {
    clearInterval(coeur); coeur = 0; L.classList.remove('flow');
    image = null; vueCourante = null;
    if (R) { R.detruire(); R = null; }
    son.couperPublic?.();
    tableau.classList.add('cache');
  }

  /* ---- Le tableau d'affichage ---- */
  function majTableau(S, sc, score, min) {
    const noms = sc.tableau;
    tableau.classList.remove('cache');
    tableau.innerHTML = noms
      ? `<span class="vs-tn">${noms[0]}</span><b>${score[0]} – ${score[1]}</b><span class="vs-tn">${noms[1]}</span>`
      : `${ecussonSVG(S.eqs[0], 24)}<span class="vs-tn">${S.eqs[0].abr}</span><b>${score[0]} – ${score[1]}</b><span class="vs-tn">${S.eqs[1].abr}</span>${ecussonSVG(S.eqs[1], 24)}${min ? `<i>${min}′</i>` : ''}`;
  }

  /* ---- Les cases ---- */
  let nCases = 0, pageLieu = '', nousCourant = 'moineaux';
  function nouvellePage(lieu, surMatch) {
    planche.innerHTML = '';
    planche.className = `vs-planche${surMatch ? ' sur-match' : ''}`;
    nCases = 0; pageLieu = lieu;
  }
  async function jouerCase(c, lieu, surMatch) {
    const [qui, ex, texte, opts = ''] = c;
    const o = new Set(opts.split(' ').filter(Boolean));
    const max = surMatch ? 1 : 3;
    if (nCases >= max || pageLieu !== lieu) { if (nCases) { BRUITS.page(); planche.classList.add('tourne'); await attendre(260, { passable: false }); } nouvellePage(lieu, surMatch); }
    nCases++;
    const p = PERSOS[qui];
    const pense = /^\(.*\)$/.test(texte);
    const txt = pense ? texte.slice(1, -1) : texte;
    const cadre = o.has('yeux') ? 'yeux' : o.has('gros') ? 'gros' : 'buste';
    const k = el('div', `vs-case lieu-${lieu} cadre-${cadre}${o.has('choc') ? ' choc' : ''}${o.has('vitesse') ? ' vitesse' : ''}${o.has('noir') ? ' noir' : ''}${o.has('sfx') ? ' sfx' : ''}${!p ? ' recit' : ''}${ex === 'ego' ? ' ego' : ''}${nCases % 2 === 0 ? ' inverse' : ''}`);
    if (p) k.style.setProperty('--accent', p.accent);
    const tenue = tenueDe(qui, nousCourant);
    const boite = o.has('sfx') ? `<div class="vs-sfx">${echap(txt)}</div>`
      : `<div class="vs-texte ${p ? (pense ? 'pensee' : 'bulle') : 'recitatif'}">${p && !pense ? `<small>${p.nom.split(' ')[0]}</small>` : ''}<span></span></div>`;
    k.innerHTML = `${p ? `<div class="vs-visage">${visage(p, ex, { cadre, tenue, id: `${qui}${Math.random().toString(36).slice(2, 7)}` })}</div>` : ''}${boite}`;
    planche.appendChild(k);
    if (o.has('choc') || o.has('sfx')) BRUITS.choc(); else BRUITS.case();
    requestAnimationFrame(() => k.classList.add('la'));
    // Le texte s'écrit, puis on laisse le temps de le lire.
    const span = k.querySelector('.vs-texte span');
    if (span) {
      let i = 0, coupe = false;
      passer = () => { coupe = true; };
      await new Promise((res) => {
        const tic = () => {
          if (fini) return res();
          if (!enPause) i += coupe ? txt.length : 1.4;
          span.textContent = txt.slice(0, Math.floor(i));
          if (i >= txt.length) return res();
          setTimeout(tic, 22);
        };
        tic();
      });
    }
    await attendre(o.has('sfx') ? 1100 : 1100 + txt.length * 42);
  }

  /* ---- Un match ---- */
  async function jouerMatch(sc) {
    const S = ouvrirStade(sc);
    if (!S) { for (const p of sc.plans) if (Array.isArray(p)) await jouerCase(p, 'terrain', false); return; }
    let score = [0, 0], min = 0;
    if (!sc.plans.some((p) => p.score)) tableau.classList.add('cache');
    for (const p of sc.plans) {
      if (fini) return;
      if (Array.isArray(p)) { L.classList.add('voile'); await jouerCase(p, 'match', true); L.classList.remove('voile'); planche.innerHTML = ''; nCases = 0; continue; }
      if (p.classement) { await montrerClassement(p); continue; }
      if ('flow' in p) { await flow(p.flow); continue; }
      if (p.score) { score = p.score; if (p.min) min = p.min; majTableau(S, sc, score, min); continue; }
      if (p.sifflet) { son.sifflet(p.sifflet, p.sifflet === 3); await attendre(p.sifflet === 3 ? 1400 : 500); continue; }
      if (p.titre) {
        titre.textContent = p.titre; titre.classList.remove('cache'); BRUITS.choc();
        await attendre(1800); titre.classList.add('cache'); continue;
      }
      if (p.jeu) await jouerJeu(S, p.jeu);
      if (p.a) await jouerAction(S, p);
    }
    await attendre(300);
    fermerStade();
  }

  /** Du vrai jeu : l'ordinateur des deux côtés, la caméra télé. On coupe avant un but (le scénario décide des buts). */
  async function jouerJeu(S, secondes) {
    const m = S.m;
    if (m.phase !== 'jeu') { for (let k = 0; k < 600 && m.phase !== 'jeu'; k++) pas(m); }
    R.camera('tele', true);
    let acc = 0, t = 0, stop = false;
    image = (dt) => {
      acc += dt; t += dt;
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        if (m.phase !== 'jeu') { stop = true; break; }
        const b = m.ballon;
        // Pas de but « hors scénario » : si le ballon file au but, on coupe.
        if (Math.abs(b.x) > 17.5 && b.tir) { stop = true; break; }
        const evs = pas(m);
        R.evenements(evs.filter((e) => e.type !== 'but'), m);
        for (const ev of evs) if (ev.type === 'tir') son.frappe(0.6); else if (ev.type === 'tacle') son.tacle();
      }
      return { vue: { ...m, actifs: [-1, -1], humeurs: null, heros: -1, tab: false } };
    };
    while (t < secondes && !stop && !fini) await attendre(100, { passable: false });
    if (stop) for (let k = 0; k < 400; k++) pas(m);
    image = null;
  }

  /** Une action mise en scène (avec l'arrêt sur image avant la frappe décisive). */
  async function jouerAction(S, a) {
    const ch = choregraphie(a, S.effectifs);
    let t = 0, camPrec = '', vision = a.vision ? ch.marques.find((x) => x.type === 'vision') : null;
    const evs = ch.marques.filter((x) => x.type !== 'vision');
    let iev = 0, gel = false, ralenti = 0;
    image = (dt) => {
      if (!gel) t += dt * (ralenti > 0 ? 0.35 : 1);
      if (ralenti > 0) ralenti -= dt;
      const v = ch.etat(t);
      while (iev < evs.length && evs[iev].t <= t) {
        const ev = evs[iev++];
        R.evenements([ev], v);
        if (ev.type === 'tir') son.frappe(ev.puissance ?? 0.7);
        else if (ev.type === 'passe') son.frappe(0.3);
        else if (ev.type === 'but') { son.filet(); son.but(); son.acclamation(1); ralenti = 0.5; }
        else if (ev.type === 'arret') { son.arret(); son.occasion(); }
        else if (ev.type === 'poteau') son.poteau();
        else if (ev.type === 'tacle') son.tacle();
      }
      const cam = ch.camA(t);
      if (cam === 'tele') { if (camPrec !== 'tele') R.camera('tele', true); }
      else { const pl = plan(cam, v, ch); if (pl) R.cadrer(pl[0], pl[1], cam !== camPrec); }
      camPrec = cam;
      return { vue: v, vitesse: ralenti > 0 ? 0.35 : 1 };
    };
    while (t < ch.duree && !fini) {
      if (vision && t >= vision.t) {
        gel = true;
        await jouerVision(ch, vision, a.vision);
        vision = null; gel = false; ralenti = 0.9;
      }
      await attendre(50, { passable: false });
    }
    await attendre(250, { passable: false });
    image = null;
  }

  /** L'arrêt sur image : noir et blanc, la Ligne qui s'allume, le monologue. */
  async function jouerVision(ch, vis, phrases) {
    const cle = joueurCle(ch), p = PERSOS[cle];
    const accent = p?.accent || '#ffd400';
    L.classList.add('vision');
    L.style.setProperty('--accent', accent);
    BRUITS.vision();
    // La Ligne : du pied du tireur au point visé, en pixels.
    const v = ch.etat(vis.t);
    const q = v.joueurs[ch.qui];
    const a = R.versEcran(q.x, q.y, 0.3), b = R.versEcran(vis.cible[0] * ch.sens, vis.cible[1], vis.cible[2]);
    const w = L.clientWidth, h = L.clientHeight;
    lignes.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const lg = Math.hypot(b.x - a.x, b.y - a.y);
    lignes.innerHTML = `<defs><filter id="vsl"><feGaussianBlur stdDeviation="4"/></filter></defs>
      <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${accent}" stroke-width="9" filter="url(#vsl)" opacity=".8" stroke-dasharray="${lg}" stroke-dashoffset="${lg}" class="vs-trait"/>
      <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#fff" stroke-width="2.5" stroke-dasharray="${lg}" stroke-dashoffset="${lg}" class="vs-trait"/>
      <circle cx="${b.x}" cy="${b.y}" r="0" fill="none" stroke="${accent}" stroke-width="3" class="vs-cible"/>`;
    // Le visage du tireur, en bande sur les yeux.
    visionEl.innerHTML = `${PERSOS[cle] ? `<div class="vs-v-yeux">${visage(PERSOS[cle], 'ego', { cadre: 'yeux', id: `v${cle}${Date.now()}` })}</div>` : ''}<div class="vs-v-texte"></div>`;
    visionEl.classList.remove('cache');
    await attendre(500, { passable: false });
    const zone = visionEl.querySelector('.vs-v-texte');
    for (let k = 0; k < phrases.length && !fini; k++) {
      const ligne = el('p', '', echap(phrases[k]));
      zone.appendChild(ligne);
      requestAnimationFrame(() => ligne.classList.add('la'));
      if (k === phrases.length - 1) { lignes.classList.add('allumee'); BRUITS.ligne(); }
      await attendre(900 + phrases[k].length * 45);
    }
    if (!lignes.classList.contains('allumee')) { lignes.classList.add('allumee'); BRUITS.ligne(); await attendre(700); }
    await attendre(400);
    visionEl.classList.add('cache');
    L.classList.remove('vision');
    lignes.classList.remove('allumee');
    lignes.innerHTML = '';
  }
  // Retrouver la clé du tireur (pour son visage).
  let effectifsCourants = null;
  const joueurCle = (ch) => { const e = Math.floor(ch.qui / 5); return effectifsCourants?.[e]?.[ch.qui % 5]; };

  /* ---- Le Flow : le stade se tait, le cœur bat, l'image prend la couleur du joueur ---- */
  let coeur = 0;
  async function flow(cle) {
    clearInterval(coeur); coeur = 0;
    if (!cle) { L.classList.remove('flow'); son.public_(0.45); return; }
    const p = PERSOS[cle];
    L.style.setProperty('--flow', p?.accent || '#7dffea');
    L.classList.add('flow');
    son.public_(0.02);
    const battre = () => { if (!enPause && !fini) { ton(52, 0.22, { vol: 0.32, glisse: -18 }); setTimeout(() => ton(48, 0.18, { vol: 0.22, glisse: -14 }), 190); } };
    battre(); coeur = setInterval(battre, 820);
    BRUITS.vision();
    titre.innerHTML = `<small>${echap(p?.nom || '')}</small>FLOW`;
    titre.classList.add('flow'); titre.classList.remove('cache');
    await attendre(1700);
    titre.classList.add('cache'); titre.classList.remove('flow');
  }

  /* ---- Le Classement : les lignes arrivent une à une, les éliminés sont barrés ---- */
  async function montrerClassement(c) {
    const box = $('.vs-classement');
    const lignes = [];
    let prec = 0;
    for (const [rang, cle, pts, out] of c.classement) {
      if (rang > prec + 1) lignes.push('<li class="vs-cl-saut">⋮</li>');
      const j = JOUEURS[cle], moi = cle === 'isaac';
      lignes.push(`<li class="${out ? 'out' : ''}${moi ? ' moi' : ''}"><b>${rang}</b><span>${echap(j?.nom || cle)}</span><small>${j?.club || ''}</small><i>${pts} ${echap(c.unite || 'pts')}</i>${out ? '<em>ÉLIMINÉ</em>' : ''}</li>`);
      prec = rang;
    }
    box.innerHTML = `<h3>${echap(c.titre || 'LE CLASSEMENT')}</h3><ol>${lignes.join('')}</ol>`;
    box.classList.remove('cache');
    BRUITS.choc();
    const items = [...box.querySelectorAll('li')];
    for (const li of items) { if (fini) break; li.classList.add('la'); if (li.classList.contains('out')) BRUITS.choc(); else BRUITS.case(); await attendre(li.classList.contains('out') ? 650 : 260, { passable: false }); }
    await attendre(2600);
    box.classList.add('cache');
  }

  /* ---- Le déroulé ---- */
  function progres() { $('.vs-prog s').style.width = `${Math.round((sceneCourante / total) * 100)}%`; }
  async function derouler() {
    for (let i = depart; i < total && !fini; i++) {
      sceneCourante = i; progres();
      const sc = episode.scenes[i];
      nousCourant = sc.nous || 'moineaux';
      if (sc.match) {
        effectifsCourants = equipesDuMatch(sc).map((k) => CLUBS[k].joueurs.map((j) => j.cle));
        L.classList.add('en-match');
        planche.innerHTML = ''; nCases = 0; pageLieu = '';
        await jouerMatch(sc);
        L.classList.remove('en-match');
      } else {
        fermerStade();
        for (const c of sc.plans) { if (fini) break; if (c.classement) await montrerClassement(c); else await jouerCase(c, sc.lieu, false); }
      }
    }
    if (!fini) arreter(true);
  }

  function arreter(complet) {
    if (fini) return;
    fini = true;
    cancelAnimationFrame(boucle);
    removeEventListener('keydown', clavier);
    fermerStade();
    L.remove();
    fin?.(complet, sceneCourante);
  }

  // L'ouverture : le titre de l'épisode.
  (async () => {
    titre.innerHTML = `<small>VESTIAIRE · SAISON ${episode.s} · ÉPISODE ${episode.n}</small>${echap(episode.titre)}`;
    titre.classList.remove('cache'); titre.classList.add('ouverture');
    BRUITS.choc();
    await attendre(2600);
    titre.classList.add('cache'); titre.classList.remove('ouverture');
    derouler();
  })();

  return { arreter: () => arreter(false), lieux: LIEUX };
}

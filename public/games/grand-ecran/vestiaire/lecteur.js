/**
 * VESTIAIRE — le lecteur d'un épisode.
 * Les planches : des cases de manga qui arrivent une à une (visage SVG, bulle ou pensée, trame, traits d'impact).
 * Les matchs : le rendu 3D de PLEIN STADE, avec du vrai jeu (le moteur du foot, l'ordinateur des deux côtés)
 * et des actions mises en scène (shared/vestiaire/chore.js). Juste avant les frappes décisives, l'arrêt sur image :
 * l'image passe en noir et blanc, la Ligne s'allume du pied du tireur jusqu'au filet, le monologue s'affiche.
 * Toucher l'écran passe à la case suivante ; ⏸ met en pause ; ✕ quitte (la reprise est gardée).
 */

import { PERSOS, CLUBS, preterClubs } from '../../../shared/vestiaire/clubs.js';
import { bonusRang } from '../../../shared/vestiaire/etoffer.js';
import { equipesDuMatch, LIEUX, connusJusqua } from '../../../shared/vestiaire/serie.js';
import { choregraphie } from '../../../shared/vestiaire/chore.js';
import { jeuFini, raccorder } from '../../../shared/vestiaire/raccord.js';
import { crisDe } from '../../../shared/vestiaire/cris.js';
import { visage } from './visage.js';
import { preparerImages, imagePerso, imageDecor, detourer, prevoirImages, insert } from './images.js';
import { creerJoueurAnime } from './joueur-anime.js';
import { creerContacts } from './contacts.js';
import * as voix from './voix.js';
import { volume } from '../js/reglages.js';
import { jouerGenerique, jouerTheme } from './generique.js';
import { EQUIPE } from '../../../shared/foot/equipes.js';
import { creerMatch, pas } from '../../../shared/foot/match.js';
import { creerRendu } from '../../plein-stade/foot/js/trois/rendu3d.js';
import { ecussonSVG, tenues } from '../../plein-stade/commun/ecusson.js';
import * as son from '../../plein-stade/commun/son.js';

preterClubs(EQUIPE);
const JOUEURS = {};
/** Les terrains de l'histoire → les stades 3D de PLEIN STADE (le Cercle de pierre, la cour du Fort, le grand stade du continent). */
const STADE_3D = { cercle: 'toit', cour: 'halle', continent: 'chaudron' };
const stade3d = (s) => STADE_3D[s] || s || 'halle';
/** La tenue d'un personnage sur son portrait : le maillot de l'équipe de la saison s'il en est, sinon de son premier club. */
function tenueDe(qui, nous) {
  if (qui === 'lhermitte') return '#2a2f3a';
  if (qui === 'desmarais' || qui === 'lou') return '#5a4a3a';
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
  const g = a.createGain(); g.gain.value = vol * volume('musique');
  s.connect(f).connect(g).connect(a.destination); s.start();
}
function ton(freq, duree, { vol = 0.15, glisse = 0, type = 'sine' } = {}) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(); o.type = type; o.frequency.value = freq;
  if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + glisse), a.currentTime + duree);
  const g = a.createGain(); g.gain.setValueAtTime(Math.max(0.0011, vol * volume('musique')), a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + duree);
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
/* Les plans d'anime : au ras du sol, collés aux joueurs, grand-angle, le ballon énorme au premier plan.
   [position, visée, focale] dans le repère du moteur (x, y, hauteur). */
function plan(cam, v, ch) {
  const s = ch.sens, b = v.ballon;
  const p = v.joueurs[ch.qui] || { x: b.x, y: b.y };
  const cote = p.y > 0 ? 1 : -1;
  const borne = (x) => Math.max(-19.5, Math.min(19.5, x));
  switch (cam) {
    // La course : la caméra file devant le ballon, au ras de la pelouse, les joueurs arrivent sur nous.
    case 'tele': case 'course': return [[borne(b.x + s * 6), b.y + cote * 1.6, 0.8], [b.x, b.y, 1.38], 52];
    // Le suivi : de côté et un peu derrière, bas, le ballon au premier plan.
    case 'suivi': return [[borne(b.x - s * 3.4), b.y + cote * 2.6, 0.9], [b.x + s * 2.5, b.y, 0.85], 50];
    // Le duel de face : contre-plongée sur le joueur.
    case 'face': return [[p.x + s * 3.3, p.y + cote * 1.2, 0.8], [p.x, p.y, 1.25], 46];
    // La frappe : derrière le ballon, collé au sol, le but au fond.
    case 'derriere': return [[p.x - s * 1.9, p.y + cote * 0.7, 0.45], [s * 20, p.y * 0.25, 1.3], 58];
    case 'but': return [[s * 24.5, b.y * 0.4 + 2, 1.2], [b.x - s * 2, b.y, 0.9], 44];
    case 'cloche': return [[p.x - s * 2.8, p.y + cote * 2.6, 0.5], [(b.x + p.x) / 2, (b.y + p.y) / 2, Math.max(1.3, b.z * 0.75)], 58];
    case 'duel': {
      // De côté, les deux joueurs face à face.
      const o = v.joueurs[ch.contre] || p, mx = (p.x + o.x) / 2, my = (p.y + o.y) / 2;
      let dx = o.x - p.x, dy = o.y - p.y;
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      const sg = (my > 0 ? -1 : 1) * (Math.sign(dx) || 1);
      const rec = Math.max(3.8, n * 0.95 + 1.6);
      return [[mx - dy * rec * sg, my + dx * rec * sg, 1.05], [mx, my, 1.25], 44];
    }
    case 'celebration': return [[p.x - s * 3.6, p.y - cote * 2.6, 0.9], [p.x, p.y, 1.5], 46];
    case 'reaction': return [[p.x - s * 3.4, p.y - cote * 2.8, 1.1], [p.x, p.y, 1.3], 44];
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
    <svg class="vs-defs" width="0" height="0" aria-hidden="true"><filter id="vs-feu" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="2" seed="4" result="bruit"/><feOffset in="bruit" dy="0" result="monte"><animate attributeName="dy" from="0" to="-220" dur="1.6s" repeatCount="indefinite"/></feOffset><feDisplacementMap in="SourceGraphic" in2="monte" scale="38" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
    <div class="vs-aura cache"><b></b><b class="coeur"></b><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="vs-vitesse"></div>
    <svg class="vs-lignes" xmlns="http://www.w3.org/2000/svg"></svg>
    <div class="vs-tableau cache"></div>
    <div class="vs-vision cache"></div>
    <div class="vs-cine"></div>
    <div class="vs-classement cache"></div>
    <div class="vs-titre cache"></div>
    <div class="vs-insert cache"></div>
    <div class="vs-lumiere"></div>
    <div class="vs-planche"></div>
    <div class="vs-barre"><button class="vs-b" data-k="pause" aria-label="Pause">⏸</button><span class="vs-ep">${episode.bandeAnnonce ? echap(episode.titre) : `S${episode.s} · É${episode.n} · ${echap(episode.titre)}`}</span><button class="vs-b" data-k="prec" title="Scène précédente (Maj + ←)">⏮</button><div class="vs-prog"><s></s><span class="vs-bulle cache"></span></div><button class="vs-b" data-k="suiv" title="Scène suivante (Maj + →)">⏭</button><span class="vs-num"></span><button class="vs-b" data-k="quitter" aria-label="Quitter">✕</button></div>
    <div class="vs-pause cache"><b>PAUSE</b><small>Touche pour reprendre</small></div>`;
  hote.appendChild(L);
  const $ = (c) => L.querySelector(c);
  const planche = $('.vs-planche'), lignes = $('.vs-lignes'), tableau = $('.vs-tableau'), titre = $('.vs-titre'), visionEl = $('.vs-vision');

  let fini = false, enPause = false, passer = null, sceneCourante = depart;
  // saut : la scène où l'on veut aller (⏮ ⏭, la barre, ← →) ; tout ce qui se joue s'arrête dès qu'il est posé.
  let saut = null, iPlan = 0, debutScene = performance.now(), gen = null, scenesFinies = false, musique = null;
  const coupe = () => fini || saut !== null;
  // ← → : de petits pas. avance : le moment en cours (une réplique, une action) s'arrête ; navJeu : ±5 s dans le vrai jeu ;
  // departPlan : la scène reprend à ce moment-là (après un retour en arrière).
  let avance = false, navJeu = null, departPlan = 0, debutPlan = performance.now();
  const fuite = () => coupe() || avance;
  const total = episode.scenes.length;

  /* ---- Le temps : pause et « passer » ---- */
  const attendre = (ms, { passable = true } = {}) => new Promise((res) => {
    let reste = ms, prec = performance.now();
    const tic = () => {
      if (fuite()) { passer = null; return res('fin'); }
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
    if (b?.dataset.k === 'prec') { precedente(); return; }
    if (b?.dataset.k === 'suiv') { allerA(sceneCourante + 1); return; }
    if (e.target.closest('.vs-prog')) { allerA(sceneA(fraction(e))); return; }
    if (b?.dataset.k === 'pause' || (enPause && !b)) { enPause = !enPause; $('.vs-pause').classList.toggle('cache', !enPause); return; }
    if (passer) passer();
  });
  const clavier = (e) => {
    if (e.key === 'Escape') { arreter(false); return; }
    if (gen) { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); gen.arreter(); } return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (enPause) { enPause = false; $('.vs-pause').classList.add('cache'); } else if (passer) passer(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) allerA(sceneCourante + 1); else avancer(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) precedente(); else reculer(); }
    else if (e.key === 'p') { enPause = !enPause; $('.vs-pause').classList.toggle('cache', !enPause); }
  };
  addEventListener('keydown', clavier);

  /* ---- La 3D ---- */
  let R = null, boucle = 0, vueCourante = null, image = null, dernier = performance.now();
  function anim() {
    if (fini) return;
    // La pause coupe aussi les voix (le son reprend où il s'était arrêté).
    if (ctx) { if (enPause && ctx.state === 'running') ctx.suspend(); else if (!enPause && ctx.state === 'suspended' && !son.estMuet()) ctx.resume(); }
    const t = performance.now(), dt = Math.min(0.05, (t - dernier) / 1000);
    dernier = t;
    if (R) {
      const r = image && !enPause ? image(dt) : null;
      if (r) vueCourante = r.vue;
      if (vueCourante) R.afficher(vueCourante, enPause ? 0 : dt, r?.vitesse ?? 1);
    }
    majAura();
    boucle = requestAnimationFrame(anim);
  }
  boucle = requestAnimationFrame(anim);

  /* ---- L'aura (le Flow, la vision, les frappes) : des flammes à la couleur du joueur, qui le suivent à l'écran ---- */
  const auraEl = $('.vs-aura');
  let aura = null, auraFlow = null;
  function majAura() {
    const p = aura && R && vueCourante ? vueCourante.joueurs[aura.idx] : null;
    if (!p || p.absent) { auraEl.classList.add('cache'); return; }
    const a = R.versEcran(p.x, p.y, 0), b = R.versEcran(p.x, p.y, 2.1);
    const h = Math.abs(a.y - b.y);
    if (!Number.isFinite(h) || h < 6 || h > L.clientHeight * 3) { auraEl.classList.add('cache'); return; }
    auraEl.classList.remove('cache');
    auraEl.style.cssText = `left:${a.x}px;top:${a.y}px;height:${h * 1.55}px;width:${h * 1.15}px;--au:${aura.couleur}`;
  }
  const auraDe = (cle) => { const idx = indexDe(cle); return idx >= 0 && PERSOS[cle] ? { idx, couleur: PERSOS[cle].accent } : null; };
  /** L'image d'impact : l'image se fige en négatif une fraction de seconde, traits de vitesse, la caméra tremble. */
  function impact(fort = 1) {
    L.classList.remove('impact'); void L.offsetWidth; L.classList.add('impact');
    R?.secouer?.(0.18 + fort * 0.22);
    clearTimeout(impact.t); impact.t = setTimeout(() => L.classList.remove('impact'), 700);
  }
  /** Les positions entre deux images du moteur (60 par seconde) : les joueurs glissent au lieu de sauter. */
  const instant = (m) => ({ j: m.joueurs.map((p) => [p.x, p.y]), b: [m.ballon.x, m.ballon.y, m.ballon.z] });
  function lisser(m, av, al) {
    const v = { ...m, actifs: [-1, -1], humeurs: null, heros: -1, tab: false };
    if (!av) return v;
    const lp = (a, b) => (Math.abs(b - a) > 3 ? b : a + (b - a) * al);
    v.joueurs = m.joueurs.map((p, i) => ({ ...p, x: lp(av.j[i][0], p.x), y: lp(av.j[i][1], p.y) }));
    v.ballon = { ...m.ballon, x: lp(av.b[0], m.ballon.x), y: lp(av.b[1], m.ballon.y), z: lp(av.b[2], m.ballon.z) };
    return v;
  }

  function ouvrirStade(sc, entr = false) {
    fermerStade();
    const cles = equipesDuMatch(sc), ids = cles.map((k) => CLUBS[k].id);
    // Les absents laissent leur place aux remplaçants (sc.effectifs, etoffer.js) : le moteur et le rendu prennent l'équipe du jour.
    const effectifs = sc.effectifs || cles.map((k) => CLUBS[k].joueurs.map((j) => j.cle));
    const eqs = cles.map((k, e) => { const c = CLUBS[k]; return { ...c, joueurs: effectifs[e].map((cle) => [...c.joueurs, ...c.banc].find((j) => j.cle === cle)) }; });
    const avant = ids.map((id) => EQUIPE[id]);
    ids.forEach((id, e) => { EQUIPE[id] = eqs[e]; });
    const kits = tenues(eqs[0], eqs[1]);
    // Les contacts entre joueurs et les gestes de chacun (son arme).
    const armes = eqs.flatMap((eq) => eq.joueurs.map((j) => PERSOS[j?.cle]?.arme || null));
    const retouche = creerContacts(armes, { choc: (f) => bruit(0.09, { freq: 240, q: 1.1, vol: 0.09 * f, type: 'lowpass' }) });
    R = creerRendu($('.vs-3d'), { stade: stade3d(sc.stade), equipes: eqs, kits, qualite, joueur: creerJoueurAnime, retouche });
    const m = R ? creerMatch({ equipes: ids, graine: (episode.n * 977 + sceneCourante * 131) >>> 0, minutes: 90, controles: ['ia', 'ia'], niveaux: [2, 2], ...(entr ? { entrainement: { nous: 5, eux: 5, gardiens: [true, true], immobiles: false } } : {}) }) : null;
    ids.forEach((id, e) => { EQUIPE[id] = avant[e]; });
    if (!R) return null;
    // En match, pas de but hors scénario (le score est celui de l'histoire) ; à l'entraînement (pas de score), on marque pour de vrai.
    m.sansBut = !entr;
    // Le classement compte aussi dans le jeu libre : un joueur bien classé court plus vite, dribble, passe et frappe mieux.
    const rangs = new Map(Object.entries(episode.rangs || {}));
    for (const p of m.joueurs) {
      const b = bonusRang(effectifs[p.e]?.[p.i], rangs);
      if (b) for (const k of Object.keys(p.n)) p.n[k] = Math.max(30, Math.min(99, p.n[k] + b));
    }
    for (let k = 0; k < 400; k++) pas(m);
    vueCourante = { ...m, actifs: [-1, -1], humeurs: null, heros: -1, tab: false };
    R.camera('tele', true);
    son.public_(entr ? 0.05 : 0.45);
    return { ids, eqs, kits, m, fige: false, orbite: entr ? Math.random() * 6 : null, effectifs, entr };
  }
  function fermerStade() {
    clearInterval(coeur); coeur = 0; L.classList.remove('flow');
    aura = auraFlow = null; auraEl.classList.add('cache');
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
  let nCases = 0, pageLieu = '', nousCourant = 'grise', avant = null;   // avant : la case d'avant (pour l'écran partagé)
  function nouvellePage(lieu, surMatch) {
    planche.innerHTML = '';
    planche.className = `vs-planche ${surMatch ? 'sur-match' : 'plan'}`;
    nCases = 0; pageLieu = lieu;
  }
  async function jouerCase(c, lieu, surMatch) {
    if (fuite()) return;
    const [qui, ex, texte, opts = ''] = c;
    const o = new Set(opts.split(' ').filter(Boolean));
    if (nCases >= 1 || pageLieu !== lieu) nouvellePage(lieu, surMatch);
    nCases++;
    const p = PERSOS[qui];
    const pense = /^\(.*\)$/.test(texte);
    const txt = pense ? texte.slice(1, -1) : texte;
    // Dans le petit rond des sous-titres, toujours le visage entier (le gros plan sur les yeux n'y tient pas).
    const cadre = surMatch ? 'gros' : o.has('yeux') ? 'yeux' : o.has('gros') ? 'gros' : 'buste';
    const k = el('div', `vs-case lieu-${lieu} ex-${ex} cadre-${cadre}${o.has('choc') ? ' choc' : ''}${o.has('vitesse') ? ' vitesse' : ''}${o.has('noir') ? ' noir' : ''}${o.has('sfx') ? ' sfx' : ''}${!p ? ' recit' : ''}${ex === 'ego' ? ' ego' : ''}${nCases % 2 === 0 ? ' inverse' : ''}`);
    if (p) k.style.setProperty('--accent', p.accent);
    const tenue = tenueDe(qui, nousCourant);
    const boite = o.has('sfx') ? `<div class="vs-sfx">${echap(txt)}</div>`
      : `<div class="vs-texte ${p ? (pense ? 'pensee' : 'bulle') : 'recitatif'}">${p && !pense ? `<small>${p.nom.split(' ')[0]}</small>` : ''}<span></span></div>`;
    const enFeu = p && (ex === 'ego' || auraFlow?.cle === qui);
    if (enFeu) k.classList.add('en-feu');
    // Une image d'anime si l'utilisateur l'a fournie (sur un décor peint), sinon le visage dessiné.
    const srcImg = p ? imagePerso(qui, ex) : null;
    const img = srcImg ? await detourer(srcImg) : null;
    const decor = !surMatch ? imageDecor(lieu) : null;
    if (img) k.classList.add('anime');
    if (decor) k.classList.add('avec-decor');
    // Une réaction (choc) juste après la réplique d'un autre : l'écran se partage en diagonale, les deux visages.
    const duo = !surMatch && !img && p && ex === 'choc' && avant && avant.lieu === lieu && avant.qui !== qui && PERSOS[avant.qui];
    if (duo) k.classList.add('duo');
    const portrait = img ? `<img src="${img}" alt="">` : p ? visage(p, ex, { cadre, tenue, id: `${qui}${Math.random().toString(36).slice(2, 7)}` }) : '';
    k.innerHTML = `${decor ? `<div class="vs-decor" style="background-image:url('${decor}')"></div>` : ''}${p ? `<div class="vs-visage${img ? ' vs-img' : ''}">${enFeu ? '<div class="vs-aura-p"></div>' : ''}${portrait}</div>` : ''}${duo ? `<div class="vs-avant">${visage(PERSOS[avant.qui], avant.ex === 'ego' ? 'ego' : 'serieux', { cadre: 'buste', tenue: tenueDe(avant.qui, nousCourant), id: `a${avant.qui}${Math.random().toString(36).slice(2, 7)}` })}</div><div class="vs-coupure"></div>` : ''}${!surMatch && !duo && (o.has('choc') || ex === 'ego') ? '<div class="vs-eclair"></div>' : ''}${boite}`;
    avant = p && !surMatch ? { qui, ex, lieu } : null;
    planche.appendChild(k);
    if (o.has('choc') || o.has('sfx')) BRUITS.choc(); else BRUITS.case();
    // La voix (si elle est enregistrée) : on attend qu'elle ait fini avant la case suivante.
    const t0 = performance.now(), dv = o.has('sfx') ? 0 : await voix.dire(audio(), qui, texte);
    requestAnimationFrame(() => k.classList.add('la'));
    // Le texte s'écrit, puis on laisse le temps de le lire.
    const span = k.querySelector('.vs-texte span');
    if (!surMatch) { const svg = k.querySelector('.vs-visage svg'); if (svg && cadre !== 'yeux') svg.setAttribute('preserveAspectRatio', `${nCases % 2 ? 'xMinYMax' : 'xMaxYMax'} meet`); }
    if (span && p && !pense) k.classList.add('parle');
    if (span) {
      let i = 0, vite = false;
      passer = () => { vite = true; };
      await new Promise((res) => {
        const tic = () => {
          if (fuite()) return res();
          if (!enPause) i += vite ? txt.length : 1.4;
          span.textContent = txt.slice(0, Math.floor(i));
          if (i >= txt.length) return res();
          setTimeout(tic, 22);
        };
        tic();
      });
      k.classList.remove('parle');
    }
    await attendre(Math.max(o.has('sfx') ? 1100 : 1100 + txt.length * 42, dv * 1000 + 350 - (performance.now() - t0)));
  }

  /* ---- Un match ---- */
  async function jouerMatch(sc) {
    const S = ouvrirStade(sc, !!sc.opposition);
    if (!S) { for (const p of sc.plans) if (Array.isArray(p)) await jouerCase(p, 'terrain', false); return; }
    // Un duel ou un exercice (actions avec `seuls`) : seuls ses joueurs sont sur le terrain, pas de vrai match autour.
    const duel = sc.plans.find((p) => p && p.a && p.seuls);
    if (duel) { S.fige = true; S.duel = true; vueCourante = choregraphie(duel, S.effectifs).etat(0); }
    let score = [0, 0], min = 0;
    S.sc = sc;
    if (S.entr) { S.score = [0, 0]; majTableau(S, sc, S.score, 0); }   // l'entraînement compte ses buts
    else if (!sc.plans.some((p) => p.score)) tableau.classList.add('cache');
    // L'équipe qui attaque dans la prochaine action : le vrai jeu attend qu'elle ait le ballon.
    const equipeDe = (cle) => S.effectifs.findIndex((l) => l.includes(cle));
    for (const [ip, p] of sc.plans.entries()) {
      if (coupe()) return;
      iPlan++; progres(); avance = false; debutPlan = performance.now();
      if (ip < departPlan) { if (p && p.score) { score = p.score; if (p.min) min = p.min; majTableau(S, sc, score, min); } continue; }
      if (Array.isArray(p)) { ambiance(S, 0.3, p[0]); await jouerCase(p, 'match', true); image = null; planche.innerHTML = ''; nCases = 0; continue; }
      if (await special(p)) continue;
      if ('flow' in p) { await flow(p.flow); continue; }
      if (p.score) { score = p.score; if (p.min) min = p.min; majTableau(S, sc, score, min); continue; }
      if (p.sifflet) { son.sifflet(p.sifflet, p.sifflet === 3); await attendre(p.sifflet === 3 ? 1400 : 500); continue; }
      if (p.titre) {
        titre.textContent = p.titre; titre.classList.remove('cache'); BRUITS.choc();
        await attendre(1800); titre.classList.add('cache'); continue;
      }
      if (p.jeu && !S.duel) {
        const suiv = p.a ? p : sc.plans.slice(ip + 1).find((x) => x && (x.a || x.jeu));
        await jouerJeu(S, p.jeu, suiv?.a ? equipeDe(suiv.qui) : -1);
        S.fige = false;
      }
      if (p.a) {
        // L'action part d'où en est le jeu (positions, porteur) : pas de téléportation, pas de coupure.
        const depuis = S.duel ? null : { joueurs: S.m.joueurs.map((q) => [q.x, q.y]), ballon: [S.m.ballon.x, S.m.ballon.y], porteur: S.m.ballon.porteur };
        const ch = await jouerAction(S, p, depuis);
        if (S.entr && p.a === 'but' && p.issue === 'but') { S.score[equipeDe(p.qui)]++; majTableau(S, sc, S.score, 0); }
        // Le vrai jeu repartira d'où l'action s'est arrêtée (le gardien relance, le défenseur repart…).
        if (ch && !S.duel) raccorder(S.m, ch.etat(ch.duree), ch.suite);
        // Après un but, on repart de l'engagement : là, une coupure franche, comme à la télé.
        S.apresBut = ch?.suite?.engagement !== undefined;
        S.fige = true;
      }
    }
    await attendre(300);
    fermerStade();
  }

  /** Du vrai jeu : l'ordinateur des deux côtés, la caméra télé. On coupe avant un but (le scénario décide des buts). */
  async function jouerJeu(S, secondes, equipe = -1) {
    let m = S.m;
    if (m.phase !== 'jeu') { for (let k = 0; k < 600 && m.phase !== 'jeu'; k++) pas(m); }
    R.camera('tele', true);
    let acc = 0, t = 0, stop = false, av = null, camT = 0, suivi = false;
    let copies = [], copieT = 0, criEnCours = false, prochainCri = 1.2 + Math.random() * 1.5;
    image = (dt) => {
      acc += dt; t += dt; camT += dt;
      if (t >= copieT) { copies.push({ t, m: structuredClone(m) }); if (copies.length > 45) copies.shift(); copieT = t + 1; }
      // Ça parle pendant le jeu : toutes les 2 à 5 s, selon ce qui se passe.
      if (!criEnCours && !enPause && t >= prochainCri && t < secondes - 1.5) {
        criEnCours = true;
        crier(m).finally(() => { criEnCours = false; prochainCri = t + 2 + Math.random() * 3; });
      }
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        av = instant(m);
        if (m.phase !== 'jeu' && m.phase !== 'engagement' && !(S.entr && m.phase === 'but')) { stop = true; break; }
        // En match, pas de but « hors scénario » : le moteur joue sans but (m.sansBut), le gardien ou le poteau s'interpose.
        const evs = pas(m);
        R.evenements(S.entr ? evs : evs.filter((e) => e.type !== 'but'), m);
        for (const ev of evs) if (S.entr && ev.type === 'but') { son.but(); S.score[ev.equipe]++; majTableau(S, S.sc, S.score, 0); }
        for (const ev of evs) if (ev.type === 'tir') son.frappe(0.6); else if (ev.type === 'tacle') son.tacle(); else if (ev.type === 'arret') { son.arret(); son.occasion(); } else if (ev.type === 'poteau') son.poteau();
      }
      const v = lisser(m, av, Math.min(1, acc * 60));
      // La caméra change de place toutes les 4 à 5 s : la vue télé, puis au ras du ballon, derrière celui qui attaque.
      if (camT > (suivi ? 4.5 : 2.8)) { camT = 0; suivi = !suivi; if (!suivi) R.camera('tele', true); }
      if (suivi) {
        const b = v.ballon, por = m.ballon.porteur;
        const sn = por >= 0 ? m.equipes[m.joueurs[por].e].sens : (m.ballon.vx >= 0 ? 1 : -1);
        const cote = b.y > 0 ? -1 : 1;
        // Si un joueur se trouve entre la caméra et le ballon, elle monte et recule (jamais dans un corps).
        const cx = Math.max(-25, Math.min(25, b.x - sn * 4)), cy = b.y + cote * 3.2;
        const gene = v.joueurs.some((q, k) => {
          if (q.absent || k === por) return false;
          const vx = b.x - cx, vy = b.y - cy, L2 = vx * vx + vy * vy || 1;
          const u = Math.max(0, Math.min(1, ((q.x - cx) * vx + (q.y - cy) * vy) / L2));
          return u < 0.8 && Math.hypot(q.x - cx - u * vx, q.y - cy - u * vy) < 1.1;
        });
        const haut = gene ? 4.2 : 1.4, rec = gene ? 1.6 : 1;
        R.cadrer([Math.max(-25, Math.min(25, b.x - sn * 4 * rec)), b.y + cote * 3.2 * rec, haut], [b.x + sn * 3, b.y * 0.85, 0.9], camT < 0.02, 50);
      }
      return { vue: v };
    };
    // Pas de coupure au milieu d'une occasion : on attend un moment calme, et que l'équipe de l'action suivante ait le ballon.
    navJeu = (d) => {
      if (d > 0) {
        if (t + d > secondes + 6) return false;
        for (let k = 0; k < d * 60 && (m.phase === 'jeu' || m.phase === 'engagement' || (S.entr && m.phase === 'but')); k++) pas(m);
        t += d; copieT = t; av = null; voix.couper();
        return true;
      }
      const c = [...copies].reverse().find((x) => x.t <= t + d);
      if (!c) return false;
      m = structuredClone(c.m); S.m = m; t = c.t; copies = copies.filter((x) => x.t < c.t); copieT = t; av = null; voix.couper();
      return true;
    };
    while (!jeuFini(m, t, secondes, equipe) && !stop && !fuite()) await attendre(100, { passable: false });
    navJeu = null;
    // La phrase en cours finit avant l'action suivante.
    while (criEnCours && !coupe()) await attendre(50, { passable: false });
    image = null;
    S.apresBut = false;
  }

  /** Ce qui se dit pendant le vrai jeu : le défenseur collé au porteur le provoque et le porteur répond (ou pense),
   *  un coéquipier démarqué demande le ballon, ou un défenseur donne une consigne. Les phrases : crisDe (cris.js). */
  async function crier(m) {
    const vivants = m.joueurs.filter((p) => !p.absent);
    const b = m.ballon, por = b.porteur >= 0 ? m.joueurs[b.porteur] : null;
    const ecart = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    const hasard = (l) => l[Math.floor(Math.random() * l.length)];
    const EX = { defi: 'serieux', reponse: 'sourire', appel: 'neutre', consigne: 'serieux', pensee: 'serieux' };
    const dire = async (p, genre) => {
      const k = cleDe(p.id), l = k && crisDe(k)[genre];
      if (!l?.length || fuite()) return false;
      await jouerCase([k, EX[genre], hasard(l)], 'match', true);
      planche.innerHTML = ''; nCases = 0;
      return true;
    };
    if (por && por.i > 0) {
      const d = vivants.filter((q) => q.e !== por.e && q.i > 0).sort((x, y) => ecart(x, por) - ecart(y, por))[0];
      if (d && ecart(d, por) < 3.5 && Math.random() < 0.75) {
        if (Math.random() < 0.3 && (await dire(por, 'pensee'))) return;
        if ((await dire(d, 'defi')) && !fuite()) await dire(por, 'reponse');
        return;
      }
      const adv = vivants.filter((q) => q.e !== por.e);
      const libres = vivants.filter((q) => q.e === por.e && q.id !== por.id && q.i > 0 && adv.every((o) => ecart(o, q) > 3));
      if (libres.length && Math.random() < 0.7) { await dire(hasard(libres), 'appel'); return; }
      if (adv.length) await dire(hasard(adv), 'consigne');
      return;
    }
    if (vivants.length) await dire(hasard(vivants), 'consigne');
  }

  /** Une action mise en scène (avec l'arrêt sur image avant la frappe décisive). */
  async function jouerAction(S, a, depuis = null) {
    const ch = choregraphie(a, S.effectifs, depuis);
    const cleTireur = joueurCle(ch);
    // Pas de coupure entre le jeu et l'action (elle part d'où en est le jeu) ; seulement après un but, à l'engagement.
    if (S.apresBut) { S.apresBut = false; coupure(); }
    if (a.vision || cleTireur === auraFlow?.cle) aura = auraDe(cleTireur) || aura;
    let t = 0, camPrec = '', vision = a.vision ? ch.marques.find((x) => x.type === 'vision') : null;
    let face = a.repliques?.length ? ch.marques.find((x) => x.type === 'face') : null;
    const evs = ch.marques.filter((x) => x.type !== 'vision');
    let iev = 0, gel = false, ralenti = 0;
    image = (dt) => {
      if (!gel) t += dt * (ralenti > 0 ? 0.35 : 1);
      if (ralenti > 0) ralenti -= dt;
      const v = ch.etat(t);
      while (iev < evs.length && evs[iev].t <= t) {
        const ev = evs[iev++];
        R.evenements([ev], v);
        if (ev.type === 'tir') { son.frappe(ev.puissance ?? 0.7); if ((ev.puissance ?? 0.7) >= 0.55 || a.vision) impact(ev.puissance ?? 0.8); }
        else if (ev.type === 'passe') son.frappe(0.3);
        else if (ev.type === 'but') { son.filet(); son.but(); son.acclamation(1); ralenti = 0.5; impact(1.3); }
        else if (ev.type === 'arret') { son.arret(); son.occasion(); }
        else if (ev.type === 'poteau') son.poteau();
        else if (ev.type === 'tacle') son.tacle();
      }
      if (camForce) { R.cadrer(camForce[0], camForce[1], camForce[3], camForce[2]); camForce[3] = false; camPrec = ''; return { vue: v, vitesse: 1 }; }
      const cam = ch.camA(t);
      const pl = plan(cam, v, ch);
      if (pl) R.cadrer(pl[0], pl[1], cam !== camPrec, pl[2]); else if (camPrec !== cam) R.camera('tele', true);
      camPrec = cam;
      return { vue: v, vitesse: ralenti > 0 ? 0.35 : 1 };
    };
    while (t < ch.duree && !fuite()) {
      if (vision && t >= vision.t) {
        gel = true;
        await jouerVision(ch, vision, a.vision);
        vision = null; gel = false; ralenti = 0.9;
      }
      if (face && t >= face.t) {
        gel = true;
        await jouerFace(ch, face, a.repliques);
        face = null; gel = false;
      }
      await attendre(50, { passable: false });
    }
    await attendre(250, { passable: false });
    image = null;
    aura = auraFlow;
    return ch;
  }
  function coupure() {
    const d = $('.vs-3d');
    d.classList.remove('coupe'); void d.offsetWidth; d.classList.add('coupe');
    BRUITS.page();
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
    // La zone de tir : un cercle de feu au sol, sous le tireur.
    const zx = [R.versEcran(q.x - 1.8, q.y, 0), R.versEcran(q.x + 1.8, q.y, 0)], zy = [R.versEcran(q.x, q.y - 1.8, 0), R.versEcran(q.x, q.y + 1.8, 0)];
    const zc = R.versEcran(q.x, q.y, 0), zrx = Math.max(40, Math.hypot(zx[1].x - zx[0].x, zx[1].y - zx[0].y) / 2), zry = Math.max(14, Math.hypot(zy[1].x - zy[0].x, zy[1].y - zy[0].y) / 2);
    lignes.innerHTML = `<defs><filter id="vsl"><feGaussianBlur stdDeviation="4"/></filter></defs>
      <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${accent}" stroke-width="9" filter="url(#vsl)" opacity=".8" stroke-dasharray="${lg}" stroke-dashoffset="${lg}" class="vs-trait"/>
      <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#fff" stroke-width="2.5" stroke-dasharray="${lg}" stroke-dashoffset="${lg}" class="vs-trait"/>
      <circle cx="${b.x}" cy="${b.y}" r="0" fill="none" stroke="${accent}" stroke-width="3" class="vs-cible"/>
      <g class="vs-zone" style="transform-origin: ${zc.x}px ${zc.y}px"><ellipse cx="${zc.x}" cy="${zc.y}" rx="${zrx}" ry="${zry}" fill="${accent}" opacity=".35" filter="url(#vsl)"/><ellipse cx="${zc.x}" cy="${zc.y - zry * 0.25}" rx="${zrx}" ry="${zry * 1.15}" fill="none" stroke="${accent}" stroke-width="${zry * 0.7}" filter="url(#vs-feu)" opacity=".95"/><ellipse cx="${zc.x}" cy="${zc.y}" rx="${zrx}" ry="${zry}" fill="none" stroke="#fff" stroke-width="3"/></g>`;
    // Le visage du tireur, en bande sur les yeux.
    visionEl.innerHTML = `${PERSOS[cle] ? `<div class="vs-v-yeux">${visage(PERSOS[cle], 'ego', { cadre: 'yeux', id: `v${cle}${Date.now()}` })}</div>` : ''}<div class="vs-v-texte"></div>`;
    visionEl.classList.remove('cache');
    await attendre(500, { passable: false });
    const zone = visionEl.querySelector('.vs-v-texte');
    for (let k = 0; k < phrases.length && !coupe(); k++) {
      const ligne = el('p', '', echap(phrases[k]));
      zone.appendChild(ligne);
      requestAnimationFrame(() => ligne.classList.add('la'));
      if (k === phrases.length - 1) { lignes.classList.add('allumee'); BRUITS.ligne(); }
      const t0 = performance.now(), dv = fuite() ? 0 : await voix.dire(audio(), cle, phrases[k]);
      await attendre(Math.max(900 + phrases[k].length * 45, dv * 1000 + 250 - (performance.now() - t0)));
    }
    if (!lignes.classList.contains('allumee')) { lignes.classList.add('allumee'); BRUITS.ligne(); await attendre(700); }
    await attendre(400);
    visionEl.classList.add('cache');
    L.classList.remove('vision');
    lignes.classList.remove('allumee');
    lignes.innerHTML = '';
  }
  /** Le face-à-face : tout s'arrête, la caméra passe par-dessus l'épaule de l'un, puis de l'autre, à chaque réplique. */
  let camForce = null;   // [position, visée, focale, coupe franche ?] : impose la caméra à jouerAction
  async function jouerFace(ch, face, repliques) {
    L.classList.add('face');
    BRUITS.choc();
    const v = ch.etat(face.t);
    const qui = { [joueurCle(ch)]: ch.qui, [cleDe(ch.contre)]: ch.contre };
    for (const c of repliques) {
      if (coupe()) break;
      const k = qui[c[0]] ?? ch.qui, o = k === ch.qui ? ch.contre : ch.qui;
      const p = v.joueurs[k], q = v.joueurs[o];
      let dx = q.x - p.x, dy = q.y - p.y;
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      // Derrière l'épaule de celui qui écoute : on voit le visage de celui qui parle.
      camForce = [[q.x + dx * 1.2 - dy * 0.75, q.y + dy * 1.2 + dx * 0.75, 1.85], [p.x, p.y, 1.65], 34, true];
      await jouerCase(c, 'match', true);
      planche.innerHTML = ''; nCases = 0;
    }
    camForce = null;
    L.classList.remove('face');
  }
  // Retrouver la clé du tireur (pour son visage).
  let effectifsCourants = null;
  const cleDe = (i) => effectifsCourants?.[Math.floor(i / 5)]?.[i % 5];
  const joueurCle = (ch) => { const e = Math.floor(ch.qui / 5); return effectifsCourants?.[e]?.[ch.qui % 5]; };

  /* ---- Le Flow : le stade se tait, le cœur bat, l'image prend la couleur du joueur ---- */
  let coeur = 0;
  async function flow(cle) {
    clearInterval(coeur); coeur = 0;
    if (!cle) { L.classList.remove('flow'); son.public_(0.45); aura = auraFlow = null; return; }
    auraFlow = auraDe(cle); if (auraFlow) auraFlow.cle = cle;
    aura = auraFlow;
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
      const j = JOUEURS[cle], moi = cle === 'noe';
      lignes.push(`<li class="${out ? 'out' : ''}${moi ? ' moi' : ''}"><b>${rang}</b><span>${echap(j?.nom || cle)}</span><small>${j?.club || ''}</small><i>${pts} ${echap(c.unite || 'pts')}</i>${out ? '<em>ÉLIMINÉ</em>' : ''}</li>`);
      prec = rang;
    }
    box.innerHTML = `<h3>${echap(c.titre || 'LE CLASSEMENT')}</h3><ol>${lignes.join('')}</ol>`;
    box.classList.remove('cache');
    BRUITS.choc();
    const items = [...box.querySelectorAll('li')];
    for (const li of items) { if (coupe()) break; li.classList.add('la'); if (li.classList.contains('out')) BRUITS.choc(); else BRUITS.case(); await attendre(li.classList.contains('out') ? 650 : 260, { passable: false }); }
    await attendre(2600);
    box.classList.add('cache');
  }

  /* ---- La vie autour des dialogues : le jeu continue (au ralenti), la caméra va sur celui qui parle ---- */
  const indexDe = (cle) => { for (let e = 0; e < 2; e++) { const i = effectifsCourants?.[e]?.indexOf(cle) ?? -1; if (i >= 0) return e * 5 + i; } return -1; };
  function ambiance(S, vitesse, qui) {
    const m = S.m, idx = qui ? indexDe(qui) : -1, fige = S.fige;
    let acc = 0, tc = 0, premier = true, av = null;
    if (idx < 0 && S.orbite === null) R.camera('tele', true);
    image = (dt) => {
      tc += dt;
      // Après une action, les joies et les déceptions retombent au bout de 2,5 s (on ne fête pas pendant tout le dialogue).
      let v = fige && tc > 2.5 && vueCourante ? { ...vueCourante, humeurs: null, heros: -1 } : vueCourante;
      if (!fige) {
        acc += dt * vitesse;
        while (acc >= 1 / 60) {
          acc -= 1 / 60;
          av = instant(m);
          const evs = pas(m);
          R.evenements(evs.filter((e) => e.type !== 'but'), m);
          for (const ev of evs) if (ev.type === 'tir') son.frappe(0.5); else if (ev.type === 'tacle') son.tacle();
        }
        v = lisser(m, av, Math.min(1, acc * 60));
      }
      const p = idx >= 0 ? v.joueurs[idx] : null;
      if (p && !p.absent) {
        let dx = p.dx || 0, dy = p.dy || 0;
        const n = Math.hypot(dx, dy);
        if (n < 0.01) { dx = -Math.sign(p.x) || 1; dy = 0; } else { dx /= n; dy /= n; }
        const cote = 1.3 + Math.sin(tc * 0.35) * 0.5, rec = 4.8 - Math.min(0.8, tc * 0.1);
        // La caméra ne se met jamais dans un autre joueur ni derrière lui : parmi quelques angles autour de celui qui parle,
        // on garde le plus dégagé (choisi de nouveau toutes les 1,5 s, ou tout de suite si quelqu'un entre dans le champ).
        const degage = (ang) => {
          const c = Math.cos(ang), s = Math.sin(ang), ux = dx * c - dy * s, uy = dx * s + dy * c;
          const cx = p.x + ux * rec - uy * cote, cy = p.y + uy * rec + ux * cote;
          let min = 9;
          v.joueurs.forEach((q, k) => {
            if (k === idx || q.absent) return;
            // Distance du joueur au segment caméra → personnage.
            const vx = p.x - cx, vy = p.y - cy, L2 = vx * vx + vy * vy || 1;
            const u = Math.max(0, Math.min(1, ((q.x - cx) * vx + (q.y - cy) * vy) / L2));
            min = Math.min(min, Math.hypot(q.x - cx - u * vx, q.y - cy - u * vy) + (u > 0.85 ? 0.6 : 0));
          });
          return { cx, cy, min };
        };
        if (S.camAng === undefined || premier || tc - (S.camT || 0) > 1.5 || degage(S.camAng).min < 0.7) {
          let best = null;
          for (const ang of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
            const d = degage(ang), score = Math.min(d.min, 2.2) - Math.abs(ang) * 0.12;
            if (!best || score > best.score) best = { ang, score };
          }
          if (S.camAng === undefined || premier || best.ang !== S.camAng) { S.camAng = best.ang; }
          S.camT = tc;
        }
        const d = degage(S.camAng);
        R.cadrer([d.cx, d.cy, d.min < 0.7 ? 3.2 : 1.75], [p.x, p.y, 1.35], premier);
      } else if (S.orbite !== null) {
        const b = v.ballon, a = tc * 0.09 + S.orbite;
        R.cadrer([Math.cos(a) * 8.5, Math.sin(a) * 8.5, 3.4], [0, 0, 1], premier);
      }
      premier = false;
      return { vue: v, vitesse: fige ? 1 : vitesse };
    };
  }

  /** Une scène sur le terrain d'entraînement : on voit l'équipe s'entraîner en 3D, les dialogues se disent par-dessus. */
  async function jouerTerrain(sc) {
    L.classList.add('en-match');
    const S = ouvrirStade({ ...sc, match: 'entrainement', stade: sc.stade }, true);
    if (!S) { L.classList.remove('en-match'); for (const c of sc.plans) { if (coupe()) break; if (!(await special(c))) await jouerCase(c, 'terrain', false); } return; }
    // Pas de match qui sort de nulle part : seuls ceux qui parlent dans la scène sont sur le terrain, en cercle, le ballon posé à côté.
    const presents = [...new Set(sc.plans.filter(Array.isArray).map((p) => indexDe(p[0])).filter((i) => i >= 0))];
    const n = presents.length, rayon = 1.4 + n * 0.3;
    vueCourante = {
      ...S.m, actifs: [-1, -1], humeurs: null, heros: -1, tab: false,
      joueurs: S.m.joueurs.map((p, i) => {
        const k = presents.indexOf(i);
        if (k < 0) return { ...p, absent: true };
        const ang = (k / Math.max(1, n)) * Math.PI * 2 + 0.4;
        const x = Math.cos(ang) * rayon, y = Math.sin(ang) * rayon;
        return { ...p, absent: false, x, y, vx: 0, vy: 0, dx: -Math.cos(ang), dy: -Math.sin(ang), etat: 'normal', charge: 0 };
      }),
      ballon: { ...S.m.ballon, x: rayon + 1.2, y: -0.8, z: 0, vx: 0, vy: 0, vz: 0, porteur: -1, tir: null },
    };
    S.fige = true;
    ambiance(S, 1, null);
    if (!departPlan) await attendre(1800);
    for (const p of sc.plans) {
      if (coupe()) break;
      iPlan++; progres(); avance = false; debutPlan = performance.now();
      if (iPlan - 1 < departPlan) continue;
      if (await special(p)) continue;
      if (Array.isArray(p)) { ambiance(S, 0.45, p[0]); await jouerCase(p, 'terrain', true); planche.innerHTML = ''; nCases = 0; ambiance(S, 1, null); }
    }
    await attendre(500);
  }

  /** Les plans qui ne sont pas des cases : le Classement, un carton (bandes-annonces). */
  async function special(p) {
    if (p.classement) { await montrerClassement(p); return true; }
    if ('plan' in p) { await jouerInsert(p); return true; }
    if (p.carton) {
      titre.innerHTML = `<small>${echap(p.carton[0])}</small>${echap(p.carton[1])}`;
      titre.classList.remove('cache'); BRUITS.choc();
      await attendre(2100);
      titre.classList.add('cache');
      return true;
    }
    return false;
  }

  /** Un plan d'insert : la vidéo Sora ou l'image Midjourney du moment (si l'utilisateur l'a mise), plein cadre. Sinon, rien. */
  async function jouerInsert(p) {
    const f = insert(p.plan);
    if (!f) return;
    const box = $('.vs-insert');
    box.classList.remove('cache');
    if (f.video) {
      box.innerHTML = `<video src="${f.video}" playsinline autoplay${son.estMuet() ? ' muted' : ''}></video>`;
      const v = box.firstChild;
      v.volume = 0.55;
      let fin = false;
      const t = setInterval(() => { if (enPause && !v.paused) v.pause(); else if (!enPause && v.paused && !fin) v.play().catch(() => {}); }, 120);
      await Promise.race([new Promise((ok) => { v.onended = ok; v.onerror = ok; }), attendre(15000)]);
      fin = true; clearInterval(t); v.pause();
    } else {
      box.innerHTML = `<img src="${f.image}" alt="">`;
      await attendre((p.duree || 3.6) * 1000);
    }
    box.classList.add('cache');
    box.innerHTML = '';
  }

  /* ---- Naviguer dans l'épisode (comme au Cinéma de SCEAU) : ⏮ ⏭, un clic sur la barre, ← → ---- */
  const poids = episode.scenes.map((sc) => Math.max(1, sc.plans.length));
  const totalPoids = poids.reduce((a, b) => a + b, 0);
  const debuts = poids.map((_, i) => poids.slice(0, i).reduce((a, b) => a + b, 0) / totalPoids);
  $('.vs-prog').insertAdjacentHTML('beforeend', debuts.map((x, i) => (i ? `<i style="left:${(x * 100).toFixed(2)}%"></i>` : '')).join(''));
  function progres() {
    const f = (debuts[sceneCourante] ?? 1) + (sceneCourante < total ? Math.min(iPlan, poids[sceneCourante]) / totalPoids : 0);
    $('.vs-prog s').style.width = `${(Math.min(1, f) * 100).toFixed(1)}%`;
    $('.vs-num').textContent = `Scène ${Math.min(total, sceneCourante + 1)} / ${total}`;
  }
  const sceneA = (f) => { let i = 0; while (i + 1 < debuts.length && debuts[i + 1] <= f) i++; return i; };
  const fraction = (e) => { const b = $('.vs-prog').getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); };
  // La bulle ne dit que le lieu : rien de ce qui s'y passe.
  const nomScene = (i) => { const sc = episode.scenes[i]; return sc.match ? 'Match' : (LIEUX[sc.lieu] || ''); };
  function allerA(n) {
    if (fini || gen) return;
    saut = Math.max(0, Math.min(total, n));
    if (enPause) { enPause = false; $('.vs-pause').classList.add('cache'); }
    BRUITS.case();
  }
  function allerPlan(n, p) {
    if (fini || gen) return;
    saut = { s: Math.max(0, Math.min(total, n)), p: Math.max(0, p) };
    if (enPause) { enPause = false; $('.vs-pause').classList.add('cache'); }
    BRUITS.case();
  }
  // → : 5 s plus loin dans le vrai jeu, sinon le moment suivant (la réplique, l'action d'après).
  function avancer() {
    if (fini || gen) return;
    if (navJeu && navJeu(5)) { BRUITS.case(); return; }
    avance = true;
    voix.couper();
    if (enPause) { enPause = false; $('.vs-pause').classList.add('cache'); }
  }
  // ← : 5 s en arrière dans le vrai jeu ; sinon au début du moment en cours (s'il a commencé depuis plus de 2,5 s), ou le moment d'avant.
  function reculer() {
    if (fini || gen) return;
    if (navJeu && navJeu(-5)) { BRUITS.case(); return; }
    const ici = Math.max(0, iPlan - 1);
    if (performance.now() - debutPlan > 2500) allerPlan(sceneCourante, ici);
    else if (ici > 0) allerPlan(sceneCourante, ici - 1);
    else if (sceneCourante > 0) allerPlan(sceneCourante - 1, episode.scenes[sceneCourante - 1].plans.length - 1);
    else allerPlan(0, 0);
  }
  // ⏮ : au début de la scène si elle a commencé depuis plus de 3 s, sinon la scène d'avant.
  const precedente = () => allerA(performance.now() - debutScene > 3000 ? sceneCourante : sceneCourante - 1);
  const bulleNav = $('.vs-bulle');
  $('.vs-prog').addEventListener('mousemove', (e) => {
    const f = fraction(e), i = sceneA(f);
    bulleNav.textContent = `Scène ${i + 1}${nomScene(i) ? ` · ${nomScene(i)}` : ''}`;
    bulleNav.style.left = `${f * 100}%`;
    bulleNav.classList.remove('cache');
  });
  $('.vs-prog').addEventListener('mouseleave', () => bulleNav.classList.add('cache'));

  /** Tout remettre à zéro entre deux scènes (et quand on saute). */
  function nettoyer() {
    voix.couper();
    avance = false; navJeu = null;
    fermerStade();
    planche.innerHTML = ''; planche.className = 'vs-planche'; nCases = 0; pageLieu = '';
    $('.vs-classement').classList.add('cache'); visionEl.classList.add('cache');
    titre.className = 'vs-titre cache';
    lignes.innerHTML = ''; lignes.classList.remove('allumee');
    L.classList.remove('vision', 'voile', 'flow', 'en-match');
    passer = null;
  }

  /** Le générique de la saison (début ou fin). */
  async function generique(genre) {
    if (fini) return;
    gen = jouerGenerique(L, { saison: episode.s, genre, connus: connusJusqua(episode.id) });
    await gen.fin;
    gen = null;
  }

  /* ---- Le déroulé ---- */
  async function derouler() {
    let i = depart;
    await Promise.race([Promise.all([preparerImages(), voix.preparer()]), new Promise((r) => setTimeout(r, 1500))]);
    prevoirImages(episode.scenes.flatMap((sc) => sc.plans.filter(Array.isArray).map((c) => [c[0], c[1]])));
    while (i < total && !fini) {
      sceneCourante = i; iPlan = 0; debutScene = performance.now(); progres();
      const sc = episode.scenes[i];
      // Les voix de la scène se chargent d'avance.
      if (sc.effectifs && sc.plans.some((p) => p && p.jeu)) voix.prevoir(audio(), sc.effectifs.flat().flatMap((k) => Object.values(crisDe(k)).flat().map((t) => [k, t])));
      voix.prevoir(audio(), sc.plans.flatMap((p) => (Array.isArray(p) ? [[p[0], p[2]]] : [...(p.repliques || []).map((c) => [c[0], c[2]]), ...(p.vision || []).map((t) => [p.qui, t])])));
      nousCourant = sc.nous || 'grise';
      effectifsCourants = sc.effectifs || (sc.match || sc.lieu === 'terrain' ? equipesDuMatch(sc.match ? sc : { ...sc, match: 'entrainement' }).map((k) => CLUBS[k].joueurs.map((j) => j.cle)) : null);
      if (sc.match) {
        L.classList.add('en-match');
        await jouerMatch(sc);
      } else if (sc.lieu === 'terrain') {
        await jouerTerrain(sc);
      } else {
        for (const c of sc.plans) {
          if (coupe()) break;
          iPlan++; progres(); avance = false; debutPlan = performance.now();
          if (iPlan - 1 < departPlan) continue;
          if (!(await special(c))) await jouerCase(c, sc.lieu, false);
        }
      }
      nettoyer();
      if (saut !== null) { if (typeof saut === 'object') { i = saut.s; departPlan = saut.p; } else { i = saut; departPlan = 0; } saut = null; } else { i++; departPlan = 0; }
    }
    if (fini) return;
    sceneCourante = total; progres();
    scenesFinies = true;
    if (!episode.bandeAnnonce) await generique('ed');
    arreter(true);
  }

  function arreter(complet) {
    if (fini) return;
    fini = true;
    gen?.arreter(); musique?.stop(1); voix.couper(); if (ctx?.state === 'suspended' && !son.estMuet()) ctx.resume();
    cancelAnimationFrame(boucle);
    removeEventListener('keydown', clavier);
    fermerStade();
    L.remove();
    fin?.(complet || scenesFinies, sceneCourante);
  }

  // L'ouverture : le titre de l'épisode.
  (async () => {
    if (episode.bandeAnnonce) { musique = jouerTheme(episode.s, 'op'); derouler(); return; }
    if (depart === 0) await generique('op');
    if (fini) return;
    titre.innerHTML = `<small>VESTIAIRE · SAISON ${episode.s} · ÉPISODE ${episode.n}</small>${echap(episode.titre)}`;
    titre.classList.remove('cache'); titre.classList.add('ouverture');
    BRUITS.choc();
    await attendre(2600);
    titre.classList.add('cache'); titre.classList.remove('ouverture');
    derouler();
  })();

  return { arreter: () => arreter(false), lieux: LIEUX };
}

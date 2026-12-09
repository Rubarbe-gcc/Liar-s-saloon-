/**
 * ROQUE — l'écran d'analyse : bilan des deux joueurs, courbe d'avantage,
 * coups notés, meilleur coup en flèche, et la partie à rejouer coup par coup.
 */

import * as G from '../../../shared/roque/partie.js';
import { BLANC, deDe, aDe, caseDe } from '../../../shared/roque/plateau.js';
import { NOTES, chances, noteDe } from '../../../shared/roque/analyse.js';
import { creerEchiquier } from './echiquier.js';
import * as ordi from './ordi.js';
import { variante } from '../../../shared/roque/variantes.js';

const estProgressif = (id) => !!variante(id).progressif;
import { son } from './sons.js';

const $ = (id) => document.getElementById(id);
let o = null, plateau = null;
let partie = null, A = null, vues = [], i = 0, lecture = 0, prof = 4, jeton = 0;

export function init(api) {
  o = api;
  plateau = creerEchiquier($('an-echiquier'), {});
  $('an-retour').addEventListener('click', () => { arreterLecture(); ordi.arreter(); o.retour(); });
  $('an-debut').addEventListener('click', () => aller(0));
  $('an-prec').addEventListener('click', () => aller(i - 1));
  $('an-suiv').addEventListener('click', () => aller(i + 1));
  $('an-fin').addEventListener('click', () => aller(vues.length - 1));
  $('an-lecture').addEventListener('click', basculerLecture);
  $('an-retourner').addEventListener('click', () => { plateau.retourner(); montrer(); });
  $('an-prof').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || Number(b.dataset.v) === prof) return;
    prof = Number(b.dataset.v);
    majProf();
    lancer();
  });
  $('an-coups').addEventListener('click', (e) => { const c = e.target.closest('[data-i]'); if (c) { arreterLecture(); aller(Number(c.dataset.i)); } });
  $('an-courbe').addEventListener('click', (e) => {
    if (!vues.length) return;
    const r = $('an-courbe').getBoundingClientRect();
    arreterLecture();
    aller(Math.round(((e.clientX - r.left) / r.width) * (vues.length - 1)));
  });
  document.addEventListener('keydown', (e) => {
    if (!$('s-analyse').classList.contains('is-active') || !A) return;
    if (e.key === 'ArrowLeft') { arreterLecture(); aller(i - 1); }
    else if (e.key === 'ArrowRight') { arreterLecture(); aller(i + 1); }
    else if (e.key === 'Home') aller(0);
    else if (e.key === 'End') aller(vues.length - 1);
  });
}

const majProf = () => $('an-prof').querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.v) === prof));

/** p : { depart, coups, variante, noms, fin, theme, retourne } */
export function ouvrir(p) {
  partie = p;
  plateau.theme(p.theme);
  plateau.retourner(!!p.retourne);
  // Les positions de la partie, pour la rejouer.
  const P = G.creerPartie({ fen: p.depart, variante: p.variante });
  vues = [{ b: Int8Array.from(P.pos.b), dernier: null, echec: -1 }];
  for (const u of p.coups) {
    const r = G.jouerCoup(P, u);
    if (!r) break;
    vues.push({ b: Int8Array.from(P.pos.b), dernier: typeof r.m === 'string' ? null : [deDe(r.m), aDe(r.m)], echec: r.echec ? P.pos.rois[P.pos.tour] : -1, san: r.san, qui: r.qui });
  }
  i = vues.length - 1;
  majProf();
  o.aller('s-analyse');
  lancer();
}

function lancer() {
  arreterLecture();
  const j = ++jeton;
  A = null;
  $('an-corps').hidden = true;
  $('an-progres').hidden = false;
  $('an-barre').style.width = '0%';
  $('an-progres-txt').textContent = 'Le moteur regarde chaque coup…';
  ordi.arreter();
  ordi.analyser({ depart: partie.depart, coups: partie.coups, variante: partie.variante }, prof, (k, n) => {
    if (j !== jeton) return;
    $('an-barre').style.width = `${Math.round((k / Math.max(1, n)) * 100)}%`;
    $('an-progres-txt').textContent = `Le moteur regarde chaque coup… ${k} / ${n}`;
  }).then((res) => {
    if (j !== jeton) return;
    A = res;
    $('an-progres').hidden = true;
    $('an-corps').hidden = false;
    rendreBilan();
    rendreCoups();
    aller(Math.min(i, vues.length - 1));
  }).catch(() => { if (j === jeton) $('an-progres-txt').textContent = 'L’analyse n’a pas pu se faire.'; });
}

function rendreBilan() {
  const noms = partie.noms || ['Blancs', 'Noirs'];
  $('an-bilan').innerHTML = [0, 1].map((c) => {
    const b = A.bilan[c];
    return `<div class="an-joueur${c ? ' noir' : ''}"><div class="an-nom"><span class="pastille"></span><b>${noms[c]}</b></div>
      <div class="an-precision"><b>${b.precision}</b><small>% de précision</small></div>
      <ul>${Object.entries(NOTES).map(([k, n]) => `<li><span class="badge" style="background:${n.couleur}">${n.signe}</span>${n.nom}<b>${b[k]}</b></li>`).join('')}</ul></div>`;
  }).join('');
}

function rendreCoups() {
  const ol = $('an-coups');
  const num0 = Number(partie.depart.split(' ')[5]) || 1;
  const noirDabord = partie.depart.split(' ')[1] === 'b';
  let html = '', k = 0, num = num0;
  const cell = (j) => {
    const c = A.coups[j];
    if (!c) return '<span class="c"></span>';
    const n = noteDe(c.note);
    const marque = c.note === 'excellent' || c.note === 'bon' ? '' : `<i style="color:${n.couleur}">${n.signe}</i>`;
    return `<span class="c note-${c.note}" data-i="${j + 1}">${c.san}${marque}</span>`;
  };
  if (A.coups.length && A.coups[0].tour !== undefined && estProgressif(partie.variante)) {
    // Progressif : une ligne par tour.
    const lignes = [];
    A.coups.forEach((c, j) => { (lignes[c.tour] = lignes[c.tour] || []).push(cell(j)); });
    ol.innerHTML = lignes.map((l, t) => (l ? `<li class="serie"><span class="num">${t}.</span><span class="suite">${l.join('')}</span></li>` : '')).join('');
    return;
  }
  if (noirDabord && A.coups.length) { html += `<li><span class="num">${num}.</span><span class="c">…</span>${cell(0)}</li>`; k = 1; num++; }
  for (; k < A.coups.length; k += 2, num++) html += `<li><span class="num">${num}.</span>${cell(k)}${cell(k + 1)}</li>`;
  ol.innerHTML = html || '<li class="vide">Aucun coup joué.</li>';
}

function rendreCourbe() {
  const svg = $('an-courbe'), W = 600, H = 160, n = A.courbe.length;
  const x = (k) => (n <= 1 ? 0 : (k / (n - 1)) * W);
  const y = (v) => H * (1 - chances(v));
  let d = `M0 ${H}`;
  A.courbe.forEach((v, k) => { d += ` L${x(k).toFixed(1)} ${y(v).toFixed(1)}`; });
  d += ` L${W} ${H} Z`;
  const points = A.coups.map((c, k) => (c.note === 'gaffe' || c.note === 'erreur' || c.note === 'imprecision'
    ? `<circle cx="${x(k + 1)}" cy="${y(A.courbe[k + 1])}" r="${c.note === 'imprecision' ? 3.5 : 5}" fill="${NOTES[c.note].couleur}" stroke="#111" stroke-width="1"/>` : '')).join('');
  svg.innerHTML = `<rect width="${W}" height="${H}" fill="#2a2733"/><path d="${d}" fill="#efe7d4"/>
    <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#8a8394" stroke-dasharray="4 4" stroke-width="1"/>
    <line x1="${x(i)}" y1="0" x2="${x(i)}" y2="${H}" stroke="#e3b04b" stroke-width="2.5"/>${points}`;
}

const texteEval = (v) => (Math.abs(v) >= 1000 ? (v > 0 ? 'Mat pour les Blancs' : 'Mat pour les Noirs') : `${v > 0 ? '+' : ''}${(v / 100).toFixed(1)}`);

function aller(k) {
  if (!vues.length) return;
  i = Math.max(0, Math.min(vues.length - 1, k));
  montrer();
}

function montrer() {
  const v = vues[i];
  const c = A && i > 0 ? A.coups[i - 1] : null;
  const fleches = [];
  if (c && c.meilleur && ['imprecision', 'erreur', 'gaffe'].includes(c.note)) {
    fleches.push([caseDe(c.uci.slice(0, 2)), caseDe(c.uci.slice(2, 4)), NOTES[c.note].couleur]);
    fleches.push([caseDe(c.meilleur.uci.slice(0, 2)), caseDe(c.meilleur.uci.slice(2, 4)), '#3fd18b']);
  }
  plateau.afficher({ b: v.b, dernier: v.dernier, echec: v.echec, fleches });
  if (!A) return;
  rendreCourbe();
  document.querySelectorAll('#an-coups .c').forEach((e) => e.classList.toggle('actif', Number(e.dataset.i) === i));
  $('an-coups').querySelector('.actif')?.scrollIntoView({ block: 'nearest' });
  let t;
  if (!c) t = `Position de départ · ${texteEval(A.courbe[0])}`;
  else {
    const n = noteDe(c.note);
    const num = estProgressif(partie.variante) ? c.tour : Math.floor((i - 1 + (partie.depart.split(' ')[1] === 'b' ? 1 : 0)) / 2) + (Number(partie.depart.split(' ')[5]) || 1);
    t = `<b>${num}${c.qui === BLANC ? '.' : '…'} ${c.san}</b> <span class="badge" style="background:${n.couleur}">${n.signe}</span> ${n.nom}`;
    if (c.meilleur && ['imprecision', 'erreur', 'gaffe'].includes(c.note)) t += ` · Meilleur : <b class="vert">${c.meilleur.san}</b>`;
    t += ` · <span class="eval">${texteEval(A.courbe[i])}</span>`;
  }
  if (i === vues.length - 1 && partie.fin) t += `<br><small>${G.resultat(partie.fin)} · ${G.texteFin(partie.fin)}</small>`;
  $('an-commentaire').innerHTML = t;
}

function basculerLecture() {
  if (lecture) { arreterLecture(); return; }
  if (i >= vues.length - 1) aller(0);
  $('an-lecture').textContent = '❚❚ Pause';
  lecture = setInterval(() => {
    if (i >= vues.length - 1) { arreterLecture(); return; }
    aller(i + 1);
    son(vues[i].echec >= 0 ? 'echec' : 'coup');
  }, 1100);
}
function arreterLecture() {
  clearInterval(lecture); lecture = 0;
  $('an-lecture').textContent = '▶ Lecture';
}

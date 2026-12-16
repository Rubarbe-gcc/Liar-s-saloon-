/**
 * FIESTA — l'écran.
 *
 * La partie vit dans `p` (shared/fiesta/partie.js) ; cet écran l'anime : le
 * mini-jeu de chaque tour (les humains l'un après l'autre, sur le même
 * téléphone), le classement, les dés qu'on arrête, les pions qui sautent de
 * case en case. La partie se range dans le navigateur à chaque étape.
 *
 * En ligne, la partie vient du serveur (enligne.js) : chacun joue le
 * mini-jeu sur son téléphone, et cet écran rejoue chaque état reçu, un par
 * un, pour qu'une animation ne soit jamais coupée par la suivante.
 */

import * as P from '../../../shared/fiesta/partie.js';
import { MINIJEUX, MINIJEU, meilleur, uniteDe } from '../../../shared/fiesta/minijeux.js';
import * as PL from './plateau3d.js';
import { PERSOS, persoDe } from '../../../shared/fiesta/persos.js';
import { portrait } from './portraits.js';
import { son, estMuet, basculerSon, attendre } from './jeux/outils.js';
import { installerMusique } from '../../../shared/musique.js';
import * as succes from '../../../shared/succes.js';
import { bandeau } from '../../../shared/reprise.js';
import * as EL from './enligne.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CLE_PARTIE = 'fiesta.partie2';   // v2 : le plateau à pièces et étoiles (les vieilles parties sont oubliées)
const CLE_RECORDS = 'fiesta.records';
const CLE_PLACES = 'fiesta.places';

function lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } }
function ecrire(cle, v) { try { if (v == null) localStorage.removeItem(cle); else localStorage.setItem(cle, JSON.stringify(v)); } catch { /* plein */ } }

const JEUX = {
  tapotage: () => import('./jeux/tapotage.js'),
  reflexe: () => import('./jeux/reflexe.js'),
  chrono: () => import('./jeux/chrono.js'),
  memo: () => import('./jeux/memo.js'),
  fruits: () => import('./jeux/fruits.js'),
  moutons: () => import('./jeux/moutons.js'),
  taupes: () => import('./jeux/taupes.js'),
  tour: () => import('./jeux/tour.js'),
  calcul: () => import('./jeux/calcul.js'),
  corde: () => import('./jeux/corde.js'),
  relais: () => import('./jeux/relais.js'),
  tirs: () => import('./jeux/tirs.js'),
  fantome: () => import('./jeux/fantome.js'),
  ballons: () => import('./jeux/ballons.js'),
  archer: () => import('./jeux/archer.js'),
  paires: () => import('./jeux/paires.js'),
  falaise: () => import('./jeux/falaise.js'),
  tambour: () => import('./jeux/tambour.js'),
  fleches: () => import('./jeux/fleches.js'),
  pizza: () => import('./jeux/pizza.js'),
  belier: () => import('./jeux/belier.js'),
  chat: () => import('./jeux/chat.js'),
  sprint: () => import('./jeux/sprint.js'),
  paniers: () => import('./jeux/paniers.js'),
  rouleau: () => import('./jeux/rouleau.js'),
};

let p = null;
let occupe = false;
let arreterJeu = null;

/* En ligne : la partie vient du serveur. */
let enLigne = false;
let vue = null;            // le dernier état reçu : qui a joué, qui est prêt…
let moi = -1;              // ma place dans la partie
let joueTour = 0;          // le tour dont on a déjà ouvert le mini-jeu
let couperJeu = null;      // arrête le mini-jeu en cours (temps écoulé)
let annulerDes = null;     // arrête des dés qui roulent encore (le serveur a lancé pour nous)
let finComptee = false;    // la fin de cette partie est déjà dans les records
const file = [];
let vidage = false;
let agiCle = null;         // en ligne, au cache-cache : la dernière action ouverte (tour, manche, étape)

/* Le cache-cache du Fantôme : les portes ouvertes qu'on n'a pas encore montrées. */
let revVues = { tour: 0, n: 0 };
let revEnCours = false;
let dernierActeur = null;  // sur un même téléphone : l'intro ne revient que si le joueur change

/** Un joueur de cet écran : en ligne, moi seul ; sur un même téléphone, tous les humains. */
const estMoi = (i) => (enLigne ? i === moi : !!p.joueurs[i]?.humain);

/* ------------------------------------------------------------------ */
/* Petits outils                                                        */
/* ------------------------------------------------------------------ */

let carteOuverte = false;   // la carte vue d’en haut
let glisse = null;
function aller(id) {
  if (id !== 's-jeu' && carteOuverte) basculerCarte(false);
  document.querySelectorAll('.ecran').forEach((e) => e.classList.toggle('is-active', e.id === id));
}
const ouvrir = (id) => { $(id).hidden = false; };
const fermer = (id) => { $(id).hidden = true; };

let toastT = 0;
function toast(msg, ms = 2400) {
  const t = $('toast');
  t.innerHTML = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, ms);
}

function confettis(n = 90) {
  const h = $('confettis');
  const couleurs = ['#ff4d8d', '#ffc83d', '#3ecf6e', '#3fa9ff', '#ff8a3d', '#c77dff'];
  for (let k = 0; k < n; k++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = couleurs[k % couleurs.length];
    c.style.animationDuration = `${2 + Math.random() * 2.5}s`;
    c.style.animationDelay = `${Math.random() * 0.8}s`;
    h.appendChild(c);
    setTimeout(() => c.remove(), 5500);
  }
}

/** Un score et son unité, au singulier pour 0 et 1 (« 1 but », « 1 manche cachée »). */
const fmt = (id, v, role = null) => {
  const u = uniteDe(id, role);
  return `${v} ${Math.abs(v) < 2 ? u.replace(/(\p{L}{2,})s\b/gu, '$1') : u}`;
};
/** En 1 contre tous, le camp d'un joueur : le joueur seul, ou les autres. */
const roleDe = (i) => (P.formatDe(p).type === 'seul' ? (P.formatDe(p).equipes[0][0] === i ? 'solo' : 'autres') : null);
const records = () => ({ jeux: {}, joues: [], victoires: 0, parties: 0, ...lire(CLE_RECORDS, {}) });
const sauver = () => { if (p && !enLigne) ecrire(CLE_PARTIE, p.phase === 'fin' ? null : p); };

function noterRecord(id, v) {
  const r = records();
  // Un contre tous : des choix, pas un score. Le mini-jeu compte comme joué.
  if (MINIJEU[id].resoudre) {
    if (!r.joues.includes(id)) r.joues.push(id);
    ecrire(CLE_RECORDS, r);
    if (r.joues.length >= MINIJEUX.length) succes.debloquer('fiesta-tous');
    return false;
  }
  const ancien = r.jeux[id];
  // Un zéro n'est pas un record (là où plus haut, c'est mieux).
  const nul = MINIJEU[id].sens === 'haut' && v <= 0;
  const nouveau = !nul && (ancien === undefined || (meilleur(id, v, ancien) === v && v !== ancien));
  if (nouveau) r.jeux[id] = v;
  if (!r.joues.includes(id)) r.joues.push(id);
  ecrire(CLE_RECORDS, r);
  if (r.joues.length >= MINIJEUX.length) succes.debloquer('fiesta-tous');
  if (id === 'tour' && v >= 15) succes.debloquer('fiesta-tour');
  if (id === 'reflexe' && v < 250) succes.debloquer('fiesta-eclair');
  return nouveau;
}

/* ------------------------------------------------------------------ */
/* Le menu                                                              */
/* ------------------------------------------------------------------ */

function majMenu() {
  const s = lire(CLE_PARTIE, null);
  $('b-continuer').hidden = !s || s.phase === 'fin';
  if (s && s.phase !== 'fin') {
    $('continuer-info').textContent = `Tour ${s.tour} · ${s.joueurs.map((j) => j.avatar).join(' ')}`;
  }
  const r = records();
  $('records').textContent = r.parties ? `🏆 ${r.victoires} victoire${r.victoires > 1 ? 's' : ''} sur ${r.parties} partie${r.parties > 1 ? 's' : ''}` : '';
  $('b-son-menu').textContent = estMuet() ? '🔇' : '🔊';
  aller('s-menu');
}

/* ------------------------------------------------------------------ */
/* Les joueurs                                                          */
/* ------------------------------------------------------------------ */

let places = null;

function placesParDefaut() {
  const pseudo = succes.pseudo?.() || '';
  return [
    { type: 'humain', nom: pseudo || 'Joueur 1', avatar: P.AVATARS[0] },
    { type: 'ordi', nom: P.NOMS_ORDI[0], avatar: '🤖' },
    { type: 'ordi', nom: P.NOMS_ORDI[1], avatar: P.AVATARS[2] },
    { type: 'vide', nom: 'Joueur 4', avatar: P.AVATARS[3] },
  ];
}

/** La place dont on choisit le personnage dans la galerie. */
let placeActive = 0;

/** Remplit, une par une sans figer l'écran, les images 3D en attente (portraits, aperçus). */
let fileImages = null;
function remplirImages() {
  if (fileImages) return;
  fileImages = setTimeout(function suivante() {
    const img = document.querySelector(':is(#s-config, #s-enligne) img[data-attente]');
    if (!img) { fileImages = null; return; }
    const d = img.dataset;
    const url = d.carte ? PL.apercu(d.carte) : portrait(d.av, { couleur: d.c, cadre: d.cadre });
    img.removeAttribute('data-attente');
    if (url) { img.src = url; img.classList.add('pret'); } else img.classList.add('sans');
    fileImages = setTimeout(suivante, 0);
  }, 30);
}
const imgPerso = (av, couleur, cadre) => `<img alt="" data-attente data-av="${av}" data-c="${couleur}" data-cadre="${cadre}"><span class="emoji-secours">${av}</span>`;

function rendreGalerie() {
  const prises = new Map(places.map((pl, i) => [pl.type === 'vide' ? null : pl.avatar, i]));
  $('galerie').innerHTML = PERSOS.map((x) => {
    const i = prises.get(x.av);
    return `<button type="button" class="tuile${i !== undefined ? ' prise' : ''}" data-av="${x.av}" style="--fc:${x.corps}${i !== undefined ? `;--pc:${P.COULEURS[i]}` : ''}" title="${esc(x.nom)} — ${esc(x.devise)}">
      ${imgPerso(x.av, '#ffffff', 'buste')}<small>${esc(x.nom)}</small>${i !== undefined ? `<b class="num">${i + 1}</b>` : ''}</button>`;
  }).join('') + '<button type="button" class="tuile hasard" data-av="hasard" title="Un personnage au hasard"><span class="emoji-secours" style="display:block">🎲</span><small>Au hasard</small></button>';
  remplirImages();
}

function rendreCartesChoix(hote = 'cartes-choix', choix = $('in-carte').value) {
  $(hote).innerHTML = Object.entries(P.CARTES).map(([id, c], k) => `<button type="button" class="carte-choix${id === choix ? ' on' : ''}" data-carte="${id}">
      <img alt="" data-attente data-carte="${id}"><span class="emoji-secours">${c.glyphe}</span>
      <span class="num">${k + 1}</span><b>${esc(c.nom)}</b><small>${esc(c.texte || '')}</small></button>`).join('')
    + `<button type="button" class="carte-choix hasard${choix === 'hasard' ? ' on' : ''}" data-carte="hasard"><span class="mystere">?</span><b>Au hasard</b><small>Le plateau sera tiré au sort.</small></button>`;
  remplirImages();
}

function rendrePlaces() {
  if (places[placeActive]?.type === 'vide') placeActive = Math.max(0, places.findIndex((x) => x.type !== 'vide'));
  $('places').innerHTML = places.map((pl, i) => {
    const perso = persoDe(pl.avatar);
    return `<div class="place${pl.type === 'vide' ? ' vide' : ''}${i === placeActive ? ' active' : ''}" style="--pc:${P.COULEURS[i]}" data-i="${i}">
    <span class="num">J${i + 1}</span>
    <button class="av grand" data-avatar="${i}" title="Choisir ce joueur, puis un personnage en dessous">
      ${pl.type === 'vide' ? '<span class="emoji-secours" style="display:block">＋</span>' : imgPerso(pl.avatar, P.COULEURS[i], 'pied')}
    </button>
    <b class="nom-perso">${pl.type === 'vide' ? 'Place libre' : esc(perso.nom || pl.avatar)}</b>
    <div class="types">
      <button data-type="humain" class="${pl.type === 'humain' ? 'on' : ''}">👤 Humain</button>
      <button data-type="ordi" class="${pl.type === 'ordi' ? 'on' : ''}">🤖 Ordi</button>
      <button data-type="vide" class="${pl.type === 'vide' ? 'on' : ''}">—</button>
    </div>
    ${pl.type === 'vide' ? ''
      : `<input value="${esc(pl.type === 'ordi' ? `🤖 ${perso.nom || pl.nom}` : pl.nom)}" maxlength="12" data-nom="${i}" ${pl.type === 'ordi' ? 'readonly' : ''}>`}
  </div>`;
  }).join('');
  rendreGalerie();
  remplirImages();
}

function ouvrirConfig() {
  places = lire(CLE_PLACES, null) || placesParDefaut();
  // Un avatar d'une ancienne version qui n'est plus dans la galerie : on en prend un libre.
  for (const pl of places) if (!P.AVATARS.includes(pl.avatar)) pl.avatar = P.AVATARS.find((a) => !places.some((x) => x.avatar === a));
  placeActive = Math.max(0, places.findIndex((x) => x.type === 'humain'));
  rendrePlaces();
  rendreCartesChoix();
  aller('s-config');
}

function lancerPartie() {
  const joueurs = places.filter((pl) => pl.type !== 'vide');
  if (joueurs.length < 2) { toast('Il faut au moins 2 joueurs.'); return; }
  if (!joueurs.some((pl) => pl.type === 'humain')) { toast('Il faut au moins un joueur humain.'); return; }
  ecrire(CLE_PLACES, places);
  let n = 0;
  p = P.creerPartie({
    joueurs: joueurs.map((pl) => ({
      nom: pl.type === 'ordi' ? persoDe(pl.avatar).nom || P.NOMS_ORDI[n++ % P.NOMS_ORDI.length] : pl.nom.trim() || 'Joueur',
      avatar: pl.avatar,
      humain: pl.type === 'humain',
    })),
    niveau: $('in-niveau').value,
    longueur: $('in-longueur').value,
    carte: $('in-carte').value,
    graine: Date.now(),
  });
  // Les couleurs suivent les places choisies, pas l'ordre de la partie.
  let k = 0;
  places.forEach((pl, i) => { if (pl.type !== 'vide') p.joueurs[k++].couleur = P.COULEURS[i]; });
  entrerEnJeu();
}

function entrerEnJeu() {
  aller('s-jeu');
  // Le plateau se dessine tout de suite (lire sa taille force la mise en page) : pas d'attente d'une image.
  PL.dessiner(p);
  rendreClassement();
  suivre();
}

/* ------------------------------------------------------------------ */
/* Le plateau, le classement, la console                                */
/* ------------------------------------------------------------------ */

function rendreClassement(actif = null) {
  $('tour').textContent = `Tour ${p.tour}/${p.tours}${P.derniersTours(p) ? ' 🔥' : ''}`;
  const tri = P.podium(p);
  $('classement').innerHTML = tri.map((j) => `<div class="cl${j.i === actif ? ' actif' : ''}" style="--pc:${j.couleur}">
    <span class="av">${j.avatar}</span><span><b>${esc(j.nom)}</b><small>⭐ ${j.etoiles} · 🪙 ${j.pieces} <span class="dist" title="Cases jusqu’à l’étoile">➜⭐ ${P.distanceEtoile(p, j.pos)}</span>${j.objets.length ? ` <span class="sac">${j.objets.map((o) => P.OBJETS[o].glyphe).join('')}</span>` : ''}</small></span></div>`).join('');
}

/* ------------------------------------------------------------------ */
/* La carte vue d'en haut, les carrefours                               */
/* ------------------------------------------------------------------ */




/** Ouvre (ou ferme) la carte : tout le plateau d'en haut, la distance de chacun à l'étoile, le chemin le plus court. */
function basculerCarte(on = !carteOuverte) {
  if (!p) return;
  carteOuverte = on;
  const b = $('b-carte');
  b.classList.toggle('on', on);
  b.textContent = on ? '✖ Fermer la carte' : '🗺️ Carte';
  const info = $('carte-infos');
  if (!on) { info.hidden = true; PL.vueCarte(false); return; }
  const qui = P.quiLance(p) ?? (enLigne ? moi : p.joueurs.find((j) => j.humain)?.i ?? 0);
  const dist = (j) => P.distanceEtoile(p, j.pos);
  const tri = [...p.joueurs].sort((a, c) => dist(a) - dist(c));
  const parCase = new Map();
  const marques = p.joueurs.map((j) => {
    const haut = parCase.get(j.pos) || 0;
    parCase.set(j.pos, haut + 1);
    return { case: j.pos, texte: `${j.avatar} ➜⭐ ${dist(j)}`, couleur: j.couleur, haut };
  });
  PL.vueCarte(true, { chemin: P.cheminEtoile(p, p.joueurs[qui].pos), marques });
  info.innerHTML = `<b>⭐ À combien de cases de l’étoile ?</b>
    ${tri.map((j) => `<div class="ligne" style="--pc:${j.couleur}"><span>${j.avatar} ${esc(j.nom)}</span><b>${dist(j)} case${dist(j) > 1 ? 's' : ''}</b></div>`).join('')}
    <small>En doré : le plus court chemin de ${p.joueurs[qui].avatar} ${esc(p.joueurs[qui].nom)}. Faites glisser pour parcourir le plateau.</small>`;
  info.hidden = false;
}

/** Les carrefours sur le chemin d'un humain (`total` cases à faire) : il choisit sa route à chacun. */
async function choisirChemins(i, total) {
  const choix = [];
  for (let garde = 0; garde < 12; garde++) {
    const { attente } = P.parcourir(p, p.joueurs[i].pos, total, choix);
    if (!attente) break;
    choix.push(await demanderCarrefour(i, attente, total));
  }
  PL.montrerCarrefour(null);
  return choix;
}

function demanderCarrefour(i, a, total) {
  const j = p.joueurs[i];
  if (carteOuverte) basculerCarte(false);
  fermer('ov-des');
  PL.montrerCarrefour(a.case, a.options);
  son.top();
  const reste = total - a.apres;
  return new Promise((ok) => {
    console_(`🔀 <b>Un carrefour !</b> ${j.avatar} ${esc(j.nom)} a fait ${total}, encore ${reste} case${reste > 1 ? 's' : ''} après le carrefour. Quel chemin ?
      <div class="chemins">${a.options.map((o, k) => `<button type="button" data-chemin="${k}" class="ch-${k}">
        <b>${k + 1}. ${o.raccourci ? '🔀' : '🛤️'} ${esc(o.nom)}</b>
        <small>⭐ à ${o.etoile} case${o.etoile > 1 ? 's' : ''} par là${o.risque ? ' · ⚠️ risqué : cases rouges et orage' : o.raccourci ? ' · raccourci' : ''}</small></button>`).join('')}</div>`);
    const boutons = $('console-texte').querySelectorAll('[data-chemin]');
    const pris = (k) => { boutons.forEach((x) => { x.disabled = true; }); removeEventListener('keydown', touche); ok(k); };
    const touche = (e) => { const k = Number(e.key) - 1; if (k >= 0 && k < a.options.length) pris(k); };
    addEventListener('keydown', touche);
    boutons.forEach((bt) => { bt.onclick = () => pris(Number(bt.dataset.chemin)); });
  });
}

function console_(texte, bouton = null, action = null) {
  $('console-texte').innerHTML = texte;
  const b = $('b-action');
  b.hidden = !bouton;
  if (bouton) { b.textContent = bouton; b.onclick = () => { b.hidden = true; action(); }; }
}

/* ------------------------------------------------------------------ */
/* Le chef d'orchestre                                                  */
/* ------------------------------------------------------------------ */

async function suivre() {
  sauver();
  rendreClassement(P.quiLance(p));
  // La roue tourne, une porte s'ouvre : la suite attend.
  if (arreterRoue || revEnCours) return;
  if (revelationEnAttente()) { montrerRevelation(); return; }
  if (p.phase === 'minijeu' && p.jeu) { suivreCacheCache(); return; }
  if (p.phase === 'minijeu') {
    if (enLigne) {
      // Chacun joue chez soi, une fois par tour.
      if (!vue.faits[moi] && joueTour !== p.tour) { joueTour = p.tour; montrerRoue(() => montrerIntro(p.joueurs[moi])); }
      majAttente();
      return;
    }
    const h = P.humainSuivant(p);
    if (!h) return;
    // La roue tourne une fois par tour, avant le premier joueur.
    if (p.roue !== p.tour) montrerRoue(() => { p.roue = p.tour; sauver(); montrerIntro(h); });
    else montrerIntro(h);
    return;
  }
  if (p.phase === 'resultats') { montrerResultats(); return; }
  if (p.phase === 'des') { tourDeDes(); return; }
  if (p.phase === 'boutique') { montrerBoutique(); return; }
  if (p.phase === 'fin') montrerFin();
}

/* ------------------------------------------------------------------ */
/* Le cache-cache du Fantôme : manche après manche                      */
/* ------------------------------------------------------------------ */

function revelationEnAttente() {
  if (!p?.jeu || !['minijeu', 'resultats'].includes(p.phase)) return false;
  if (revVues.tour !== p.tour) revVues = { tour: p.tour, n: 0 };
  return p.jeu.revelations.length > revVues.n;
}

/** Le fantôme ouvre une porte : tout le monde regarde. */
async function montrerRevelation() {
  revEnCours = true;
  const rev = p.jeu.revelations[revVues.n];
  revVues.n += 1;
  const { revelationHtml } = await import('./jeux/fantome.js');
  const f = p.joueurs[P.formatDe(p).equipes[0][0]];
  $('revele').innerHTML = `<p class="sous">Manche ${rev.manche} — ${f.avatar} ${esc(f.nom)} ouvre une porte…</p>${revelationHtml(rev, p.joueurs)}`;
  ouvrir('ov-revele');
  son.tic();
  await attendre(900);
  if (rev.trouves.length) son.boum(); else son.mauvais();
  await attendre(2100);
  fermer('ov-revele');
  revEnCours = false;
  if (p) suivre();
}

/** À qui d'agir ? Se cacher, ou ouvrir une porte. */
function suivreCacheCache() {
  if (enLigne) {
    // La roue d'abord, une fois par tour.
    if (joueTour !== p.tour) { joueTour = p.tour; montrerRoue(() => suivre()); return; }
    if (!P.doitAgir(p, moi)) { majAttente(); return; }
    const cle = `${p.tour}:${p.jeu.manche}:${p.jeu.etape}`;
    if (agiCle === cle) return;
    const premiere = !agiCle || !agiCle.startsWith(`${p.tour}:`);
    agiCle = cle;
    if (premiere) montrerIntro(p.joueurs[moi]); else jouerMinijeu(p.minijeu, p.joueurs[moi]);
    return;
  }
  const h = P.humainSuivant(p);
  if (!h) return;
  if (p.roue !== p.tour) { montrerRoue(() => { p.roue = p.tour; sauver(); suivre(); }); return; }
  // Sur le même téléphone, l'intro revient quand c'est à quelqu'un d'autre (on passe le téléphone).
  const qui = `${p.tour}:${h.i}`;
  if (dernierActeur === qui) jouerMinijeu(p.minijeu, h);
  else { dernierActeur = qui; montrerIntro(h); }
}

/* ------------------------------------------------------------------ */
/* Le mini-jeu du tour                                                  */
/* ------------------------------------------------------------------ */

/** Les avatars d'un camp, chacun dans sa couleur. */
const campHtml = (membres, moi = null) => membres.map((i) => {
  const x = p.joueurs[i];
  return `<span class="pastille${i === moi ? ' moi' : ''}" style="--pc:${x.couleur}" title="${esc(x.nom)}">${x.avatar}</span>`;
}).join('');

/** Le style du mini-jeu du tour (chacun pour soi, 2 contre 2, 1 contre tous), et les camps. */
function formatHtml(moi = null, grand = false) {
  const f = P.formatDe(p);
  const titre = `<div class="format-titre f-${f.type}">${P.FORMATS[f.type].glyphe} ${esc(P.nomFormat(p))}</div>`;
  if (f.type === 'chacun') return `<div class="format${grand ? ' grand' : ''}">${titre}</div>`;
  const [A, B] = f.equipes;
  let aide = 'Les points des deux coéquipiers s’additionnent. Chaque gagnant lance deux dés !';
  if (f.type === 'seul') {
    const solo = p.joueurs[A[0]];
    aide = `S’il gagne, ${solo.avatar} ${esc(solo.nom)} lance deux dés et +${p.joueurs.length - 1}. Sinon, les autres lancent deux dés chacun !`;
  }
  return `<div class="format${grand ? ' grand' : ''}">${titre}
    <div class="versus"><div class="camp">${campHtml(A, moi)}</div><span class="vs">VS</span><div class="camp">${campHtml(B, moi)}</div></div>
    <p class="format-aide">${aide}</p></div>`;
}

/** Le rôle de ce joueur dans un mini-jeu à 1 contre tous (le gardien, un tireur…). */
function roleHtml(m, ctx) {
  if (!m.roles || !ctx || !m.roles[ctx.role]) return '';
  return `<p class="role">${esc(m.roles[ctx.role])}</p>`;
}

/* L'entraînement : le joueur, et l'ordinateur pour lui donner la réplique. */
let essai = null;
function preparerEntrainement(m) {
  const av = succes.profil?.().avatar;
  const joueurs = [
    { avatar: P.AVATARS.includes(av) ? av : '🦊', nom: 'Vous', couleur: P.COULEURS[0] },
    { avatar: '🤖', nom: 'Robotto', couleur: P.COULEURS[1] },
    { avatar: '👾', nom: 'Pixel', couleur: P.COULEURS[2] },
    { avatar: '🐸', nom: 'Turbo', couleur: P.COULEURS[3] },
  ];
  let ctx = { role: 'chacun' };
  if (m.style === 'duo') ctx = { role: 'equipe', equipe: [0, 1] };
  // Un contre tous : un rôle au hasard, contre l'ordinateur.
  if (m.style === 'seul') ctx = Math.random() < 0.5 ? { role: 'solo', solo: 0, autres: [1, 2, 3] } : { role: 'autres', solo: 1, autres: [0, 2, 3] };
  // Ce que l'ordinateur joue en face, prêt d'avance (le gardien affronte ces tirs-là).
  const scores = joueurs.map((_, i) => (i === 0 || !m.cpuJouer ? null
    : m.cpuJouer('normal', Math.random, { ...ctx, role: i === ctx.solo ? 'solo' : 'autres' })));
  essai = { joueurs, ctx, scores };
  return essai;
}

/* ------------------------------------------------------------------ */
/* La roue : le style du mini-jeu, puis le mini-jeu lui-même            */
/* ------------------------------------------------------------------ */

const CARTE_ROUE = 132;     // largeur d'une case de la roue, écart compris
let arreterRoue = null;

/**
 * Comme dans Mario Party : on annonce d'abord le style du mini-jeu (chacun
 * pour soi, 2 contre 2, 1 contre 3…) et les camps, puis la roue fait
 * défiler les mini-jeux de ce style, ralentit, et s'arrête sur celui du tour.
 * Un toucher passe l'animation.
 */
function montrerRoue(suite) {
  arreterRoue?.();
  const f = P.formatDe(p);
  const cible = MINIJEU[p.minijeu];
  const duStyle = MINIJEUX.filter((m) => m.style === cible.style);
  // Une longue bande : les mini-jeux du style, mélangés, plusieurs fois ; la cible tombe vers la fin.
  const bande = [];
  while (bande.length < 26) bande.push(...[...duStyle].sort(() => Math.random() - 0.5));
  const arret = 22;
  bande[arret] = cible;
  if (duStyle.length > 1 && bande[arret - 1] === cible) [bande[arret - 1], bande[arret - 2]] = [bande[arret - 2], bande[arret - 1]];
  $('roue').innerHTML = `<p class="sous">Tour ${p.tour}</p>
    <div class="roue-style f-${f.type}">${P.FORMATS[f.type].glyphe} ${esc(P.nomFormat(p))} !</div>
    ${f.type === 'chacun' ? '<p class="roue-aide">Tout le monde contre tout le monde !</p>'
      : `<div class="versus"><div class="camp">${campHtml(f.equipes[0])}</div><span class="vs">VS</span><div class="camp">${campHtml(f.equipes[1])}</div></div>`}
    <div class="roue-fenetre"><div class="roue-bande">${bande.map((m, k) => `<div class="roue-carte" data-k="${k}"><span>${m.glyphe}</span><b>${esc(m.nom)}</b></div>`).join('')}</div>
      <i class="roue-fleche"></i></div>
    <h2 class="roue-nom">&nbsp;</h2>
    <button class="btn rose btn-large" id="b-roue" hidden>C’est parti ! 🎮</button>`;
  ouvrir('ov-roue');
  son.fanfare();
  const fen = $('roue').querySelector('.roue-fenetre');
  const ruban = $('roue').querySelector('.roue-bande');
  const cartes = [...ruban.children];
  // Le décalage qui met la case k sous la flèche.
  const decalage = (x) => fen.clientWidth / 2 - CARTE_ROUE / 2 - x * CARTE_ROUE;
  ruban.style.transform = `translateX(${decalage(0)}px)`;

  let fini = false;
  let tic = 0;
  let attente = 0;
  const DUREE = 3600;
  const terminer = () => {
    if (fini) return;
    fini = true;
    clearInterval(tic);
    clearTimeout(attente);
    ruban.style.transform = `translateX(${decalage(arret)}px)`;
    cartes.forEach((c) => c.classList.toggle('choisie', Number(c.dataset.k) === arret));
    $('roue').querySelector('.roue-nom').textContent = `${cible.glyphe} ${cible.nom} !`;
    son.top();
    setTimeout(() => son.fanfare(), 150);
    const b = $('b-roue');
    b.hidden = false;
    b.onclick = () => { arreterRoue = null; fermer('ov-roue'); suite(); };
  };
  // Un toucher pendant que la roue tourne : on saute à la fin.
  $('roue').onpointerdown = (e) => { if (!fini && !e.target.closest('button')) terminer(); };
  arreterRoue = () => { fini = true; clearInterval(tic); clearTimeout(attente); arreterRoue = null; fermer('ov-roue'); };

  // L'annonce du style, puis la roue : rapide d'abord, de plus en plus lente.
  attente = setTimeout(() => {
    const t0 = performance.now();
    let derniere = 0;
    tic = setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / DUREE);
      const x = arret * (1 - (1 - t) ** 3.2);
      ruban.style.transform = `translateX(${decalage(x)}px)`;
      const k = Math.round(x);
      if (k !== derniere) { derniere = k; son.tic(); }
      if (t >= 1) terminer();
    }, 16);
  }, 1300);
}

function montrerIntro(j, entrainement = false) {
  const m = MINIJEU[entrainement ? j.minijeu : p.minijeu];
  const ctx = entrainement ? preparerEntrainement(m).ctx : P.contexte(p, j.i);
  const humains = entrainement ? [] : p.joueurs.filter((x) => x.humain);
  const premier = !entrainement && (enLigne || humains.indexOf(j) === 0);
  $('intro').innerHTML = `${!entrainement && premier ? `<p class="sous">Tour ${p.tour}</p>` : ''}
    ${entrainement ? '' : formatHtml(j.i)}
    <div class="glyphe">${m.glyphe}</div>
    <h2>${esc(m.nom)}</h2>
    <p class="regle">${esc(m.regle)}</p>
    ${roleHtml(m, ctx)}
    ${entrainement ? '' : `<div class="qui" style="--pc:${j.couleur}">${j.avatar} À ${esc(j.nom)} !</div>
      ${humains.length > 1 && !enLigne ? '<p class="passe">Passez-lui le téléphone 📱</p>' : ''}`}
    <button class="btn rose btn-large" id="b-pret">Je suis prêt ! 🎮</button>`;
  ouvrir('ov-intro');
  if (!entrainement && gardienAttend(j.i)) {
    $('b-pret').disabled = true;
    $('b-pret').textContent = '⏳ Les tireurs s’élancent…';
  }
  $('b-pret').onclick = () => {
    fermer('ov-intro');
    jouerMinijeu(m.id, entrainement ? null : j);
  };
}

async function jouerMinijeu(id, j) {
  const m = MINIJEU[id];
  aller('s-arene');
  $('arene').innerHTML = '';
  $('arene-joueur').hidden = !j;
  if (j) { $('arene-joueur').style.setProperty('--pc', j.couleur); $('arene-joueur').textContent = `${j.avatar} ${j.nom}`; }
  $('arene-nom').textContent = `${m.glyphe} ${m.nom}`;
  const mod = await JEUX[id]();
  let fini = false;
  arreterJeu = mod.demarrer($('arene'), {
    ctx: j ? P.contexte(p, j.i) : essai.ctx,
    joueurs: j ? p.joueurs : essai.joueurs,
    scores: j ? p.scores : essai.scores,
    // En ligne, le gardien raconte chaque tir aux autres, en direct.
    direct: enLigne && j ? (e) => EL.envoyer({ t: 'direct', e }) : null,
    moi: j ? j.i : 0,
    etat: j ? p.jeu : null,
    fin: (score, bilan = null) => {
      if (fini) return;
      fini = true;
      arreterJeu = null;
      apresMinijeu(id, j, score, false, bilan);
    },
  });
  // En ligne, le temps du mini-jeu peut s'écouler : on s'arrête là.
  couperJeu = () => {
    couperJeu = null;
    if (fini) return;
    fini = true;
    arreterJeu?.();
    arreterJeu = null;
  };
  // Quitter en plein mini-jeu : le pire score.
  $('b-abandon-jeu').onclick = () => {
    if (fini) return;
    fini = true;
    couperJeu = null;
    arreterJeu?.();
    arreterJeu = null;
    apresMinijeu(id, j, m.sens === 'haut' ? 0 : 9999, true);
  };
}

function apresMinijeu(id, j, score, abandon = false, bilan = null) {
  couperJeu = null;
  const m = MINIJEU[id];
  // Le cache-cache : une action de la manche, pas un score. La partie enchaîne.
  if (m.interactif && j) {
    noterRecord(id, 0);
    const st = p.jeu;
    const v = abandon || !st?.ouvertes.includes(score) ? st.ouvertes[Math.floor(Math.random() * st.ouvertes.length)] : score;
    if (enLigne) EL.envoyer({ t: 'agir', v });
    else P.agir(p, j.i, v);
    aller('s-jeu');
    PL.dessiner(p);
    if (enLigne) majAttente(); else suivre();
    return;
  }
  const record = abandon ? false : noterRecord(id, score);
  // En ligne, le score part tout de suite : les autres n'attendent pas qu'on clique.
  if (enLigne && j) EL.envoyer({ t: 'score', v: score });
  let gros = abandon ? 'Abandon' : esc(fmt(id, score));
  let suite = '';
  if (bilan && !abandon) {
    // L'entraînement au cache-cache : le module a joué toute la partie.
    gros = esc(fmt(id, score, essai.ctx.role));
    suite = `<p class="sous">${esc(bilan.texte)} — ${bilan.gagne ? 'gagné ! 🎉' : 'perdu…'}</p>`;
  } else if (m.resoudre && !abandon) {
    if (j) {
      // Les choix des autres sont encore secrets : le verdict tombera aux résultats.
      gros = 'C’est noté ! ✅';
      suite = '<p class="sous">Le verdict tombe aux résultats…</p>';
    } else {
      // À l'entraînement, l'ordinateur donne la réplique tout de suite.
      const { ctx } = essai;
      const val = (i) => (i === 0 ? score : essai.scores[i]);
      const r = m.resoudre(ctx.solo, ctx.autres, val);
      const monCamp = ctx.role === 'solo' ? 0 : 1;
      gros = esc(fmt(id, r.valeurs[0], ctx.role));
      suite = `<p class="sous">${esc(r.texte)} — ${r.gagnante === -1 ? 'égalité !' : r.gagnante === monCamp ? 'gagné ! 🎉' : 'perdu…'}</p>`;
    }
  }
  $('score-perso').innerHTML = `<div style="font-size:2.6rem">${m.glyphe}</div>
    <p class="sous">${j ? `${j.avatar} ${esc(j.nom)}` : 'Entraînement'}</p>
    <div class="gros">${gros}</div>${suite}
    ${record ? '<p class="record">🏅 Nouveau record personnel !</p>' : ''}
    <button class="btn rose btn-large" id="b-suite">${j ? 'Suite ›' : 'Retour à la salle'}</button>`;
  ouvrir('ov-score');
  if (!abandon) son.fanfare();
  $('b-suite').onclick = () => {
    fermer('ov-score');
    if (!j) { ouvrirSalle(); return; }
    if (!enLigne) P.score(p, j.i, score);
    aller('s-jeu');
    PL.dessiner(p);
    suivre();
  };
}

/** Le verdict d'un tour en équipe. */
function equipesHtml() {
  const f = P.formatDe(p);
  if (!p.equipes) return '';
  const [A, B] = p.equipes;
  let verdict;
  if (A.egalite) verdict = 'Égalité parfaite ! Tout le monde lance deux dés.';
  else if (f.type === 'seul') {
    const solo = p.joueurs[A.membres[0]];
    verdict = A.gagne ? `${solo.avatar} ${esc(solo.nom)} a battu tout le monde ! 🦸` : `Les autres ont eu raison de ${solo.avatar} ${esc(solo.nom)} !`;
  } else verdict = `L’équipe ${campHtml((A.gagne ? A : B).membres)} gagne !`;
  const seul = f.type === 'seul';
  const bloc = (e, k) => `<div class="eq${e.gagne ? ' gagne' : ''}"><div class="camp">${campHtml(e.membres)}</div>
    <b>${esc(fmt(p.minijeu, e.score, seul ? (k ? 'autres' : 'solo') : null))}</b><small>${seul ? '' : 'au total'}</small></div>`;
  return `<div class="format-titre f-${f.type}">${P.FORMATS[f.type].glyphe} ${esc(P.nomFormat(p))}</div>
    <div class="equipes-res">${bloc(A, 0)}<span class="vs">VS</span>${bloc(B, 1)}</div>
    ${p.resolution ? `<p class="resolution">${esc(p.resolution.texte)}</p>` : ''}<p class="verdict">${verdict}</p>`;
}

function montrerResultats() {
  const m = MINIJEU[p.minijeu];
  const medailles = ['🥇', '🥈', '🥉', '4ᵉ'];
  const enEquipe = !!p.equipes;
  $('resultats').innerHTML = `<div style="font-size:2.4rem">${m.glyphe}</div><h2>${esc(m.nom)}</h2>
    ${m.resoudre ? '' : `<p class="sous">${m.sens === 'haut' ? 'Le plus haut score gagne.' : 'Le plus petit score gagne.'}</p>`}
    ${equipesHtml()}
    <div class="tableau-res">${p.classement.map(({ i, rang, score }, k) => {
      const j = p.joueurs[i];
      const gain = p.gains?.find((g) => g.i === i)?.pieces || 0;
      const marque = enEquipe ? (rang === 0 ? '🏆' : '😵') : (medailles[rang] || `${rang + 1}ᵉ`);
      return `<div class="res${enEquipe && rang ? ' perd' : ''}" style="--pc:${j.couleur};animation-delay:${k * 140}ms">
        <span class="rang">${marque}</span><span class="av">${j.avatar}</span>
        <span><b>${esc(j.nom)}</b><small>${esc(fmt(p.minijeu, score, roleDe(i)))}${j.humain ? '' : ' 🤖'}</small></span>
        <span class="gain">${gain ? `+${gain} 🪙` : '—'}</span></div>`;
    }).join('')}</div>
    <button class="btn jaune btn-large" id="b-aux-des">Aux dés ! 🎲</button>`;
  ouvrir('ov-resultats');
  son.fanfare();
  const f = P.formatDe(p);
  if (f.type === 'seul' && p.equipes[0].gagne && !p.equipes[0].egalite && estMoi(f.equipes[0][0])) succes.debloquer('fiesta-heros');
  if (enLigne) {
    $('b-aux-des').onclick = () => { EL.envoyer({ t: 'pret' }); $('b-aux-des').disabled = true; };
    majAttente();
    return;
  }
  $('b-aux-des').onclick = () => { fermer('ov-resultats'); P.versLesDes(p); suivre(); };
}

/* ------------------------------------------------------------------ */
/* Les dés et les déplacements                                          */
/* ------------------------------------------------------------------ */

const nomObjet = (id) => `${P.OBJETS[id].glyphe} ${P.OBJETS[id].nom}`;

function tourDeDes() {
  const i = P.quiLance(p);
  if (i === null) return;
  const j = p.joueurs[i];
  const d = P.desDe(p, i);
  PL.marquerActif(i);
  rendreClassement(i);
  const quoi = d.des === 0 ? '🗝️ tout droit vers l’étoile' : `${'🎲'.repeat(d.des)}${d.bonus ? ` + ${d.bonus}` : ''}`;
  // Le sac : un objet avant de lancer (un seul par tour).
  const sac = !d.objet && j.objets.length
    ? `<div class="objets-tour">${j.objets.map((o, k) => `<button type="button" data-objet="${k}" title="${esc(P.OBJETS[o].texte)}">${nomObjet(o)}</button>`).join('')}</div>` : '';
  const branche = (f) => $('console-texte').querySelectorAll('[data-objet]').forEach((bt) => {
    bt.onclick = () => { $('console-texte').querySelectorAll('[data-objet]').forEach((x) => { x.disabled = true; }); f(Number(bt.dataset.objet)); };
  });
  if (enLigne) {
    // Le serveur mène : il lance pour l'ordinateur, et attend nos dés quand c'est notre tour.
    if (i === moi) {
      console_(`${j.avatar} <b>À vous de lancer</b> : ${quoi}${sac}`, 'Lancer ! 🎲', async () => {
        EL.envoyer({ t: 'roule' });
        const tirage = d.des === 0 ? [] : await arreterDes(d.des);
        const choix = d.des === 0 ? [] : await choisirChemins(i, tirage.reduce((a, x) => a + x, 0) + d.bonus);
        EL.envoyer({ t: 'lancer', tirage, choix });
      });
      branche((k) => EL.envoyer({ t: 'objet', k }));
    } else console_(`${j.avatar} <b>${esc(j.nom)}</b> va lancer ${quoi}…`);
    return;
  }
  if (j.humain) {
    console_(`${j.avatar} <b>${esc(j.nom)}</b>, à vous de lancer : ${quoi}${sac}`, 'Lancer ! 🎲', async () => {
      const tirage = d.des === 0 ? [] : await arreterDes(d.des);
      lancer(tirage, d.des === 0 ? [] : await choisirChemins(i, tirage.reduce((a, x) => a + x, 0) + d.bonus));
    });
    branche(async (k) => {
      const r = P.utiliser(p, k);
      if (!r.ok) return;
      $('b-action').hidden = true;
      await montrerObjet(r.effet);
      sauver();
      tourDeDes();
    });
  } else { console_(`${j.avatar} <b>${esc(j.nom)}</b> lance…`); setTimeout(lancer, 900); }
}

/** Un objet utilisé : on le montre à tout le monde. */
async function montrerObjet(e) {
  const j = p.joueurs[e.i];
  let texte = `${j.avatar} ${esc(j.nom)} utilise ${nomObjet(e.id)} !`;
  if (e.id === 'aimant') texte += ` ${e.pieces} 🪙 volées à ${p.joueurs[e.de].avatar} ${esc(p.joueurs[e.de].nom)}.`;
  toast(texte, 2200);
  son.bon();
  await attendre(1400);
}

/** La boutique : un humain arrêté dessus choisit un objet, ou repart. */
function montrerBoutique() {
  const i = p.boutique.i;
  const j = p.joueurs[i];
  PL.marquerActif(i);
  if (enLigne && i !== moi) { console_(`🛒 ${j.avatar} <b>${esc(j.nom)}</b> fait ses courses…`); return; }
  console_(`🛒 ${j.avatar} <b>${esc(j.nom)}</b> est à la boutique.`);
  $('des').innerHTML = `<h2>🛒 La boutique</h2><p class="sous">${j.avatar} ${esc(j.nom)} · ${j.pieces} 🪙 · sac ${j.objets.length}/${P.OBJETS_MAX}</p>
    <div class="boutique">${P.enVente(p, i).map((o) => `<button type="button" data-achat="${o.id}" ${o.possible ? '' : 'disabled'}><span class="g">${o.glyphe}</span>
      <span><b>${o.nom}</b><small>${o.texte}</small></span><span class="prix">${o.prix} 🪙</span></button>`).join('')}</div>
    <button class="btn" type="button" id="b-sortir">Rien, merci</button>`;
  ouvrir('ov-des');
  const choisir = (id) => {
    fermer('ov-des');
    if (enLigne) { EL.envoyer({ t: 'acheter', id }); return; }
    if (!P.acheter(p, id).ok) return;
    if (id) { son.bon(); toast(`🛒 ${nomObjet(id)} dans le sac !`); }
    rendreClassement();
    if (p.phase === 'minijeu') toast(`🎉 Tour ${p.tour} !`, 1500);
    suivre();
  };
  $('des').querySelectorAll('[data-achat]').forEach((bt) => { bt.onclick = () => choisir(bt.dataset.achat); });
  $('b-sortir').onclick = () => choisir(null);
}

/**
 * Les dés roulent, et le joueur les arrête : un toucher (ou Espace, Entrée)
 * par dé. Les faces défilent dans le désordre, trop vite pour viser. Rend
 * les faces obtenues ; les dés restent affichés.
 */
function arreterDes(n) {
  return new Promise((fini) => {
    $('des').innerHTML = `<div class="des-ligne">${'<div class="de roule">?</div>'.repeat(n)}</div><div class="des-total"></div>
      <button class="btn jaune btn-large stop" type="button">STOP ✋</button>
      <p class="des-aide">Touchez l’écran pour arrêter ${n > 1 ? 'chaque dé' : 'le dé'} !</p>`;
    const ov = $('ov-des');
    ov.classList.add('a-toi');
    ouvrir('ov-des');
    const faces = [...$('des').querySelectorAll('.de')];
    const valeurs = faces.map(() => 1 + Math.floor(Math.random() * P.FACES));
    const tirage = [];
    const depuis = Date.now();
    const tic = setInterval(() => {
      faces.forEach((f, x) => {
        if (x < tirage.length) return;
        let v;
        do v = 1 + Math.floor(Math.random() * P.FACES); while (v === valeurs[x]);
        valeurs[x] = v;
        f.textContent = v;
      });
      son.de();
    }, 70);
    const stop = (e) => {
      e.preventDefault();
      if (Date.now() - depuis < 300) return;      // un double toucher n'arrête pas le dé tout de suite
      const x = tirage.length;
      tirage.push(valeurs[x]);
      faces[x].classList.remove('roule');
      faces[x].classList.add('pose');
      faces[x].textContent = valeurs[x];
      son.top();
      if (tirage.length < n) return;
      annulerDes();
      $('des').querySelector('.stop')?.remove();
      $('des').querySelector('.des-aide')?.remove();
      if (n === 2 && tirage[0] === 6 && tirage[1] === 6) succes.debloquer('fiesta-double-six');
      fini(tirage);
    };
    const clavier = (e) => { if (e.key === ' ' || e.key === 'Enter') stop(e); };
    ov.addEventListener('pointerdown', stop);
    addEventListener('keydown', clavier);
    annulerDes = () => {
      annulerDes = null;
      clearInterval(tic);
      ov.removeEventListener('pointerdown', stop);
      removeEventListener('keydown', clavier);
      ov.classList.remove('a-toi');
    };
  });
}

/** Sur un même téléphone : `tirage`, les dés qu'un humain vient d'arrêter (ils sont déjà à l'écran). */
async function lancer(tirage = null, choix = null) {
  if (occupe) return;
  occupe = true;
  const avant = p.joueurs.map((j) => j.pos);
  const res = P.lancer(p, tirage, choix);
  if (!res.ok) { occupe = false; fermer('ov-des'); suivre(); return; }
  // Le moteur a tout calculé ; l'écran rejoue le chemin depuis les anciennes places.
  const apres = p.joueurs.map((j) => j.pos);
  p.joueurs.forEach((j, k) => { j.pos = avant[k]; });
  await animerLancer(res.resultat, !!tirage);
  p.joueurs.forEach((j, k) => { j.pos = apres[k]; });
  for (const x of p.joueurs) PL.placerPion(x.i, x.pos, p);
  rendreClassement();
  await attendre(500);
  occupe = false;
  if (p.phase === 'minijeu' && p.tour > 1) toast(p.tour === p.tours - 2 ? '🔥 Les trois derniers tours : les cases comptent double !' : `🎉 Tour ${p.tour} !`, 2000);
  suivre();
}

/**
 * Montre un lancer : les dés (sauf s'ils sont déjà à l'écran), puis le pion
 * qui avance case par case, la case spéciale et ses effets.
 */
async function animerLancer(r, desMontres = false) {
  if (carteOuverte) basculerCarte(false);
  const j = p.joueurs[r.i];
  const nomDe = (k) => `${p.joueurs[k].avatar} ${esc(p.joueurs[k].nom)}`;
  // L'étoile est là où elle était avant ce lancer.
  PL.placerEtoile(r.etoiles.length ? r.etoiles[0].case : r.effet?.etoile ? r.effet.etoile.de : p.etoile);
  // L'ordinateur s'est servi d'un objet.
  if (r.objet && !p.joueurs[r.i].humain) await montrerObjet(r.objet);
  if (!r.tirage.length) {
    toast(`🗝️ ${nomDe(r.i)} file tout droit vers l’étoile !`, 1800);
    await attendre(700);
  } else {
    if (!desMontres) {
      // Les dés roulent, puis se posent.
      $('des').innerHTML = `<div class="des-ligne">${r.tirage.map(() => '<div class="de roule">?</div>').join('')}</div><div class="des-total"></div>`;
      ouvrir('ov-des');
      const faces = [...$('des').querySelectorAll('.de')];
      for (let k = 0; k < 10; k++) { faces.forEach((f) => { f.textContent = 1 + Math.floor(Math.random() * P.FACES); }); son.de(); await attendre(70); }
      faces.forEach((f, k) => { f.classList.remove('roule'); f.classList.add('pose'); f.textContent = r.tirage[k]; });
    }
    const total = $('des').querySelector('.des-total');
    if (total) total.innerHTML = `${r.total}${r.bonus ? `<small>dont +${r.bonus} de bonus</small>` : ''}`;
    son.top();
    await attendre(900);
    fermer('ov-des');
  }

  // Le pion avance, case par case ; devant l'étoile, on l'achète (ou pas).
  const pas = async (chemin, etoiles = []) => {
    for (let k = 0; k < chemin.length; k++) {
      j.pos = chemin[k];
      PL.placerPion(r.i, chemin[k], p);
      PL.sauterPion(r.i);
      son.pas();
      await attendre(210);
      const e = etoiles.find((x) => x.apres === k + 1);
      if (!e) continue;
      if (e.rate) { toast(`⭐ L’étoile coûte ${P.PRIX_ETOILE} 🪙… ${nomDe(r.i)} n’a pas assez.`, 1800); son.mauvais(); await attendre(900); continue; }
      toast(`⭐ ${nomDe(r.i)} achète une ÉTOILE !`, 2200);
      confettis(50);
      son.fanfare();
      await attendre(1200);
      PL.placerEtoile(e.nouvelle);
      await attendre(500);
    }
  };
  await pas(r.chemin, r.etoiles);
  if (r.effet) {
    const e = r.effet;
    PL.viserCase(e.case);
    const objet = (id) => (id ? nomObjet(id) : '');
    let texte = '';
    let bon = null;
    if (e.type === 'bleue') { texte = `🔵 +${e.pieces} pièces !`; bon = true; }
    else if (e.type === 'rouge') { texte = `🔴 ${String(e.pieces || 0).replace('-', '−')} pièces…`; bon = false; }
    else if (e.type === 'objet') { texte = e.objet ? `🎁 Cadeau : ${objet(e.objet)} !` : '🎁 Cadeau… mais le sac est plein !'; bon = true; }
    else if (e.type === 'boutique') texte = e.rien ? '🛒 La boutique… rien à acheter.' : e.achat ? `🛒 ${nomDe(r.i)} achète ${objet(e.achat)}.` : r.boutique ? '🛒 La boutique est ouverte !' : '🛒 Rien ne lui plaît.';
    else if (e.type === 'chance') {
      bon = true;
      texte = '❓ <b>Chance</b> : ' + ({
        cadeau: '+10 pièces !',
        partage: 'vous donnez 3 pièces à chacun.',
        quete: 'chacun vous donne 3 pièces !',
        echangePieces: `échange des pièces avec ${e.avec !== undefined ? nomDe(e.avec) : ''} !`,
        echangePlace: `échange de place avec ${e.avec !== undefined ? nomDe(e.avec) : ''} !`,
        objet: e.objet ? `un objet, ${objet(e.objet)} !` : 'un objet… mais le sac est plein.',
      })[e.sort];
    } else if (e.type === 'orage') {
      bon = false;
      texte = '⛈️ <b>Orage</b> : ' + (e.sort === 'etoile' ? 'l’étoile s’envole ailleurs !' : e.sort === 'objet' ? `${objet(e.objet)} s’envole !` : `${String(e.pieces || 0).replace('-', '−')} pièces.`);
      if (e.sort === 'etoile') PL.placerEtoile(e.etoile.vers);
    }
    if (texte) toast(texte, 2600);
    if (bon === true) son.bon(); else if (bon === false) son.mauvais(); else son.top();
    await attendre(900);
    await pas(e.chemin);
    for (const x of r.autres) if (x.pos !== undefined) { p.joueurs[x.i].pos = x.pos; PL.placerPion(x.i, x.pos, p); PL.sauterPion(x.i); }
  }
}

/* ------------------------------------------------------------------ */
/* En ligne : les états du serveur, rejoués un par un                   */
/* ------------------------------------------------------------------ */

function recevoir(m) {
  file.push(m);
  vider();
}

async function vider() {
  if (vidage) return;
  vidage = true;
  try {
    while (file.length) await traiterEnLigne(file.shift());
  } catch (err) {
    console.error('[fiesta] en ligne', err);
  } finally {
    vidage = false;
  }
}

async function traiterEnLigne(m) {
  if (m.t === 'fi:debut') {
    // Une nouvelle partie (ou une reprise) : le prochain état redessine tout.
    enLigne = true;
    p = null;
    vue = null;
    joueTour = 0;
    finComptee = false;
    agiCle = null;
    revVues = { tour: 0, n: 0 };
    arreterRoue?.();
    fermerDirect();
    ['ov-intro', 'ov-score', 'ov-resultats', 'ov-fin', 'ov-des', 'ov-pause'].forEach(fermer);
    return;
  }
  if (m.t === 'fi:etat') { surEtat(m.vue); return; }
  if (!p) return;
  if (m.t === 'fi:lance') {
    PL.marquerActif(m.r.i);
    console_('');
    // Nos dés sont posés à l'écran, sauf si le temps a filé et que le serveur a lancé pour nous.
    const poses = m.r.i === moi && !$('ov-des').hidden && !annulerDes;
    annulerDes?.();
    await animerLancer(m.r, poses);
    for (const x of p.joueurs) PL.placerPion(x.i, x.pos, p);
    await attendre(300);
    return;
  }
  if (m.t === 'fi:direct') { montrerDirect(m); return; }
  if (m.t === 'fi:objet') { await montrerObjet(m.effet); return; }
  if (m.t === 'fi:achat') { if (m.id) { toast(`🛒 ${p.joueurs[m.i].avatar} ${esc(p.joueurs[m.i].nom)} achète ${nomObjet(m.id)}.`); son.bon(); } return; }
  if (m.t === 'fi:roule' && p.phase === 'des') {
    const j = p.joueurs[m.i];
    console_(`${j.avatar} <b>${esc(j.nom)}</b> fait rouler ses dés… 🎲`);
    return;
  }
  if (m.t === 'fi:erreur' && p.phase === 'des' && P.quiLance(p) === moi) {
    // Nos dés ont été refusés : on recommence.
    fermer('ov-des');
    tourDeDes();
  }
}

/** Un état reçu du serveur. */
function surEtat(v) {
  const avant = p;
  vue = v;
  moi = v.moi;
  p = v.p;
  if (!avant) {
    aller('s-jeu');
    PL.dessiner(p);
    rendreClassement();
    suivre();
    return;
  }
  for (const x of p.joueurs) PL.placerPion(x.i, x.pos, p);
  const change = avant.phase !== p.phase || avant.tour !== p.tour || P.quiLance(avant) !== P.quiLance(p)
    || avant.jeu?.manche !== p.jeu?.manche || avant.jeu?.etape !== p.jeu?.etape
    // Un objet vient de changer les dés de celui qui lance.
    || JSON.stringify(P.desDe(avant, P.quiLance(avant)) ?? null) !== JSON.stringify(P.desDe(p, P.quiLance(p)) ?? null);
  if (!change) { rendreClassement(P.quiLance(p)); majAttente(); return; }
  if (avant.phase === 'minijeu' && p.phase !== 'minijeu') {
    arreterRoue?.();
    // Le direct reste un instant, le temps de voir le dernier tir.
    setTimeout(fermerDirect, 1500);
    fermer('ov-intro');
    // Le temps du mini-jeu s'est écoulé en pleine partie : l'ordinateur a joué pour nous.
    if (couperJeu) { couperJeu(); toast('⏱️ Temps écoulé !'); aller('s-jeu'); PL.dessiner(p); }
    // Notre score est encore à l'écran : « Suite » montrera les résultats.
    if (!$('ov-score').hidden) return;
  }
  if (avant.phase === 'resultats' && p.phase !== 'resultats') fermer('ov-resultats');
  if (avant.phase === 'boutique' && p.phase !== 'boutique') fermer('ov-des');
  PL.placerEtoile(p.etoile);
  suivre();
}

/** Qui reste-t-il à attendre (mini-jeu, résultats) ? */
/**
 * Le gardien des tirs au but joue en dernier, contre les tirs des autres : en
 * ligne, il attend qu'ils aient tous frappé.
 */
function gardienAttend(i) {
  if (!enLigne) return P.attendLesAutres(p, i);
  const f = P.formatDe(p);
  return f.type === 'seul' && !!MINIJEU[p.minijeu].soloEnDernier && f.equipes[0][0] === i && f.equipes[1].some((x) => !vue.faits[x]);
}

/* Le direct : les autres suivent le gardien, tir après tir. */
let directEl = null;
function montrerDirect({ i, e }) {
  if (!p || p.phase !== 'minijeu') return;
  const g = p.joueurs[i];
  const t = p.joueurs[e.tireur];
  if (!g || !t) return;
  if (!directEl) {
    directEl = document.createElement('div');
    directEl.className = 'direct';
    directEl.marque = [];
    document.body.appendChild(directEl);
  }
  const moiTireur = e.tireur === moi;
  const texte = e.resultat === 'arret' ? `🧤 ARRÊT de ${g.avatar} sur ${t.avatar} !`
    : e.resultat === 'but' ? `⚽ BUT de ${t.avatar} ${esc(t.nom)} !` : `❌ ${t.avatar} ${esc(t.nom)} rate son tir…`;
  directEl.marque.push(e.resultat === 'arret' ? '🧤' : e.resultat === 'but' ? '✅' : '❌');
  directEl.innerHTML = `<span class="en-direct">● EN DIRECT</span>
    <div class="evt flash">${texte}</div>
    <div class="score-direct">${directEl.marque.join(' ')}</div>
    <small>${g.avatar} ${esc(g.nom)} au but${moiTireur ? ' — c’était votre tir !' : ''}</small>`;
  if (e.resultat === 'but') son.bon(); else if (e.resultat === 'arret') son.mauvais(); else son.tic();
}
function fermerDirect() { directEl?.remove(); directEl = null; }

function majAttente() {
  if (!enLigne || !p || !vue) return;
  // Le cache-cache : qui fait quoi pendant qu'on attend.
  if (p.phase === 'minijeu' && p.jeu && !P.doitAgir(p, moi)) {
    const st = p.jeu;
    const f = p.joueurs[P.formatDe(p).equipes[0][0]];
    const pris = st.cacheurs.includes(moi) && !st.libres.includes(moi);
    console_(st.etape === 'cherche' ? `👻 ${f.avatar} <b>${esc(f.nom)}</b> cherche… (manche ${st.manche}/${st.manches})`
      : `🙈 Les joueurs se cachent… (manche ${st.manche}/${st.manches})${pris ? ' — vous êtes attrapé, regardez la suite !' : ''}`);
  }
  // Les tireurs ont tous frappé : au gardien !
  const bp = $('b-pret');
  if (p.phase === 'minijeu' && !$('ov-intro').hidden && bp?.disabled && !gardienAttend(moi)) {
    bp.disabled = false;
    bp.textContent = 'À vous, gardien ! 🧤';
    son.top();
  }
  const autour = (ok) => p.joueurs.filter((j) => !ok(j.i) && !vue.bots[j.i]).map((j) => j.avatar).join(' ');
  if (p.phase === 'minijeu' && vue.faits[moi]) {
    const qui = autour((i) => vue.faits[i]);
    console_(qui ? `⏳ En attente de ${qui}…` : '⏳ Les résultats arrivent…');
  }
  if (p.phase === 'resultats' && !$('ov-resultats').hidden && vue.prets[moi]) {
    const qui = autour((i) => vue.prets[i] || vue.absents[i]);
    $('b-aux-des').disabled = true;
    $('b-aux-des').textContent = qui ? `En attente de ${qui}…` : 'C’est parti !';
  }
}

/** La partie en ligne s'arrête (on a quitté, ou la table a fermé). */
function finirEnLigne() {
  arreterRoue?.();
  fermerDirect();
  couperJeu?.();
  annulerDes?.();
  enLigne = false;
  p = null;
  vue = null;
  file.length = 0;
  ['ov-intro', 'ov-score', 'ov-resultats', 'ov-fin', 'ov-des', 'ov-pause'].forEach(fermer);
}

/* ------------------------------------------------------------------ */
/* La fin                                                               */
/* ------------------------------------------------------------------ */

function montrerFin() {
  const g = p.joueurs[p.vainqueur];
  const tri = P.podium(p);
  const r = records();
  if (enLigne ? !finComptee : !p.compte) {
    if (enLigne) finComptee = true; else p.compte = true;
    r.parties += 1;
    if (estMoi(g.i)) {
      r.victoires += 1;
      succes.debloquer('fiesta-victoire');
      if (p.niveau === 'expert' && p.joueurs.some((x) => !x.humain)) succes.debloquer('fiesta-expert');
    }
    ecrire(CLE_RECORDS, r);
    if (!enLigne) ecrire(CLE_PARTIE, null);
  }
  const ordre = [1, 0, 2, 3].filter((k) => k < tri.length);
  $('fin').innerHTML = `<div class="couronne">👑</div>
    <h2>${g.avatar} ${esc(g.nom)} gagne !</h2>
    <p class="sous">${estMoi(g.i) ? 'Bravo, quelle fête ! 🎉' : g.humain ? 'Quelle partie ! La revanche ?' : 'L’ordinateur l’emporte… la revanche ?'}</p>
    <div class="podium">${ordre.map((k) => `<div class="marche p${k + 1}" style="--pc:${tri[k].couleur}">
      <span class="av">${tri[k].avatar}</span>${k + 1}<small style="font-size:.7rem">⭐${tri[k].etoiles} 🪙${tri[k].pieces}</small></div>`).join('')}</div>
    <div class="bonus-fin">${(p.bonus || []).map((b, k) => `<div style="animation-delay:${k * 350}ms">${P.BONUS[b.id].glyphe} <b>${P.BONUS[b.id].nom}</b> <small>(${P.BONUS[b.id].texte})</small> : ${b.gagnants.map((x) => p.joueurs[x].avatar).join(' ')} +1 ⭐</div>`).join('')}</div>
    <p class="sous">${p.tours} tours · on gagne aux étoiles, puis aux pièces</p>
    <div class="ligne-boutons"><button class="btn" id="b-fin-menu">Menu</button><button class="btn rose" id="b-revanche">Revanche !</button></div>`;
  ouvrir('ov-fin');
  confettis();
  son.fanfare();
  if (enLigne) {
    $('b-fin-menu').textContent = 'Quitter';
    $('b-fin-menu').onclick = () => { EL.quitter(); majMenu(); };
    $('b-revanche').textContent = 'Retour au salon';
    $('b-revanche').onclick = () => EL.envoyer({ t: 'rejouer' });
    return;
  }
  $('b-fin-menu').onclick = () => { fermer('ov-fin'); p = null; majMenu(); };
  $('b-revanche').onclick = () => { fermer('ov-fin'); p = null; places = lire(CLE_PLACES, null) || placesParDefaut(); lancerPartie(); };
}

/* ------------------------------------------------------------------ */
/* La salle des mini-jeux                                               */
/* ------------------------------------------------------------------ */

function ouvrirSalle() {
  const r = records();
  $('salle').innerHTML = MINIJEUX.map((m) => `<button class="carte-jeu" data-jeu="${m.id}">
    <span class="g">${m.glyphe}</span><b>${esc(m.nom)}</b>
    <small>${m.resoudre ? `${P.FORMATS.seul.glyphe} contre l’ordi` : r.jeux[m.id] !== undefined ? `Record : ${esc(fmt(m.id, r.jeux[m.id]))}` : 'Pas encore joué'}</small></button>`).join('');
  aller('s-salle');
}

/* ------------------------------------------------------------------ */
/* Les règles                                                           */
/* ------------------------------------------------------------------ */

function reglesHtml() {
  return `<p>De 2 à 4 joueurs, humains ou ordinateurs, sur une boucle de cases. Après le dernier tour, celui qui a le plus d’<b>étoiles ⭐</b> gagne (à égalité : le plus de pièces 🪙).</p>
  <h3>Un tour</h3>
  <p>1. <b>Un mini-jeu</b> : il rapporte des pièces (10 au premier, puis 5, puis 2 ; en équipe, 10 à chaque gagnant).<br>
  2. <b>On avance</b>, dans l’ordre du classement : un objet si on veut, puis on <b>arrête son dé</b> (de 1 à 10) en touchant l’écran.<br>
  3. <b>L’étoile</b> ⭐ attend sur une case : en passant devant avec <b>${P.PRIX_ETOILE} pièces</b>, on l’achète, et elle s’envole ailleurs.</p>
  <p>Les <b>trois derniers tours</b> 🔥, les cases bleues et rouges comptent double. À la fin, trois <b>étoiles bonus</b> : ${Object.values(P.BONUS).map((x) => `${x.glyphe} ${x.nom} (${x.texte})`).join(', ')}.</p>
  <h3>Les objets (${P.OBJETS_MAX} dans le sac, un par tour)</h3>
  <div class="grille">${Object.values(P.OBJETS).map((o) => `<div class="fiche"><span class="g">${o.glyphe}</span><div><b>${o.nom} · ${o.prix} 🪙</b><small>${o.texte}</small></div></div>`).join('')}</div>
  <h3>Trois sortes de mini-jeux</h3>
  <div class="grille">
    <div class="fiche"><span class="g">🎯</span><div><b>Chacun pour soi</b><small>10, 5, 2 pièces selon le rang.</small></div></div>
    <div class="fiche"><span class="g">🤝</span><div><b>2 contre 2</b><small>À quatre, en équipes tirées au sort. Les points des coéquipiers s’additionnent : 10 pièces à chaque gagnant.</small></div></div>
    <div class="fiche"><span class="g">⚔️</span><div><b>1 contre tous</b><small>À trois ou quatre. Le joueur seul a son propre rôle (gardien, fantôme…). S’il gagne : 15 pièces ; sinon, 10 à chacun des autres.</small></div></div>
  </div>
  <h3>Les cases</h3>
  <div class="grille">${Object.entries(P.CASES).filter(([k]) => k !== 'depart').map(([k, c]) => `<div class="fiche"><span class="g">${c.glyphe || (k === 'bleue' ? '🔵' : '🔴')}</span>
    <div><b>${c.nom}</b><small>${c.texte}</small></div></div>`).join('')}</div>
  ${['chacun', 'duo', 'seul'].map((st) => `<h3>${P.FORMATS[st].glyphe} Mini-jeux ${st === 'chacun' ? 'chacun pour soi' : st === 'duo' ? '2 contre 2' : '1 contre tous'}</h3>
  <div class="grille">${MINIJEUX.filter((m) => m.style === st).map((m) => `<div class="fiche"><span class="g">${m.glyphe}</span><div><b>${esc(m.nom)}</b><small>${esc(m.regle)}</small></div></div>`).join('')}</div>`).join('')}`;
}

/* ------------------------------------------------------------------ */
/* Branchements                                                         */
/* ------------------------------------------------------------------ */

function brancher() {
  $('b-nouvelle').addEventListener('click', ouvrirConfig);
  $('b-continuer').addEventListener('click', () => { const s = lire(CLE_PARTIE, null); if (!s) { majMenu(); return; } p = s; entrerEnJeu(); });
  $('b-salle').addEventListener('click', ouvrirSalle);
  $('b-lancer').addEventListener('click', lancerPartie);
  document.querySelectorAll('[data-va]').forEach((b) => b.addEventListener('click', () => (b.dataset.va === 's-menu' ? majMenu() : aller(b.dataset.va))));
  const sonBouton = (b) => b.addEventListener('click', () => { const m = basculerSon(); $('b-son').textContent = m ? '🔇' : '🔊'; $('b-son-menu').textContent = m ? '🔇' : '🔊'; });
  sonBouton($('b-son')); sonBouton($('b-son-menu'));
  $('b-son').textContent = estMuet() ? '🔇' : '🔊';
  document.querySelectorAll('[data-ouvre]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.ouvre === 'ov-regles') $('regles').innerHTML = reglesHtml(); ouvrir(b.dataset.ouvre); }));
  document.addEventListener('click', (e) => { const f = e.target.closest('[data-ferme]'); if (f) fermer(f.dataset.ferme); });
  $('b-pause').addEventListener('click', () => ouvrir('ov-pause'));
  $('b-menu').addEventListener('click', () => {
    fermer('ov-pause');
    arreterRoue?.();
    // En ligne, quitter la partie : l'ordinateur prend la place.
    if (enLigne) { EL.quitter(); majMenu(); return; }
    sauver(); p = null; majMenu();
  });
  $('b-enligne').addEventListener('click', () => EL.ouvrir());

  // Les places
  $('places').addEventListener('click', (e) => {
    const t = e.target.closest('[data-type]');
    if (t) {
      const i = Number(t.closest('.place').dataset.i);
      places[i].type = t.dataset.type;
      if (t.dataset.type === 'humain' && (!places[i].nom || P.NOMS_ORDI.includes(places[i].nom))) places[i].nom = `Joueur ${i + 1}`;
      rendrePlaces();
      return;
    }
    const a = e.target.closest('.place');
    if (a && !e.target.closest('input')) {
      const i = Number(a.dataset.i);
      if (places[i].type === 'vide') { places[i].type = 'ordi'; }
      placeActive = i;
      rendrePlaces();
    }
  });
  // La galerie : le personnage choisi va à la place active (échange s'il était déjà pris).
  $('galerie').addEventListener('click', (e) => {
    const t = e.target.closest('[data-av]');
    if (!t || places[placeActive]?.type === 'vide') return;
    let av = t.dataset.av;
    if (av === 'hasard') {
      const libres = P.AVATARS.filter((x) => !places.some((pl, k) => k !== placeActive && pl.avatar === x));
      av = libres[Math.floor(Math.random() * libres.length)];
    }
    const autre = places.findIndex((pl, k) => k !== placeActive && pl.avatar === av);
    if (autre >= 0) places[autre].avatar = places[placeActive].avatar;
    places[placeActive].avatar = av;
    son.tic?.();
    // Au suivant : la prochaine place occupée.
    const suivante = places.findIndex((pl, k) => k > placeActive && pl.type !== 'vide');
    if (suivante >= 0) placeActive = suivante;
    rendrePlaces();
  });
  $('b-carte').addEventListener('click', () => basculerCarte());
  addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && $('s-jeu').classList.contains('is-active') && !e.target.closest?.('input')) basculerCarte();
  });
  $('plateau').addEventListener('pointerdown', (e) => { if (carteOuverte) { glisse = { x: e.clientX, y: e.clientY }; e.preventDefault(); } });
  addEventListener('pointermove', (e) => { if (!glisse) return; PL.glisserCarte(e.clientX - glisse.x, e.clientY - glisse.y); glisse = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', () => { glisse = null; });
  $('plateau').addEventListener('wheel', (e) => { if (!carteOuverte) return; e.preventDefault(); PL.glisserCarte(0, 0, e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
  $('cartes-choix').addEventListener('click', (e) => {
    const c = e.target.closest('.carte-choix');
    if (!c) return;
    $('in-carte').value = c.dataset.carte;
    for (const b of $('cartes-choix').children) b.classList.toggle('on', b === c);
  });
  $('places').addEventListener('input', (e) => {
    const n = e.target.closest('[data-nom]');
    if (n) places[Number(n.dataset.nom)].nom = n.value;
  });

  // La salle
  $('salle').addEventListener('click', (e) => {
    const c = e.target.closest('[data-jeu]');
    if (c) montrerIntro({ minijeu: c.dataset.jeu }, true);
  });

  // Le plateau se redessine à la taille de l'écran.
  addEventListener('resize', () => { if (p && $('s-jeu').classList.contains('is-active')) PL.dessiner(p); });
}

brancher();
EL.init({
  aller, toast, recevoir, imgPerso, remplirImages, cartesChoix: rendreCartesChoix,
  finir: () => { finirEnLigne(); },
  nomPrefere: () => succes.pseudo?.() || lire(CLE_PLACES, null)?.find((x) => x.type === 'humain')?.nom || '',
  avatarPrefere: () => {
    const a = succes.profil?.().avatar;
    return P.AVATARS.includes(a) ? a : lire(CLE_PLACES, null)?.find((x) => x.type === 'humain')?.avatar || null;
  },
  retenirNom: () => {},
});
bandeau('fiesta', { visible: () => $('s-menu').classList.contains('is-active'), rejoindre: () => EL.ouvrir() });
succes.visiter('fiesta');
majMenu();
installerMusique('fiesta', { actif: () => !estMuet(), permis: () => !$('s-arene').classList.contains('is-active') });

if ('serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}

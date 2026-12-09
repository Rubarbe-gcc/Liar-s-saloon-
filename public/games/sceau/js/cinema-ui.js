/**
 * SCEAU — l'écran Cinéma : les deux films (« Le Pacte de Fumée » après la saison 1, « La Nuit sans Craie » après la saison 2) et la série « Les Carnets de Côme » (un épisode chaque samedi).
 * Depuis v256, il ne vit plus que dans l'appli GRAND ÉCRAN (plus d'onglet dans SCEAU). Sauvegarde `sceau.cinema` = { vus: { film1, film, ep1… }, reprise: { film: n° de scène } }.
 */

import { CHRONO, EPISODES, FILMS, filmDispo, baDispo, bandeAnnonceFilm, dureeDe, avancee, episodeDispo, prochainEpisode, dateEpisode, FIN_SAISON1, SAISON2, FIN_SAISON2, classementVivant, NIVEAUX_MAITRISE, SBIRES, idDe } from '../../../shared/sceau/cinema.js';

import { preparer as listeVoix, partVoix } from './voix-cine.js';

const CLE = 'sceau.cinema';
let D = null;          // { aller, jouerScenes, conf, sonner, bruits, restaurer, son, portrait, SORCIER }
let lecteur = null;
let retour = 'menu';
let J = null;          // le jour (AAAA-MM-JJ), ?jour= pour essayer

const $ = (id) => document.getElementById(id);
const RAZ = 2;   // v252 : les visionnages repartent de zéro une fois (le classement vivant part du début de l'histoire)
const lire = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); if (s?.raz !== RAZ) return { vus: {}, reprise: {}, raz: RAZ, revoir: {} }; return { vus: s.vus || {}, reprise: s.reprise || {}, raz: RAZ, revoir: s.revoir || {} }; } catch { return { vus: {}, reprise: {}, raz: RAZ, revoir: {} }; } };
/** Les voix d'un épisode ou d'un film sont arrivées quand presque toutes ses répliques en ont une. */
const VOIX_PRETES = 0.95;
const oeuvreDe = (id) => FILMS.find((f) => f.id === id) || EPISODES.find((e) => `ep${e.n}` === id);
/** Un épisode vu sans ses voix (vus[id] = { voix: part } à la fin, ou true) redevient « pas vu » quand ses voix arrivent : on le revoit avec. */
function voixArrivees() {
  const s = lire();
  let change = false;
  for (const [id, v] of Object.entries(s.vus)) {
    const o = !id.startsWith('ba-') && oeuvreDe(id);
    if (!o || (typeof v === 'object' && v.voix >= VOIX_PRETES)) continue;
    if (partVoix(o.scenes) >= VOIX_PRETES) { delete s.vus[id]; delete s.reprise[id]; s.revoir[id] = true; change = true; }
  }
  if (change) { ecrire(s); rendre(); }
}
const ecrire = (s) => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* plein */ } };
/** « Vu jusqu'ici » : tout ce qui vient avant dans l'histoire (épisodes et films sortis), jusqu'à id compris, est marqué vu (avec ses voix) ; le classement suit. */
function vuJusqua(id) {
  const s = lire(), i = CHRONO.findIndex((x) => x.cle === id);
  if (i < 0) return;
  for (const x of CHRONO.slice(0, i + 1)) {
    if (!(x.n ? episodeDispo(x.n, jour()) : filmDispo(x.o, jour()))) continue;
    if (!s.vus[x.cle]) s.vus[x.cle] = { voix: 1 };
    delete s.reprise[x.cle]; delete s.revoir[x.cle];
  }
  ecrire(s); rendre(); majOnglet();
}
const jour = () => J || (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const dateFr = (iso) => { const [a, m, j] = iso.split('-').map(Number); return `${JOURS[new Date(Date.UTC(a, m - 1, j)).getUTCDay()]} ${j} ${MOIS[m - 1]}${a !== 2026 ? ` ${a}` : ''}`; };
const duree = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}` : `${Math.round(s / 60)} min`);

/** Les épisodes sortis et pas encore vus (pour la pastille de l'onglet). */
function nouveautes() {
  const s = lire();
  return EPISODES.filter((e) => episodeDispo(e.n, jour()) && !s.vus[`ep${e.n}`]).length + FILMS.filter((f) => (filmDispo(f, jour()) ? !s.vus[f.id] : baDispo(f, jour()) && !s.vus[`ba-${f.id}`])).length;
}

export function majOnglet() {
  const n = nouveautes();
  const b = $('cinema-badge');
  if (b) { b.textContent = n ? String(n) : ''; b.classList.toggle('cache', !n); }
}

function rendre() {
  const s = lire();
  const j0 = jour();
  // Rien n'est montré avant sa sortie : un film apparaît avec sa bande-annonce une semaine avant, puis se regarde le jour même.
  $('cinema-film').innerHTML = FILMS.filter((f) => baDispo(f, j0)).map((f) => {
    const dispo = filmDispo(f, j0), vu = s.vus[f.id], rep = s.reprise[f.id];
    const boutons = dispo
      ? `<button class="btn" data-voir="${f.id}" data-depart="0">▶ ${vu ? 'Revoir' : 'Regarder'}</button>${rep ? `<button class="btn" data-voir="${f.id}" data-depart="${rep}">⏯ Reprendre (${Math.round(avancee(f.scenes, rep, 0, 0) * 100)} %)</button>` : ''}`
      : `<button class="btn" data-voir="ba-${f.id}" data-depart="0">▶ Bande-annonce</button>`;
    return `<div class="cfilm"><div class="cf-affiche"><small>${f.id === 'film' ? 'Le film final' : 'Film 1'}</small><b>${f.titre}</b><i>SCEAU</i></div>
    <div class="cf-texte"><p>${f.resume}</p><p class="cf-info">${duree(dureeDe(f.scenes))} · ${f.scenes.filter((x) => x.combat).length} combats${!dispo ? ` · <b>au cinéma le ${dateFr(f.date)}</b>` : vu ? ' · ✓ vu' : s.revoir[f.id] ? ' · 🎙 Maintenant avec les voix' : ' · Nouveau'}</p>
    <div class="cf-boutons">${boutons}</div></div></div>`;
  }).join('');
  const j = jour();
  const cartes = EPISODES.filter((e) => episodeDispo(e.n, j)).map((e) => {
    const dispo = episodeDispo(e.n, j), vu = s.vus[`ep${e.n}`];
    const r = s.reprise[`ep${e.n}`];
    const tete = e.scenes.find((x) => x.combat && x.acteurs.every((a) => D.SORCIER[a]))?.acteurs || ['come'];
    const titreSaison = e.n === 1 ? '<div class="cep-saison">Saison 1 · Le Voyage des Cinq Pages</div>' : '';
    return `${titreSaison}<button class="cep${dispo ? '' : ' verrou'}${vu ? ' vu' : ''}" data-voir="ep${e.n}" data-depart="${r || 0}"${dispo ? '' : ' disabled'}>
      <span class="cep-num">${e.n}</span><span class="cep-faces">${tete.map((id) => D.portrait(D.SORCIER[id], 40)).join('')}</span>
      <span class="cep-txt"><b>${e.titre}</b><small>${e.resume}</small><em>${dispo ? `${duree(dureeDe(e.scenes))}${vu ? ' · ✓ vu' : s.revoir[`ep${e.n}`] ? ' · 🎙 Maintenant avec les voix' : ' · Nouveau'}${r ? ' · ⏯ en cours' : ''}` : `🔒 ${dateFr(dateEpisode(e.n))}`}</em></span>
      ${dispo && !vu ? `<span class="cep-jusqua" data-jusqua="ep${e.n}" title="Marquer ${e.n > 1 ? `les épisodes 1 à ${e.n}` : 'l’épisode 1'} comme vus">✓ Vu jusqu’ici</span>` : ''}<span class="cep-go">${dispo ? '▶' : '🔒'}</span></button>`;
  });
  const p = prochainEpisode(j);
  if (p.n > FIN_SAISON1 && !EPISODES.some((e) => e.n > FIN_SAISON1)) cartes.push(`<div class="cep-saison">Saison 2 · La Cité d’Ivoire · ${dateFr(SAISON2)}</div>`);
  cartes.push(`<div class="cep bientot"><span class="cep-num">${p.n}</span><span class="cep-txt"><b>${p.titre || 'Épisode ' + p.n}</b><small>${p.resume || 'La suite des Carnets de Côme.'}</small><em>Bientôt · ${dateFr(p.date)}</em></span><span class="cep-go">⏳</span></div>`);
  $('cinema-episodes').innerHTML = cartes.join('');
  rendreClassement(s.vus);
  majOnglet();
}

/** Le classement vivant : il bouge avec les épisodes et les films vus ; ceux qu'on n'a pas encore rencontrés restent cachés (???). */
function rendreClassement(vus) {
  const liste = classementVivant(vus);
  const visage = (k) => {
    if (SBIRES[k] && !SBIRES[k].nomme) return '<span class="ccl-sbire">👤</span>';
    const id = idDe(k);
    return D.SORCIER[id] ? D.portrait(D.SORCIER[id], 34) : `<span class="ccl-sbire">${id === 'come' ? '✏️' : '✦'}</span>`;
  };
  const fleche = (x) => (x.nouveau ? '<span class="ccl-f nouveau">NOUVEAU</span>'
    : x.palierNeuf ? `<span class="ccl-f palier" title="${NIVEAUX_MAITRISE[x.niveau - 1].nom}">⬆ NIVEAU ${x.niveau}</span>`
    : x.monte > 0 ? `<span class="ccl-f monte">▲ ${x.monte}</span>` : x.monte < 0 ? `<span class="ccl-f baisse">▼ ${-x.monte}</span>`
    : x.dp ? `<span class="ccl-f ${x.dp > 0 ? 'monte' : 'baisse'}">${x.dp > 0 ? '+' : '−'}${Math.abs(x.dp)}</span>` : '<span class="ccl-f">–</span>');
  const nVus = Object.keys(vus).filter((k) => vus[k] && !k.startsWith('ba-')).length;
  const legende = NIVEAUX_MAITRISE.map((n) => `<span class="ccl-niv n${n.n}">${n.n} · ${n.nom}</span>`).join('');
  $('cinema-classement').innerHTML = `<p class="ccl-explique">Le classement bouge avec ce que tu as regardé (${nVus ? `${nVus} épisode${nVus > 1 ? 's' : ''} ou film${nVus > 1 ? 's' : ''} vu${nVus > 1 ? 's' : ''}` : 'rien encore : regarde le premier épisode'}). Les flèches : depuis le dernier vu. Ouvrir son Territoire augmente les chances de gagner de 30 % à 80 %, selon la puissance.</p><div class="ccl-legende">${legende}</div>` +
    liste.map((x) => x.connu
      ? `<div class="ccl n${x.niveau}"><span class="ccl-rang">${x.rang}</span>${visage(x.cle)}<span class="ccl-nom"><b>${x.nom}</b><small>${NIVEAUX_MAITRISE[x.niveau - 1].nom}${x.niveau >= 2 ? ` · avantage +${Math.round(x.avantage * 100)} %` : ''}</small></span>${fleche(x)}<span class="ccl-barre"><i style="width:${x.p}%"></i></span><span class="ccl-p">${x.p}</span></div>`
      : `<div class="ccl cache-perso"><span class="ccl-rang">${x.rang}</span><span class="ccl-sbire">?</span><span class="ccl-nom"><b>???</b><small>Pas encore rencontré</small></span><span class="ccl-f"></span><span class="ccl-barre"></span><span class="ccl-p">?</span></div>`).join('');
}

export function ouvrirCinema(depuis) {
  if (depuis) retour = depuis;
  rendre();
  listeVoix()?.then(voixArrivees);
  D.aller('cinema');
}

/** Regarde le film ('film') ou un épisode ('ep2'), à partir de la scène `depart`. */
export function regarder(id, depart = 0) {
  const film = FILMS.find((f) => f.id === id);
  const ba = id.startsWith('ba-') && FILMS.find((f) => `ba-${f.id}` === id);
  const oeuvre = ba ? { scenes: bandeAnnonceFilm(ba, `Au cinéma le ${dateFr(ba.date)}`) } : film || EPISODES.find((e) => `ep${e.n}` === id);
  if (!oeuvre || lecteur) return null;
  D.son.reveiller?.();   // le son ne démarre qu'après un clic : sans ça, le film restait muet
  const scenes = oeuvre.scenes;
  const titre = ba ? null : film ? { petit: film.petit, grand: film.titre } : { petit: `Les Carnets de Côme · épisode ${oeuvre.n}`, grand: oeuvre.titre };
  const premiere = Math.max(0, Math.min(scenes.length - 1, depart | 0));
  lecteur = D.jouerScenes(scenes, {
    titre: premiere === 0 ? titre : null, arene: scenes[0].arene, qualite: D.conf.qualite, sonner: D.sonner, bruits: D.bruits, restaurer: D.restaurer,
    depart: premiere, progres: (i, k, tp) => avancee(scenes, i, k, tp),
    fini: ({ scene, complet } = {}) => {
      lecteur = null;
      D.son.couperAmbiance?.();
      const s = lire();
      if (complet) { s.vus[id] = ba ? true : { voix: +partVoix(scenes).toFixed(3) }; delete s.reprise[id]; delete s.revoir[id]; } else if (scene > 0) s.reprise[id] = scene;
      ecrire(s);
      ouvrirCinema();
    },
  });
  return lecteur;
}

export function initCinema(outils) {
  D = outils;
  const q = new URLSearchParams(location.search).get('jour');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) J = q;
  $('b-cinema')?.addEventListener('click', () => { D.sonner('bip'); ouvrirCinema(D.ecran()); });
  $('cinema-retour').addEventListener('click', () => D.aller(retour === 'cinema' ? 'menu' : retour));
  $('s-cinema').addEventListener('click', (e) => {
    const jq = e.target.closest('[data-jusqua]');
    if (jq) { e.stopPropagation(); vuJusqua(jq.dataset.jusqua); return; }
    const b = e.target.closest('[data-voir]');
    if (b && !b.disabled) regarder(b.dataset.voir, +b.dataset.depart || 0);
  });
  majOnglet();
  listeVoix()?.then(voixArrivees);
}

export const cinemaEnCours = () => lecteur;

/** Le point sur la série pour l'appli GRAND ÉCRAN : épisodes sortis et vus, nouveautés, prochain rendez-vous. */
export function etatCinema() {
  const s = lire(), j0 = jour();
  const sortis = EPISODES.filter((e) => episodeDispo(e.n, j0));
  const films = FILMS.filter((f) => filmDispo(f, j0) || baDispo(f, j0));
  return { sortis: sortis.length, vus: sortis.filter((e) => s.vus[`ep${e.n}`]).length, films: films.map((f) => ({ titre: f.titre, sorti: filmDispo(f, j0), vu: !!s.vus[f.id], date: dateFr(f.date) })), nouveautes: nouveautes(), prochain: (() => { const p = prochainEpisode(j0); return p.n <= FIN_SAISON2 ? { ...p, date: dateFr(p.date) } : null; })() };
}

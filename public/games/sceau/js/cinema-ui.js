/**
 * SCEAU — l'écran Cinéma : le film « La Nuit sans Craie » et la série « Les Carnets de Côme » (un épisode chaque samedi).
 * Onglet 🎬 en bas à droite des menus. Sauvegarde `sceau.cinema` = { vus: { film, ep1… }, reprise: { film: n° de scène } }.
 */

import { EPISODES, FILM, dureeDe, avancee, episodeDispo, prochainEpisode, dateEpisode, FIN_SAISON1, SAISON2 } from '../../../shared/sceau/cinema.js';

const CLE = 'sceau.cinema';
let D = null;          // { aller, jouerScenes, conf, sonner, bruits, restaurer, son, portrait, SORCIER }
let lecteur = null;
let retour = 'menu';
let J = null;          // le jour (AAAA-MM-JJ), ?jour= pour essayer

const $ = (id) => document.getElementById(id);
const lire = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); return { vus: s?.vus || {}, reprise: s?.reprise || {} }; } catch { return { vus: {}, reprise: {} }; } };
const ecrire = (s) => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* plein */ } };
const jour = () => J || (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (iso) => { const [a, m, j] = iso.split('-').map(Number); return `samedi ${j} ${MOIS[m - 1]}${a !== 2026 ? ` ${a}` : ''}`; };
const duree = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}` : `${Math.round(s / 60)} min`);

/** Les épisodes sortis et pas encore vus (pour la pastille de l'onglet). */
function nouveautes() {
  const s = lire();
  return EPISODES.filter((e) => episodeDispo(e.n, jour()) && !s.vus[`ep${e.n}`]).length + (s.vus.film ? 0 : 1);
}

export function majOnglet() {
  const n = nouveautes();
  const b = $('cinema-badge');
  if (b) { b.textContent = n ? String(n) : ''; b.classList.toggle('cache', !n); }
}

function rendre() {
  const s = lire();
  const dF = dureeDe(FILM.scenes);
  const rep = s.reprise.film;
  $('cinema-film').innerHTML = `<div class="cf-affiche"><small>Le film</small><b>${FILM.titre}</b><i>SCEAU</i></div>
    <div class="cf-texte"><p>${FILM.resume}</p><p class="cf-info">${duree(dF)} · ${FILM.scenes.filter((x) => x.combat).length} combats${s.vus.film ? ' · ✓ vu' : ''}</p>
    <div class="cf-boutons"><button class="btn" data-voir="film" data-depart="0">▶ ${s.vus.film ? 'Revoir' : 'Regarder'}</button>${rep ? `<button class="btn" data-voir="film" data-depart="${rep}">⏯ Reprendre (${Math.round(avancee(FILM.scenes, rep, 0, 0) * 100)} %)</button>` : ''}</div></div>`;
  const j = jour();
  const cartes = EPISODES.map((e) => {
    const dispo = episodeDispo(e.n, j), vu = s.vus[`ep${e.n}`];
    const r = s.reprise[`ep${e.n}`];
    const tete = e.scenes.find((x) => x.combat && x.acteurs.every((a) => D.SORCIER[a]))?.acteurs || ['come'];
    const titreSaison = e.n === 1 ? '<div class="cep-saison">Saison 1 · Le Voyage des Cinq Pages</div>' : '';
    return `${titreSaison}<button class="cep${dispo ? '' : ' verrou'}${vu ? ' vu' : ''}" data-voir="ep${e.n}" data-depart="${r || 0}"${dispo ? '' : ' disabled'}>
      <span class="cep-num">${e.n}</span><span class="cep-faces">${tete.map((id) => D.portrait(D.SORCIER[id], 40)).join('')}</span>
      <span class="cep-txt"><b>${e.titre}</b><small>${e.resume}</small><em>${dispo ? `${duree(dureeDe(e.scenes))}${vu ? ' · ✓ vu' : ' · Nouveau'}${r ? ' · ⏯ en cours' : ''}` : `🔒 ${dateFr(dateEpisode(e.n))}`}</em></span>
      <span class="cep-go">${dispo ? '▶' : '🔒'}</span></button>`;
  });
  const p = prochainEpisode(j);
  if (p.n > FIN_SAISON1 && !EPISODES.some((e) => e.n > FIN_SAISON1)) cartes.push(`<div class="cep-saison">Saison 2 · La Cité d’Ivoire · ${dateFr(SAISON2)}</div>`);
  cartes.push(`<div class="cep bientot"><span class="cep-num">${p.n}</span><span class="cep-txt"><b>${p.titre || 'Épisode ' + p.n}</b><small>${p.resume || 'La suite des Carnets de Côme.'}</small><em>Bientôt · ${dateFr(p.date)}</em></span><span class="cep-go">⏳</span></div>`);
  $('cinema-episodes').innerHTML = cartes.join('');
  majOnglet();
}

export function ouvrirCinema(depuis) {
  if (depuis) retour = depuis;
  rendre();
  D.aller('cinema');
}

/** Regarde le film ('film') ou un épisode ('ep2'), à partir de la scène `depart`. */
export function regarder(id, depart = 0) {
  const oeuvre = id === 'film' ? FILM : EPISODES.find((e) => `ep${e.n}` === id);
  if (!oeuvre || lecteur) return null;
  D.son.reveiller?.();   // le son ne démarre qu'après un clic : sans ça, le film restait muet
  const scenes = oeuvre.scenes;
  const titre = id === 'film' ? { petit: 'SCEAU · le film', grand: FILM.titre } : { petit: `Les Carnets de Côme · épisode ${oeuvre.n}`, grand: oeuvre.titre };
  const premiere = Math.max(0, Math.min(scenes.length - 1, depart | 0));
  lecteur = D.jouerScenes(scenes, {
    titre: premiere === 0 ? titre : null, arene: scenes[0].arene, qualite: D.conf.qualite, sonner: D.sonner, bruits: D.bruits, restaurer: D.restaurer,
    depart: premiere, progres: (i, k, tp) => avancee(scenes, i, k, tp),
    fini: ({ scene, complet } = {}) => {
      lecteur = null;
      D.son.couperAmbiance?.();
      const s = lire();
      if (complet) { s.vus[id] = true; delete s.reprise[id]; } else if (scene > 0) s.reprise[id] = scene;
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
  $('b-cinema').addEventListener('click', () => { D.sonner('bip'); ouvrirCinema(D.ecran()); });
  $('cinema-retour').addEventListener('click', () => D.aller(retour === 'cinema' ? 'menu' : retour));
  $('s-cinema').addEventListener('click', (e) => {
    const b = e.target.closest('[data-voir]');
    if (b && !b.disabled) regarder(b.dataset.voir, +b.dataset.depart || 0);
  });
  majOnglet();
}

export const cinemaEnCours = () => lecteur;

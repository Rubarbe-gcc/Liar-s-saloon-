/**
 * VESTIAIRE — la salle de la série dans GRAND ÉCRAN : l'affiche, les épisodes (qui arrivent à leur date ; `?jour=` pour essayer),
 * ce qu'on a vu et où on s'est arrêté (clé `vestiaire.vus`).
 */

import { EPISODES, SAISONS, episodeDispo } from '../../../shared/vestiaire/serie.js';
import { PERSOS } from '../../../shared/vestiaire/clubs.js';
import { visage } from './visage.js';
import { jouerEpisode } from './lecteur.js';

const CLE = 'vestiaire.vus';
const lire = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); return { vus: s?.vus || {}, reprise: s?.reprise || {} }; } catch { return { vus: {}, reprise: {} }; } };
const ecrire = (s) => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* stockage plein */ } };

const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function jour() {
  const q = new URLSearchParams(location.search).get('jour');
  return q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : local(new Date());
}
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (d) => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };

/** L'état pour la carte de l'accueil de GRAND ÉCRAN. */
export function etatVestiaire() {
  const s = lire(), j = jour();
  const sortis = EPISODES.filter((e) => episodeDispo(e, j));
  const prochain = EPISODES.find((e) => !episodeDispo(e, j));
  const vus = sortis.filter((e) => s.vus[e.id]).length;
  return {
    lignes: [`${SAISONS.length} saisons · ${sortis.length} épisode${sortis.length > 1 ? 's' : ''} sortis · ${vus}/${sortis.length} vus`, ...(prochain ? [`Prochain épisode : saison ${prochain.s}, n° ${prochain.n}, le ${dateFr(prochain.date)}`] : [])],
    nouveautes: sortis.length - vus,
    progres: sortis.length ? vus / sortis.length : 0,
  };
}

/** Prépare la salle (section #s-vestiaire). */
export function initVestiaire({ aller, conf, sonner }) {
  const $ = (id) => document.getElementById(id);
  $('vs-retour').addEventListener('click', () => aller('accueil'));
  $('vs-aff-visage').innerHTML = visage(PERSOS.isaac, 'ego', { tenue: '#1b2a5c', id: 'aff', cadre: 'gros' });

  let saison = 0;
  function rendre() {
    const s = lire(), j = jour();
    if (!saison) saison = Math.max(1, ...EPISODES.filter((e) => episodeDispo(e, j) && !s.vus[e.id]).map((e) => e.s).slice(0, 1));
    $('vs-saisons').innerHTML = SAISONS.map((S) => `<button class="vs-saison${S.n === saison ? ' actif' : ''}" data-saison="${S.n}">Saison ${S.n}<small>${S.titre}</small></button>`).join('');
    const S = SAISONS[saison - 1];
    $('vs-saison-resume').textContent = S.resume;
    $('vs-episodes').innerHTML = EPISODES.filter((e) => e.s === saison).map((e) => {
      const dispo = episodeDispo(e, j), vu = s.vus[e.id], r = s.reprise[e.id];
      return `<button class="vs-ep-carte${vu ? ' vu' : ''}" data-ep="${e.id}" data-depart="${r || 0}"${dispo ? '' : ' disabled'}>
        <span class="vs-n">${e.n}</span>
        <span><b>${e.titre}</b><small>${dispo ? e.resume : 'Bientôt.'}</small>
        <em>${dispo ? (vu ? '✓ vu' : r ? '⏯ en cours' : 'Nouveau') : `🔒 le ${dateFr(e.date)}`}</em></span>
        <span class="vs-go">${dispo ? '▶' : '🔒'}</span></button>`;
    }).join('');
  }

  $('vs-saisons').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-saison]');
    if (b) { saison = +b.dataset.saison; rendre(); }
  });
  $('vs-episodes').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ep]');
    if (!b || b.disabled) return;
    sonner?.('bip');
    const e = EPISODES.find((x) => x.id === +b.dataset.ep);
    jouerEpisode(document.body, {
      episode: e, depart: +b.dataset.depart || 0, qualite: conf.qualite,
      fin: (complet, scene) => {
        const s = lire();
        if (complet) { s.vus[e.id] = true; delete s.reprise[e.id]; } else if (scene > 0) s.reprise[e.id] = scene;
        ecrire(s);
        rendre();
      },
    });
  });

  return { ouvrir: () => { rendre(); aller('vestiaire'); } };
}

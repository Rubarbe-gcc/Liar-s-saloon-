/**
 * FERRAILLE — la salle de la série dans GRAND ÉCRAN (section #s-ferraille) : les épisodes sortis, vus et en cours.
 * Sauvegardes : ferraille.vus { id: true }, ferraille.reprise { id: plan }.
 */

import { suiteDe } from '../js/suite.js';
import { OEUVRES, EPISODES, aujourdhui, sorti, dateFr, suivantDe } from '../../../shared/ferraille/serie.js';
import { jouerEpisode } from './lecteur.js';
import { robot } from './robots.js';
import { decor } from './decor.js';

const CLE_VUS = 'ferraille.vus', CLE_REPRISE = 'ferraille.reprise';
const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle)) || {}; } catch { return {}; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage plein */ } };
const dispo = (e, j) => e.ecrit && sorti(e, j);

/** Pour la carte de l'accueil. */
export function etatFerraille() {
  const j = aujourdhui(), vus = lire(CLE_VUS);
  const sortis = EPISODES.filter((e) => dispo(e, j));
  const nbVus = sortis.filter((e) => vus[e.id]).length;
  const prochain = EPISODES.find((e) => !sorti(e, j));
  return {
    lignes: [sortis.length ? `${sortis.length} épisode${sortis.length > 1 ? 's' : ''} · ${nbVus}/${sortis.length} vus` : `Sortie le ${dateFr(EPISODES[0].date)}`,
      ...(prochain && sortis.length ? [`Prochain épisode le ${dateFr(prochain.date)}`] : [])],
    nouveautes: sortis.length - nbVus,
    progres: sortis.length ? nbVus / sortis.length : 0,
    ...suiteDe(sortis, vus, lire(CLE_REPRISE), (e) => `Épisode ${e.n} · ${e.titre}`, j),
  };
}

export function initFerraille({ aller }) {
  const $ = (id) => document.getElementById(id);
  $('fe-retour').addEventListener('click', () => aller('accueil'));
  $('fe-aff-fond').innerHTML = decor('foire', 'nuit', 'aff');
  $('fe-aff-heros').innerHTML = robot('moineau', 'combat', { id: 'aff' });

  function rendre() {
    const j = aujourdhui(), vus = lire(CLE_VUS), rep = lire(CLE_REPRISE);
    const O = OEUVRES[0];
    const eps = EPISODES.filter((e) => e.oeuvre === O.id && sorti(e, j));
    $('fe-resume').textContent = eps.length ? `Saison ${O.num} · ${O.sousTitre}` : `La saison ${O.num} arrive le ${dateFr(EPISODES[0].date)}.`;
    $('fe-episodes').innerHTML = eps.map((e) => {
      if (!e.ecrit) return `<div class="fl-ep"><span class="num">${e.n}</span><span><b>En préparation</b><small>Bientôt dans la salle.</small></span></div>`;
      const vu = vus[e.id], r = rep[e.id];
      return `<button class="fl-ep fe-ep" data-ep-fe="${e.id}"><span class="num">${e.n}</span>
        <span><b>${e.titre}</b><small>${e.resume}</small>${r && !vu ? '<span class="fl-barre"><i style="width:40%"></i></span>' : ''}</span>
        <span class="vu">${vu ? '✓ vu' : r ? '⏯ en cours' : 'Nouveau'}</span></button>`;
    }).join('');
    const p = EPISODES.find((e) => !sorti(e, j));
    $('fe-bientot').textContent = p ? `Prochain épisode le ${dateFr(p.date)}.` : '';
  }

  function jouer(id) {
    const e = EPISODES.find((x) => x.id === id);
    if (!e) return;
    const rep = lire(CLE_REPRISE);
    jouerEpisode(document.body, {
      ep: e, suivant: suivantDe(id, aujourdhui()), depart: rep[id] || 0,
      fin: ({ auBout, plan, total }) => {
        const vus = lire(CLE_VUS), r = lire(CLE_REPRISE);
        if (auBout || plan >= total - 2) { vus[id] = true; delete r[id]; } else if (plan > 0) r[id] = plan;
        ecrire(CLE_VUS, vus); ecrire(CLE_REPRISE, r);
        rendre();
      },
    });
  }

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ep-fe]');
    if (b) jouer(Number(b.dataset.epFe));
  });
  $('fe-zero').addEventListener('click', () => {
    if (!confirm('Tout revoir depuis le début ? Les épisodes vus et les reprises seront effacés.')) return;
    ecrire(CLE_VUS, {}); ecrire(CLE_REPRISE, {}); rendre();
  });
  return { ouvrir: () => { rendre(); aller('ferraille'); }, jouer };
}

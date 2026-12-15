/**
 * FIL DE LAME — la salle de la série dans GRAND ÉCRAN (section #s-fildelame) :
 * les onglets des saisons et des films (seulement ce qui est annoncé), les épisodes sortis, vus et en cours.
 * Sauvegardes : fildelame.vus { id: true }, fildelame.reprise { id: plan }.
 */

import { suiteDe } from '../js/suite.js';
import { OEUVRES, EPISODES, aujourdhui, sorti, dateFr, debutOeuvre, oeuvreAnnoncee, suivantDe } from '../../../shared/fildelame/serie.js';
import { jouerEpisode } from './lecteur.js';
import { visage } from './visage.js';
import { decor } from './decor.js';

const CLE_VUS = 'fildelame.vus', CLE_REPRISE = 'fildelame.reprise';
const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle)) || {}; } catch { return {}; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage plein */ } };
const nomOeuvre = (O) => (O.film ? `Film ${O.num}` : `Saison ${O.num}`);
const dispo = (e, j) => e.ecrit && sorti(e, j);

/** Pour la carte de l'accueil. */
export function etatFildelame() {
  const j = aujourdhui(), vus = lire(CLE_VUS);
  const sortis = EPISODES.filter((e) => dispo(e, j));
  const nbVus = sortis.filter((e) => vus[e.id]).length;
  const prochain = EPISODES.find((e) => !sorti(e, j));
  return {
    lignes: [`${sortis.length} épisode${sortis.length > 1 ? 's' : ''} · ${nbVus}/${sortis.length} vus`,
      ...(prochain ? [prochain.film ? `Le film le ${dateFr(prochain.date)}` : `Prochain épisode le ${dateFr(prochain.date)}`] : [])],
    nouveautes: sortis.length - nbVus,
    progres: sortis.length ? nbVus / sortis.length : 0,
    ...suiteDe(sortis, vus, lire(CLE_REPRISE), (e) => `${e.film ? 'Film' : `Épisode ${e.n}`} · ${e.titre}`, j),
  };
}

export function initFildelame({ aller }) {
  const $ = (id) => document.getElementById(id);
  $('fl-retour').addEventListener('click', () => aller('accueil'));
  $('fl-aff-fond').innerHTML = decor('kasumizato', 'nuit');
  $('fl-aff-heros').innerHTML = visage('mio', 'determine', { id: 'aff' });
  let oeuvre = null;

  function rendre() {
    const j = aujourdhui(), vus = lire(CLE_VUS), rep = lire(CLE_REPRISE);
    const visibles = OEUVRES.filter((O) => oeuvreAnnoncee(O.id, j));
    if (!oeuvre || !visibles.some((O) => O.id === oeuvre)) {
      const aVoir = EPISODES.find((e) => dispo(e, j) && !vus[e.id]);
      oeuvre = aVoir ? aVoir.oeuvre : visibles[visibles.length - 1].id;
    }
    $('fl-onglets').innerHTML = visibles.map((O) => {
      const ouvert = debutOeuvre(O.id) <= j;
      return `<button class="fl-onglet${O.id === oeuvre ? ' actif' : ''}" data-oeuvre-fl="${O.id}">${nomOeuvre(O)} · ${ouvert ? O.titre : 'Bientôt'}</button>`;
    }).join('');
    const O = OEUVRES.find((x) => x.id === oeuvre), ouvert = debutOeuvre(O.id) <= j;
    $('fl-resume').textContent = ouvert ? O.resume : `${O.film ? 'Le film' : `La saison ${O.num}`} « ${O.titre} » arrive le ${dateFr(debutOeuvre(O.id))}.`;
    const eps = EPISODES.filter((e) => e.oeuvre === oeuvre && sorti(e, j));
    $('fl-episodes').innerHTML = eps.map((e) => {
      if (!e.ecrit) return `<div class="fl-ep"><span class="num">${e.film ? '🎞' : e.n}</span><span><b>En préparation</b><small>Bientôt dans la salle.</small></span></div>`;
      const vu = vus[e.id], r = rep[e.id];
      return `<button class="fl-ep" data-ep-fl="${e.id}"><span class="num">${e.film ? '🎞' : e.n}</span>
        <span><b>${e.titre}</b><small>${e.resume}</small>${r && !vu ? '<span class="fl-barre"><i style="width:40%"></i></span>' : ''}</span>
        <span class="vu">${vu ? '✓ vu' : r ? '⏯ en cours' : 'Nouveau'}</span></button>`;
    }).join('');
    const p = EPISODES.find((e) => e.oeuvre === oeuvre && !sorti(e, j));
    $('fl-bientot').textContent = p ? (p.film ? `Au cinéma le ${dateFr(p.date)}.` : `Prochain épisode le ${dateFr(p.date)} · un nouvel épisode chaque mardi.`) : '';
  }

  function jouer(id) {
    const e = EPISODES.find((x) => x.id === id);
    if (!e) return;
    const rep = lire(CLE_REPRISE);
    jouerEpisode(document.body, {
      ep: e, film: e.film, suivant: suivantDe(id, aujourdhui()), depart: rep[id] || 0,
      fin: ({ auBout, plan, total }) => {
        const vus = lire(CLE_VUS), r = lire(CLE_REPRISE);
        if (auBout || plan >= total - 2) { vus[id] = true; delete r[id]; } else if (plan > 0) r[id] = plan;
        ecrire(CLE_VUS, vus); ecrire(CLE_REPRISE, r);
        rendre();
      },
    });
  }

  document.addEventListener('click', (ev) => {
    const o = ev.target.closest('[data-oeuvre-fl]');
    if (o) { oeuvre = o.dataset.oeuvreFl; rendre(); return; }
    const b = ev.target.closest('[data-ep-fl]');
    if (b) jouer(Number(b.dataset.epFl));
  });
  $('fl-zero').addEventListener('click', () => {
    if (!confirm('Tout revoir depuis le début ? Les épisodes vus et les reprises seront effacés.')) return;
    ecrire(CLE_VUS, {}); ecrire(CLE_REPRISE, {}); oeuvre = null; rendre();
  });
  return { ouvrir: () => { rendre(); aller('fildelame'); }, jouer };
}

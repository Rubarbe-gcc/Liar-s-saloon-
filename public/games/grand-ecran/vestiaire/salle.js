/**
 * VESTIAIRE — la salle de la série dans GRAND ÉCRAN : l'affiche, les épisodes (qui arrivent à leur date ; `?jour=` pour essayer),
 * ce qu'on a vu et où on s'est arrêté (clé `vestiaire.ressac`).
 */

import { suiteDe } from '../js/suite.js';
import { EPISODES, SAISONS, episodeDispo, saisonVisible, baSaisonDispo, bandeAnnonce, debutSaison, classementVivant, dateFr } from '../../../shared/vestiaire/serie.js';
import { PERSOS, CLUBS } from '../../../shared/vestiaire/clubs.js';
import { visage } from './visage.js';
import { jouerEpisode } from './lecteur.js';

const CLE = 'vestiaire.ressac';   // la nouvelle histoire (le Fort du Ressac) repart de zéro
const lire = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); return { vus: s?.vus || {}, reprise: s?.reprise || {} }; } catch { return { vus: {}, reprise: {} }; } };
const ecrire = (s) => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* stockage plein */ } };

const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function jour() {
  const q = new URLSearchParams(location.search).get('jour');
  return q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : local(new Date());
}
const JOUEURS = {};
for (const c of Object.values(CLUBS)) for (const j of c.joueurs) JOUEURS[j.cle] = { nom: j.nom, club: c.court || c.abr };
/** Le prochain épisode, seulement si sa saison se montre déjà (rien n'est dévoilé avant sa bande-annonce). */
const prochainVisible = (j) => { const p = EPISODES.find((e) => !episodeDispo(e, j)); return p && saisonVisible(p.s, j) ? p : null; };

/** L'état pour la carte de l'accueil de GRAND ÉCRAN. */
export function etatVestiaire() {
  const s = lire(), j = jour();
  const sortis = EPISODES.filter((e) => episodeDispo(e, j));
  const prochain = prochainVisible(j);
  const vus = sortis.filter((e) => s.vus[e.id]).length;
  const nS = SAISONS.filter((S) => saisonVisible(S.n, j)).length;
  return {
    lignes: [`${nS} saison${nS > 1 ? 's' : ''} · ${sortis.length} épisode${sortis.length > 1 ? 's' : ''} sortis · ${vus}/${sortis.length} vus`, ...(prochain ? [prochain.n === 1 ? `Saison ${prochain.s} le ${dateFr(prochain.date)} · bande-annonce disponible` : `Prochain épisode le ${dateFr(prochain.date)}`] : [])],
    nouveautes: sortis.length - vus,
    progres: sortis.length ? vus / sortis.length : 0,
    ...suiteDe(sortis, s.vus, s.reprise, (e) => `Saison ${e.s} · épisode ${e.n} · ${e.titre}`, j),
  };
}

/** Prépare la salle (section #s-vestiaire). */
export function initVestiaire({ aller, conf, sonner }) {
  const $ = (id) => document.getElementById(id);
  $('vs-retour').addEventListener('click', () => aller('accueil'));
  $('vs-aff-visage').innerHTML = visage(PERSOS.noe, 'ego', { tenue: '#1b2a5c', id: 'aff', cadre: 'gros' });

  let saison = 0;
  function rendre() {
    const s = lire(), j = jour();
    const visibles = SAISONS.filter((S) => saisonVisible(S.n, j));
    if (!saison || !visibles.some((S) => S.n === saison)) {
      const aVoir = EPISODES.find((e) => episodeDispo(e, j) && !s.vus[e.id]);
      saison = aVoir ? aVoir.s : visibles[visibles.length - 1].n;
    }
    $('vs-saisons').innerHTML = visibles.map((S) => {
      const sortie = debutSaison(S.n) <= j;
      return `<button class="vs-saison${S.n === saison ? ' actif' : ''}${sortie ? '' : ' bientot'}" data-saison="${S.n}">${S.film ? 'Le film' : `Saison ${S.n}`}<small>${sortie ? S.titre : 'Bientôt'}</small></button>`;
    }).join('');
    const S = SAISONS[saison - 1], sortie = debutSaison(saison) <= j;
    $('vs-saison-resume').textContent = sortie ? S.resume : `${SAISONS[saison - 1].film ? 'Le film' : `La saison ${saison}`} arrive le ${dateFr(debutSaison(saison))}. En attendant, la bande-annonce.`;
    const cartes = [];
    if (baSaisonDispo(saison, j)) {
      cartes.push(`<button class="vs-ep-carte ba${s.vus[`ba${saison}`] ? ' vu' : ''}" data-ba="${saison}"><span class="vs-n">▶</span><span><b>Bande-annonce</b><small>Saison ${saison}${sortie ? '' : ` · le ${dateFr(debutSaison(saison))}`}</small><em>${s.vus[`ba${saison}`] ? '✓ vue' : 'Nouveau'}</em></span><span class="vs-go">▶</span></button>`);
    }
    for (const e of EPISODES.filter((x) => x.s === saison && episodeDispo(x, j))) {
      const vu = s.vus[e.id], r = s.reprise[e.id];
      cartes.push(`<button class="vs-ep-carte${vu ? ' vu' : ''}" data-ep="${e.id}" data-depart="${r || 0}">
        <span class="vs-n">${e.n}</span>
        <span><b>${e.titre}</b><small>${e.resume}</small><em>${vu ? '✓ vu' : r ? '⏯ en cours' : 'Nouveau'}</em></span>
        <span class="vs-go">▶</span></button>`);
    }
    const p = prochainVisible(j);
    if (sortie && p && p.s === saison) cartes.push(`<div class="vs-ep-carte bientot"><span class="vs-n">${p.n}</span><span><b>Prochain épisode</b><small>Le ${dateFr(p.date)}</small></span><span class="vs-go">🔒</span></div>`);
    $('vs-episodes').innerHTML = cartes.join('');
    rendreClassement(s);
  }

  /** Le Classement vivant : seulement ce qu'on a vu. */
  function rendreClassement(s) {
    const c = classementVivant(s.vus), box = $('vs-classement-vivant');
    if (!c) { box.innerHTML = '<p class="vs-cv-vide">Le Classement apparaîtra ici quand tu l’auras vu dans un épisode.</p>'; return; }
    const fl = (x) => (x.nouveau ? '<em class="nouveau">NOUVEAU</em>' : x.monte > 0 ? `<em class="monte">▲ ${x.monte}</em>` : x.monte < 0 ? `<em class="baisse">▼ ${-x.monte}</em>` : '<em>–</em>');
    box.innerHTML = `<p class="vs-cv-titre">${c.titre} <small>· après « ${c.ep.titre} » (saison ${c.ep.s}, épisode ${c.ep.n})</small></p>` + c.lignes.map((x) => !x.connu ? `<div class="vs-cv inconnu"><b>${x.rang}</b><span class="vs-cv-v">?</span><span class="vs-cv-nom">???<small>Pas encore rencontré</small></span><em></em><i>? ${c.unite}</i></div>` : `<div class="vs-cv${x.out ? ' out' : ''}${x.cle === 'noe' ? ' moi' : ''}"><b>${x.rang}</b><span class="vs-cv-v">${PERSOS[x.cle] ? visage(PERSOS[x.cle], x.out ? 'triste' : 'neutre', { cadre: 'gros', id: `cv${x.cle}` }) : ''}</span><span class="vs-cv-nom">${JOUEURS[x.cle]?.nom || x.cle}<small>${JOUEURS[x.cle]?.club || ''}${x.out ? ' · éliminé' : ''}</small></span>${fl(x)}<i>${x.pts} ${c.unite}</i></div>`).join('');
  }

  // Tout revoir depuis le début : on oublie les épisodes vus et où on s'était arrêté (le Classement repart de zéro).
  $('vs-zero').addEventListener('click', () => {
    if (!confirm('Oublier tous les épisodes vus de Vestiaire et tout revoir depuis le début ?')) return;
    ecrire({ vus: {}, reprise: {} });
    saison = 0;
    rendre();
  });
  $('vs-saisons').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-saison]');
    if (b) { saison = +b.dataset.saison; rendre(); }
  });
  $('vs-episodes').addEventListener('click', (ev) => {
    const ba = ev.target.closest('[data-ba]');
    if (ba) {
      sonner?.('bip');
      const n = +ba.dataset.ba;
      jouerEpisode(document.body, { episode: bandeAnnonce(n), qualite: conf.qualite, fin: (complet) => { const s = lire(); if (complet) s.vus[`ba${n}`] = true; ecrire(s); rendre(); } });
      return;
    }
    const b = ev.target.closest('[data-ep]');
    if (!b || b.disabled) return;
    sonner?.('bip');
    jouer(+b.dataset.ep, +b.dataset.depart || 0);
  });
  function jouer(id, depart = lire().reprise[id] || 0) {
    const e = EPISODES.find((x) => x.id === id);
    if (!e) return;
    jouerEpisode(document.body, {
      episode: e, depart, qualite: conf.qualite,
      fin: (complet, scene) => {
        const s = lire();
        if (complet) { s.vus[e.id] = true; delete s.reprise[e.id]; } else if (scene > 0) s.reprise[e.id] = scene;
        ecrire(s);
        rendre();
      },
    });
  }

  return { ouvrir: () => { rendre(); aller('vestiaire'); }, jouer };
}

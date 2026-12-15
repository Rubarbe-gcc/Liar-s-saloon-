/**
 * GRAND ÉCRAN — l'appli des films et des séries d'INSERT COIN.
 * L'accueil présente le catalogue (`CATALOGUE`) ; chaque œuvre ouvre sa salle.
 * Les Carnets de Côme (et les films de SCEAU) réutilisent le Cinéma de SCEAU tel quel :
 * mêmes données (shared/sceau/cinema.js), même lecteur, même sauvegarde (`sceau.cinema`),
 * donc les épisodes et les films apparaissent ici tout seuls le jour de leur sortie.
 * Ajouter une série : une entrée dans CATALOGUE (et sa salle).
 */

import { initCinema, ouvrirCinema, etatCinema, majOnglet } from '../../sceau/js/cinema-ui.js';
import { jouerScenes } from '../../sceau/js/cinematique.js';
import * as son from '../../sceau/js/sons.js';
import { portrait } from '../../sceau/js/portrait.js';
import { bruitsFilm, sonCine } from '../../sceau/js/bruits-cine.js';
import { SORCIER } from '../../../shared/sceau/sorciers.js';
import { definirHeros, nouveauProfil } from '../../../shared/sceau/voyage.js';
import { initVestiaire, etatVestiaire } from '../vestiaire/salle.js';
import { initFildelame, etatFildelame } from '../fildelame/salle.js';
import { initFerraille, etatFerraille } from '../ferraille/salle.js';
import { reglages, changer } from './reglages.js';

const $ = (id) => document.getElementById(id);

/* ---------------- Les écrans ---------------- */
let ecran = 'accueil';
function aller(nom) {
  for (const s of document.querySelectorAll('.ecran')) s.classList.toggle('actif', s.id === `s-${nom}`);
  ecran = nom;
  if (nom === 'accueil') rendreAccueil();
}

/* ---------------- La qualité de l'image (la même que dans SCEAU) ---------------- */
const CLE_CONF = 'sceau.config';
const lireConf = () => { try { return JSON.parse(localStorage.getItem(CLE_CONF)) || {}; } catch { return {}; } };
const conf = { qualite: lireConf().qualite || (matchMedia('(pointer: coarse)').matches ? 'moyenne' : 'haute') };
$('ge-qualite').value = conf.qualite;
$('ge-qualite').addEventListener('change', (e) => {
  conf.qualite = e.target.value;
  try { localStorage.setItem(CLE_CONF, JSON.stringify({ ...lireConf(), qualite: conf.qualite })); } catch { /* stockage plein */ }
});

/* ---------------- Les réglages communs (sous-titres, volumes) ---------------- */
$('ge-st').value = String(reglages.sousTitres);
$('ge-voix').value = String(reglages.voix);
$('ge-musique').value = String(reglages.musique);
$('ge-st').addEventListener('change', (e) => changer('sousTitres', e.target.value));
$('ge-voix').addEventListener('input', (e) => changer('voix', e.target.value));
$('ge-musique').addEventListener('input', (e) => changer('musique', e.target.value));

/* ---------------- La dernière fois qu'on a ouvert chaque œuvre (ordre de « Reprendre ») ---------------- */
const CLE_DERNIERS = 'grandecran.derniers';
const derniers = () => { try { return JSON.parse(localStorage.getItem(CLE_DERNIERS)) || {}; } catch { return {}; } };
const noter = (id) => { try { localStorage.setItem(CLE_DERNIERS, JSON.stringify({ ...derniers(), [id]: Date.now() })); } catch { /* stockage plein */ } };

/* ---------------- Le catalogue ---------------- */
let salleVestiaire = null;
const CATALOGUE = [
  {
    id: 'carnets', genre: 'Série', univers: 'SCEAU', titre: 'Les Carnets de Côme',
    resume: 'Côme, apprenti sorcier de Brume-Haute, part sur la route des cinq pages avec Pernelle. Des Territoires qui s’ouvrent, des maîtres qu’on ne touche pas, et l’ombre de Silas.',
    affiche: 'linear-gradient(150deg,#ff9a3d,#7a2bd6 38%,#1d1460 70%,#07061a)',
    ouvrir: () => ouvrirCinema('accueil'),
    etat: () => {
      const e = etatCinema();
      const films = e.films.map((f) => `${f.sorti ? '🎞' : '🔜'} ${f.titre}${f.sorti ? (f.vu ? ' · ✓ vu' : ' · au cinéma') : ` · le ${f.date}`}`);
      return {
        lignes: [`${e.sortis > 10 ? "Saisons 1 et 2" : "Saison 1"} · ${e.sortis} épisodes · ${e.vus}/${e.sortis} vus`, ...films, ...(e.prochain ? [`Prochain épisode : n° ${e.prochain.n}, ${e.prochain.date}`] : [])],
        nouveautes: e.nouveautes,
        progres: e.sortis ? e.vus / e.sortis : 0,
      };
    },
  },
  {
    id: 'vestiaire', genre: 'Série', univers: 'PLEIN STADE', titre: 'Vestiaire',
    resume: 'Vingt-cinq joueurs, cinq maillots, un Classement : après chaque match, les derniers ne joueront plus jamais. Isaac, le 9 qui n’a jamais tiré au but, commence dernier.',
    affiche: 'repeating-conic-gradient(from 0deg at 70% 40%,#0d1330 0 4deg,#1b2a5c 4deg 8deg)',
    ouvrir: () => salleVestiaire.ouvrir(),
    jouer: (id) => salleVestiaire.jouer(id), icone: '⚽',
    etat: etatVestiaire,
  },
  {
    id: 'fildelame', genre: 'Série animée', univers: 'ORIGINALE', titre: 'Fil de Lame',
    resume: 'Chaque vie est un fil. Quand le père de Mio perd le sien et devient un Défait, la jeune peintre de lanternes prend la lame. Trois saisons et deux films.',
    affiche: 'linear-gradient(160deg,#0d0d12 0 35%,#3a1d52 60%,#e8b52a 61% 63%,#0d0d12 64%)',
    ouvrir: () => salleFildelame.ouvrir(),
    jouer: (id) => salleFildelame.jouer(id), icone: '🗡',
    etat: etatFildelame,
  },
  {
    id: 'ferraille', genre: 'Série animée', univers: 'ORIGINALE', titre: 'Ferraille',
    resume: 'Les robots boxent à la place des humains. Une ancienne championne ruinée, son neveu de onze ans et un vieux robot d’entraînement trouvé dans une casse, des combats de parking jusqu’à la grande Ligue.',
    affiche: 'linear-gradient(200deg,#0a0a10 0 40%,#3d5a7a 60%,#ffd23f 61% 64%,#0a0a10 65%)',
    ouvrir: () => salleFerraille.ouvrir(),
    jouer: (id) => salleFerraille.jouer(id), icone: '🥊',
    etat: etatFerraille,
  },
];
let salleFildelame = null, salleFerraille = null;

const carte = (o, grande = false) => {
  const st = o.etat();
  return `<button class="ge-carte${grande ? ' grande' : ''}" data-oeuvre="${o.id}" style="--affiche:${o.affiche}">
    <span class="ge-aff"><small>${o.genre} · ${o.univers}</small><b>${o.titre}</b>${st.aujourdhui ? `<i class="ge-neuf ge-jour">NOUVEAU aujourd’hui</i>` : st.nouveautes ? `<i class="ge-neuf">${st.nouveautes} nouveau${st.nouveautes > 1 ? 'x' : ''}</i>` : ''}</span>
    <span class="ge-txt">${grande ? `<p>${o.resume}</p>` : ''}${st.lignes.map((l) => `<em>${l}</em>`).join('')}
      <span class="ge-barre"><s style="width:${Math.round(st.progres * 100)}%"></s></span>
      <span class="ge-voir">${st.progres > 0 && st.progres < 1 ? '▶ Continuer' : st.progres >= 1 ? '▶ Revoir' : '▶ Regarder'}</span></span>
  </button>`;
};

/** La rangée « Reprendre » : les séries commencées, la dernière ouverte d'abord. */
function rendreReprendre() {
  const d = derniers();
  const l = CATALOGUE.filter((o) => o.jouer).map((o) => ({ o, s: o.etat().suite })).filter((x) => x.s)
    .sort((a, b) => (d[b.o.id] || 0) - (d[a.o.id] || 0));
  $('ge-reprendre').classList.toggle('cache', !l.length);
  $('ge-reprendre-liste').innerHTML = l.map(({ o, s }) => `<button class="ge-repr" data-reprendre="${o.id}" data-ep="${s.id}" style="--affiche:${o.affiche}"><i>${o.icone || '▶'}</i>
    <span><b>${o.titre}</b><small>${s.texte}</small><em>${s.enCours ? '▶ Reprendre' : '▶ Épisode suivant'}</em></span></button>`).join('');
}

function rendreAccueil() {
  rendreReprendre();
  $('ge-affiche').innerHTML = carte(CATALOGUE[0], true);
  // Le rayon « Toutes les œuvres » se montre dès qu'il y a plus d'une œuvre.
  $('ge-catalogue').innerHTML = CATALOGUE.length > 1 ? CATALOGUE.map((o) => carte(o)).join('') : '';
  $('ge-rayon').classList.toggle('cache', CATALOGUE.length < 2);
}

document.addEventListener('click', (e) => {
  const r = e.target.closest('[data-reprendre]');
  if (r) {
    const o = CATALOGUE.find((x) => x.id === r.dataset.reprendre);
    if (!o) return;
    son.reveiller(); sonCine('bip'); noter(o.id);
    o.ouvrir();
    o.jouer(isNaN(+r.dataset.ep) ? r.dataset.ep : +r.dataset.ep);
    return;
  }
  const b = e.target.closest('[data-oeuvre]');
  if (!b) return;
  son.reveiller();
  sonCine('bip');
  noter(b.dataset.oeuvre);
  CATALOGUE.find((o) => o.id === b.dataset.oeuvre)?.ouvrir();
});

/* ---------------- Le Cinéma de SCEAU, branché ici ---------------- */
initCinema({
  aller, jouerScenes, conf, son, portrait, SORCIER,
  sonner: sonCine, bruits: bruitsFilm,
  restaurer: () => definirHeros(nouveauProfil()),
  ecran: () => ecran,
});
salleVestiaire = initVestiaire({ aller, conf, sonner: sonCine });
salleFildelame = initFildelame({ aller });
salleFerraille = initFerraille({ aller });
majOnglet();
rendreAccueil();

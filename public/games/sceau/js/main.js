/**
 * SCEAU — le jeu : le menu, le choix des sorciers, le combat (la boucle à 60
 * images par seconde, le tableau par-dessus la 3D, la Fêlure, la cinématique
 * du Territoire, le Choc), la fin, la pause, les commandes et le jeu en ligne.
 *
 * Le combat est joué par le moteur partagé (shared/sceau/combat.js) ; la 3D
 * (scene3d.js) ne fait que le montrer.
 */

import { SORCIERS, SORCIER, BOSS, DIFFICULTES, TERRITOIRES } from '../../../shared/sceau/sorciers.js';
import { sortsDe, SECRETS } from '../../../shared/sceau/sorts.js';
import { creerCombat, pas, chronoTexte, tempsTexte, reparerDecor, FPS, MANCHE, TERRITOIRE } from '../../../shared/sceau/combat.js';
import { NIVEAUX } from '../../../shared/sceau/ia.js';
import { CINE, COMBO } from '../../../shared/sceau/regles.js';
import { creerScene } from './scene3d.js';
import * as son from './sons.js';
import * as touches from './touches.js';
import * as net from './enligne.js';
import { creerApercu } from './apercu3d.js';
import { creerApercuArene } from './apercu-arene.js';
import { TENUES, FINS, RIVAUX, tenueDe, tenuesDebloquees, cheminsAccomplis, tousAccomplis, accomplir, creerChemin, histoire, finirChapitre, estLibre, sorciersLibres } from './arcade.js';
import { CHAPITRES, CHAPITRE, chapitreOuvert, debloqueAu, combatDe } from '../../../shared/sceau/histoire.js';
import { jouerScenes } from './cinematique.js';
import { initVoyage, brancherVoyage, ouvrirVoyage, ouvrirVille, voyageEvs, voyageFin, revenirVoyage, profil as profilVoyage, regler as reglerVoyage, cineVoyage } from './voyage-ui.js';
import { niveauDe as niveauVoyage, VILLE as VILLES_V, definirHeros } from '../../../shared/sceau/voyage.js';
import { creerManga } from './manga.js';
import { initCinema, ouvrirCinema, regarder as regarderFilm, majOnglet, cinemaEnCours } from './cinema-ui.js';
import * as succes from '../../../shared/succes.js';
import * as voix from './voix.js';
import { crisDe } from './cris.js';
import { ARENES, ARENES_IDS } from '../../../shared/sceau/arenes.js';

const S = son.S;
const $ = (id) => document.getElementById(id);
const PAS = 1 / FPS;
let ecran = 'menu';
let apercuArene = null;
function aller(nom) {
  if (nom !== 'choix' && apercuArene) apercuArene.arreter();
  for (const s of document.querySelectorAll('.ecran')) s.classList.toggle('actif', s.id === `s-${nom}`);
  ecran = nom;
  document.querySelector('.fond').classList.toggle('cache', nom === 'match');
  document.getElementById('b-cinema')?.classList.toggle('cache', nom === 'match' || nom === 'cinema');
}

/* ------------------------------------------------------------------ */
/* Les réglages et les records                                          */
/* ------------------------------------------------------------------ */

const CLE = 'sceau.config';
const conf = { moi: 'ysolde', lui: 'corentin', boss: 'megalithe', niveau: 1, diff: 1, adv: 'mannequin', arene: 'hasard', tenue: {}, qualite: matchMedia('(pointer: coarse)').matches ? 'moyenne' : 'haute' };
try { Object.assign(conf, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch { /* ignore */ }
if (!SORCIER[conf.moi] || !estLibre(conf.moi)) conf.moi = 'ysolde';
if (!SORCIER[conf.lui] || !estLibre(conf.lui)) conf.lui = 'corentin';
if (!BOSS[conf.boss]) conf.boss = 'megalithe';
if (!conf.tenue || typeof conf.tenue !== 'object') conf.tenue = {};
if (conf.arene !== 'hasard' && !ARENES[conf.arene]) conf.arene = 'hasard';
/** L'arène du combat : celle choisie, ou une au hasard. */
const areneDe = (a) => (ARENES[a] ? a : ARENES_IDS[(Math.random() * ARENES_IDS.length) | 0]);
/** La liste des arènes (un menu déroulant). */
const menuArenes = (id, actuel) => `<select class="arenes" id="${id}"><option value="hasard"${actuel === 'hasard' ? ' selected' : ''}>🎲 Au hasard</option>${ARENES_IDS.map((k) => `<option value="${k}"${k === actuel ? ' selected' : ''}>${ARENES[k].nom}</option>`).join('')}</select>`;
/** La tenue portée : la seconde seulement si elle est débloquée et choisie. */
const altDe = (id) => !!(conf.tenue[id] && tenuesDebloquees()[id]);
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(conf)); } catch { /* ignore */ } };
const CLE_REC = 'sceau.records';
let records = {};
try { records = JSON.parse(localStorage.getItem(CLE_REC) || '{}') || {}; } catch { /* ignore */ }
const recordDe = (boss, d) => records[boss]?.[d] ?? null;

/* ------------------------------------------------------------------ */
/* Les portraits (SVG)                                                  */
/* ------------------------------------------------------------------ */

/** Le signe des mains qui ouvre chaque Territoire : [nom, comment le faire]. */
const SIGNES_NOMS = {
  paumes: ['la Flamme ouverte', 'les deux paumes en avant, les doigts écartés qui ondulent comme un feu'],
  triangle: ['le Paratonnerre', 'les deux index levés au-dessus de la tête, qui grésillent'],
  coupe: ['la Coupe de givre', 'les mains en coupe devant soi, autour d’un flocon'],
  poings: ['le Poing de roche', 'deux poings serrés jusqu’à trembler, l’un devant, l’autre contre le cœur'],
  croix: ['le Double Pinceau', 'les bras ouverts, chaque main tient un pinceau invisible et trace'],
  gong: ['la Paume du gong', 'une paume tendue qui vibre, l’autre poing armé'],
  orbite: ['l’Astre retenu', 'les bras écartés, paumes vers le ciel, les doigts qui retiennent un astre'],
  prisme: ['le Prisme', 'trois doigts levés vers le ciel, l’autre paume à plat comme un miroir'],
  lame: ['la Main-Lame', 'un bras tendu, la main en lame qui montre son tranchant, l’autre poing à la garde'],
  cadre: ['le Cadre', 'les doigts en équerre devant les yeux, qui cadrent l’horizon'],
  modele: ['le Modelage', 'les mains devant soi qui pétrissent une forme invisible'],
  eclosion: ['l’Éclosion', 'les poignets joints sous le menton, les doigts qui s’ouvrent comme une fleur'],
  sablier: ['le Sablier', 'une main au-dessus de l’autre, le sable qui file entre les doigts'],
  hurle: ['le Hurlement', 'les bras levés en V, les griffes vers la lune, la tête en arrière'],
  disque: ['le Disque solaire', 'les bras en cercle au-dessus de la tête, les doigts ouverts comme des rayons'],
  spirale: ['la Spirale', 'une main qui tourne au-dessus de la tête, l’autre qui pousse le vent devant soi'],
  fiole: ['la Fiole', 'deux doigts portent une fiole invisible aux lèvres, l’autre main en coupe dessous'],
  conque: ['la Conque', 'les deux mains en coquillage devant la bouche, comme pour appeler la mer'],
  voile: ['le Voile', 'une paume sur les yeux, l’autre main qui tombe dans le dos'],
  poles: ['les Deux Pôles', 'les bras écartés, deux poings qui tremblent de se repousser'],
  papillon: ['le Papillon', 'les poignets croisés devant la poitrine, les doigts qui battent comme des ailes'],
  alveole: ['l’Alvéole', 'les pouces et les index forment une alvéole devant le visage'],
  aile: ['l’Envergure', 'les bras rejetés en arrière, les doigts écartés comme des plumes'],
  pli: ['le Pli', 'deux mains plates, l’une plie l’autre comme une feuille'],
  cadenas: ['le Cadenas', 'les poignets croisés comme enchaînés, les poings serrés'],
  spore: ['la Spore', 'les paumes ouvertes sous le menton, on souffle dessus'],
  eventail: ['l’Éventail', 'une main déploie des cartes invisibles, l’autre reste dans le dos'],
  lanterne: ['la Lanterne', 'une main lève une lanterne invisible, l’autre se pose sur le cœur'],
  volute: ['la Volute', 'les mains qui roulent la fumée à hauteur de hanche'],
  baguette: ['la Baguette', 'une main bat la mesure, l’autre s’ouvre vers l’orchestre'],
  trace: ['le Trait', 'la paume ouverte sur la poitrine, l’index tendu qui dessine un cercle dans l’air'],
  tisse: ['la Navette', 'les doigts entrelacés devant la poitrine, qui passent et repassent le fil'],
  engrenage: ['l’Engrenage', 'deux poings l’un contre l’autre, qui tournent comme des roues dentées'],
  pincee: ['la Pincée', 'deux doigts serrés levés devant les yeux, l’autre main au repos'],
  creuset: ['le Creuset', 'les deux paumes en coupe devant le ventre, comme pour tenir du métal en fusion'],
  vide: ['le Vide', 'les bras grands ouverts, les paumes vides tournées vers le ciel'],
};
const CHAPEAUX = {
  pointu: (c) => `<ellipse cx="32" cy="23" rx="17" ry="3.5" fill="${c.robe}"/><path d="M22 23 L42 23 L37 6 L44 2 L31 5 Z" fill="${c.robe}"/><rect x="23" y="19" width="18" height="3" fill="${c.accent}"/>`,
  capuche: (c) => `<path d="M17 40 Q15 12 32 11 Q49 12 47 40 Q44 22 32 21 Q20 22 17 40Z" fill="${c.robe}"/><path d="M22 26 Q32 18 42 26" stroke="${c.accent}" stroke-width="2" fill="none"/>`,
  diademe: (c) => `<path d="M22 20 L25 13 L28 19 L32 9 L36 19 L39 13 L42 20 Z" fill="${c.accent}"/>`,
  large: (c) => `<ellipse cx="32" cy="22" rx="22" ry="4" fill="${c.robe}"/><rect x="23" y="12" width="18" height="10" rx="2" fill="${c.robe}"/><rect x="23" y="18" width="18" height="3" fill="${c.accent}"/>`,
  voile: (c) => `<path d="M32 4 L18 46 Q32 40 46 46 Z" fill="${c.robe}" opacity=".85"/><path d="M32 2 L30 9 L34 9Z" fill="${c.accent}"/>`,
  bandeau: (c) => `<rect x="22" y="24" width="20" height="3.5" rx="1.5" fill="${c.accent}"/><circle cx="32" cy="25.8" r="2.6" fill="${c.accent}" stroke="#fff" stroke-width=".6"/><path d="M41 25 L48 31 L46 33 L40 27Z" fill="${c.accent}"/>`,
  couronne: (c) => `<circle cx="20" cy="22" r="1.8" fill="${c.accent}"/><circle cx="25" cy="16" r="2.2" fill="${c.accent}"/><circle cx="32" cy="13" r="2.6" fill="${c.accent}"/><circle cx="39" cy="16" r="2.2" fill="${c.accent}"/><circle cx="44" cy="22" r="1.8" fill="${c.accent}"/>`,
  prisme: (c) => `<path d="M26 22 L28 10 L30 21Z M30 21 L32 5 L34 21Z M34 21 L36 10 L38 22Z" fill="${c.accent}" opacity=".9"/><rect x="24" y="21" width="16" height="2" fill="#c9d4dc"/>`,
  catogan: (c) => `<path d="M40 24 Q50 30 46 48 Q44 36 39 28Z" fill="${c.cheveux}"/><circle cx="41" cy="26" r="1.6" fill="${c.accent}"/><path d="M27 34 L25 38 M37 34 L39 38" stroke="${c.accent}" stroke-width="1"/>`,
  anneaux: (c) => `<circle cx="28.5" cy="32" r="3" fill="none" stroke="${c.accent}" stroke-width="1"/><circle cx="35.5" cy="32" r="3" fill="none" stroke="${c.accent}" stroke-width="1"/><ellipse cx="32" cy="17" rx="13" ry="3" fill="none" stroke="${c.accent}" stroke-width="1" opacity=".7"/>`,
  ronces: (c) => `<path d="M20 24 Q32 16 44 24" stroke="#3a5a20" stroke-width="2.5" fill="none"/><path d="M22 22 L20 18 M27 19 L26 15 M32 18 L32 14 M37 19 L38 15 M42 22 L44 18" stroke="#3a5a20" stroke-width="1.3"/><circle cx="41" cy="21" r="3" fill="${c.accent}"/><circle cx="41" cy="21" r="1.2" fill="#ffd0e0"/>`,
  sablier: (c) => `<path d="M28 4 L36 4 L32 10 Z M28 16 L36 16 L32 10 Z" fill="${c.accent}" opacity=".85"/><rect x="27" y="3" width="10" height="1.5" fill="#c8a050"/><rect x="27" y="15.5" width="10" height="1.5" fill="#c8a050"/><circle cx="35.5" cy="32" r="3" fill="none" stroke="#c8a050" stroke-width="1"/>`,
  oreilles: (c) => `<path d="M21 26 L22 12 L29 22 Z M43 26 L42 12 L35 22 Z" fill="${c.cheveux}"/><path d="M23 23 L23.5 15 L27 21 Z M41 23 L40.5 15 L37 21 Z" fill="#c89090"/><path d="M30 25 A3 3 0 1 0 34 25 A2.2 2.2 0 1 1 30 25" fill="${c.accent}"/>`,
  soleil: (c) => `<circle cx="32" cy="30" r="21" fill="none" stroke="${c.accent}" stroke-width="1.5" opacity=".9"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * 0.785; return `<line x1="${32 + Math.cos(a) * 22}" y1="${30 + Math.sin(a) * 22}" x2="${32 + Math.cos(a) * 27}" y2="${30 + Math.sin(a) * 27}" stroke="${c.accent}" stroke-width="2"/>`; }).join('')}`,
  plume: (c) => `<rect x="20" y="22" width="24" height="3" rx="1.5" fill="${c.accent}"/><path d="M42 23 Q52 8 46 2 Q44 12 40 22 Z" fill="#ffffff" opacity=".9"/>`,
  fiole: (c) => `<circle cx="19" cy="38" r="2.2" fill="${c.accent}"/><circle cx="45" cy="38" r="2.2" fill="${c.accent}"/><path d="M36 16 L44 8" stroke="#c8c8c8" stroke-width="1.5"/>`,
  coquille: (c) => `<path d="M20 22 Q32 17 44 22" stroke="#c8b8a0" stroke-width="2" fill="none"/><path d="M28 19 L32 12 L36 19 Z" fill="#f4e0d0"/><circle cx="32" cy="20" r="1.6" fill="${c.accent}"/>`,
  voilette: (c) => `<path d="M20 26 Q32 22 44 26 L44 33 Q32 30 20 33 Z" fill="#08060c" opacity=".75"/><path d="M30 20 A3 3 0 1 0 34 20 A2.2 2.2 0 1 1 30 20" fill="${c.accent}"/>`,
  fer: (c) => `<rect x="19" y="20" width="26" height="3" fill="#2a1a10"/><circle cx="27" cy="21" r="3.5" fill="#ff4a3a" stroke="#6a6a70"/><circle cx="37" cy="21" r="3.5" fill="#4a8aff" stroke="#6a6a70"/>`,
  nuage: (c) => `<path d="M22 10 Q22 4 28 5 Q31 0 36 4 Q42 3 42 9 Q46 12 41 13 L23 13 Q18 12 22 10 Z" fill="#f4ecff"/><circle cx="18" cy="8" r="1.2" fill="${c.accent}"/><circle cx="46" cy="6" r="1.2" fill="${c.accent}"/>`,
  ruche: (c) => `<ellipse cx="21" cy="20" rx="3" ry="2" fill="${c.accent}" stroke="#2a1a08"/><ellipse cx="43" cy="18" rx="3" ry="2" fill="${c.accent}" stroke="#2a1a08"/><path d="M32 20 Q30 24 32 25 Q34 24 32 20 Z" fill="${c.accent}"/>`,
  bec: (c) => `<path d="M19 24 L22 10 L25 22 L28 8 L31 21 L34 8 L37 21 L40 9 L43 22 L46 12 L45 25 Z" fill="#0a0a10"/><path d="M28 8 L31 21 L30 10 Z M40 9 L43 22 L42 12 Z" fill="${c.accent}"/>`,
  pli: (c) => `<path d="M34 12 L46 6 L42 14 L50 10 L40 18 Z" fill="#fff8ec" stroke="#c8b8a0" stroke-width=".5"/><circle cx="32" cy="24" r="1.4" fill="${c.accent}"/>`,
  cadenas: (c) => `<path d="M20 50 Q32 56 44 50" stroke="${c.accent}" stroke-width="2" stroke-dasharray="2 1.5" fill="none"/><rect x="29" y="53" width="6" height="5" fill="${c.accent}"/><path d="M30 53 Q32 49 34 53" stroke="${c.accent}" fill="none"/>`,
  champignon: (c) => `<path d="M14 24 Q32 0 50 24 Z" fill="#c84a3a"/><circle cx="24" cy="16" r="2" fill="${c.accent}"/><circle cx="34" cy="10" r="2.2" fill="${c.accent}"/><circle cx="42" cy="18" r="1.8" fill="${c.accent}"/>`,
  'haut-de-forme': (c) => `<ellipse cx="32" cy="21" rx="18" ry="3" fill="#141014"/><rect x="22" y="3" width="20" height="18" fill="#141014"/><rect x="22" y="16" width="20" height="3" fill="${c.accent}"/><rect x="38" y="9" width="5" height="7" fill="#fff8f0" transform="rotate(20 40 12)"/>`,
  lanterne: (c) => `<path d="M17 40 Q15 12 32 11 Q49 12 47 40 L43 40 Q43 18 32 17 Q21 18 21 40 Z" fill="#1a2a3a"/><rect x="50" y="18" width="7" height="9" rx="1" fill="none" stroke="#2a3a4a"/><circle cx="53.5" cy="22.5" r="2.5" fill="${c.accent}"/>`,
  pipe: (c) => `<path d="M34 41 L44 44" stroke="#4a2a1a" stroke-width="1.8"/><rect x="43" y="41" width="4" height="5" fill="#4a2a1a"/><circle cx="45" cy="40" r="1.4" fill="${c.accent}"/><circle cx="48" cy="34" r="2.5" fill="none" stroke="#9a9a9a" opacity=".6"/>`,
  baguette: (c) => `${[[14, 18], [50, 16], [20, 6], [44, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${c.accent}"/><rect x="${x + 1.4}" y="${y - 6}" width="1" height="6" fill="${c.accent}"/>`).join('')}`,
  fuseau: (c) => `<path d="M38 18 L48 6" stroke="#d8d8e0" stroke-width="1.8"/><circle cx="48" cy="6" r="1.6" fill="${c.accent}"/><ellipse cx="32" cy="30" rx="26" ry="9" fill="none" stroke="${c.accent}" stroke-width=".6" opacity=".8" transform="rotate(-15 32 30)"/><ellipse cx="32" cy="30" rx="25" ry="7" fill="none" stroke="${c.accent}" stroke-width=".6" opacity=".6" transform="rotate(20 32 30)"/>`,
  rouage: (c) => `<g transform="translate(32 6)"><circle r="6" fill="none" stroke="#b8864a" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="-1.5" y="-9" width="3" height="3" fill="#b8864a" transform="rotate(${i * 45})"/>`).join('')}</g><circle cx="36" cy="31" r="3.5" fill="${c.accent}" stroke="#b8864a" stroke-width="1.5"/>`,
  cristal: (c) => `${[[20, 18, 5], [26, 13, 7], [32, 11, 8], [38, 13, 7], [44, 18, 5]].map(([x, y, h]) => `<path d="M${x} ${y - h} L${x + 2.5} ${y} L${x} ${y + 2} L${x - 2.5} ${y} Z" fill="#ffffff" stroke="#a8d8f0" stroke-width=".5"/>`).join('')}<circle cx="32" cy="22" r="1.5" fill="${c.accent}"/>`,
  alambic: (c) => `<circle cx="12" cy="24" r="2.5" fill="#e8eef8" stroke="#8a94a4" stroke-width=".5"/><circle cx="52" cy="20" r="2" fill="#e8eef8" stroke="#8a94a4" stroke-width=".5"/><circle cx="46" cy="8" r="1.6" fill="#e8eef8" stroke="#8a94a4" stroke-width=".5"/><circle cx="19" cy="34" r="1.8" fill="${c.accent}"/>`,
  fissure: (c) => `<circle cx="32" cy="28" r="25" fill="none" stroke="#000" stroke-width="3"/><circle cx="32" cy="28" r="27.5" fill="none" stroke="#fff" stroke-width="1"/><path d="M32 18 L30 22 L33 24 L31 28" stroke="#000" stroke-width="1.2" fill="none"/>`,
  glaise: (c) => `<path d="M18 64 L20 50 Q24 46 26 50 L25 64Z M46 64 L44 50 Q40 46 38 50 L39 64Z" fill="#8a6a4a"/><path d="M20 54 L24 52 M41 53 L44 56" stroke="${c.accent}" stroke-width="1"/>`,
};
function portrait(s, taille = 56) {
  const c = s.couleurs;
  return `<svg viewBox="0 0 64 64" width="${taille}" height="${taille}" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="${c.robe}" opacity=".35"/><circle cx="32" cy="32" r="30.5" fill="none" stroke="${c.accent}" stroke-width="1.5"/>
    <path d="M12 64 L22 42 Q32 36 42 42 L52 64Z" fill="${c.robe}"/><path d="M21 44 Q32 38 43 44" stroke="${c.accent}" stroke-width="2" fill="none"/>
    <circle cx="32" cy="31" r="9" fill="${c.peau}"/><path d="M23 29 Q32 18 41 29 Q40 24 32 22 Q24 24 23 29Z" fill="${c.cheveux}"/>
    <circle cx="28.5" cy="32" r="1.3" fill="${c.accent}"/><circle cx="35.5" cy="32" r="1.3" fill="${c.accent}"/>${CHAPEAUX[s.chapeau](c)}</svg>`;
}
function portraitBoss(b, taille = 56) {
  const c = b.couleurs;
  if (b.id === 'meduse') return `<svg viewBox="0 0 64 64" width="${taille}" height="${taille}" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#0c0a24"/><path d="M10 34 Q12 10 32 10 Q52 10 54 34 Z" fill="${c.cloche}" opacity=".85"/><path d="M10 34 Q32 40 54 34" stroke="${c.rune}" stroke-width="2.5" fill="none"/><circle cx="32" cy="24" r="5" fill="${c.rune}"/><rect x="22" y="28" width="6" height="2" fill="#fff"/><rect x="36" y="28" width="6" height="2" fill="#fff"/>${[14, 22, 30, 38, 46].map((x, i) => `<path d="M${x + 2} 36 q${i % 2 ? 4 : -4} 8 0 14 q${i % 2 ? -4 : 4} 6 0 10" stroke="${c.mousse}" stroke-width="2.5" fill="none"/>`).join('')}</svg>`;
  return `<svg viewBox="0 0 64 64" width="${taille}" height="${taille}" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#1a140c"/><rect x="18" y="14" width="28" height="30" rx="3" fill="${c.pierre}"/><rect x="14" y="40" width="36" height="24" fill="${c.pierre}"/>
    <rect x="23" y="25" width="7" height="3" fill="${c.rune}"/><rect x="34" y="25" width="7" height="3" fill="${c.rune}"/><path d="M28 52 L32 46 L36 52 L32 58Z" fill="${c.rune}"/><rect x="18" y="12" width="28" height="4" fill="${c.mousse}"/></svg>`;
}
const portraitDe = (c) => (c.kind === 'boss' ? portraitBoss(BOSS[c.id]) : c.kind === 'mannequin' ? '<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="32" r="31" fill="#3a2a14"/><circle cx="32" cy="34" r="14" fill="#c9a45a"/><circle cx="32" cy="34" r="7" fill="#d63a2a"/><circle cx="32" cy="34" r="3" fill="#f4ead2"/></svg>' : portrait(SORCIER[c.id]));
const nomDe = (c) => (c.kind === 'boss' ? BOSS[c.id].nom : c.kind === 'mannequin' ? 'Mannequin' : SORCIER[c.id].nom);
const couleurDe = (c) => (c.kind === 'boss' ? BOSS[c.id].couleurs.rune : c.kind === 'mannequin' ? '#ffd27a' : SORCIER[c.id].couleurs.accent);
const ELEMENTS = { craie: '✏️ Craie', feu: '🔥 Feu', foudre: '⚡ Foudre', givre: '❄️ Givre', pierre: '🪨 Pierre', encre: '🖋️ Encre', onde: '🔔 Onde', 'gravité': '🪐 Gravité', verre: '🔷 Verre', tranchant: '🗡️ Tranchant', espace: '🌀 Espace', glaise: '🏺 Glaise', 'végétal': '🌿 Végétal', temps: '⏳ Temps', lune: '🌙 Lune', soleil: '☀️ Soleil', vent: '🌬️ Vent', poison: '🧪 Poison', 'marée': '🌊 Marée', ombre: '🌑 Ombre', aimant: '🧲 Aimant', 'rêve': '💭 Rêve', essaim: '🐝 Essaim', corbeaux: '🐦‍⬛ Corbeaux', papier: '📜 Papier', 'chaînes': '⛓️ Chaînes', spores: '🍄 Spores', chance: '🃏 Chance', spectre: '👻 Spectre', 'fumée': '🌫️ Fumée', musique: '🎵 Musique', soie: '🕸️ Soie', rouages: '⚙️ Rouages', sel: '🧂 Sel', mercure: '🪩 Vif-argent', 'néant': '⚫ Néant' };

/* ------------------------------------------------------------------ */
/* Le choix des sorciers                                                */
/* ------------------------------------------------------------------ */

const choix = { mode: 'duel', pour: 'moi', vu: null };

function carteDuel(el, id, role, alt = false) {
  const s = tenueDe(SORCIER[id], alt);
  el.style.setProperty('--c1', s.couleurs.accent);
  el.innerHTML = `${portrait(s, 52)}<span><span class="role">${role}</span><span class="nom">${s.nom}</span><small>« ${s.surnom} » · ${ELEMENTS[s.element]}</small></span>`;
}

let apercu = null;
function fiche(id) {
  const alt = id === conf.moi && altDe(id);
  const s = tenueDe(SORCIER[id], alt);
  if (!apercu) apercu = creerApercu($('apercu'));
  apercu.montrer(id, alt);
  $('fiche').style.setProperty('--c1', s.couleurs.accent);
  $('fiche').innerHTML = `<div class="tete">${portrait(s, 46)}<span><b>${s.nom} · « ${s.surnom} »</b><br><small>${ELEMENTS[s.element]} · Frappe : ${s.frappe}</small></span></div>
    <p>${s.style}</p><ul class="kit">${sortsDe(s).map((sp, i) => `<li><kbd>${touches.nomTouche(touches.toucheDe(TOUCHES_SORTS[i]))}</kbd> ${sp.icone} ${sp.nom}</li>`).join('')}</ul><div class="terr"><strong>Territoire : ${s.territoire.nom}</strong><p>${s.territoire.effet} Et ses coups y touchent forcément.</p><p class="signe">✋ Signe : <b>${SIGNES_NOMS[s.territoire.signe]?.[0] ?? ""}</b> — ${SIGNES_NOMS[s.territoire.signe]?.[1] ?? ""}</p></div>${SECRETS[s.id] ? `<div class="terr secret"><strong>✦ Technique secrète : ${SECRETS[s.id].nom}</strong><p>${SECRETS[s.id].texte} Une seule fois par Territoire : touche Territoire pendant le tien. Et dans ton Territoire, tes quatre sorts s’éveillent ✦ (plus forts, plus grands).</p></div>` : ''}<p class="devise">« ${s.devise} »</p>`;
}

const segments = (id, valeurs, actuel) => `<div class="segments" id="${id}">${valeurs.map(([v, nom]) => `<button data-v="${v}" class="${String(v) === String(actuel) ? 'oui' : ''}">${nom}</button>`).join('')}</div>`;

function rendreChoix() {
  const mode = choix.mode;
  const deux = mode === 'duel' || (mode === 'bac' && conf.adv === 'sorcier');
  if (!deux) choix.pour = 'moi';
  $('choix-titre').textContent = { duel: 'Duel', boss: `Boss : ${BOSS[conf.boss].nom}`, bac: 'Bac à sable', arcade: 'Le Chemin des Sceaux' }[mode];
  carteDuel($('duel-moi'), conf.moi, 'Toi', altDe(conf.moi));
  $('duel-moi').classList.toggle('choisi', choix.pour === 'moi' && deux);
  $('duel-lui').classList.toggle('cache', !deux && mode !== 'boss');
  $('vs').classList.toggle('cache', !deux && mode !== 'boss');
  if (mode === 'boss') {
    const b = BOSS[conf.boss];
    $('duel-lui').style.setProperty('--c1', b.couleurs.rune);
    $('duel-lui').innerHTML = `${portraitBoss(b, 52)}<span><span class="role">Boss</span><span class="nom">${b.nom}</span><small>${b.titre}</small></span>`;
    $('duel-lui').classList.remove('choisi');
  } else if (deux) {
    carteDuel($('duel-lui'), conf.lui, 'Adversaire');
    $('duel-lui').classList.toggle('choisi', choix.pour === 'lui');
  }
  $('choix-consigne').textContent = mode === 'arcade' ? 'Quatre sorciers tirés au sort, de plus en plus forts, puis un des deux boss. Au bout : la fin de ton sorcier et sa seconde tenue.' : mode === 'boss' ? BOSS[conf.boss].texte : deux ? (choix.pour === 'moi' ? 'Choisis ton sorcier (touche une carte du haut pour choisir l’adversaire).' : 'Choisis le sorcier de l’adversaire.') : 'Choisis ton sorcier : rien ici ne compte, tout se casse.';
  $('grille').innerHTML = SORCIERS.map((s) => {
    const a = conf.moi === s.id, b = deux && conf.lui === s.id;
    const fait = cheminsAccomplis()[s.id] != null;
    if (!estLibre(s.id)) return `<button class="sorcier verrou" data-id="${s.id}" data-verrou="${debloqueAu(s.id)}" style="--c1:#555" title="Débloqué au chapitre ${debloqueAu(s.id)} de l’histoire"><span class="cadenas">🔒</span><span class="ombre-portrait">${portrait(s, 72)}</span><span class="nom">???</span><span class="el">Histoire · chapitre ${debloqueAu(s.id)}</span></button>`;
    return `<button class="sorcier${a ? ' moi' : ''}${b ? ' lui' : ''}" data-id="${s.id}" style="--c1:${s.couleurs.accent}">${a ? '<span class="marque">TOI</span>' : b ? '<span class="marque">LUI</span>' : ''}${fait ? '<span class="sceau-fait" title="Chemin des Sceaux accompli">✦</span>' : ''}${portrait(tenueDe(s, a && altDe(s.id)), 72)}<span class="nom">${s.nom}</span><span class="el">${ELEMENTS[s.element]}</span></button>`;
  }).join('');
  fiche(choix.vu || (choix.pour === 'lui' ? conf.lui : conf.moi));
  let opts = '';
  if (mode === 'duel' || (mode === 'bac' && conf.adv === 'sorcier')) opts += `<div class="option"><span>Ordinateur</span>${segments('seg-niveau', NIVEAUX.map((n, i) => [i, n.nom]), conf.niveau)}</div>`;
  if (mode === 'boss') {
    opts += `<div class="option"><span>Boss</span>${segments('seg-boss', Object.values(BOSS).map((x) => [x.id, x.nom]), conf.boss)}</div>`;
    opts += `<div class="option"><span>Difficulté</span>${segments('seg-diff', DIFFICULTES.map((d, i) => [i, d.nom]), conf.diff)}</div>`;
    opts += `<div class="option"><span>Meilleurs temps</span><span class="record">${DIFFICULTES.map((d, i) => `${d.nom} : ${recordDe(conf.boss, i) ? tempsTexte(recordDe(conf.boss, i)) : '—'}`).join(' · ')}</span></div>`;
  }
  if (mode === 'arcade') {
    opts += `<div class="option"><span>Difficulté</span>${segments('seg-diff', DIFFICULTES.map((d, i) => [i, d.nom]), conf.diff)}</div>`;
    const ch = cheminsAccomplis();
    opts += `<div class="option"><span>Chemins accomplis</span><span class="record">${Object.keys(ch).length} / ${SORCIERS.length}${ch[conf.moi] != null ? ` · ${SORCIER[conf.moi].nom.split(' ')[0]} : ${DIFFICULTES[ch[conf.moi]].nom}` : ''}</span></div>`;
  }
  {
    const t = TENUES[conf.moi];
    if (t && tenuesDebloquees()[conf.moi]) opts += `<div class="option"><span>Tenue</span>${segments('seg-tenue', [[0, 'Classique'], [1, t.nom]], conf.tenue[conf.moi] ? 1 : 0)}</div>`;
    else if (t) opts += `<div class="option"><span>Tenue</span><span class="record">🔒 « ${t.nom} » : accomplis le Chemin des Sceaux avec ce sorcier</span></div>`;
  }
  if (mode !== 'arcade') opts += `<div class="option"><span>Arène</span>${menuArenes('sel-arene', conf.arene)}<span class="record">${ARENES[conf.arene]?.lieu || 'Une des vingt arènes, tirée au sort.'}</span></div>`;
  if (mode === 'bac') opts += `<div class="option"><span>En face</span>${segments('seg-adv', [['mannequin', 'Un mannequin'], ['sorcier', 'Un sorcier (ordinateur)']], conf.adv)}</div>`;
  $('options').innerHTML = opts;
  // L'aperçu de l'arène choisie (ou des arènes qui défilent, au hasard).
  const vue = $('arene-vue');
  vue.classList.toggle('cache', mode === 'arcade');
  if (mode !== 'arcade') {
    apercuArene = apercuArene || creerApercuArene(vue);
    $('arene-nom').textContent = ARENES[conf.arene] ? ARENES[conf.arene].nom : '🎲 Au hasard';
    apercuArene.montrer(conf.arene, [conf.moi, mode === 'boss' ? conf.moi : conf.lui]);
  }
  $('b-lancer').querySelector('b').textContent = { duel: 'Au combat', boss: conf.boss === 'meduse' ? 'Réveiller la méduse' : 'Réveiller le géant', bac: 'Entrer dans l’arène', arcade: 'Prendre le Chemin' }[mode];
}

function ouvrirChoix(mode) {
  choix.mode = mode;
  choix.pour = 'moi';
  choix.vu = null;
  rendreChoix();
  aller('choix');
}

function brancherChoix() {
  $('grille').addEventListener('click', (e) => {
    const b = e.target.closest('.sorcier');
    if (!b) return;
    S.bip();
    if (b.dataset.verrou) { $('choix-consigne').textContent = `🔒 Ce sorcier se débloque au chapitre ${b.dataset.verrou} de la Chronique des Dix Sceaux (le mode histoire).`; return; }
    const id = b.dataset.id;
    if (choix.pour === 'lui') conf.lui = id;
    else conf.moi = id;
    choix.vu = id;
    garder();
    rendreChoix();
  });
  $('grille').addEventListener('mouseover', (e) => { const b = e.target.closest('.sorcier'); if (b && !b.dataset.verrou) fiche(b.dataset.id); });
  $('duel-moi').addEventListener('click', () => { choix.pour = 'moi'; choix.vu = conf.moi; rendreChoix(); });
  $('duel-lui').addEventListener('click', () => { if (choix.mode === 'boss') return; choix.pour = 'lui'; choix.vu = conf.lui; rendreChoix(); });
  $('options').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const seg = b.parentElement.id;
    if (seg === 'seg-niveau') conf.niveau = +b.dataset.v;
    if (seg === 'seg-diff') conf.diff = +b.dataset.v;
    if (seg === 'seg-boss' && BOSS[b.dataset.v]) conf.boss = b.dataset.v;
    if (seg === 'seg-adv') conf.adv = b.dataset.v;
    if (seg === 'seg-tenue') conf.tenue[conf.moi] = b.dataset.v === '1';
    garder();
    rendreChoix();
  });
  $('options').addEventListener('change', (e) => {
    if (e.target.id !== 'sel-arene') return;
    conf.arene = e.target.value;
    garder();
    rendreChoix();
  });
  $('choix-retour').addEventListener('click', () => aller('menu'));
  $('b-lancer').addEventListener('click', () => { son.reveiller(); lancerDepuisChoix(); });
}

function lancerDepuisChoix() {
  if (apercuArene) apercuArene.arreter();
  const mode = choix.mode;
  if (mode === 'arcade') { chemin = creerChemin(conf.moi, conf.diff); lancerEtape(); return; }
  if (mode === 'duel') lancerCombat({ mode, sorciers: [conf.moi, conf.lui], controles: ['humain', 'ia'], niveaux: [1, conf.niveau] });
  else if (mode === 'boss') lancerCombat({ mode, sorciers: [conf.moi], controles: ['humain'], boss: conf.boss, difficulte: conf.diff });
  else lancerCombat({ mode, sorciers: [conf.moi, conf.lui], controles: ['humain', 'ia'], niveaux: [1, conf.niveau], adversaire: conf.adv });
}

/* ---------------- Le Chemin des Sceaux ---------------- */

let chemin = null;
function lancerEtape() {
  const e = chemin.etapes[chemin.etape];
  if (e.k === 'boss') lancerCombat({ mode: 'boss', sorciers: [chemin.moi], controles: ['humain'], boss: e.id, difficulte: e.diff, arcade: true });
  else lancerCombat({ mode: 'duel', sorciers: [chemin.moi, e.id], controles: ['humain', 'ia'], niveaux: [1, e.niveau], arcade: true });
}
/** L'échelle du Chemin : les adversaires, ceux qui sont tombés, celui qui attend. */
function echelleHTML() {
  return chemin.etapes.map((e, i) => {
    const etat = i < chemin.etape ? 'fait' : i === chemin.etape ? 'ici' : '';
    const p = e.k === 'boss' ? portraitBoss(BOSS[e.id], 44) : portrait(SORCIER[e.id], 44);
    return `<span class="marche ${etat}${e.rival ? ' rival' : ''}" title="${e.k === 'boss' ? BOSS[e.id].nom : SORCIER[e.id].nom}${e.rival ? ' (ton rival)' : ''}">${p}${etat === 'fait' ? '<i>✓</i>' : e.rival ? '<em>⚔</em>' : ''}</span>`;
  }).join('<b class="fleche">›</b>');
}

/** Le face-à-face avant le duel du rival : la réplique du joueur, la réponse du rival. */
function rivaliteHTML(id) {
  const r = RIVAUX[chemin.moi], a = SORCIER[chemin.moi], b = SORCIER[id];
  const prenom = (z) => z.nom.split(' ')[0];
  return `<div class="rivalite"><p class="riv-titre">⚔ Ton rival t’attend</p>
    <p class="riv-ligne" style="--c:${a.couleurs.accent}">${portrait(a, 40)}<span><b>${prenom(a)}</b>« ${r.moi} »</span></p>
    <p class="riv-ligne eux" style="--c:${b.couleurs.accent}"><span><b>${prenom(b)}</b>« ${r.lui} »</span>${portrait(b, 40)}</p></div>`;
}

/* ------------------------------------------------------------------ */
/* Le combat                                                            */
/* ------------------------------------------------------------------ */

let P = null;
let raf = 0;
let enPause = false;

/** La barre de sorts : [touche, icône, recharge, nom]. Les quatre sorts dépendent du sorcier. */
const TOUCHES_SORTS = ['eclair', 'feu', 'givre', 'mur'];
let ICONES = [];
const iconesDe = (s) => [['dash', '💨', 'dash', 'Esquive'], ['frappe', '👊', null, s.frappe], ...sortsDe(s).map((sp, i) => [TOUCHES_SORTS[i], sp.icone, 's' + i, sp.nom]), ['bouclier', '🛡️', 'bouclier', 'Bouclier'], ['territoire', '🌀', null, s.territoire.nom]];

function lancerCombat(o) {
  arreterCombat();
  const m = creerCombat({ mode: o.mode, sorciers: o.sorciers, graine: o.graine ?? (Math.random() * 2 ** 31) | 0, controles: o.controles, niveaux: o.niveaux, boss: o.boss, difficulte: o.difficulte, adversaire: o.adversaire, arene: o.arene || areneDe(o.arcade ? 'hasard' : conf.arene), regles: o.regles || null });
  if (o.vide) m.c.forEach((c, e) => { c.vide = !!o.vide[e]; });
  const local = o.local ?? 0;
  aller('match');
  let scene;
  const tenues = o.tenuesForcees ? m.c.map((c, e) => !!o.tenuesForcees[e]) : o.enligne ? m.c.map((c, e) => !!o.tenues?.[e] && !!TENUES[c.id]) : m.c.map((c, e) => e === local && c.kind === 'sorcier' && altDe(c.id));
  try { scene = creerScene($('scene'), m, { local, qualite: conf.qualite, tenues }); } catch (err) { console.error(err); aller('menu'); alert('La 3D n’a pas pu démarrer sur cet appareil (WebGL).'); return; }
  P = { o, m, scene, mg: creerManga($('scene'), scene), mgMot: 0, local, acc: 0, avant: m.c.map((c) => ({ x: c.x, y: c.y, z: c.z })), dernier: performance.now(), ralenti: 0, finT: 0, finie: false, recMax: {} };
  // Le tableau.
  const hautBoss = m.mode === 'boss';
  document.querySelector('.hud-haut').classList.toggle('boss', hautBoss);
  $('boss-barre').classList.toggle('cache', !hautBoss);
  m.c.forEach((c, e) => {
    $(`hud-portrait${e}`).innerHTML = tenues[e] ? portrait(tenueDe(SORCIER[c.id], true)) : portraitDe(c);
    $(`hud-nom${e}`).textContent = o.noms?.[e] ? `${o.noms[e]} · ${nomDe(c).split(' ')[0]}` : nomDe(c);
    document.querySelector(`.plaque.p${e}`).style.setProperty('--c1', couleurDe(c));
    $(`hud-manches${e}`).innerHTML = m.mode === 'duel' ? '<i></i><i></i>' : '';
    document.querySelector(`.plaque.p${e} .barre.jauge`).classList.toggle('cache', c.kind !== 'sorcier');
  });
  if (hautBoss) $('boss-nom').textContent = `${BOSS[m.c[1].id].nom.toUpperCase()} · ${BOSS[m.c[1].id].titre}`;
  const moi = SORCIER[m.c[local].id];
  $('sorts').style.setProperty('--c1', moi.couleurs.accent);
  ICONES = iconesDe(moi);
  sortsDe(moi).forEach((sp, i) => { const b = document.querySelector(`.bj[data-t="${'EFIM'[i]}"] span`); if (b) b.textContent = `${sp.icone} ${sp.nom.split(' ')[0]}`; });
  $('sorts').innerHTML = ICONES.map(([k, ic, , nom]) => {
    const t = touches.ACTIONS.find((a) => a[0] === k);
    return `<div class="sort${k === 'territoire' ? ' terr' : ''}" id="sort-${k}" title="${nom}">${ic}<i class="rec"></i><kbd>${t ? touches.nomTouche(touches.toucheDe(k)) : ''}</kbd>${k === 'dash' ? '<span class="n"></span>' : ''}</div>`;
  }).join('');
  $('p-bac').classList.toggle('cache', m.mode !== 'bac');
  $('p-quitter').textContent = o.mode === 'enligne' ? 'Abandonner le combat' : 'Quitter le combat';
  $('cine').classList.add('cache');
  $('choc').classList.add('cache');
  $('bataille').classList.add('cache');
  $('alerte').classList.add('cache');
  $('but').textContent = o.but || '';
  $('but').classList.toggle('cache', !o.but);
  enPause = false;
  document.body.classList.remove('en-pause');
  son.reveiller();
  son.ambiance(55, 0.035);
  raf = requestAnimationFrame(boucle);
}

function arreterCombat() {
  cancelAnimationFrame(raf);
  voix.taire();
  if (P?.o.enligne) net.finirSession();
  $('attente-net').classList.add('cache');
  if (P) { P.mg?.detruire(); P.scene.detruire(); P = null; }
  son.couperAmbiance();
  $('v-pause').classList.add('cache');
  document.body.classList.remove('en-pause');
}

function boucle(t) {
  if (!P) return;
  raf = requestAnimationFrame(boucle);
  const dt = Math.min(0.1, Math.max(0, (t - P.dernier) / 1000));
  P.dernier = t;
  if (!enPause || P.o.enligne) {
    let vitesse = 1;
    if (P.ralenti > 0) { P.ralenti -= dt; vitesse = 0.35; }
    P.acc += dt * vitesse;
    const periode = P.o.enligne ? PAS * (1 + Math.min(0.08, Math.max(0, (net.ecart() - 1) * 0.03))) : PAS;
    P.periode = periode;
    let n = 0;
    while (P.acc >= periode && n < 6) { uneImage(); if (!P) return; P.acc -= periode; n += 1; }
    if (n >= 6) P.acc = 0;
  }
  afficher(dt);
}

function uneImage() {
  const m = P.m;
  P.avant = m.c.map((c) => ({ x: c.x, y: c.y, z: c.z }));
  if (P.o.enligne) {
    const r = net.pasEnLigne(touches.lire());
    if (!r) return;
    P.gel = r.attente && !r.retenue ? (P.gel || 0) + 1 : 0;
    if (r.attente) return;
    reagir(r.evs);
    return;
  }
  const entrees = [0, 0];
  if (P.o.controles[P.local] === 'humain') entrees[P.local] = touches.lire();
  const evs = pas(m, entrees);
  reagir(evs);
  if (P?.o.voyage) voyageEvs(P, evs);
}

/* ---------------- Ce qui se passe ---------------- */

function bandeau(txt, sous = '', couleur = null, classe = '') {
  const b = $('bandeau');
  b.innerHTML = `${txt}${sous ? `<small>${sous}</small>` : ''}`;
  b.className = 'bandeau';
  if (couleur) b.style.setProperty('--c1', couleur); else b.style.removeProperty('--c1');
  void b.offsetWidth;
  b.classList.add('montre');
  if (classe) b.classList.add(classe);
}

function alerte(txt) {
  $('alerte').textContent = txt;
  $('alerte').classList.toggle('cache', !txt);
}

const nomCourt = (e) => (P.o.noms?.[e] || nomDe(P.m.c[e]).split(' ')[0]);
const ROMAINS = ['', 'I', 'II', 'III'];

/** La Fêlure à l'écran : un éclair de couleur, et l'air qui se fend autour de l'impact. */
function felureEcran(ev) {
  const coul = couleurDe(P.m.c[ev.joueur]);
  const f = $('flash');
  f.style.setProperty('--c1', coul);
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  const p = P.scene.ecranDe(ev.x, ev.y, ev.z);
  const svg = $('fissure');
  svg.style.left = `${p.x}px`; svg.style.top = `${p.y}px`;
  svg.style.setProperty('--c1', coul);
  let d = '';
  for (let i = 0; i < 11; i++) {
    let a = (i / 11) * Math.PI * 2 + Math.random() * 0.4, r = 8, x = Math.cos(a) * r, y = Math.sin(a) * r;
    d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let k = 0; k < 5; k++) { r += 10 + Math.random() * 14; a += (Math.random() - 0.5) * 0.6; x = Math.cos(a) * r; y = Math.sin(a) * r; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
  }
  svg.innerHTML = `<path class="noir" d="${d}"/><path d="${d}"/>`;
  svg.classList.remove('go'); void svg.getBoundingClientRect(); svg.classList.add('go');
}

function reagir(evs) {
  const m = P.m, L = P.local;
  if (!evs.length) return;
  const moiOuLui = (e) => e === L || (P.o.controles?.[e] === 'humain');
  crisDe(evs, m);
  for (const ev of evs) {
    switch (ev.type) {
      case 'manche':
        S.gong();
        if (m.mode === 'duel' && m.manche === 1) break;
        if (m.mode === 'duel') bandeau(m.manche === 3 ? 'Manche décisive' : `Manche ${ev.n}`, `${nomCourt(0)} ${m.victoires[0]} – ${m.victoires[1]} ${nomCourt(1)}`);
        else if (m.mode === 'boss') bandeau(BOSS[m.c[1].id].nom, `${BOSS[m.c[1].id].titre} · ${DIFFICULTES[m.c[1].diff].nom}`, BOSS[m.c[1].id].couleurs.rune);
        else bandeau('Bac à sable', 'Casse tout. Le décor revient.');
        break;
      case 'entree': { const sz = SORCIER[m.c[ev.joueur].id]; S.entree(sz.element); if (ev.joueur) S.gong(); const riv = ev.joueur === 1 && P.o.arcade && chemin?.etapes[chemin.etape]?.rival; bandeau(sz.nom, riv ? `⚔ Ton rival · « ${sz.surnom} »` : `« ${sz.surnom} » · ${ELEMENTS[sz.element]}`, sz.couleurs.accent, 'nom'); break; }
      case 'combat': if (m.mode !== 'bac') bandeau(m.mode === 'boss' ? 'Debout, géant !' : 'Combattez !'); break;
      case 'frappe': S.frappe(); break;
      case 'touche': S.coup(ev.dg > 8); { const at = m.c[ev.src]; if (at && SORCIER[at.id]) S.timbre(SORCIER[at.id].element, ev.dg > 8); } break;
      case 'felure':
        S.felure();
        felureEcran(ev);
        bandeau('FÊLURE', ev.n > 1 ? `En chaîne ×${ev.n} · ${ev.dg} dégâts` : `${SORCIER[m.c[ev.joueur].id].frappe} · ${ev.dg} dégâts`, couleurDe(m.c[ev.joueur]), 'felure');
        if (!P.o.enligne) P.ralenti = 0.45;
        break;
      case 'gong': S.gong(); break;
      case 'echo': S.coup(false); break;
      case 'capture': S.bouclier(); if (moiOuLui(ev.joueur)) bandeau('En orbite !', ev.joueur === L ? 'Feu pour le relancer' : 'Ton sort tourne autour d’elle', couleurDe(m.c[ev.joueur])); break;
      case 'relance': S.feu(true); break;
      case 'teleport': S.dash(); break;
      case 'ricochet': S.tape(); break;
      case 'eclair': S.eclair(); break;
      case 'charge': if (ev.joueur === L) S.feuCharge(); break;
      case 'tir': if (ev.nom === 'givre' || ev.nom === 'aiguille' || ev.nom === 'eclat') S.givre(); else S.feu(ev.texte === 'max'); break;
      case 'souffle': S.gong(); break;
      case 'attire': S.givre(); break;
      case 'ruee': S.dash(); break;
      case 'garde': S.bouclier(); break;
      case 'contre': S.parade(); bandeau('Contre !', 'La garde rend le coup', couleurDe(m.c[ev.joueur])); break;
      case 'zone': S.mine(); break;
      case 'onde': S.pas(); break;
      case 'feu': S.feu(ev.texte === 'max'); break;
      case 'explosion': S.explosion(ev.texte === 'max' || ev.nom === 'rocher'); break;
      case 'bouclier': S.bouclier(); break;
      case 'parade': S.parade(); if (moiOuLui(ev.joueur)) bandeau('Parade !', ev.texte === 'frappe' ? 'Il est sonné' : 'Renvoyé à l’envoyeur', couleurDe(m.c[ev.joueur])); break;
      case 'bloque': S.bloque(); break;
      case 'esquive': S.esquive(); break;
      case 'mur': S.mur(); break;
      case 'mur-brise': case 'decor-brise': S.casse(); break;
      case 'mine': S.mine(); break;
      case 'mine-boom': S.explosion(false); break;
      case 'givre': S.givre(); break;
      case 'dash': S.dash(); break;
      case 'saut': if (ev.joueur === L) S.saut(); break;
      case 'saut2': S.saut2(); break;
      case 'interrompu': if (ev.joueur === L || m.c[1 - ev.joueur]?.ctrl === 'humain') bandeau('Brisé !', 'Sort interrompu'); break;
      case 'signe':
        S.signe(); { const c = m.c[ev.joueur]; if (c && SORCIER[c.id]) S.timbre(SORCIER[c.id].element, true); }
        alerte(ev.joueur === L ? 'Le signe… ne te fais pas toucher !' : `${nomCourt(ev.joueur)} ouvre son Territoire : un ÉCLAIR brise le sceau !`);
        break;
      case 'sceau-brise': S.brise(); alerte(''); bandeau('Sceau brisé !', `${nomCourt(ev.joueur)} perd la moitié de sa jauge`); break;
      case 'territoire': {
        S.territoire(ev.nom);
        alerte('');
        const T = TERRITOIRES[ev.nom];
        const c = $('cine');
        c.style.setProperty('--c1', T.couleur);
        $('terr-lanceur').textContent = `${nomCourt(ev.joueur).toUpperCase()} · TERRITOIRE`;
        $('terr-nom').textContent = T.nom;
        $('terr-effet').textContent = T.effet;
        { const ja = voix.langue() === 'ja' && voix.NOMS_JA[ev.nom]; $('terr-ja').textContent = ja ? `${voix.FORMULE.ja[0]} ${ja[0]} · ${ja[2]}` : ''; }
        if (m.c[ev.joueur] && SORCIER[m.c[ev.joueur].id]) voix.ouverture(m.c[ev.joueur].id, ev.nom, T.nom);
        $('incant').innerHTML = T.incantation.map((l, i) => `<span${i === T.incantation.length - 1 ? ' class="nomme"' : ''}>${l}</span>`).join('');
        $('nom-terr').classList.remove('montre');
        c.className = 'cine mains';
        break;
      }
      case 'territoire-actif': $('cine').classList.add('cache'); son.ambiance({ tableau: 60, forge: 49, ciel: 73, lac: 82, menhirs: 41, encre: 46, echos: 52, puits: 38, miroirs: 87, epees: 58, horizon: 92, atelier: 44, jardin: 65, clepsydre: 47, meute: 55, zenith: 98, tempete: 62, marais: 39, maree: 44, eclipse: 33, pole: 50, reverie: 78, ruche: 69, nuee: 46, origami: 87, geole: 41, sporee: 58, grandjeu: 73, limbes: 36, brouillard: 43, concert: 65, grandetoile: 52, mecanique: 41, saline: 92, creuset: 58, blanc: 110 }[ev.nom] || 55, 0.06); break;
      case 'territoire-fin': son.ambiance(55, 0.035); if (m.phase === 'combat') bandeau('Le dôme se brise', '', '#ffffff'); break;
      case 'choc': S.choc(); alerte(''); $('choc').classList.remove('cache'); $('choc').style.setProperty('--c1', couleurDe(m.c[0])); $('choc').style.setProperty('--c2', couleurDe(m.c[1])); break;
      case 'choc-fin': $('choc').classList.add('cache'); bandeau(`${nomCourt(ev.joueur)} prend l’avantage`, `Choc ${ev.texte} · la bataille commence`, couleurDe(m.c[ev.joueur])); break;
      case 'bataille': {
        S.choc(); alerte('');
        const b = $('bataille');
        b.classList.remove('cache');
        b.style.setProperty('--c1', couleurDe(m.c[0])); b.style.setProperty('--c2', couleurDe(m.c[1]));
        $('bat-a').textContent = TERRITOIRES[ev.nom]?.nom || ''; $('bat-b').textContent = TERRITOIRES[ev.texte]?.nom || '';
        if (m.c[ev.joueur] && SORCIER[m.c[ev.joueur].id] && TERRITOIRES[m.territoire?.k]) voix.ouverture(m.c[ev.joueur].id, m.territoire.k, TERRITOIRES[m.territoire.k].nom);
        break;
      }
      case 'pousse': if (ev.joueur === L) S.pas(); break;
      case 'bataille-fin':
        if (ev.joueur === L && !P.o.enligne) succes.debloquer('sceau-choc');
        $('bataille').classList.add('cache'); S.signe();
        bandeau(`${TERRITOIRES[ev.nom]?.nom || ''}`, `${nomCourt(ev.joueur)} gagne la bataille de Territoires`, couleurDe(m.c[ev.joueur]));
        break;
      case 'ko': S.ko(); if (m.mode !== 'bac') bandeau('K.O.', '', couleurDe(m.c[ev.src])); else if (ev.joueur === 1) bandeau('À terre !', 'Il se relève dans un instant'); break;
      case 'fin-manche':
        if (ev.joueur === L && m.mode === 'duel' && !P.o.enligne && m.c[L].pv >= m.c[L].pvMax) succes.debloquer('sceau-parfait');
        $('cine').classList.add('cache');
        alerte('');
        if (ev.texte === 'nul') bandeau('Égalité', 'La manche se rejoue');
        else if (ev.texte === 'temps') bandeau('Temps écoulé', `Manche pour ${nomCourt(ev.joueur)}`, couleurDe(m.c[ev.joueur]));
        else setTimeout(() => { if (P?.m === m) bandeau(`Manche pour ${nomCourt(ev.joueur)}`, `${m.victoires[0]} – ${m.victoires[1]}`, couleurDe(m.c[ev.joueur])); }, 1100);
        break;
      case 'fin': ((ev.joueur === L) ? S.victoire : S.defaite)(); break;
      case 'phase': S.rugir(); bandeau(`Phase ${ROMAINS[ev.n]}`, m.c[1]?.id === 'meduse' ? (ev.n === 3 ? 'Elle plonge partout, ses perles redoublent' : 'L’orage gronde : la foudre et l’aspiration arrivent') : ev.n === 3 ? 'Il charge, et la pluie de runes redouble' : 'Il accélère : la pluie de runes arrive', '#ff3b1a'); break;
      case 'secret': S.signe(); { const c = m.c[ev.joueur]; if (c && SORCIER[c.id]) S.timbre(SORCIER[c.id].element, true); } bandeau(`✦ ${ev.texte} ✦`, `Technique secrète de ${nomCourt(ev.joueur)}`, couleurDe(m.c[ev.joueur])); break;
      case 'boss-fouet': S.pas(); break;
      case 'boss-perles': S.feu(false); break;
      case 'boss-aspire': S.rugir(); bandeau('Elle aspire !', 'Éloigne-toi, ou esquive au dernier moment', '#8ff4ff'); break;
      case 'boss-eclate': case 'boss-plonge': S.explosion(false); break;
      case 'combo': if (ev.joueur === L && ev.n >= 3) S.timbre?.(SORCIER[m.c[L].id]?.element, ev.n >= 4); break;
      case 'onde': S.pas(); break;
      case 'boss-poing': S.explosion(false); break;
      case 'boss-mur': S.explosion(false); bandeau('Il s’écrase !', 'Frappe-le, il est sonné'); break;
      case 'rocher': S.feu(false); break;
      case 'renvoi-rocher': bandeau('Renvoyé !', m.c[1]?.id === 'meduse' ? 'Sa perle revient vers elle' : 'Son rocher revient vers lui', couleurDe(m.c[ev.joueur])); break;
      case 'rune-boom': S.explosion(false); break;
      case 'boss-sonne': bandeau('Sonné !', '', '#ffb347'); break;
      case 'repare': bandeau('Le décor revient', ''); break;
      default:
    }
  }
  P.scene.evenements(evs, m);
  mangaJeu(evs, m);
}

/** Les effets manga d'un vrai combat : plus discrets qu'au Cinéma (pas de ralenti ni de changement de caméra). */
function mangaJeu(evs, m) {
  const mg = P?.mg;
  if (!mg) return;
  const now = performance.now() / 1000;
  const cc = (e) => couleurDe(m.c[e] || m.c[0]);
  const mot = (k, ev, o = {}) => {
    if (now - P.mgMot < 0.4 && !o.force) return;
    P.mgMot = now;
    const c = m.c[ev.joueur ?? 0] || m.c[0];
    mg.onomatoSur(k, ev.x ?? c.x, ev.y ?? c.y, ev.z ?? 1.4, { taille: 0.75, ...o });
  };
  for (const ev of evs) {
    switch (ev.type) {
      case 'touche':
        if (ev.dg >= 14) { mg.impact(2); mg.lignesSur(ev.x, ev.y, ev.z, 0.8, { couleur: cc(ev.src) }); mot('fort', ev, { couleur: cc(ev.src), taille: 0.95 }); }
        else if (ev.dg >= 8) { mg.lignesSur(ev.x, ev.y, ev.z, 0.4, { couleur: cc(ev.src) }); if (Math.random() < 0.4) mot('coup', ev, { couleur: cc(ev.src) }); }
        break;
      case 'felure': mg.impact(3); mg.trame(0.8); mg.lignesSur(ev.x, ev.y, ev.z, 1, { noir: true }); mot('felure', ev, { couleur: cc(ev.joueur), taille: 1.1, force: true }); break;
      case 'ko': mg.impact(4); mg.trame(1.2); mg.lignesSur(ev.x, ev.y, 1, 1.1, { noir: true }); mot('ko', ev, { couleur: cc(ev.src), taille: 1.4, force: true }); break;
      case 'secret': mg.impact(3); mg.trame(1); mg.lignesSur(ev.x, ev.y, 1.4, 1, { couleur: cc(ev.joueur) }); break;
      case 'territoire': mg.impact(2); mg.trame(1); mg.lignes(0.9, 0.5, 0.45, { couleur: cc(ev.joueur) }); mot('territoire', ev, { couleur: cc(ev.joueur), force: true }); break;
      case 'choc': case 'bataille': mg.impact(2); mg.trame(0.8); mg.lignes(1, 0.5, 0.5, { noir: true }); mot('choc', ev, { force: true }); break;
      case 'parade': case 'contre': mg.lignesSur(ev.x, ev.y, ev.z, 0.5, { couleur: cc(ev.joueur) }); if (Math.random() < 0.6) mot('parade', ev, { couleur: cc(ev.joueur) }); break;
      case 'explosion': if (ev.texte === 'max') { mg.lignesSur(ev.x, ev.y, ev.z, 0.6, { couleur: cc(ev.joueur ?? 0) }); mot('explosion', ev); } break;
    }
  }
}

/* ---------------- Le tableau ---------------- */

/** La cinématique du dôme (plans, incantation, nom) et l'indicateur « coup sûr » pendant le Territoire. */
function majTerritoire(m) {
  const tr = m.territoire;
  const cine = $('cine');
  if (tr && tr.phase === 'dome' && !cine.classList.contains('cache')) {
    const plan = tr.t < CINE.regard ? 'mains' : tr.t < CINE.dome ? 'regard' : tr.t < CINE.nom ? 'dome' : 'nom';
    if (!cine.classList.contains(plan)) cine.className = `cine ${plan}`;
    const lignes = $('incant').children;
    for (let i = 0; i < lignes.length; i++) lignes[i].classList.toggle('dit', tr.t >= CINE.lignes[i]);
    if (plan === 'nom') $('nom-terr').classList.add('montre');
  }
  const cs = $('coup-sur');
  const actif = !!(tr && tr.phase === 'actif' && m.phase === 'combat');
  cs.classList.toggle('cache', !actif);
  if (!actif) return;
  const T = TERRITOIRES[tr.k];
  const moi = tr.e === P.local;
  cs.style.setProperty('--c1', T.couleur);
  cs.classList.toggle('adverse', !moi);
  $('coup-sur-texte').textContent = moi ? `${T.nom} · tes coups ne se parent pas` : `${T.nom} · ton bouclier ne te protège plus`;
  $('coup-sur-jauge').style.width = `${Math.max(0, 100 - (tr.t / TERRITOIRE.duree) * 100)}%`;
}

function afficher(dt) {
  const m = P.m;
  P.mg?.maj(dt);
  const a = Math.min(1, P.acc / (P.periode || PAS));
  P.scene.maj(m, dt, Object.assign(P.avant.slice(), { a }));
  m.c.forEach((c, e) => {
    const pv = `${Math.max(0, (c.pv / c.pvMax) * 100)}%`;
    $(`hud-pv${e}`).style.width = pv;
    $(`hud-trace${e}`).style.width = pv;
    if (c.kind === 'sorcier') {
      const cb = $(`hud-combo${e}`), vif = c.combo > 0 && m.tj - c.comboT <= COMBO.fenetre;
      cb.textContent = vif ? `COMBO ×${c.combo + 1}` : '';
      cb.classList.toggle('fort', vif && c.combo >= COMBO.max);
      $(`hud-jauge${e}`).style.width = `${c.jauge}%`;
      $(`hud-jauge${e}`).parentElement.classList.toggle('pleine', c.jauge >= 100);
    }
    const pips = $(`hud-manches${e}`).children;
    for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('oui', m.victoires[e] > i);
  });
  $('hud-chrono').textContent = chronoTexte(m);
  majTerritoire(m);
  $('hud-manche').textContent = m.mode === 'duel' ? `MANCHE ${m.manche}` : m.mode === 'boss' ? 'TEMPS' : 'BAC À SABLE';
  if (m.mode === 'boss') {
    const b = m.c[1];
    const pv = `${Math.max(0, (b.pv / b.pvMax) * 100)}%`;
    $('boss-pv').style.width = pv;
    $('boss-trace').style.width = pv;
    $('boss-phase').textContent = `PHASE ${ROMAINS[b.phaseB]}`;
  }
  // Les sorts du joueur (éveillés dans son Territoire ; la technique secrète prête).
  const c = m.c[P.local];
  const sien = m.territoire && m.territoire.phase === 'actif' && m.territoire.e === P.local;
  const secretPret = !!(sien && !m.territoire.secret && SECRETS[c.id]);
  $('sorts').classList.toggle('eveille', !!sien);
  for (const [k, , r] of ICONES) {
    const el = $(`sort-${k}`);
    if (!el) continue;
    let reste = 0;
    if (k === 'dash') { reste = 1 - (c.dash % 1 || (c.dash >= c.dashMax ? 1 : 0)); if (c.dash >= 1) reste = 0; el.querySelector('.n').textContent = Math.floor(c.dash); }
    else if (k === 'territoire') { reste = secretPret ? 0 : 1 - c.jauge / 100; el.classList.toggle('secret', secretPret); el.title = secretPret ? `✦ ${SECRETS[c.id].nom}` : SORCIER[c.id]?.territoire.nom || ''; }
    else if (r) {
      const v = c.rec[r];
      if (v > (P.recMax[r] || 0)) P.recMax[r] = v;
      if (v <= 0) P.recMax[r] = 0;
      reste = P.recMax[r] ? v / P.recMax[r] : 0;
    }
    el.querySelector('.rec').style.setProperty('--r', `${Math.round(reste * 100)}%`);
    el.classList.toggle('pret', reste <= 0);
  }
  // Le Choc : qui pousse le plus.
  const tr = m.territoire;
  if (tr && tr.phase === 'choc') {
    const tot = tr.appuis[0] + tr.appuis[1];
    $('choc-jauge').style.width = `${tot ? (tr.appuis[0] / tot) * 100 : 50}%`;
  }
  if (tr && tr.phase === 'bataille') { $('bat-jauge').style.width = `${tr.em * 100}%`; $('bat-front').style.left = `${tr.em * 100}%`; }
  else if (!$('bataille').classList.contains('cache')) $('bataille').classList.add('cache');
  if (P.o.enligne) attenteReseau();
  // La fin.
  if (m.phase === 'fin' && !P.finie) {
    if (P.o.enligne && !net.toutConfirme()) return;
    P.finT += dt;
    if (P.finT > 3) { P.finie = true; finDuCombat(); }
  }
}

/* ---------------- La fin ---------------- */

function finDuCombat() {
  const P0 = P, m = P0.m, L = P0.local, o = P0.o;
  const g = m.resultat.gagnant;
  const gagne = g === L;
  const titre = $('fin-titre'), sous = $('fin-sous');
  titre.style.setProperty('--c1', couleurDe(m.c[g]));
  const stats = [['Dégâts', (c) => Math.round(c.stats.degats)], ['Fêlures', (c) => c.stats.felures], ['Territoires', (c) => c.stats.territoires], ['Parades', (c) => c.stats.parades], ['Sorts lancés', (c) => c.stats.sorts]];
  $('fin-stats').innerHTML = `<b>${nomCourt(0)}</b><span></span><b>${nomCourt(1)}</b>${stats.map(([n, f]) => `<b>${f(m.c[0])}</b><span>${n}</span><b>${f(m.c[1])}</b>`).join('')}`;
  $('fin-attente').textContent = '';
  $('fin-actions').innerHTML = '';
  const bouton = (txt, cls, fn) => { const b = document.createElement('button'); b.className = `btn ${cls}`; b.textContent = txt; b.addEventListener('click', () => { S.bip(); fn(b); }); $('fin-actions').appendChild(b); return b; };
  $('fin-chemin').innerHTML = '';
  const contreIA = !o.enligne && o.controles?.[1 - L] === 'ia';
  if (gagne && m.mode === 'duel' && contreIA) { succes.debloquer('sceau-victoire'); if (o.niveaux?.[1 - L] === 2) succes.debloquer('sceau-difficile'); }
  if (gagne && m.mode === 'boss') succes.debloquer('sceau-geant');
  if (gagne && o.enligne) succes.debloquer('sceau-enligne');
  if (!o.enligne && m.mode !== 'bac' && m.c[L].stats.felures >= 3) succes.debloquer('sceau-felures');
  if (o.voyage) voyageFin(P0, gagne, { titre, sous, bouton, chemin: $('fin-chemin') });
  else if (o.histoire) {
    const ch = CHAPITRE[o.histoire];
    if (gagne) { arreterCombat(); suiteChapitre(ch); return; }
    titre.textContent = 'La Chronique s’interrompt…';
    sous.textContent = `Chapitre ${ROMAINS_CH[ch.n]} · ${ch.titre} : ${ch.boss ? BOSS[ch.boss].nom : nomDe(m.c[1]).split(' ')[0]} l’emporte. Reprends le combat !`;
    bouton('Reprendre le combat', 'violet', () => jouerChapitre(ch.n, false));
    bouton('Revoir la cinématique', '', () => { arreterCombat(); jouerChapitre(ch.n, true); });
    bouton('La Chronique', '', () => { arreterCombat(); ouvrirHistoire(); });
  } else if (o.arcade && chemin) {
    const n = chemin.etapes.length, e = chemin.etapes[chemin.etape];
    const qui = e.k === 'boss' ? BOSS[e.id].nom : SORCIER[e.id].nom;
    if (gagne && chemin.etape === n - 1) {
      const neuve = accomplir(chemin.moi, chemin.diff);
      chemin.etape = n;
      titre.style.setProperty('--c1', SORCIER[chemin.moi].couleurs.accent);
      titre.textContent = 'Le Chemin des Sceaux est accompli !';
      sous.textContent = FINS[chemin.moi] || '';
      $('fin-chemin').innerHTML = `<div class="echelle">${echelleHTML()}</div><p class="tenue-gagnee">${neuve ? `✨ Seconde tenue débloquée : <b>« ${TENUES[chemin.moi].nom} »</b> (à choisir sur l’écran du sorcier)` : `Tenue « ${TENUES[chemin.moi].nom} » déjà débloquée`} · ${DIFFICULTES[chemin.diff].nom} · ${chemin.reprises} reprise${chemin.reprises > 1 ? 's' : ''}</p>`;
      if (neuve) { conf.tenue[chemin.moi] = true; garder(); }
      succes.debloquer('sceau-chemin');
      if (chemin.diff === 2) succes.debloquer('sceau-chemin-difficile');
      if (tousAccomplis()) succes.debloquer('sceau-tous');
      bouton('Un autre Chemin', 'violet', () => { arreterCombat(); ouvrirChoix('arcade'); });
      bouton('Menu', '', () => { arreterCombat(); aller('menu'); });
    } else if (gagne) {
      chemin.etape++;
      const suite = chemin.etapes[chemin.etape];
      titre.textContent = `Étape ${chemin.etape} / ${n} franchie`;
      sous.textContent = `${qui} est tombé${e.k === 'duel' && SORCIER[e.id] && ['maelle', 'selene', 'isaure', 'ysolde', 'vesna', 'lysandre', 'oriane', 'nell', 'clarisse', 'margaux', 'ombeline', 'rosalind', 'melisse', 'pernelle', 'lucie', 'wilhelmine', 'ninon', 'salome'].includes(e.id) ? 'e' : ''}. Prochain : ${suite.k === 'boss' ? `${BOSS[suite.id].nom}, ${BOSS[suite.id].titre}` : `${SORCIER[suite.id].nom} (ordinateur ${NIVEAUX[suite.niveau].nom.toLowerCase()})`}.`;
      const chute = e.rival ? `<p class="riv-chute">${SORCIER[e.id].nom.split(' ')[0]} : « ${RIVAUX[chemin.moi].chute} »</p>` : '';
      $('fin-chemin').innerHTML = `<div class="echelle">${echelleHTML()}</div>${chute}${suite.rival ? rivaliteHTML(suite.id) : ''}`;
      bouton(suite.k === 'boss' ? (suite.id === 'meduse' ? 'Affronter la méduse' : 'Affronter le géant') : suite.rival ? 'Affronter ton rival' : 'Combat suivant', 'violet', () => lancerEtape());
      bouton('Abandonner le Chemin', '', () => { arreterCombat(); chemin = null; aller('menu'); });
    } else {
      titre.textContent = 'Le Chemin s’arrête ici…';
      sous.textContent = `Étape ${chemin.etape + 1} / ${n} : ${qui} l’emporte. Tu peux reprendre ce combat.`;
      $('fin-chemin').innerHTML = `<div class="echelle">${echelleHTML()}</div>`;
      bouton('Reprendre ce combat', 'violet', () => { chemin.reprises++; lancerEtape(); });
      bouton('Abandonner le Chemin', '', () => { arreterCombat(); chemin = null; aller('menu'); });
    }
  } else if (m.mode === 'boss') {
    const d = m.c[1].diff, bid = m.c[1].id, elle = bid === 'meduse';
    if (gagne) {
      const t = m.resultat.temps;
      const avant = recordDe(bid, d);
      const nouveau = !avant || t < avant;
      if (nouveau) { records[bid] = records[bid] || [null, null, null]; records[bid][d] = t; try { localStorage.setItem(CLE_REC, JSON.stringify(records)); } catch { /* ignore */ } }
      titre.textContent = elle ? 'La méduse est tombée !' : 'Le géant est tombé !';
      sous.textContent = `${DIFFICULTES[d].nom} · ${tempsTexte(t)}${nouveau ? ' · NOUVEAU RECORD !' : ` · record : ${tempsTexte(avant)}`}`;
    } else {
      titre.textContent = elle ? 'La méduse l’emporte' : 'Le géant l’emporte';
      sous.textContent = `Il lui restait ${Math.ceil((m.c[1].pv / m.c[1].pvMax) * 100)} % de vie, phase ${ROMAINS[m.c[1].phaseB]}.`;
    }
    bouton('Recommencer', 'violet', () => lancerCombat({ ...o, graine: undefined }));
    bouton('Changer de sorcier', '', () => { arreterCombat(); ouvrirChoix('boss'); });
    bouton('Menu', '', () => { arreterCombat(); aller('menu'); });
  } else if (o.enligne) {
    titre.textContent = gagne ? `Victoire contre ${o.noms[1 - L]} !` : `Défaite contre ${o.noms[1 - L]}`;
    sous.textContent = `${m.victoires[0]} – ${m.victoires[1]}`;
    bouton('Revanche', 'violet', (b) => { net.revanche(); b.disabled = true; $('fin-attente').textContent = 'En attente de ton adversaire…'; });
    bouton('Quitter', '', () => { arreterCombat(); net.quitter(); aller('menu'); });
  } else {
    titre.textContent = gagne ? 'Victoire !' : 'Défaite';
    sous.textContent = `${SORCIER[m.c[0].id].nom} ${m.victoires[0]} – ${m.victoires[1]} ${SORCIER[m.c[1].id].nom} · ordinateur ${NIVEAUX[m.c[1].niveau].nom.toLowerCase()}`;
    bouton('Revanche', 'violet', () => lancerCombat({ ...o, graine: undefined }));
    bouton('Changer de sorcier', '', () => { arreterCombat(); ouvrirChoix('duel'); });
    bouton('Menu', '', () => { arreterCombat(); aller('menu'); });
  }
  cancelAnimationFrame(raf);
  aller('fin');
}

/* ------------------------------------------------------------------ */
/* L'histoire : la Chronique des Dix Sceaux                             */
/* ------------------------------------------------------------------ */

const ROMAINS_CH = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** Les bruits d'un combat filmé (Cinéma) : les coups, les sorts, les Territoires et leurs voix. */
function bruitsFilm(evs, m) {
  crisDe(evs, m);
  for (const ev of evs) {
    const c = m.c[ev.joueur];
    switch (ev.type) {
      case 'frappe': S.frappe(); break;
      case 'touche': S.coup(ev.dg > 8); { const at = m.c[ev.src]; if (at && SORCIER[at.id]) S.timbre(SORCIER[at.id].element, ev.dg > 8); } break;
      case 'felure': S.felure(); break;
      case 'tir': S.feu(ev.texte === 'max'); break;
      case 'explosion': case 'mine-boom': S.explosion(ev.texte === 'max'); break;
      case 'eclair': S.eclair(); break;
      case 'parade': S.parade(); break;
      case 'esquive': case 'dash': case 'ruee': case 'teleport': S.dash(); break;
      case 'mur': S.mur(); break;
      case 'mur-brise': case 'decor-brise': S.casse(); break;
      case 'souffle': case 'gong': S.gong(); break;
      case 'signe': S.signe(); if (c && SORCIER[c.id]) S.timbre(SORCIER[c.id].element, true); break;
      case 'territoire': S.territoire(ev.nom); if (c && SORCIER[c.id] && TERRITOIRES[ev.nom]) voix.ouverture(c.id, ev.nom, TERRITOIRES[ev.nom].nom); break;
      case 'choc': case 'bataille': S.choc(); break;
      case 'secret': S.felure(); break;
      case 'ko': S.explosion(true); break;
    }
  }
}

const sonCine = (k) => ({ fissure: () => S.felure(), vide: () => S.brise(), secousse: () => S.explosion(true), flash: () => S.eclair(), bataille: () => S.choc(), bip: () => S.bip() }[k] || (() => {}))();

function rendreHistoire() {
  const h = histoire();
  const n = h.faits.length;
  $('histoire-info').textContent = n >= 10 ? 'La Chronique est complète. Rejoue un chapitre quand tu veux : les cinématiques t’attendent.' : `${n} / 10 chapitres · ${Object.keys(h.sorciers).length} / 5 sorciers débloqués. Chaque chapitre : une cinématique, un combat, une suite.`;
  $('chapitres').innerHTML = CHAPITRES.map((ch) => {
    const ouvert = chapitreOuvert(ch.n, h.faits), fait = h.faits.includes(ch.n);
    const a = SORCIER[ch.heros];
    const b = ch.boss ? null : tenueDe(SORCIER[ch.adversaire], !!ch.tenues?.[1]);
    const regle = ch.boss ? `Boss : ${BOSS[ch.boss].nom}` : ch.regles?.choc ? '🌀 Bataille de Territoires' : ch.regles?.jauges ? '🌀 Jauge pleine en face' : ch.niveau === 2 ? 'Ordinateur difficile' : '';
    const gain = ch.debloque ? `<span class="gain${h.sorciers[ch.debloque] ? ' eu' : ''}">🎁 ${h.sorciers[ch.debloque] ? SORCIER[ch.debloque].nom.split(' ')[0] + ' débloqué' : 'Un sorcier à débloquer'}</span>` : '';
    return `<button class="chapitre${fait ? ' fait' : ''}${ouvert ? '' : ' ferme'}" data-n="${ch.n}" style="--c1:${a.couleurs.accent};--c2:${b ? b.couleurs.accent : BOSS[ch.boss].couleurs.rune}"${ouvert ? '' : ' disabled'}>
      <span class="ch-num">${ROMAINS_CH[ch.n]}</span>
      <span class="ch-face">${ouvert ? portrait(a, 48) : '<b class="ch-cache">?</b>'}<i>vs</i>${ouvert ? (b ? `<span class="${ch.vide ? 'vide' : ''}">${portrait(b, 48)}</span>` : portraitBoss(BOSS[ch.boss], 48)) : '<b class="ch-cache">?</b>'}</span>
      <span class="ch-txt"><b>${ouvert ? ch.titre : 'Chapitre verrouillé'}</b><small>${ARENES[ch.arene].nom}${ouvert && regle ? ' · ' + regle : ''}</small>${gain}</span>
      <span class="ch-etat">${fait ? '✓' : ouvert ? '▶' : '🔒'}</span></button>`;
  }).join('');
}

function ouvrirHistoire() { rendreHistoire(); aller('histoire'); }

let chapitreEnCours = null, cineEnCours = null;
function jouerChapitre(n, avecCine = true) {
  const ch = CHAPITRE[n];
  if (!ch) return;
  chapitreEnCours = ch;
  son.reveiller();
  son.ambiance(41, 0.03);
  const lancer = () => { son.couperAmbiance(); const o = combatDe(ch); lancerCombat({ ...o, histoire: ch.n, vide: ch.vide ? [false, true] : null, tenuesForcees: ch.tenues || null }); };
  if (!avecCine) { lancer(); return; }
  cineEnCours = jouerScenes(ch.avant, { titre: { petit: `Chapitre ${ROMAINS_CH[n]}`, grand: ch.titre }, vide: ch.vide, arene: ch.arene, qualite: conf.qualite, sonner: sonCine, fini: lancer });
}

/** Après la victoire : la cinématique de la suite, puis le sorcier gagné, puis la Chronique. */
function suiteChapitre(ch) {
  son.ambiance(49, 0.03);
  cineEnCours = jouerScenes(ch.apres, { vide: ch.vide, arene: ch.arene, qualite: conf.qualite, sonner: sonCine, fini: () => {
    son.couperAmbiance();
    const neuf = finirChapitre(ch.n, ch.debloque || null);
    rendreHistoire();
    aller('histoire');
    if (ch.debloque && neuf) revelerSorcier(ch.debloque);
    else if (ch.n === 10) bandeauFin();
  } });
}

/** Le sorcier débloqué : il arrive en grand. */
function revelerSorcier(id) {
  const s = SORCIER[id];
  S.territoire?.(s.territoire.k);
  const el = document.createElement('div');
  el.className = 'revele';
  el.style.setProperty('--c1', s.couleurs.accent);
  el.innerHTML = `<div class="rayons"></div><div class="carte-rev"><p class="r-haut">✦ Nouveau sorcier ✦</p>${portrait(s, 170)}<h2>${s.nom}</h2><p class="r-surnom">« ${s.surnom} » · ${ELEMENTS[s.element]}</p><p class="r-devise">« ${s.devise} »</p><p class="r-terr">🌀 ${s.territoire.nom}${SECRETS[id] ? ` · ✦ ${SECRETS[id].nom}` : ''}</p><p class="r-ou">Jouable partout : Duel, Chemin des Sceaux, Boss, Bac à sable et en ligne.</p><button class="btn grand violet" type="button"><b>Continuer</b></button></div>`;
  document.body.appendChild(el);
  el.querySelector('button').addEventListener('click', () => { S.bip(); el.remove(); if (id === 'nihil') bandeauFin(); });
}

function bandeauFin() {
  const el = document.createElement('div');
  el.className = 'revele fin-histoire';
  el.innerHTML = '<div class="carte-rev"><p class="r-haut">✦ La Chronique des Dix Sceaux ✦</p><h2>Fin</h2><p class="r-devise">Les dix Sceaux tiennent. Merci d’avoir joué.</p><p class="r-ou">Les cinq sorciers de l’histoire sont maintenant dans la grille.</p><button class="btn grand violet" type="button"><b>Retour à la Chronique</b></button></div>';
  document.body.appendChild(el);
  el.querySelector('button').addEventListener('click', () => { S.bip(); el.remove(); });
}

/* ---------------- La pause ---------------- */

function basculerPause() {
  if (!P || ecran !== 'match') return;
  if (!$('v-commandes').classList.contains('cache')) { fermerCommandes(); return; }
  enPause = !enPause;
  $('v-pause').classList.toggle('cache', !enPause);
  document.body.classList.toggle('en-pause', enPause);
  if (!enPause) P.dernier = performance.now();
}

function brancherPause() {
  $('b-pause').addEventListener('click', basculerPause);
  $('p-reprendre').addEventListener('click', basculerPause);
  $('p-commandes').addEventListener('click', ouvrirCommandes);
  $('p-quitter').addEventListener('click', () => {
    const enligne = P?.o.enligne, voyage = P?.o.voyage;
    arreterCombat();
    enPause = false;
    if (enligne) net.quitter();
    if (voyage) revenirVoyage(); else aller('menu');
  });
  $('p-reparer').addEventListener('click', () => { if (P) reparerDecor(P.m); basculerPause(); });
  $('p-adversaire').addEventListener('click', () => {
    conf.adv = conf.adv === 'mannequin' ? 'sorcier' : 'mannequin';
    garder();
    lancerCombat({ mode: 'bac', sorciers: [conf.moi, conf.lui], controles: ['humain', 'ia'], niveaux: [1, conf.niveau], adversaire: conf.adv });
  });
}

/* ---------------- Les commandes ---------------- */

let attendTouche = null;
function rendreCommandes() {
  $('commandes-corps').innerHTML = touches.ACTIONS.map(([a, nom, , , aide]) => `<tr><td>${nom}</td><td><button class="touche" data-a="${a}">${touches.nomTouche(touches.toucheDe(a))}</button>${a === 'haut' ? ' <small>(et les flèches)</small>' : ''}</td><td>${aide}</td></tr>`).join('');
}
function ouvrirCommandes() { rendreCommandes(); $('v-commandes').classList.remove('cache'); }
function fermerCommandes() { attendTouche = null; $('v-commandes').classList.add('cache'); if (P) $('sorts').querySelectorAll('kbd').forEach((k, i) => { const a = ICONES[i][0]; if (touches.ACTIONS.find((x) => x[0] === a)) k.textContent = touches.nomTouche(touches.toucheDe(a)); }); }
function brancherCommandes() {
  $('b-commandes').addEventListener('click', ouvrirCommandes);
  $('c-fermer').addEventListener('click', fermerCommandes);
  $('touches-defaut').addEventListener('click', () => { touches.parDefaut(); rendreCommandes(); });
  $('commandes-corps').addEventListener('click', (e) => {
    const b = e.target.closest('.touche');
    if (!b) return;
    attendTouche = b.dataset.a;
    b.classList.add('attend');
    b.textContent = '…';
  });
  addEventListener('keydown', (e) => {
    if (!attendTouche) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code !== 'Escape') touches.changer(attendTouche, e.code);
    attendTouche = null;
    rendreCommandes();
  }, true);
}

/* ------------------------------------------------------------------ */
/* En ligne                                                             */
/* ------------------------------------------------------------------ */

const CLE_NOM = 'sceau.nom';
const STATUTS = { connexion: 'Connexion au serveur…', connecte: 'Connecté ! Partie rapide, ou une salle avec un ami.', perdu: 'Connexion perdue. Nouvelle tentative…', injoignable: 'Le serveur ne répond pas (il se réveille peut-être). On réessaie…' };

function nomEnLigne() {
  const n = $('enligne-nom').value.trim() || succes.pseudo() || 'Sorcier';
  try { localStorage.setItem(CLE_NOM, n); } catch { /* ignore */ }
  return n;
}

function attenteReseau() {
  const nomAdv = P.o.noms?.[1 - P.local] || 'Ton adversaire';
  const raison = P.netPerdu ? ['Connexion perdue', 'Reconnexion en cours… le combat reprend tout seul.']
    : P.absent ? [`${nomAdv} a perdu la connexion`, 'On l’attend : sa place est gardée quelques minutes.']
      : (P.gel || 0) > 45 ? ['En attente…', `Les touches de ${nomAdv} n’arrivent plus pour l’instant.`] : null;
  $('attente-net').classList.toggle('cache', !raison);
  if (raison) { $('attente-titre').textContent = raison[0]; $('attente-texte').textContent = raison[1]; }
  if (!$('net-diag').classList.contains('cache')) {
    const d = net.diagnostic();
    if (d) $('net-diag').textContent = `ping ${d.ping} ms · délai ${d.delai} · avance ${d.avance} · rejouées ${d.rejouees} · recalages ${d.recalages}`;
  }
}

let autoChoix = false;
function rendreSalon(s) {
  const moi = s.n, lui = 1 - s.n;
  const present = !!s.noms[lui];
  const carte = (n) => {
    const x = s.equipes[n] && SORCIER[s.equipes[n]];
    return `<div class="salon-joueur${s.prets[n] ? ' pret' : ''}" style="--c1:${x ? x.couleurs.accent : '#444'}">${x ? portrait(x, 40) : ''}
      <span><small>${n === moi ? 'Toi' : 'Adversaire'}</small><b>${s.noms[n] || '…'}</b><i>${x ? x.nom : present || n === moi ? 'choisit son sorcier…' : 'pas encore là'}</i></span><em>${s.prets[n] ? '✓ Prêt' : ''}</em></div>`;
  };
  const st = s.stade || 'hasard';
  const arene = moi === 0 && !net.salle.rapide ? menuArenes('sel-arene-ligne', st) : `<b>${ARENES[st]?.nom || '🎲 Au hasard'}</b>`;
  $('salon-joueurs').innerHTML = carte(moi) + carte(lui) + `<div class="salon-arene"><span>Arène</span>${arene}</div>`;
  $('salon-grille').innerHTML = SORCIERS.map((x) => {
    const a = s.equipes[moi] === x.id, pris = s.equipes[lui] === x.id;
    if (!estLibre(x.id) && !pris) return `<button class="sorcier verrou" data-id="${x.id}" style="--c1:#555" disabled title="Mode histoire, chapitre ${debloqueAu(x.id)}"><span class="cadenas">🔒</span><span class="ombre-portrait">${portrait(x, 56)}</span><span class="nom">???</span></button>`;
    return `<button class="sorcier${a ? ' moi' : ''}${pris ? ' lui' : ''}" data-id="${x.id}" style="--c1:${x.couleurs.accent}"${pris ? ' disabled' : ''}>${a ? '<span class="marque">TOI</span>' : pris ? '<span class="marque">PRIS</span>' : ''}${portrait(x, 54)}<span class="nom">${x.nom}</span></button>`;
  }).join('');
  const pret = s.prets[moi];
  $('salon-pret').innerHTML = pret ? '<b>Pas encore prêt</b>' : '<b>Prêt !</b><small>Le combat part quand vous l’êtes tous les deux</small>';
  $('salon-pret').disabled = !s.equipes[moi] || !present;
  $('code-salle').classList.toggle('cache', !!net.salle.rapide);
  $('salle-attente').textContent = !present ? (net.salle.rapide ? 'On cherche un adversaire…' : 'En attente d’un adversaire… Donne-lui ce code.')
    : s.prets[lui] && !pret ? `${s.noms[lui]} est prêt : à toi !`
      : pret && !s.prets[lui] ? `En attente de ${s.noms[lui]}…` : 'Choisissez vos sorciers (pas le même), puis « Prêt ! ».';
  if (!autoChoix && !s.equipes[moi] && s.equipes[lui] !== conf.moi) { autoChoix = true; net.choisirEquipe(conf.moi, altDe(conf.moi)); }
}

function ouvrirEnLigne() {
  let nom = '';
  try { nom = localStorage.getItem(CLE_NOM) || ''; } catch { /* ignore */ }
  $('enligne-nom').value = nom || succes.pseudo() || '';
  $('enligne-accueil').classList.toggle('cache', !!net.salle.code);
  $('enligne-salle').classList.toggle('cache', !net.salle.code);
  aller('enligne');
  const retourAccueil = (texte) => { $('enligne-accueil').classList.remove('cache'); $('enligne-salle').classList.add('cache'); $('enligne-statut').textContent = texte; };
  const salonVide = () => ({ n: 0, noms: [nomEnLigne(), null], equipes: [null, null], prets: [false, false] });
  net.connecter({
    statut: (st) => {
      if (!net.salle.code) $('enligne-statut').textContent = STATUTS[st] || '';
      if (P?.o.enligne && (st === 'perdu' || st === 'injoignable' || st === 'connexion')) P.netPerdu = true;
    },
    session: (m) => {
      if (m.repris) { if (P) P.netPerdu = false; return; }
      if (P?.o.enligne) { arreterCombat(); net.quitter(); retourAccueil('La connexion a été coupée trop longtemps (ou le serveur a redémarré) : le combat est interrompu.'); aller('enligne'); }
      else if (net.salle.code) { net.quitter(); retourAccueil('La connexion a été coupée : la salle est fermée.'); }
    },
    absent: (m) => { if (P?.o.enligne) P.absent = true; else $('salle-attente').textContent = `${m.nom} a perdu la connexion… on l’attend.`; },
    revenu: (m) => { if (P) P.absent = false; else $('salle-attente').textContent = `${m.nom} est de retour.`; },
    salle: (m) => {
      $('enligne-accueil').classList.add('cache');
      $('enligne-salle').classList.remove('cache');
      $('salle-code').textContent = m.code;
      $('enligne-statut').textContent = '';
      autoChoix = false;
      rendreSalon(salonVide());
    },
    salon: (m) => {
      $('enligne-accueil').classList.add('cache');
      $('enligne-salle').classList.remove('cache');
      if (net.salle.code) $('salle-code').textContent = net.salle.code;
      if (ecran !== 'enligne' && ecran !== 'match') aller('enligne');
      $('enligne-statut').textContent = '';
      rendreSalon(m);
    },
    debut: (m) => lancerEnLigne(m),
    stade: (st) => { const sl = net.salle.salon; if (sl) { sl.stade = st; rendreSalon(sl); } },
    revanche: (m) => { if (ecran === 'fin' && m.n !== net.salle.n) $('fin-attente').textContent = 'Ton adversaire veut sa revanche !'; },
    parti: () => {
      const enMatch = P?.o.enligne;
      if (enMatch) arreterCombat();
      if (enMatch || ecran === 'fin' || ecran === 'enligne') { retourAccueil('Ton adversaire a quitté le combat.'); aller('enligne'); }
    },
    erreur: (msg) => { $('enligne-statut').textContent = msg; },
  });
}

function lancerEnLigne(d) {
  son.reveiller();
  $('fin-attente').textContent = '';
  lancerCombat({ mode: 'duel', sorciers: d.equipes, controles: ['humain', 'humain'], niveaux: [1, 1], graine: d.graine, arene: ARENES[d.stade] ? d.stade : 'cirque', local: d.n, noms: d.noms, tenues: d.tenues, enligne: true });
  if (P) net.demarrerSession({ m: P.m, n: d.n });
}

function brancherEnLigne() {
  $('b-enligne').addEventListener('click', () => { son.reveiller(); ouvrirEnLigne(); });
  $('enligne-retour').addEventListener('click', () => { if (net.salle.code) net.quitter(); aller('menu'); });
  $('enligne-rapide').addEventListener('click', () => { autoChoix = false; net.rapide(nomEnLigne()); $('enligne-statut').textContent = 'On cherche un adversaire…'; });
  $('enligne-creer').addEventListener('click', () => { autoChoix = false; net.creer(nomEnLigne(), conf.arene); $('enligne-statut').textContent = 'Création de la salle…'; });
  $('salon-joueurs').addEventListener('change', (e) => { if (e.target.id === 'sel-arene-ligne') { conf.arene = e.target.value; garder(); net.choisirStade(e.target.value); } });
  $('salon-grille').addEventListener('click', (e) => {
    const b = e.target.closest('.sorcier');
    if (!b || b.disabled) return;
    S.bip();
    conf.moi = b.dataset.id;
    garder();
    net.choisirEquipe(b.dataset.id, altDe(b.dataset.id));
  });
  $('salon-pret').addEventListener('click', () => { const s = net.salle.salon; if (!s) return; son.reveiller(); net.pret(!s.prets[s.n]); });
  const rejoindre = () => {
    const code = $('enligne-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) { $('enligne-statut').textContent = 'Le code de la salle fait 4 caractères.'; return; }
    autoChoix = false;
    net.rejoindre(code, nomEnLigne());
    $('enligne-statut').textContent = 'On rejoint la salle…';
  };
  $('enligne-rejoindre').addEventListener('click', rejoindre);
  $('enligne-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') rejoindre(); });
  $('salle-quitter').addEventListener('click', () => { net.quitter(); $('enligne-salle').classList.add('cache'); $('enligne-accueil').classList.remove('cache'); $('enligne-statut').textContent = STATUTS.connecte; });
  $('attente-quitter').addEventListener('click', () => { arreterCombat(); net.quitter(); enPause = false; aller('menu'); });
  addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); $('net-diag').classList.toggle('cache'); } });
}

/* ------------------------------------------------------------------ */
/* Le menu                                                              */
/* ------------------------------------------------------------------ */

function majMenu() {
  const r = Object.keys(BOSS).flatMap((bid) => DIFFICULTES.map((d, i) => recordDe(bid, i)).map((t, i) => (t ? `${BOSS[bid].nom[0]}${DIFFICULTES[i].nom[0]} ${tempsTexte(t)}` : null))).filter(Boolean);
  $('boss-info').textContent = r.length ? `Records : ${r.join(' · ')}` : 'Le Mégalithe et Nébuline · trois difficultés';
  const ch = Object.keys(cheminsAccomplis()).length;
  $('arcade-info').textContent = ch ? `${ch} / ${SORCIERS.length} chemins accomplis · secondes tenues à débloquer` : 'Trois duels, ton rival, puis le géant : une fin et une seconde tenue pour chaque sorcier';
  { const h = histoire(); $('histoire-menu').textContent = h.faits.length >= 10 ? 'Chronique complète · rejoue tes chapitres préférés' : h.faits.length ? `Chapitre ${Math.min(10, Math.max(...h.faits) + 1)} / 10 · ${Object.keys(h.sorciers).length} / 5 sorciers débloqués` : 'Dix chapitres, des cinématiques, des batailles de Territoires et cinq sorciers à débloquer'; }
  { const pv = profilVoyage(), pages = Object.keys(pv.gardiens).length; $('voyage-menu').textContent = pages >= 5 ? `Maître des Sceaux · niveau ${niveauVoyage(pv.xp)} · les villes t’attendent toujours` : pv.vus.a1 ? `${VILLES_V[pv.ville].nom} · niveau ${niveauVoyage(pv.xp)} · 🪙 ${pv.or} · ${pages} / 5 pages` : 'Cinq villes, des boutiques, un dojo, et ton propre Territoire'; }
  $('b-son').textContent = son.estActif() ? '🔊 Son' : '🔇 Muet';
  { const l = voix.langue(); $('b-voix').textContent = l === 'ja' ? '🗣️ Voix : japonais' : l === 'fr' ? '🗣️ Voix : français' : '🤐 Voix coupées'; $('b-voix').title = l !== 'non' && !voix.disponible(l) ? 'Cet appareil n’a pas de voix dans cette langue' : 'Le cri d’ouverture des Territoires'; }
  $('b-qualite').value = conf.qualite;
}

$('b-duel').addEventListener('click', () => { son.reveiller(); ouvrirChoix('duel'); });
$('b-histoire').addEventListener('click', () => { son.reveiller(); ouvrirHistoire(); });
initVoyage({ aller, lancerCombat, arreterCombat, jouerScenes, portrait, conf, son, S, sonCine, bandeau });
initCinema({ aller, jouerScenes, conf, son, portrait, SORCIER, sonner: sonCine, bruits: bruitsFilm, restaurer: () => definirHeros(profilVoyage()), ecran: () => ecran });
brancherVoyage();
$('b-voyage').addEventListener('click', () => { son.reveiller(); ouvrirVoyage(); });
$('histoire-retour').addEventListener('click', () => aller('menu'));
$('chapitres').addEventListener('click', (e) => { const b = e.target.closest('.chapitre'); if (!b || b.disabled) return; S.bip(); jouerChapitre(+b.dataset.n); });
$('b-boss').addEventListener('click', () => { son.reveiller(); ouvrirChoix('boss'); });
$('b-arcade').addEventListener('click', () => { son.reveiller(); ouvrirChoix('arcade'); });
$('b-bac').addEventListener('click', () => { son.reveiller(); ouvrirChoix('bac'); });
$('b-son').addEventListener('click', () => { son.reveiller(); son.basculer(); majMenu(); });
voix.quandPret(() => majMenu());
$('b-voix').addEventListener('click', () => {
  S.bip(); voix.basculer(); majMenu();
  // Un essai : un sorcier au hasard ouvre son Territoire.
  const libres = sorciersLibres();
  const s = libres[Math.floor(Math.random() * libres.length)];
  voix.ouverture(s.id, s.territoire.k, s.territoire.nom);
});
$('b-qualite').addEventListener('change', (e) => { conf.qualite = e.target.value; garder(); });
brancherChoix();
brancherPause();
brancherCommandes();
brancherEnLigne();
touches.ecouter(basculerPause, () => ecran === 'match' && !enPause);
touches.brancherTactile($('zone-joy'), document.querySelectorAll('.bj'));
majMenu();

// Pour essayer (en local seulement) : window.__sceau.
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.__sceau = {
    get P() { return P; },
    get chemin() { return chemin; },
    set chemin(v) { chemin = v; },
    lancer: (o) => lancerCombat(o),
    chapitre: (n, cine = true) => jouerChapitre(n, cine),
    suite: (n) => suiteChapitre(CHAPITRE[n]),
    get cine() { return cineEnCours; },
    voirCine: (n, k = 'avant') => (cineEnCours = jouerScenes(CHAPITRE[n][k], { titre: { petit: `Chapitre ${n}`, grand: CHAPITRE[n].titre }, vide: CHAPITRE[n].vide, arene: CHAPITRE[n].arene, qualite: conf.qualite, sonner: sonCine })),
    reveler: (id) => revelerSorcier(id),
    cinema: { ouvrir: () => ouvrirCinema('menu'), regarder: (id, n = 0) => regarderFilm(id, n), get lecteur() { return cinemaEnCours(); }, maj: majOnglet },
    voyage: { ouvrir: () => ouvrirVoyage(), ville: (n, cine = false) => ouvrirVille(n, cine), regler: (q) => reglerVoyage(q), get profil() { return profilVoyage(); }, get cine() { return cineVoyage(); } },
    avancer(s = 1) { let t = P?.dernier ?? performance.now(); for (let k = 0; k < s * 60 && P; k++) { t += 1000 / 60; boucle(t); cancelAnimationFrame(raf); } },
    reprendre() { cancelAnimationFrame(raf); if (P) { P.dernier = performance.now(); raf = requestAnimationFrame(boucle); } },
  };
  // ?cine=3&k=avant&t=12 : la cinématique d'un chapitre, avancée de t secondes ; ?chapitre=3&t=20 : son combat.
  const q = new URLSearchParams(location.search);
  if (q.get('cine')) setTimeout(() => { const h = window.__sceau.voirCine(+q.get('cine'), q.get('k') || 'avant'); h.avancer(+q.get('t') || 0); }, +q.get('d') || 400);
  if (q.get('chapitre')) setTimeout(() => { jouerChapitre(+q.get('chapitre'), false); window.__sceau.avancer(+q.get('t') || 0); window.__sceau.reprendre(); }, 400);
  if (q.get('reveler')) setTimeout(() => revelerSorcier(q.get('reveler')), 400);
  if (q.get('ecran') === 'histoire') setTimeout(() => ouvrirHistoire(), 400);
  if (q.get('ecran') === 'voyage') setTimeout(() => ouvrirVoyage(), 400);
  if (q.get('ville')) setTimeout(() => ouvrirVille(+q.get('ville'), false), 400);
}

succes.visiter('sceau');

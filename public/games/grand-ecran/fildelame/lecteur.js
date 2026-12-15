/**
 * FIL DE LAME — le lecteur : il joue les plans du montage (shared/fildelame/montage.js) façon anime.
 * jouerEpisode(hote, { ep, film, suivant, depart, voix, fin, progres }) → { arreter }.
 *   ep : l'épisode (scènes), film : un film (pas de générique de début), suivant : le titre de l'épisode d'après (l'aperçu),
 *   depart : le plan où reprendre, voix : voix.js (facultatif), progres(i, n) : à chaque plan, fin() : quand on quitte.
 * Touches : ← → plan précédent/suivant, Maj + ← → scène, Espace pause, Échap quitter. Un clic : la suite.
 */

import { PERSOS, NOEUDS, LIEUX, nomTechnique } from '../../../shared/fildelame/monde.js';
import { montage, dureeTotale } from '../../../shared/fildelame/montage.js';
import { visage, CADRES } from './visage.js';
import { decor } from './decor.js';
import { silhouette, pose2d } from './silhouette.js';
import { gesteDe, arcsDe, TEMPOS } from '../../../shared/fildelame/gestes.js';
import { creerEffets, EFFETS } from './effets.js';
import * as son from './sons.js';

const echap = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nomDe = (cle) => (cle ? PERSOS[cle]?.court || cle : '');
const couleurDe = (cle) => PERSOS[cle]?.couleur || '#fff';
const cl = (s) => String(s || "").split(/\s+/).filter(Boolean).map((t) => `x-${t}`).join(" ");
// Les gestes (gestes.js) sur le canvas : la forme de l'effet, l'aura de la charge, le déplacement de la silhouette.
const MODE_FX = { eclats: 'explosion', trainee: 'jet' };
const MODE_AURA = { tombe: 'pluie', monte: 'mur', sol: 'anneau', spirale: 'spirale', vole: 'nuee', souffle: 'vague', couronne: 'aura' };
const BOUGE = { droit: 'file', glisse: 'file', zigzag: 'file', tour: 'file tourne', saut: 'saute', plonge: 'saute', vrille: 'saute tourne', eclair: 'eclair', immobile: 'immobile', recul: 'recul' };
const EPAIS = { pinceau: 46, large: 50, fin: 14, plume: 22, givre: 20, halo: 38, flamme: 36 };
const TROISD = new Set(['course', 'charge', 'frappe', 'impact', 'issue', 'choc', 'chute', 'pose']);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function jouerEpisode(hote, { ep, film = false, suivant = null, depart = 0, voix = null, fin = () => {}, progres = () => {} } = {}) {
  const plans = montage(ep, { film });
  const total = dureeTotale(plans);
  const debuts = []; { let t = 0; for (const p of plans) { debuts.push(t); t += p.d; } }

  const el = document.createElement('div');
  el.className = 'fl-lect';
  el.innerHTML = `<div class="fl-ecran">
      <div class="fl-cam"><div class="fl-fond"></div><canvas class="fl-3d"></canvas><div class="fl-acteurs"></div></div>
      <canvas class="fl-fx"></canvas><div class="fl-meteo"></div><div class="fl-sur"></div><div class="fl-flash"></div>
      <div class="fl-lieu"></div>
      <div class="fl-sous"><b></b><p></p></div>
    </div>
    <div class="fl-nav"><button class="fl-b" data-a="prec" title="Scène précédente (Maj + ←)">⏮</button><button class="fl-b" data-a="pause" title="Pause (Espace)">⏸</button><button class="fl-b" data-a="suiv" title="Scène suivante (Maj + →)">⏭</button>
      <div class="fl-prog"><s></s></div><span class="fl-temps"></span><button class="fl-b" data-a="quitter" title="Quitter (Échap)">✕</button></div>`;
  hote.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const ecran = $('.fl-ecran'), cam = $('.fl-cam'), fond = $('.fl-fond'), acteurs = $('.fl-acteurs'), sur = $('.fl-sur'), flash = $('.fl-flash');
  const sous = $('.fl-sous'), sousQui = $('.fl-sous b'), sousTxt = $('.fl-sous p'), meteo = $('.fl-meteo'), lieuEl = $('.fl-lieu');
  const fx = creerEffets($('.fl-fx'));
  son.audio();
  // Les combats en 3D (Three.js chargé à part ; sans WebGL, on garde les silhouettes 2D).
  const c3d = $('.fl-3d');
  let arene = null;
  import('./combat3d.js').then((m) => { try { arene = m.creerArene(c3d); if (!fini && TROISD.has(plans[i].k)) entrer(); } catch { arene = null; } }).catch(() => {});

  let i = Math.max(0, Math.min(plans.length - 1, depart)), t = 0, pause = false, raf = 0, avant = performance.now(), fini = false;
  let decorCourant = '', texteComplet = '', voixP = null, duree = 0, n = 0;
  const lieuxVus = new Set();
  const cotes = new Map();   // le côté de l'écran de chaque personnage dans la scène
  let sceneCote = -1;

  /* ---------------- Les briques d'image ---------------- */
  const sceneDe = (p) => ep.scenes[p.s] || ep.scenes[0];
  function poserDecor(p, sombre = false) {
    const sc = sceneDe(p), lieu = p.lieu || sc.lieu, moment = p.lieu ? p.moment || 'jour' : sc.moment || 'jour', cle = `${lieu}|${moment}`;
    if (cle !== decorCourant) { fond.innerHTML = decor(lieu, moment); decorCourant = cle; }
    fond.classList.toggle('sombre', sombre);
    meteo.className = `fl-meteo ${sc.meteo || ''}`;
  }
  function cote(cle, s) {
    if (s !== sceneCote) { cotes.clear(); sceneCote = s; }
    if (!cotes.has(cle)) cotes.set(cle, cotes.size % 2 === 0 ? 'gauche' : 'droite');
    return cotes.get(cle);
  }
  const svgVisage = (cle, ex, cadre = 'buste') => visage(cle, ex, { id: `p${n}` }).replace(CADRES.buste, CADRES[cadre] || CADRES.buste);
  function portrait(cle, ex, { cadre = 'buste', place = 'gauche', classe = '' } = {}) {
    acteurs.innerHTML = `<div class="fl-portrait ${cl(place)} cadre-${cadre} ${cl(classe)}" style="--acc:${couleurDe(cle)}">${svgVisage(cle, ex, cadre)}</div>`;
  }
  function pied(cle, pose, { place = 'centre', lame = false, classe = '', miroir = false } = {}) {
    return `<div class="fl-pied ${cl(place)} ${cl(classe)}${miroir ? ' x-miroir' : ''}" style="--acc:${couleurDe(cle)}">${silhouette(cle, pose, { lame, id: `s${n}${place.replace(/\W/g, '')}` })}</div>`;
  }
  function eclair(couleur = '#fff') { flash.style.background = couleur; flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }
  function tremble() { cam.classList.remove('tremble'); void cam.offsetWidth; cam.classList.add('tremble'); }
  function dire(qui, texte, { pensee = false, cri = false } = {}) {
    texteComplet = texte || '';
    sous.classList.toggle('muet', !texte);
    sous.classList.toggle('pensee', pensee);
    sous.classList.toggle('narr', !qui);
    sous.classList.toggle('cri', cri);
    sousQui.textContent = qui ? nomDe(qui) : '';
    sousQui.style.color = couleurDe(qui);
    sousTxt.textContent = '';
  }

  /* ---------------- Entrer dans un plan ---------------- */
  function entrer() {
    const p = plans[i];
    n++; t = 0;
    fx.vider();
    cam.className = 'fl-cam'; ecran.className = 'fl-ecran'; acteurs.innerHTML = ''; sur.innerHTML = ''; sur.className = 'fl-sur';
    lieuEl.classList.remove('on');
    dire(null, '');
    duree = p.d;
    const sc = sceneDe(p);
    // La musique de la scène (les génériques ont la leur).
    if (!['generique', 'generiqueFin'].includes(p.k)) {
      const voulue = sc.musique || null;
      if (voulue !== musiqueScene) { son.musique(voulue); musiqueScene = voulue; }
    }
    if (sc.souvenir || (p.opts || '').includes('souvenir')) ecran.classList.add('souvenir');
    voixP = null;
    if (voix && p.k === 'ligne' && p.texte) {
      voixP = voix.jouer(p.qui, p.texte);
    }
    const en3d = !!arene && TROISD.has(p.k);
    c3d.classList.toggle('on', en3d);
    if (en3d) jouer3d(p, sc);
    else switch (p.k) {
      case 'etabli': {
        poserDecor(p);
        cam.classList.add('pan');
        if (!lieuxVus.has(sc.lieu)) { lieuxVus.add(sc.lieu); lieuEl.textContent = LIEUX[sc.lieu] || ''; lieuEl.classList.add('on'); }
        break;
      }
      case 'ligne': {
        const o = p.opts, pensee = /^\(/.test(p.texte);
        if (o.includes('noir')) { fond.innerHTML = ''; decorCourant = ''; ecran.classList.add('noir'); } else poserDecor(p, o.includes('ombre'));
        if (!p.qui) { cam.classList.add('lent'); }
        else {
          const cadre = o.includes('yeux') ? 'yeux' : o.includes('gros') || p.ex === 'cri' ? 'gros' : 'buste';
          portrait(p.qui, p.ex, { cadre, place: cadre === 'buste' ? cote(p.qui, p.s) : 'centre', classe: pensee ? '' : 'parle' });
          cam.classList.add(cadre === 'buste' ? 'approche' : 'serre');
        }
        if (o.includes('choc') || p.ex === 'choc') { eclair(); tremble(); fx.vitesse('radial'); son.bruit('impact'); }
        if (o.includes('vitesse') || p.ex === 'cri') fx.vitesse('radial', `${couleurDe(p.qui)}cc`);
        if (o.includes('tremble')) tremble();
        if (o.includes('ombre')) ecran.classList.add('ombre');
        if (PERSOS[p.qui]?.defait && (p.ex === 'demon' || p.ex === 'colere')) fx.lancer(PERSOS[p.qui].pouvoirs?.[0]?.[1] || 'fil', 'aura', { n: 30, x: 0.5, y: 0.45 });
        dire(p.qui, pensee ? p.texte.replace(/^\(|\)$/g, '') : p.texte, { pensee, cri: p.ex === 'cri' });
        break;
      }
      case 'carton': {
        ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = '';
        sur.className = 'fl-sur carton'; sur.innerHTML = p.lignes.map((l, k) => `<div style="animation-delay:${k * 0.5}s">${echap(l)}</div>`).join('');
        break;
      }
      case 'eyecatch': {
        // La coupure du milieu : le titre de la série et un personnage, deux fois (avant et après).
        ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = '';
        const heros = ['mio', 'genta', 'sho', 'grue', 'obe', 'sayo'][(ep.n + p.n) % 6];
        sur.className = `fl-sur eyecatch e${p.n}`;
        sur.innerHTML = `<div class="ec-fond"></div><div class="ec-perso">${svgVisage(heros, p.n ? 'rire' : 'sourire', 'buste')}</div><b>FIL DE LAME</b>`;
        son.bruit(p.n ? 'fils' : 'tic');
        break;
      }
      case 'titre': {
        if (p.noir) { ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = ''; } else poserDecor(p, true);
        sur.className = 'fl-sur titre'; sur.innerHTML = `<div>${echap(p.texte)}</div>`;
        break;
      }
      case 'degaine': {
        poserDecor(p, true);
        const noeud = NOEUDS[PERSOS[p.qui]?.noeud];
        acteurs.innerHTML = `<div class="fl-portrait x-centre cadre-yeux x-sombre">${svgVisage(p.qui, 'determine', 'yeux')}</div>
          <div class="fl-lame" style="--lueur:${noeud?.couleurs[1] || '#fff'}"><i class="poignee"></i><i class="corde"></i><i class="fer"></i></div>`;
        son.bruit('lame');
        setTimeout(() => fx.lancer(noeud?.effet || 'encre', 'jet', { x: 0.2, y: 0.62, dx: 1, dy: -0.1, n: 26, vitesse: 0.6 }), 600);
        break;
      }
      case 'charge': {
        poserDecor(p, true);
        const def = PERSOS[p.qui]?.defait;
        portrait(p.qui, def ? 'demon' : 'determine', { cadre: 'gros', place: 'centre', classe: 'charge' });
        fx.vitesse('radial', `${couleurDe(p.qui)}aa`);
        fx.lancer(p.effet, MODE_AURA[gesteDe(p.qui, p.f, p.noeud).aura] || 'aura', { n: 70, x: 0.5, y: 0.5, dx: 1 });
        son.bruit('souffle');
        break;
      }
      case 'nom': {
        const nt = nomTechnique(p.qui, p.f, p.noeud);
        const E = EFFETS[p.effet] || EFFETS.encre;
        ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = '';
        sur.className = 'fl-sur nom';
        sur.style.setProperty('--c1', E.c[E.c.length - 1]); sur.style.setProperty('--c2', E.c[0]);
        sur.innerHTML = `<div class="bande"></div><small>${echap(nt.sous)}</small><b>${echap(nt.titre)}</b>`;
        fx.lancer(p.effet, 'explosion', { x: 0.5, y: 0.5, n: 60, vitesse: 0.8 });
        dire(p.qui, `${nt.titre} !`, { cri: true });
        son.bruit('nom');
        break;
      }
      case 'frappe': {
        poserDecor(p, true);
        // Le geste de la forme : la pose, le déplacement, les traits de lame, la forme de l'effet.
        const G = gesteDe(p.qui, p.f, p.noeud), vers = Math.random() < 0.5 ? 1 : -1, h = (TEMPOS[G.tempo] || 0.46) * p.d * 1000;
        acteurs.innerHTML = pied(p.qui, pose2d(G.charge), { place: 'centre', lame: true, miroir: vers < 0 });
        plus(h * 0.85, () => { acteurs.innerHTML = pied(p.qui, pose2d(G.fin), { place: `centre ${BOUGE[G.trajet] || 'file'}`, lame: true, miroir: vers < 0 }); });
        fx.vitesse(G.trajet === 'immobile' || G.trajet === 'plonge' ? 'radial' : 'horizontal', `${couleurDe(p.qui)}bb`);
        const E = EFFETS[p.effet] || EFFETS.encre, ep = EPAIS[G.trait] || 30;
        for (const a of arcsDe(G, vers)) plus(h + a.retard * 1000, () => fx.arc(a.x, a.y, a.r, a.a0, a.a1, E.trait === '#0d0d12' ? '#e8b52a' : E.trait, ep * a.ep, 0.8));
        plus(h, () => { fx.lancer(p.effet, MODE_FX[G.fx] || G.fx, { x: 0.5, y: 0.5, dx: vers, dy: -0.2, n: 80, vitesse: G.fx === 'trainee' ? 0.5 : G.fx === 'eclats' ? 1.6 : 1 }); son.bruit('souffle'); });
        break;
      }
      case 'impact': {
        acteurs.innerHTML = pied(p.qui, 'chute', { place: 'centre' });
        ecran.classList.add('inverse'); tremble(); eclair('#fff'); son.bruit('impact');
        break;
      }
      case 'issue': {
        poserDecor(p);
        const iss = p.issue;
        if (iss === 'touche') { portrait(p.qui, PERSOS[p.qui]?.defait ? 'colere' : 'cri', { cadre: 'gros', place: 'centre', classe: 'touche' }); fx.lancer(p.effet, 'explosion', { x: 0.5, y: 0.5, n: 50 }); tremble(); }
        else if (iss === 'pare') { acteurs.innerHTML = pied(p.par, 'elan', { place: 'gauche', lame: true }) + pied(p.qui, 'garde', { place: 'droite', miroir: true }); setTimeout(() => { eclair('#fff8d0'); fx.lancer('sel', 'explosion', { x: 0.5, y: 0.5, n: 40, vitesse: 1.2 }); son.bruit('choc'); }, 200); }
        else if (iss === 'esquive') { acteurs.innerHTML = pied(p.qui, 'saut', { place: 'centre', classe: 'esquive' }); son.bruit('souffle'); }
        else if (iss === 'coupe') { acteurs.innerHTML = pied(p.qui, 'garde', { place: 'centre', classe: 'coupe-haut' }) + pied(p.qui, 'garde', { place: 'centre', classe: 'coupe-bas' }); fx.lancer('fil', 'explosion', { x: 0.5, y: 0.5, n: 60 }); son.bruit('fils'); }
        else { acteurs.innerHTML = pied(p.par, 'coupe', { place: 'centre', lame: true }); }
        break;
      }
      case 'choc': {
        poserDecor(p, true);
        const [a, b] = p.qui;
        ecran.style.setProperty('--ca', couleurDe(a)); ecran.style.setProperty('--cb', couleurDe(b));
        ecran.classList.add('duo');
        acteurs.innerHTML = pied(a, PERSOS[a]?.pouvoirs ? 'griffe' : 'elan', { place: 'choc-g', lame: true }) + pied(b, PERSOS[b]?.pouvoirs ? 'griffe' : 'elan', { place: 'choc-d', lame: true, miroir: true });
        setTimeout(() => { eclair(); tremble(); fx.lancer('sel', 'explosion', { x: 0.5, y: 0.45, n: 70, vitesse: 1.4 }); son.bruit('choc'); }, 330);
        break;
      }
      case 'course': {
        poserDecor(p, true);
        cam.classList.add('defile');
        acteurs.innerHTML = p.qui.map((c, k) => pied(c, PERSOS[c]?.pouvoirs ? 'griffe' : 'course', { place: `rang${k}` })).join('');
        fx.vitesse('horizontal'); son.bruit('souffle');
        break;
      }
      case 'pose': {
        poserDecor(p);
        acteurs.innerHTML = pied(p.qui, p.p, { place: 'centre', lame: p.p !== 'debout' });
        cam.classList.add('lent');
        if (p.texte) dire(p.qui, p.texte);
        break;
      }
      case 'chute': {
        poserDecor(p);
        acteurs.innerHTML = pied(p.qui, 'chute', { place: 'centre', classe: 'tombe' });
        setTimeout(() => { tremble(); son.bruit('chute'); }, 500);
        break;
      }
      case 'fin': {
        poserDecor(p, p.mode !== 'rendu');
        if (p.mode === 'fuite') { acteurs.innerHTML = pied(p.qui, 'saut', { place: 'centre', classe: 'fuit' }); fx.lancer('cendre', 'explosion', { n: 40 }); }
        else if (p.mode === 'rendu') {
          const h = PERSOS[p.qui]?.redevient || p.qui;
          portrait(p.qui, 'demon', { cadre: 'gros', place: 'centre', classe: 'rendu' });
          fx.lancer('rendu', 'aura', { n: 90, x: 0.5, y: 0.5 });
          son.bruit('fils');
          setTimeout(() => { if (fini || plans[i] !== p) return; eclair('#fff4d6'); portrait(h, 'larmes', { cadre: 'gros', place: 'centre', classe: 'renoue' }); fx.lancer('rendu', 'explosion', { n: 120 }); son.bruit('gong'); }, 2600);
        } else {
          portrait(p.qui, 'triste', { cadre: 'gros', place: 'centre', classe: 'defile-fils' });
          fx.lancer('denouer', 'explosion', { n: 50, vitesse: 0.4, duree: 3 });
          setTimeout(() => fx.lancer('fil', 'aura', { n: 80, duree: 2.5 }), 600);
          son.bruit('fils');
        }
        break;
      }
      case 'generique': generique(); break;
      case 'generiqueFin': generiqueFin(); break;
      case 'titreEp': {
        ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = '';
        sur.className = 'fl-sur titre-ep';
        sur.innerHTML = `<small>${film ? 'LE FILM' : `Épisode ${ep.n}`}</small><b>${echap(ep.titre)}</b><i></i>`;
        son.bruit('gong');
        break;
      }
    }
    progres(i, plans.length);
    majNav();
  }
  let musiqueScene = null;

  /* ---------------- Les combats en 3D ---------------- */
  function plus(ms, f) { const p = plans[i]; setTimeout(() => { if (!fini && plans[i] === p) f(); }, ms); }
  function jouer3d(p, sc) {
    poserDecor(p, true);
    arene.jouer(p, { moment: sc.moment || 'jour', s: p.s });
    const d = p.d * 1000;
    switch (p.k) {
      case 'course': son.bruit('souffle'); break;
      case 'charge': fx.vitesse('radial', `${couleurDe(p.qui)}aa`); son.bruit('souffle'); break;
      case 'frappe': {
        const G = gesteDe(p.qui, p.f, p.noeud), h = TEMPOS[G.tempo] || 0.46;
        if (G.trajet !== 'immobile') fx.vitesse(G.trajet === 'plonge' || G.trajet === 'saut' || G.trajet === 'vrille' ? 'radial' : 'horizontal', `${couleurDe(p.qui)}66`);
        plus(d * h * 0.65, () => son.bruit('souffle')); plus(d * h, () => { eclair('#ffffffaa'); if (G.fx === 'gel') fx.lancer(p.effet, 'gel', { n: 50, duree: 1.4 }); });
        break;
      }
      case 'impact': ecran.classList.add('inverse'); eclair('#fff'); son.bruit('impact'); break;
      case 'issue':
        if (p.issue === 'touche') { son.bruit('impact'); plus(d * 0.55, () => son.bruit('chute')); }
        else if (p.issue === 'pare') plus(d * 0.2, () => { eclair('#fff8d0'); son.bruit('choc'); });
        else if (p.issue === 'esquive') son.bruit('souffle');
        else if (p.issue === 'coupe') plus(d * 0.35, () => { eclair('#ffffff'); son.bruit('fils'); });
        break;
      case 'choc':
        ecran.style.setProperty('--ca', couleurDe(p.qui[0])); ecran.style.setProperty('--cb', couleurDe(p.qui[1]));
        plus(d * 0.3, () => { ecran.classList.add('duo'); eclair(); son.bruit('choc'); fx.vitesse('radial'); });
        break;
      case 'chute': plus(d * 0.42, () => son.bruit('chute')); break;
      case 'pose': if (p.texte) dire(p.qui, p.texte); break;
    }
  }

  /* ---------------- Les génériques ---------------- */
  const HEROS = ['mio', 'genta', 'sho', 'obe', 'kagero', 'sayo', 'kotone', 'utsuro'];
  function generique() {
    son.musique('debut'); musiqueScene = '__generique';
    ecran.classList.add('gen');
    sur.className = 'fl-sur gen';
    const credits = ['FIL DE LAME', 'Une série INSERT COIN', 'Histoire, dessin et réalisation : INSERT COIN', 'Musique : la gamme des lanternes', 'Mio · Genta · Shō', 'Ōbe · Les Neuf Nœuds', 'La Maison du Fil'];
    const decors = [['kasumizato', 'nuit'], ['brume', 'aube'], ['cascade', 'jour'], ['ville', 'nuit'], ['trame', 'nuit'], ['bobine', 'nuit']];
    let k = 0;
    const plan = () => {
      if (fini || plans[i]?.k !== 'generique') return;
      const [l, m] = decors[k % decors.length], h = HEROS[k % HEROS.length];
      fond.innerHTML = decor(l, m); decorCourant = '';
      cam.className = `fl-cam ${k % 2 ? 'pan' : 'lent'}`;
      if (k === 0) acteurs.innerHTML = '';
      else if (k % 3 === 2) { acteurs.innerHTML = pied('mio', 'elan', { place: 'choc-g', lame: true }) + pied(HEROS[(k + 5) % 8], PERSOS[HEROS[(k + 5) % 8]].pouvoirs ? 'griffe' : 'elan', { place: 'choc-d', lame: true, miroir: true }); eclair(); fx.lancer('encre', 'explosion', { n: 50 }); }
      else portrait(h, k % 2 ? 'determine' : 'sourire', { cadre: 'gros', place: k % 2 ? 'droite' : 'gauche', classe: 'glisse' });
      sur.innerHTML = k === 0 ? `<div class="fl-logo">FIL DE LAME<small>Chaque vie est un fil</small></div>` : `<div class="credit">${credits[k % credits.length]}</div>`;
      k++;
      setTimeout(plan, k === 1 ? 5200 : 3300);
    };
    plan();
  }
  function generiqueFin() {
    son.musique('fin'); musiqueScene = '__fin';
    const sc = ep.scenes[ep.scenes.length - 1];
    fond.innerHTML = decor(sc.lieu, 'crepuscule'); decorCourant = '';
    cam.classList.add('lent');
    const gens = [...new Set(plans.filter((p) => p.qui && typeof p.qui === 'string').map((p) => p.qui))].filter((c) => PERSOS[c] && !PERSOS[c].objet);
    acteurs.innerHTML = gens.slice(0, 3).map((c, k) => pied(c, 'debout', { place: `rang${k} marche` })).join('');
    sur.className = 'fl-sur gfin';
    sur.innerHTML = `<div class="defile">${gens.map((c) => `<p><small>${echap(nomDe(c))}</small>${echap(PERSOS[c].nom)}</p>`).join('')}
      <p><small>Une série</small>INSERT COIN</p>${suivant ? `<p class="fl-apercu"><small>Prochainement</small>${echap(suivant)}</p>` : '<p class="fl-apercu"><small>Fin</small>Merci d’avoir regardé</p>'}</div>`;
  }

  /* ---------------- La boucle ---------------- */
  function voixFinie() { return !voixP || voixP.fini(); }
  function boucle(maintenant) {
    if (fini) return;
    const dt = Math.min(0.1, (maintenant - avant) / 1000); avant = maintenant;
    if (!pause) {
      t += dt;
      const p = plans[i];
      // Le texte s'écrit (sur 55 % du plan, au plus 2,5 s).
      if (texteComplet) { const u = Math.min(1, t / Math.min(2.5, p.d * 0.55)); const nb = Math.floor(texteComplet.length * u); if (sousTxt.textContent.length !== nb) sousTxt.textContent = texteComplet.slice(0, nb); }
      if (p.k === 'charge' && Math.random() < dt * 8) fx.lancer(p.effet, 'aura', { n: 6, x: 0.5, y: 0.5 });
      if (t >= duree && voixFinie()) { if (i < plans.length - 1) { i++; entrer(); } else { quitter(true); return; } }
      majTemps();
    }
    fx.pas(pause ? 0 : dt);
    if (arene && c3d.classList.contains('on')) arene.pas(pause ? 0 : dt);
    raf = requestAnimationFrame(boucle);
  }

  /* ---------------- La navigation ---------------- */
  const prog = $('.fl-prog s'), temps = $('.fl-temps');
  function majTemps() { const ici = debuts[i] + Math.min(t, plans[i].d); prog.style.width = `${(100 * ici) / total}%`; temps.textContent = `${mmss(ici)} / ${mmss(total)}`; }
  function majNav() { $('[data-a="pause"]').textContent = pause ? '▶' : '⏸'; majTemps(); }
  function aller(k) { i = Math.max(0, Math.min(plans.length - 1, k)); voix?.couper?.(); entrer(); }
  function scene(sens) {
    const s = plans[i].s;
    if (sens > 0) { const k = plans.findIndex((p, j) => j > i && p.s > s); aller(k < 0 ? plans.length - 1 : k); }
    else { const deb = plans.findIndex((p) => p.s === s); const cible = i > deb + 1 ? deb : plans.findIndex((p) => p.s === Math.max(0, s - 1)); aller(Math.max(0, cible)); }
  }
  function quitter(auBout = false) {
    if (fini) return;
    fini = true; cancelAnimationFrame(raf); son.musique(null); voix?.couper?.();
    removeEventListener('keydown', clavier); el.remove();
    fin({ auBout, plan: i, total: plans.length });
  }
  function clavier(e) {
    if (e.key === 'Escape') quitter();
    else if (e.key === ' ') { e.preventDefault(); pause = !pause; majNav(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.shiftKey ? scene(1) : aller(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.shiftKey ? scene(-1) : aller(i - 1); }
  }
  addEventListener('keydown', clavier);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (b) { const a = b.dataset.a; if (a === 'quitter') quitter(); else if (a === 'pause') { pause = !pause; majNav(); } else scene(a === 'suiv' ? 1 : -1); return; }
    if (e.target.closest('.fl-prog')) {
      const r = $('.fl-prog').getBoundingClientRect(), cible = ((e.clientX - r.left) / r.width) * total;
      let k = debuts.findIndex((d, j) => d + plans[j].d > cible); aller(k < 0 ? plans.length - 1 : k); return;
    }
    if (e.target.closest('.fl-ecran')) {
      // Un clic : le texte entier, sinon le plan suivant.
      if (texteComplet && sousTxt.textContent.length < texteComplet.length) sousTxt.textContent = texteComplet;
      else if (plans[i].k !== 'generique' && plans[i].k !== 'generiqueFin') aller(i + 1);
    }
  });
  entrer();
  raf = requestAnimationFrame(boucle);
  return { arreter: () => quitter(), plans, total };
}

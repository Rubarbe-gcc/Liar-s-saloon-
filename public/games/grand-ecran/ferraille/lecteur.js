/**
 * FERRAILLE — le lecteur : il joue les plans du montage (shared/ferraille/montage.js) façon anime,
 * et les combats sur un ring en 3D (ring3d.js, le moteur de la boxe).
 * jouerEpisode(hote, { ep, suivant, depart, fin, progres }) → { arreter }.
 * Touches : ← → plan précédent/suivant, Maj + ← → scène, Espace pause, Échap quitter. Un clic : la suite.
 * Les classes d'écran sont celles de FIL DE LAME (fl-…, css/fildelame.css) ; le reste est dans css/ferraille.css.
 */

import { PERSOS, ROBOTS, LIEUX, nomDe, couleurDe } from '../../../shared/ferraille/monde.js';
import { montage, dureeTotale } from '../../../shared/ferraille/montage.js';
import { visage, CADRES } from '../fildelame/visage.js';
import { creerEffets } from '../fildelame/effets.js';
import { decor } from './decor.js';
import { robot } from './robots.js';
import * as son from './sons.js';
import * as voix from './voix.js';

const echap = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cl = (s) => String(s || '').split(/\s+/).filter(Boolean).map((t) => `x-${t}`).join(' ');
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function jouerEpisode(hote, { ep, suivant = null, depart = 0, fin = () => {}, progres = () => {} } = {}) {
  const plans = montage(ep);
  const total = dureeTotale(plans);
  const debuts = []; { let t = 0; for (const p of plans) { debuts.push(t); t += p.d; } }

  const el = document.createElement('div');
  el.className = 'fl-lect fe-lect';
  el.innerHTML = `<div class="fl-ecran">
      <div class="fl-cam"><div class="fl-fond"></div><div class="fe-3d"></div><div class="fl-acteurs"></div></div>
      <canvas class="fl-fx"></canvas><div class="fl-meteo"></div><div class="fl-sur"></div><div class="fl-flash"></div>
      <div class="fl-lieu"></div><div class="fe-hud"></div>
      <div class="fl-sous"><b></b><p></p></div>
    </div>
    <div class="fl-nav"><button class="fl-b" data-a="prec" title="Scène précédente (Maj + ←)">⏮</button><button class="fl-b" data-a="pause" title="Pause (Espace)">⏸</button><button class="fl-b" data-a="suiv" title="Scène suivante (Maj + →)">⏭</button>
      <div class="fl-prog"><s></s></div><span class="fl-temps"></span><button class="fl-b" data-a="quitter" title="Quitter (Échap)">✕</button></div>`;
  hote.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const ecran = $('.fl-ecran'), cam = $('.fl-cam'), fond = $('.fl-fond'), acteurs = $('.fl-acteurs'), sur = $('.fl-sur'), flash = $('.fl-flash');
  const sous = $('.fl-sous'), sousQui = $('.fl-sous b'), sousTxt = $('.fl-sous p'), meteo = $('.fl-meteo'), lieuEl = $('.fl-lieu'), hud = $('.fe-hud');
  const hote3d = $('.fe-3d');
  const fx = creerEffets($('.fl-fx'));
  const ctx = son.audio();
  voix.preparer()?.then(() => voix.prevoir(ctx, plans.filter((p) => p.k === 'ligne').slice(0, 40).map((p) => [p.qui, p.texte])));

  let i = Math.max(0, Math.min(plans.length - 1, depart)), t = 0, pause = false, raf = 0, avant = performance.now(), fini = false;
  let decorCourant = '', texteComplet = '', duree = 0, n = 0, voixFin = 0, musiqueScene = null;
  const lieuxVus = new Set(), cotes = new Map();
  let sceneCote = -1;

  /* ---------------- Le ring en 3D (chargé à la demande) ---------------- */
  let ring3d = null, arene = null, areneScene = -1, dernierPlan = -1;
  const charge3d = import('./ring3d.js').then((m) => { ring3d = m; }).catch(() => {});
  function preparerArene(p) {
    const sc = ep.scenes[p.s];
    if (!ring3d || !sc.combat) return null;
    // Même scène et plan suivant : le combat continue. Sinon, on reconstruit et on rejoue la scène jusqu'ici.
    if (arene && areneScene === p.s && dernierPlan === i - 1) return arene;
    if (arene) { arene.detruire(); arene = null; }
    try { arene = ring3d.creerArene(hote3d, sc, ep.id * 31 + p.s); } catch { arene = null; }
    if (!arene) return null;
    areneScene = p.s;
    arene.rattraper(plans.filter((q, j) => q.s === p.s && j < i));
    return arene;
  }
  function fermerArene() { if (arene) { arene.detruire(); arene = null; areneScene = -1; } }

  /* ---------------- Les briques d'image ---------------- */
  const sceneDe = (p) => ep.scenes[p.s] || ep.scenes[0];
  function poserDecor(p, sombre = false) {
    const sc = sceneDe(p), lieu = p.lieu || sc.lieu, moment = p.moment || sc.moment || 'jour';
    const cle = `${lieu}|${moment}`;
    if (cle !== decorCourant) { fond.innerHTML = decor(lieu, moment); decorCourant = cle; }
    fond.classList.toggle('sombre', sombre);
    meteo.className = `fl-meteo ${sc.meteo || ''}`;
  }
  function cote(cle, s) {
    if (s !== sceneCote) { cotes.clear(); sceneCote = s; }
    if (!cotes.has(cle)) cotes.set(cle, cotes.size % 2 === 0 ? 'gauche' : 'droite');
    return cotes.get(cle);
  }
  const svgVisage = (cle, ex, cadre = 'buste') => (ROBOTS[cle] ? robot(cle, ex, { id: `p${n}` }) : visage(cle, ex, { id: `p${n}`, perso: PERSOS[cle] })).replace(CADRES.buste, CADRES[cadre] || CADRES.buste);
  function portrait(cle, ex, { cadre = 'buste', place = 'gauche', classe = '' } = {}) {
    acteurs.innerHTML = `<div class="fl-portrait ${cl(place)} cadre-${cadre} ${cl(classe)}" style="--acc:${couleurDe(cle)}">${svgVisage(cle, ex, cadre)}</div>`;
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
  function grosTexte(txt, classe) { hud.innerHTML = `<div class="${classe}">${echap(txt)}</div>`; }

  /* ---------------- Entrer dans un plan ---------------- */
  function entrer() {
    const p = plans[i];
    n++; t = 0;
    fx.vider();
    cam.className = 'fl-cam'; ecran.className = 'fl-ecran'; acteurs.innerHTML = ''; sur.innerHTML = ''; sur.className = 'fl-sur'; hud.innerHTML = '';
    lieuEl.classList.remove('on');
    dire(null, '');
    duree = p.d; voixFin = 0;
    const sc = sceneDe(p);
    if (!['generique', 'generiqueFin'].includes(p.k)) {
      const voulue = sc.musique || null;
      if (voulue !== musiqueScene) { son.musique(voulue); musiqueScene = voulue; }
    }
    if (sc.souvenir || (p.opts || '').includes('souvenir')) ecran.classList.add('souvenir');
    voix.couper();
    if (p.k === 'ligne' && p.texte) {
      const ici = n;
      voixFin = -1;
      Promise.resolve(voix.dire(ctx, p.qui, p.texte)).then((d) => { if (ici === n) voixFin = d ? t + d + 0.35 : 0; });
    }
    // Le ring : visible pendant toute une scène de combat.
    const a = p.ring ? preparerArene(p) : null;
    if (!p.ring) fermerArene();
    ecran.classList.toggle('en3d', !!a);
    if (a) { a.entrer(p); fond.innerHTML = ''; decorCourant = ''; meteo.className = 'fl-meteo'; }
    else if (p.ring && ['jeu', 'coup', 'tapis', 'round', 'cloche', 'issue'].includes(p.k)) {
      // Sans 3D : les deux robots face à face, sur le décor.
      poserDecor(p, true);
      const [g, d] = sc.combat, ex = (c) => (p.k === 'tapis' && p.qui === c ? 'panne' : 'combat');
      acteurs.innerHTML = [g, d].map((c, k) => `<div class="fl-portrait ${k ? 'x-droite' : 'x-gauche'} cadre-buste" style="--acc:${couleurDe(c)}">${svgVisage(c, ex(c))}</div>`).join('');
      if (p.k === 'coup') { eclair(); tremble(); son.bruit('impact'); }
      if (p.k === 'tapis') { son.bruit('chute'); }
    }
    dernierPlan = i;
    switch (p.k) {
      case 'etabli': {
        if (!a) { poserDecor(p); cam.classList.add('pan'); }
        if (!lieuxVus.has(sc.lieu)) { lieuxVus.add(sc.lieu); lieuEl.textContent = LIEUX[sc.lieu] || ''; lieuEl.classList.add('on'); }
        break;
      }
      case 'ligne': {
        const o = p.opts, pensee = /^\(/.test(p.texte);
        if (!a) poserDecor(p, o.includes('ombre'));
        if (!p.qui) { if (!a) cam.classList.add('lent'); }
        else {
          const cadre = o.includes('yeux') ? 'yeux' : o.includes('gros') || p.ex === 'cri' ? 'gros' : 'buste';
          portrait(p.qui, p.ex, { cadre, place: a ? (cote(p.qui, p.s) === 'gauche' ? 'gauche' : 'droite') : cadre === 'buste' ? cote(p.qui, p.s) : 'centre', classe: `${pensee ? '' : 'parle'} ${a ? 'incruste' : ''}` });
          if (!a) cam.classList.add(cadre === 'buste' ? 'approche' : 'serre');
        }
        if (p.ex === 'choc') { eclair(); tremble(); son.bruit('flash'); }
        if (p.ex === 'cri' && !a) fx.vitesse('radial', `${couleurDe(p.qui)}cc`);
        dire(p.qui, pensee ? p.texte.replace(/^\(|\)$/g, '') : p.texte, { pensee, cri: p.ex === 'cri' });
        break;
      }
      case 'robot': {
        if (!a) poserDecor(p, true);
        portrait(p.qui, p.ex, { cadre: 'gros', place: 'centre', classe: a ? 'incruste' : '' });
        if (!a) cam.classList.add('serre');
        if (p.ex === 'eveil') { son.bruit('eveil'); setTimeout(() => { if (plans[i] === p) eclair(`${couleurDe(p.qui)}88`); }, 1200); }
        if (p.ex === 'panne') son.bruit('panne');
        break;
      }
      case 'round': grosTexte(`ROUND ${p.n}`, 'fe-round'); break;
      case 'cloche': grosTexte('DING !', 'fe-round'); break;
      case 'issue': grosTexte(p.comment === 'ko' ? 'K.-O. !' : 'DÉCISION DES JUGES', p.comment === 'ko' ? 'fe-ko' : 'fe-round'); break;
      case 'coup': if (p.ralenti) ecran.classList.add('fe-ralenti'); break;
      case 'titre': {
        if (p.noir) { ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = ''; } else poserDecor(p, true);
        sur.className = 'fl-sur titre'; sur.innerHTML = `<div>${echap(p.texte)}</div>`;
        break;
      }
      case 'eyecatch': {
        ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = '';
        const qui = p.n ? ['moineau', 'leo', 'nadia', 'gaspard'][ep.n % 4] : ['leo', 'nadia', 'moineau', 'gaspard'][ep.n % 4];
        sur.className = `fl-sur eyecatch fe-eyecatch e${p.n}`;
        sur.innerHTML = `<div class="ec-fond"></div><div class="ec-perso">${svgVisage(qui, ROBOTS[qui] ? 'combat' : p.n ? 'rire' : 'sourire', 'buste')}</div><b>FERRAILLE</b>`;
        son.bruit(p.n ? 'cloche' : 'impact');
        break;
      }
      case 'generique': generique(); break;
      case 'generiqueFin': generiqueFin(); break;
      case 'titreEp': {
        ecran.classList.add('noir'); fond.innerHTML = ''; decorCourant = '';
        sur.className = 'fl-sur titre-ep fe-titre-ep';
        sur.innerHTML = `<small>Épisode ${ep.n}</small><b>${echap(ep.titre)}</b><i></i>`;
        son.bruit('cloche');
        break;
      }
      default:
    }
    progres(i, plans.length);
    majNav();
  }

  /* ---------------- Ce qui arrive sur le ring ---------------- */
  function surRing(evs) {
    for (const ev of evs) {
      switch (ev.type) {
        case 'cloche': son.bruit('cloche'); break;
        case 'touche': son.bruit('impact'); if (ev.degats > 6 || ev.critique) { eclair('#ffffffaa'); tremble(); } break;
        case 'kd': son.bruit('chute'); son.bruit('foule'); grosTexte('AU TAPIS !', 'fe-ko'); break;
        case 'compte': son.bruit('tic'); grosTexte(String(ev.n), 'fe-compte'); break;
        case 'debout': son.bruit('foule'); hud.innerHTML = ''; break;
        default:
      }
    }
  }

  /* ---------------- Les génériques ---------------- */
  function generique() {
    son.musique('debut'); musiqueScene = '__generique';
    ecran.classList.add('gen');
    sur.className = 'fl-sur gen';
    const credits = ['FERRAILLE', 'Une série INSERT COIN', 'Histoire et réalisation : INSERT COIN', 'Combats : le moteur de CROCHET', 'Nadia · Léo · Gaspard', 'et le Moineau'];
    const decors = [['foire', 'nuit'], ['casse', 'crepuscule'], ['fosse', 'nuit'], ['garage', 'nuit'], ['palais', 'nuit'], ['toit', 'crepuscule'], ['quai', 'aube'], ['parking', 'nuit']];
    const visages = [['moineau', 'eveil'], ['leo', 'determine'], ['nadia', 'serieux'], ['obelisque', 'combat'], ['gaspard', 'sourire'], ['rouille', 'combat'], ['selma', 'sourire'], ['moineau', 'combat'], ['kessler', 'neutre'], ['calligraphe', 'combat']];
    let k = 0;
    const plan = () => {
      if (fini || plans[i]?.k !== 'generique') return;
      const [l, m] = decors[k % decors.length], [q, x] = visages[k % visages.length];
      fond.innerHTML = decor(l, m); decorCourant = '';
      cam.className = `fl-cam ${k % 2 ? 'pan' : 'lent'}`;
      if (k === 0) acteurs.innerHTML = '';
      else portrait(q, x, { cadre: 'gros', place: k % 2 ? 'droite' : 'gauche', classe: 'glisse' });
      if (k % 3 === 2) { eclair(); son.bruit('impact'); fx.vitesse('radial', '#ffd23faa'); }
      sur.innerHTML = k === 0 ? `<div class="fl-logo fe-logo">FERRAILLE<small>Le robot qui ne tombe pas</small></div>` : `<div class="credit">${credits[k % credits.length]}</div>`;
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
    const gens = [...new Set(plans.filter((p) => p.k === 'ligne' && p.qui).map((p) => p.qui))].filter((c) => PERSOS[c]);
    const robots = [...new Set(ep.scenes.flatMap((s) => s.combat || []))].filter((c) => ROBOTS[c]);
    acteurs.innerHTML = '';
    sur.className = 'fl-sur gfin';
    sur.innerHTML = `<div class="defile">${gens.map((c) => `<p><small>${echap(nomDe(c))}</small>${echap(PERSOS[c].nom)}</p>`).join('')}
      ${robots.map((c) => `<p><small>${echap(ROBOTS[c].modele)}</small>${echap(ROBOTS[c].nom)}</p>`).join('')}
      <p><small>Une série</small>INSERT COIN</p>${suivant ? `<p class="fl-apercu"><small>Prochainement</small>${echap(suivant)}</p>` : '<p class="fl-apercu"><small>Fin de la saison</small>Merci d’avoir regardé</p>'}</div>`;
  }

  /* ---------------- La boucle ---------------- */
  function boucle(maintenant) {
    if (fini) return;
    const dt = Math.min(0.1, (maintenant - avant) / 1000); avant = maintenant;
    const p = plans[i];
    if (!pause) {
      t += dt;
      if (texteComplet) { const u = Math.min(1, t / Math.min(2.5, p.d * 0.55)); const nb = Math.floor(texteComplet.length * u); if (sousTxt.textContent.length !== nb) sousTxt.textContent = texteComplet.slice(0, nb); }
      const voixOk = voixFin === 0 || (voixFin > 0 && t >= voixFin) || (voixFin === -1 && t > p.d + 1.5);
      if (t >= duree && voixOk) { if (i < plans.length - 1) { i++; entrer(); } else { quitter(true); return; } }
      majTemps();
    }
    if (arene && plans[i].ring) surRing(arene.pas(pause ? 0 : dt));
    fx.pas(pause ? 0 : dt);
    raf = requestAnimationFrame(boucle);
  }

  /* ---------------- La navigation ---------------- */
  const prog = $('.fl-prog s'), temps = $('.fl-temps');
  function majTemps() { const ici = debuts[i] + Math.min(t, plans[i].d); prog.style.width = `${(100 * ici) / total}%`; temps.textContent = `${mmss(ici)} / ${mmss(total)}`; }
  function majNav() { $('[data-a="pause"]').textContent = pause ? '▶' : '⏸'; majTemps(); }
  function aller(k) { i = Math.max(0, Math.min(plans.length - 1, k)); voix.couper(); entrer(); }
  function scene(sens) {
    const s = plans[i].s;
    if (sens > 0) { const k = plans.findIndex((p, j) => j > i && p.s > s); aller(k < 0 ? plans.length - 1 : k); }
    else { const deb = plans.findIndex((p) => p.s === s); const cible = i > deb + 1 ? deb : plans.findIndex((p) => p.s === Math.max(0, s - 1)); aller(Math.max(0, cible)); }
  }
  function quitter(auBout = false) {
    if (fini) return;
    fini = true; cancelAnimationFrame(raf); son.musique(null); voix.couper(); fermerArene();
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
      const k = debuts.findIndex((d, j) => d + plans[j].d > cible); aller(k < 0 ? plans.length - 1 : k); return;
    }
    if (e.target.closest('.fl-ecran')) {
      if (texteComplet && sousTxt.textContent.length < texteComplet.length) sousTxt.textContent = texteComplet;
      else if (plans[i].k !== 'generique' && plans[i].k !== 'generiqueFin') aller(i + 1);
    }
  });
  charge3d.then(() => { if (!fini && plans[i].ring && !arene) { const p = plans[i], a = preparerArene(p); if (a) { a.entrer(p); ecran.classList.add('en3d'); fond.innerHTML = ''; decorCourant = ''; if (!['ligne', 'robot'].includes(p.k)) acteurs.innerHTML = ''; } } });
  entrer();
  raf = requestAnimationFrame(boucle);
  return { arreter: () => quitter(), plans, total };
}

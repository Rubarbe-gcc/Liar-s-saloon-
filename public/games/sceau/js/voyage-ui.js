/**
 * SCEAU — les écrans du Voyage de Côme : la carte des cinq villes, chaque ville (combats, boutique,
 * grimoire, dojo, sac), la sauvegarde (`sceau.voyage`) et la fin des combats du Voyage.
 * Les règles et les chiffres sont dans shared/sceau/voyage.js ; main.js donne ses outils par initVoyage.
 */
import { SORCIER } from '../../../shared/sceau/sorciers.js';
import { SORTS_PERSO } from '../../../shared/sceau/sorts.js';
import { NIVEAUX } from '../../../shared/sceau/ia.js';
import { ARENES } from '../../../shared/sceau/arenes.js';
import * as V from '../../../shared/sceau/voyage.js';
import { creerApercu } from './apercu3d.js';

const CLE = 'sceau.voyage';
const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
const $ = (id) => document.getElementById(id);
let p = charger();
let D = null; // les outils de main.js
let villeVue = 1, onglet = 'combats', apercu = null, cineV = null;

function charger() { try { return V.profilValide(JSON.parse(localStorage.getItem(CLE) || 'null')); } catch { return V.nouveauProfil(); } }
function garder() { try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* ignore */ } V.definirHeros(p); }

/** main.js donne : aller, lancerCombat, arreterCombat, jouerScenes, portrait, conf, son, S, sonCine, bandeau. */
export function initVoyage(outils) { D = outils; V.definirHeros(p); }
export const profil = () => p;
/** Pour essayer (en local) : remplace le profil. */
export function regler(q) { p = V.profilValide({ ...p, ...q }); garder(); }

const pc = (x) => `${Math.round(Math.abs(x) * 100)} %`;
function bonusTexte(b) {
  const t = [];
  if (b.pv) t.push(`+${pc(b.pv)} de vie`);
  if (b.dg) t.push(`+${pc(b.dg)} de dégâts`);
  if (b.frappe) t.push(`+${pc(b.frappe)} à la frappe`);
  if (b.sorts) t.push(`+${pc(b.sorts)} aux sorts`);
  if (b.recu) t.push(`−${pc(b.recu)} de dégâts reçus`);
  if (b.vitesse) t.push(`+${pc(b.vitesse)} de vitesse`);
  if (b.rec) t.push(`sorts rechargés ${pc(b.rec)} plus vite`);
  if (b.dash) t.push(`+${b.dash} esquive`);
  return t.join(' · ');
}
const GENRES = { projectile: 'Projectile', rayon: 'Rayon instantané', mur: 'Mur', mine: 'Piège au sol', onde: 'Onde au sol (on la saute)', souffle: 'Souffle de près', bond: 'Bond', attire: 'Fil qui ramène l’autre', zone: 'Zone', garde: 'Garde (rend les coups)' };
function sortTexte(id) {
  const sp = SORTS_PERSO[id];
  if (!sp) return '';
  const dg = sp.charge ? `${sp.charge.dgMin}–${sp.charge.dgMax}` : sp.dg;
  return `${GENRES[sp.genre] || sp.genre}${sp.charge ? ', se charge' : ''}${sp.nombre > 1 ? ` ×${sp.nombre}` : ''}${dg ? ` · ${dg} dégâts` : ''}${sp.etourdi ? ' · sonne' : ''}${sp.lent ? ' · ralentit' : ''}`;
}

/* ------------------------------------------------------------------ */
/* Le héros (le panneau commun aux écrans)                              */
/* ------------------------------------------------------------------ */

function herosHTML() {
  const s = V.definirHeros(p);
  const niv = V.niveauDe(p.xp), bas = V.xpPour(niv), haut = V.xpPour(niv + 1);
  const part = niv >= V.NIV_MAX ? 100 : Math.round((100 * (p.xp - bas)) / (haut - bas));
  const sg = (x) => `${x >= 0 ? '+' : '−'}${pc(x)}`;
  return `<div class="vh-haut"><span class="vh-portrait">${D.portrait(s, 60)}</span>
    <span class="vh-txt"><b>${s.nom}</b><small>« ${s.surnom} » · niveau ${niv}${niv >= V.NIV_MAX ? ' (max)' : ''}</small><span class="vh-xp" title="${p.xp} expérience"><i style="width:${part}%"></i></span></span>
    <span class="vh-or" title="Pièces">🪙 ${p.or}</span></div>
    <div class="vh-stats">
      <span title="Vie">❤️ ${Math.round(100 * s.mult.pv)}</span>
      <span title="Frappe">👊 ${sg(s.mult.frappe - 1)}</span>
      <span title="Sorts">✨ ${sg(s.mult.sorts / 1.45 - 1)}</span>
      <span title="Dégâts reçus">🛡️ −${pc(1 - s.mult.recu)}</span>
      <span title="Vitesse">💨 ${sg(s.mult.vitesse - 1)}</span>
      <span title="Recharge des sorts">⏱️ −${pc(1 - s.mult.rec)}</span>
      <span title="Esquives">🌬️ ${2 + s.mult.dash}</span>
      <span title="Territoire">🌀 ${p.terr ? `Tableau ${ROM[p.terr]}` : 'fermé'}</span>
    </div>
    <div class="vh-sorts">${p.equipes.map((id) => (id ? `<span title="${SORTS_PERSO[id].nom}">${SORTS_PERSO[id].icone}</span>` : '<span class="vide">·</span>')).join('')}</div>`;
}

/* ------------------------------------------------------------------ */
/* La carte                                                             */
/* ------------------------------------------------------------------ */

export function ouvrirVoyage() {
  D.son.reveiller?.();
  if (!p.vus.a1) { ouvrirVille(1); return; }
  rendreCarte();
  D.aller('voyage');
}

function rendreCarte() {
  $('voyage-heros').innerHTML = herosHTML();
  const pages = Object.keys(p.gardiens).length;
  $('voyage-info').textContent = pages >= 5 ? 'Les cinq pages sont signées : tu es Maître des Sceaux. Les villes t’attendent toujours.' : `📖 ${pages} / 5 pages signées. Bats le Gardien de chaque ville pour ouvrir la suivante.`;
  const pts = V.VILLES.map((v) => `${v.x},${v.y}`).join(' ');
  $('voyage-carte').innerHTML = `<svg class="vc-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>` + V.VILLES.map((v) => {
    const ouverte = V.villeOuverte(p, v.n), faite = !!p.gardiens[v.n];
    return `<button class="vc-ville${ouverte ? '' : ' ferme'}${faite ? ' faite' : ''}${ouverte && !faite ? ' ici' : ''}" data-n="${v.n}" style="left:${v.x}%;top:${v.y}%;--c1:${v.couleur}"${ouverte ? '' : ' disabled'}>
      <span class="vc-pt">${faite ? '✓' : ouverte ? ROM[v.n] : '🔒'}</span><b>${ouverte ? v.nom : '???'}</b><small>${faite ? 'Page signée' : ouverte ? ARENES[v.arene].nom : `Ville ${ROM[v.n]}`}</small></button>`;
  }).join('');
}

/* ------------------------------------------------------------------ */
/* Une ville                                                            */
/* ------------------------------------------------------------------ */

function jouer(scenes, v, fini, titre = false) {
  D.son.ambiance?.(52, 0.03);
  cineV = D.jouerScenes(scenes, { titre: titre ? { petit: `Ville ${ROM[v.n]}`, grand: v.nom } : null, arene: v.arene, qualite: D.conf.qualite, sonner: D.sonCine, fini: () => { D.son.couperAmbiance?.(); fini(); } });
}

/** La cinématique du Voyage en cours (pour essayer). */
export const cineVoyage = () => cineV;
/** Quitter un combat du Voyage (menu pause) : retour à la ville. */
export function revenirVoyage() { montrerVille(); }

export function ouvrirVille(n, cine = true) {
  const v = V.VILLE[n];
  if (!v || !V.villeOuverte(p, n)) return;
  villeVue = n;
  if (cine && !p.vus['a' + n]) { p.vus['a' + n] = true; garder(); jouer(v.arrivee, v, () => montrerVille(), true); return; }
  montrerVille();
}

function montrerVille() {
  rendreVille();
  D.aller('ville');
  if (!apercu) apercu = creerApercu($('ville-apercu'));
  apercu.montrer(V.HEROS, false, true);
}

const ONGLETS = [['combats', '⚔️ Combats'], ['boutique', '🛍️ Boutique'], ['grimoire', '📖 Grimoire'], ['dojo', '🥋 Dojo'], ['sac', '🎒 Sac']];

function rendreVille() {
  const v = V.VILLE[villeVue];
  $('ville-titre').textContent = `${ROM[v.n]} · ${v.nom}`;
  $('ville-texte').textContent = v.texte;
  document.querySelector('#s-ville .page').style.setProperty('--c1', v.couleur);
  $('ville-heros').innerHTML = herosHTML();
  $('ville-onglets').innerHTML = ONGLETS.map(([k, t]) => `<button class="vo-onglet${k === onglet ? ' actif' : ''}" data-o="${k}">${t}</button>`).join('');
  $('ville-contenu').innerHTML = { combats, boutique, grimoire, dojo, sac }[onglet](v);
}

function carteCombat(v, k) {
  const g = k === 'gardien';
  const a = g ? v.gardien : v.combats[k];
  const s = SORCIER[a.id];
  const r = V.recompense(p, v.n, k);
  const fois = g ? (p.gardiens[v.n] ? 1 : 0) : p.combats[`${v.n}-${k}`] || 0;
  return `<button class="vcombat${g ? ' gardien' : ''}${fois ? ' fait' : ''}" data-k="${k}" style="--c1:${s.couleurs.accent}">${D.portrait(s, 48)}
    <span class="vc-txt"><b>${g ? '👑 ' : ''}${s.nom}</b><small>${g ? `Gardien de ${v.nom}` : `« ${s.surnom} »`} · ordinateur ${NIVEAUX[a.niveau].nom.toLowerCase()}${a.victoires === 2 ? ' · 2 manches gagnantes' : ''}</small></span>
    <span class="vc-gain">🪙 ${r.or}<br>⭐ ${r.xp}${fois ? '<br>✓' : ''}</span></button>`;
}

function combats(v) {
  return `<p class="v-aide">Gagne de l’or et de l’expérience. Un combat déjà gagné rapporte moins.</p>
    <div class="vcombats">${v.combats.map((a, k) => carteCombat(v, k)).join('')}${carteCombat(v, 'gardien')}</div>
    <button class="btn v-revoir" data-revoir="a">🎬 Revoir l’arrivée</button>${p.gardiens[v.n] ? '<button class="btn v-revoir" data-revoir="g">🎬 Revoir la victoire sur le Gardien</button>' : ''}`;
}

function carteObjet(o, prix = true) {
  const a = p.objets.includes(o.id), porte = p.porte[o.emp] === o.id;
  const action = a ? `<button class="btn${porte ? ' porte' : ''}" data-porter="${o.id}">${porte ? '✓ Porté' : 'Porter'}</button>`
    : prix ? `<button class="btn or" data-acheter="${o.id}"${p.or < o.prix ? ' disabled' : ''}>🪙 ${o.prix}</button>` : '';
  return `<div class="vobjet${a ? ' a' : ''}${porte ? ' porte' : ''}"><span class="vo-emp">${V.EMPLACEMENTS[o.emp]}</span><b>${o.nom}</b><small>${bonusTexte(o.bonus)}</small>${action}</div>`;
}

function boutique(v) {
  return `<p class="v-aide">L’équipement se voit sur Côme. Un seul objet par emplacement : le dernier acheté est porté.</p>
    <div class="vobjets">${V.OBJETS.filter((o) => o.ville === v.n).map((o) => carteObjet(o)).join('')}</div>`;
}

function grimoire(v) {
  const ici = V.SORTS_HEROS.filter((s) => s.ville === v.n);
  const ventes = ici.map((s) => {
    const sp = SORTS_PERSO[s.id], a = p.sorts.includes(s.id);
    return `<div class="vobjet${a ? ' a' : ''}"><span class="vo-emp">${sp.icone} Sort</span><b>${sp.nom}</b><small>${sortTexte(s.id)}</small>${a ? '<span class="vo-ok">✓ Appris</span>' : `<button class="btn or" data-acheter="${s.id}"${p.or < s.prix ? ' disabled' : ''}>🪙 ${s.prix}</button>`}</div>`;
  }).join('');
  const options = (i) => `<option value="">— vide —</option>${p.sorts.map((id) => `<option value="${id}"${p.equipes[i] === id ? ' selected' : ''}>${SORTS_PERSO[id].icone} ${SORTS_PERSO[id].nom}</option>`).join('')}`;
  return `<p class="v-aide">Quatre sorts sur toi au plus (touches Sort 1 à 4). Tous ceux que tu as appris restent dans le grimoire.</p>
    <div class="vemplacements">${[0, 1, 2, 3].map((i) => `<label>Sort ${i + 1}<select data-slot="${i}">${options(i)}</select><small>${p.equipes[i] ? sortTexte(p.equipes[i]) : ''}</small></label>`).join('')}</div>
    <h3 class="v-sous">À vendre à ${v.nom}</h3><div class="vobjets">${ventes}</div>`;
}

function dojo(v) {
  return `<p class="v-aide">Les pouvoirs ne s’achètent pas : ils se gagnent ici, en réussissant une épreuve.</p>
    <div class="vepreuves">${V.EPREUVES.filter((e) => e.ville === v.n).map((e) => {
    const fait = !!p.epreuves[e.id], ouverte = V.epreuveOuverte(p, e);
    const adv = SORCIER[e.adv];
    return `<div class="vepreuve${fait ? ' fait' : ''}"><b>${fait ? '✓ ' : ''}${e.nom}</b><p>${e.but}</p>
      <small>Contre ${adv.nom.split(' ')[0]} · Récompense : <b>${e.pouvoir.nom}</b> (${e.pouvoir.texte})</small>
      ${ouverte ? `<button class="btn violet" data-epreuve="${e.id}">${fait ? 'Recommencer' : 'Tenter l’épreuve'}</button>` : `<button class="btn" disabled>🔒 Il te faut le Tableau ${ROM[e.besoin]}</button>`}</div>`;
  }).join('')}</div>`;
}

function sac() {
  const pouvoirs = V.EPREUVES.filter((e) => p.epreuves[e.id]).map((e) => `<li><b>${e.pouvoir.nom}</b> · ${e.pouvoir.texte}</li>`).join('');
  return `<p class="v-aide">Tout ce que tu as acheté, ville après ville. Touche un objet pour le porter ou l’enlever.</p>
    ${Object.keys(V.EMPLACEMENTS).map((emp) => {
    const a = V.OBJETS.filter((o) => o.emp === emp && p.objets.includes(o.id));
    return `<h3 class="v-sous">${V.EMPLACEMENTS[emp]}</h3><div class="vobjets">${a.length ? a.map((o) => carteObjet(o, false)).join('') : '<p class="v-vide">Rien pour l’instant.</p>'}</div>`;
  }).join('')}
    <h3 class="v-sous">🥋 Pouvoirs</h3>${pouvoirs ? `<ul class="vpouvoirs">${pouvoirs}</ul>` : '<p class="v-vide">Aucun : va au dojo.</p>'}
    <h3 class="v-sous">🌀 Territoire : Le Grand Tableau</h3><p class="v-vide">${SORCIER[V.HEROS].territoire.effet}</p>`;
}

/* ------------------------------------------------------------------ */
/* Les combats                                                          */
/* ------------------------------------------------------------------ */

function lancerVille(n, k) {
  V.definirHeros(p);
  D.lancerCombat({ ...V.combatVille(n, k), voyage: { n, k } });
}

function lancerEpreuve(id) {
  const e = V.EPREUVE[id];
  V.definirHeros(p, Math.max(p.terr, e.terr || 0));
  D.lancerCombat({ ...V.combatEpreuve(e), voyage: { epreuve: id }, but: e.but });
}

/** Les événements d'une image : on compte ce qui compte pour l'épreuve ; but atteint → le combat s'arrête, gagné. */
export function voyageEvs(P, evs) {
  const id = P.o.voyage?.epreuve;
  if (!id || P.epreuveOk) return;
  const e = V.EPREUVE[id], m = P.m, t = e.test;
  for (const ev of evs) if (V.evCompte(e, ev)) P.compte = (P.compte || 0) + 1;
  if (t.ev || t.stat) {
    const n = t.ev ? P.compte || 0 : m.c[0].stats[t.stat] || 0;
    if (n !== P.dernierCompte) { P.dernierCompte = n; $('but').textContent = `${e.but} · ${Math.min(n, t.n)} / ${t.n}`; }
  }
  if (m.phase !== 'fin' && (t.ev || t.stat) && V.butAtteint(e, m, P.compte || 0)) {
    P.epreuveOk = true;
    m.phase = 'fin'; m.gagnant = 0; m.resultat = { gagnant: 0, temps: m.chrono, victoires: [...m.victoires] };
    D.bandeau('ÉPREUVE RÉUSSIE', e.pouvoir.nom, '#ffd27a', 'nom');
    D.S.felure?.();
  }
}

/** L'écran de fin d'un combat du Voyage (dans finDuCombat de main.js). */
export function voyageFin(P0, gagne, { titre, sous, bouton, chemin }) {
  const o = P0.o.voyage, m = P0.m;
  const retourVille = () => { D.arreterCombat(); montrerVille(); };
  if (o.epreuve) {
    const e = V.EPREUVE[o.epreuve];
    const ok = P0.epreuveOk || V.butAtteint(e, m, P0.compte || 0, true);
    titre.style.setProperty('--c1', '#ffd27a');
    if (ok) {
      const neuf = !p.epreuves[e.id];
      const avant = p.terr;
      p = V.reussir(p, e.id); garder();
      titre.textContent = 'Épreuve réussie !';
      sous.textContent = neuf ? `Nouveau pouvoir : ${e.pouvoir.nom} · ${e.pouvoir.texte}` : `${e.nom} : toujours réussie.`;
      if (p.terr > avant) chemin.innerHTML = `<p class="tenue-gagnee">🌀 <b>Le Grand Tableau</b>, niveau ${ROM[p.terr]} : ${SORCIER[V.HEROS].territoire.effet}</p>`;
      bouton('Retour au dojo', 'violet', retourVille);
    } else {
      titre.textContent = 'Épreuve ratée';
      sous.textContent = e.but;
      bouton('Réessayer', 'violet', () => lancerEpreuve(e.id));
      bouton('Retour au dojo', '', retourVille);
    }
    return;
  }
  const { n, k } = o, v = V.VILLE[n];
  if (gagne) {
    const premiere = k === 'gardien' && !p.gardiens[n];
    const r = V.gagner(p, n, k);
    p = r.p; garder();
    titre.textContent = k === 'gardien' ? `${v.nom} : la page est signée !` : 'Victoire !';
    sous.textContent = `+${r.or} pièces · +${r.xp} expérience${r.niveau ? ` · NIVEAU ${r.niveau} !` : ''}${r.ville ? ` · Nouvelle ville : ${V.VILLE[r.ville].nom}` : ''}`;
    if (premiere) {
      bouton('La suite', 'violet', () => { D.arreterCombat(); jouer(v.apres, v, () => { if (n === 5) { rendreCarte(); D.aller('voyage'); } else ouvrirVille(n + 1); }); });
    } else {
      bouton('Retour à la ville', 'violet', retourVille);
      bouton('Rejouer', '', () => lancerVille(n, k));
    }
  } else {
    titre.textContent = 'Défaite';
    sous.textContent = 'Rien n’est perdu : achète de l’équipement, gagne des niveaux sur les autres combats, passe au dojo, puis reviens.';
    bouton('Réessayer', 'violet', () => lancerVille(n, k));
    bouton('Retour à la ville', '', retourVille);
  }
}

/* ------------------------------------------------------------------ */
/* Les clics                                                            */
/* ------------------------------------------------------------------ */

export function brancherVoyage() {
  $('voyage-retour').addEventListener('click', () => D.aller('menu'));
  $('ville-retour').addEventListener('click', () => { rendreCarte(); D.aller('voyage'); });
  $('voyage-carte').addEventListener('click', (e) => { const b = e.target.closest('.vc-ville'); if (b && !b.disabled) { D.S.bip(); ouvrirVille(+b.dataset.n); } });
  $('ville-onglets').addEventListener('click', (e) => { const b = e.target.closest('.vo-onglet'); if (b) { D.S.bip(); onglet = b.dataset.o; rendreVille(); } });
  $('ville-contenu').addEventListener('click', (e) => {
    const c = e.target.closest('.vcombat');
    if (c) { D.S.bip(); lancerVille(villeVue, c.dataset.k === 'gardien' ? 'gardien' : +c.dataset.k); return; }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const v = V.VILLE[villeVue];
    if (b.dataset.acheter) {
      const r = V.acheter(p, b.dataset.acheter);
      if (r.ok) { p = r.p; garder(); D.S.eveil?.(); apercu?.montrer(V.HEROS, false, true); } else D.S.bip();
      rendreVille();
    } else if (b.dataset.porter) { p = V.porter(p, b.dataset.porter); garder(); D.S.bip(); apercu?.montrer(V.HEROS, false, true); rendreVille(); }
    else if (b.dataset.epreuve) { D.S.bip(); lancerEpreuve(b.dataset.epreuve); }
    else if (b.dataset.revoir === 'a') jouer(v.arrivee, v, () => montrerVille(), true);
    else if (b.dataset.revoir === 'g') jouer(v.apres, v, () => montrerVille());
  });
  $('ville-contenu').addEventListener('change', (e) => {
    const s = e.target.closest('select[data-slot]');
    if (!s) return;
    p = V.equiperSort(p, +s.dataset.slot, s.value || null); garder();
    rendreVille();
  });
}

/**
 * PETIT PONT — la Carrière, côté affichage : le club, le calendrier, le
 * classement, la Coupe, l'effectif (l'entraînement), le mercato (bilan,
 * offres, transferts) et le palmarès.
 *
 * Les règles sont dans shared/foot/carriere.js ; ici on ne fait que les
 * montrer et lancer les matchs (main.js prête ce qu'il sait faire).
 */

import { EQUIPE, POSTES } from '../../../../shared/foot/equipes.js';
import { NIVEAUX } from '../../../../shared/foot/ia.js';
import * as C from '../../../../shared/foot/carriere.js';
import { ecussonSVG } from '../../commun/ecusson.js';

const CLE = 'petitpont.carriere';
const rang = (n) => (n === 1 ? '1er' : `${n}e`);
const NOMS_POSTES = { G: 'Gardien', D: 'Défenseur', M: 'Milieu', A: 'Attaquant' };
const NOMS_NOTES = { vitesse: 'Vitesse', tir: 'Tir', passe: 'Passe', defense: 'Défense', gardien: 'Gardien' };
const argent = (k) => (Math.abs(k) >= 1000 ? `${(k / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} M€` : `${k} k€`);
const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);

export function creerEcransCarriere(ctx) {
  const { $, aller, son, conf, ouvrirEquipes, lancerMatch, montrerStats } = ctx;
  let c = null;
  let vue = 'club';
  let poste = 4;
  let message = '';

  try { c = C.restaurer(JSON.parse(localStorage.getItem(CLE) || 'null')); } catch { c = null; }
  const garder = () => { try { if (c) localStorage.setItem(CLE, JSON.stringify(c)); else localStorage.removeItem(CLE); } catch { /* ignore */ } };
  const nom = (id) => EQUIPE[id]?.court || id;

  function info() {
    const el = $('carriere-info');
    if (!el) return;
    el.textContent = c ? `En cours : ${C.monClub(c).court}, saison ${c.annee}-${c.annee + 1}` : 'Entraîne un club, saison après saison';
  }

  function ouvrir() {
    if (c) { vue = c.phase === 'mercato' ? 'mercato' : 'club'; rendre(); aller('carriere'); return; }
    ouvrirEquipes('carriere', () => {
      c = C.creerCarriere({ moi: conf.moi, graine: Math.floor(Math.random() * 2 ** 31), niveau: conf.niveau, minutes: conf.minutes, format: conf.format || 'simple', stade: conf.stade });
      garder();
      vue = 'club';
      message = `Bienvenue à ${C.monClub(c).court} ! La direction attend : ${C.texteObjectif(c.objectif).toLowerCase()}.`;
      rendre();
      aller('carriere');
    });
  }

  /* ---------------- La tête : le club, l'argent, la confiance ---------------- */

  function htmlTete() {
    const cl = C.monClub(c);
    const r = c.phase === 'saison' && c.journee ? C.monRang(c) : null;
    const jauge = c.confiance;
    const couleur = jauge >= 60 ? 'var(--citron)' : jauge >= 35 ? 'var(--jaune)' : 'var(--rouge)';
    return `<div class="car-tete" style="--c1:${cl.maillot.fond}">
      ${ecussonSVG(cl, 64)}
      <div class="car-nom"><b>${cl.nom}</b><small>Saison ${c.annee}-${c.annee + 1} · force ${C.force(cl)} · ${NIVEAUX[c.niveau]?.nom || ''}</small></div>
      <div class="car-chiffres">
        <div><small>Budget</small><b>${argent(c.budget)}</b></div>
        <div><small>Objectif</small><b>${C.texteObjectif(c.objectif)}</b></div>
        <div><small>Classement</small><b>${r ? rang(r) : '—'}</b></div>
        <div class="car-confiance"><small>Confiance de la direction</small><span class="jauge"><i style="width:${jauge}%;background:${couleur}"></i></span></div>
      </div>
    </div>${message ? `<p class="car-message">${message}</p>` : ''}`;
  }

  /* ---------------- Les onglets ---------------- */

  function htmlClub() {
    const m = C.matchDuJoueur(c);
    const prochain = m ? `<div class="car-carte car-prochain"><h3>Prochain match</h3><p class="titre">${m.titre}${m.finale ? ' · 🏆' : ''}</p>
      <div class="affiche">${ecussonSVG(EQUIPE[c.moi], 48)}<span>${m.domicile ? 'à domicile' : 'à l’extérieur'}<b>contre</b></span>${ecussonSVG(EQUIPE[m.adv], 48)}</div>
      <p><b>${EQUIPE[m.adv].nom}</b> · force ${C.force(c.clubs[m.adv])}${c.journee ? ` · ${rang(C.classement(c).find((x) => x.id === m.adv).rang)} au classement` : ''}</p></div>` : '';
    const derniers = c.mesMatchs.slice(-6).reverse().map((x) => `<div class="car-res ${x.issue}"><span>${x.titre}</span><b>${x.score[0]} - ${x.score[1]}${x.tab ? ` <small>(${x.tab[0]}-${x.tab[1]} tab)</small>` : ''}</b><span>${x.domicile ? 'contre' : 'à'} ${nom(x.adv)}</span><small>+${argent(x.gain)}</small></div>`).join('');
    return `<div class="car-grille">${prochain}
      <div class="car-carte"><h3>Derniers résultats</h3>${derniers || '<p class="doux">Pas encore de match.</p>'}</div>
      <div class="car-carte"><h3>Le journal</h3>${c.journal.slice(0, 8).map((t) => `<p>${esc(t)}</p>`).join('')}</div></div>`;
  }

  function htmlClassement() {
    const l = C.classement(c);
    return `<div class="poule toi car-classement"><h4>Championnat · journée ${c.journee}/${C.nbJournees(c)}</h4><table><thead><tr><th></th><th></th><th>J</th><th>V</th><th>N</th><th>D</th><th>+/-</th><th>Pts</th></tr></thead><tbody>
      ${l.map((x) => `<tr class="${x.id === c.moi ? 'toi' : ''}${x.rang === 1 ? ' qualifie' : ''}${x.rang === c.objectif ? ' objectif' : ''}"><td>${x.rang}</td><td class="club"><span>${ecussonSVG(EQUIPE[x.id], 20)}<b>${nom(x.id)}</b></span></td><td>${x.j}</td><td>${x.v}</td><td>${x.n}</td><td>${x.d}</td><td>${x.diff > 0 ? '+' : ''}${x.diff}</td><td class="pts">${x.pts}</td></tr>`).join('')}
      </tbody></table><p class="doux">Le trait jaune : la place demandée par la direction.</p></div>`;
  }

  function htmlCoupe() {
    const ligne = (id, score, perd) => (id ? `<div class="ligne${perd ? ' perd' : ''}${id === c.moi ? ' toi' : ''}">${ecussonSVG(EQUIPE[id], 18)}<span>${nom(id)}</span><b>${score ?? ''}</b></div>` : '<div class="ligne"><span></span><span>?</span><b></b></div>');
    const cols = C.TOURS_COUPE.map((t, k) => {
      const tour = c.coupe.tours[k];
      const n = 8 >> k;
      const rs = tour || Array.from({ length: n }, () => null);
      return `<div class="tour"><h4>${t}</h4>${rs.map((r) => (r ? `<div class="rencontre${r.a === c.moi || r.b === c.moi ? ' joueur' : ''}">${ligne(r.a, r.score ? r.score[0] + (r.tab ? ` (${r.tab[0]})` : '') : '', r.v && r.v !== r.a)}${ligne(r.b, r.score ? r.score[1] + (r.tab ? ` (${r.tab[1]})` : '') : '', r.v && r.v !== r.b)}</div>` : `<div class="rencontre">${ligne(null)}${ligne(null)}</div>`)).join('')}</div>`;
    }).join('');
    const apres = C.COUPE_APRES[c.format] || C.COUPE_APRES.simple;
    return `<p class="consigne">${C.parcoursCoupe(c)} · les tours se jouent après les journées ${apres.join(', ')}.${c.coupe.vainqueur ? ` Vainqueur : <b>${nom(c.coupe.vainqueur)}</b>.` : ''}</p><div class="tableau car-coupe">${cols}</div>`;
  }

  function htmlEffectif() {
    const cl = C.monClub(c);
    const lignes = cl.joueurs.map((p, i) => {
      const pst = POSTES[i];
      const notes = Object.keys(NOMS_NOTES).filter((k) => k !== 'gardien' || i === 0).map((k) => {
        const v = C.peutEntrainer(c, i, k);
        const prix = C.prixEntrainement(p.notes[k]);
        return `<button class="car-note" data-entr="${i}:${k}" ${v.ok ? '' : 'disabled'} title="${v.ok ? `Entraîner : +2 pour ${argent(prix)}` : v.raison}"><small>${NOMS_NOTES[k]}</small><b>${p.notes[k]}</b><i>+2 · ${argent(prix)}</i></button>`;
      }).join('');
      return `<div class="car-joueur"><div class="id"><span class="num">${p.numero}</span><span><b>${esc(p.nom)}</b><small>${NOMS_POSTES[pst]} · ${p.age} ans${p.vedette ? ' · ⭐ vedette' : ''}${p.pot > 0 && p.age <= 25 ? ' · 🌱 progresse' : ''}${p.age >= 32 ? ' · 🕰️ fin de carrière' : ''}</small></span><span class="note">${C.noteJoueur(p, i)}</span></div>
        <div class="notes">${notes}</div><small class="doux">Entraîné ${c.entr[i] || 0}/${C.ENTRAINEMENTS_MAX} cette saison · valeur ${argent(C.valeur(p, i))}</small></div>`;
    }).join('');
    return `<p class="consigne">Touche une note pour l’entraîner (+2). Chaque joueur peut s’entraîner deux fois par saison. Les jeunes 🌱 progressent seuls d’une saison à l’autre ; après 30 ans, les notes baissent.</p><div class="car-effectif">${lignes}</div>`;
  }

  function htmlMercato() {
    const b = c.bilan;
    let h = '';
    if (b) {
      h += `<div class="car-carte car-bilan ${b.renvoye ? 'renvoye' : b.atteint ? 'reussi' : 'rate'}"><h3>Bilan de la saison ${b.annee}-${b.annee + 1}</h3>
        <p class="gros">${b.titres.length ? `🏆 ${b.titres.join(' et ')} !` : `${rang(b.rang)} du championnat`}</p>
        <p>Objectif : ${C.texteObjectif(b.objectif).toLowerCase()} → <b>${b.atteint ? 'réussi ✅' : 'raté ❌'}</b></p>
        <p>Coupe : ${b.coupe} · champion : ${nom(b.champion)} · Coupe : ${nom(b.vainqueurCoupe)}</p>
        <p>Prime de classement : +${argent(b.prime)} · confiance ${b.confiance[0]} → <b>${b.confiance[1]}</b></p>
        ${b.retraites.length ? `<p>Retraites : ${b.retraites.map((x) => `${esc(x.nom)} (${x.age} ans), remplacé par le jeune ${esc(x.remplace)}`).join(' ; ')}</p>` : ''}
        ${b.progres.length ? `<p>Un an de plus : ${b.progres.map((x) => `${esc(x.nom)} ${x.avant} → <b class="${x.apres > x.avant ? 'monte' : 'baisse'}">${x.apres}</b>`).join(' · ')}</p>` : ''}
        ${b.renvoye ? '<p class="gros">La direction te remercie… Choisis un nouveau club.</p>' : ''}</div>`;
    }
    if (c.offres.length) {
      h += `<div class="car-carte"><h3>${b?.renvoye ? 'Les clubs qui te veulent' : 'Des clubs te font une offre'}</h3><div class="car-offres">${c.offres.map((id) => {
        const x = c.clubs[id];
        return `<button class="btn car-offre" data-signer="${id}">${ecussonSVG(x, 40)}<span><b>${x.nom}</b><small>force ${C.force(x)} · ${C.texteObjectif(C.objectifDe(c, id)).toLowerCase()}</small></span></button>`;
      }).join('')}</div>${b?.renvoye ? '' : '<p class="doux">Ou reste où tu es : tes offres partent quand la saison commence.</p>'}</div>`;
    }
    if (!b?.renvoye) {
      const liste = C.marche(c, poste).slice(0, 8);
      const moi = C.monClub(c).joueurs[poste];
      h += `<div class="car-carte"><h3>Le mercato · ${c.transferts}/${C.TRANSFERTS_MAX} transferts</h3>
        <p class="doux">Le joueur recruté prend la place du tien au même poste ; le tien part dans son club (sa valeur paie la moitié de l’échange).</p>
        <div class="segments">${POSTES.map((p, i) => `<button data-poste="${i}" class="${i === poste ? 'oui' : ''}">${p}${i === 2 ? '1' : i === 3 ? '2' : ''}</button>`).join('')}</div>
        <p>Chez toi : <b>${esc(moi.nom)}</b>, ${moi.age} ans, note ${C.noteJoueur(moi, poste)}</p>
        <div class="car-marche">${liste.map((o) => `<div class="car-cible">${ecussonSVG(EQUIPE[o.club], 26)}<span><b>${esc(o.p.nom)}</b><small>${nom(o.club)} · ${o.p.age} ans</small></span><span class="note">${o.note}</span>
          <button class="btn fin ${c.budget >= o.prix && c.transferts < C.TRANSFERTS_MAX ? 'vert' : ''}" data-recruter="${o.club}" ${c.budget >= o.prix && c.transferts < C.TRANSFERTS_MAX ? '' : 'disabled'}>${argent(o.prix)}</button></div>`).join('')}</div></div>`;
    }
    return `<div class="car-grille">${h}</div>`;
  }

  function htmlPalmares() {
    const t = c.palmares.length ? c.palmares.map((p) => `<p>🏆 ${p.titre} ${p.annee}-${p.annee + 1} avec ${nom(p.club)}</p>`).join('') : '<p class="doux">Pas encore de trophée.</p>';
    const hist = c.histoire.slice().reverse().map((x) => `<tr class="${x.rang <= x.objectif ? 'qualifie' : ''}"><td>${x.annee}-${x.annee + 1}</td><td class="club"><span>${ecussonSVG(EQUIPE[x.club], 18)}<b>${nom(x.club)}</b></span></td><td>${rang(x.rang)}</td><td>${x.objectif}</td><td>${x.coupe}</td><td>${nom(x.champion)}</td></tr>`).join('');
    return `<div class="car-grille"><div class="car-carte"><h3>Palmarès</h3>${t}<p class="doux">Réputation : ${c.reputation}/100</p></div>
      <div class="poule"><h4>Les saisons</h4><table><thead><tr><th>Saison</th><th>Club</th><th>Place</th><th>Obj.</th><th>Coupe</th><th>Champion</th></tr></thead><tbody>${hist || '<tr><td colspan="6">La première saison est en cours.</td></tr>'}</tbody></table></div></div>`;
  }

  /* ---------------- Tout l'écran ---------------- */

  function rendre() {
    if (!c) return;
    $('carriere-tete').innerHTML = htmlTete();
    const onglets = [['club', 'Le club'], ['classement', 'Classement'], ['coupe', 'La Coupe'], ['effectif', 'Effectif'], ...(c.phase === 'mercato' ? [['mercato', 'Mercato']] : []), ['palmares', 'Palmarès']];
    if (!onglets.some(([k]) => k === vue)) vue = 'club';
    $('carriere-onglets').innerHTML = onglets.map(([k, t]) => `<button data-vue="${k}" class="${vue === k ? 'oui' : ''}">${t}</button>`).join('');
    $('carriere-corps').innerHTML = { club: htmlClub, classement: htmlClassement, coupe: htmlCoupe, effectif: htmlEffectif, mercato: htmlMercato, palmares: htmlPalmares }[vue]();
    const act = $('carriere-actions');
    act.innerHTML = '';
    const bouton = (txt, cls, f) => { const el = document.createElement('button'); el.className = `btn ${cls}`; el.innerHTML = txt; el.addEventListener('click', f); act.appendChild(el); };
    const m = C.matchDuJoueur(c);
    if (m) {
      bouton(`<b>Jouer le match</b><small>${m.titre} · ${nom(m.adv)}</small>`, 'vert grand', jouer);
      bouton('<b>Simuler</b><small>Le résultat tout de suite</small>', 'bleu', simuler);
    }
    if (c.phase === 'mercato') {
      if (c.bilan?.renvoye) bouton('<b>Choisis un club</b><small>dans l’onglet Mercato</small>', '', () => { vue = 'mercato'; rendre(); });
      else bouton(`<b>Saison ${c.annee + 1}-${c.annee + 2}</b><small>C’est reparti</small>`, 'vert grand', () => {
        C.saisonSuivante(c); garder(); son.bip(); vue = 'club';
        message = `Nouvelle saison ! Objectif : ${C.texteObjectif(c.objectif).toLowerCase()}. La direction verse la dotation.`;
        rendre();
      });
    }
    bouton('<b>Statistiques</b>', 'fin', () => montrerStats(c.stats, c.moi, () => { rendre(); aller('carriere'); }));
    bouton('Abandonner la carrière', 'fin', () => { if (confirm('Abandonner cette carrière ? Tout sera perdu.')) { c = null; garder(); info(); aller('menu'); } });
    info();
  }

  /* ---------------- Les matchs ---------------- */

  function apresResultat(r, score) {
    const fini = c.phase === 'mercato';
    const issue = r.gagne ? 'Victoire' : r.nul ? 'Match nul' : 'Défaite';
    message = `${issue} ${score[0]}-${score[1]} (+${argent(r.gain)}).${fini ? ' La saison est finie : voici le bilan.' : ''}`;
    if (fini) vue = 'mercato';
    garder();
  }

  function simuler() {
    const avant = c.mesMatchs.length;
    const r = C.simulerMonMatch(c);
    if (!r) return;
    son.bip();
    apresResultat(r, c.mesMatchs[avant].score);
    rendre();
  }

  function jouer() {
    const m = C.matchDuJoueur(c);
    if (!m) return;
    const noter = (res) => {
      const r = C.enregistrer(c, { score: res.score, tab: res.tab || null, vainqueur: res.vainqueur, resume: res.resume });
      apresResultat(r, res.score);
      return r;
    };
    lancerMatch({
      equipes: [c.moi, m.adv], controles: ['humain', 'ia'], niveaux: [1, c.niveau], minutes: c.minutes, stade: m.stade, mode: 'carriere', tab: m.tab, finale: m.finale,
      apres: (res, bouton) => {
        noter(res);
        $('fin-attente').textContent = message;
        bouton(c.phase === 'mercato' ? 'Le bilan de la saison' : 'Continuer', 'vert grand', () => { rendre(); aller('carriere'); });
        bouton('Menu', '', () => { info(); aller('menu'); });
      },
      // Abandonner un match : perdu 3-0.
      abandon: () => { noter({ score: [0, 3], tab: null, vainqueur: 1 }); rendre(); aller('carriere'); },
    });
  }

  /* ---------------- Les clics ---------------- */

  $('carriere-retour').addEventListener('click', () => { info(); aller('menu'); });
  $('carriere-onglets').addEventListener('click', (e) => { const b = e.target.closest('[data-vue]'); if (b) { vue = b.dataset.vue; son.bip(); rendre(); } });
  $('carriere-corps').addEventListener('click', (e) => {
    const t = e.target.closest('[data-entr],[data-poste],[data-recruter],[data-signer]');
    if (!t || t.disabled) return;
    if (t.dataset.entr) {
      const [i, k] = t.dataset.entr.split(':');
      const r = C.entrainer(c, +i, k);
      if (r.ok) { son.bip(); message = `${C.monClub(c).joueurs[i].nom} progresse : ${NOMS_NOTES[k].toLowerCase()} +2 (−${argent(r.prix)}).`; }
    } else if (t.dataset.poste) poste = +t.dataset.poste;
    else if (t.dataset.recruter) {
      const r = C.recruter(c, t.dataset.recruter, poste);
      if (r.ok) { son.bip(); message = `${r.arrive} signe chez toi ! ${r.part} part (−${argent(r.prix)}).`; } else message = r.raison;
    } else if (t.dataset.signer) {
      if (!c.bilan?.renvoye && !confirm(`Quitter ${C.monClub(c).court} pour ${nom(t.dataset.signer)} ?`)) return;
      if (C.signer(c, t.dataset.signer).ok) { son.bip(); message = `Tu entraînes désormais ${C.monClub(c).nom} !`; }
    }
    garder();
    rendre();
  });

  return { ouvrir, info };
}

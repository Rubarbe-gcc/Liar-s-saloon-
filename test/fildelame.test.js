// FIL DE LAME : les données de la série sont valides, les épisodes durent ce qu'il faut, les dates tombent juste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSOS, NOEUDS, LIEUX, attaquesDe, nomTechnique } from '../public/shared/fildelame/monde.js';
import { montage, dureeTotale, presents } from '../public/shared/fildelame/montage.js';
import { OEUVRES, EPISODES, sorti, suivantDe, oeuvreAnnoncee } from '../public/shared/fildelame/serie.js';

const EXPRESSIONS = ['neutre', 'serieux', 'sourire', 'rire', 'colere', 'cri', 'choc', 'triste', 'larmes', 'peur', 'determine', 'demon'];
const OPTIONS = ['gros', 'yeux', 'choc', 'tremble', 'vitesse', 'ombre', 'souvenir', 'noir'];
const MOMENTS = ['jour', 'aube', 'crepuscule', 'nuit'];
const ecrits = EPISODES.filter((e) => e.ecrit);

test('chaque personnage a un nom, une couleur et un visage ou un objet ; chaque Nœud a ses formes', () => {
  for (const [cle, p] of Object.entries(PERSOS)) {
    assert.ok(p.nom && p.court && /^#[0-9a-f]{6}$/i.test(p.couleur), cle);
    assert.ok(p.visage || p.objet, cle);
    if (p.noeud) assert.ok(NOEUDS[p.noeud], `${cle} : Nœud ${p.noeud}`);
    if (p.redevient) assert.ok(PERSOS[p.redevient], `${cle} redevient ${p.redevient}`);
    if (p.pouvoirs || p.noeud) assert.ok(attaquesDe(cle).length > 0, cle);
  }
  for (const n of Object.values(NOEUDS)) assert.ok(n.formes.length >= 1 && n.couleurs.length === 2);
  assert.equal(nomTechnique('mio', 3).titre, 'Lavis');
});

test('les épisodes écrits sont valides : personnages, expressions, lieux, combats', () => {
  assert.ok(ecrits.length >= 12);
  for (const e of ecrits) {
    assert.ok(e.titre && e.resume, `${e.id} : titre et résumé`);
    for (const sc of e.scenes) {
      assert.ok(LIEUX[sc.lieu], `${e.id} : lieu ${sc.lieu}`);
      assert.ok(MOMENTS.includes(sc.moment), `${e.id} : moment ${sc.moment}`);
      for (const p of sc.plans) {
        if (Array.isArray(p)) {
          const [qui, ex, texte, opts = ''] = p;
          assert.ok(qui === '' || PERSOS[qui], `${e.id} : ${qui}`);
          assert.ok(EXPRESSIONS.includes(ex), `${e.id} : expression ${ex}`);
          assert.ok(typeof texte === 'string' && texte.length > 0 && texte.length <= 150, `${e.id} : « ${texte} »`);
          for (const o of opts.split(' ').filter(Boolean)) assert.ok(OPTIONS.includes(o), `${e.id} : option ${o}`);
          continue;
        }
        for (const k of ['degaine', 'tech', 'cible', 'pose', 'fin', 'chute']) if (p[k]) assert.ok(PERSOS[p[k]], `${e.id} : ${k} ${p[k]}`);
        for (const k of ['choc', 'course', 'duel']) if (p[k]) for (const c of [].concat(p[k])) assert.ok(PERSOS[c], `${e.id} : ${k} ${c}`);
        if (p.tech) {
          assert.ok(p.f >= 1 && p.f <= attaquesDe(p.tech).length, `${e.id} : forme ${p.f} de ${p.tech}`);
          assert.ok(['touche', 'pare', 'esquive', 'coupe', 'rate'].includes(p.issue), `${e.id} : issue ${p.issue}`);
        }
        if (p.fin) assert.ok(['coupe', 'rendu', 'fuite'].includes(p.mode), `${e.id} : fin ${p.mode}`);
        if (p.duel) assert.ok(p.duel.includes(p.issue) || p.issue === 'nul', `${e.id} : duel ${p.issue}`);
      }
    }
  }
});

test('un épisode dure de 9 à 13 minutes, un film plus de 50 minutes', () => {
  for (const e of ecrits) {
    const t = dureeTotale(montage(e, { film: e.film })) / 60;
    if (e.film) assert.ok(t >= 50, `${e.id} : ${t.toFixed(1)} min`);
    else assert.ok(t >= 9 && t <= 13, `${e.id} : ${t.toFixed(1)} min`);
  }
});

test('le montage est toujours le même (le hasard des duels a une graine)', () => {
  const e = ecrits[0];
  assert.deepEqual(montage(e).map((p) => p.k), montage(e).map((p) => p.k));
  assert.ok(presents(e).includes('mio'));
});

test('les dates : saison 1 le 10 décembre 2026, puis un mardi par semaine ; 3 saisons de 12 et 2 films', () => {
  assert.equal(OEUVRES.length, 5);
  assert.equal(EPISODES.length, 38);
  assert.ok(EPISODES.filter((e) => e.oeuvre === 's1').every((e) => e.date === '2026-12-10'));
  const reste = EPISODES.filter((e) => e.oeuvre !== 's1');
  assert.equal(reste[0].date, '2026-12-15');
  for (let i = 1; i < reste.length; i++) assert.equal((new Date(reste[i].date) - new Date(reste[i - 1].date)) / 864e5, 7);
  for (const e of reste) assert.equal(new Date(`${e.date}T12:00:00Z`).getUTCDay(), 2, `${e.id} un mardi`);
  assert.equal(new Set(EPISODES.map((e) => e.id)).size, EPISODES.length);
});

test('rien ne se montre avant sa date ; ce qui est sorti ou sort dans la semaine est écrit', () => {
  assert.ok(!sorti(EPISODES.find((e) => e.oeuvre === 's2'), '2026-12-10'));
  assert.ok(oeuvreAnnoncee('s1', '2026-12-10'));
  assert.ok(!oeuvreAnnoncee('s2', '2026-12-10'));
  // L'aperçu de fin ne donne pas le titre d'un épisode pas encore sorti.
  assert.ok(!suivantDe(112, '2026-12-10').includes('La Fête'));
  const aujourdhui = new Date().toISOString().slice(0, 10);
  for (const e of EPISODES.filter((x) => sorti(x, aujourdhui))) assert.ok(e.ecrit, `${e.id} est sorti mais pas écrit`);
});

test('« Précédemment » reprend des répliques de l’épisode d’avant', () => {
  const e2 = EPISODES.find((e) => e.id === 102);
  assert.ok(e2.precedent.length >= 4);
  const avant = EPISODES.find((e) => e.id === 101);
  const textes = avant.scenes.flatMap((s) => s.plans.filter(Array.isArray).map((p) => p[2]));
  for (const r of e2.precedent) assert.ok(textes.includes(r.texte));
});

test('les gestes : chaque Nœud a sa gestuelle, chaque forme et chaque pouvoir son geste, deux techniques ne font jamais le même', async () => {
  const G = await import('../public/shared/fildelame/gestes.js');
  // Chaque Nœud a un geste par forme, et une gestuelle à lui (posture, aura, trait : aucun partagé).
  for (const [n, noeud] of Object.entries(NOEUDS)) {
    assert.equal(G.GESTES[n]?.length, noeud.formes.length, `${n} : un geste par forme`);
    assert.ok(G.STYLES[n], `${n} : sa gestuelle`);
  }
  for (const k of ['posture', 'aura', 'trait']) {
    const vals = Object.values(G.STYLES).map((s) => s[k]);
    assert.equal(new Set(vals).size, vals.length, `deux Nœuds ont la même ${k}`);
  }
  // Toutes les techniques de la série : les formes des Nœuds et les pouvoirs des Défaits.
  const techs = [];
  for (const n of Object.keys(NOEUDS)) NOEUDS[n].formes.forEach((f, i) => techs.push([`${n} ${i + 1} (${f})`, G.gesteDe('mio', i + 1, n)]));
  for (const [cle, p] of Object.entries(PERSOS)) if (p.pouvoirs) p.pouvoirs.forEach(([nom], i) => techs.push([`${cle} : ${nom}`, G.gesteDe(cle, i + 1)]));
  const champs = [...G.CHAMPS, 'posture', 'aura', 'trait'];
  for (const [nom, g] of techs) {
    assert.ok(G.POSES_GESTE.includes(g.charge) && G.POSES_GESTE.includes(g.posture), `${nom} : pose`);
    assert.ok(G.TRAJETS.includes(g.trajet) && G.TRACES.includes(g.trace) && G.FX.includes(g.fx), `${nom} : trajet, trace, effet`);
    assert.ok(G.CADRAGES.includes(g.cadrage) && G.FINS.includes(g.fin) && g.tempo in G.TEMPOS, `${nom} : cadrage, fin, tempo`);
    assert.ok(Number.isInteger(g.coups) && g.coups >= 1 && g.coups <= 7, `${nom} : coups`);
    assert.ok(G.AURAS.includes(g.aura) && G.TRAITS.includes(g.trait), `${nom} : aura, trait`);
    const arcs = G.arcsDe(g, 1);
    assert.ok(arcs.length >= g.coups && arcs.every((a) => [a.x, a.y, a.r, a.a0, a.a1, a.retard].every(Number.isFinite)), `${nom} : traits de lame`);
  }
  // Deux techniques différentes ne donnent jamais le même geste : au moins 3 choses changent (pas une simple nuance).
  for (let i = 0; i < techs.length; i++) for (let j = i + 1; j < techs.length; j++) {
    const diff = champs.filter((k) => techs[i][1][k] !== techs[j][1][k]).length;
    assert.ok(diff >= 3, `${techs[i][0]} et ${techs[j][0]} se ressemblent trop (${diff} différence·s)`);
  }
  assert.equal(new Set(techs.map(([, g]) => G.signature(g) + g.posture)).size, techs.length);
  // Le montage porte la forme jusqu'à la frappe : le lecteur retrouve le bon geste.
  const plans = montage({ scenes: [{ lieu: 'foret', moment: 'nuit', plans: [{ tech: 'genta', f: 3, cible: 'montagnard', issue: 'touche' }] }] });
  const frappe = plans.find((p) => p.k === 'frappe');
  assert.equal(frappe.f, 3);
  assert.equal(G.signature(G.gesteDe(frappe.qui, frappe.f, frappe.noeud)), G.signature(G.GESTES.sel[2]));
  assert.notEqual(G.signature(G.gesteDe('genta', 1)), G.signature(G.gesteDe('genta', 2)));
});

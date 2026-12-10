import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPISODES, SAISONS, equipesDuMatch, episodeDispo, saisonVisible, baSaisonDispo, bandeAnnonce, classementVivant, debutSaison, connusJusqua, LIEUX } from '../public/shared/vestiaire/serie.js';
import { CLUBS, PERSOS, preterClubs } from '../public/shared/vestiaire/clubs.js';
import { choregraphie, FRAPPES, ISSUES } from '../public/shared/vestiaire/chore.js';
import { EQUIPE } from '../public/shared/foot/equipes.js';
import { creerMatch, pas } from '../public/shared/foot/match.js';

const tousJoueurs = new Set(Object.values(CLUBS).flatMap((c) => c.joueurs.map((j) => j.cle)));

test('3 saisons de 12 épisodes, la saison 1 sortie d’un coup puis un vendredi par semaine', () => {
  assert.equal(SAISONS.length, 3);
  for (const S of SAISONS) assert.equal(S.episodes.length, 12, S.titre);
  assert.ok(EPISODES.filter((e) => e.s === 1).every((e) => e.date === '2026-12-09'));
  const suite = EPISODES.filter((e) => e.s > 1);
  suite.forEach((e, k) => {
    assert.equal(new Date(`${e.date}T12:00:00Z`).getUTCDay(), 5, `${e.id} un vendredi`);
    if (k) assert.equal((new Date(e.date) - new Date(suite[k - 1].date)) / 864e5, 7);
  });
  assert.equal(suite[0].date, '2026-12-11');
  assert.ok(episodeDispo(EPISODES[0], '2026-12-09') && !episodeDispo(suite[0], '2026-12-10'));
});

test('chaque case, chaque classement et chaque action ne parle que de personnages et de joueurs connus', () => {
  for (const e of EPISODES) for (const sc of e.scenes) for (const p of sc.plans) {
    const ou = `S${e.s}E${e.n} ${e.titre}`;
    if (Array.isArray(p)) { assert.ok(p[0] === '' || PERSOS[p[0]], `${ou} : ${p[0]}`); assert.equal(typeof p[2], 'string'); continue; }
    if (p.classement) { for (const l of p.classement) assert.ok(tousJoueurs.has(l[1]), `${ou} : classement ${l[1]}`); continue; }
    if (!p.a) continue;
    assert.ok(sc.match, `${ou} : action hors match`);
    const eqs = equipesDuMatch(sc);
    for (const k of eqs) assert.ok(CLUBS[k], `${ou} : club ${k}`);
    const eff = sc.effectifs || eqs.map((k) => CLUBS[k].joueurs.map((j) => j.cle));
    for (const cle of [p.qui, p.passeur, p.par, p.gardien, p.contre, ...(p.dribble || []), ...(p.seuls || [])].filter(Boolean)) {
      assert.ok(eff[0].includes(cle) || eff[1].includes(cle), `${ou} : ${cle} n’est pas dans ${eqs}`);
    }
    if (p.frappe) assert.ok(FRAPPES.includes(p.frappe), `${ou} : frappe ${p.frappe}`);
    if (p.issue) assert.ok(ISSUES.includes(p.issue), `${ou} : issue ${p.issue}`);
    const ch = choregraphie(p, eff);
    assert.ok(ch.duree > 0 && ch.duree < 30, `${ou} : durée`);
    for (let t = 0; t <= ch.duree; t += 0.25) { const v = ch.etat(t); assert.equal(v.joueurs.length, 10); assert.ok(Number.isFinite(v.ballon.x), `${ou} : ballon à ${t}`); }
    if (p.vision) assert.ok(ch.marques.some((m) => m.type === 'vision'), `${ou} : pas de moment de vision`);
  }
});

test('les clubs de la série jouent dans le moteur de PLEIN STADE', () => {
  preterClubs(EQUIPE);
  for (const c of Object.values(CLUBS)) {
    assert.equal(c.joueurs.length, 5, c.nom);
    const m = creerMatch({ equipes: [c.id, CLUBS.quairouge.id], graine: 7, minutes: 1, controles: ['ia', 'ia'], niveaux: [2, 2] });
    for (let k = 0; k < 600; k++) pas(m);
  }
});

test('vestiaire : une saison ne se montre qu’à partir de sa bande-annonce (une semaine avant)', () => {
  assert.ok(saisonVisible(1, '2026-12-09'));
  assert.ok(!saisonVisible(1, '2026-12-08'));
  for (const S of SAISONS.slice(1)) {
    const d = debutSaison(S.n), avant = new Date(`${d}T12:00:00Z`);
    avant.setUTCDate(avant.getUTCDate() - 8);
    assert.ok(!saisonVisible(S.n, avant.toISOString().slice(0, 10)), `saison ${S.n} trop tôt`);
    avant.setUTCDate(avant.getUTCDate() + 1);
    assert.ok(baSaisonDispo(S.n, avant.toISOString().slice(0, 10)) && saisonVisible(S.n, avant.toISOString().slice(0, 10)));
  }
  assert.ok(!baSaisonDispo(1, '2030-01-01'));
});

test('vestiaire : les bandes-annonces sont jouables (personnages et équipes connus)', () => {
  preterClubs(EQUIPE);
  for (const S of SAISONS.slice(1)) {
    const ba = bandeAnnonce(S.n);
    assert.ok(ba.bandeAnnonce && ba.scenes.length >= 2);
    for (const sc of ba.scenes) {
      if (sc.match) for (const k of equipesDuMatch(sc)) assert.ok(CLUBS[k], k);
      for (const p of sc.plans) {
        if (Array.isArray(p)) assert.ok(PERSOS[p[0]] || p[0] === null || p[0] === '', `qui : ${p[0]}`);
        else assert.ok(p.carton || p.a, 'plan inconnu');
        if (p.a) assert.equal(p.vision, undefined);
      }
    }
  }
});

test('vestiaire : le Classement vivant ne montre que ce qui a été vu', () => {
  assert.equal(classementVivant({}), null);
  const vus = {};
  let dernier = null;
  for (const e of EPISODES) {
    vus[e.id] = true;
    const c = classementVivant(vus);
    if (e.scenes.some((sc) => sc.plans.some((p) => p && p.classement))) { assert.equal(c.ep.id, e.id); dernier = c; }
    else assert.equal(c?.ep.id, dernier?.ep.id);
    if (c) for (const l of c.lignes) assert.ok(Number.isFinite(l.monte));
  }
});

test('vestiaire : les matchs sont cohérents (camps, score, qui fête un but)', () => {
  preterClubs(EQUIPE);
  for (const e of EPISODES) e.scenes.forEach((sc, si) => {
    if (!sc.match) return;
    const eff = sc.effectifs || equipesDuMatch(sc).map((k) => CLUBS[k].joueurs.map((j) => j.cle));
    const eq = (c) => (eff[0].includes(c) ? 0 : eff[1].includes(c) ? 1 : -1);
    let score = [0, 0], but = null;
    sc.plans.forEach((p, pi) => {
      const ou = `épisode ${e.id}, scène ${si}, plan ${pi}`;
      if (p && p.a) {
        const tq = eq(p.qui), battus = [...(p.dribble || []), p.gardien, p.par].filter(Boolean);
        if (p.seuls) for (const c of [p.qui, p.passeur, ...battus].filter(Boolean)) assert.ok(p.seuls.includes(c), `${ou} : ${c} absent de l'exercice`);
        else {
          for (const c of battus) assert.notEqual(eq(c), tq, `${ou} : ${c} est du camp de ${p.qui}`);
          if (p.passeur) assert.equal(eq(p.passeur), tq, `${ou} : passeur adverse`);
        }
        but = p.a === 'but' && p.issue === 'but' ? { tq, qui: p.qui } : null;
        if (but) {
          // Qui fête : le buteur, ses vrais coéquipiers (dans un exercice, seulement le passeur) ; jamais un battu.
          const ch = choregraphie(p, eff), v = ch.etat(ch.duree);
          v.humeurs.forEach((h, k) => {
            const c = eff[Math.floor(k / 5)][k % 5];
            if (h === 'joie') {
              assert.ok(!battus.includes(c) && eq(c) === tq, `${ou} : ${c} fête le but de ${p.qui}`);
              if (p.seuls) assert.equal(c, p.passeur, `${ou} : ${c} fête dans un exercice`);
            }
          });
        }
      }
      if (p && p.score) {
        const d = [p.score[0] - score[0], p.score[1] - score[1]];
        if (but) {
          const cote = sc.tableau ? sc.tableau.findIndex((n) => n.toLowerCase() === but.qui) : but.tq;
          if (cote >= 0) assert.equal(d[cote], 1, `${ou} : le score ne monte pas du côté du buteur`);
        }
        score = p.score; but = null;
      }
      if (p && p.flow) assert.ok(eq(p.flow) >= 0, `${ou} : Flow d'un joueur absent du terrain`);
    });
  });
});

test('vestiaire : chaque scène est jouable (stades, clubs, plans permis, expressions)', () => {
  const STADES = ['chaudron', 'halle', 'plage', 'toit'];
  const EXPR = ['neutre', 'serieux', 'crie', 'choc', 'ego', 'triste', 'sourire'];
  for (const e of EPISODES) e.scenes.forEach((sc, si) => {
    const ou = `épisode ${e.id}, scène ${si}`;
    if (sc.match) {
      const eq = equipesDuMatch(sc);
      assert.notEqual(eq[0], eq[1], `${ou} : un club contre lui-même`);
      if (sc.stade) assert.ok(STADES.includes(sc.stade), `${ou} : stade inconnu`);
    } else {
      assert.ok(LIEUX[sc.lieu], `${ou} : lieu inconnu`);
      for (const p of sc.plans) assert.ok(Array.isArray(p) || p.classement || p.carton, `${ou} : plan de match hors d'un match`);
    }
    for (const p of sc.plans) if (Array.isArray(p) && p[0]) assert.ok(EXPR.includes(p[1]), `${ou} : expression inconnue`);
  });
});

test('vestiaire : les génériques ne montrent que les personnages déjà rencontrés', () => {
  let avant = new Set();
  for (const e of EPISODES) {
    const c = connusJusqua(e.id);
    for (const k of avant) assert.ok(c.has(k), 'on n’oublie personne');
    for (const sc of e.base) for (const p of sc.plans) if (Array.isArray(p) && p[0]) assert.ok(c.has(p[0]));
    avant = c;
  }
  assert.ok(connusJusqua(EPISODES[0].id).size < connusJusqua(EPISODES[EPISODES.length - 1].id).size);
});

test('vestiaire : chaque épisode dure entre 10 et 15 minutes, surtout sur le terrain', async () => {
  const { dureeEpisode, dureeScene } = await import('../public/shared/vestiaire/duree.js');
  for (const e of EPISODES) {
    const d = dureeEpisode(e);
    assert.ok(d >= 600 && d <= 900, `épisode ${e.id} : ${Math.round(d)} s`);
    const terrain = e.scenes.filter((sc) => sc.match || sc.lieu === 'terrain').reduce((t, sc) => t + dureeScene(sc), 0);
    assert.ok(terrain / d > 0.6, `épisode ${e.id} : trop peu de terrain`);
    assert.ok(e.scenes.some((sc) => sc.opposition), `épisode ${e.id} : pas d'opposition à l'entraînement`);
  }
});

test('vestiaire : un absent ne joue pas, un remplaçant du banc prend sa place', async () => {
  const { estPrincipal } = await import('../public/shared/vestiaire/clubs.js');
  const { clesDe } = await import('../public/shared/vestiaire/etoffer.js');
  let saison = 0, out = new Set();
  for (const e of EPISODES) {
    if (e.s !== saison) { saison = e.s; out = new Set(); }
    const connus = connusJusqua(e.id);
    for (const sc of e.scenes) {
      if (sc.match || sc.lieu === 'terrain') {
        const eqs = equipesDuMatch(sc.match ? sc : { ...sc, match: 'entrainement' });
        assert.ok(sc.effectifs, `épisode ${e.id} : pas d'effectifs`);
        const dans = clesDe((e.base.find((b) => b.plans === sc.plans || b.plans.every((p) => sc.plans.includes(p))) || { plans: [] }).plans);
        sc.effectifs.forEach((eff, q) => {
          const club = CLUBS[eqs[q]];
          assert.equal(eff.length, 5);
          eff.forEach((c, i) => {
            const titulaire = club.joueurs[i].cle;
            if (c !== titulaire) {
              assert.ok(club.banc.some((j) => j.cle === c), `épisode ${e.id} : ${c} n'est pas sur le banc de ${eqs[q]}`);
              assert.ok(sc.entrants.includes(c));
            }
            if (estPrincipal(c) && !dans.has(c)) {
              assert.ok(connus.has(c), `épisode ${e.id} : un personnage joue avant d'arriver dans l'histoire`);
              assert.ok(!out.has(c), `épisode ${e.id} : un éliminé joue encore`);
            }
          });
        });
      }
      for (const p of sc.plans) if (p && p.classement) for (const l of p.classement) if (l[3]) out.add(l[1]);
    }
  }
});

test('vestiaire : les face-à-face et les gestes se jouent, sans jamais marquer', async () => {
  const { GESTES } = await import('../public/shared/vestiaire/chore.js');
  const eff = [CLUBS.moineaux.joueurs.map((j) => j.cle), CLUBS.quairouge.joueurs.map((j) => j.cle)];
  for (const geste of GESTES) for (const v of [{}, { issue: 'perdu' }, { tir: 'arret' }, { cloche: true, tir: 'poteau' }, { cloche: true, tir: 'dehors' }]) {
    const ch = choregraphie({ a: 'duel', qui: 'isaac', contre: 'ferret', geste, ...v }, eff);
    assert.ok(ch.marques.some((m) => m.type === 'face'), `${geste} : pas de face-à-face`);
    for (let t = 0; t <= ch.duree; t += 0.05) {
      const b = ch.etat(t).ballon;
      assert.ok(Number.isFinite(b.x + b.y + b.z), `${geste} : ballon`);
      assert.ok(!(Math.abs(b.x) > 20.2 && Math.abs(b.y) < 1.5 && b.z < 2), `${geste} ${JSON.stringify(v)} : le ballon entre dans le but`);
    }
  }
  // Ce qu'on ajoute ne change jamais le score : autant de buts qu'écrits dans l'histoire.
  const buts = (scenes) => scenes.flatMap((sc) => sc.plans).filter((p) => p && p.a && p.issue === 'but').length;
  for (const e of EPISODES) {
    assert.equal(buts(e.scenes), buts(e.base), `épisode ${e.id} : un but ajouté`);
    for (const sc of e.scenes) for (const p of sc.plans) if (p && p.a === 'duel') {
      assert.ok(GESTES.includes(p.geste), `épisode ${e.id} : geste ${p.geste}`);
      for (const c of p.repliques || []) assert.ok([p.qui, p.contre].includes(c[0]), `épisode ${e.id} : un troisième parle dans un face-à-face`);
    }
  }
});

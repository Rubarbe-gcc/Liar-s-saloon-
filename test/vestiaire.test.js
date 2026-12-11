import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPISODES, SAISONS, equipesDuMatch, episodeDispo, saisonVisible, baSaisonDispo, bandeAnnonce, classementVivant, debutSaison, connusJusqua, LIEUX } from '../public/shared/vestiaire/serie.js';
import { CLUBS, PERSOS, preterClubs } from '../public/shared/vestiaire/clubs.js';
import { choregraphie, FRAPPES, ISSUES } from '../public/shared/vestiaire/chore.js';
import { EQUIPE } from '../public/shared/foot/equipes.js';
import { creerMatch, pas } from '../public/shared/foot/match.js';

const tousJoueurs = new Set(Object.values(CLUBS).flatMap((c) => c.joueurs.map((j) => j.cle)));

test('2 saisons de 12 épisodes et le film, la saison 1 sortie d’un coup puis un vendredi par semaine, le film juste après la saison 1', () => {
  assert.equal(SAISONS.length, 3);
  for (const S of SAISONS) assert.equal(S.episodes.length, S.film ? 1 : 12, S.titre);
  assert.ok(SAISONS[2].film && !SAISONS[0].film && !SAISONS[1].film);
  assert.ok(EPISODES.filter((e) => e.s === 1).every((e) => e.date === '2026-12-09'));
  assert.equal(EPISODES.find((e) => e.film).date, '2026-12-11');
  const suite = EPISODES.filter((e) => e.s > 1 && !e.film);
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
    const m = creerMatch({ equipes: [c.id, CLUBS.chasubles.id], graine: 7, minutes: 1, controles: ['ia', 'ia'], niveaux: [2, 2] });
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
  for (const e of EPISODES) {
    vus[e.id] = true;
    const c = classementVivant(vus);
    if (c) assert.equal(c.ep.id, e.id);   // le Tableau suit chaque épisode vu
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
  const STADES = ['cercle', 'cour', 'continent', 'chaudron', 'halle', 'plage', 'toit'];
  const EXPR = ['neutre', 'serieux', 'crie', 'choc', 'ego', 'triste', 'sourire'];
  for (const e of EPISODES) e.scenes.forEach((sc, si) => {
    const ou = `épisode ${e.id}, scène ${si}`;
    if (sc.match) {
      const eq = equipesDuMatch(sc);
      assert.notEqual(eq[0], eq[1], `${ou} : un club contre lui-même`);
      if (sc.stade) assert.ok(STADES.includes(sc.stade), `${ou} : stade inconnu`);
    } else {
      assert.ok(LIEUX[sc.lieu], `${ou} : lieu inconnu`);
      for (const p of sc.plans) assert.ok(Array.isArray(p) || p.classement || p.carton || 'plan' in p, `${ou} : plan de match hors d'un match`);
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

test('vestiaire : chaque épisode dure entre 10 et 12 minutes (le film plus d’une heure), surtout sur le terrain', async () => {
  const { dureeEpisode, dureeScene } = await import('../public/shared/vestiaire/duree.js');
  for (const e of EPISODES) {
    const d = dureeEpisode(e);
    if (e.film) assert.ok(d >= 3600 && d <= 4500, `film : ${Math.round(d)} s`);
    else assert.ok(d >= 600 && d <= 720, `épisode ${e.id} : ${Math.round(d)} s`);
    const terrain = e.scenes.filter((sc) => sc.match || sc.lieu === 'terrain').reduce((t, sc) => t + dureeScene(sc), 0);
    assert.ok(terrain / d > 0.55, `épisode ${e.id} : trop peu de terrain (${Math.round((100 * terrain) / d)} %)`);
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
      for (const k of sc.reviennent || []) out.delete(k);
      if (sc.match || sc.lieu === 'terrain') {
        const eqs = equipesDuMatch(sc.match ? sc : { ...sc, match: 'entrainement' });
        assert.ok(sc.effectifs, `épisode ${e.id} : pas d'effectifs`);
        const dans = clesDe((e.base.find((b) => b.plans === sc.plans || b.plans.every((p) => sc.plans.includes(p))) || { plans: [] }).plans);
        sc.effectifs.forEach((eff, q) => {
          const club = CLUBS[eqs[q]];
          assert.equal(eff.length, 5);
          eff.forEach((c, i) => {
            const titulaire = club.joueurs[i].cle;
            if (c !== titulaire && !sc.places?.[c]) {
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
      for (const k of sc.sortent || []) out.add(k);
    }
  }
});

test('vestiaire : les face-à-face et les gestes se jouent, sans jamais marquer', async () => {
  const { GESTES } = await import('../public/shared/vestiaire/chore.js');
  const eff = [CLUBS.grise.joueurs.map((j) => j.cle), CLUBS.chasubles.joueurs.map((j) => j.cle)];
  for (const geste of GESTES) for (const v of [{}, { issue: 'perdu' }, { tir: 'arret' }, { cloche: true, tir: 'poteau' }, { cloche: true, tir: 'dehors' }]) {
    const ch = choregraphie({ a: 'duel', qui: 'noe', contre: 'dubois', geste, ...v }, eff);
    assert.ok(ch.marques.some((m) => m.type === 'face'), `${geste} : pas de face-à-face`);
    for (let t = 0; t <= ch.duree; t += 0.05) {
      const b = ch.etat(t).ballon;
      assert.ok(Number.isFinite(b.x + b.y + b.z), `${geste} : ballon`);
      assert.ok(!(Math.abs(b.x) > 20.2 && Math.abs(b.y) < 1.5 && b.z < 2), `${geste} ${JSON.stringify(v)} : le ballon entre dans le but`);
    }
  }
  // Ce qu'on ajoute ne change jamais le score d'un match : autant de buts qu'écrits dans l'histoire (l'entraînement, sans score, peut en avoir plus).
  const buts = (scenes) => scenes.filter((sc) => !sc.opposition && !sc.exercice).flatMap((sc) => sc.plans).filter((p) => p && p.a && p.issue === 'but').length;
  for (const e of EPISODES) {
    assert.equal(buts(e.scenes), buts(e.base), `épisode ${e.id} : un but ajouté`);
    for (const sc of e.scenes) for (const p of sc.plans) if (p && p.a === 'duel') {
      assert.ok(GESTES.includes(p.geste), `épisode ${e.id} : geste ${p.geste}`);
      for (const c of p.repliques || []) assert.ok([p.qui, p.contre].includes(c[0]), `épisode ${e.id} : un troisième parle dans un face-à-face`);
    }
  }
});

test('vestiaire : les voix (une clé par personnage et par texte, la liste ne parle que de répliques de la série)', async () => {
  const { repliques, cleVoix } = await import('../public/shared/vestiaire/voix.js');
  const fs = await import('node:fs');
  const r = repliques(EPISODES);
  assert.ok(r.length > 500);
  assert.equal(new Set(r.map((x) => x.cle)).size, r.length);
  for (const x of r) assert.ok(x.texte && !/^\(|\)$/.test(x.texte), 'une pensée se dit sans parenthèses');
  assert.equal(cleVoix('', 'a'), cleVoix('recit', 'a'));
  const f = new URL('../public/games/grand-ecran/vestiaire/voix/liste.json', import.meta.url);
  if (fs.existsSync(f)) { const cles = new Set(r.map((x) => x.cle)); for (const c of JSON.parse(fs.readFileSync(f, 'utf8'))) assert.ok(cles.has(c)); }
});

test('vestiaire : les matchs s’enchaînent (pas de but hors scénario, pas d’occasion coupée, le ballon à la bonne équipe)', async () => {
  const { creerMatch, pas } = await import('../public/shared/foot/match.js');
  const { jeuFini, raccorder, DEPASSE } = await import('../public/shared/vestiaire/raccord.js');
  preterClubs(EQUIPE);
  let jeux = 0, bonneEquipe = 0, attendus = 0, coupes = 0;
  for (const e of EPISODES.filter((x) => x.id % 3 === 1)) for (const sc of e.scenes) {
    if (!sc.match || sc.plans.some((p) => p && p.seuls)) continue;
    const cles = equipesDuMatch(sc), ids = cles.map((k) => CLUBS[k].id), avant = ids.map((id) => EQUIPE[id]);
    ids.forEach((id, q) => { const c = CLUBS[cles[q]]; EQUIPE[id] = { ...c, joueurs: sc.effectifs[q].map((k) => [...c.joueurs, ...c.banc].find((j) => j.cle === k)) }; });
    const m = creerMatch({ equipes: ids, graine: e.id, minutes: 90, controles: ['ia', 'ia'], niveaux: [2, 2], ...(sc.opposition ? { entrainement: { nous: 5, eux: 5, gardiens: [true, true], immobiles: false } } : {}) });
    ids.forEach((id, q) => { EQUIPE[id] = avant[q]; });
    m.sansBut = true;
    const equipeDe = (k) => sc.effectifs.findIndex((l) => l.includes(k));
    sc.plans.forEach((p, ip) => {
      if (p && p.jeu) {
        const suiv = p.a ? p : sc.plans.slice(ip + 1).find((x) => x && (x.a || x.jeu));
        const eq = suiv?.a ? equipeDe(suiv.qui) : -1;
        let t = 0;
        for (let k = 0; k < 600 && m.phase !== 'jeu'; k++) pas(m);
        while (!jeuFini(m, t, p.jeu, eq)) {
          for (const ev of pas(m)) assert.notEqual(ev.type, 'but', `épisode ${e.id} : un but hors scénario`);
          assert.equal(m.phase, 'jeu', `épisode ${e.id} : le jeu s'est arrêté`);
          t += 1 / 60;
        }
        jeux++;
        if (t >= p.jeu + DEPASSE - 1e-6) coupes++;
        if (eq >= 0) { attendus++; if (m.ballon.porteur >= 0 && m.joueurs[m.ballon.porteur].e === eq) bonneEquipe++; }
      }
      if (p && p.a) {
        const ch = choregraphie(p, sc.effectifs);
        assert.ok(ch.suite && (ch.suite.porteur >= 0 || ch.suite.engagement >= 0), `épisode ${e.id} : on ne sait pas qui a le ballon après l'action`);
        raccorder(m, ch.etat(ch.duree), ch.suite);
      }
    });
  }
  assert.ok(jeux > 50);
  assert.ok(bonneEquipe / attendus > 0.85, `le ballon à la bonne équipe : ${bonneEquipe}/${attendus}`);
  assert.ok(coupes / jeux < 0.15, `trop d'attentes trop longues : ${coupes}/${jeux}`);
});

test('vestiaire : aucun personnage principal sur le terrain avant sa première apparition', async () => {
  const { clesDe } = await import('../public/shared/vestiaire/etoffer.js');
  const { estPrincipal } = await import('../public/shared/vestiaire/clubs.js');
  const connus = new Set();
  for (const e of EPISODES) {
    let ib = 0;
    for (const sc of e.scenes) {
      if (!sc.ajout) for (const k of clesDe(e.base[ib++].plans)) connus.add(k);
      if (!sc.effectifs) continue;
      for (const k of sc.effectifs.flat()) if (estPrincipal(k)) assert.ok(connus.has(k), `épisode ${e.id} : un personnage joue avant d'être apparu`);
    }
    assert.equal(ib, e.base.length);
  }
});

test('vestiaire : ce qui se dit pendant le jeu (des phrases pour chaque joueur, des pensées pour les principaux)', async () => {
  const { crisDe, joueursDuJeu } = await import('../public/shared/vestiaire/cris.js');
  const js = joueursDuJeu(EPISODES);
  assert.ok(js.length > 20);
  for (const k of js) {
    const c = crisDe(k);
    for (const g of ['defi', 'reponse', 'appel', 'consigne']) assert.ok(c[g].length, `${g} vide`);
    for (const t of c.pensee) assert.match(t, /^\(.*\)$/);
    if (!PERSOS[k].second) assert.ok(c.pensee.length);
    assert.deepEqual(crisDe(k), c, 'toujours les mêmes phrases');
  }
});

test('vestiaire : chaque plan d’insert (vidéo Sora ou image) a son prompt, et chaque prompt est placé une fois', async () => {
  const { PLANS } = await import('../scripts/vestiaire-prompts.mjs');
  const ids = new Set(PLANS.map((p) => p.id));
  assert.equal(ids.size, PLANS.length);
  const places = EPISODES.flatMap((e) => e.base.flatMap((sc) => sc.plans.filter((p) => p && 'plan' in p).map((p) => ({ e, p }))));
  for (const { e, p } of places) { assert.ok(ids.has(p.plan), p.plan); assert.equal(p.plan.slice(1, 4), String(e.id), `${p.plan} dans l’épisode ${e.id}`); }
  assert.equal(places.length, PLANS.length);
  for (const p of PLANS) assert.match(p.id, /^e\d{3}-[a-z0-9-]+$/);
});

test('vestiaire : le classement décide des face-à-face (grand écart : le mieux classé écrase ; petit écart : serré)', async () => {
  const { forceDe, chanceDuel } = await import('../public/shared/vestiaire/etoffer.js');
  const rangs = new Map([['a', 1], ['b', 5], ['c', 40]]);
  assert.equal(forceDe('a', rangs), 99);
  assert.ok(chanceDuel(forceDe('a', rangs), forceDe('c', rangs)) > 0.9, 'le 1er écrase le 40e');
  assert.ok(chanceDuel(forceDe('c', rangs), forceDe('a', rangs)) < 0.1, 'le 40e ne passe presque jamais le 1er');
  const serre = chanceDuel(forceDe('a', rangs), forceDe('b', rangs));
  assert.ok(serre > 0.5 && serre < 0.66, 'le 1er contre le 5e : serré');
  assert.ok(forceDe('saro') > forceDe('raphael', new Map([['raphael', 2]])), 'une star du tournoi vaut plus que le 2e du Tableau');
});

test('vestiaire : le Tableau vivant bouge à chaque épisode et cache ceux qu’on n’a pas rencontrés', async () => {
  const { EPISODES, classementVivant } = await import('../public/shared/vestiaire/serie.js');
  const { bonusRang } = await import('../public/shared/vestiaire/etoffer.js');
  assert.equal(classementVivant({}), null);
  const vus = {}; let avant = null, bouge = 0;
  for (const e of EPISODES.filter((x) => x.s === 1)) {
    vus[e.id] = true;
    const c = classementVivant(vus);
    assert.ok(c && c.lignes.length >= 5);
    assert.ok(c.lignes.some((x) => !x.connu) || e.n > 3);
    const s = JSON.stringify(c.lignes.map((x) => [x.cle, x.pts]));
    if (avant && s !== avant) bouge++;
    avant = s;
  }
  assert.ok(bouge >= 8, `le Tableau a bougé ${bouge} fois sur 11`);
  assert.ok(bonusRang('a', new Map([['a', 1]])) >= 15 && bonusRang('a', new Map([['a', 99]])) <= -15);
  assert.ok(Object.keys(EPISODES[0].rangs).length >= 5, 'le niveau compte dès l’épisode 1');
});

test('vestiaire : les actions s’enchaînent comme dans un vrai match (frappe de près, pas de téléportation, pas d’action sans rapport après un dribble)', async () => {
  const { EPISODES } = await import('../public/shared/vestiaire/serie.js');
  const { choregraphie } = await import('../public/shared/vestiaire/chore.js');
  let loin = 0, sauts = 0, rapides = 0, sansRapport = 0, n = 0;
  for (const e of EPISODES) for (const sc of e.scenes) {
    if (!sc.effectifs) continue;
    const exo = sc.plans.some((p) => p && p.seuls);
    let prec = null;
    for (const p of sc.plans) {
      if (!p || Array.isArray(p)) continue;
      if (p.jeu) prec = null;
      if (!p.a) continue;
      n++;
      let depuis = null;
      if (prec && !exo && prec.ch.suite.engagement === undefined) {
        const v = prec.ch.etat(prec.ch.duree);
        depuis = { joueurs: v.joueurs.map((j) => [j.x, j.y]), ballon: [v.ballon.x, v.ballon.y], porteur: prec.ch.suite.porteur ?? -1 };
      }
      const ch = choregraphie(p, sc.effectifs, depuis);
      // La frappe part d'où le tireur est arrivé : dans la surface, sauf frappe de loin voulue par l'histoire.
      const vis = ch.marques.find((m) => m.type === 'vision');
      if (p.a === 'but' && p.frappe !== 'loin' && vis.de[0] < 9.5) loin++;
      // Personne ne court plus vite qu'un sprinteur.
      for (const sg of ch.segs) for (let k = 0; k < 10; k++) if (Math.hypot(sg.a[k][0] - sg.de[k][0], sg.a[k][1] - sg.de[k][1]) / sg.d > 10.5) { rapides++; break; }
      if (depuis) {
        // L'action commence exactement où la précédente s'est arrêtée.
        const a0 = ch.etat(0), f0 = prec.ch.etat(prec.ch.duree);
        if (a0.joueurs.some((j, k) => Math.hypot(j.x - f0.joueurs[k].x, j.y - f0.joueurs[k].y) > 0.5)) sauts++;
        // Après un dribble réussi (sans frappe), c'est son équipe qui continue (lui, ou celui à qui il la donne).
        const eq = (cle) => sc.effectifs.findIndex((l) => l.includes(cle));
        if (prec.p.a === 'duel' && prec.p.issue !== 'perdu' && !prec.p.tir && eq(p.passeur || p.qui) !== eq(prec.p.qui)) sansRapport++;
      }
      prec = { p, ch };
    }
  }
  assert.ok(n > 500);
  assert.deepEqual({ loin, sauts, rapides, sansRapport }, { loin: 0, sauts: 0, rapides: 0, sansRapport: 0 });
});

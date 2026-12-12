// FERRAILLE (GRAND ÉCRAN) : la série de boxe de robots. Ces tests n'affichent rien de l'histoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EPISODES, OEUVRES, SORTIE, sorti } from '../public/shared/ferraille/serie.js';
import { montage, dureeTotale, presents } from '../public/shared/ferraille/montage.js';
import { creerRing } from '../public/shared/ferraille/ring.js';
import { PERSOS, ROBOTS, LIEUX, preterRobots } from '../public/shared/ferraille/monde.js';
import { repliques, cleVoix } from '../public/shared/ferraille/voix.js';

const EXPRESSIONS = ['neutre', 'serieux', 'sourire', 'rire', 'colere', 'cri', 'choc', 'triste', 'larmes', 'peur', 'determine'];
const EX_ROBOT = ['neutre', 'combat', 'eteint', 'eveil', 'panne'];

test('la saison 1 : douze épisodes écrits, sortis le jour prévu', () => {
  assert.equal(OEUVRES[0].nb, 12);
  assert.equal(EPISODES.length, 12);
  for (const e of EPISODES) {
    assert.ok(e.ecrit, `épisode ${e.n} pas écrit`);
    assert.equal(e.date, SORTIE);
    assert.ok(e.titre && e.resume, `épisode ${e.n} sans titre ni résumé`);
  }
  assert.ok(!sorti(EPISODES[0], '2026-12-11'));
  assert.ok(sorti(EPISODES[11], '2026-12-12'));
});

test('chaque épisode dure de 10 à 13 minutes, avec générique, coupure et « Précédemment »', () => {
  for (const e of EPISODES) {
    const p = montage(e), d = dureeTotale(p);
    assert.ok(d >= 600 && d <= 780, `épisode ${e.n} : ${Math.round(d)} s`);
    assert.equal(p.filter((x) => x.k === 'generique').length, 1);
    assert.equal(p.filter((x) => x.k === 'eyecatch').length, 2);
    assert.equal(p.filter((x) => x.k === 'generiqueFin').length, 1);
    if (e.n > 1) assert.ok(e.precedent.length >= 4, `épisode ${e.n} : pas de « Précédemment »`);
  }
});

test('tout ce qui est écrit existe : personnages, robots, lieux, expressions', () => {
  for (const e of EPISODES) for (const sc of e.scenes) {
    assert.ok(LIEUX[sc.lieu], `lieu inconnu : ${sc.lieu}`);
    for (const r of sc.combat || []) assert.ok(ROBOTS[r] || r.startsWith('h-'), `combattant inconnu : ${r}`);
    for (const p of sc.plans) {
      if (Array.isArray(p)) {
        assert.ok(!p[0] || PERSOS[p[0]], `personnage inconnu : ${p[0]}`);
        assert.ok(EXPRESSIONS.includes(p[1] || 'neutre'), `expression inconnue : ${p[1]}`);
        assert.ok(typeof p[2] === 'string' && p[2].length > 0);
      } else if (p.robot) { assert.ok(ROBOTS[p.robot]); assert.ok(EX_ROBOT.includes(p.ex || 'neutre'), `expression de robot inconnue : ${p.ex}`); }
      else if (p.coup || p.tapis || p.fin) {
        assert.ok(sc.combat, 'une action de combat hors du ring');
        const qui = p.coup || p.tapis || p.vainqueur;
        assert.ok(sc.combat.includes(qui), `${qui} n'est pas sur ce ring`);
      } else if (p.jeu || p.round || p.cloche) assert.ok(sc.combat, 'du jeu hors du ring');
      else assert.fail(`plan inconnu : ${JSON.stringify(p)}`);
    }
  }
  for (const e of EPISODES) assert.ok(presents(e).length >= 4);
});

test('les robots entrent dans le moteur de la boxe avec leur habillage', () => {
  const B = preterRobots();
  for (const id of Object.keys(ROBOTS)) {
    const b = B[`r-${id}`];
    assert.ok(b && b.robot && b.notes.puissance > 0, id);
  }
});

test('les combats suivent l’histoire : chaque coup écrit touche, on ne tombe que quand c’est écrit, le bon vainqueur', () => {
  let combats = 0;
  for (const e of EPISODES) {
    const plans = montage(e);
    e.scenes.forEach((sc, s) => {
      if (!sc.combat) return;
      combats++;
      const R = creerRing(sc.combat, e.id * 31 + s);
      for (const p of plans.filter((x) => x.s === s)) {
        R.entrer(p);
        R.avancer(p.d);
        if (p.k === 'coup') assert.ok(R.mode.touche, `épisode ${e.n}, scène ${s} : un coup écrit n'a pas touché`);
        if (p.k === 'tapis') {
          assert.ok(R.kd.some((k) => k.voulu && k.f >= R.mode.f0), `épisode ${e.n}, scène ${s} : la chute écrite n'a pas eu lieu`);
          // Relevé au chiffre écrit (ou toujours au tapis si c'est le K.-O.).
          if (p.releve != null) assert.equal(R.m.phase === 'compte', false, `épisode ${e.n}, scène ${s} : pas relevé à temps`);
        }
      }
      assert.equal(R.kd.filter((k) => !k.voulu).length, 0, `épisode ${e.n}, scène ${s} : une chute pas écrite`);
      const fin = sc.plans.find((p) => p.fin);
      if (fin) { assert.equal(R.m.phase, 'fin', `épisode ${e.n}, scène ${s} : le combat n'est pas fini`); assert.equal(R.m.vainqueur, sc.combat.indexOf(fin.vainqueur)); }
      else assert.notEqual(R.m.phase, 'fin', `épisode ${e.n}, scène ${s} : un entraînement qui finit`);
    });
  }
  assert.ok(combats >= 14);
});

test('les combats prennent de la place sans tout prendre', () => {
  for (const e of EPISODES) {
    const p = montage(e), tot = dureeTotale(p);
    const ring = p.filter((x) => x.ring).reduce((a, x) => a + x.d, 0);
    assert.ok(ring / tot >= 0.08 && ring / tot <= 0.6, `épisode ${e.n} : ring ${Math.round((100 * ring) / tot)} %`);
  }
});

test('les voix : chaque réplique a sa clé, et la liste ne parle que de répliques qui existent', () => {
  const r = repliques(EPISODES);
  assert.ok(r.length > 600);
  assert.equal(new Set(r.map((x) => x.cle)).size, r.length);
  assert.equal(cleVoix('', 'Bonjour'), cleVoix(null, 'Bonjour'));
  const f = new URL('../public/games/grand-ecran/ferraille/voix/liste.json', import.meta.url);
  if (fs.existsSync(f)) {
    const liste = JSON.parse(fs.readFileSync(f, 'utf8')), cles = new Set(r.map((x) => x.cle));
    for (const c of liste) assert.ok(cles.has(c), `voix orpheline : ${c}`);
    const manquantes = r.filter((x) => !liste.includes(x.cle)).length;
    assert.equal(manquantes, 0, `${manquantes} répliques sans voix (node scripts/ferraille-voix-piper.mjs --manquantes)`);
  }
});

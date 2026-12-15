import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  creerCarriere, restaurer, etape, matchDuJoueur, enregistrer, simulerMonMatch, classement, monClub, force, noteJoueur,
  entrainer, peutEntrainer, marche, recruter, signer, saisonSuivante, nbJournees, rapide, COUPE_APRES, ENTRAINEMENTS_MAX, TRANSFERTS_MAX,
} from '../public/shared/foot/carriere.js';
import { EQUIPE, EQUIPES, notesJoueur } from '../public/shared/foot/equipes.js';

/** Joue toute la saison en simulant ses matchs. */
function finirSaison(c) {
  let n = 0;
  while (c.phase === 'saison' && n++ < 100) simulerMonMatch(c);
  return n;
}

test('carrière : une saison complète (15 journées et la Coupe)', () => {
  const c = creerCarriere({ moi: 'ferrac', graine: 3 });
  assert.equal(c.moi, 'car-ferrac');
  assert.equal(nbJournees(c), 15);
  assert.ok(EQUIPE['car-ferrac'], 'le club est prêté au moteur');
  assert.equal(EQUIPE.ferrac.joueurs[0].notes, undefined, 'les clubs d’origine ne changent pas');
  const m = matchDuJoueur(c);
  assert.equal(m.type, 'champ');
  const n = finirSaison(c);
  assert.ok(n >= 16 && n <= 19, `${n} matchs`);
  assert.equal(c.phase, 'mercato');
  // Chaque club a joué 15 matchs, et les points sont cohérents.
  const cl = classement(c);
  for (const x of cl) { assert.equal(x.j, 15); assert.equal(x.pts, 3 * x.v + x.n); }
  assert.ok(c.coupe.vainqueur);
  assert.equal(c.coupe.tours.length, 4);
  assert.ok(c.bilan && c.bilan.rang >= 1);
  assert.equal(c.histoire.length, 1);
});

test('carrière : la Coupe tombe entre les journées prévues', () => {
  const c = creerCarriere({ moi: 'brisevent', graine: 9, format: 'retour' });
  assert.equal(nbJournees(c), 30);
  const vus = [];
  while (c.phase === 'saison') {
    const e = etape(c);
    if (e.type === 'coupe') vus.push([e.tour, c.journee]);
    simulerMonMatch(c);
  }
  // Tant qu'on est en course, les tours se jouent après les journées prévues.
  for (const [t, j] of vus) assert.equal(j, COUPE_APRES.retour[t]);
});

test('carrière : enregistrer un vrai match (dans le sens « moi contre lui »), puis la Coupe aux tirs au but', () => {
  const c = creerCarriere({ moi: 'corail', graine: 5 });
  const m = matchDuJoueur(c);
  const avant = c.budget;
  enregistrer(c, { score: [3, 1] });
  assert.equal(c.budget, avant + 60);
  const r = m.rencontre;
  assert.deepEqual(r.score, m.domicile ? [3, 1] : [1, 3]);
  assert.equal(c.mesMatchs[0].issue, 'v');
  while (etape(c).type !== 'coupe') simulerMonMatch(c);
  const mc = matchDuJoueur(c);
  assert.ok(mc.tab);
  enregistrer(c, { score: [2, 2], tab: [4, 3], vainqueur: 0 });
  assert.equal(mc.rencontre.v, 'car-corail');
});

test('carrière : entraîner coûte de l’argent, deux fois par joueur et par saison', () => {
  const c = creerCarriere({ moi: 'kerbrume', graine: 2 });
  c.budget = 10000;
  const p = monClub(c).joueurs[4];
  const t = p.notes.tir;
  for (let k = 0; k < ENTRAINEMENTS_MAX; k++) assert.ok(entrainer(c, 4, 'tir').ok);
  assert.equal(p.notes.tir, t + 4);
  assert.equal(peutEntrainer(c, 4, 'tir').ok, false);
  c.budget = 0;
  assert.equal(entrainer(c, 3, 'passe').ok, false);
  // Le moteur lit bien les notes propres du joueur.
  assert.equal(notesJoueur(EQUIPE['car-kerbrume'], 4).tir, Math.min(99, t + 4));
});

test('carrière : le mercato échange deux joueurs au même poste', () => {
  const c = creerCarriere({ moi: 'rouages', graine: 4 });
  finirSaison(c);
  if (c.bilan.renvoye) signer(c, c.offres[0]);
  c.budget = 100000;
  const offre = marche(c, 4)[0];
  const nom = offre.p.nom;
  const partant = monClub(c).joueurs[4].nom;
  const r = recruter(c, offre.club, 4);
  assert.ok(r.ok, r.raison);
  assert.equal(monClub(c).joueurs[4].nom, nom);
  assert.equal(c.clubs[offre.club].joueurs[4].nom, partant);
  for (const cl of Object.values(c.clubs)) assert.equal(new Set(cl.joueurs.map((p) => p.numero)).size, 5);
  for (let k = 1; k < TRANSFERTS_MAX; k++) recruter(c, marche(c, 3)[k].club, 3);
  assert.equal(recruter(c, marche(c, 2)[0].club, 2).ok, false);
  assert.ok(saisonSuivante(c).ok);
  assert.equal(c.saison, 2);
  assert.equal(c.phase, 'saison');
});

test('carrière : JSON aller-retour, et dix saisons sans accroc (vieillissement, retraites, offres)', () => {
  let c = creerCarriere({ moi: 'vif-argent', graine: 11 });
  for (let s = 0; s < 10; s++) {
    finirSaison(c);
    c = restaurer(JSON.parse(JSON.stringify(c)));
    assert.ok(EQUIPE[c.moi] === c.clubs[c.moi], 'reprêté après la relecture');
    if (c.bilan.renvoye) assert.ok(signer(c, c.offres[0]).ok);
    else if (c.offres.length && s === 4) assert.ok(signer(c, c.offres[0]).ok);
    assert.ok(saisonSuivante(c).ok);
    for (const cl of Object.values(c.clubs)) {
      assert.equal(cl.joueurs.length, 5);
      for (const p of cl.joueurs) { assert.ok(p.age >= 17 && p.age <= 36, `${p.nom} ${p.age} ans`); for (const v of Object.values(p.notes)) assert.ok(v >= 35 && v <= 99); }
    }
  }
  assert.equal(c.saison, 11);
  assert.equal(c.histoire.length, 10);
  // Les forces restent dans une plage raisonnable (pas d'inflation ni d'effondrement).
  const forces = Object.values(c.clubs).map(force);
  assert.ok(Math.min(...forces) >= 60 && Math.max(...forces) <= 95, forces.join(' '));
});

test('carrière : la simulation rapide favorise le plus fort, sans écraser', () => {
  const c = creerCarriere({ moi: 'brisevent', graine: 1 });
  const ids = Object.keys(c.clubs).sort((a, b) => force(c.clubs[b]) - force(c.clubs[a]));
  let v = 0, buts = 0;
  for (let k = 0; k < 600; k++) { const r = rapide(c, ids[0], ids[15]); if (r.vainqueur === 0) v++; buts += r.score[0] + r.score[1]; }
  assert.ok(v / 600 > 0.5 && v / 600 < 0.8, `${v / 6} %`);
  assert.ok(buts / 600 > 5 && buts / 600 < 9);
  assert.ok(noteJoueur(c.clubs[ids[0]].joueurs[4], 4) > 50);
  assert.equal(EQUIPES.length, 16);
});

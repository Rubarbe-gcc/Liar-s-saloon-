import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/shared/roque/plateau.js';
import * as G from '../public/shared/roque/partie.js';
import { chercher, coupOrdinateur, NIVEAUX, MAT } from '../public/shared/roque/ia.js';
import { analyserPartie, noter } from '../public/shared/roque/revue.js';
import { VARIANTES, variante, rangeeMelee } from '../public/shared/roque/variantes.js';
import * as serveur from '../server/roque.js';

const jouerTout = (Pt, l) => { for (const u of l) assert.ok(G.jouerCoup(Pt, u), `coup refusé : ${u}`); return Pt; };

test('perft : la génération des coups est exacte (roque, en passant, promotions)', () => {
  const cas = [
    [P.FEN_DEPART, 4, 197281],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ];
  for (const [fen, n, attendu] of cas) {
    const pos = P.depuisFen(fen);
    assert.equal(P.perft(pos, n), attendu, fen);
    assert.equal(P.versFen(pos), fen, 'jouer/défaire rend la position');
  }
});

test('roque : permis, interdit à travers l’échec, droits perdus', () => {
  const Pt = G.creerPartie({ fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' });
  assert.ok(G.depuisUci(Pt, 'e1g1'));
  assert.ok(G.depuisUci(Pt, 'e1c1'));
  const r = G.jouerCoup(Pt, 'e1g1');
  assert.equal(r.san, 'O-O');
  assert.equal(P.nomCase(Pt.pos.b.indexOf(P.piece(P.BLANC, P.TOUR), 4)), 'f1');
  // Une tour noire qui surveille f1 : pas de petit roque.
  const Q = G.creerPartie({ fen: 'r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1' });
  assert.equal(G.depuisUci(Q, 'e1g1'), 0);
  // La tour bouge : le droit s'en va.
  const T = jouerTout(G.creerPartie({ fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' }), ['h1h2', 'a8a7', 'h2h1', 'a7a8']);
  assert.equal(G.depuisUci(T, 'e1g1'), 0);
  assert.ok(G.depuisUci(T, 'e1c1'));
});

test('prise en passant, seulement juste après le double pas', () => {
  const Pt = jouerTout(G.creerPartie(), ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  const r = G.jouerCoup(Pt, 'e5d6');
  assert.ok(r);
  assert.equal(r.san, 'exd6');
  assert.equal(Pt.pos.b[P.caseDe('d5')], 0, 'le pion pris disparaît');
  const Q = jouerTout(G.creerPartie(), ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'h7h6']);
  assert.equal(G.depuisUci(Q, 'e5d6'), 0);
});

test('promotion au choix, notation française', () => {
  const Pt = G.creerPartie({ fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1' });
  const promos = G.legaux(Pt).filter((m) => P.promoDe(m)).map(G.uci).sort();
  assert.deepEqual(promos, ['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r']);
  const r = G.jouerCoup(Pt, 'a7a8n');
  assert.equal(r.san, 'a8=C');
  assert.equal(Pt.pos.b[P.caseDe('a8')], P.piece(P.BLANC, P.CAVALIER));
  assert.equal(G.jouerCoup(G.creerPartie({ fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1' }), 'a7a8q').san, 'a8=D+');
});

test('échec et mat, pat', () => {
  const mat = jouerTout(G.creerPartie(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.deepEqual(mat.fin, { gagnant: P.NOIR, raison: 'mat' });
  assert.equal(mat.sans.at(-1), 'Dh4#');
  assert.equal(G.resultat(mat.fin), '0-1');
  assert.equal(G.jouerCoup(mat, 'a2a3'), null, 'plus de coups après la fin');
  const pat = G.creerPartie({ fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' });
  assert.deepEqual(pat.fin, { gagnant: null, raison: 'pat' });
});

test('nulles : répétition, 50 coups, matériel insuffisant', () => {
  const rep = jouerTout(G.creerPartie(), ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1']);
  assert.equal(rep.fin, null, 'deux fois seulement');
  G.jouerCoup(rep, 'f6g8');
  assert.equal(rep.fin.raison, 'repetition');

  const cinq = G.creerPartie({ fen: '8/8/8/4k3/8/8/R7/4K3 w - - 99 80' });
  G.jouerCoup(cinq, 'a2a3');
  assert.equal(cinq.fin.raison, 'cinquante');

  const mat = G.creerPartie({ fen: '8/8/8/4k3/8/8/8/2B1K3 b - - 0 1' });
  assert.equal(mat.fin.raison, 'materiel');
  const fous = G.creerPartie({ fen: '8/8/1b6/4k3/8/8/8/2B1K3 w - - 0 1' });
  assert.equal(fous.fin.raison, 'materiel', 'fous de même couleur');
  const prise = jouerTout(G.creerPartie({ fen: '8/8/8/4k3/3r4/8/8/3RK3 b - - 0 1' }), ['d4d1', 'e1d1']);
  assert.equal(prise.fin.raison, 'materiel');
  assert.equal(G.creerPartie({ fen: '8/8/2b5/4k3/8/8/8/2B1K3 w - - 0 1' }).fin, null, 'fous de couleurs différentes');
});

test('notation : levée d’ambiguïté', () => {
  const Pt = G.creerPartie({ fen: '4k3/8/8/8/8/8/8/R4RK1 w - - 0 1' });
  assert.equal(G.san(Pt.pos, G.depuisUci(Pt, 'a1d1')), 'Tad1');
  const Q = G.creerPartie({ fen: '4k3/8/8/N7/8/8/8/N3K3 w - - 0 1' });
  assert.equal(G.san(Q.pos, G.depuisUci(Q, 'a1b3')), 'C1b3');
});

test('annuler rend exactement la position', () => {
  const Pt = jouerTout(G.creerPartie(), ['e2e4', 'd7d5', 'e4d5', 'g8f6']);
  const avant = G.fen(Pt);
  G.jouerCoup(Pt, 'f1b5');
  G.annuler(Pt);
  assert.equal(G.fen(Pt), avant);
  assert.equal(Pt.coups.length, 4);
});

test('ordinateur : trouve le mat, ne laisse pas sa dame, déterministe', () => {
  const m1 = chercher(P.depuisFen('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'), { prof: 3 });
  assert.equal(G.uci(m1.coup), 'a1a8');
  assert.ok(m1.score > MAT - 10);
  // Mat en deux (sacrifice de dame).
  const m2 = chercher(P.depuisFen('r6k/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1'), { prof: 4 });
  assert.equal(G.uci(m2.coup), 'b3g8');
  assert.ok(m2.score > MAT - 10, `mat en deux : ${G.uci(m2.coup)} ${m2.score}`);
  // Une dame attaquée par un pion s'en va.
  const d = chercher(P.depuisFen('rnb1kbnr/ppp1pppp/8/3q4/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2'), { prof: 3 });
  assert.equal(G.uci(d.coup).slice(0, 2), 'd5');
  const a = chercher(P.depuisFen(), { prof: 4, graine: 7, bruit: 30 });
  const b = chercher(P.depuisFen(), { prof: 4, graine: 7, bruit: 30 });
  assert.equal(a.coup, b.coup);
  assert.equal(NIVEAUX.length, 5);
  for (let n = 0; n < NIVEAUX.length; n++) assert.ok(coupOrdinateur(P.depuisFen(), n, { temps: 300 }).coup);
});

test('ordinateur : une partie entière contre lui-même finit proprement', () => {
  const Pt = G.creerPartie();
  for (let i = 0; i < 300 && !Pt.fin; i++) {
    const r = coupOrdinateur(Pt.pos, i % 2 ? 0 : 1, { graine: i, variante: Pt.v });
    assert.ok(G.jouerCoup(Pt, r.coup));
  }
  // La partie peut finir à 300 demi-coups : sinon, une fin des échecs.
  if (Pt.fin) assert.ok(G.RAISONS[Pt.fin.raison]);
});

test('analyse : les coups notés, la gaffe et son meilleur coup', () => {
  const coups = ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'];
  const A = analyserPartie({ depart: P.FEN_DEPART, coups, variante: 'classique' }, { prof: 3 });
  assert.equal(A.coups.length, coups.length);
  assert.equal(A.courbe.length, coups.length + 1);
  const gaffe = A.coups[5];
  assert.equal(gaffe.san, 'Cf6');
  assert.equal(gaffe.note, 'gaffe');
  assert.ok(gaffe.meilleur && gaffe.meilleur.san, 'un meilleur coup proposé');
  assert.equal(A.coups[6].note, 'excellent');
  assert.equal(A.courbe.at(-1), 1000, 'mat : la courbe au maximum');
  assert.ok(A.bilan[0].precision > A.bilan[1].precision);
  assert.equal(noter(0.3, false), 'gaffe');
  assert.equal(noter(0.08, false), 'imprecision');
  assert.equal(noter(0.5, true), 'excellent');
});

test('variantes : structure, Mêlée, Premier sang, Trêve', () => {
  for (const v of VARIANTES) {
    assert.ok(v.id && v.nom && v.desc, v.id);
    const Pt = G.creerPartie({ variante: v.id, graine: 3 });
    assert.ok(G.legaux(Pt).length >= 18, v.id);
  }
  // Mêlée : rangée en miroir, fous de couleurs opposées, pas de roque, graine reproductible.
  const r = rangeeMelee(42);
  assert.equal(r, rangeeMelee(42));
  assert.equal([...r].sort().join(''), 'bbknnqrr');
  assert.notEqual(r.indexOf('b') % 2, r.lastIndexOf('b') % 2);
  const M = G.creerPartie({ variante: 'melee', graine: 42 });
  assert.match(G.fen(M), new RegExp(`^${r}/pppppppp/8/8/8/8/PPPPPPPP/${r.toUpperCase()} w - `));
  // Premier sang : la première prise gagne ; l'ordinateur la voit.
  const S = jouerTout(G.creerPartie({ variante: 'premier-sang' }), ['e2e4', 'd7d5']);
  const pr = coupOrdinateur(S.pos, 2, { variante: S.v, graine: 1 });
  assert.equal(G.uci(pr.coup), 'e4d5');
  G.jouerCoup(S, 'e4d5');
  assert.deepEqual(S.fin, { gagnant: P.BLANC, raison: 'variante', texte: 'Premier sang' });
  // Trêve : pas de prise avant le 6e coup de chaque camp.
  const T = jouerTout(G.creerPartie({ variante: 'treve' }), ['e2e4', 'd7d5']);
  assert.equal(G.depuisUci(T, 'e4d5'), 0);
  jouerTout(T, ['g1f3', 'g8f6', 'b1c3', 'b8c6', 'h2h3', 'h7h6', 'a2a3', 'a7a6']);
  assert.ok(G.depuisUci(T, 'e4d5'), 'au 6e coup, la prise revient');
  assert.equal(variante('inconnue').id, 'classique');
});

/* ------------------------------------------------------------------ */
/* Serveur                                                             */
/* ------------------------------------------------------------------ */

const boite = () => { const recu = []; return { id: Math.random().toString(36).slice(2), recu, send: (m) => recu.push(m), dernier: (t) => [...recu].reverse().find((m) => m.t === t) }; };

test('en ligne : salle à code, coups vérifiés, mat', () => {
  serveur.vider();
  const a = boite(), b = boite();
  serveur.handleOpen(a); serveur.handleOpen(b);
  serveur.handleMessage(a, { t: 'creer', nom: 'Ana', couleur: 'blanc', variante: 'classique' });
  const code = a.dernier('etat').code;
  assert.match(code, /^[A-Z]{4}$/);
  serveur.handleMessage(b, { t: 'rejoindre', code, nom: 'Bob' });
  assert.equal(b.dernier('etat').moi, P.NOIR);
  assert.deepEqual(a.dernier('etat').noms, ['Ana', 'Bob']);
  // Pas son tour, coup illégal.
  serveur.handleMessage(b, { t: 'coup', uci: 'e7e5', n: 0 });
  assert.equal(b.dernier('erreur').msg, 'Ce n’est pas votre tour.');
  serveur.handleMessage(a, { t: 'coup', uci: 'e2e5', n: 0 });
  assert.equal(a.dernier('erreur').msg, 'Coup refusé.');
  for (const [j, u, n] of [[a, 'f2f3', 0], [b, 'e7e5', 1], [a, 'g2g4', 2], [b, 'd8h4', 3]]) serveur.handleMessage(j, { t: 'coup', uci: u, n });
  const e = a.dernier('etat');
  assert.deepEqual(e.coups, ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.deepEqual(e.fin, { gagnant: P.NOIR, raison: 'mat' });
  // Revanche : les couleurs s'échangent.
  serveur.handleMessage(a, { t: 'revanche' });
  serveur.handleMessage(b, { t: 'revanche' });
  assert.equal(a.dernier('etat').moi, P.NOIR);
  assert.equal(b.dernier('etat').coups.length, 0);
  serveur.vider();
});

test('en ligne : pendule, temps écoulé, nulle, abandon, reprise', () => {
  serveur.vider();
  let t = 0;
  serveur.reglerHorloge(() => t);
  const a = boite(), b = boite();
  serveur.handleOpen(a); serveur.handleOpen(b);
  serveur.handleMessage(a, { t: 'creer', nom: 'Ana', couleur: 'blanc', cadence: { min: 1, inc: 2 } });
  const code = a.dernier('etat').code;
  serveur.handleMessage(b, { t: 'rejoindre', code, nom: 'Bob' });
  serveur.handleMessage(a, { t: 'coup', uci: 'e2e4', n: 0 });
  t += 5000;
  serveur.handleMessage(b, { t: 'coup', uci: 'e7e5', n: 1 });
  assert.deepEqual(b.dernier('etat').pendule.reste, [60000, 60000], 'la pendule part après le 1er coup de chacun');
  t += 10000;
  serveur.handleMessage(a, { t: 'coup', uci: 'g1f3', n: 2 });
  assert.deepEqual(a.dernier('etat').pendule.reste, [52000, 60000], '−10 s +2 s');
  // Coupure puis retour.
  assert.ok(serveur.enPartie(b));
  serveur.handleAway(b);
  assert.match(a.dernier('notice').msg, /perdu la connexion/);
  serveur.handleResume(b);
  assert.equal(b.dernier('etat').coups.length, 3);
  // Nulle proposée, refusée, puis acceptée.
  serveur.handleMessage(b, { t: 'nulle' });
  assert.equal(a.dernier('etat').nulle, P.NOIR);
  serveur.handleMessage(a, { t: 'refuser' });
  assert.equal(a.dernier('etat').nulle, null);
  // Le temps des Noirs s'écoule.
  t += 61000;
  serveur.handleMessage(a, { t: 'nulle' });
  assert.deepEqual(a.dernier('etat').fin, { gagnant: P.BLANC, raison: 'temps' });
  serveur.vider();

  const c = boite(), d = boite();
  serveur.handleOpen(c); serveur.handleOpen(d);
  serveur.handleMessage(c, { t: 'creer', nom: 'C', couleur: 'noir' });
  serveur.handleMessage(d, { t: 'rejoindre', code: c.dernier('etat').code, nom: 'D' });
  serveur.handleMessage(c, { t: 'abandon' });
  assert.deepEqual(d.dernier('etat').fin, { gagnant: P.BLANC, raison: 'abandon' });
  serveur.handleMessage(d, { t: 'quitter' });
  assert.ok(c.dernier('parti'));
  serveur.reglerHorloge(null);
  serveur.vider();
});

/* ------------------------------------------------------------------ */
/* Séisme et Progressif                                                */
/* ------------------------------------------------------------------ */

test('progressif : 1 coup, puis 2, puis 3 ; l’échec termine la série ; mat', () => {
  const Pt = G.creerPartie({ variante: 'progressif' });
  assert.equal(G.jouerCoup(Pt, 'e2e4').meme, false);
  assert.equal(Pt.pos.tour, P.NOIR);
  assert.equal(G.jouerCoup(Pt, 'e7e5').meme, true, 'les Noirs rejouent');
  assert.equal(Pt.pos.tour, P.NOIR);
  G.jouerCoup(Pt, 'd7d6');
  assert.equal(Pt.pos.tour, P.BLANC);
  assert.deepEqual([Pt.pos.serie, Pt.pos.tourNo], [3, 3]);
  // 3 coups blancs, le mat au troisième.
  jouerTout(Pt, ['d1h5', 'f1c4', 'h5f7']);
  assert.deepEqual(Pt.fin, { gagnant: P.BLANC, raison: 'mat' });
  // Un échec en plein milieu de série la termine.
  const Q = jouerTout(G.creerPartie({ variante: 'progressif' }), ['e2e4', 'd7d6', 'e7e5', 'f1b5']);
  assert.equal(Q.pos.tour, P.NOIR, 'Fb5+ : la série blanche s’arrête après 1 coup sur 3');
  assert.deepEqual([Q.pos.serie, Q.pos.tourNo], [4, 4]);
  assert.equal(Q.sans.at(-1), 'Fb5+');
  // Annuler revient au milieu de la série.
  G.annuler(Q);
  assert.deepEqual([Q.pos.tour, Q.pos.serie, Q.pos.tourNo], [P.BLANC, 3, 3]);
});

test('progressif : prise en passant au premier coup de la série seulement, pat, 10 tours', () => {
  // Noir joue d7-d5 en dernier coup de sa série : e5xd6 possible au premier coup blanc.
  const Pt = jouerTout(G.creerPartie({ variante: 'progressif' }), ['e2e4', 'a7a6', 'a6a5', 'e4e5', 'h2h3', 'h3h4', 'a5a4', 'b7b6', 'b6b5', 'd7d5']);
  assert.ok(G.depuisUci(Pt, 'e5d6'), 'en passant au 1er coup');
  G.jouerCoup(Pt, 'h4h5');
  assert.equal(G.depuisUci(Pt, 'e5d6'), 0, 'plus au 2e coup');
  // Pat au milieu d'une série : nulle.
  const S = G.creerPartie({ variante: 'progressif', fen: 'k7/8/1Q6/8/8/8/8/K7 w - - 0 1' });
  S.pos.serie = 2;
  assert.equal(S.fin, null);
  // 10 tours sans prise ni coup de pion.
  const D = G.creerPartie({ variante: 'progressif', fen: '4k3/8/8/8/8/8/8/R3K2R w - - 0 1' });
  for (let i = 0; i < 200 && !D.fin; i++) {
    const l = G.legaux(D).filter((m) => !(P.drapDe(m) & P.PRISE));
    assert.ok(G.jouerCoup(D, l[i % l.length]));
  }
  assert.ok(D.fin && ['dix-tours', 'repetition', 'pat'].includes(D.fin.raison), JSON.stringify(D.fin));
});

test('progressif : l’ordinateur joue ses séries et trouve le mat en une série', () => {
  // Les Blancs ont 3 coups : Dh5, Fc4, Dxf7#.
  const Pt = jouerTout(G.creerPartie({ variante: 'progressif' }), ['e2e4', 'e7e5', 'a7a6']);
  for (let i = 0; i < 3 && !Pt.fin; i++) assert.ok(G.jouerCoup(Pt, coupOrdinateur(Pt.pos, 4, { variante: Pt.v, graine: 1 }).coup));
  assert.deepEqual(Pt.fin, { gagnant: P.BLANC, raison: 'mat' });
  const A = analyserPartie({ depart: Pt.depart, coups: G.historiqueUci(Pt), variante: 'progressif' }, { prof: 2 });
  assert.equal(A.coups.length, 6);
  assert.deepEqual(A.coups.map((c) => c.tour), [1, 2, 2, 3, 3, 3]);
});

test('séisme : glissades et chutes, rois jamais tombés ni exposés, reproductible', () => {
  let chutes = 0, glisses = 0;
  for (let g = 1; g <= 60; g++) {
    const Pt = jouerTout(G.creerPartie({ variante: 'seisme' }), ['e2e4', 'e7e5', 'g1f3', 'b8c6']);
    const avant = G.fen(Pt);
    assert.ok(G.actionPermise(Pt));
    const r = G.jouerCoup(Pt, `s${g}`);
    assert.ok(r && r.special, 'séisme accepté');
    assert.equal(r.san, 'Séisme');
    chutes += r.special.tombes.length; glisses += r.special.glisses.length;
    const b = Pt.pos.b;
    assert.equal([...b].filter((p) => (p & 7) === P.ROI).length, 2, 'deux rois');
    for (let s = 0; s < 64; s++) if ((b[s] & 7) === P.PION) assert.ok(s >= 8 && s < 56, 'pas de pion au bord');
    assert.ok(!P.attaquee(Pt.pos, Pt.pos.rois[P.BLANC], P.NOIR), 'le roi de celui qui secoue n’est pas en échec');
    assert.equal(Pt.pos.tour, P.NOIR);
    // Même graine, même secousse.
    const Q = jouerTout(G.creerPartie({ variante: 'seisme' }), ['e2e4', 'e7e5', 'g1f3', 'b8c6', `s${g}`]);
    assert.equal(G.fen(Q), G.fen(Pt));
    G.annuler(Pt);
    assert.equal(G.fen(Pt), avant);
  }
  assert.ok(glisses / 60 > 12, `beaucoup de glissades (${glisses / 60})`);
  assert.ok(chutes / 60 > 1 && chutes / 60 < 5, `quelques chutes (${chutes / 60})`);
  // Pas de séisme en échec, pas de séisme hors de la variante.
  const E = jouerTout(G.creerPartie({ variante: 'seisme' }), ['e2e4', 'f7f6', 'd1h5']);
  assert.equal(G.actionPermise(E), false);
  assert.equal(G.jouerCoup(E, 's5'), null);
  assert.equal(G.jouerCoup(G.creerPartie(), 's5'), null);
});

test('séisme : l’ordinateur peut secouer, la partie se rejoue et s’analyse', () => {
  const Z = G.creerPartie({ variante: 'seisme' });
  for (let i = 0; i < 60 && !Z.fin; i++) {
    const c = coupOrdinateur(Z.pos, i % 2 ? 0 : 2, { variante: Z.v, graine: i, temps: 300 });
    assert.ok(G.jouerCoup(Z, c.coup), `coup ${i}`);
  }
  const R = G.rejouer({ depart: Z.depart, coups: G.historiqueUci(Z), variante: 'seisme' });
  assert.equal(G.fen(R), G.fen(Z));
  // Un joueur très en retard tente sa chance.
  const L = G.creerPartie({ variante: 'seisme', fen: 'qqqqk3/8/8/8/8/8/PPPP4/4K3 w - - 0 1' });
  assert.match(String(coupOrdinateur(L.pos, 3, { variante: L.v, graine: 3 }).coup), /^s\d+$/);
  const A = analyserPartie({ depart: P.FEN_DEPART, coups: ['e2e4', 's77', 'd2d4'], variante: 'seisme' }, { prof: 2 });
  assert.equal(A.coups[1].note, 'hasard');
});

test('en ligne : le séisme tiré par le serveur, la graine du client refusée', () => {
  serveur.vider();
  const a = boite(), b = boite();
  serveur.handleOpen(a); serveur.handleOpen(b);
  serveur.handleMessage(a, { t: 'creer', nom: 'Ana', couleur: 'blanc', variante: 'seisme' });
  serveur.handleMessage(b, { t: 'rejoindre', code: a.dernier('etat').code, nom: 'Bob' });
  serveur.handleMessage(a, { t: 'coup', uci: 's123', n: 0 });
  assert.equal(a.dernier('erreur').msg, 'Coup refusé.');
  serveur.handleMessage(a, { t: 'coup', uci: 's', n: 0 });
  const e = b.dernier('etat');
  assert.match(e.coups[0], /^s\d+$/);
  assert.equal(e.variante, 'seisme');
  // Le client rejoue la même secousse.
  const Pt = G.rejouer({ depart: e.depart, coups: e.coups, variante: 'seisme' });
  assert.equal(Pt.coups.length, 1);
  serveur.vider();
});

test('analyse : une dame donnée reste une gaffe même dans une partie déjà gagnée', () => {
  const A = analyserPartie({ depart: '3rk3/8/8/8/8/8/1P6/QQ2K2R w - - 0 1', coups: ['a1a8', 'd8a8', 'h1h8', 'a8h8'], variante: 'classique' }, { prof: 4 });
  assert.equal(A.coups[0].note, 'gaffe');
  assert.equal(A.coups[2].note, 'gaffe');
  assert.ok(A.bilan[P.BLANC].precision < 50);
});

test('séisme : pas deux séismes de suite pour le même joueur', () => {
  const Pt = jouerTout(G.creerPartie({ variante: 'seisme' }), ['e2e4', 'e7e5', 's11']);
  assert.equal(G.actionPermise(Pt), true, 'les Noirs peuvent répondre par un séisme');
  assert.ok(G.jouerCoup(Pt, 's12'));
  assert.equal(G.actionPermise(Pt), false, 'les Blancs viennent de secouer : vrai coup obligatoire');
  assert.equal(G.jouerCoup(Pt, 's13'), null);
  const c = coupOrdinateur(Pt.pos, 2, { variante: Pt.v, graine: 4 }).coup;
  assert.equal(typeof c, 'number', 'l’ordinateur joue un vrai coup');
  assert.ok(G.jouerCoup(Pt, c));
  assert.equal(G.actionPermise(Pt), false, 'les Noirs aussi viennent de secouer');
  assert.ok(G.jouerCoup(Pt, G.legaux(Pt)[0]));
  assert.equal(G.actionPermise(Pt), true, 'après un vrai coup, le séisme revient');
});

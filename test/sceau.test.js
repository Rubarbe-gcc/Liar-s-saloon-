/**
 * SCEAU — le moteur du combat de sorciers : le déterminisme, les sorts (éclair
 * qui brise, parade qui renvoie, mur, mine, givre), la Fêlure, le Territoire
 * (signe, dôme, règles, Choc), le boss et ses phases, le bac à sable, le
 * rollback sur un faux réseau, le serveur (salle à code, partie rapide) et
 * l'équilibre des sorciers (on peut le sauter avec --test-skip-pattern="quilibr").
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { creerCombat, pas, empreinte, simuler, reparerDecor, ouvrirBataille, T, SORTS, TERRITOIRE, BATAILLE, MANCHE } from '../public/shared/sceau/combat.js';
import { SORCIERS, SORCIER, TERRITOIRES, BOSS, aTerritoire } from '../public/shared/sceau/sorciers.js';
import { SORTS_PERSO, SECRETS, eveiller, sortsDe } from '../public/shared/sceau/sorts.js';
import { FELURE, PASSIFS, REGLES_T, COMBO } from '../public/shared/sceau/regles.js';
import { creerSession } from '../public/shared/rollback.js';
import * as serveur from '../server/sceau.js';
import { creerChemin, TENUES, FINS, RIVAUX, tenueDe } from '../public/games/sceau/js/arcade.js';

/** Un duel en plein combat, les deux sorciers placés à la main. */
function face(ecart = 8, ids = ['ysolde', 'corentin']) {
  const m = creerCombat({ sorciers: ids, graine: 7, controles: ['humain', 'humain'] });
  m.phase = 'combat';
  m.c[0].x = 0; m.c[0].y = -ecart / 2;
  m.c[1].x = 0; m.c[1].y = ecart / 2;
  m.decor = [];
  return m;
}
const jouer = (m, n, a = 0, b = 0) => { const evs = []; for (let i = 0; i < n; i++) evs.push(...pas(m, [typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b])); return evs; };

test('huit sorciers inventés, chacun son Territoire', () => {
  assert.ok(SORCIERS.length >= 4);
  const noms = new Set(SORCIERS.map((s) => s.territoire.nom));
  assert.equal(noms.size, SORCIERS.length);
  for (const s of SORCIERS) {
    assert.ok(s.frappe && s.territoire.k && TERRITOIRES[s.territoire.k]);
    assert.ok(s.ia.distance > 0);
  }
  assert.ok(BOSS.megalithe.pv[2] > BOSS.megalithe.pv[0]);
});

test('déterministe : même graine, mêmes touches, même combat', () => {
  const a = creerCombat({ sorciers: ['maelle', 'selene'], graine: 42, controles: ['ia', 'ia'] });
  const b = creerCombat({ sorciers: ['maelle', 'selene'], graine: 42, controles: ['ia', 'ia'] });
  for (let i = 0; i < 3000; i++) { pas(a, [0, 0]); pas(b, [0, 0]); }
  assert.equal(empreinte(a), empreinte(b));
  assert.deepEqual(JSON.parse(JSON.stringify(a.c)), JSON.parse(JSON.stringify(b.c)));
});

test('un duel va au bout : deux manches gagnées', () => {
  const m = simuler({ sorciers: ['tobias', 'ysolde'], graine: 3 });
  assert.equal(m.phase, 'fin');
  assert.equal(Math.max(...m.victoires), MANCHE.victoires);
  assert.equal(m.gagnant, m.victoires[0] > m.victoires[1] ? 0 : 1);
});

test('se déplacer relativement à l’adversaire, sauter deux fois, esquiver', () => {
  const m = face(10);
  jouer(m, 30, T.h);
  assert.ok(m.c[0].y > -5 + 1, 'avance vers lui');
  const evs = jouer(m, 1, T.J);
  assert.ok(evs.some((e) => e.type === 'saut'));
  jouer(m, 8, 0);
  assert.ok(jouer(m, 1, T.J).some((e) => e.type === 'saut2'));
  jouer(m, 60, 0);
  assert.equal(m.c[0].z, 0);
  const d0 = m.c[0].dash;
  assert.ok(jouer(m, 1, T.D | T.d).some((e) => e.type === 'dash'));
  assert.ok(m.c[0].dash < d0 - 0.9);
  assert.ok(m.c[0].iframe > 0);
});

test('l’éclair de Corentin brise la boule de feu d’Ysolde en préparation', () => {
  const m = face(10, ['corentin', 'ysolde']);
  jouer(m, 20, 0, T.F);
  assert.equal(m.c[1].action.k, 'charge');
  const evs = jouer(m, 1, T.E, T.F);
  assert.ok(evs.some((e) => e.type === 'interrompu'));
  assert.equal(m.c[1].action, null);
  assert.ok(m.c[1].pv < m.c[1].pvMax);
});

test('la boule de feu chargée part plus forte', () => {
  const m = face(10);
  jouer(m, 80, T.F);
  const evs = jouer(m, 2, 0, 0);
  const p = m.proj.find((x) => x.k === 'feu');
  assert.ok(evs.some((e) => e.type === 'tir' && e.nom === 'feu'));
  assert.ok(p.charge > 0.95);
  const avant = m.c[1].pv;
  jouer(m, 60);
  assert.ok(m.c[1].pv <= avant - 20, `${avant} → ${m.c[1].pv}`);
});

test('le bouclier levé au dernier moment renvoie le projectile', () => {
  const m = face(10, ['ysolde', 'maelle']);
  jouer(m, 1, 0, T.F);           // une lance de givre part vers le joueur 0
  const p = m.proj[0];
  // On attend qu'il soit tout près, puis on lève le bouclier.
  let i = 0;
  while (m.proj.length && Math.abs(m.proj[0].y - m.c[0].y) > 1.6 && i++ < 60) pas(m, [0, 0]);
  const evs = jouer(m, 6, T.B);
  assert.ok(evs.some((e) => e.type === 'parade'), 'parade');
  assert.equal(p.e, 0, 'le projectile est à nous');
  assert.equal(m.c[0].pv, m.c[0].pvMax);
  const pv1 = m.c[1].pv;
  jouer(m, 60);
  assert.ok(m.c[1].pv < pv1, 'il repart vers son lanceur');
});

test('le bouclier tenu trop tôt bloque sans renvoyer', () => {
  const m = face(10, ['ysolde', 'maelle']);
  jouer(m, 1, T.B, T.F);
  const evs = jouer(m, 40, T.B);
  assert.ok(evs.some((e) => e.type === 'bloque'));
  assert.ok(!evs.some((e) => e.type === 'parade'));
  assert.equal(m.c[0].pv, m.c[0].pvMax);
});

test('le rempart de Tobias arrête l’éclair ; il s’abîme', () => {
  const m = face(10, ['tobias', 'corentin']);
  jouer(m, 1, T.I);
  assert.equal(m.murs.length, 1);
  jouer(m, 20);
  const evs = jouer(m, 1, 0, T.E);
  assert.ok(evs.some((e) => e.type === 'eclair' && e.texte === 'rate'));
  assert.equal(m.c[0].pv, m.c[0].pvMax);
  assert.ok(m.murs[0].pv < m.murs[0].pvMax);
});

test('la mine d’encre de Sélène saute sous l’adversaire', () => {
  const m = face(10, ['selene', 'ysolde']);
  jouer(m, 1, T.F);
  jouer(m, SORTS.mine.arme + 2);
  // L'adversaire marche dessus.
  const evs = jouer(m, 120, 0, T.h);
  assert.ok(evs.some((e) => e.type === 'mine-boom'));
  assert.ok(m.c[1].pv < m.c[1].pvMax);
});

test('la lance de givre de Maëlle ralentit', () => {
  const m = face(8, ['maelle', 'ysolde']);
  jouer(m, 1, T.F);
  jouer(m, 30);
  assert.ok(m.c[1].lent > 0);
  assert.ok(m.c[1].pv < m.c[1].pvMax);
});

test('la Fêlure : relancer la frappe pile quand le coup touche', () => {
  const m = face(1.6);
  const c = m.c[0];
  jouer(m, 1, T.A);
  // On attend l'image juste avant l'impact, puis on relance.
  while (c.action && c.action.t < c.action.impact - 1) pas(m, [0, 0]);
  const evs = jouer(m, 1, T.A);
  assert.ok(evs.some((e) => e.type === 'touche'));
  assert.equal(c.suiteFelure, true);
  const evs2 = jouer(m, 40);
  const f = evs2.find((e) => e.type === 'felure');
  assert.ok(f, 'Fêlure');
  assert.ok(c.eveil > 0, 'Éveil');
  assert.ok(f.dg >= 6 * FELURE.mult * SORCIER.ysolde.mult.frappe - 0.01);
});

test('marteler la frappe ne donne pas de Fêlure', () => {
  const m = face(1.6);
  const evs = jouer(m, 200, (i) => (i % 2 ? T.A : 0));
  assert.ok(evs.some((e) => e.type === 'touche' && e.nom === 'frappe'));
  assert.ok(!evs.some((e) => e.type === 'felure'));
});

test('le Territoire : signe, dôme (le monde attend), règles, fin', () => {
  const m = face(10, ['maelle', 'corentin']);
  m.c[0].jauge = 100;
  let evs = jouer(m, 1, T.U);
  assert.ok(evs.some((e) => e.type === 'signe'));
  evs = jouer(m, TERRITOIRE.signe + 2);
  assert.ok(evs.some((e) => e.type === 'territoire' && e.nom === 'lac'));
  assert.equal(m.territoire.phase, 'dome');
  const y = m.c[1].y;
  jouer(m, TERRITOIRE.dome - 10, 0, T.b);
  assert.equal(m.c[1].y, y, 'figé pendant la cinématique');
  evs = jouer(m, 12);
  assert.ok(evs.some((e) => e.type === 'territoire-actif'));
  // Le Lac Immobile : pas d'esquive, enlisé.
  assert.ok(!jouer(m, 1, 0, T.D).some((e) => e.type === 'dash'));
  // Ses coups touchent forcément : le bouclier n'y peut rien.
  jouer(m, 30, 0, T.B);
  const pv = m.c[1].pv;
  jouer(m, 30, (i) => (i === 0 ? T.F : 0), T.B);
  assert.ok(m.c[1].pv < pv);
  evs = jouer(m, TERRITOIRE.duree);
  assert.ok(evs.some((e) => e.type === 'territoire-fin'));
  assert.equal(m.territoire, null);
});

test('l’éclair brise le signe du Territoire', () => {
  const m = face(10, ['corentin', 'ysolde']);
  m.c[1].jauge = 100;
  jouer(m, 1, 0, T.U);
  jouer(m, 10);
  const evs = jouer(m, 1, T.E);
  assert.ok(evs.some((e) => e.type === 'sceau-brise'));
  assert.equal(m.territoire, null);
  assert.equal(m.c[1].jauge, TERRITOIRE.brise);
});

test('deux Territoires : le Choc, le plus rapide gagne', () => {
  const m = face(10, ['tobias', 'selene']);
  m.c[0].jauge = 100; m.c[1].jauge = 100;
  jouer(m, 1, T.U);
  const evs = jouer(m, 1, 0, T.U);
  assert.ok(evs.some((e) => e.type === 'choc'));
  // Le joueur 1 tape deux fois plus vite.
  const fin = jouer(m, TERRITOIRE.choc + 2, (i) => (i % 4 === 0 ? T.J : 0), (i) => (i % 2 === 0 ? T.J : 0));
  const r = fin.find((e) => e.type === 'choc-fin');
  assert.equal(r.joueur, 1);
  // Puis seul le Territoire du gagnant s'ouvre (Sélène) ; celui de Tobias se brise, il est sonné.
  assert.ok(fin.some((e) => e.type === 'territoire' && e.joueur === 1) && fin.some((e) => e.type === 'sceau-brise' && e.joueur === 0));
  assert.equal(m.territoire.phase, 'dome');
  assert.equal(m.territoire.e, 1);
  assert.equal(m.territoire.k, 'encre');
  assert.equal(m.c[0].jauge, 0);
  assert.ok(m.c[0].etourdi > 0);
  jouer(m, TERRITOIRE.dome + 2, 0, 0);
  assert.equal(m.territoire.phase, 'actif');
  assert.equal(m.territoire.k, 'encre');
});

test('bataille de Territoires : les coups gagnent du terrain, et les sorts sont éveillés', () => {
  const m = face(1.6, ['ysolde', 'corentin']);
  m.phase = 'combat';
  ouvrirBataille(m, 0, 0.5);
  assert.equal(m.territoire.phase, 'bataille');
  const em0 = m.territoire.em;
  // Le joueur 1 frappe : la part du joueur 0 baisse.
  jouer(m, 40, 0, (i) => (i % 12 === 0 ? T.A : 0));
  assert.ok(m.territoire.em < em0, 'les coups du joueur 1 font reculer le Territoire du joueur 0');
});

test('le boss : des phases, il accélère ; on garde le temps', () => {
  const m = creerCombat({ mode: 'boss', sorciers: ['ysolde'], difficulte: 1, controles: ['humain'] });
  const b = m.c[1];
  m.phase = 'combat';
  b.pv = b.pvMax * 0.6;
  let evs = jouer(m, 2);
  assert.ok(evs.some((e) => e.type === 'phase' && e.n === 2));
  b.pv = b.pvMax * 0.3;
  evs = jouer(m, 2);
  assert.ok(evs.some((e) => e.type === 'phase' && e.n === 3));
  b.pv = 1;
  m.c[0].x = b.x; m.c[0].y = b.y - 3;
  for (let i = 0; i < 300 && m.phase !== 'fin'; i++) pas(m, [i % 2 ? T.E : 0, 0]);
  assert.equal(m.phase, 'fin');
  assert.equal(m.resultat.gagnant, 0);
  assert.ok(m.resultat.temps > 0);
});

test('le boss : ses ondes se sautent, son rocher se renvoie', () => {
  const m = creerCombat({ mode: 'boss', sorciers: ['corentin'], difficulte: 1, controles: ['humain'] });
  m.phase = 'combat';
  m.ondes.push({ id: 99, x: 0, y: 0, r: 2, v: 10, dg: 14, touche: false });
  m.c[0].x = 0; m.c[0].y = -6;
  m.c[1].attente = 9999;
  // Sauter au bon moment.
  const evs = jouer(m, 60, (i) => (i === 12 ? T.J : 0));
  assert.ok(!evs.some((e) => e.type === 'touche' && e.joueur === 0));
  assert.equal(m.c[0].pv, m.c[0].pvMax);
  // Le rocher renvoyé fait très mal.
  m.c[1].action = null;
  m.c[1].pv = m.c[1].pvMax;
  m.proj = [];
  m.c[1].fx = 0; m.c[1].fy = -1;
  m.c[1].attente = 0;
  m.c[1].derniere = 'onde';
  let parade = false;
  for (let i = 0; i < 400 && !parade; i++) {
    const p = m.proj.find((x) => x.k === 'rocher');
    const pres = p && Math.sqrt((p.x - m.c[0].x) ** 2 + (p.y - m.c[0].y) ** 2) < 2.6;
    parade = pas(m, [pres ? T.B : 0, 0]).some((e) => e.type === 'parade');
    if (!p) m.c[1].attente = Math.min(m.c[1].attente, 1);
  }
  assert.ok(parade, 'parade du rocher');
  const pv = m.c[1].pv;
  jouer(m, 90);
  assert.ok(m.c[1].pv <= pv - 50, `${pv} → ${m.c[1].pv}`);
});

test('les deux boss, à trois difficultés, vont au bout', () => {
  for (const boss of Object.keys(BOSS)) for (const d of [0, 1, 2]) {
    const m = simuler({ mode: 'boss', sorciers: ['selene'], boss, difficulte: d, graine: 11 });
    assert.equal(m.phase, 'fin', boss + ' ' + d);
  }
});

test('le bac à sable : le décor se casse, le mannequin se relève', () => {
  const m = creerCombat({ mode: 'bac', sorciers: ['ysolde'], controles: ['humain'] });
  m.phase = 'combat';
  assert.equal(m.c[1].kind, 'mannequin');
  const nb = m.decor.length;
  assert.ok(nb >= 20);
  // Une stèle entre le sorcier et le mannequin : les éclairs la cassent, puis passent.
  const caisse = m.decor.find((o) => o.k === 'stele');
  caisse.x = 0; caisse.y = 0;
  m.c[0].x = 0; m.c[0].y = -6; m.c[1].x = 0; m.c[1].y = 6;
  let evs = jouer(m, 120, (i) => (i % 2 === 0 ? T.E : 0));
  assert.ok(evs.some((e) => e.type === 'decor-brise' && e.n === caisse.id));
  m.c[1].pv = 1;
  evs = jouer(m, 200, (i) => (i % 2 === 0 ? T.E : 0));
  assert.ok(evs.some((e) => e.type === 'ko'));
  assert.ok(evs.some((e) => e.type === 'releve'));
  reparerDecor(m);
  assert.ok(m.decor.every((o) => o.pv === o.pvMax));
});

test('le rollback : deux appareils sur un faux réseau finissent pareil', () => {
  const graine = 77;
  const mk = () => creerCombat({ sorciers: ['corentin', 'tobias'], graine, controles: ['humain', 'humain'] });
  const etats = [mk(), mk()];
  const files = [[], []];
  const S = [0, 1].map((n) => creerSession({ n, etat: etats[n], pas: (c, e) => pas(c, e), empreinte, fenetre: 30, redondance: 64, rythmeDoux: true }));
  let alea = 5;
  const R = () => { alea = (alea * 1103515245 + 12345) & 0x7fffffff; return alea / 0x7fffffff; };
  const touches = [0, 0];
  for (let f = 0; f < 1500; f++) {
    for (let n = 0; n < 2; n++) {
      if (R() < 0.08) touches[n] = [T.h, T.g | T.A, T.d | T.E, T.F, T.B, T.J, T.D | T.b, T.I, T.N, 0][Math.floor(R() * 10)];
      const r = S[n].avancer(touches[n]);
      files[1 - n].push({ quand: f + 3 + Math.floor(R() * 6), m: r.envoi });
    }
    for (let n = 0; n < 2; n++) {
      const pret = files[n].filter((x) => x.quand <= f);
      files[n] = files[n].filter((x) => x.quand > f);
      for (const x of pret) S[n].recevoir(x.m);
    }
  }
  for (let k = 0; k < 40; k++) for (let n = 0; n < 2; n++) { for (const x of files[n]) S[n].recevoir(x.m); files[n] = []; const r = S[n].avancer(0); files[1 - n].push({ m: r.envoi }); }
  const f = Math.min(S[0].confirmees, S[1].confirmees);
  assert.ok(f > 1000);
  assert.ok(S[0].stats.retours > 0, 'il a fallu corriger');
});

/* ---------------- Le serveur ---------------- */

let idClient = 0;
function client() {
  const recu = [];
  const conn = { id: `s${++idClient}`, send: (m) => recu.push(m), close() {} };
  serveur.handleOpen(conn);
  return { conn, recu, dit: (m) => serveur.handleMessage(conn, m), dernier: (t) => [...recu].reverse().find((m) => m.t === t) };
}

test('le serveur : salle à code, sorciers, prêts, touches sur 14 bits', () => {
  const a = client(), b = client();
  a.dit({ t: 'creer', nom: 'Ana' });
  const code = a.dernier('salle').code;
  b.dit({ t: 'rejoindre', code, nom: 'Bob' });
  assert.equal(b.dernier('salon').n, 1);
  a.dit({ t: 'equipe', equipe: 'ysolde' });
  b.dit({ t: 'equipe', equipe: 'ysolde' });
  assert.match(b.dernier('erreur').msg, /sorcier/);
  b.dit({ t: 'equipe', equipe: 'pas-un-sorcier' });
  b.dit({ t: 'equipe', equipe: 'maelle', tenue: true });
  a.dit({ t: 'pret' }); b.dit({ t: 'pret' });
  const d = a.dernier('debut');
  assert.deepEqual(d.equipes, ['ysolde', 'maelle']);
  assert.deepEqual(d.tenues, [false, true], 'la tenue de chacun');
  assert.equal(d.g, 'sceau');
  a.dit({ t: 'entrees', f: 10, e: [T.U | T.I, 0xffff] });
  assert.deepEqual(b.dernier('entrees').e, [T.U | T.I, 0x3fff]);
  a.dit({ t: 'quitter' });
  assert.ok(b.dernier('parti'));
});

test('le serveur : la partie rapide réunit les deux premiers', () => {
  const a = client(), b = client(), c = client();
  a.dit({ t: 'rapide', nom: 'A' });
  assert.equal(a.dernier('salle').rapide, true);
  b.dit({ t: 'rapide', nom: 'B' });
  assert.equal(a.dernier('salon').noms[1], 'B');
  assert.equal(b.dernier('salon').n, 1);
  // Le suivant attend à son tour ; s'il s'en va, la file se vide.
  c.dit({ t: 'rapide', nom: 'C' });
  assert.ok(c.dernier('salle').rapide);
  c.dit({ t: 'quitter' });
  const d = client();
  d.dit({ t: 'rapide', nom: 'D' });
  assert.ok(d.dernier('salle'), 'personne n’attend plus : D attend');
  assert.ok(!d.dernier('salon'));
  for (const x of [a, b, d]) x.dit({ t: 'quitter' });
});

/* ---------------- Bastien, Isaure, Aldric ---------------- */

const ouvrir = (m, e, k) => { m.territoire = { e, k, phase: 'actif', t: 0, ticks: 0 }; };

test('Bastien : la résonance monte à chaque coup qui touche, puis retombe', () => {
  const m = face(2.2, ['bastien', 'tobias']);
  const evs = jouer(m, 100, (i) => (i % 22 === 0 ? T.A : 0));
  const n = Math.max(0, ...evs.filter((e) => e.type === 'resonance').map((e) => e.n));
  assert.ok(n >= 3, `résonance ${n}`);
  jouer(m, PASSIFS.resonance.tient + 5);
  assert.equal(m.c[0].reso, 0);
});

test('L’Arène des Échos : le coup refrappe une demi-seconde plus tard', () => {
  const m = face(2.2, ['bastien', 'tobias']);
  ouvrir(m, 0, 'echos');
  let evs = jouer(m, 12, (i) => (i === 0 ? T.A : 0));
  assert.ok(evs.some((e) => e.type === 'touche' && e.joueur === 1));
  const pv = m.c[1].pv;
  evs = jouer(m, PASSIFS.echos.delai + 2);
  assert.ok(evs.some((e) => e.type === 'echo'));
  assert.ok(m.c[1].pv < pv, 'l’écho fait mal');
});

test('Isaure : le sort lancé sur elle se met en orbite, Sort 1 le relance', () => {
  const m = face(10, ['ysolde', 'isaure']);
  jouer(m, 30, T.F);
  let evs = jouer(m, 40);
  assert.ok(evs.some((e) => e.type === 'capture'));
  assert.ok(m.c[1].orbite);
  assert.equal(m.c[1].pv, m.c[1].pvMax);
  const pv = m.c[0].pv;
  evs = jouer(m, 1, 0, T.E);
  assert.ok(evs.some((e) => e.type === 'relance'));
  assert.equal(m.c[1].orbite, null);
  jouer(m, 40);
  assert.ok(m.c[0].pv < pv, 'le sort relancé touche son lanceur');
});

test('Le Puits des Étoiles : l’adversaire flotte et glisse ; Isaure saute dans son dos', () => {
  const m = face(10, ['ysolde', 'isaure']);
  const normal = face(10, ['ysolde', 'isaure']);
  ouvrir(m, 1, 'puits');
  jouer(m, 1, T.J); jouer(normal, 1, T.J);
  jouer(m, 40); jouer(normal, 40);
  assert.ok(normal.c[0].sol && !m.c[0].sol, 'il flotte encore');
  assert.ok(m.c[0].y > normal.c[0].y, 'il glisse vers elle');
  const evs = jouer(m, 1, 0, T.D);
  assert.ok(evs.some((e) => e.type === 'teleport'));
  assert.ok(m.c[1].y < m.c[0].y, 'elle est passée dans son dos');
});

test('Aldric : son éclat ricoche sur un pilier', () => {
  const m = face(10, ['aldric', 'ysolde']);
  m.decor = [{ id: 999, k: 'pilier', x: 0, y: 0, r: 0.8, h: 5, pv: 70, pvMax: 70, casse: 0 }];
  jouer(m, 1, T.E);
  const evs = jouer(m, 25);
  assert.ok(evs.some((e) => e.type === 'ricochet'));
  assert.ok(m.proj.length === 1 || evs.some((e) => e.type === 'touche'), 'il continue après le rebond');
});

test('Le Palais des Miroirs : chaque sort part deux fois, depuis un reflet', () => {
  const m = face(10, ['aldric', 'ysolde']);
  ouvrir(m, 0, 'miroirs');
  let evs = jouer(m, 1, T.E);
  assert.equal(evs.filter((e) => e.type === 'tir').length, 2);
  assert.ok(evs.some((e) => e.type === 'tir' && e.texte === 'reflet'));
  assert.ok(m.proj.some((p) => p.reflet));
  jouer(m, 30);
  evs = jouer(m, 1, T.F);
  assert.ok(evs.some((e) => e.type === 'eclair' && e.texte === 'reflet'));
});

test('Lysandre : sa frappe fait saigner, et le saignement abîme peu à peu', () => {
  const m = face(1.6, ['lysandre', 'ysolde']);
  jouer(m, 30, T.A);
  assert.ok(m.c[1].saigne, 'il saigne');
  const pv = m.c[1].pv;
  const evs = jouer(m, 70);
  assert.ok(evs.some((e) => e.type === 'saigne'));
  assert.ok(m.c[1].pv < pv);
});

test('Le Champ des Mille Épées : des épées tombent du ciel', () => {
  const m = face(8, ['lysandre', 'ysolde']);
  ouvrir(m, 0, 'epees');
  const evs = jouer(m, 30);
  assert.ok(evs.some((e) => e.type === 'tir' && e.texte === 'ciel'));
  assert.ok(m.proj.some((p) => p.k === 'epee' && p.chute));
});

test('Ilian : le portail ressort dans le dos de l’adversaire', () => {
  const m = face(10, ['ilian', 'ysolde']);
  const evs = jouer(m, 1, T.E);
  assert.ok(evs.some((e) => e.type === 'tir' && e.texte === 'portail'));
  assert.ok(m.proj.length > 0 && m.proj[0].y > m.c[1].y, 'derrière lui');
});

test('L’Horizon Plié : un sort qui approche d’Ilian est avalé par un portail', () => {
  const m = face(8, ['ilian', 'ysolde']);
  ouvrir(m, 0, 'horizon');
  const evs = jouer(m, 60, 0, (i) => (i === 0 ? T.E : 0));
  assert.ok(evs.some((e) => e.type === 'portail'));
});

test('L’Atelier des Formes : l’adversaire se fige peu à peu', () => {
  const m = face(8, ['vesna', 'ysolde']);
  ouvrir(m, 0, 'atelier');
  jouer(m, 5);
  assert.ok(m.c[1].lent > 0);
  const k0 = m.c[1].lentK;
  m.territoire.t = 300;
  jouer(m, 5);
  assert.ok(m.c[1].lentK > k0, 'de plus en plus lent');
});

test('Le Jardin des Ronces : une ronce jaillit sous l’adversaire immobile, Oriane reprend des forces', () => {
  const m = face(8, ['oriane', 'ysolde']);
  m.c[0].pv = 50;
  ouvrir(m, 0, 'jardin');
  const evs = jouer(m, 60);
  assert.ok(evs.some((e) => e.type === 'ronce' && e.texte === 'pousse'));
  assert.ok(evs.some((e) => e.type === 'touche' && e.nom === 'ronce'), 'la ronce touche');
  assert.ok(m.c[1].lent > 0, 'retenu');
  assert.ok(m.c[0].pv > 50, 'soignée');
});

test('Le Sablier Renversé : l’adversaire ralenti, les sorts reviennent deux fois plus vite', () => {
  const m = face(8, ['gaspard', 'ysolde']);
  ouvrir(m, 0, 'clepsydre');
  jouer(m, 3);
  assert.ok(m.c[1].lent > 0 && m.c[1].lentK >= 0.35);
  jouer(m, 1, T.E);
  assert.ok(m.c[0].rec.s0 <= Math.round(64 * 0.5) + 1, 'recharge réduite');
});

test('La Nuit de la Meute : des loups-esprits chassent l’adversaire', () => {
  const m = face(8, ['nell', 'ysolde']);
  ouvrir(m, 0, 'meute');
  const evs = jouer(m, 40);
  assert.ok(evs.some((e) => e.type === 'tir' && e.texte === 'meute'));
  assert.ok(m.proj.some((p) => p.k === 'loup' && p.e === 0));
});

/* ---------------- Les sorts de chacun ---------------- */

test('chaque sorcier a quatre sorts à lui, aucun en commun', () => {
  const vus = new Set();
  for (const s of SORCIERS) {
    assert.equal(s.sorts.length, 4, s.id);
    for (const id of s.sorts) {
      assert.ok(SORTS_PERSO[id], id);
      assert.ok(!vus.has(id), `${id} est déjà pris`);
      vus.add(id);
    }
  }
});

test('tous les sorts partent (120), chacun avec sa recharge', () => {
  for (const s of SORCIERS) {
    [T.E, T.F, T.I, T.M].forEach((bit, i) => {
      const m = face(4, [s.id, 'tobias']);
      let parti = false;
      for (let k = 0; k < 70 && !parti; k++) { pas(m, [k < 60 ? bit : 0, 0]); parti = m.c[0].rec['s' + i] > 0; }
      assert.ok(parti, `${s.id} sort ${i + 1}`);
    });
  }
});

test('le séisme de Tobias : une onde au sol, qu’on saute', () => {
  const m = face(6, ['tobias', 'ysolde']);
  jouer(m, 1, T.M);
  assert.equal(m.ondes.length, 1);
  jouer(m, 40);
  assert.ok(m.c[1].pv < m.c[1].pvMax, 'touché au sol');
  const m2 = face(6, ['tobias', 'ysolde']);
  jouer(m2, 1, T.M);
  jouer(m2, 40, 0, (i) => (i === 14 ? T.J : 0));
  assert.equal(m2.c[1].pv, m2.c[1].pvMax, 'sauté');
});

test('la paume de Bastien : un souffle de près, rien de loin', () => {
  const m = face(3, ['bastien', 'ysolde']);
  assert.ok(jouer(m, 2, T.E).some((e) => e.type === 'souffle'));
  assert.ok(m.c[1].pv < m.c[1].pvMax);
  const loin = face(9, ['bastien', 'ysolde']);
  jouer(loin, 2, T.E);
  assert.equal(loin.c[1].pv, loin.c[1].pvMax);
});

test('la garde de Bastien contre une frappe', () => {
  const m = face(1.6, ['bastien', 'ysolde']);
  jouer(m, 1, T.M, T.A);
  const evs = jouer(m, 30);
  assert.ok(evs.some((e) => e.type === 'contre'));
  assert.equal(m.c[0].pv, m.c[0].pvMax);
  assert.ok(m.c[1].pv < m.c[1].pvMax);
});

test('le fil de Sélène attire l’adversaire', () => {
  const m = face(9, ['selene', 'ysolde']);
  const evs = jouer(m, 1, T.I);
  assert.ok(evs.some((e) => e.type === 'attire' && e.texte === 'touche'));
  assert.ok(m.c[1].y - m.c[0].y < 4);
});

test('le petit puits d’Isaure : une zone qui attire, puis s’efface', () => {
  const m = face(8, ['isaure', 'ysolde']);
  jouer(m, 1, T.F);
  assert.equal(m.zones.length, 1);
  const z = m.zones[0];
  m.c[1].x = z.x + 2;
  jouer(m, 20);
  assert.ok(Math.abs(m.c[1].x - z.x) < 2, 'attiré vers le centre');
  jouer(m, SORTS_PERSO.puits.vie);
  assert.equal(m.zones.length, 0);
});

test('les bonds : Corentin avance d’un coup, Isaure passe dans le dos', () => {
  const m = face(10, ['corentin', 'ysolde']);
  const y0 = m.c[0].y;
  jouer(m, 2, T.M | T.h);
  assert.ok(m.c[0].y > y0 + 3);
  const n = face(6, ['isaure', 'ysolde']);
  assert.ok(jouer(n, 2, T.M).some((e) => e.type === 'teleport'));
  assert.ok(n.c[0].y > n.c[1].y, 'derrière lui');
});

/* ---------------- L'équilibre ---------------- */

test('équilibre des sorciers (IA contre IA)', () => {
  const ids = SORCIERS.map((s) => s.id);
  const gagnes = Object.fromEntries(ids.map((i) => [i, 0]));
  const joues = Object.fromEntries(ids.map((i) => [i, 0]));
  let g = 1;
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    for (let k = 0; k < 4; k++) {
      const m = simuler({ sorciers: [a, b], graine: g++ });
      joues[a] += 1; joues[b] += 1;
      gagnes[m.gagnant === 0 ? a : b] += 1;
    }
  }
  for (const i of ids) {
    const p = gagnes[i] / joues[i];
    assert.ok(p > 0.25 && p < 0.75, `${i} : ${Math.round(p * 100)} %`);
  }
});

test('Chemin des Sceaux : quatre adversaires différents, jamais soi-même, puis le boss ; une tenue et une fin pour chacun', () => {
  for (const s of SORCIERS) {
    assert.ok(TENUES[s.id] && FINS[s.id], s.id);
    const r = RIVAUX[s.id];
    assert.ok(r && r.id !== s.id && SORCIERS.some((x) => x.id === r.id) && r.moi && r.lui && r.chute, s.id);
    const t = tenueDe(s, true);
    assert.equal(t.id, s.id);
    assert.equal(t.couleurs.peau, s.couleurs.peau);
    assert.notEqual(t.couleurs.accent, s.couleurs.accent);
    for (let d = 0; d < 3; d++) {
      let g = 7 + d; const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
      const ch = creerChemin(s.id, d, alea, () => true);
      assert.equal(ch.etapes.length, 5);
      const ids = ch.etapes.slice(0, 4).map((e) => e.id);
      assert.equal(new Set(ids).size, 4);
      assert.ok(!ids.includes(s.id));
      assert.ok(ch.etapes[4].k === 'boss' && BOSS[ch.etapes[4].id] && ch.etapes[4].diff === d);
      for (const e of ch.etapes.slice(0, 4)) assert.ok(e.niveau >= 0 && e.niveau <= 2);
      // Le rival attend au quatrième duel, et lui seul.
      assert.equal(ch.etapes[3].id, RIVAUX[s.id].id);
      assert.deepEqual(ch.etapes.map((e) => !!e.rival), [false, false, false, true, false]);
    }
  }
  assert.equal(tenueDe(SORCIERS[0], false), SORCIERS[0]);
});

test('les arènes : obstacles dans le cercle, symétriques, loin des départs ; un combat va au bout', async () => {
  const { ARENES, ARENES_IDS } = await import('../public/shared/sceau/arenes.js');
  assert.equal(ARENES_IDS.length, 20);
  for (const id of ARENES_IDS) {
    const m = creerCombat({ mode: 'duel', sorciers: ['ysolde', 'corentin'], graine: 3, controles: ['ia', 'ia'], arene: id });
    assert.equal(m.arene, id);
    assert.equal(m.decor.length, ARENES[id].decor.length);
    const cle = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;
    const ici = new Set(m.decor.map((o) => o.k + cle(o.x, o.y)));
    for (const o of m.decor) {
      assert.ok(Math.hypot(o.x, o.y) + o.r < m.R - 1, `${id} : obstacle hors du cercle`);
      assert.ok(ici.has(o.k + cle(o.x, -o.y)), `${id} : pas symétrique`);
      for (const c of m.c) assert.ok(Math.hypot(o.x - c.x, o.y - c.y) > o.r + 1, `${id} : obstacle sur un départ`);
    }
  }
  assert.equal(creerCombat({ arene: 'nimporte' }).arene, 'cirque');
  const m = simuler({ mode: 'duel', sorciers: ['nell', 'gaspard'], graine: 5, arene: 'toits' });
  assert.equal(m.phase, 'fin');
});

test('les Territoires à règles (REGLES_T) : chacun agit et le combat reste sain', () => {
  assert.equal(SORCIERS.length, 35);
  for (const s of SORCIERS) {
    const k = s.territoire.cle ?? s.territoire.k ?? s.territoire.id;
    if (!REGLES_T[k]) continue;
    const rt = REGLES_T[k];
    const m = face(8, [s.id, 'tobias']);
    ouvrir(m, 0, k);
    const evs = jouer(m, 150);
    for (const c of m.c) for (const v of [c.x, c.y, c.pv]) assert.ok(Number.isFinite(v), `${k} : nombre cassé`);
    if (rt.pluie) assert.ok(evs.some((e) => e.type === 'tir'), `${k} : la pluie tombe`);
    if (rt.piege) assert.ok(evs.some((e) => e.type === 'mine'), `${k} : les pièges sortent`);
    if (rt.lentK) assert.ok(m.c[1].lentK > 0, `${k} : l’autre est ralenti`);
    if (rt.brule || rt.pluie || rt.piege) assert.ok(m.c[1].pv < m.c[1].pvMax, `${k} : l’autre est touché`);
  }
});

test('Nébuline : le fouet se saute, la perle se renvoie, le plongeon retombe sur la marque', () => {
  const boss = (k, ecart = 4) => {
    const m = creerCombat({ mode: 'boss', sorciers: ['ysolde'], controles: ['humain'], boss: 'meduse', difficulte: 1, graine: 5 });
    m.phase = 'combat'; m.decor = [];
    m.c[0].x = 0; m.c[0].y = -ecart / 2; m.c[1].x = 0; m.c[1].y = ecart / 2; m.c[1].fx = 0; m.c[1].fy = -1;
    m.c[1].attente = 0; m.c[1].action = { k, t: 0, armer: 20, fin: 30, n: 0 };
    return m;
  };
  // Le fouet : touché au sol, raté en l'air.
  let m = boss('fouet');
  jouer(m, 25);
  assert.ok(m.c[0].pv < m.c[0].pvMax, 'fouetté');
  m = boss('fouet');
  jouer(m, 25, (i) => (i === 10 ? T.J : 0));
  assert.equal(m.c[0].pv, m.c[0].pvMax, 'sauté');
  // Les perles : renvoyées au bouclier, elles sonnent la méduse.
  m = boss('perles', 9);
  const evs = jouer(m, 120, () => (m.proj.some((p) => p.e === 1 && Math.sqrt((p.x - m.c[0].x) ** 2 + (p.y - m.c[0].y) ** 2) < 1.9) ? T.B : 0));
  assert.ok(evs.some((e) => e.type === 'boss-perles'));
  assert.ok(evs.some((e) => e.type === 'boss-sonne') || evs.some((e) => e.type === 'parade'), 'une perle parée');
  // Le plongeon : la marque, puis elle retombe dessus.
  m = boss('plonge', 10);
  m.c[1].action = null; m.c[1].attente = 0;
  m.c[1].derniere = 'x';
  let vu = null;
  for (let i = 0; i < 400 && !vu; i++) { for (const e of pas(m, [0, 0])) if (e.type === 'boss-plonge') vu = e; if (m.c[1].action && m.c[1].action.k !== 'plonge') { m.c[1].action = null; m.c[1].attente = 0; } }
  if (vu) assert.ok(Math.abs(vu.x - m.c[1].x) < 0.01 && Math.abs(vu.y - m.c[1].y) < 0.01);
});

test('les combos : une autre attaque, assez vite, monte le combo et les dégâts ; un gros coup reçu le casse', () => {
  const m = face(2, ['corentin', 'tobias']);
  const c = m.c[0];
  // La frappe puis un éclair : le combo monte.
  jouer(m, 30, (i) => (i === 0 ? T.A : 0));
  assert.ok(m.c[1].pv < m.c[1].pvMax, 'frappé');
  const avant = m.c[1].pv;
  const evs = jouer(m, 20, (i) => (i === 0 ? T.E : 0));
  assert.ok(evs.some((e) => e.type === 'combo' && e.joueur === 0 && e.n === 2), 'combo ×2');
  assert.equal(c.combo, 1);
  assert.ok(avant - m.c[1].pv > 0);
  // Trop tard : le combo retombe.
  jouer(m, COMBO.fenetre + 5);
  jouer(m, 30, (i) => (i === 0 ? T.A : 0));
  assert.equal(c.combo, 0, 'retombé');
});

test('les sorts s’éveillent dans son Territoire ; l’ulti part jauge pleine, une fois ; le Territoire est un don', () => {
  for (const s of SORCIERS) {
    assert.ok(SECRETS[s.id] && SECRETS[s.id].nom && SECRETS[s.id].texte, `${s.id} : une technique secrète`);
    for (const sp of sortsDe(s)) {
      const e = eveiller(sp);
      assert.ok(e.eveille && e.genre === sp.genre && e.nom.endsWith('✦'));
      if (sp.dg) assert.ok(e.dg > sp.dg, `${sp.nom} plus fort`);
    }
    // L'ulti : jauge pleine, sa touche ; elle se vide (une seule fois).
    const m = face(6, [s.id, 'tobias']);
    m.c[0].ulti = 100;
    const evs = jouer(m, 200, (i) => (i % 40 === 0 ? T.R : 0));
    assert.equal(evs.filter((e) => e.type === 'secret' && e.joueur === 0).length, 1, `${s.id} : une seule fois`);
    assert.ok(m.c[1].pv < m.c[1].pvMax || m.c[1].etourdi > 0 || m.c[1].stats.parades > 0, `${s.id} : l'ulti porte`);
  }
  // Jauge pas pleine : la touche ne lance rien.
  const m = face(6, ['ysolde', 'tobias']);
  m.c[0].ulti = 99;
  assert.ok(!jouer(m, 30, (i) => (i === 0 ? T.R : 0)).some((e) => e.type === 'secret'));
  // Le Territoire est un don : sans lui, sa jauge ne monte jamais, celle de l'ulti monte plus vite.
  assert.ok(aTerritoire(SORCIER.nihil) && !aTerritoire(SORCIER.ysolde));
  const m2 = face(1.6, ['ysolde', 'tobias']);
  jouer(m2, 400, (i) => (i % 9 === 0 ? T.A : 0), (i) => (i % 9 === 4 ? T.A : 0));
  assert.equal(m2.c[0].jauge, 0);
  assert.ok(m2.c[0].ulti > m2.c[1].ulti && m2.c[1].jauge > 0, 'ulti plus rapide sans Territoire');
});

test('bac à sable : un sorcier KO se relève', () => {
  const m = creerCombat({ mode: 'bac', sorciers: ['lucie', 'aldric'], controles: ['humain', 'ia'], adversaire: 'sorcier', graine: 3 });
  assert.equal(m.c[1].kind, 'sorcier');
  for (let i = 0; i < 300; i++) pas(m, [0, 0]);
  // Le joueur tombe sous les coups de l'ordinateur, puis se relève à sa place.
  let tombe = false, releve = false;
  for (let i = 0; i < 12000 && !releve; i++) {
    const evs = pas(m, [0, 0]);
    if (evs.some((e) => e.type === 'ko' && e.joueur === 0)) tombe = true;
    if (tombe && evs.some((e) => e.type === 'releve' && e.joueur === 0)) releve = true;
  }
  assert.ok(tombe, 'le joueur doit tomber');
  assert.ok(releve, 'le joueur doit se relever');
  assert.equal(m.c[0].pv, m.c[0].pvMax);
});

test('tous les sorciers sont jouables (plus de Chronique pour en débloquer)', async () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const { estLibre, sorciersLibres } = await import('../public/games/sceau/js/arcade.js');
  assert.ok(['ninon', 'barnabe', 'salome', 'philemon', 'nihil', 'ysolde'].every(estLibre));
  assert.equal(sorciersLibres().length, SORCIERS.length);
  delete globalThis.localStorage;
});

test('le Voyage de Côme : villes, boutiques, sorts, dojo, Territoire du héros', async () => {
  const V = await import('../public/shared/sceau/voyage.js');
  const { ARENES } = await import('../public/shared/sceau/arenes.js');
  const { SORT_VIDE } = await import('../public/shared/sceau/sorts.js');
  assert.equal(V.VILLES.length, 5);
  for (const v of V.VILLES) {
    assert.ok(ARENES[v.arene], v.id);
    for (const a of [...v.combats, v.gardien]) assert.ok(SORCIER[a.id] && !SORCIER[a.id].histoire, `${v.id} : ${a.id}`);
    for (const sc of [...v.arrivee, ...v.apres]) for (const id of sc.acteurs) assert.ok(SORCIER[id], id);
    assert.equal(V.OBJETS.filter((o) => o.ville === v.n).length, 4);
  }
  for (const s of V.SORTS_HEROS) assert.ok(SORTS_PERSO[s.id], s.id);
  for (const e of V.EPREUVES) assert.ok(SORCIER[e.adv] && V.VILLE[e.ville], e.id);
  // Le héros n'est ni dans la grille ni en ligne.
  assert.ok(!SORCIERS.some((s) => s.id === V.HEROS));
  // Un profil neuf : deux sorts, pas de Territoire, l'achat, le port, l'emplacement de sort.
  let p = V.nouveauProfil();
  let s = V.definirHeros(p);
  assert.ok(s.territoire.ferme);
  assert.deepEqual(sortsDe(s).map((sp) => !!sp.vide), [false, false, true, true]);
  assert.equal(V.acheter(p, 'plume-marin').ok, false, 'pas encore à Port-Lanterne');
  let r = V.acheter(p, 'bandeau-laine');
  assert.ok(r.ok); p = r.p;
  assert.equal(p.or, 10);
  assert.equal(p.porte.chapeau, 'bandeau-laine');
  assert.ok(V.definirHeros(p).mult.pv > s.mult.pv);
  assert.equal(V.definirHeros(p).dessin.tete, 'bandeau');
  p = { ...p, or: 500 };
  r = V.acheter(p, 'cercle-craie'); p = r.p;
  assert.equal(p.equipes[2], 'cercle-craie');
  p = V.equiperSort(p, 0, 'cercle-craie');
  assert.deepEqual(p.equipes.slice(0, 3), ['cercle-craie', 'pas-trace', 'trait-craie']);
  assert.equal(V.equiperSort({ ...p, equipes: ['trait-craie', null, null, null] }, 0, null).equipes[0], 'trait-craie', 'un sort reste toujours');
  // Un combat de la ville : le héros (piloté par l'ordinateur) le joue jusqu'au bout, sans Territoire.
  V.definirHeros(p);
  const m = creerCombat({ ...V.combatVille(1, 0), controles: ['ia', 'ia'], graine: 5 });
  let g = 0, terr = false;
  while (m.phase !== 'fin' && g++ < 200000) { for (const e of pas(m, [0, 0])) if (e.type === 'signe' && e.joueur === 0) terr = true; }
  assert.equal(m.phase, 'fin');
  assert.ok(!terr, 'pas de Territoire avant le dojo');
  assert.equal(m.c[0].jauge, 0);
  // Les victoires : or, expérience, ville suivante après le Gardien.
  const w = V.gagner(p, 1, 'gardien');
  assert.equal(w.p.ville, 2);
  assert.ok(w.p.or > p.or && w.p.xp > p.xp);
  assert.ok(V.recompense(w.p, 1, 'gardien').or < V.recompense(p, 1, 'gardien').or, 'moins la seconde fois');
  // Le dojo : l'épreuve du Tableau ouvre le Territoire, qui se joue (pluie de craie au niveau 2, secret au niveau 3).
  p = V.reussir(w.p, 'tableau');
  assert.equal(p.terr, 1);
  s = V.definirHeros(p, 3);
  assert.ok(!s.territoire.ferme && s.territoire.duree === V.TABLEAU[3].duree);
  assert.ok(SECRETS[V.HEROS]);
  const m2 = creerCombat({ ...V.combatEpreuve(V.EPREUVE.tableau), controles: ['ia', 'ia'], graine: 2 });
  let actif = false, secret = false; g = 0;
  while (m2.phase !== 'fin' && g++ < 200000) for (const e of pas(m2, [0, 0])) { if (e.type === 'territoire-actif' && e.joueur === 0) actif = true; if (e.type === 'secret' && e.joueur === 0) secret = true; }
  assert.ok(actif, 'le Grand Tableau s’ouvre');
  assert.ok(secret, 'Le Dernier Trait part');
  V.definirHeros(V.nouveauProfil());
  assert.ok(!SECRETS[V.HEROS]);
  assert.ok(SORT_VIDE.vide);
  // Le profil lu du disque est réparé.
  const q = V.profilValide({ or: -5, objets: ['rien', 'mitaines'], porte: { gants: 'mitaines', chapeau: 'rien' }, equipes: ['zzz'] });
  assert.equal(q.or, 0); assert.deepEqual(q.objets, ['mitaines']); assert.deepEqual(q.porte, { gants: 'mitaines' }); assert.deepEqual(q.equipes, ['trait-craie', 'pas-trace', null, null]);
});

test('le Cinéma : la série et le film sont valides, les scènes d’action tournent, le Choc se rattrape', async () => {
  const { EPISODES, FILM, FILM1, FILMS, filmDispo, dureeDe, episodeDispo, prochainEpisode, dateEpisode } = await import('../public/shared/sceau/cinema.js');
  const { areneValide } = await import('../public/shared/sceau/arenes.js');
  const { definirHeros, nouveauProfil } = await import('../public/shared/sceau/voyage.js');
  const C2 = await import('../public/shared/sceau/cinema.js');
  const CAMS = new Set(['titre', 'large', 'ciel', 'deux', 'jeu', 'face0', 'face1', 'dos0', 'dos1', 'contre0', 'contre1', 'approche0', 'approche1', 'affrontement', ...['yeux', 'bas', 'tour', 'zenith', 'vertigo', 'crash'].flatMap((k) => [k + 0, k + 1])]);
  assert.ok(EPISODES.length >= 3);
  assert.ok(dureeDe(FILM1.scenes) >= 3600, 'le film 1 dure au moins une heure');
  assert.ok(dureeDe(FILM.scenes) >= 6900, 'le film final dure près de deux heures');
  assert.equal(FILM1.date, '2026-12-31'); assert.equal(FILM.date, '2027-02-24'); assert.equal(dateEpisode(22), '2027-02-10');
  assert.ok(!filmDispo(FILM1, '2026-12-30') && filmDispo(FILM1, '2026-12-31') && !filmDispo(FILM, '2027-02-23') && filmDispo(FILM, '2027-02-24'));
  assert.deepEqual(FILMS.map((f) => f.id), ['film1', 'film']);
  const { baDispo, bandeAnnonceFilm } = C2;
  assert.ok(!baDispo(FILM1, '2026-12-23') && baDispo(FILM1, '2026-12-24') && baDispo(FILM, '2027-02-17') && !baDispo(FILM, '2027-02-16'));
  for (const f of FILMS) { const b = bandeAnnonceFilm(f, 'Au cinéma'); assert.ok(b.every((x) => x.gen === 'ba' && x.plans.every((p) => !p.q || p.t)), f.id); assert.equal(b.filter((x) => x.plans[0].t).length, 3, f.id + ' : trois répliques'); }
  for (const o of [...FILMS, ...EPISODES]) {
    for (const sc of o.scenes) {
      for (const id of [...C2.distribuer(sc).ids, ...(sc.combat?.avec || []).map((x) => C2.idDe(x.qui))]) assert.ok(SORCIER[id], `${o.titre} : ${id}`);
      assert.ok(areneValide(sc.arene), `${o.titre} : arène ${sc.arene}`);
      for (const p of sc.plans) { assert.ok(CAMS.has(p.cam), `${o.titre} : caméra ${p.cam}`); assert.ok(p.d > 0); assert.ok(p.q === undefined || p.q === 0 || p.q === 1); }
      if (sc.combat) {
        if (sc.combat.heros) { const p = nouveauProfil(); p.equipes = [0, 1, 2, 3].map((i) => sc.combat.heros.sorts?.[i] || null); p.porte = sc.combat.heros.porte || {}; definirHeros(p, sc.combat.heros.terr ?? 0); }
        const m = creerCombat({ mode: 'duel', sorciers: C2.distribuer(sc).ids, controles: ['ia', 'ia'], niveaux: sc.combat.niveaux, arene: sc.arene, graine: 3, regles: { victoires: 99, ...sc.combat.regles } });
        m.phase = 'combat'; C2.renforcer(m, sc);
        for (let i = 0; i < 600; i++) pas(m, [0, 0]);
        assert.notEqual(m.phase, 'fin');
      }
    }
  }
  // Chaque combat filmé suit le scénario : on tombe et on se relève sur place pendant les dialogues, puis la finale (après la dernière
  // réplique) amène le K.O. du perdant (le vainqueur reste debout), un double K.O. ('nul') ou rien ('stop').
  const { arbitre, debutFinale, rangTerritoire, distribuer, renforcer } = await import('../public/shared/sceau/cinema.js');
  const { camp } = await import('../public/shared/sceau/combat.js');
  const rates = [], chutes = [];
  // Les quatre niveaux : Sceau, Territoire, Territoire constant, Territoire éveillé (une autre forme, d'autres pouvoirs, tout en haut).
  const CI = await import('../public/shared/sceau/cinema.js'), { TERRITOIRES: TT, INCANTATIONS: II } = await import('../public/shared/sceau/sorciers.js'), { REGLES_T: RT } = await import('../public/shared/sceau/regles.js');
  assert.equal(CI.NIVEAUX_MAITRISE.length, 4);
  for (const k of Object.values(CI.EVEILS)) { assert.ok(TT[k] && II[k] && RT[k], `le Territoire éveillé ${k}`); assert.ok(CI.HIERARCHIE.findIndex(([x]) => x === k) > CI.HIERARCHIE.findIndex(([x]) => x === 'come4')); }
  const eveils = new Set(), pertes = [0, 0];
  let ultis = 0, faits = 0, rafales = 0, coupsRafale = 0;
  const ultiDue = [];   // Territoire ouvert : vie perdue par son camp, par l'autre camp
  for (const o of [...FILMS, ...EPISODES]) {
    o.scenes.forEach((sc, i) => {
      if (!sc.combat) return;
      const g = sc.combat.gagnant, nom = `${o.titre} : scène ${i}`;
      assert.ok(g === 0 || g === 1 || g === 'nul' || g === 'stop', `${nom} sans vainqueur`);
      if (sc.combat.heros) { const p = nouveauProfil(); p.equipes = [0, 1, 2, 3].map((k) => sc.combat.heros.sorts?.[k] || null); p.porte = sc.combat.heros.porte || {}; definirHeros(p, sc.combat.heros.terr ?? 0); }
      const m = creerCombat({ mode: 'duel', sorciers: distribuer(sc).ids, controles: ['ia', 'ia'], niveaux: sc.combat.niveaux, arene: sc.arene, graine: sc.combat.graine || 11 + i, regles: { victoires: 99, ...sc.combat.regles } });
      m.phase = 'combat'; m.t = 0;
      renforcer(m, sc);
      const arb = arbitre(m, g, sc.combat);
      const iFin = debutFinale(sc);
      let n = 0, releves = 0, bataille = false, gagneBataille = null;
      const { intouchable = -1 } = sc.combat, pvI = m.c[intouchable]?.pvMax, ouverts = [], vusK = new Set();
      const suivre = () => {
        const tr = m.territoire;
        if (tr) for (const k of [tr.k, tr.ka, tr.kb]) if (k) vusK.add(k);
        if (tr?.phase === 'bataille' || tr?.phase === 'choc') bataille = true;
        if (tr?.phase === 'dome' && tr.t === 0 && ouverts.at(-1) !== tr.e) { ouverts.push(tr.e); assert.ok(!arb.verrouille(tr.e), `${nom} : ${m.c[tr.e].id} n’a pas encore de Territoire`); }
        if (pvI) assert.equal(m.c[intouchable].pv, pvI, `${nom} : on ne touche pas l'intouchable`);
      };
      sc.plans.forEach((p, j) => {
        if (j >= iFin) return;
        if (p.chute !== undefined) { assert.equal(arb.chute(p.chute).length, 1, `${nom} : la chute du scénario (pv ${m.c[p.chute].pv.toFixed(1)}, phase ${m.phase}, rafale ${JSON.stringify(m.rafale && { t: m.rafale.t })})`); n++; }
        if (p.eveil !== undefined) m.c[p.eveil].eveil = 36000;
        for (const k of ['ouvre', 'eveille', 'perce', 'tente']) if (p[k] !== undefined) { arb[k](p[k]); suivre(); }
        if (p.fait) { if (arb.fait(p.fait, p.t).some((e) => e.type !== 'charge')) faits++; suivre(); }
        if (p.abat !== undefined) { arb.abat(p.abat); suivre(); }
        if (p.rafale !== undefined) { arb.rafale(p.rafale); if (m.rafale) rafales++; }
        if (p.ulti !== undefined) { if (arb.ulti(p.ulti).some((e) => e.type === 'secret')) ultis++; else ultiDue.push(`${nom} : ${m.c[p.ulti].id}`); }
        for (let f = 0; f < p.d * 60; f++) {
          const trX = m.territoire?.phase === 'actif' ? m.territoire : null, pv0 = trX && m.c.map((c) => c.pv);
          for (const e of arb.pas(false)) { if (m.rafale && e.type === 'touche') coupsRafale++; if (e.type === 'secret' && ultiDue.length) { ultiDue.shift(); ultis++; } if (e.type === 'ko' && !e.hors) n++; if (e.type === 'releve') releves++; if (e.type === 'bataille-fin') gagneBataille = e.joueur; }
          if (trX && m.territoire === trX) m.c.forEach((c, e) => { const d = pv0[e] - c.pv; if (d > 0 && c.pv > 0 && !c.sbire) pertes[camp(c) === camp(m.c[trX.e]) ? 0 : 1] += d / c.pvMax; });
          suivre();
          assert.equal(m.phase, 'combat', `${nom} : le combat s'arrête avant la finale`);
        }
      });
      chutes.push(`${sc.acteurs.join("-")}:${n}`);
      if (n) assert.ok(releves >= n - 1, `${nom} : ils se relèvent`);
      const fin = dureeDe([{ plans: sc.plans.slice(iFin) }]);
      for (let f = 0; f < (fin + 60) * 60 && !arb.tombe(); f++) { for (const e of arb.pas(true)) if (e.type === 'bataille-fin') gagneBataille = e.joueur; suivre(); }
      assert.equal(bataille, !!sc.combat.bataille, `${nom} : pas de Choc ni de bataille au Cinéma, sauf la grande bataille du scénario`);
      for (const p of sc.plans) if (p.eveille !== undefined) { const k = CI.EVEILS[m.c[p.eveille].id]; eveils.add(k); assert.ok(vusK.has(k), `${nom} : ${m.c[p.eveille].id} éveille son Territoire (${[...vusK]})`); }
      if (sc.combat.bataille) assert.equal(ouverts.at(-1), g, `${nom} : après le Choc, le vainqueur finit par recouvrir l'autre monde`);
      for (const p of sc.plans) if (p.ouvre !== undefined && !sc.combat.bataille) assert.ok(ouverts.includes(p.ouvre), `${nom} : ${sc.combat.cles[p.ouvre]} ouvre son Territoire`);
      if (sc.combat.regles?.choc && !(sc.combat.sansTerr || []).some((k) => sc.combat.cles.slice(0, 2).includes(k))) { const pu = (k) => (CI.idDe(k) === 'come' ? CI.puissanceDe('come', sc.combat.heros) : sc.combat.puissances[k]), fort = pu(sc.acteurs[0]) > pu(sc.acteurs[1]) ? 0 : 1; assert.ok(ouverts.includes(fort) && ouverts.lastIndexOf(fort) >= ouverts.lastIndexOf(1 - fort), `${nom} : le plus développé recouvre l'autre (${ouverts})`); }
      if (g === 'stop') assert.equal(m.phase, 'combat');
      else if (g === 'nul') assert.ok(arb.tombe() && m.c.every((c) => c.pv <= 0), `${nom} : double K.O.`);
      else { if (!arb.tombe() || m.c.some((c) => camp(c) === 1 - g && c.pv > 0)) rates.push(nom); assert.ok(m.c[g].pv > 0, `${nom} : le vainqueur est tombé`); }
    });
  }
  console.log('chutes par combat filmé :', chutes.join(' '));
  assert.deepEqual(rates, [], 'le perdant tombe à la fin de la scène');
  assert.deepEqual(ultiDue, [], 'chaque ulti du scénario finit par partir');
  assert.ok(rafales >= 40, `des échanges de coups dans les combats filmés (${rafales})`);
  console.log('Échanges de coups :', rafales, '· coups portés pendant les échanges :', coupsRafale);
  assert.ok(faits >= 70, `ce que dit le narrateur se passe (${faits} sorts)`);
  console.log('Sorts du narrateur partis tout de suite :', faits);
  assert.ok(ultis >= 10, `des ultis dans les combats filmés (${ultis})`);
  assert.deepEqual([...eveils].sort(), ['page', 'vivant'], 'Nihil puis Côme éveillent leur Territoire');
  console.log('Territoire ouvert, vie perdue (en vies entières) : son camp', pertes[0].toFixed(1), '· l’autre', pertes[1].toFixed(1));
  assert.ok(pertes[1] > pertes[0] * 6, 'celui qui ouvre son Territoire domine (sans l’avantage, c’était 3,6 fois)');
  // Le classement de puissance : du plus faible au plus fort, tous les combattants du Cinéma, avantage de 30 à 80 %.
  CI.CLASSEMENT.forEach(([, p], i) => i && assert.ok(p >= CI.CLASSEMENT[i - 1][1], 'classement croissant'));
  for (const o of [...FILMS, ...EPISODES]) for (const sc of o.scenes) for (const k of sc.combat?.cles || []) assert.ok(CI.CLASSEMENT.some(([x]) => x === k) || k === 'come', `${k} est classé`);
  assert.equal(CI.avantageTerritoire(0), 0.3); assert.equal(CI.avantageTerritoire(100), 0.8);
  // Le classement vivant : il bouge avec ce qu'on a vu, dans l'ordre de l'histoire.
  const jusque = (k) => Object.fromEntries(CI.CHRONO.slice(0, CI.CHRONO.findIndex((x) => x.cle === k) + 1).map((x) => [x.cle, true]));
  const ligne = (vus, k) => CI.classementVivant(vus).find((x) => x.cle === k);
  assert.deepEqual(CI.classementVivant({}).filter((x) => x.connu).map((x) => x.cle), ['come'], 'rien vu : seul Côme');
  assert.equal(ligne({}, 'come').niveau, 1);
  assert.ok(ligne(jusque('ep6'), 'come').p > ligne(jusque('ep6'), 'aldric').p, 'Côme dépasse Aldric');
  assert.ok(ligne(jusque('ep10'), 'pernelle').niveau === 1 && ligne(jusque('film1'), 'pernelle').niveau === 2 && ligne(jusque('film1'), 'pernelle').monte > 0, 'Pernelle monte avec sa première fois');
  assert.ok(!ligne(jusque('ep10'), 'malcendre').connu && ligne(jusque('film1'), 'malcendre').nouveau);
  // La maîtrise progresse (sans Territoire → Territoire → constant → éveillé) et ne redescend jamais ; un éveillé a sa forme éveillée.
  for (const [ou, g] of Object.entries(CI.GAINS)) for (const [k, [n0, n1]] of Object.entries(g)) { assert.ok(n1 > n0, `${k} monte (${ou})`); if (n1 === 4) assert.ok(CI.EVEILS[k], `${k} a une forme éveillée`); }
  assert.deepEqual(CI.GAINS.film.pernelle, [2, 3], 'Pernelle tient sa Ville de Papier (Territoire constant) dans le film final');
  assert.ok(ligne(jusque('film'), 'pernelle').palierNeuf && ligne(jusque('film'), 'pernelle').niveau === 3);
  const tout = CI.classementVivant(jusque('film'));
  assert.ok(tout.every((x) => x.connu) && tout[0].cle === 'come' && tout[0].p === 100 && tout[0].niveau === 4 && ligne(jusque('film'), 'nihil').niveau === 4, 'à la fin : Côme éveillé en tête, Nihil éveillé');
  assert.ok(CI.puissanceDe('come', { terr: 1 }) < CI.puissanceDe('aldric') && CI.puissanceDe('come', { terr: 3 }) > CI.puissanceDe('clarisse') && CI.puissanceDe('come', {}, 'vivant') === 100);
  definirHeros(nouveauProfil());
  // Saison 1 : les 10 épisodes sont tous sortis ; saison 2 : un chaque samedi et chaque mercredi à partir du 2 janvier 2027.
  assert.equal(EPISODES.length, 10); assert.ok(EPISODES.every((e) => episodeDispo(e.n, '2026-12-08')));
  assert.deepEqual([11, 12, 13, 14, 21].map(dateEpisode), ['2027-01-02', '2027-01-06', '2027-01-09', '2027-01-13', '2027-02-06']);
  assert.deepEqual([prochainEpisode('2026-12-08').n, prochainEpisode('2026-12-08').date], [11, '2027-01-02']);
  // La bataille : celui qui est en retard pousse plus fort (on peut la retourner).
  const m = creerCombat({ sorciers: ['ysolde', 'corentin'], controles: ['humain', 'humain'], graine: 2 });
  m.phase = 'combat';
  ouvrirBataille(m, 0, 0.3);
  const avant = m.territoire.em;
  pas(m, [T.U, 0]);
  assert.ok(m.territoire.em - avant > BATAILLE.appui * 1.2, 'le retard donne de l’élan');
});

test('le Cinéma : tout le monde peut monter ou descendre, et les combats suivent le classement vivant', async () => {
  const { EPISODES, FILMS } = await import('../public/shared/sceau/cinema.js');
  const p = (o, k) => o.scenes.filter((sc) => sc.combat?.puissances?.[k] !== undefined).map((sc) => sc.combat.puissances[k]);
  const per = [...p(EPISODES[0], 'pernelle'), ...p(FILMS.find((f) => f.id === 'film'), 'pernelle')];
  assert.ok(per.at(-1) > per[0], `Pernelle monte au fil de l'histoire (${per})`);
  const ald = [...EPISODES, ...FILMS].flatMap((o) => p(o, 'aldric'));
  assert.ok(Math.min(...ald) < Math.max(...ald), `Aldric bouge aussi (${ald})`);
});

test('les vidéos d’IA de la saison 1 : deux plans par combat, des noms uniques, un texte complet pour chacun', async () => {
  const { PLANS_VIDEO, videoDuPlan, STYLE } = await import('../public/shared/sceau/videos.js');
  const { EPISODES: EPS, FIN_SAISON1: FIN } = await import('../public/shared/sceau/cinema.js');
  const combats = EPS.filter((e) => e.n <= FIN).flatMap((e) => e.scenes.filter((s) => s.combat && !s.gen));
  assert.equal(PLANS_VIDEO.length, combats.length * 2);
  assert.equal(new Set(PLANS_VIDEO.map((v) => v.nom)).size, PLANS_VIDEO.length, 'noms uniques');
  for (const v of PLANS_VIDEO) {
    assert.match(v.nom, /^s1e\d\d-c\d+-(ouverture|sommet)$/);
    assert.ok(v.ep <= FIN, `${v.nom} : seulement la saison 1`);
    const sc = EPS.find((e) => e.n === v.ep).scenes[v.scene];
    assert.equal(videoDuPlan(sc.plans[v.plan]), v.nom, `${v.nom} : retrouvée depuis son plan`);
    assert.ok(v.prompt.startsWith(STYLE) && v.prompt.length < 2500 && !/undefined|null|\[object/.test(v.prompt), `${v.nom} : texte complet`);
  }
  for (const sc of combats) assert.equal(PLANS_VIDEO.filter((v) => EPS.some((e) => e.scenes[v.scene] === sc && e.n === v.ep)).length, 2);
  const liste = JSON.parse(fs.readFileSync(new URL('../public/games/sceau/videos/liste.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(liste) && liste.every((f) => PLANS_VIDEO.some((v) => f.startsWith(`${v.nom}.`))));
});

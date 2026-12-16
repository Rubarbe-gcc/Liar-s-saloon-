/**
 * FIESTA — le moteur : le plateau, le classement des mini-jeux, les dés, les cases.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import * as P from '../public/shared/fiesta/partie.js';
import * as M from '../public/shared/fiesta/minijeux.js';
import * as CC from '../public/shared/fiesta/cachecache.js';

const joueurs = (n, humains = 1) => Array.from({ length: n }, (_, k) => ({ nom: `J${k}`, humain: k < humains }));

/** Les pièces gagnées au mini-jeu du tour. */
const gainDe = (p, i) => p.gains.find((g) => g.i === i).pieces;
const fortFaible = (p) => (M.MINIJEU[p.minijeu].sens === 'haut' ? [50, 10] : [10, 50]);

/** Joue une partie entière, les humains avec un score tiré comme un ordinateur. */
function jouerTout(p, R = Math.random) {
  let garde = 0;
  while (p.phase !== 'fin' && garde++ < 600) {
    if (p.phase === 'minijeu') {
      const h = P.humainSuivant(p);
      // Le cache-cache se joue manche par manche : l'ordinateur agit pour l'humain.
      if (p.jeu) assert.ok(P.scoreAuto(p, h.i).ok);
      else assert.ok(P.score(p, h.i, M.scoreOrdinateur(p.minijeu, 'normal', R, P.contexte(p, h.i))).ok);
    }
    else if (p.phase === 'resultats') P.versLesDes(p);
    else if (p.phase === 'des') assert.ok(P.lancer(p).ok);
    else if (p.phase === 'boutique') assert.ok(P.acheterAuto(p).ok);
  }
  return p;
}

test('le catalogue des mini-jeux est complet', () => {
  const parStyle = (st) => M.MINIJEUX.filter((m) => m.style === st).length;
  assert.equal(parStyle('chacun'), 16);
  assert.equal(parStyle('duo'), 5);
  assert.equal(parStyle('seul'), 4);
  for (const m of M.MINIJEUX) {
    assert.ok(m.nom && m.glyphe && m.regle && m.unite, m.id);
    assert.ok(['haut', 'bas'].includes(m.sens), m.id);
    if (m.style === 'seul') {
      // Un contre tous : un rôle et une unité pour chaque camp, des choix pour l'ordinateur, et de quoi les confronter.
      assert.ok(m.roles.solo && m.roles.autres && m.unites.solo && m.unites.autres && (m.cpuJouer || m.interactif) && m.resoudre, m.id);
      continue;
    }
    for (const n of P.NIVEAUX) {
      const [a, b] = m.cpu[n];
      assert.ok(a <= b, `${m.id} ${n}`);
    }
    // Un expert fait mieux qu'un débutant.
    const moy = (n) => (m.cpu[n][0] + m.cpu[n][1]) / 2;
    assert.ok(m.sens === 'haut' ? moy('expert') > moy('facile') : moy('expert') < moy('facile'), m.id);
  }
});

/** Une partie à deux humains, au moment des dés, le joueur 0 d'abord, sur une boucle toute bleue. */
function auxDes() {
  const p = P.creerPartie({ joueurs: joueurs(2, 2), graine: 11, modes: 'chacun' });
  const [fort, faible] = fortFaible(p);
  P.score(p, 0, fort);
  P.score(p, 1, faible);
  P.versLesDes(p);
  p.cases = p.cases.map((c, i) => (i ? 'bleue' : 'depart'));
  return p;
}
/** Le joueur 0 tombe pile sur la case 10 (l'étoile est loin, en 30). */
function tomberSur(type, prep = () => {}) {
  const p = auxDes();
  p.etoile = 30;
  p.cases[10] = type;
  prep(p);
  const r = P.lancer(p, [10]).resultat;
  return { p, r, j: p.joueurs[0] };
}

test('le plateau : une boucle et ses raccourcis, des boutiques face à face, et l’étoile sur une case bleue', () => {
  for (let g = 0; g < 30; g++) {
    const p = P.creerPartie({ joueurs: joueurs(4), graine: g });
    const G = P.reseau(p);
    assert.equal(p.cases.length, G.xy.length);
    assert.ok(G.nBoucle >= 36 && G.branches.length >= 2);
    assert.equal(p.cases[0], 'depart');
    for (const t of ['bleue', 'rouge', 'chance', 'objet', 'boutique', 'orage']) assert.ok(p.cases.includes(t), `${g} : ${t}`);
    const bq = p.cases.map((t, i) => i).filter((i) => p.cases[i] === 'boutique');
    assert.equal(bq.length, 2);
    assert.equal(bq[1] - bq[0], Math.round(G.nBoucle / 2));
    assert.equal(p.cases[p.etoile], 'bleue');
    for (const j of p.joueurs) assert.equal(j.pieces, P.PIECES_DEPART);
  }
  for (const [k, n] of Object.entries(P.LONGUEURS)) assert.equal(P.creerPartie({ joueurs: joueurs(2), longueur: k }).tours, n);
});

test('un tour : les ordinateurs ont joué, les humains jouent, le classement rapporte des pièces', () => {
  const p = P.creerPartie({ joueurs: joueurs(4, 2), graine: 3, modes: 'chacun' });
  assert.equal(p.phase, 'minijeu');
  assert.ok(p.scores[2] !== null && p.scores[3] !== null, 'les ordinateurs ont déjà leur score');
  assert.equal(P.humainSuivant(p).i, 0);
  const fort = M.MINIJEU[p.minijeu].sens === 'haut' ? 9999 : 0;
  const faible = M.MINIJEU[p.minijeu].sens === 'haut' ? 0 : 9999;
  P.score(p, 0, fort);
  assert.equal(P.humainSuivant(p).i, 1);
  P.score(p, 1, faible);
  assert.equal(p.phase, 'resultats');
  assert.equal(p.classement[0].i, 0);
  assert.equal(gainDe(p, 0), 10);
  assert.equal(p.joueurs[0].pieces, P.PIECES_DEPART + 10);
  assert.equal(gainDe(p, 1), 0, 'le dernier n’a rien');
  assert.deepEqual(P.desDe(p, 0), { i: 0, des: 1, bonus: 0, objet: null });
  assert.equal(P.score(p, 0, 5).raison, 'phase');
});

test('les ex æquo partagent leur rang et leurs pièces', () => {
  const p = P.creerPartie({ joueurs: joueurs(3, 3), graine: 5, modes: 'chacun' });
  for (const j of p.joueurs) P.score(p, j.i, 10);
  assert.ok(p.classement.every((c) => c.rang === 0));
  assert.ok(p.gains.every((g) => g.pieces === 10));
});

test('lancer : on avance du dé sur la boucle, dans l’ordre du classement', () => {
  const p = auxDes();
  p.etoile = 30;
  assert.equal(P.quiLance(p), 0);
  p.joueurs[0].pos = P.reseau(p).nBoucle - 3;
  const r = P.lancer(p, [7]).resultat;
  assert.equal(p.joueurs[0].pos, 4, 'la boucle repart du début');
  assert.equal(r.chemin.length, 7);
  assert.equal(P.quiLance(p), 1);
  P.lancer(p);
  assert.equal(p.phase, 'minijeu', 'tout le monde a lancé : nouveau tour');
  assert.equal(p.tour, 2);
});

test('l’étoile : on l’achète en passant devant avec assez de pièces, puis elle part ailleurs', () => {
  const p = auxDes();
  p.etoile = 5;
  p.joueurs[0].pieces = 25;
  const r = P.lancer(p, [8]).resultat;
  assert.equal(p.joueurs[0].etoiles, 1);
  assert.equal(r.etoiles.length, 1);
  assert.equal(r.etoiles[0].apres, 5);
  assert.notEqual(p.etoile, 5);
  assert.equal(p.cases[p.etoile], 'bleue');
  // Trop pauvre : on passe sans rien acheter.
  const q = auxDes();
  q.etoile = 5;
  q.joueurs[0].pieces = 19;
  assert.equal(P.lancer(q, [8]).resultat.etoiles[0].rate, true);
  assert.equal(q.joueurs[0].etoiles, 0);
  assert.equal(q.etoile, 5);
});

test('les cases font ce qu’elles disent', () => {
  assert.equal(tomberSur('bleue').j.pieces, P.PIECES_DEPART + 10 + 3);
  assert.equal(tomberSur('rouge').j.pieces, P.PIECES_DEPART + 10 - 3);
  assert.equal(tomberSur('rouge', (p) => { p.joueurs[0].pieces = 1; }).j.pieces, 0, 'jamais moins de zéro');
  assert.equal(tomberSur('bleue', (p) => { p.tour = p.tours; }).j.pieces, P.PIECES_DEPART + 10 + 6, 'double dans les derniers tours');
  assert.equal(tomberSur('objet').j.objets.length, 1);
  for (let g = 0; g < 20; g++) {
    const { j, r } = tomberSur('chance', (p) => { p.alea = g; });
    assert.ok(r.effet.sort, 'un sort tiré');
    assert.equal(j.chances, 1);
    const o = tomberSur('orage', (p) => { p.alea = g; p.joueurs[0].objets = ['turbo']; });
    assert.ok(['perte', 'objet', 'etoile'].includes(o.r.effet.sort));
  }
});

test('la boutique : l’humain choisit, l’ordinateur achète seul', () => {
  const { p, r } = tomberSur('boutique', (q) => { q.joueurs[0].pieces = 12; });
  assert.equal(r.boutique, true);
  assert.equal(p.phase, 'boutique');
  assert.equal(P.lancer(p).raison, 'phase');
  assert.equal(P.acheter(p, 'cle').raison, 'achat', 'trop cher');
  assert.ok(P.acheter(p, 'turbo').ok);
  assert.deepEqual(p.joueurs[0].objets, ['turbo']);
  assert.equal(p.joueurs[0].pieces, 12 - 5);
  assert.equal(p.phase, 'des');
  assert.equal(P.quiLance(p), 1);
  const o = tomberSur('boutique', (q) => { q.joueurs[0].humain = false; q.joueurs[0].pieces = 30; });
  assert.equal(o.p.phase === 'des' || o.p.phase === 'minijeu', true);
  assert.equal(o.j.objets.length, 1);
});

test('les objets : double et triple dé, turbo, aimant, clé de l’étoile', () => {
  const avec = (id) => { const p = auxDes(); p.etoile = 30; p.joueurs[0].objets = [id]; return p; };
  let p = avec('double');
  assert.ok(P.utiliser(p, 0).ok);
  assert.equal(P.desDe(p, 0).des, 2);
  assert.equal(P.utiliser(p, 0).raison, 'objet');
  assert.equal(P.lancer(p, [3]).raison, 'tirage', 'deux dés, deux faces');
  assert.equal(P.lancer(p, [3, 4]).resultat.total, 7);
  p = avec('triple'); P.utiliser(p, 0); assert.equal(P.lancer(p, [1, 2, 3]).resultat.total, 6);
  p = avec('turbo'); P.utiliser(p, 0); assert.equal(P.lancer(p, [2]).resultat.total, 7);
  p = avec('aimant'); p.joueurs[1].pieces = 30;
  const e = P.utiliser(p, 0).effet;
  assert.equal(e.pieces, 10);
  assert.equal(p.joueurs[1].pieces, 20);
  p = avec('cle'); p.joueurs[0].pieces = 20;
  P.utiliser(p, 0);
  assert.equal(P.desDe(p, 0).bonus, P.distanceEtoile(p, 0), 'la clé : le plus court chemin (raccourcis compris)');
  assert.ok(P.lancer(p, []).ok);
  assert.equal(p.joueurs[0].etoiles, 1);
  // Un seul objet par tour, trois au plus dans le sac.
  p = avec('double'); p.joueurs[0].objets.push('turbo');
  P.utiliser(p, 0);
  assert.equal(P.utiliser(p, 0).raison, 'deja');
});

test('la fin : après le dernier tour, les étoiles bonus, puis on gagne aux étoiles et aux pièces', () => {
  const p = jouerTout(P.creerPartie({ joueurs: joueurs(4, 1), graine: 21, longueur: 'courte' }));
  assert.equal(p.tour, 10);
  assert.ok(p.bonus.length >= 2);
  for (const b of p.bonus) assert.ok(P.BONUS[b.id] && b.gagnants.length);
  const pod = P.podium(p);
  assert.equal(p.vainqueur, pod[0].i);
  for (let k = 1; k < pod.length; k++) assert.ok(pod[k - 1].etoiles > pod[k].etoiles || (pod[k - 1].etoiles === pod[k].etoiles && pod[k - 1].pieces >= pod[k].pieces));
});

test('des parties entières vont jusqu’au bout, et tiennent en JSON', () => {
  for (let s = 0; s < 40; s++) {
    const p = jouerTout(P.creerPartie({ joueurs: joueurs(2 + (s % 3), 1 + (s % 2)), graine: s, longueur: ['courte', 'normale', 'longue'][s % 3] }));
    assert.equal(p.phase, 'fin');
    assert.equal(p.tour, p.tours);
    assert.ok(p.joueurs.some((j) => j.etoiles > 0));
    assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
  }
});

test('une partie sans humain se joue toute seule', () => {
  const p = P.creerPartie({ joueurs: joueurs(3, 0), graine: 9 });
  assert.equal(p.phase, 'resultats');
});

test('une même graine rejoue le même plateau et les mêmes mini-jeux', () => {
  const a = P.creerPartie({ joueurs: joueurs(3), graine: 'FETE' });
  const b = P.creerPartie({ joueurs: joueurs(3), graine: 'FETE' });
  assert.deepEqual(a.cases, b.cases);
  assert.equal(a.minijeu, b.minijeu);
});

/** Une partie de 4 humains dont le tour a le format voulu. */
function tourAuFormat(type) {
  for (let g = 0; g < 200; g++) {
    const p = P.creerPartie({ joueurs: joueurs(4, 4), graine: g });
    if (P.formatDe(p).type === type) return p;
  }
  throw new Error(type);
}

test('les formats : à quatre, les trois se mêlent ; à deux, toujours chacun pour soi', () => {
  const vus = { chacun: 0, duo: 0, seul: 0 };
  for (let g = 0; g < 300; g++) vus[P.formatDe(P.creerPartie({ joueurs: joueurs(4), graine: g })).type] += 1;
  assert.ok(vus.chacun > 100 && vus.duo > 40 && vus.seul > 40, JSON.stringify(vus));
  for (let g = 0; g < 50; g++) {
    assert.equal(P.formatDe(P.creerPartie({ joueurs: joueurs(2), graine: g })).type, 'chacun');
    assert.notEqual(P.formatDe(P.creerPartie({ joueurs: joueurs(3), graine: g })).type, 'duo');
    assert.equal(P.formatDe(P.creerPartie({ joueurs: joueurs(4), graine: g, modes: 'chacun' })).type, 'chacun');
  }
  const p = tourAuFormat('seul');
  assert.equal(P.nomFormat(p), '1 contre 3');
  assert.equal(P.formatDe(p).equipes[0].length, 1);
  assert.equal(P.formatDe(p).equipes[1].length, 3);
});

test('2 contre 2 : les points des coéquipiers s’additionnent, chaque gagnant gagne 10 pièces', () => {
  const p = tourAuFormat('duo');
  const [A, B] = P.formatDe(p).equipes;
  const [fort, faible] = fortFaible(p);
  // L'équipe A a un très bon et un très mauvais joueur, mais le meilleur total.
  P.score(p, A[0], fort + (fort > faible ? 20 : -5));
  P.score(p, A[1], faible);
  P.score(p, B[0], (fort + faible) / 2);
  P.score(p, B[1], (fort + faible) / 2);
  assert.equal(p.phase, 'resultats');
  assert.equal(p.equipes[0].gagne, true);
  assert.equal(p.equipes[1].gagne, false);
  for (const i of A) assert.equal(gainDe(p, i), 10);
  for (const i of B) assert.equal(gainDe(p, i), 0);
  assert.deepEqual(p.aJouer.slice(0, 2).sort(), [...A].sort(), 'les gagnants lancent d’abord');
  for (const i of A) assert.equal(p.joueurs[i].victoires, 1);
});

test('chaque tour joue un mini-jeu de son style', () => {
  for (let g = 0; g < 200; g++) {
    const p = P.creerPartie({ joueurs: joueurs(4), graine: g });
    const f = P.formatDe(p);
    assert.equal(M.MINIJEU[p.minijeu].style, f.type, `graine ${g}`);
    for (const j of p.joueurs) {
      const c = P.contexte(p, j.i);
      if (f.type === 'seul') assert.equal(c.role, j.i === f.equipes[0][0] ? 'solo' : 'autres');
      if (f.type === 'duo') assert.ok(c.equipe.includes(j.i));
    }
  }
  // « Chacun pour soi » seulement : jamais un mini-jeu d'équipe.
  for (let g = 0; g < 50; g++) assert.equal(M.MINIJEU[P.creerPartie({ joueurs: joueurs(4), graine: g, modes: 'chacun' }).minijeu].style, 'chacun');
});

/** Un tour à 1 contre tous sur le mini-jeu voulu, avec 4 humains. */
function tourSeul(id) {
  for (let g = 0; g < 2000; g++) {
    const p = P.creerPartie({ joueurs: joueurs(4, 4), graine: g });
    if (p.minijeu === id) return p;
  }
  throw new Error(id);
}

test('Tirs au But : le gardien joue en dernier, et qui arrête tout gagne 15 pièces', () => {
  const p = tourSeul('tirs');
  const [[gardien], tireurs] = P.formatDe(p).equipes;
  assert.equal(P.humainSuivant(p).i, tireurs[0], 'les tireurs d’abord');
  assert.equal(P.attendLesAutres(p, gardien), true);
  // Chaque tireur frappe à gauche, à pleine puissance : 1 + 0×3 + 2.
  for (const t of tireurs) P.score(p, t, M.coder([3, 3, 3], 10));
  assert.equal(P.attendLesAutres(p, gardien), false);
  assert.equal(P.humainSuivant(p).i, gardien, 'puis le gardien');
  P.score(p, gardien, M.coder(Array(9).fill(1), 2));
  assert.equal(p.phase, 'resultats');
  assert.equal(p.equipes[0].gagne, true);
  assert.equal(p.equipes[0].score, 9, '9 arrêts');
  assert.equal(gainDe(p, gardien), 15);
  for (const t of tireurs) assert.equal(gainDe(p, t), 0);
  assert.deepEqual(M.lireTir(3), { coin: 0, puissance: 2 });
  assert.equal(M.lireTir(0), null);
});

test('Tirs au But : un tir sur trois au fond, et les tireurs gagnent', () => {
  const p = tourSeul('tirs');
  const [[gardien], tireurs] = P.formatDe(p).equipes;
  // Le premier tireur rate tout (0) ; les autres cadrent tout.
  tireurs.forEach((t, k) => P.score(p, t, M.coder(k === 0 ? [0, 0, 0] : [5, 5, 5], 10)));
  // Le gardien arrête les tirs ratés (peu importe) et un tir sur deux des autres.
  P.score(p, gardien, M.coder([1, 1, 1, 1, 0, 1, 0, 1, 0], 2));
  assert.equal(p.resolution.texte, '3 buts sur 9 tirs (il en fallait 3)');
  assert.equal(p.equipes[1].gagne, true);
  assert.equal(p.classement.find((c) => c.i === tireurs[0]).score, 0);
  for (const t of tireurs) assert.equal(gainDe(p, t), 10);
  assert.equal(gainDe(p, gardien), 0);
});

test('Le Fantôme : un cache-cache manche par manche, et une pièce fouillée est condamnée', () => {
  const p = tourSeul('fantome');
  const [[fantome], caches] = P.formatDe(p).equipes;
  const st = p.jeu;
  assert.equal(st.pieces, 4, 'trois joueurs cachés : quatre pièces');
  assert.equal(st.manches, 3);
  // Les joueurs cachés d'abord ; le fantôme attend.
  assert.equal(P.doitAgir(p, fantome), false);
  assert.equal(P.score(p, caches[0], 5).raison, 'interactif');
  assert.ok(P.agir(p, caches[0], 0).ok);
  assert.equal(P.agir(p, caches[0], 1).raison, 'joueur', 'on ne se cache qu’une fois par manche');
  assert.ok(P.agir(p, caches[1], 0).ok);
  assert.ok(P.agir(p, caches[2], 2).ok);
  // Tout le monde est caché : les ombres bougent, au fantôme d'ouvrir une porte.
  assert.equal(st.etape, 'cherche');
  assert.equal(Object.keys(st.chemins).length, 3);
  assert.equal(P.humainSuivant(p).i, fantome);
  assert.ok(P.agir(p, fantome, 0).ok);
  assert.deepEqual(st.revelations[0].trouves.sort(), [caches[0], caches[1]].sort(), 'deux joueurs attrapés dans la chambre');
  assert.deepEqual(st.ouvertes, [1, 2, 3], 'la chambre est condamnée');
  assert.equal(st.manche, 2);
  // Plus le droit d'aller dans la pièce fouillée.
  assert.equal(P.agir(p, caches[2], 0).raison, 'piece');
  assert.equal(P.doitAgir(p, caches[0]), false, 'un joueur attrapé ne joue plus');
  assert.ok(P.agir(p, caches[2], 3).ok);
  assert.ok(P.agir(p, fantome, 1).ok);
  assert.deepEqual(st.revelations[1].trouves, [], 'personne dans la cuisine');
  assert.ok(P.agir(p, caches[2], 3).ok);
  assert.ok(P.agir(p, fantome, 3).ok);
  // Tout le monde est attrapé : le fantôme gagne, deux dés et un bonus.
  assert.equal(p.phase, 'resultats');
  assert.equal(p.equipes[0].gagne, true);
  assert.equal(p.resolution.texte, 'Tout le monde attrapé !');
  assert.equal(p.classement.find((c) => c.i === caches[2]).score, 2, 'il a tenu deux manches');
  assert.equal(gainDe(p, fantome), 15);
});

test('Le Fantôme : un joueur qui tient jusqu’au bout fait gagner les autres', () => {
  const p = tourSeul('fantome');
  const [[fantome], caches] = P.formatDe(p).equipes;
  for (let m = 0; m < 3; m++) {
    for (const c of caches) if (P.doitAgir(p, c)) assert.ok(P.agir(p, c, p.jeu.ouvertes.at(-1)).ok);
    // Le fantôme ouvre toujours la première pièce encore ouverte ; tout le monde est dans la dernière.
    assert.ok(P.agir(p, fantome, p.jeu.ouvertes[0]).ok);
  }
  assert.equal(p.phase, 'resultats');
  assert.equal(p.equipes[1].gagne, true);
  assert.equal(p.resolution.texte, '0 attrapé sur 3');
  for (const c of caches) assert.equal(gainDe(p, c), 10);
});

test('Le Fantôme : l’ordinateur suit les ombres, et le jeu reste équilibré', () => {
  for (const n of [2, 3]) {
    let gagne = 0;
    for (let k = 0; k < 3000; k++) {
      const st = CC.nouveau(Array.from({ length: n }, (_, i) => i + 1));
      while (st.etape !== 'fini') {
        for (const i of CC.reste(st)) CC.cacher(st, i, CC.cachetteAuHasard(st, Math.random));
        CC.versRecherche(st, Math.random);
        CC.chercher(st, CC.porteOrdi(st, 'normal', Math.random));
      }
      if (CC.attrapes(st) >= CC.seuilFantome(n)) gagne += 1;
    }
    assert.ok(gagne / 3000 > 0.4 && gagne / 3000 < 0.7, `${n} cachés : le fantôme gagne ${gagne / 30} %`);
  }
});

test('1 contre tous : les choix de l’ordinateur sont valables, et la partie va au bout', () => {
  const R = () => Math.random();
  for (const id of ['tirs']) {
    const m = M.MINIJEU[id];
    for (let k = 0; k < 200; k++) {
      const autres = [1, 2, 3].slice(0, 2 + (k % 2));
      const v = { 0: m.cpuJouer('normal', R, { role: 'solo', solo: 0, autres }) };
      for (const a of autres) v[a] = m.cpuJouer('expert', R, { role: 'autres', solo: 0, autres });
      const r = m.resoudre(0, autres, (i) => v[i]);
      assert.ok([0, 1, -1].includes(r.gagnante));
      assert.ok(Object.values(r.valeurs).every((x) => Number.isInteger(x) && x >= 0));
    }
  }
  // Des parties à 4 ordinateurs : tous les styles passent, jusqu'au bout.
  const vus = new Set();
  for (let g = 0; g < 30; g++) {
    const p = P.creerPartie({ joueurs: joueurs(4, 0), graine: g });
    let garde = 0;
    while (p.phase !== 'fin' && garde++ < 600) {
      vus.add(p.minijeu);
      if (p.phase === 'resultats') P.versLesDes(p);
      else if (p.phase === 'des') P.lancer(p);
      else if (p.phase === 'boutique') P.acheterAuto(p);
    }
    assert.equal(p.phase, 'fin');
  }
  for (const id of ['corde', 'relais', 'tirs', 'fantome']) assert.ok(vus.has(id), id);
});

test('égalité entre équipes : tout le monde a gagné', () => {
  const p = tourAuFormat('duo');
  for (const j of p.joueurs) P.score(p, j.i, 7);
  assert.ok(p.equipes.every((e) => e.gagne && e.egalite));
  assert.ok(p.gains.every((g) => g.pieces === 5));
});

test('le joueur seul change d’un tour à l’autre', () => {
  let p = P.creerPartie({ joueurs: joueurs(4, 0), graine: 4 });
  let avant = null;
  for (let t = 0; t < 120 && p.phase !== 'fin'; t++) {
    const f = P.formatDe(p);
    if (f.type === 'seul') { assert.notEqual(f.equipes[0][0], avant); avant = f.equipes[0][0]; }
    if (p.phase === 'resultats') P.versLesDes(p);
    while (p.phase === 'des' || p.phase === 'boutique') if (p.phase === 'des') P.lancer(p); else P.acheterAuto(p);
  }
});

test('arrêter ses dés : le tirage du joueur est pris tel quel, s’il est valable', () => {
  const p = auxDes();
  p.etoile = 30;
  assert.equal(P.lancer(p, [11]).raison, 'tirage');
  assert.equal(P.lancer(p, [6, 6]).raison, 'tirage', 'un dé, une face');
  assert.equal(P.lancer(p, [2.5]).raison, 'tirage');
  assert.equal(P.quiLance(p), 0, 'un tirage refusé ne fait pas passer son tour');
  const r = P.lancer(p, [10]).resultat;
  assert.deepEqual(r.tirage, [10]);
  assert.equal(p.joueurs[0].pos, 10);
});

test('la galerie : un personnage par avatar, noms uniques, et un décor 3D pour chaque plateau', async () => {
  const { PERSOS, persoDe } = await import('../public/shared/fiesta/persos.js');
  const { DECORS } = await import('../public/games/fiesta/js/decors3d.js');
  assert.deepEqual(PERSOS.map((x) => x.av), P.AVATARS);
  assert.equal(new Set(PERSOS.map((x) => x.nom)).size, PERSOS.length);
  for (const x of PERSOS) assert.ok(x.nom && x.corps && x.devise, x.av);
  assert.equal(persoDe('🛸', '#123456').corps, '#123456');
  for (const id of Object.keys(P.CARTES)) {
    assert.ok(DECORS[id], id);
    assert.ok(DECORS[id].chemin.length >= 8, id);
    assert.equal(P.creerPartie({ joueurs: joueurs(2), carte: id }).carte, id);
  }
});

test('les carrefours : on choisit son chemin, l’ordinateur aussi, la clé prend le plus court', () => {
  const p = auxDes();
  const g = P.reseau(p);
  const c = g.suiv.findIndex((x) => x.length > 1);
  const b = g.branches.find((x) => x.de === c);
  p.etoile = g.branches.find((x) => x !== b).cases[0];
  p.joueurs[0].pos = c - 2;
  // L'écran demande au carrefour : la distance à l'étoile par chaque chemin.
  const att = P.parcourir(p, c - 2, 6).attente;
  assert.equal(att.case, c);
  assert.equal(att.apres, 2);
  assert.equal(att.options.length, 2);
  assert.equal(att.options[1].nom, b.nom);
  assert.equal(att.options[1].raccourci, true);
  for (const o of att.options) assert.equal(o.etoile, 1 + P.pas(p, o.vers, p.etoile));
  assert.equal(P.parcourir(p, c - 2, 6, [1]).attente, null);
  // Le raccourci choisi.
  const r = P.lancer(p, [6], [1]).resultat;
  assert.deepEqual(r.carrefours, [{ apres: 2, case: c, k: 1 }]);
  assert.equal(r.chemin[2], b.cases[0]);
  assert.equal(p.joueurs[0].pos, b.cases[3]);
  // Sans choix, un humain reste sur la grande boucle.
  const q = auxDes(); q.joueurs[0].pos = c - 2;
  P.lancer(q, [6]);
  assert.equal(q.joueurs[0].pos, c + 4);
  assert.equal(P.lancer(auxDes(), [3], ['x']).raison, 'choix');
  // La distance à l'étoile, et le plus court chemin.
  const d = P.distanceEtoile(p, 0);
  const ch = P.cheminEtoile(p, 0);
  assert.equal(ch.length, d);
  assert.equal(ch.at(-1), p.etoile);
  // La clé : tout droit vers l'étoile par le plus court.
  const k = auxDes();
  k.joueurs[0].objets = ['cle'];
  k.joueurs[0].pieces = 30;
  k.etoile = p.etoile;
  P.utiliser(k, 0);
  const rk = P.lancer(k, []).resultat;
  assert.equal(rk.chemin.length, P.distanceEtoile(p, 0));
  assert.equal(k.joueurs[0].etoiles, 1);
});

test('chaque plateau : tout se rejoint, les raccourcis sont plus courts et l’étoile toujours accessible', () => {
  for (const carte of Object.keys(P.CARTES)) {
    const p = P.creerPartie({ joueurs: joueurs(4), carte, graine: 2 });
    const g = P.reseau(p);
    for (let a = 0; a < g.xy.length; a++) assert.ok(P.pas(p, 0, a) < Infinity && P.pas(p, a, 0) < Infinity, `${carte} : case ${a}`);
    for (const b of g.branches) {
      assert.ok(b.cases.length + 1 < P.pas(p, b.de, b.vers) + 1 + 99);
      const parBoucle = (b.vers - b.de + g.nBoucle) % g.nBoucle;
      assert.ok(b.cases.length + 1 < parBoucle, `${carte} : ${b.nom} est un raccourci`);
      if (b.risque) assert.ok(b.cases.some((c) => p.cases[c] === 'rouge'));
    }
    // Les cases ne se chevauchent pas.
    for (let i = 0; i < g.xy.length; i++) for (let k = i + 1; k < g.xy.length; k++) assert.ok(Math.hypot(g.xy[i][0] - g.xy[k][0], g.xy[i][1] - g.xy[k][1]) > 2.2, `${carte} : ${i}/${k}`);
  }
});

test('une vieille partie (sans réseau) garde sa boucle', () => {
  const p = auxDes();
  delete p.reseau;
  p.cases = p.cases.slice(0, 36);
  p.etoile = 30;
  p.joueurs[0].pos = 33;
  P.lancer(p, [7]);
  assert.equal(p.joueurs[0].pos, 4);
});

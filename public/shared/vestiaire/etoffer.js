/**
 * VESTIAIRE — étoffer les épisodes (déterministe : chaque épisode a sa graine).
 *
 * 1. Qui est sur le terrain : dans un match ou un entraînement, un personnage principal qu'on n'a pas encore rencontré
 *    (ni avant cette scène, ni dans elle), éliminé plus tôt dans la saison, ou cité dans `absents` de la scène, ne joue pas :
 *    un remplaçant du banc (BANC de clubs.js) prend sa place, ravi (c'est sa chance de monter au classement).
 *    La scène reçoit `effectifs` ([clés de l'équipe 0, clés de l'équipe 1]) et `entrants`.
 * 2. Plus de terrain : chaque épisode reçoit une opposition à l'entraînement (après sa première scène au terrain, sinon au début),
 *    et ses matchs s'allongent de séquences de jeu : du vrai jeu, des face-à-face avec dialogue (action 'duel' de chore.js,
 *    le geste dépend de l'arme de l'attaquant), des armes mises en scène. Jamais de but : le scénario décide du score.
 *    On ajoute jusqu'à une durée entre 10 min 30 et 11 min 30 (DUREE_MIN–DUREE_MAX : 10 à 12 minutes) ; le film (`film: true`) : 65 min.
 * 3. Les départs : `sortent` / `reviennent` sur une scène (un joueur quitte le Fort, ou y revient) ; `places: { entrant: sortant }` force un joueur dans l'équipe.
 */
import { CLUBS, PERSOS, equipesDuMatch, estPrincipal } from './clubs.js';
import { dureeEpisode, dureePlan } from './duree.js';
import { PROVOC, REPONSE, REPONSE_COMMUNE, PENSEE, BATTU, GAGNE_DEF, PERDU_ATT, TIR_RATE, BANC } from './repliques.js';

export const DUREE_MIN = 600, DUREE_MAX = 720, DUREE_FILM = 3900;

const alea = (graine) => {
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};

/** Les personnages d'une suite de plans (cases, actions, classements). */
export function clesDe(plans) {
  const k = new Set();
  for (const p of plans) {
    if (Array.isArray(p)) { if (p[0]) k.add(p[0]); }
    else if (p && p.a) for (const c of [p.qui, p.passeur, p.par, p.gardien, p.contre, ...(p.dribble || []), ...(p.seuls || [])]) { if (c) k.add(c); }
    else if (p && p.classement) for (const l of p.classement) k.add(l[1]);
  }
  return k;
}

const auTerrain = (sc) => !!sc.match || sc.lieu === 'terrain';
const clubsDe = (sc) => equipesDuMatch(sc.match ? sc : { ...sc, match: 'entrainement' });
const nomCourt = (cle) => (PERSOS[cle]?.nom || '').split(' ').slice(-1)[0];

/** Les gestes de chaque arme dans un face-à-face. */
const GESTES_ARME = {
  dribble: ['sombrero', 'petitpont', 'roulette', 'elastico', 'arc', 'talonnade', 'passement'],
  miroir: ['sombrero', 'roulette', 'elastico', 'arc', 'petitpont', 'passement'],
  vitesse: ['grandpont', 'grandpont', 'crochet'],
  frappe: ['feinte', 'feinte', 'crochet'], volee: ['feinte', 'crochet'], vision: ['feinte', 'crochet', 'passement'],
  passe: ['aveugle', 'aveugle', 'crochet'], defense: ['crochet', 'passement'], gardien: ['crochet'],
};

export function etoffer(episodes) {
  const vus = new Set();
  let saison = 0, out = new Set();
  for (const e of episodes) {
    if (e.s !== saison) { saison = e.s; out = new Set(); }
    const r = alea(e.id * 7919 + 17);
    const choix = (l) => l[Math.floor(r() * l.length)];
    // Les répliques : pas deux fois la même dans un épisode (on vide un sac avant de le remplir).
    const sacs = new Map();
    const tirer = (liste) => { let sac = sacs.get(liste); if (!sac || !sac.length) { sac = [...liste]; sacs.set(liste, sac); } return sac.splice(Math.floor(r() * sac.length), 1)[0]; };
    const dire = (cle, ex, liste, autre) => [cle, ex, tirer(liste).replace('{autre}', nomCourt(autre))];

    /** Qui joue : les absents laissent leur place à un remplaçant. */
    const composer = (sc, connus = vus, sortis = out) => {
      const dans = clesDe(sc.plans);
      const entrants = [];
      sc.effectifs = clubsDe(sc).map((k) => {
        const banc = CLUBS[k].banc.map((j) => j.cle).filter((c) => !dans.has(c));
        return CLUBS[k].joueurs.map((j) => {
          const absent = !dans.has(j.cle) && ((sc.absents || []).includes(j.cle) || (estPrincipal(j.cle) && (!connus.has(j.cle) || sortis.has(j.cle))));
          if (!absent || !banc.length) return j.cle;
          const b = banc.shift();
          entrants.push(b);
          return b;
        });
      });
      for (const [ent, sort] of Object.entries(sc.places || {})) for (const l of sc.effectifs) { const i = l.indexOf(sort); if (i >= 0) l[i] = ent; }
      sc.entrants = entrants;
    };

    const base = e.scenes;
    const scenes = [];
    let opposition = null, finTerrain = false;
    const aOpp = base.some((sc) => sc.opposition);
    // Ce qu'on sait au moment de l'opposition (elle se joue tôt dans l'épisode) : copie prise en passant.
    let avantOpp = [new Set(vus), new Set(out)];
    base.forEach((sc0) => {
      const sc = { ...sc0, plans: [...sc0.plans] };
      for (const k of sc0.reviennent || []) out.delete(k);
      // On ne connaît un personnage qu'à partir de la scène où il apparaît.
      for (const k of clesDe(sc0.plans)) vus.add(k);
      if (auTerrain(sc)) {
        composer(sc);
        // Dans un vrai match, le remplaçant qui entre le dit (pas à l'entraînement ni dans un exercice).
        if (sc.match && sc.match !== 'entrainement' && !sc.plans.some((p) => p && p.seuls) && sc.entrants.length) {
          let i = 0;
          while (i < sc.plans.length && !Array.isArray(sc.plans[i]) && (sc.plans[i].score || sc.plans[i].sifflet || sc.plans[i].titre)) i++;
          sc.plans.splice(i, 0, ...sc.entrants.slice(0, 2).map((b) => dire(b, 'sourire', BANC)));
        }
      }
      scenes.push(sc);
      for (const p of sc0.plans) if (p && p.classement) for (const l of p.classement) if (l[3]) out.add(l[1]);
      for (const k of sc0.sortent || []) out.add(k);
      // L'opposition se joue après la première suite de scènes au terrain (ou après la première scène s'il n'y en a pas).
      if (!finTerrain) {
        if (auTerrain(sc0)) { opposition = { apres: sc, contre: sc0.match === 'entrainement' ? sc0.contre : null }; avantOpp = [new Set(vus), new Set(out)]; }
        else if (opposition) finTerrain = true;
        else if (scenes.length === 1 && !base.some(auTerrain)) { opposition = { apres: sc, contre: null }; avantOpp = [new Set(vus), new Set(out)]; finTerrain = true; }
      }
    });

    // L'opposition à l'entraînement : cinq contre cinq, dans la halle.
    const opp = {
      ajout: true, nous: base[0].nous, match: 'entrainement', contre: opposition?.contre || 'chasubles', stade: e.film ? 'continent' : 'cour', opposition: true,
      plans: [['', 'neutre', opposition ? 'Puis, opposition à cinq contre cinq.' : 'À l’entraînement. Opposition à cinq contre cinq.']],
    };
    if (!aOpp) {
      composer(opp, ...avantOpp);
      if (opposition) scenes.splice(scenes.indexOf(opposition.apres) + 1, 0, opp); else scenes.unshift(opp);
    }
    e.base = base;
    e.scenes = scenes;

    /* ---- Les séquences de jeu ---- */
    const poids = (sc, cle, att) => (estPrincipal(cle) ? 4 : sc.entrants.includes(cle) ? 3 : 1) * (att && ['dribble', 'miroir'].includes(PERSOS[cle]?.arme) ? 1.5 : 1);
    const tirerJoueur = (sc, liste, att, eviter) => {
      const l = liste.filter((c) => c !== eviter);
      const w = l.map((c) => poids(sc, c, att));
      let x = r() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < l.length; i++) { x -= w[i]; if (x <= 0) return l[i]; }
      return l[l.length - 1];
    };
    let dernier = null;

    /** Une arme mise en scène (sans but). */
    const vitrine = (sc) => {
      const E = sc.effectifs;
      const tous = [0, 1].flatMap((eq) => E[eq].map((c, i) => ({ c, eq, i })));
      const vedettes = tous.filter((x) => estPrincipal(x.c) && PERSOS[x.c].arme);
      const v = vedettes.length && r() < 0.75 ? choix(vedettes) : choix(tous.filter((x) => x.i > 0));
      const arme = PERSOS[v.c].arme || 'dribble';
      const autres = E[1 - v.eq].slice(1), amis = E[v.eq].slice(1).filter((c) => c !== v.c);
      const pense = [v.c, 'ego', tirer(PENSEE[arme] || PENSEE.dribble)];
      if (arme === 'gardien' && v.i === 0) return [pense, { a: 'but', qui: choix(autres), gardien: v.c, frappe: choix(['puissante', 'lucarne', 'enroulee', 'loin']), issue: 'arret' }];
      if (arme === 'defense' || (arme === 'gardien')) return [pense, { a: 'perte', qui: choix(autres), par: v.i === 0 ? choix(amis) : v.c }];
      if (arme === 'vitesse') return [pense, { a: 'course', qui: v.c }];
      if (arme === 'passe') return [pense, { a: 'but', qui: choix(amis), passeur: v.c, frappe: choix(['puissante', 'enroulee', 'pointe']), issue: choix(['arret', 'poteau', 'dehors']) }];
      if (['frappe', 'volee', 'vision'].includes(arme)) {
        const tir = { a: 'but', qui: v.c, passeur: choix(amis), frappe: arme === 'volee' ? 'volee' : arme === 'vision' ? 'enroulee' : choix(['puissante', 'loin', 'lucarne']), issue: choix(['arret', 'poteau', 'dehors', 'contre']) };
        return r() < 0.5 ? [pense, tir, dire(v.c, 'crie', TIR_RATE)] : [pense, tir];
      }
      // Dribble, miroir : un geste fou sur un ballon qui tombe du ciel.
      return [{ a: 'duel', qui: v.c, contre: choix(autres), geste: choix(GESTES_ARME[arme] || GESTES_ARME.dribble), cloche: true, repliques: [pense] }];
    };

    /** Une séquence : du jeu, un face-à-face, parfois une arme. */
    const sequence = (sc) => {
      const E = sc.effectifs;
      const plans = [{ jeu: Math.round(16 + r() * 16) }];
      const eA = r() < 0.62 ? 0 : 1;
      const att = tirerJoueur(sc, E[eA].slice(1), true, dernier);
      dernier = att;
      const def = tirerJoueur(sc, E[1 - eA].slice(1), false);
      const arme = PERSOS[att].arme || 'dribble';
      const dribbleur = arme === 'dribble' || arme === 'miroir';
      const geste = choix(GESTES_ARME[arme] || GESTES_ARME.dribble);
      const mur = estPrincipal(def) && PERSOS[def].arme === 'defense';
      const perdu = r() > (dribbleur ? 0.82 : 0.66) * (mur ? 0.7 : 1);
      const tir = !perdu && geste !== 'aveugle' && r() < 0.45 ? choix(['arret', 'arret', 'poteau', 'dehors']) : null;
      const cloche = r() < (dribbleur ? 0.55 : arme === 'volee' ? 0.6 : 0.15);
      const repliques = [];
      if (r() < (estPrincipal(att) || estPrincipal(def) ? 0.9 : 0.55)) {
        repliques.push(dire(def, choix(['sourire', 'serieux', 'crie']), PROVOC, att));
        repliques.push(dire(att, choix(['ego', 'serieux']), r() < 0.7 && REPONSE[arme] ? REPONSE[arme] : REPONSE_COMMUNE, def));
        if (r() < 0.45) repliques.push(dire(att, 'ego', PENSEE[arme] || PENSEE.dribble));
      } else if (r() < 0.5) repliques.push(dire(att, 'ego', PENSEE[arme] || PENSEE.dribble));
      plans.push({ a: 'duel', qui: att, contre: def, geste, cloche, ...(perdu ? { issue: 'perdu' } : {}), ...(tir ? { tir } : {}), repliques });
      if (perdu) { if (r() < 0.6) plans.push(dire(def, 'sourire', GAGNE_DEF, att)); else if (r() < 0.6) plans.push(dire(att, 'triste', PERDU_ATT)); }
      else if (tir) { if (r() < 0.55) plans.push(dire(att, 'crie', TIR_RATE)); }
      else if (r() < 0.5) plans.push(dire(def, 'choc', BATTU));
      if (r() < 0.35) plans.push(...vitrine(sc));
      return plans;
    };

    // Où couper : après un changement de score ou la mi-temps, avant une reprise du jeu, avant le coup de sifflet final.
    const coupes = (plans) => {
      const c = [];
      plans.forEach((p, i) => {
        if (Array.isArray(p)) return;
        if (p.score || p.titre) c.push(i + 1);
        else if (p.jeu && !p.a && i > 0 && !plans[i - 1].score) c.push(i);
      });
      const fin = plans.findIndex((p) => p && p.sifflet === 3);
      const l = [...new Set(c)].filter((i) => i < (fin >= 0 ? fin : plans.length)).sort((a, b) => a - b);
      return l.length ? l : [fin >= 0 ? fin : plans.length];
    };

    const lieux = scenes.filter((sc) => sc.match && !sc.plans.some((p) => p && p.seuls)).map((sc) => ({ sc, coupes: coupes(sc.plans), ajouts: new Map(), n: 0 }));
    const cible = e.film ? DUREE_FILM : DUREE_MIN + 30 + r() * 60;
    let reste = cible - dureeEpisode(e), k = 0;
    while (reste > 0 && k < (e.film ? 600 : 60)) {
      // L'opposition en premier, puis chaque match à son tour.
      const L = lieux[k % lieux.length];
      const plans = sequence(L.sc);
      const d = plans.reduce((t, p) => t + dureePlan(p, L.sc), 0);
      if (!e.film && cible - reste + d > DUREE_MAX - 5) break;
      const coupe = L.coupes[L.n++ % L.coupes.length];
      if (!L.ajouts.has(coupe)) L.ajouts.set(coupe, []);
      L.ajouts.get(coupe).push(...plans);
      reste -= d;
      k++;
    }
    for (const L of lieux) {
      const p = [];
      for (let i = 0; i <= L.sc.plans.length; i++) { if (L.ajouts.has(i)) p.push(...L.ajouts.get(i)); if (i < L.sc.plans.length) p.push(L.sc.plans[i]); }
      L.sc.plans = p;
    }
  }
  return episodes;
}

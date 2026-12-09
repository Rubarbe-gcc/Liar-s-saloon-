/**
 * ROQUE — les parties d'échecs en ligne, à deux, dans une salle à code.
 *
 * Le serveur tient la partie (shared/roque/partie.js) : chaque coup reçu est
 * vérifié, la pendule est celle du serveur. Une coupure n'est pas un départ :
 * la place attend son joueur (hub.js, enPartie / handleAway / handleResume),
 * et sa pendule continue de tourner.
 *
 * Messages (le champ `g` vaut 'roque') :
 *   → creer { nom, cadence: { min, inc } | null, variante, couleur: 'blanc'|'noir'|'hasard' }
 *   → rejoindre { code, nom }
 *   ← etat { code, moi, noms, depart, variante, coups, pendule, fin, nulle, absent, revanche }
 *   → coup { uci, n }          (n = nombre de demi-coups déjà joués, contre les doublons)
 *   → abandon · nulle (proposer, ou accepter si l'autre propose) · refuser
 *   → revanche (les deux la demandent : les couleurs s'échangent)
 *   → quitter                  ← parti (à l'autre)
 *   ← notice { msg } · erreur { msg }
 */

import { creerPartie, jouerCoup, terminer, historiqueUci, BLANC, NOIR } from '../public/shared/roque/partie.js';
import { sansMat } from '../public/shared/roque/plateau.js';
import { VARIANTES } from '../public/shared/roque/variantes.js';

const G = 'roque';
const salles = new Map();   // code → salle
const clients = new Map();  // id de place → { conn, code, nom }
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SALLE_MAX_MS = 4 * 60 * 60 * 1000;
const ATTENTE_MAX_MS = 30 * 60 * 1000;

let horloge = () => Date.now();
/** Pour les tests : une horloge à la main. */
export function reglerHorloge(f) { horloge = f || (() => Date.now()); }

const nomPropre = (n) => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 18) || 'Joueur';

function nouveauCode() {
  for (let k = 0; k < 50; k++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETTRES[Math.floor(Math.random() * LETTRES.length)];
    if (!salles.has(c)) return c;
  }
  return null;
}

function cadencePropre(c) {
  if (!c || typeof c !== 'object') return null;
  const min = Math.max(1, Math.min(60, Math.round(Number(c.min) || 0)));
  const inc = Math.max(0, Math.min(30, Math.round(Number(c.inc) || 0)));
  return Number(c.min) ? { min, inc } : null;
}

/** Joueurs : par couleur, [blanc, noir] = ids de place (ou null). */
function nouvellePartie(s) {
  s.P = creerPartie({ variante: s.variante, graine: Math.floor(Math.random() * 1e9) });
  s.reste = s.cadence ? [s.cadence.min * 60000, s.cadence.min * 60000] : null;
  s.depuis = horloge();
  s.nulle = null;
  s.revanche = [false, false];
  armer(s);
}

function couleurDe(s, id) { return s.places[0] === id ? BLANC : s.places[1] === id ? NOIR : -1; }

/** La pendule tourne dès que chaque camp a joué son premier coup. */
const pendulePart = (s) => !!s.reste && s.P.coups.length >= 2 && !s.P.fin;

function decompter(s) {
  if (!pendulePart(s)) return;
  const t = horloge(), c = s.P.pos.tour;
  s.reste[c] -= t - s.depuis;
  s.depuis = t;
  if (s.reste[c] <= 0) {
    s.reste[c] = 0;
    // Le temps de l'un est écoulé : l'autre gagne, s'il lui reste de quoi mater.
    if (sansMat(s.P.pos, c ^ 1)) terminer(s.P, null, 'temps-nulle'); else terminer(s.P, c ^ 1, 'temps');
  }
}

function armer(s) {
  clearTimeout(s.minuteur);
  s.minuteur = null;
  if (!pendulePart(s)) return;
  const c = s.P.pos.tour;
  s.minuteur = setTimeout(() => { decompter(s); if (s.P.fin) diffuser(s); else armer(s); }, Math.max(20, s.reste[c] + 20));
  if (typeof s.minuteur.unref === 'function') s.minuteur.unref();
}

function etatPour(s, id) {
  const moi = couleurDe(s, id);
  return {
    g: G, t: 'etat', code: s.code, moi,
    noms: [s.noms[0], s.noms[1]],
    depart: s.P.depart, variante: s.variante,
    coups: historiqueUci(s.P),
    cadence: s.cadence,
    pendule: s.reste ? { reste: [...s.reste], tour: s.P.pos.tour, marche: pendulePart(s) } : null,
    fin: s.P.fin, nulle: s.nulle, revanche: s.revanche,
    absent: [0, 1].map((k) => { const c = s.places[k] && clients.get(s.places[k]); return !!(c && c.absent); }),
    complet: !!(s.places[0] && s.places[1]),
  };
}

function diffuser(s) {
  decompter(s);
  for (const id of s.places) {
    const c = id && clients.get(id);
    if (c && !c.absent) c.conn.send(etatPour(s, id));
  }
}

function notice(s, sauf, msg) {
  for (const id of s.places) {
    const c = id && id !== sauf && clients.get(id);
    if (c && !c.absent) c.conn.send({ g: G, t: 'notice', msg });
  }
}

function salleDe(conn) {
  const c = clients.get(conn.id);
  return c && c.code ? salles.get(c.code) : null;
}

function fermer(s) {
  clearTimeout(s.minuteur);
  salles.delete(s.code);
  for (const id of s.places) { const o = id && clients.get(id); if (o && o.code === s.code) o.code = null; }
}

function partir(conn) {
  const c = clients.get(conn.id);
  if (!c || !c.code) return;
  const s = salles.get(c.code);
  c.code = null;
  if (!s) return;
  const k = couleurDe(s, conn.id);
  if (s.P && !s.P.fin && s.P.coups.length && s.places[k ^ 1]) terminer(s.P, k ^ 1, 'parti');
  for (const id of s.places) {
    const o = id && id !== conn.id && clients.get(id);
    if (o) { o.conn.send({ g: G, t: 'parti', fin: s.P?.fin || null }); o.code = null; }
  }
  fermer(s);
}

export function handleOpen(conn) { clients.set(conn.id, { conn, code: null, nom: 'Joueur', absent: false }); }

export function handleClose(conn) { partir(conn); clients.delete(conn.id); }

export function enPartie(conn) {
  const s = salleDe(conn);
  return !!(s && s.places[0] && s.places[1]);
}

export function handleAway(conn) {
  const c = clients.get(conn.id), s = salleDe(conn);
  if (!c || !s) return;
  c.absent = true;
  notice(s, conn.id, `📡 ${c.nom} a perdu la connexion : sa place l’attend (sa pendule tourne).`);
  diffuser(s);
}

export function handleResume(conn) {
  const c = clients.get(conn.id), s = salleDe(conn);
  if (!c) return;
  c.absent = false;
  c.conn = conn;
  if (!s) return;
  notice(s, conn.id, `✅ ${c.nom} est de retour.`);
  diffuser(s);
}

export function handleMessage(conn, msg) {
  if (!msg || typeof msg !== 'object') return;
  let c = clients.get(conn.id);
  if (!c) { handleOpen(conn); c = clients.get(conn.id); }
  c.conn = conn;
  const erreur = (m) => conn.send({ g: G, t: 'erreur', msg: m });
  const s = salleDe(conn);
  switch (msg.t) {
    case 'ping': return conn.send({ t: 'pong' });
    case 'hello': c.nom = nomPropre(msg.nom); return undefined;
    case 'creer': {
      partir(conn);
      c.nom = nomPropre(msg.nom || c.nom);
      const code = nouveauCode();
      if (!code) return erreur('Trop de salles ouvertes, réessayez.');
      const variante = VARIANTES.some((v) => v.id === msg.variante) ? msg.variante : 'classique';
      let k = msg.couleur === 'noir' ? NOIR : msg.couleur === 'blanc' ? BLANC : Math.random() < 0.5 ? BLANC : NOIR;
      const places = [null, null];
      places[k] = conn.id;
      const salle = { code, places, noms: ['', ''], variante, cadence: cadencePropre(msg.cadence), cree: horloge(), minuteur: null };
      salle.noms[k] = c.nom;
      salles.set(code, salle);
      c.code = code;
      nouvellePartie(salle);
      return diffuser(salle);
    }
    case 'rejoindre': {
      const code = String(msg.code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      const cible = salles.get(code);
      if (!cible) return erreur('Aucune salle avec ce code.');
      if (cible.places.includes(conn.id)) return diffuser(cible);
      if (cible.places[0] && cible.places[1]) return erreur('Cette salle est déjà complète.');
      partir(conn);
      c.nom = nomPropre(msg.nom || c.nom);
      const k = cible.places[0] ? NOIR : BLANC;
      cible.places[k] = conn.id;
      cible.noms[k] = c.nom;
      c.code = code;
      cible.depuis = horloge();
      notice(cible, conn.id, `${c.nom} a rejoint la salle.`);
      return diffuser(cible);
    }
    case 'coup': {
      if (!s) return erreur('Pas de partie en cours.');
      const k = couleurDe(s, conn.id);
      if (!s.places[0] || !s.places[1]) return erreur('Attendez votre adversaire.');
      decompter(s);
      if (s.P.fin) return diffuser(s);
      if (s.P.pos.tour !== k) return erreur('Ce n’est pas votre tour.');
      if (Number.isInteger(msg.n) && msg.n !== s.P.coups.length) return conn.send(etatPour(s, conn.id));
      const avant = pendulePart(s);
      let u = String(msg.uci || '');
      // Le coup spécial (séisme) : le client le demande, le serveur tire la graine.
      const act = s.P.v.action;
      if (act && u.startsWith(act.id) && !/^[a-h][1-8]/.test(u)) u = u === act.id ? `${act.id}${Math.floor(Math.random() * 1e9)}` : '';
      const r = jouerCoup(s.P, u);
      if (!r) { erreur('Coup refusé.'); return conn.send(etatPour(s, conn.id)); }
      // L'incrément, une fois par tour (une série progressive compte pour un tour).
      if (avant && s.cadence && !r.meme) s.reste[k] += s.cadence.inc * 1000;
      s.depuis = horloge();
      s.nulle = null;
      armer(s);
      return diffuser(s);
    }
    case 'abandon': {
      if (!s || s.P.fin) return undefined;
      const k = couleurDe(s, conn.id);
      terminer(s.P, k ^ 1, 'abandon');
      clearTimeout(s.minuteur);
      return diffuser(s);
    }
    case 'nulle': {
      if (!s || s.P.fin || !s.places[0] || !s.places[1]) return undefined;
      const k = couleurDe(s, conn.id);
      if (s.nulle === (k ^ 1)) { terminer(s.P, null, 'accord'); clearTimeout(s.minuteur); }
      else s.nulle = k;
      return diffuser(s);
    }
    case 'refuser': {
      if (!s) return undefined;
      s.nulle = null;
      return diffuser(s);
    }
    case 'revanche': {
      if (!s || !s.P.fin || !s.places[0] || !s.places[1]) return undefined;
      const k = couleurDe(s, conn.id);
      s.revanche[k] = true;
      if (s.revanche[0] && s.revanche[1]) {
        s.places.reverse(); s.noms.reverse();
        nouvellePartie(s);
      }
      return diffuser(s);
    }
    case 'quitter': return partir(conn);
    default: return undefined;
  }
}

export function sweep() {
  const t = horloge();
  for (const s of [...salles.values()]) {
    const seul = !s.places[0] || !s.places[1];
    if (t - s.cree > SALLE_MAX_MS || (seul && t - s.cree > ATTENTE_MAX_MS)) {
      for (const id of s.places) { const o = id && clients.get(id); if (o && !o.absent) o.conn.send({ g: G, t: 'parti', fin: null }); }
      fermer(s);
    }
  }
}

export function stats() { return { roqueSalles: salles.size }; }

/** Pour les tests. */
export function vider() { for (const s of salles.values()) clearTimeout(s.minuteur); salles.clear(); clients.clear(); }
export const _salles = salles;

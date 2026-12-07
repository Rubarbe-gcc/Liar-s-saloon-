/**
 * SCEAU — les duels de sorciers en ligne (un contre un, au meilleur des trois
 * manches), sur le modèle de la boxe CROCHET (server/boxe.js).
 *
 * Le serveur ne joue pas le combat : il réunit deux joueurs dans une salle
 * (un code de quatre lettres, ou la partie rapide : le premier qui attend
 * reçoit le suivant), leur donne la même graine, puis relaie leurs
 * touches. Chaque appareil fait tourner le même moteur (déterministe :
 * shared/sceau/combat.js) avec les
 * touches des deux joueurs, image par image : les deux écrans montrent
 * exactement le même match. Chacun prédit les touches de l'autre et corrige
 * quand elles arrivent (le « rollback » : shared/rollback.js, le même que
 * STREET COMBAT) ; le serveur, lui, ne fait que relayer.
 *
 * Les équipes se choisissent dans la salle, une fois les deux joueurs là :
 * chacun prend la sienne (pas celle de l'autre), puis se dit prêt ; le match
 * part quand les deux le sont.
 *
 * Messages (le champ `g` vaut 'sceau') ; les « équipes » y sont les sorciers, et le champ `stade` porte l'arène (arenes.js) ou 'hasard' (tirée à chaque combat ; la partie rapide est au hasard) :
 *   → creer { nom, stade }             ← salle { code, n: 0, stade }
 *   → rapide { nom }                   ← salle { code, n: 0, rapide: true } (on attend), ou salon (un adversaire attendait)
 *   → rejoindre { code, nom }          ← salon { n, code, noms, equipes, prets, stade } (aux deux)
 *   → equipe { equipe, tenue }         ← salon (aux deux), ou erreur si l'autre l'a déjà prise ; tenue : true = la seconde tenue (affichage seulement)
 *   → pret { pret }                    ← salon (aux deux), puis debut quand les deux sont prêts
 *   ← debut { n, graine, equipes, tenues, noms, stade, manche } (aux deux)
 *   → stade { stade }                  ← stade { stade } (aux deux) : l'hôte choisit le stade (avant un match, ou pour la revanche)
 *   → entrees { f, e[], fc, vu, av }   ← entrees (à l'autre) : ses touches, et où il en est
 *   → hash { f, h }                    ← hash { f, h } (à l'autre : repérer une désynchronisation)
 *   → etat { f, etat }                 ← etat (à l'autre) : l'hôte envoie son état pour que l'autre s'y recale
 *   → sonde { id }                     ← sonde { id } : pour mesurer le ping
 *   → revanche                         ← revanche { n } puis debut quand les deux sont d'accord
 *   → quitter                          ← parti (à l'autre)
 *
 * Une connexion qui tombe en pleine salle n'est pas un départ : la place attend
 * quelques minutes (server/hub.js) ; l'autre est prévenu (absent), puis du retour
 * (revenu). Les touches perdues entre-temps repartent toutes seules (le rollback
 * renvoie celles qui ne sont pas confirmées).
 */

import { SORCIER as EQUIPE } from '../public/shared/sceau/sorciers.js';
import { ARENES_IDS, areneValide } from '../public/shared/sceau/arenes.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LEN = 4;
/** Une salle sans adversaire est oubliée au bout de… */
const ATTENTE_TTL = 20 * 60 * 1000;
/** Une salle sans nouvelles depuis… */
const SALLE_TTL = 60 * 60 * 1000;

const salles = new Map();
const clients = new Map();
const rnd = (n) => Math.floor(Math.random() * n);

function nouveauCode() {
  for (let i = 0; i < 200; i++) {
    let c = '';
    for (let k = 0; k < CODE_LEN; k++) c += ALPHABET[rnd(ALPHABET.length)];
    if (!salles.has(c)) return c;
  }
  return Date.now().toString(36).toUpperCase().slice(-6);
}
const nettoyerNom = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 12) || 'Joueur';
/** Une vraie équipe, sinon rien. */
const equipeValide = (id) => (typeof id === 'string' && EQUIPE[id] ? id : null);
const envoyer = (c, m) => { if (c?.conn) c.conn.send({ g: 'sceau', ...m }); };
/** Une arène qui existe, ou « au hasard ». */
const stadeValide = (st) => (st === 'hasard' ? 'hasard' : areneValide(st));
/** La partie rapide : le joueur qui attend un adversaire (dans sa salle à lui). */
let fileRapide = null;
const entier = (v, min, max, defaut = min) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : defaut; };
/** L'état envoyé par l'hôte pour un recalage : au plus… */
const ETAT_MAX = 60000;

export function handleOpen(conn) {
  clients.set(conn.id, { conn, code: null, n: -1 });
}

/** Où en est le salon (les équipes choisies, qui est prêt) : à chacun des deux. */
function salon(s) {
  s.joueurs.forEach((j, n) => envoyer(j, { t: 'salon', n, code: s.code, noms: s.noms, equipes: s.equipes, tenues: s.tenues || [false, false], prets: s.prets, stade: s.stade }));
}

function demarrer(s) {
  s.enJeu = true;
  s.graine = rnd(2 ** 31);
  s.revanche = [false, false];
  s.manche += 1;
  s.vu = Date.now();
  const stade = s.stade === 'hasard' ? ARENES_IDS[rnd(ARENES_IDS.length)] : s.stade;
  s.joueurs.forEach((j, n) => envoyer(j, { t: 'debut', n, graine: s.graine, equipes: s.equipes, tenues: s.tenues || [false, false], noms: s.noms, stade, manche: s.manche }));
}

function quitter(c) {
  const s = c && c.code && salles.get(c.code);
  if (c && fileRapide === c) fileRapide = null;
  if (c) { c.code = null; c.n = -1; }
  if (!s) return;
  salles.delete(s.code);
  for (const j of s.joueurs) {
    if (!j || j === c) continue;
    envoyer(j, { t: 'parti' });
    j.code = null;
    j.n = -1;
  }
}

export function handleMessage(conn, m) {
  if (!m || typeof m !== 'object') return;
  let c = clients.get(conn.id);
  if (!c) { handleOpen(conn); c = clients.get(conn.id); }
  c.conn = conn;
  const s = c.code ? salles.get(c.code) : null;
  if (s) s.vu = Date.now();
  switch (m.t) {
    case 'ping':
      return conn.send({ t: 'pong' });
    case 'sonde':
      return envoyer(c, { t: 'sonde', id: entier(m.id, 0, 1e9) });
    case 'stade': {
      // Seul l'hôte choisit ; le stade vaut pour le prochain match (ou la revanche).
      if (!s || c.n !== 0) return;
      s.stade = stadeValide(m.stade);
      for (const j of s.joueurs) envoyer(j, { t: 'stade', stade: s.stade });
      return;
    }
    case 'rapide': {
      // Quelqu'un attend déjà : on le rejoint. Sinon, c'est nous qui attendons.
      const attend = fileRapide && fileRapide !== c ? salles.get(fileRapide.code) : null;
      if (attend && !attend.joueurs[1]) {
        quitter(c);
        fileRapide = null;
        attend.joueurs[1] = c;
        attend.noms[1] = nettoyerNom(m.nom);
        c.code = attend.code;
        c.n = 1;
        return salon(attend);
      }
      quitter(c);
      const code = nouveauCode();
      salles.set(code, { code, rapide: true, joueurs: [c, null], equipes: [null, null], tenues: [false, false], prets: [false, false], enJeu: false, noms: [nettoyerNom(m.nom), null], stade: 'hasard', manche: 0, graine: 0, revanche: [false, false], cree: Date.now(), vu: Date.now() });
      c.code = code;
      c.n = 0;
      fileRapide = c;
      return envoyer(c, { t: 'salle', code, n: 0, stade: 'hasard', rapide: true });
    }
    case 'creer': {
      quitter(c);
      const code = nouveauCode();
      const salle = { code, joueurs: [c, null], equipes: [null, null], tenues: [false, false], prets: [false, false], enJeu: false, noms: [nettoyerNom(m.nom), null], stade: stadeValide(m.stade), manche: 0, graine: 0, revanche: [false, false], cree: Date.now(), vu: Date.now() };
      salles.set(code, salle);
      c.code = code;
      c.n = 0;
      return envoyer(c, { t: 'salle', code, n: 0, stade: salle.stade });
    }
    case 'rejoindre': {
      const code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const salle = salles.get(code);
      if (!salle) return envoyer(c, { t: 'erreur', msg: 'Aucune salle avec ce code.' });
      if (salle.joueurs[1] || salle.joueurs[0] === c) return envoyer(c, { t: 'erreur', msg: 'Cette salle est déjà pleine.' });
      quitter(c);
      salle.joueurs[1] = c;
      salle.noms[1] = nettoyerNom(m.nom);
      c.code = code;
      c.n = 1;
      return salon(salle);
    }
    case 'equipe': {
      // Une équipe par joueur : pas celle de l'autre. En changer annule « prêt ».
      if (!s || s.enJeu) return;
      const id = equipeValide(m.equipe);
      if (!id) return;
      if (s.equipes[1 - c.n] === id) return envoyer(c, { t: 'erreur', msg: 'Ton adversaire a déjà pris ce sorcier.' });
      s.equipes[c.n] = id;
      (s.tenues ||= [false, false])[c.n] = m.tenue === true;
      s.prets[c.n] = false;
      return salon(s);
    }
    case 'pret': {
      if (!s || s.enJeu || !s.equipes[c.n]) return;
      s.prets[c.n] = m.pret !== false;
      if (s.joueurs[1] && s.prets[0] && s.prets[1] && s.equipes[0] && s.equipes[1]) return demarrer(s);
      return salon(s);
    }
    case 'entrees': case 'hash': case 'etat': {
      if (!s || !s.joueurs[1]) return;
      const f = Number(m.f);
      if (!Number.isInteger(f) || f < 0) return;
      const autre = s.joueurs[1 - c.n];
      if (m.t === 'entrees') {
        // Ses touches des dernières images (un nombre de 14 bits chacune), et où il en est.
        const e = (Array.isArray(m.e) ? m.e.slice(-64) : [m.e]).map((x) => Number(x) & 0x3fff);
        return envoyer(autre, { t: 'entrees', f, e, fc: entier(m.fc, 0, 1e7), vu: entier(m.vu, -1, 1e7), av: entier(m.av, -600, 600, 0) });
      }
      if (m.t === 'etat') {
        if (c.n !== 0 || !m.etat || typeof m.etat !== 'object' || JSON.stringify(m.etat).length > ETAT_MAX) return;
        return envoyer(autre, { t: 'etat', f, etat: m.etat });
      }
      return envoyer(autre, { t: 'hash', f, h: String(m.h).slice(0, 40) });
    }
    case 'revanche': {
      if (!s || !s.joueurs[1] || !s.enJeu) return;
      s.revanche[c.n] = true;
      envoyer(s.joueurs[1 - c.n], { t: 'revanche', n: c.n });
      if (s.revanche[0] && s.revanche[1]) demarrer(s);
      return;
    }
    case 'quitter':
      return quitter(c);
    default:
  }
}

/** Une place à garder si sa connexion tombe : un joueur dans une salle à deux. */
export function enPartie(conn) {
  const c = clients.get(conn.id);
  const s = c && c.code && salles.get(c.code);
  return !!(s && s.joueurs[0] && s.joueurs[1]);
}

/** Sa connexion vient de tomber : l'autre attend (au lieu d'un écran figé sans explication). */
export function handleAway(conn) {
  const c = clients.get(conn.id);
  const s = c && c.code && salles.get(c.code);
  if (!s) return;
  envoyer(s.joueurs[1 - c.n], { t: 'absent', n: c.n, nom: s.noms[c.n] });
}

/** Il est revenu : on le dit à l'autre, et on lui redonne la salle (le match, lui, continue sur son appareil). */
export function handleResume(conn) {
  const c = clients.get(conn.id);
  const s = c && c.code && salles.get(c.code);
  if (!s) return;
  s.vu = Date.now();
  envoyer(s.joueurs[1 - c.n], { t: 'revenu', n: c.n, nom: s.noms[c.n] });
  if (!s.enJeu) salon(s);
}

export function handleClose(conn) {
  const c = clients.get(conn.id);
  clients.delete(conn.id);
  if (c) quitter(c);
}

export function sweep() {
  const maintenant = Date.now();
  for (const s of salles.values()) {
    const vieille = !s.joueurs[1] ? maintenant - s.cree > ATTENTE_TTL : maintenant - s.vu > SALLE_TTL;
    if (vieille) quitter(s.joueurs[0]);
  }
}

export function stats() {
  return { sceauSalles: salles.size };
}

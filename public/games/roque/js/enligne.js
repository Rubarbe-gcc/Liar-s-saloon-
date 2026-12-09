/**
 * ROQUE — le jeu en ligne, côté navigateur : la salle à code, la connexion
 * qui tient (shared/connexion.js) et la reprise après une coupure
 * (shared/reprise.js). Le serveur (server/roque.js) vérifie chaque coup et
 * tient la pendule ; main.js affiche ce qu'il envoie.
 */

import * as reprise from '../../../shared/reprise.js';
import { creerConnexion } from '../../../shared/connexion.js';
import { variante } from '../../../shared/roque/variantes.js';

const $ = (id) => document.getElementById(id);
const JEU = 'roque';
let o = null;
let salle = null;       // le code de la salle où l'on est
let codeVoulu = null;
let attendReprise = false;
let enJeu = false;

function statut(m, cls = '') {
  const e = $('en-statut');
  e.textContent = m;
  e.className = `note ${cls}`;
}

const net = creerConnexion({
  jeu: JEU,
  g: JEU,
  ouverte: () => envoyer({ t: 'hello', nom: nom() }),
  message: (m) => traiter(m),
  enPartie: () => enJeu,
  code: () => salle,
  statut: (s) => {
    if (s === 'connexion') statut('Connexion au serveur…');
    else if (s === 'connecte') statut('Connecté. Ouvre une salle, ou entre un code.', 'ok');
    else {
      if (enJeu) o.toast('Connexion perdue : on se reconnecte, ta place t’attend…', 3500);
      statut(s === 'injoignable' ? 'Le serveur ne répond pas (il se réveille peut-être, ça peut prendre une minute). On réessaie…' : 'Connexion perdue. Nouvelle tentative…', 'ko');
    }
  },
});

export const envoyer = (msg) => net.envoyer(msg);
const nom = () => ($('en-nom').value.trim() || o.reglages.nom || 'Joueur').slice(0, 18);

function connecter() {
  if (!net.voulue() && !salle) attendReprise = reprise.adopter(JEU);
  net.ouvrir();
}

function traiter(m) {
  switch (m.t) {
    case 'session':
      if (m.repris) { attendReprise = false; o.toast('✅ Te revoilà dans la partie.', 2400); return; }
      if (attendReprise) {
        attendReprise = false;
        reprise.oublier(JEU);
        if (!enJeu) o.toast('Cette partie n’existe plus : elle est finie, ou l’attente a dépassé 5 minutes.', 3800);
      }
      if (enJeu) { enJeu = false; salle = null; porte(true); o.aller('s-enligne'); o.toast('La partie a continué sans toi.', 3200); }
      else if (codeVoulu) { envoyer({ t: 'rejoindre', code: codeVoulu, nom: nom() }); codeVoulu = null; }
      return;
    case 'etat':
      salle = m.code;
      enJeu = !!m.complet && !m.fin;
      if (enJeu) reprise.enPartie(JEU, { code: salle }); else if (m.fin) reprise.oublier(JEU);
      o.etat(m);
      return;
    case 'notice': o.notice(m.msg); return;
    case 'erreur': o.toast(m.msg, 3200); return;
    case 'parti':
      salle = null; enJeu = false;
      reprise.oublier(JEU);
      porte(true);
      o.parti(m.fin);
      return;
    default:
  }
}

function porte(ouverte) {
  $('en-porte').hidden = !ouverte;
  $('en-salle').hidden = ouverte;
}

/** La salle est ouverte, l'adversaire n'est pas encore là. */
export function salleOuverte(e) {
  salle = e.code;
  porte(false);
  $('en-code-salle').textContent = e.code;
  const v = variante(e.variante);
  $('en-salle-info').textContent = `Tu joues les ${e.moi ? 'Noirs' : 'Blancs'} · ${e.cadence ? `${e.cadence.min} min${e.cadence.inc ? ` +${e.cadence.inc} s` : ''}` : 'sans pendule'} · ${v.nom}. En attente…`;
  if (o.ecran() !== 's-enligne') o.aller('s-enligne');
}

export function envoyerCoup(uci, n) { envoyer({ t: 'coup', uci, n }); }

export function quitter() {
  envoyer({ t: 'quitter' });
  salle = null; enJeu = false;
  reprise.oublier(JEU);
  porte(true);
}

export function majVariante() { $('en-variante-nom').textContent = variante(o.reglages.variante).nom; }

export function init(api) {
  o = api;
  const R = o.reglages;
  const choix = (id, cle) => {
    const box = $(id);
    const maj = () => box.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.dataset.v === R[cle]));
    maj();
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { R[cle] = b.dataset.v; o.sauver(); maj(); } });
  };
  choix('en-pendule', 'enPendule');
  choix('en-couleur', 'enCouleur');
  majVariante();
  $('en-creer').addEventListener('click', () => {
    const n = nom(); R.nom = n; o.sauver();
    if (!net.ouverte()) { o.toast('Pas encore connecté…'); connecter(); return; }
    envoyer({ t: 'creer', nom: n, cadence: o.cadence(R.enPendule), couleur: R.enCouleur, variante: R.variante });
  });
  const rejoindre = () => {
    const code = $('en-code').value.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length !== 4) { o.toast('Le code fait 4 lettres.'); return; }
    const n = nom(); R.nom = n; o.sauver();
    if (!net.ouverte()) { codeVoulu = code; connecter(); return; }
    envoyer({ t: 'rejoindre', code, nom: n });
  };
  $('en-rejoindre').addEventListener('click', rejoindre);
  $('en-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') rejoindre(); });
  $('en-annuler').addEventListener('click', quitter);
  $('en-retour').addEventListener('click', () => { if (salle && !enJeu) quitter(); o.aller('s-menu'); });
  $('en-copier').addEventListener('click', async () => {
    const url = `${location.origin}/games/roque/?salle=${salle || ''}`;
    try { await navigator.clipboard.writeText(url); o.toast('Lien copié.'); } catch { o.toast(url, 6000); }
  });

  reprise.surveiller(JEU);
  reprise.bandeau(JEU, {
    visible: () => !o.partieEnCours() && ['s-menu', 's-enligne'].includes(o.ecran()),
    rejoindre: () => { o.aller('s-enligne'); entrer(); },
  });
  const code = new URLSearchParams(location.search).get('salle');
  if (code) {
    codeVoulu = code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    setTimeout(() => { o.aller('s-enligne'); entrer(); }, 50);
  }
}

/** On arrive sur l'écran en ligne. */
export function entrer() {
  if (!$('en-nom').value) $('en-nom').value = o.reglages.nom || '';
  majVariante();
  if (!salle) porte(true);
  connecter();
  if (net.ouverte()) statut('Connecté. Ouvre une salle, ou entre un code.', 'ok');
}

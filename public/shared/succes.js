/**
 * Insert Coin — le profil du joueur et ses succès, communs à toute l'arcade.
 *
 * Un pseudo et un avatar, repris par chaque jeu qui demande un nom ; et des
 * succès à débloquer dans tous les jeux. Tout reste sur l'appareil
 * (localStorage). Débloquer un succès affiche un petit bandeau doré, quel que
 * soit le jeu où l'on se trouve.
 *
 * Le profil se sauvegarde aussi EN LIGNE, sous un « code de profil » tiré au
 * hasard : un navigateur qui efface ses données, un autre téléphone, l'appli
 * installée à côté du navigateur — on y retrouve tout avec ce code. Rien ne se
 * perd : deux profils se FUSIONNENT (tous les succès des deux, chacun à sa
 * date la plus ancienne). Voir server/sauvegarde.js (`espace=profil`).
 *
 * Module de navigateur, mais sans danger hors navigateur : sans `document`
 * ni `localStorage`, il ne fait rien.
 */

const CLE = 'insertcoin.profil';

export const JEUX = {
  arcade: { nom: 'Insert Coin', glyphe: '🕹️' },
  saloon: { nom: 'Liar’s Saloon', glyphe: '🎴', url: '/games/liars-saloon/' },
  zenith: { nom: 'ZÉNITH', glyphe: '⚡', url: '/games/zenith/' },
  raid: { nom: 'RAID', glyphe: '⚔', url: '/games/raid/' },
  brasier: { nom: 'BRASIER', glyphe: '🔥', url: '/games/brasier/' },
  skullking: { nom: 'Skull King', glyphe: '💀', url: '/games/skull-king/' },
  baltrou: { nom: 'Baltrou', glyphe: '🃏', url: '/games/baltrou/' },
  fiesta: { nom: 'Fiesta', glyphe: '🎉', url: '/games/fiesta/' },
  street: { nom: 'Street Combat', glyphe: '🥊', url: '/games/street-combat/' },
  echo: { nom: 'ÉCHO', glyphe: '🎤', url: '/games/echo/' },
  velours: { nom: 'Le Velours Noir', glyphe: '🎰', url: '/games/velours-noir/' },
  // La clé « petitpont » date du foot seul : on la garde (succès et visites déjà gagnés), c'est l'appli PLEIN STADE.
  petitpont: { nom: 'Plein Stade', glyphe: '🏟️', url: '/games/plein-stade/' },
  sceau: { nom: 'SCEAU', glyphe: '🔮', url: '/games/sceau/' },
};
/** Les jeux qu'il faut avoir ouverts pour le succès « Touche-à-tout ». */
const A_VISITER = Object.keys(JEUX).filter((j) => j !== 'arcade');

const s = (id, jeu, glyphe, titre, texte) => ({ id, jeu, glyphe, titre, texte });

export const SUCCES = [
  s('arcade-profil', 'arcade', '🪪', 'Une identité', 'Choisir son pseudo dans le profil.'),
  s('arcade-explorateur', 'arcade', '🧭', 'Touche-à-tout', 'Ouvrir chacun des jeux de l’arcade.'),

  s('saloon-premiere', 'saloon', '🤠', 'Dernier assis', 'Gagner une partie de Liar’s Saloon.'),
  s('saloon-impitoyable', 'saloon', '🎩', 'Plus menteur que les menteurs', 'Gagner contre des adversaires Impitoyables.'),
  s('saloon-diable', 'saloon', '😈', 'Pacte avec le Diable', 'Gagner une partie avec la Carte du Diable.'),
  s('saloon-demasque', 'saloon', '🔍', 'L’œil du shérif', 'Démasquer un menteur.'),
  s('saloon-nerfs', 'saloon', '🔫', 'Nerfs d’acier', 'Survivre au revolver quand il ne reste qu’une chambre.'),
  s('saloon-enligne', 'saloon', '🌐', 'Roi du saloon', 'Gagner une partie en ligne.'),

  s('zenith-victoire', 'zenith', '🥊', 'Premier sang', 'Gagner un combat contre l’ordinateur.'),
  s('zenith-legende', 'zenith', '🌟', 'Plus fort que la légende', 'Battre l’ordinateur au niveau Légende.'),
  s('zenith-mi-tour', 'zenith', '🗼', 'À mi-hauteur', 'Franchir le quatrième étage de l’Ascension.'),
  s('zenith-sommet', 'zenith', '👑', 'Au Zénith', 'Vaincre le Souverain au sommet de l’Ascension.'),
  s('zenith-enligne', 'zenith', '🌐', 'Champion de l’arène', 'Gagner un combat en ligne.'),

  s('raid-chapitre', 'raid', '🗡', 'Premiers pas', 'Vaincre le boss du premier chapitre.'),
  s('raid-roi', 'raid', '👑', 'Le Roi Sans Aube', 'Terminer l’aventure.'),
  s('raid-difficile', 'raid', '🔥', 'Sans pitié', 'Terminer l’aventure en Difficile ou en Hardcore.'),
  s('raid-hardcore', 'raid', '💀', 'Une seule vie', 'Terminer l’aventure en Hardcore.'),
  s('raid-legende', 'raid', '🌟', 'Une rencontre légendaire', 'Recruter un héros légendaire.'),
  s('raid-plus', 'raid', '⭐', 'Encore une fois', 'Terminer une Partie +.'),

  s('brasier-premier', 'brasier', '🏆', 'Dernier debout', 'Finir premier d’une partie de BRASIER.'),
  s('brasier-top4', 'brasier', '🥉', 'Dans les flammes', 'Finir dans les quatre premiers.'),
  s('brasier-triple', 'brasier', '✨', 'Trois fois rien', 'Fusionner un triple doré.'),
  s('brasier-rang6', 'brasier', '⭐', 'Taverne légendaire', 'Monter sa taverne au rang 6.'),
  s('baltrou-champion', 'baltrou', '👑', 'Champion', 'Vaincre le ROI en mode Classique.'),
  s('baltrou-sans-pitie', 'baltrou', '🔥', 'Sans pitié', 'Gagner une partie Classique sans jamais défausser.'),
  s('baltrou-increvable', 'baltrou', '♾️', 'Increvable', 'Atteindre l’Ante 10 en mode Infini.'),
  s('baltrou-pacte-sombre', 'baltrou', '🌑', 'Pacte sombre', 'Posséder 3 Jokers négatifs en même temps.'),
  s('baltrou-elu', 'baltrou', '🌌', 'Élu des dieux', 'Posséder un Joker mythique.'),
  s('baltrou-jackpot', 'baltrou', '💥', 'Jackpot', 'Marquer 50 000 points en une seule main.'),
  s('baltrou-astronome', 'baltrou', '🪐', 'Astronome', 'Monter une main de poker au niveau 10.'),
  s('baltrou-mise-doree', 'baltrou', '🥇', 'Mise Dorée', 'Gagner une partie Classique en Mise Dorée.'),
  s('fiesta-victoire', 'fiesta', '🎉', 'Roi de la fête', 'Gagner une partie de FIESTA.'),
  s('fiesta-expert', 'fiesta', '🤖', 'Plus fort que la machine', 'Gagner une partie contre des ordinateurs Experts.'),
  s('fiesta-tous', 'fiesta', '🕹️', 'Touche-à-tout de la fête', 'Jouer à tous les mini-jeux.'),
  s('fiesta-tour', 'fiesta', '🧱', 'Architecte', 'Monter une Tour Infernale de 15 étages.'),
  s('fiesta-eclair', 'fiesta', '🤠', 'La gâchette la plus rapide', 'Tirer en moins de 250 ms en moyenne au Duel au Soleil.'),
  s('fiesta-heros', 'fiesta', '🦸', 'Seul contre tous', 'Gagner un mini-jeu « 1 contre tous » en étant le joueur seul.'),
  s('fiesta-double-six', 'fiesta', '🎲', 'Double six', 'Arrêter ses deux dés sur 6.'),
  s('street-victoire', 'street', '🥊', 'Premier sang', 'Gagner un combat contre l’ordinateur à STREET COMBAT.'),
  s('street-combo', 'street', '💥', 'Combo dévastateur', 'Enchaîner un combo de 8 coups.'),
  s('street-ulti', 'street', '🌟', 'Coup de grâce', 'Finir un adversaire avec un ultime.'),
  s('street-perfect', 'street', '✨', 'Perfect !', 'Gagner un round sans perdre un point de vie.'),
  s('street-campagne', 'street', '👑', 'La Fracture refermée', 'Terminer le mode Histoire de STREET COMBAT.'),
  s('street-chaos', 'street', '🌌', 'Là où tout finit', 'Vaincre Le Chaos dans le mode Histoire.'),
  s('street-tournoi', 'street', '🏆', 'Champion invaincu', 'Gagner le Tournoi en difficile.'),
  s('street-tour', 'street', '🗼', 'Au sommet', 'Gravir la Tour des défis jusqu’au bout.'),
  s('street-vraie-fin', 'street', '🌅', 'Une seconde rendue', 'Obtenir la vraie fin du mode Histoire.'),
  s('street-premier', 'street', '♾️', 'La boucle est fermée', 'Vaincre le Premier Héros au cœur de l’horloge.'),
  s('street-arcade', 'street', '🕹️', 'Insert Coin', 'Terminer le mode Arcade.'),
  s('street-arcade-pur', 'street', '🪙', 'Sans remettre une pièce', 'Terminer l’Arcade en difficile sans jamais perdre.'),
  s('street-mur', 'street', '🧱', 'Démolition', 'Briser un mur et envoyer l’adversaire dans la zone d’à côté.'),
  s('street-defis', 'street', '⭐', 'Maître du combo', 'Réussir les cinq défis de combos d’un combattant.'),
  s('street-defis10', 'street', '🌟', 'Encyclopédie du combo', 'Réussir tous les défis de combos de dix combattants.'),
  s('street-niveau10', 'street', '🎖️', 'Aguerri', 'Monter son héros au niveau 10.'),
  s('street-niveau20', 'street', '👑', 'Légende vivante', 'Monter son héros au niveau 20.'),
  s('street-enligne', 'street', '🌐', 'Champion du réseau', 'Gagner un combat en ligne.'),
  s('street-tuto', 'street', '🎓', 'Bon élève', 'Terminer le tutoriel.'),
  s('street-tous', 'street', '🃏', 'Toute la bande', 'Débloquer tous les combattants.'),
  s('brasier-quete', 'brasier', '📜', 'Quête accomplie', 'Accomplir une quête dans une partie Quête.'),
  s('brasier-anomalie', 'brasier', '🌀', 'Maître du chaos', 'Finir dans les quatre premiers d’une partie Anomalie.'),

  s('sk-victoire', 'skullking', '💀', 'Skull King', 'Gagner une partie de Skull King.'),
  s('sk-parfait', 'skullking', '🎯', 'Parole de pirate', 'Tenir tous ses paris sur une partie entière.'),
  s('sk-zero', 'skullking', '🫥', 'Rien vu, rien pris', 'Réussir un pari de zéro à la manche 8 ou plus.'),
  s('sk-sirene', 'skullking', '🧜‍♀️', 'Le chant des sirènes', 'Capturer le Skull King avec une sirène.'),
  s('sk-custom', 'skullking', '✦', 'Cartes maison', 'Gagner une partie en mode custom.'),

  s('echo-partie', 'echo', '🎤', 'Première scène', 'Finir une partie d’ÉCHO.'),
  s('echo-victoire', 'echo', '🏅', 'La plus belle voix', 'Gagner une partie d’ÉCHO.'),
  s('velours-blackjack', 'velours', '🂡', 'Blackjack !', 'Obtenir un blackjack naturel.'),
  s('velours-plein', 'velours', '🎯', 'En plein', 'Gagner sur un numéro plein à la roulette.'),
  s('velours-poker', 'velours', '💰', 'Gros pot', 'Remporter un pot d’au moins 1 000 jetons au poker.'),
  s('velours-tournoi', 'velours', '🏆', 'Champion du Velours', 'Gagner un tournoi de poker.'),
  s('velours-grandprix', 'velours', '👑', 'Vainqueur du Grand Prix', 'Gagner le Grand Prix du Velours.'),
  s('velours-jackpot', 'velours', '💰', 'Jackpot !', 'Décrocher le jackpot du Velours aux machines à sous.'),
  s('velours-megawin', 'velours', '🎰', 'Mega Win', 'Gagner au moins 50 fois sa mise d’un seul coup aux machines.'),
  s('velours-flambeur', 'velours', '🎩', 'Grand flambeur', 'Avoir 10 000 jetons dans sa caisse.'),

  s('echo-90', 'echo', '🎶', 'Imitation parfaite', 'Obtenir 90 / 100 ou plus à une imitation.'),

  s('foot-victoire', 'petitpont', '⚽', 'Premier match, première victoire', 'Gagner un match amical à PETIT PONT.'),
  s('foot-difficile', 'petitpont', '🔥', 'Sans trembler', 'Gagner un match amical contre l’ordinateur en Difficile.'),
  s('foot-clean', 'petitpont', '🧤', 'Cage inviolée', 'Gagner un match sans encaisser de but.'),
  s('foot-triple', 'petitpont', '🎩', 'Coup du chapeau', 'Marquer trois buts avec le même joueur dans un match.'),
  s('foot-tab', 'petitpont', '🎯', 'Nerfs d’acier', 'Gagner un match aux tirs au but.'),
  s('foot-coupe', 'petitpont', '🏆', 'La Coupe aux grandes oreilles', 'Gagner la Coupe de PETIT PONT.'),
  s('foot-coupe-difficile', 'petitpont', '👑', 'Intouchables', 'Gagner la Coupe en Difficile.'),
  s('foot-enligne', 'petitpont', '🌐', 'Roi du five', 'Gagner un match en ligne.'),

  s('sceau-victoire', 'sceau', '🔮', 'Premier sceau', 'Gagner un duel contre l’ordinateur à SCEAU.'),
  s('sceau-difficile', 'sceau', '🔥', 'Sorcier confirmé', 'Gagner un duel contre l’ordinateur en Difficile.'),
  s('sceau-parfait', 'sceau', '✨', 'Intouchable', 'Gagner une manche sans perdre un point de vie.'),
  s('sceau-felures', 'sceau', '⚡', 'Fêlures en série', 'Réussir trois Fêlures dans un même combat.'),
  s('sceau-choc', 'sceau', '🌀', 'Le dernier dôme', 'Remporter un Choc des Territoires.'),
  s('sceau-geant', 'sceau', '🗿', 'Le géant tombe', 'Vaincre le Mégalithe.'),
  s('sceau-chemin', 'sceau', '🏯', 'Le Chemin des Sceaux', 'Aller au bout du Chemin des Sceaux.'),
  s('sceau-chemin-difficile', 'sceau', '👑', 'Sans détour', 'Aller au bout du Chemin en Difficile.'),
  s('sceau-tous', 'sceau', '🎎', 'Onze sceaux', 'Aller au bout du Chemin avec chacun des onze sorciers.'),
  s('sceau-enligne', 'sceau', '🌐', 'Duelliste du réseau', 'Gagner un duel en ligne.'),
];
export const PAR_ID = Object.fromEntries(SUCCES.map((x) => [x.id, x]));

export const AVATARS = ['🙂', '😎', '🤠', '🧙', '🦊', '🐼', '🐉', '👾', '🤖', '🦄', '🐙', '🦁', '🐸', '👻', '🎃', '🌵'];

/* ------------------------------------------------------------------ */

/** Un profil propre, quoi qu'on lui donne. */
function propre(p) {
  p = p && typeof p === 'object' ? p : {};
  const succes = {};
  for (const [id, d] of Object.entries(p.succes && typeof p.succes === 'object' ? p.succes : {})) {
    if (PAR_ID[id] && Number.isFinite(Number(d))) succes[id] = Number(d);
  }
  return {
    pseudo: typeof p.pseudo === 'string' ? p.pseudo : '',
    avatar: AVATARS.includes(p.avatar) ? p.avatar : '🙂',
    succes,
    vus: Array.isArray(p.vus) ? p.vus.filter((j) => JEUX[j]) : [],
    maj: Number(p.maj) || 0,
  };
}

function lire() {
  try { return propre(JSON.parse(localStorage.getItem(CLE))); } catch { return propre(null); }
}
function ecrireLocal(p) { try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* ignore */ } }
function ecrire(p) { ecrireLocal(p); planifierEnvoi(); }

/** Le profil : { pseudo, avatar, succes: { id: date }, vus: [jeux ouverts] }. */
export const profil = () => lire();
export const pseudo = () => lire().pseudo;

export function definirProfil({ pseudo: nom, avatar } = {}) {
  const p = lire();
  if (typeof nom === 'string') p.pseudo = nom.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
  if (avatar && AVATARS.includes(avatar)) p.avatar = avatar;
  p.maj = Date.now();
  ecrire(p);
  if (p.pseudo) debloquer('arcade-profil');
  return p;
}

export const estDebloque = (id) => !!lire().succes[id];

/** Débloque un succès. Vrai s'il vient de l'être (et le bandeau s'affiche). */
export function debloquer(id) {
  const def = PAR_ID[id];
  if (!def) return false;
  const p = lire();
  if (p.succes[id]) return false;
  p.succes[id] = Date.now();
  ecrire(p);
  annoncer(def);
  return true;
}

/** Un jeu vient d'être ouvert : au sixième jeu différent, « Touche-à-tout ». */
export function visiter(jeu) {
  const p = lire();
  if (!JEUX[jeu] || p.vus.includes(jeu)) return;
  p.vus.push(jeu);
  ecrire(p);
  if (A_VISITER.every((j) => p.vus.includes(j))) debloquer('arcade-explorateur');
}

/** Les succès d'un jeu, débloqués ou non. */
export function succesDe(jeu) {
  const p = lire();
  return SUCCES.filter((x) => x.jeu === jeu).map((x) => ({ ...x, quand: p.succes[x.id] || null }));
}
export const total = () => ({ faits: Object.keys(lire().succes).filter((id) => PAR_ID[id]).length, tous: SUCCES.length });

/* ------------------------------------------------------------------ */
/* La sauvegarde en ligne                                              */
/* ------------------------------------------------------------------ */

const CLE_CODE = 'insertcoin.profil.code';
const ALPHABET_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LONGUEUR_CODE = 10;
const enNavigateur = () => typeof localStorage !== 'undefined' && typeof fetch === 'function'
  && typeof location !== 'undefined' && /^https?:$/.test(location.protocol);

export const normaliserCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LONGUEUR_CODE);
export const joliCode = (c) => (c ? `${c.slice(0, 5)}-${c.slice(5)}` : '');
const codeValide = (c) => new RegExp(`^[${ALPHABET_CODE}]{${LONGUEUR_CODE}}$`).test(c);

/** Le code de profil de cet appareil : tiré au hasard la première fois, puis gardé. */
export function codeProfil() {
  let c = null;
  try { c = localStorage.getItem(CLE_CODE); } catch { /* ignore */ }
  if (c && codeValide(c)) return c;
  const o = new Uint32Array(LONGUEUR_CODE);
  if (globalThis.crypto && crypto.getRandomValues) crypto.getRandomValues(o);
  else for (let i = 0; i < o.length; i++) o[i] = Math.floor(Math.random() * 2 ** 32);
  c = [...o].map((n) => ALPHABET_CODE[n % ALPHABET_CODE.length]).join('');
  try { localStorage.setItem(CLE_CODE, c); } catch { /* ignore */ }
  return c;
}

/**
 * Deux profils n'en font qu'un, sans rien perdre : tous les succès des deux
 * (à la date la plus ancienne), tous les jeux ouverts ; le pseudo et l'avatar
 * du plus récemment modifié.
 */
export function fusionner(a, b) {
  a = propre(a); b = propre(b);
  const succes = { ...a.succes };
  for (const [id, d] of Object.entries(b.succes)) if (!succes[id] || d < succes[id]) succes[id] = d;
  const recent = b.maj > a.maj ? b : a;
  const autre = recent === a ? b : a;
  return {
    pseudo: recent.pseudo || autre.pseudo,
    avatar: recent.maj || !autre.maj ? recent.avatar : autre.avatar,
    succes,
    vus: [...new Set([...a.vus, ...b.vus])],
    maj: Math.max(a.maj, b.maj),
  };
}

const memeProfil = (a, b) => JSON.stringify(propre(a)) === JSON.stringify(propre(b));

async function appeler(url, options) {
  try {
    const r = await fetch(url, { cache: 'no-store', ...options });
    let json = null;
    try { json = await r.json(); } catch { /* vide */ }
    return { ok: r.ok, statut: r.status, json };
  } catch {
    return { ok: false, statut: 0, json: null };
  }
}

let envoi = 0;
let enCours = null;
function planifierEnvoi() {
  if (!enNavigateur()) return;
  clearTimeout(envoi);
  envoi = setTimeout(() => { synchroniser(); }, 1500);
}

/**
 * Synchronise le profil avec sa sauvegarde en ligne : on lit ce qui est en
 * ligne, on fusionne avec ce qui est ici, et on range le résultat des deux
 * côtés. Renvoie `{ ok, change, vide, indisponible, hors }`.
 */
export function synchroniser() {
  if (!enNavigateur()) return Promise.resolve({ ok: false, hors: true });
  if (enCours) return enCours;
  enCours = (async () => {
    const code = codeProfil();
    const r = await appeler(`/api/sauvegarde?espace=profil&cle=${code}`);
    if (r.statut === 503) return { ok: false, indisponible: true };
    if (!r.ok && r.statut !== 404) return { ok: false, hors: r.statut === 0 };
    let distant = null;
    if (r.ok && r.json && typeof r.json.charge === 'string') { try { distant = JSON.parse(r.json.charge); } catch { /* illisible */ } }
    const ici = lire();
    const tout = distant ? fusionner(ici, distant) : ici;
    const change = !memeProfil(tout, ici);
    if (change) {
      ecrireLocal(tout);
      if (typeof dispatchEvent === 'function') dispatchEvent(new Event('insertcoin:profil'));
    }
    if (!distant || !memeProfil(tout, distant)) {
      const date = Math.max(Date.now(), (r.json && Number(r.json.date) + 1) || 0);
      await appeler('/api/sauvegarde', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ espace: 'profil', cle: code, charge: JSON.stringify(tout), date }),
      });
    }
    return { ok: true, change, vide: !distant };
  })().finally(() => { enCours = null; });
  return enCours;
}

/**
 * Récupère un profil avec son code (venu d'un autre appareil, ou d'avant un
 * effacement). Ce qui a été gagné ici ne se perd pas : il s'y ajoute, et cet
 * appareil prend ce code. Renvoie `{ ok, msg }`.
 */
export async function recuperer(saisi) {
  const code = normaliserCode(saisi);
  if (!codeValide(code)) return { ok: false, msg: `Le code fait ${LONGUEUR_CODE} caractères (lettres et chiffres).` };
  if (!enNavigateur()) return { ok: false, msg: 'Pas de connexion.' };
  const r = await appeler(`/api/sauvegarde?espace=profil&cle=${code}`);
  if (r.statut === 404) return { ok: false, msg: 'Aucun profil sous ce code.' };
  if (r.statut === 503) return { ok: false, msg: 'La sauvegarde en ligne n’est pas activée sur ce site.' };
  if (!r.ok) return { ok: false, msg: 'Pas de connexion. Réessayez dans un instant.' };
  try { localStorage.setItem(CLE_CODE, code); } catch { /* ignore */ }
  await synchroniser();
  return { ok: true, msg: 'Profil récupéré !' };
}

// À l'ouverture de chaque page : on se met à jour avec la sauvegarde en ligne.
if (enNavigateur()) {
  setTimeout(() => { synchroniser(); }, 600);
  // Et, sur les appareils qui le permettent, on demande à garder les données pour de bon.
  try { navigator.storage?.persist?.(); } catch { /* ignore */ }
}

/* ------------------------------------------------------------------ */
/* Le bandeau « Succès débloqué »                                      */
/* ------------------------------------------------------------------ */

const file = [];
let affiche = false;

function annoncer(def) {
  if (typeof document === 'undefined') return;
  file.push(def);
  if (!affiche) suivant();
}

function suivant() {
  const def = file.shift();
  if (!def) { affiche = false; return; }
  affiche = true;
  const b = document.createElement('div');
  b.setAttribute('role', 'status');
  b.style.cssText = 'position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top,0px));z-index:9999;'
    + 'transform:translate(-50%,-140%);transition:transform .45s cubic-bezier(.2,.9,.3,1.2);display:flex;align-items:center;gap:12px;'
    + 'max-width:calc(100% - 24px);padding:10px 16px 10px 12px;border-radius:16px;color:#2a1a02;'
    + 'background:linear-gradient(180deg,#fff2c0,#f3c95a 55%,#d99a22);border:1px solid #fff6d6;'
    + 'box-shadow:0 12px 30px rgba(0,0,0,.5),0 0 24px rgba(243,201,90,.45);font:600 14px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none';
  b.innerHTML = `<span style="font-size:28px;line-height:1">${def.glyphe}</span>`
    + `<span><span style="display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.75">🏆 Succès débloqué</span>`
    + `<b style="font-size:15px">${def.titre}</b></span>`;
  document.body.appendChild(b);
  requestAnimationFrame(() => requestAnimationFrame(() => { b.style.transform = 'translate(-50%,0)'; }));
  setTimeout(() => {
    b.style.transform = 'translate(-50%,-140%)';
    setTimeout(() => { b.remove(); suivant(); }, 500);
  }, 3600);
}

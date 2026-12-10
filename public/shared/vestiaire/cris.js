/**
 * VESTIAIRE — ce qui se dit pendant le vrai jeu (le moteur du foot) : le défenseur collé au porteur le provoque,
 * le porteur répond ou pense, un coéquipier demande le ballon, un défenseur donne des consignes.
 * Chaque joueur a ses phrases à lui, tirées une fois pour toutes de son nom (les voix sont enregistrées d'avance) ;
 * le lecteur choisit qui parle selon ce qui se passe sur le terrain.
 */
import { PERSOS } from './clubs.js';

export const CRIS = {
  // Le défenseur, au contact du porteur.
  defi: [
    'Tu passeras pas.', 'Lâche-le, tu vas le perdre.', 'Je te lâche pas d’un centimètre.', 'Vas-y, essaie pour voir.',
    'T’es lent aujourd’hui.', 'Encore toi ? Tu fatigues pas ?', 'Regarde-moi, pas le ballon.', 'Ce ballon, il est à moi.',
    'Je connais tes appuis par cœur.', 'Pas par là. Jamais par là.', 'Tu respires fort, dis donc.', 'Ici, c’est fermé.',
    'Allez, montre-moi ce que t’as.', 'Je vais te le prendre.', 'T’as plus d’issue.', 'Tu vas où comme ça ?',
  ],
  // Le porteur, à celui qui le colle.
  reponse: [
    'Lâche-moi.', 'Regarde bien, tu vas apprendre.', 'T’es déjà en retard.', 'Accroche-toi si tu peux.', 'Trop court.',
    'Tu parles trop.', 'Je t’ai déjà dépassé dans ma tête.', 'Essaie encore.', 'Pousse pas, ça sert à rien.',
    'Ton pied est en retard.', 'Tu me sens venir ?', 'Bouge-toi de là.', 'C’est tout ce que t’as ?', 'Pas aujourd’hui.',
  ],
  // Un coéquipier qui demande le ballon.
  appel: [
    'Ici ! Je suis seul !', 'Donne ! Donne !', 'Dans la course !', 'Lève la tête ! À droite !', 'Derrière toi, je suis là !',
    'Lâche-la, maintenant !', 'Une-deux ! Une-deux !', 'Dans l’espace !', 'Sur moi ! Vite !', 'Je suis libre !',
    'Joue, joue !', 'Au second poteau !', 'Mets-la devant !', 'Ouvre le jeu !',
  ],
  // Un défenseur à ses coéquipiers.
  consigne: [
    'Serre-le ! Serre-le !', 'Recule ! Recule !', 'Coupe la passe !', 'Ferme l’axe !', 'Pousse-le dehors !', 'Monte ! Monte !',
    'Reste avec lui !', 'Pas de faute !', 'Attention dans ton dos !', 'Tous ensemble, on presse !', 'Attention à la profondeur !',
    'Je prends le porteur !',
  ],
  // Le porteur, dans sa tête.
  pensee: [
    '(Il penche à gauche. Il va tomber.)', '(Encore un pas. Juste un.)', '(Je vois l’ouverture.)', '(Calme. Respire.)',
    '(Il croit m’avoir. Il se trompe.)', '(Pas maintenant. Attends.)', '(Le but est là, quelque part.)',
    '(Je sens son souffle dans mon dos.)', '(Ce ballon, personne ne me le prend.)', '(Plus vite que lui. Toujours.)',
    '(Je dois être celui qui marque.)', '(Tout le monde regarde. Parfait.)',
  ],
};

/** La réponse du porteur selon son arme (les personnages principaux). */
export const REPONSE_ARME = {
  dribble: ['Tu vois mes pieds ? Moi non plus.', 'Un pas de plus et t’es par terre.'],
  miroir: ['Ton geste ? Je l’ai déjà fait.', 'Je te rends ton dribble, en mieux.'],
  vitesse: ['Tu me verras que de dos.', 'Essaie de suivre.'],
  frappe: ['Laisse-moi un mètre. Un seul.', 'Un mètre, et c’est fini.'],
  volee: ['Laisse-le tomber, tu verras.', 'Dans les airs, t’existes pas.'],
  vision: ['J’ai déjà vu comment ça finit.', 'Tu regardes au mauvais endroit.'],
  passe: ['Le ballon ira là où t’es pas.', 'T’as même pas vu la passe partir.'],
  defense: ['Même avec le ballon, je te mange.', 'Tu veux le mur ? Le voilà.'],
  gardien: ['Je relance quand je veux.', 'Dégage de ma surface.'],
};

const hache = (t) => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
/** n phrases d'une liste, tirées du nom (toujours les mêmes pour un joueur). */
function tirer(liste, n, graine) {
  const l = [...liste], out = [];
  let h = graine;
  while (out.length < n && l.length) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(l.splice(h % l.length, 1)[0]); }
  return out;
}

/** Les phrases d'un joueur pendant le jeu : plus nombreuses pour un personnage principal (avec son arme). */
export function crisDe(cle) {
  const p = PERSOS[cle], principal = p && !p.second;
  const n = principal ? 3 : 1, h = hache(cle);
  const r = {
    defi: tirer(CRIS.defi, n, h ^ 1), reponse: tirer(CRIS.reponse, n, h ^ 2), appel: tirer(CRIS.appel, n + 1, h ^ 3),
    consigne: tirer(CRIS.consigne, n, h ^ 4), pensee: principal ? tirer(CRIS.pensee, 3, h ^ 5) : [],
  };
  if (principal && REPONSE_ARME[p.arme]) r.reponse.push(...REPONSE_ARME[p.arme]);
  return r;
}

/** Tous les joueurs qui jouent du vrai jeu dans la série (pour enregistrer leurs voix). */
export function joueursDuJeu(episodes) {
  const s = new Set();
  for (const e of episodes) for (const sc of e.scenes) if (sc.effectifs && sc.plans.some((p) => p && p.jeu)) for (const k of sc.effectifs.flat()) s.add(k);
  return [...s];
}

/**
 * SCEAU — le Chemin des Sceaux (mode arcade) et les secondes tenues.
 * Une suite de quatre duels de plus en plus durs, puis le Mégalithe ; la fin est propre
 * à chaque sorcier et débloque sa seconde tenue (affichage seulement : couleurs).
 */

import { SORCIERS } from '../../../shared/sceau/sorciers.js';

const CLE_TENUES = 'sceau.tenues'; // { id: true } : secondes tenues débloquées
const CLE_CHEMIN = 'sceau.chemin'; // { id: meilleure difficulté accomplie (0-2) }

const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle) || '{}') || {}; } catch { return {}; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* ignore */ } };

/** La seconde tenue de chacun : couleurs du portrait et du costume 3D. */
export const TENUES = {
  ysolde: { nom: 'Acier trempé', couleurs: { robe: '#2a2e36', accent: '#ffd23a', cheveux: '#d8d0c4' }, dessin: { manteau: '#22262e', chemise: '#0e1014', pantalon: '#181a20', bottes: '#101216' } },
  corentin: { nom: 'Orage d’or', couleurs: { robe: '#3a2c08', accent: '#ffe14a', cheveux: '#f4ecd0' }, dessin: { manteau: '#2e2208', chemise: '#120e04', pantalon: '#1a160c', bottes: '#14100a' } },
  maelle: { nom: 'Aube polaire', couleurs: { robe: '#3a1450', accent: '#ffa8e0', cheveux: '#f8f0ff' }, dessin: { manteau: '#2e1040', chemise: '#f6e8f4', pantalon: '#24142e', bottes: '#f0e0ee' } },
  tobias: { nom: 'Basalte', couleurs: { robe: '#24242a', accent: '#ff5a2a', cheveux: '#1d1711' }, dessin: { manteau: '#1e1e24', chemise: '#1e1e24', pantalon: '#141418', bottes: '#0e0e12' } },
  selene: { nom: 'Encre de sang', couleurs: { robe: '#3a0a10', accent: '#ff3a4a', cheveux: '#0a0a0a' }, dessin: { manteau: '#300810', chemise: '#0c0406', pantalon: '#0c0406', bottes: '#180608' } },
  bastien: { nom: 'Bronze ancien', couleurs: { robe: '#12382e', accent: '#5affc8', cheveux: '#3a2410' }, dessin: { manteau: '#123028', chemise: '#123028', pantalon: '#0c1e1a', bottes: '#0a1410' } },
  isaure: { nom: 'Nébuleuse', couleurs: { robe: '#3a0a30', accent: '#ff7ad8', cheveux: '#e8d0ff' }, dessin: { manteau: '#2e0828', chemise: '#46143c', pantalon: '#200a1e', bottes: '#2a1428' } },
  aldric: { nom: 'Verre fumé', couleurs: { robe: '#141820', accent: '#ffb04a', cheveux: '#2a2e36' }, dessin: { manteau: '#101318', chemise: '#3a3026', pantalon: '#0c0e12', bottes: '#08090c' } },
  lysandre: { nom: 'Lame d’aube', couleurs: { robe: '#d8dce4', accent: '#4ad8ff', cheveux: '#e8e4dc' }, dessin: { manteau: '#c8ccd4', chemise: '#1a2a3a', pantalon: '#2a3038', bottes: '#1a1e24' } },
  ilian: { nom: 'Horizon rouge', couleurs: { robe: '#4a1010', accent: '#ff7a3a', cheveux: '#1a1416' }, dessin: { manteau: '#3a0e0e', chemise: '#180808', pantalon: '#24100e', bottes: '#140a0a' } },
  oriane: { nom: 'Rose d’hiver', couleurs: { robe: '#e8e0ea', accent: '#c81e5a', cheveux: '#f0e8f0' }, dessin: { manteau: '#ddd4e0', chemise: '#5a1028', pantalon: '#3a2a34', bottes: '#2a1a24' } },
  gaspard: { nom: 'Minuit', couleurs: { robe: '#141a30', accent: '#8ab8ff', cheveux: '#1a1a22' }, dessin: { manteau: '#10142a', chemise: '#c8d4ff', pantalon: '#0c0e1c', bottes: '#080a14' } },
  nell: { nom: 'Lune rousse', couleurs: { robe: '#4a1a10', accent: '#ff8a3a', cheveux: '#c84a1a' }, dessin: { manteau: '#3a140c', chemise: '#1a0a06', pantalon: '#24100a', bottes: '#140806' } },
  vesna: { nom: 'Porcelaine', couleurs: { robe: '#dfe4ec', accent: '#4a8cff', cheveux: '#2a2a34' }, dessin: { manteau: '#e4e8ee', chemise: '#2a3a5a', pantalon: '#3a4660', bottes: '#1e2430' } },
};

/** La fin du Chemin, propre à chacun. */
export const FINS = {
  ysolde: 'Ysolde laisse refroidir le dernier sceau dans sa paume. Elle le forge en une clé, et ouvre enfin la porte de la vieille forge de sa mère.',
  corentin: 'Corentin grimpe au sommet du Mégalithe tombé. L’orage se tait pour la première fois de sa vie ; il l’écoute dormir.',
  maelle: 'Maëlle souffle sur le dernier sceau, qui gèle et se fend en mille étoiles. Le lac ne fondra plus jamais sous ses pas.',
  tobias: 'Tobias plante le sceau dans la terre, au pied du géant. Au printemps, un menhir neuf y a poussé, à sa taille exacte.',
  selene: 'Sélène trempe sa plume dans le dernier sceau et écrit son propre nom sur la nuit. Personne d’autre ne pourra plus l’effacer.',
  bastien: 'Bastien frappe le sceau une seule fois. Le son fait le tour du monde et revient trois jours plus tard, plus doux.',
  isaure: 'Isaure pose le sceau en orbite autour d’elle. Il y tourne encore, petite lune qui ne retombera jamais.',
  aldric: 'Aldric regarde le dernier sceau à travers son prisme : il y voit onze reflets de lui-même, et tous sourient.',
  lysandre: 'Lysandre fend le dernier sceau d’un seul geste. Les deux moitiés tombent si droit qu’on les croirait encore entières.',
  ilian: 'Ilian plie le sceau comme une carte et le glisse dans sa poche. De l’autre côté du monde, un portail s’allume pour lui.',
  oriane: 'Oriane enterre le dernier sceau au milieu du champ de bataille. Le lendemain, une rose noire y a fleuri, et ses épines ne piquent personne.',
  gaspard: 'Gaspard retourne le dernier sceau comme un sablier. Le monde recule d’une seconde, juste assez pour qu’il prenne le temps de sourire.',
  nell: 'Nell pose le dernier sceau sur un rocher, au clair de lune. Toute la nuit, la meute vient le veiller ; au matin, elle ne chasse plus seule.',
  vesna: 'Vesna pétrit le dernier sceau jusqu’à lui donner un visage : le sien, enfant. Elle le pose sur son établi, à côté des autres.',
};

/**
 * Le rival de chacun : il attend au quatrième duel du Chemin. moi : la réplique du joueur,
 * lui : la réponse du rival, chute : ce que dit le rival une fois battu.
 */
export const RIVAUX = {
  ysolde: { id: 'maelle', moi: 'Ton lac a gelé ma forge tout l’hiver. Ce soir, il va bouillir.', lui: 'Souffle sur tes braises tant que tu peux. La nuit, elles s’éteignent toutes.', chute: 'Garde ta chaleur… Juste un peu, pour moi.' },
  maelle: { id: 'ysolde', moi: 'Toujours à faire fondre ce qui ne t’appartient pas ?', lui: 'Le métal ne tremble pas devant le froid. Il durcit.', chute: 'Bien joué. Ma forge te doit une lame.' },
  corentin: { id: 'tobias', moi: 'Un menhir, ça attire la foudre. Tu le savais ?', lui: 'Mille orages m’ont frappé. Je suis toujours debout.', chute: 'Mille et un, alors…' },
  tobias: { id: 'corentin', moi: 'Tu cours partout. Moi, j’attends.', lui: 'Attends donc. Le tonnerre arrive toujours avant toi.', chute: 'Je… ne t’ai pas entendu venir.' },
  selene: { id: 'aldric', moi: 'Tes reflets ne mentent jamais ? Alors regarde-toi perdre.', lui: 'L’encre tache, Sélène. La lumière, elle, passe au travers.', chute: 'Une tache sur le prisme… Elle restera.' },
  aldric: { id: 'selene', moi: 'Ton encre cache tout. Je viens voir ce qu’il y a dessous.', lui: 'Dessous, il y a ton nom. Écrit à l’envers.', chute: 'Efface ça… s’il te plaît.' },
  bastien: { id: 'isaure', moi: 'Tout ce qui tourne finit par résonner.', lui: 'Même le son tombe, Bastien. Tout finit par tomber vers moi.', chute: 'Ton écho m’a fait sortir de mon orbite.' },
  isaure: { id: 'bastien', moi: 'Beaucoup de bruit pour quelqu’un qui va tomber.', lui: 'Frappe le premier coup. Je ferai sonner le dernier.', chute: 'Silence… Enfin un peu de silence.' },
  lysandre: { id: 'ilian', moi: 'Ton horizon est loin. Ma lame, elle, est là.', lui: 'Rien n’est loin pour moi. Ni toi, ni ta défaite.', chute: 'La distance… tu l’as tranchée.' },
  ilian: { id: 'lysandre', moi: 'Tu tranches tout ce qui est devant toi. Et derrière ?', lui: 'Derrière moi, il n’y a que ceux que j’ai battus. Bienvenue.', chute: 'Un geste de trop. Le tien était juste.' },
  oriane: { id: 'ysolde', moi: 'Brûle-moi si tu veux. Les ronces repoussent toujours plus fort.', lui: 'Alors je repasserai. Encore, et encore.', chute: 'Tes épines… elles ont tenu le feu.' },
  gaspard: { id: 'corentin', moi: 'Toujours si pressé. Tu sais au moins où tu vas ?', lui: 'Plus vite que ton sable ne tombe, vieux grincheux.', chute: 'Comment… j’étais en avance…' },
  nell: { id: 'isaure', moi: 'Tes étoiles brillent fort. Ma lune, elle, a des crocs.', lui: 'La lune tourne autour de moi, petite louve. Comme tout le reste.', chute: 'Ta meute… a dévoré mon ciel.' },
  vesna: { id: 'tobias', moi: 'Reste immobile, Tobias. Je n’ai jamais sculpté de vraie pierre.', lui: 'Mes racines sont plus vieilles que tes mains, petite.', chute: 'Fais-moi au moins un beau nez.' },
};

/** Le sorcier avec sa seconde tenue (portrait et 3D). */
export function tenueDe(s, alt) {
  const t = alt && TENUES[s.id];
  if (!t) return s;
  return { ...s, couleurs: { ...s.couleurs, ...t.couleurs }, dessin: t.dessin };
}

export const tenuesDebloquees = () => lire(CLE_TENUES);
export const cheminsAccomplis = () => lire(CLE_CHEMIN);
/** Le Chemin accompli avec chacun des sorciers ? */
export const tousAccomplis = () => { const ch = lire(CLE_CHEMIN); return SORCIERS.every((s) => ch[s.id] >= 0); };

/** Le Chemin réussi : garde la difficulté, débloque la tenue. Rend true si la tenue est nouvelle. */
export function accomplir(id, diff) {
  const ch = lire(CLE_CHEMIN);
  if (!(ch[id] >= diff)) { ch[id] = diff; ecrire(CLE_CHEMIN, ch); }
  const t = lire(CLE_TENUES);
  const nouvelle = !t[id];
  if (nouvelle) { t[id] = true; ecrire(CLE_TENUES, t); }
  return nouvelle;
}

/**
 * Le parcours : trois adversaires tirés au hasard (jamais soi-même) puis le rival, l'ordinateur qui
 * monte d'un cran, puis le boss. diff : 0 facile, 1 normal, 2 difficile.
 */
export function creerChemin(moi, diff, alea = Math.random) {
  const riv = RIVAUX[moi]?.id;
  const autres = SORCIERS.map((s) => s.id).filter((id) => id !== moi && id !== riv);
  for (let i = autres.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [autres[i], autres[j]] = [autres[j], autres[i]]; }
  const niveaux = [[0, 0, 0, 1], [0, 1, 1, 2], [1, 2, 2, 2]][diff];
  const ids = riv ? [...autres.slice(0, 3), riv] : autres.slice(0, 4);
  const etapes = ids.map((id, i) => ({ k: 'duel', id, niveau: niveaux[i], ...(id === riv ? { rival: true } : {}) }));
  etapes.push({ k: 'boss', id: 'megalithe', diff });
  return { moi, diff, etapes, etape: 0, reprises: 0 };
}

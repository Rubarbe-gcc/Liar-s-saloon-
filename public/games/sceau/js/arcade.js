/**
 * SCEAU — le Chemin des Sceaux (mode arcade) et les secondes tenues.
 * Une suite de quatre duels de plus en plus durs, puis le Mégalithe ; la fin est propre
 * à chaque sorcier et débloque sa seconde tenue (affichage seulement : couleurs).
 */

import { SORCIERS, SORCIER } from '../../../shared/sceau/sorciers.js';

const CLE_TENUES = 'sceau.tenues'; // { id: true } : secondes tenues débloquées
const CLE_CHEMIN = 'sceau.chemin'; // { id: meilleure difficulté accomplie (0-2) }
const CLE_HISTOIRE = 'sceau.histoire'; // { faits: [n…], sorciers: { id: true } } : le mode histoire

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
  clarisse: { nom: 'Crépuscule', couleurs: { robe: '#4a1a2a', accent: '#ff7a3a', cheveux: '#c84a3a' }, dessin: { manteau: '#3a1420', chemise: '#ff9a4a', pantalon: '#2a0e16', bottes: '#1a080c' } },
  theo: { nom: 'Ouragan', couleurs: { robe: '#1a1a24', accent: '#7affd8', cheveux: '#2a2a34' }, dessin: { manteau: '#14141c', chemise: '#2a4a44', pantalon: '#101018', bottes: '#08080c' } },
  margaux: { nom: 'Belladone', couleurs: { robe: '#2a0a2a', accent: '#d04aff', cheveux: '#e8d8e8' }, dessin: { manteau: '#240824', chemise: '#0e040e', pantalon: '#1a061a', bottes: '#0e040e' } },
  fergus: { nom: 'Abysses', couleurs: { robe: '#06121e', accent: '#4affe0', cheveux: '#0a1a24' }, dessin: { manteau: '#06101a', chemise: '#06101a', pantalon: '#04080e', bottes: '#020406' } },
  ombeline: { nom: 'Ombre blanche', couleurs: { robe: '#e8e4f0', accent: '#2a1a4a', cheveux: '#f4f0f8' }, dessin: { manteau: '#e4e0ec', chemise: '#c8c0d8', pantalon: '#d8d0e4', bottes: '#a8a0b8' } },
  gedeon: { nom: 'Pôle Nord', couleurs: { robe: '#1a2a4a', accent: '#4a9aff', cheveux: '#c8d0d8' }, dessin: { manteau: '#142240', chemise: '#0e1a30', pantalon: '#0a1424', bottes: '#060c18' } },
  rosalind: { nom: 'Cauchemar', couleurs: { robe: '#0e0a14', accent: '#ff3a5a', cheveux: '#2a1a2a' }, dessin: { manteau: '#0a0810', chemise: '#3a0a14', pantalon: '#08060c', bottes: '#040306' } },
  melisse: { nom: 'Reine des Frelons', couleurs: { robe: '#1a1408', accent: '#ff5a1a', cheveux: '#0e0a04' }, dessin: { manteau: '#141006', chemise: '#ff8a1a', pantalon: '#0e0a04', bottes: '#080602' } },
  cyprien: { nom: 'Plume blanche', couleurs: { robe: '#e4e4ec', accent: '#4ad8ff', cheveux: '#f0f0f8' }, dessin: { manteau: '#dcdce4', chemise: '#8a9aaa', pantalon: '#c8c8d0', bottes: '#8a8a94' } },
  pernelle: { nom: 'Encre de Chine', couleurs: { robe: '#141414', accent: '#ffd04a', cheveux: '#e8e0d0' }, dessin: { manteau: '#101010', chemise: '#c8a04a', pantalon: '#0a0a0a', bottes: '#060606' } },
  hector: { nom: 'Argent massif', couleurs: { robe: '#4a4a54', accent: '#bfe4ff', cheveux: '#d8d8e0' }, dessin: { manteau: '#40404a', chemise: '#40404a', pantalon: '#2a2a32', bottes: '#18181e' } },
  lucie: { nom: 'Amanite', couleurs: { robe: '#4a0e0a', accent: '#ffe8a0', cheveux: '#f4e8d8' }, dessin: { manteau: '#3a0a08', chemise: '#f4e8d8', pantalon: '#2a0806', bottes: '#180404' } },
  baptiste: { nom: 'Carreau', couleurs: { robe: '#e8e0d8', accent: '#e81e2a', cheveux: '#c8a070' }, dessin: { manteau: '#e0d8d0', chemise: '#e81e2a', pantalon: '#d0c8c0', bottes: '#2a2020' } },
  wilhelmine: { nom: 'Feu de la Saint-Elme', couleurs: { robe: '#1a3a1a', accent: '#aaff4a', cheveux: '#d8ffd8' }, dessin: { manteau: '#143014', chemise: '#c8f0c8', pantalon: '#0e200e', bottes: '#081408' } },
  silas: { nom: 'Volcan', couleurs: { robe: '#3a0e06', accent: '#ffd04a', cheveux: '#1a1414' }, dessin: { manteau: '#300a04', chemise: '#1a0806', pantalon: '#200806', bottes: '#100402' } },
  octave: { nom: 'Grand soir', couleurs: { robe: '#f0e8e0', accent: '#8a5aff', cheveux: '#2a2020' }, dessin: { manteau: '#e8e0d8', chemise: '#1a1424', pantalon: '#141018', bottes: '#0a080c' } },
  ninon: { nom: 'Veuve noire', couleurs: { robe: '#0e0a0e', accent: '#ff2a3a', cheveux: '#0a0608' }, dessin: { manteau: '#0a080a', chemise: '#3a0a10', pantalon: '#080608', bottes: '#040304' } },
  barnabe: { nom: 'Chrome', couleurs: { robe: '#5a6470', accent: '#4ae8ff', cheveux: '#c8d0d8' }, dessin: { manteau: '#4a5460', chemise: '#2a3038', pantalon: '#22282e', bottes: '#101418' } },
  salome: { nom: 'Mer Morte', couleurs: { robe: '#3a2a1a', accent: '#ffcc6a', cheveux: '#e8d8c0' }, dessin: { manteau: '#34241a', chemise: '#ffcc6a', pantalon: '#2a1e14', bottes: '#140e08' } },
  philemon: { nom: 'Pierre philosophale', couleurs: { robe: '#4a0a0e', accent: '#ffd23a', cheveux: '#e8c870' }, dessin: { manteau: '#3a080c', chemise: '#ffd23a', pantalon: '#24060a', bottes: '#120304' } },
  nihil: { nom: 'Page Noire', couleurs: { robe: '#0a0a0c', accent: '#ffffff', cheveux: '#050506' }, dessin: { manteau: '#08080a', chemise: '#f0f0f2', pantalon: '#060608', bottes: '#030304' } },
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
  clarisse: 'Clarisse pose le dernier sceau au sommet d’une tour. Depuis, il y fait midi toute l’année, et les voyageurs perdus trouvent toujours leur chemin.',
  theo: 'Théo emporte le dernier sceau au-dessus des nuages et le lâche dans le vent. On dit qu’il fait encore le tour du monde.',
  margaux: 'Margaux distille le dernier sceau en une seule goutte. Elle ne dira jamais si c’est un poison ou un remède.',
  fergus: 'Fergus jette le dernier sceau à la mer. Chaque marée le rapporte sur sa plage, et chaque fois, il le relance plus loin.',
  ombeline: 'Ombeline cache le dernier sceau dans son ombre. Personne ne l’a jamais retrouvé : personne n’a jamais retrouvé son ombre non plus.',
  gedeon: 'Gédéon forge le dernier sceau dans une boussole. Elle n’indique plus le nord : elle indique l’endroit où l’on a besoin d’aller.',
  rosalind: 'Rosalind s’endort avec le dernier sceau sous l’oreiller. Le lendemain, tout le monde dans la ville a fait le même rêve.',
  melisse: 'Mélisse enferme le dernier sceau dans une cellule de cire. La ruche bourdonne désormais une seule note, très douce.',
  cyprien: 'Cyprien confie le dernier sceau au plus vieux de ses corbeaux. Il le garde au sommet d’un clocher et croasse quand quelqu’un approche.',
  pernelle: 'Pernelle plie le dernier sceau en une grue minuscule. Elle s’est envolée par la fenêtre, et personne ne sait où elle s’est posée.',
  hector: 'Hector enchaîne le dernier sceau au fond d’un puits, puis jette la clé. Il garde le puits. Il n’a jamais eu besoin de clé.',
  lucie: 'Lucie enterre le dernier sceau dans la forêt. Un cercle de champignons y pousse chaque automne, et personne n’ose y entrer.',
  baptiste: 'Baptiste mise le dernier sceau sur une seule carte, et gagne. Il ne montrera jamais laquelle.',
  wilhelmine: 'Wilhelmine glisse le dernier sceau dans sa lanterne. Sa flamme est devenue d’or, et les âmes perdues la suivent jusqu’au matin.',
  silas: 'Silas souffle le dernier sceau en un anneau de fumée. L’anneau flotte toujours au-dessus des toits, et ne se défait pas.',
  octave: 'Octave écrit le dernier sceau en une partition. Il ne la joue qu’une fois par an, et toute la ville se tait pour l’écouter.',
  ninon: 'Ninon tisse le dernier sceau au cœur d’une toile immense, tendue entre deux montagnes. Les oiseaux la contournent ; le vent, lui, y chante.',
  barnabe: 'Barnabé monte le dernier sceau au centre d’une horloge géante. Elle ne donne pas l’heure : elle donne le temps qu’il reste avant le prochain combat.',
  salome: 'Salomé enfouit le dernier sceau sous une montagne de sel. Rien n’y pourrit jamais, pas même les souvenirs.',
  philemon: 'Philémon fond le dernier sceau dans son creuset. Il en sort de l’or, puis de l’argent, puis plus rien : il cherche encore ce que c’était.',
  nihil: 'Aurèle efface le dernier sceau. Puis il hésite, et pour la première fois, il dessine quelque chose sur la page blanche.',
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
  clarisse: { id: 'ombeline', moi: 'Je fais midi partout où je passe, Ombeline. Même sur toi.', lui: 'Et moi, je suis toujours là, juste derrière ta lumière.', chute: 'Tu m’as… éclairée jusqu’au fond.' },
  ombeline: { id: 'clarisse', moi: 'Ta lumière m’a fait naître. Elle va me nourrir aussi.', lui: 'Viens donc au soleil. On verra ce qu’il reste de toi.', chute: 'Midi… déjà…' },
  theo: { id: 'silas', moi: 'Toute ta fumée, je la balaie d’un souffle.', lui: 'Souffle, petit. Tu ne fais que l’étaler partout.', chute: 'Pff… je n’y vois plus rien.' },
  silas: { id: 'theo', moi: 'Le vent ne fait que m’emmener plus loin.', lui: 'Alors je vais t’emmener très, très loin.', chute: 'Il a dissipé… toute ma fumée.' },
  margaux: { id: 'lucie', moi: 'Tes champignons me doivent leurs plus beaux poisons.', lui: 'Et ton marais, Margaux, c’est moi qui le fais pourrir.', chute: 'Je… n’avais pas d’antidote pour ça.' },
  lucie: { id: 'margaux', moi: 'Ton poison ne tue que ce qui pousse trop vite.', lui: 'Alors tu as toutes tes chances, petite spore.', chute: 'Même la pourriture… tu l’as rongée.' },
  fergus: { id: 'gedeon', moi: 'Ton fer finit toujours rouillé, Gédéon.', lui: 'Et ta mer finit toujours contre mes digues.', chute: 'Rouillé… pour de bon.' },
  gedeon: { id: 'fergus', moi: 'Tout le fer de la terre contre ta flaque d’eau.', lui: 'Une flaque ? Attends de voir la marée.', chute: 'Englouti… comme une ancre.' },
  rosalind: { id: 'octave', moi: 'Ta musique est jolie. Elle me donne sommeil.', lui: 'C’est une berceuse, Rosalind. Pour toi.', chute: 'Tu m’as… réveillée.' },
  octave: { id: 'rosalind', moi: 'Je joue, tu rêves. C’est notre accord.', lui: 'Alors joue plus fort, ou je t’endors avec ta propre musique.', chute: 'Silence… le rêve a fini le morceau.' },
  melisse: { id: 'hector', moi: 'Tes chaînes ne retiennent pas un essaim.', lui: 'Je n’ai besoin d’en retenir qu’une : la reine.', chute: 'Ma ruche… enfermée.' },
  hector: { id: 'melisse', moi: 'Personne ne m’a jamais échappé, petite abeille.', lui: 'Dix mille abeilles, Hector. Tu as dix mille cadenas ?', chute: 'Piqué… dix mille fois.' },
  cyprien: { id: 'wilhelmine', moi: 'Mes corbeaux veillent sur tes âmes perdues.', lui: 'Ils les mangent, Cyprien. Ce n’est pas pareil.', chute: 'Ta lanterne… les a tous effrayés.' },
  wilhelmine: { id: 'cyprien', moi: 'Tu suis les morts comme un charognard.', lui: 'Et toi, tu les promènes en lanterne. On est quittes.', chute: 'Ma flamme… s’envole avec tes corbeaux.' },
  pernelle: { id: 'baptiste', moi: 'Tes cartes ne sont que du papier, Baptiste.', lui: 'Et ton papier n’est qu’une carte qu’on n’a pas encore jouée.', chute: 'Déchirée… en deux.' },
  baptiste: { id: 'pernelle', moi: 'Une feuille contre un jeu entier ? Je mise sur moi.', lui: 'Je plie ton jeu en quatre, et je le jette.', chute: 'J’avais… l’atout. Je le jure.' },
  ninon: { id: 'barnabe', moi: 'Tes rouages ? Un seul fil dedans et tout s’arrête.', lui: 'Mes machines coupent la soie comme du beurre, Ninon.', chute: 'Le fil… a cédé.' },
  barnabe: { id: 'ninon', moi: 'Tes toiles encrassent mes engrenages depuis des années.', lui: 'Alors cesse de marcher dedans, Barnabé.', chute: 'Coincé… pour de bon.' },
  salome: { id: 'philemon', moi: 'Ton argent vif ne vaut rien sans mon sel, alchimiste.', lui: 'Le sel n’est qu’une étape, Salomé. Moi, je suis la fin.', chute: 'Dissoute… comme du sel dans l’eau.' },
  philemon: { id: 'salome', moi: 'Tout se transforme. Même toi, statue de sel.', lui: 'Le sel ne se transforme pas. Il garde.', chute: 'Figé… dans le sel.' },
  nihil: { id: 'ysolde', moi: 'Ton feu a allumé le premier sceau. Je vais l’éteindre.', lui: 'Tant qu’il reste une braise, Aurèle, il reste un monde.', chute: 'Une braise… dans le blanc.' },
};

/** Le sorcier avec sa seconde tenue (portrait et 3D). */
export function tenueDe(s, alt) {
  const t = alt && TENUES[s.id];
  if (!t) return s;
  return { ...s, couleurs: { ...s.couleurs, ...t.couleurs }, dessin: t.dessin };
}

export const tenuesDebloquees = () => lire(CLE_TENUES);

/* ---------------- L'histoire : chapitres faits, sorciers débloqués ---------------- */
export function histoire() { const h = lire(CLE_HISTOIRE); return { faits: Array.isArray(h.faits) ? h.faits : [], sorciers: h.sorciers && typeof h.sorciers === 'object' ? h.sorciers : {} }; }
/** Le chapitre n est fait ; débloque le sorcier gagné. Rend true si le sorcier est nouveau. */
export function finirChapitre(n, gagne = null) {
  const h = histoire();
  if (!h.faits.includes(n)) h.faits.push(n);
  const neuf = !!gagne && !h.sorciers[gagne];
  if (gagne) h.sorciers[gagne] = true;
  ecrire(CLE_HISTOIRE, h);
  return neuf;
}
/** Un sorcier de l'histoire n'est jouable qu'une fois débloqué. */
export const estLibre = (id) => !SORCIER[id]?.histoire || !!histoire().sorciers[id];
export const sorciersLibres = () => SORCIERS.filter((s) => estLibre(s.id));
export const cheminsAccomplis = () => lire(CLE_CHEMIN);
/** Le Chemin accompli avec chacun des sorciers ? */
export const tousAccomplis = () => { const ch = lire(CLE_CHEMIN); return sorciersLibres().every((s) => ch[s.id] >= 0); };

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
export function creerChemin(moi, diff, alea = Math.random, libre = estLibre) {
  const riv = libre(RIVAUX[moi]?.id) ? RIVAUX[moi]?.id : undefined;
  const autres = SORCIERS.map((s) => s.id).filter((id) => id !== moi && id !== riv && libre(id));
  for (let i = autres.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [autres[i], autres[j]] = [autres[j], autres[i]]; }
  const niveaux = [[0, 0, 0, 1], [0, 1, 1, 2], [1, 2, 2, 2]][diff];
  const ids = riv ? [...autres.slice(0, 3), riv] : autres.slice(0, 4);
  const etapes = ids.map((id, i) => ({ k: 'duel', id, niveau: niveaux[i], ...(id === riv ? { rival: true } : {}) }));
  etapes.push({ k: 'boss', id: alea() < 0.5 ? 'megalithe' : 'meduse', diff });
  return { moi, diff, etapes, etape: 0, reprises: 0 };
}

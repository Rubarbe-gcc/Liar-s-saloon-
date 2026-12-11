/**
 * VESTIAIRE — les répliques des séquences de jeu ajoutées aux épisodes (etoffer.js) : face-à-face, armes, remplaçants.
 * {autre} : le nom de famille de celui d'en face. Une pensée s'écrit entre parenthèses.
 */

/** Le défenseur, face à l'attaquant. */
export const PROVOC = [
  'Tu passeras pas, {autre}.',
  'Vas-y. Montre-moi ce que t’as.',
  'Je t’ai regardé toute la semaine. Je connais tes appuis par cœur.',
  'Encore toi ? T’as pas compris la dernière fois ?',
  'Ici, c’est chez moi. Personne ne traverse.',
  'Tes jambes tremblent, {autre}. Je le vois d’ici.',
  'Un pas de plus et je te prends tout. Le ballon et ta place.',
  'Le classement, c’est moi qui monte ce soir. Pas toi.',
  'Tu dribbles pour la foule. Moi, je défends pour gagner.',
  'J’ai arrêté plus fort que toi ce matin.',
  'Regarde-moi dans les yeux. Voilà. Maintenant, abandonne.',
  'Tu vas tenter quoi ? Le même crochet que d’habitude ?',
  'Personne ne t’attend derrière moi. Personne.',
  'Allez, {autre}. Je m’ennuie.',
  'Si tu passes, je quitte le terrain. Mais tu passeras pas.',
  'T’es seul, {autre}. Tes coéquipiers t’ont lâché.',
  'C’est pas ton jour. C’est le mien.',
  'Je lis tout. Tes hanches parlent avant toi.',
  'Tu respires trop fort. T’as peur.',
  'Un mur, ça bouge pas. Et moi non plus.',
  'Tu veux exister ? Va exister ailleurs.',
  'Le dernier qui m’a dribblé, il était pas encore né.',
  'Tu me fais pas peur. Tu me fais rire.',
  'Fais ton geste. Je l’attends depuis le début du match.',
  'Je vais te renvoyer au fond du classement.',
  'C’est ici que ton match s’arrête.',
  'T’as un seul pied, {autre}. J’ai deux yeux.',
  'Approche. Plus près. Encore.',
];

/** La réponse de l'attaquant, selon son arme. */
export const REPONSE = {
  dribble: [
    'Regarde bien mes pieds. Tu vas les chercher longtemps.',
    'Je passe pas à côté de toi. Je passe à travers.',
    'Le ballon me colle. Toi, tu vas coller au sol.',
    'Un geste. Un seul. Et tu te retournes pour rien.',
    'T’as lu mes hanches ? Elles mentent.',
    'Je vais danser, {autre}. Toi, tu vas regarder.',
    'Mon arme, c’est ça. Et je la sors maintenant.',
    'Tes appuis sont trop lourds. Les miens volent.',
    'Ferme les yeux. Ça fera moins mal.',
    'Je joue pas contre toi. Je joue avec toi. Comme un jouet.',
    'Je dribble pas pour la foule. Je dribble pour te faire disparaître.',
    'Personne n’a jamais eu mon ballon. Personne.',
  ],
  miroir: [
    'Ton geste, je l’ai vu une fois. Ça me suffit.',
    'Je vais te battre avec ce que tu m’as appris sans le savoir.',
    'Tout ce que tu fais, je le fais mieux. Regarde.',
    'Je suis ton reflet, {autre}. Et le reflet passe toujours.',
    'J’ai copié le meilleur dribble du match. Le tien, c’était pas ça.',
    'Tu me regardes ? Tu te regardes, en fait.',
  ],
  frappe: [
    'Je vais pas te dribbler. Je vais tirer à travers toi.',
    'Bouge, ou prends-la en pleine figure.',
    'Mon pied a qu’une idée. Le filet.',
    'Tu crois que je cherche à passer ? Je cherche juste l’angle.',
    'Une demi-seconde d’espace. C’est tout ce qu’il me faut.',
    'Le gardien tremble déjà. Toi, t’es qu’un obstacle.',
    'Ce ballon va faire un trou dans le filet.',
    'Recule. Je vais frapper.',
  ],
  volee: [
    'Le ballon dans les airs, c’est mon terrain.',
    'Je frappe ce que les autres contrôlent.',
    'Lance-le haut, n’importe qui. Je fais le reste.',
    'Mes pieds décollent avant que tu comprennes.',
    'Il y a pas de rebond pour moi. Que des volées.',
    'Le ciel, c’est ma surface de réparation.',
  ],
  vision: [
    'Je vois une ligne. Elle passe juste à côté de ton épaule.',
    'Tu bloques le chemin ? Il y en a un autre. Il y en a toujours un.',
    'Je sais déjà où sera le ballon dans trois secondes.',
    'T’es pas un mur, {autre}. T’es une porte.',
    'La Ligne s’allume. Toi, tu la vois pas.',
    'Je regarde pas toi. Je regarde le but.',
    'Le chemin est tracé. Tu es juste à côté.',
    'J’ai déjà marqué ce but dans ma tête.',
  ],
  vitesse: [
    'Tu peux me lire. Tu peux pas me rattraper.',
    'Compte jusqu’à un. Voilà, je suis parti.',
    'Je pousse le ballon, je cours. Fin de l’histoire.',
    'T’es lent, {autre}. Même immobile, t’es lent.',
    'J’ai les jambes d’un éclair. Toi, t’as les pieds dans le béton.',
    'Le premier pas, c’est le mien. Toujours.',
    'Tu vas sentir le vent. C’est tout ce que tu vas sentir.',
    'Je t’attendrai de l’autre côté.',
  ],
  passe: [
    'Je vais pas te dribbler. Je vais te rendre inutile.',
    'Le ballon passera. Pas forcément par moi.',
    'Tu me regardes ? Erreur. Regarde derrière toi.',
    'Une passe que personne n’a vue. Même pas toi.',
    'Je joue à onze, même quand on est cinq.',
    'Le vide derrière toi, je l’ai vu avant toi.',
    'Toi, tu défends sur moi. Moi, je joue partout.',
  ],
  defense: [
    'D’habitude c’est moi qui défends. Je sais exactement comment te passer.',
    'Je connais ton métier mieux que toi.',
    'Pousse-toi. Le mur, c’est moi.',
    'Un défenseur qui attaque. Ça te fait peur, hein ?',
    'Je vais faire ce que j’aurais détesté subir.',
  ],
  gardien: [
    'Je sors de ma cage. Ça va mal finir pour toi.',
    'Les gardiens aussi savent jouer, {autre}.',
    'J’ai vu tous tes tirs depuis ma ligne. Je sais où tu vas.',
  ],
};
/** Quand l'arme ne dit rien de particulier. */
export const REPONSE_COMMUNE = [
  'Je suis là pour marquer. Pas pour te parler.',
  'Le classement se joue maintenant.',
  'Mon nom, tu vas le retenir.',
  'Je recule pas. J’ai jamais reculé.',
  'Pousse-toi, {autre}.',
  'Je suis venu ici pour être le meilleur. Pas pour toi.',
  'Je vais te dépasser. Sur le terrain et au classement.',
  'T’as fini ? Alors regarde.',
  'Mon ego est plus grand que ton mur.',
  'Aujourd’hui, c’est moi l’égoïste.',
  'Je vais pas te demander la permission.',
  'C’est ma chance. Je la laisse à personne.',
];

/** La pensée de l'attaquant juste avant son geste (ou d'un joueur qui sort son arme). */
export const PENSEE = {
  dribble: [
    '(Le ballon est une partie de mon pied. Personne n’arrache une partie de mon corps.)',
    '(Mon arme. La seule chose que je sais faire mieux que tout le monde.)',
    '(Ses appuis sont à gauche. Donc je vais à droite… non. Plus fou que ça.)',
    '(Un geste qu’il n’a jamais vu. Je l’invente maintenant.)',
    '(Le stade va crier. Laisse-le crier.)',
    '(Pas de passe. Pas cette fois. Je passe seul.)',
    '(Je le sens. Le ballon veut voler.)',
    '(Mes chevilles brûlent. Bien.)',
  ],
  miroir: [
    '(Son geste, son rythme, son appui. Je les ai. Je les rends plus forts.)',
    '(Copier, c’est pas tricher. C’est dévorer.)',
    '(Je vois le geste dans sa tête avant qu’il le fasse.)',
    '(Je suis tout le monde à la fois. Donc personne ne peut me lire.)',
    '(Un reflet. Puis je casse le miroir.)',
  ],
  frappe: [
    '(Mon arme, c’est ce pied. Tout le reste, c’est du décor.)',
    '(Un mètre. Il me faut juste un mètre.)',
    '(Je frappe. Si ça passe pas, je frappe plus fort.)',
    '(Le filet m’appelle.)',
    '(Je compte pas les occasions ratées. Je compte celles qui restent.)',
    '(Pas réfléchir. Armer.)',
    '(Le gardien a peur. Je le vois à ses mains.)',
  ],
  volee: [
    '(Il tombe… il tombe… maintenant.)',
    '(Ne pas le laisser toucher le sol. Jamais.)',
    '(L’instant parfait dure un dixième de seconde. Il m’appartient.)',
    '(Je décolle.)',
    '(La gravité, c’est pour les autres.)',
  ],
  vision: [
    '(La Ligne. Elle est là. Fine comme un cheveu.)',
    '(Tout ralentit. Les autres bougent dans l’eau. Pas moi.)',
    '(Le chemin existe. Je dois juste avoir le courage de le prendre.)',
    '(Je vois le but. Personne d’autre ne le voit comme moi.)',
    '(Avant, je l’aurais passée. Plus maintenant.)',
    '(Trois secondes d’avance. C’est mon arme.)',
    '(Le trou s’ouvre. Il se refermera dans une seconde.)',
  ],
  vitesse: [
    '(Personne ne court comme moi. Personne.)',
    '(Pousser loin. Courir. Arriver avant.)',
    '(Mes poumons brûlent. Je m’en fiche.)',
    '(Une seconde d’avance, c’est une éternité.)',
    '(Le vent. Juste le vent.)',
    '(Ils pensent. Moi, je cours.)',
  ],
  passe: [
    '(Tout le monde me regarde. Donc personne ne regarde là-bas.)',
    '(Une passe peut tuer un match. Je vais tuer celui-là.)',
    '(Le ballon sait où aller. Je lui montre juste.)',
    '(Je ne marque pas. Je fabrique ceux qui marquent.)',
    '(Le vide. Juste là. Il faut le remplir.)',
    '(Ils ont oublié celui qui court derrière. Pas moi.)',
  ],
  defense: [
    '(Il va partir à droite. Il part toujours à droite.)',
    '(Attendre. Encore. Le geste arrive… maintenant.)',
    '(Un attaquant, c’est de l’orgueil. L’orgueil se lit.)',
    '(Je suis le mur. Les murs ne tombent pas.)',
    '(Laisser venir. Puis tout prendre.)',
    '(Mon arme, c’est la patience.)',
  ],
  gardien: [
    '(Il va frapper fort. Les égoïstes frappent toujours fort.)',
    '(Mes mains sont plus grandes que son but.)',
    '(Je vois l’angle avant lui.)',
    '(Personne ne marque. Pas ce soir.)',
    '(Respire. Les réflexes, ça ne pense pas.)',
    '(Viens. Tire. Je suis là.)',
  ],
};

/** Le défenseur battu. */
export const BATTU = [
  '(Quoi… ? Où est le ballon ?)',
  '(Il était là. Il était juste là.)',
  'C’est pas possible…',
  '(Mes jambes… elles sont parties toutes seules.)',
  'Reviens ! Reviens ici !',
  '(Je l’avais lu. Je l’avais lu et il est passé quand même.)',
  '(Ce geste… je l’avais jamais vu.)',
  '(Je descends au classement. Je le sens.)',
  'Non, non, non !',
  '(Monstre.)',
];

/** Le défenseur qui a gagné le duel. */
export const GAGNE_DEF = [
  'Je t’avais prévenu, {autre}.',
  'Trop lent. Trop prévisible.',
  'Retourne au fond du classement.',
  'Le mur tient.',
  'C’est tout ? Vraiment ?',
  'T’as voulu faire le malin. Voilà le résultat.',
  '(Lu. Depuis le début.)',
  'Encore une fois et je t’efface du match.',
  'Ton arme est émoussée.',
  'Je savais que tu tenterais ça.',
];

/** L'attaquant qui vient de perdre le ballon. */
export const PERDU_ATT = [
  '(Non… j’ai voulu en faire trop.)',
  '(Je recommencerai. Dix fois s’il faut.)',
  '(Il m’a lu. La prochaine fois, je serai illisible.)',
  '(Mon arme n’a pas suffi. Pas encore.)',
  '(Lève-toi. Lève-toi tout de suite.)',
];

/** Un tir qui ne rentre pas, après un face-à-face gagné. */
/** Un but à l'entraînement (l'opposition n'a pas de score : on peut marquer). */
export const BUT_ENTR = [
  'Dedans !', 'Et voilà. Suivant.', 'Tu l’as vu passer, celui-là ?', '(Encore un. Il m’en faut un autre.)', 'Comme ça. Exactement comme ça.',
  'Je t’avais dit de reculer.', '(Celui-là, je le garde pour le match.)', 'Allez, on remet ça.',
];
export const TIR_RATE = [
  'Non !',
  '(Presque. Presque, ça compte pas.)',
  '(Plus fort. La prochaine, plus fort.)',
  'Rah ! Je l’avais !',
  '(Le gardien… il l’a vue partir avant moi.)',
  '(Je compte pas celle-là. Je compte la prochaine.)',
];

/** Le remplaçant qui entre : c'est sa chance. */
export const BANC = [
  '(Je joue. Moi. Enfin.)',
  '(Une place s’est libérée. Je la rends plus jamais.)',
  '(Un but, et je grimpe au classement. Un seul.)',
  'Coach, merci. Vous allez pas le regretter.',
  '(Toute la semaine sur le banc. Ce soir, ils vont me voir.)',
  '(C’est pas de la chance. C’est mon tour.)',
  '(Personne ne m’attend. Tant mieux.)',
  '(Si je suis bon ce soir, c’est lui qui finira sur le banc.)',
  '(J’ai attendu ce moment toute ma vie.)',
  '(Je n’ai pas de nom ici. Je vais m’en faire un.)',
  'Enfin ! Allez, allez, allez !',
  '(Respire. C’est juste du foot. C’est juste ta vie.)',
];

/**
 * VESTIAIRE — les intermèdes : ce qui remplit un épisode à la place d'un long 5 contre 5.
 *  - la vie au Fort (ou à l'hôtel pendant le tournoi du film) : une scène = l'ambiance d'un lieu (LIEUX_VIE) puis deux ou trois échanges
 *    (ECHANGES : ceux d'un lieu précis, ou de partout), jamais deux fois le même échange dans une saison ;
 *  - des exercices variés au terrain (etoffer.js) : 1 contre 1 en trois manches, concours de frappes, tirs au but, 2 contre 1, centres et volées, toro.
 * Rien ici ne fait avancer l'histoire écrite : ce sont des moments de la vie des joueurs (aucun nouveau fait, aucune élimination).
 * Les rôles A, B, C sont tirés parmi les joueurs qu'on connaît déjà ; {A}, {B}, {C} sont remplacés par leur nom court.
 */

/** L'ambiance de chaque lieu (le récitatif qui ouvre la scène). */
export const LIEUX_VIE = {
  refectoire: [
    'Le réfectoire. Des bancs de bois, une soupe de poisson, et des dizaines de garçons qui mangent en regardant les autres.',
    'Midi. Le bruit des cuillères, et personne qui parle de foot. Pendant cinq minutes.',
    'Le réfectoire, le soir. La marée monte : on entend la mer contre les murs.',
    'Le petit déjeuner. Du pain dur, du lait tiède, et des yeux encore pleins de sommeil.',
  ],
  dortoir: [
    'Les casemates. Des lits de fer sous des voûtes de pierre. Il est tard.',
    'Minuit. Une lampe de poche sous une couverture.',
    'Les casemates, avant l’extinction des feux. Des chaussettes qui sèchent sur les barreaux des lits.',
    'Le dortoir, à l’aube. Dehors, les mouettes. Dedans, des courbatures.',
  ],
  chaussee: [
    'La chaussée, à marée basse. La seule route vers le continent. Personne ne la prend.',
    'Footing du matin sur la chaussée. Le vent dans la figure, le sable dans les chaussures.',
    'La mer remonte. Il reste dix minutes pour revenir au Fort.',
    'La chaussée au coucher du soleil. Le continent est tout près, et très loin.',
  ],
  tableau: [
    'Dix-neuf heures. Tout le Fort attend devant le Tableau.',
    'Devant le Tableau, avant la mise à jour. Tout le Fort fait semblant d’être calme.',
    'Le Tableau, la nuit. Les plaques ne bougent plus. Quelques-uns viennent quand même les regarder.',
  ],
  vestiaire: [
    'Le vestiaire, après l’entraînement. De la glace sur les chevilles, de la boue sur les crampons.',
    'Le vestiaire. L’odeur de la pommade chauffante et des maillots mouillés.',
    'Le vestiaire, avant la séance. Des lacets qu’on serre deux fois.',
  ],
  cour: [
    'La cour du Fort, après la séance. Les étirements, et la mer qui gronde derrière les remparts.',
    'La cour, sous la pluie. Deux joueurs refont le même geste, encore et encore.',
    'La cour, entre deux séances. Un ballon contre un mur, mille fois.',
  ],
};

/** Pendant le tournoi du film : l'hôtel, la plage. */
export const LIEUX_TOURNOI = {
  hotel: [
    'L’hôtel des équipes. De la moquette, des ascenseurs, et des joueurs qui n’avaient jamais dormi ailleurs que sur un rocher.',
    'Le hall de l’hôtel. Les joueurs des autres équipes passent sans les regarder.',
    'La salle à manger de l’hôtel. Un buffet. Personne n’ose se servir en premier.',
    'Le couloir de l’hôtel, la nuit. Une porte entrouverte, de la lumière.',
  ],
  plage: [
    'La plage, en contrebas de l’hôtel. Un ballon, du sable mouillé, et la mer qui ne coupe plus rien.',
    'Footing sur la plage. Les autres équipes courent dans l’autre sens.',
    'La plage, à l’aube. Personne. Juste les traces de crampons de la veille.',
  ],
};

/**
 * Les échanges : { lieu? (sinon : n'importe où), tournoi? (seulement pendant le tournoi du film), l: répliques }.
 * Une réplique : [rôle, expression, texte] ; rôle '' = le récitatif.
 */
export const ECHANGES = [
  // — Au réfectoire —
  { lieu: 'refectoire', l: [['A', 'neutre', 'Tu manges pas ?'], ['B', 'serieux', 'Je calcule. Si je finis dernier ce soir, c’est mon avant-dernier repas ici.'], ['A', 'sourire', 'Alors mange. On calcule mal le ventre vide.'], ['B', 'sourire', '… T’as raison. Passe le pain.']] },
  { lieu: 'refectoire', l: [['A', 'neutre', 'Chez moi, on mangeait devant la télé. Ici je vois que des nuques.'], ['B', 'sourire', 'Des nuques de rivaux. C’est mieux que la télé.'], ['C', 'serieux', 'Parlez moins fort. Celui du fond nous écoute depuis le début du repas.'], ['A', 'ego', 'Qu’il écoute. Je n’ai rien à cacher : je vais le doubler.']] },
  { lieu: 'refectoire', l: [['A', 'triste', 'Ma mère m’a écrit. Elle croit que je suis en colonie de vacances.'], ['B', 'sourire', 'C’est une colonie. Avec un classement et la mer autour.'], ['A', 'sourire', 'Je lui répondrai quand j’aurai un numéro.']] },
  { lieu: 'refectoire', l: [['A', 'choc', 'Il a pris trois desserts !'], ['B', 'ego', 'J’ai marqué trois fois ce matin. Un dessert par but.'], ['A', 'serieux', 'Alors demain, je mange le tien.']] },
  { lieu: 'refectoire', l: [['A', 'neutre', 'Pourquoi tu t’assois toujours face à la porte ?'], ['B', 'serieux', 'Pour voir qui entre. Sur un terrain aussi, je veux voir qui arrive.'], ['A', 'sourire', 'Tu fais ça même pour manger une soupe ?'], ['B', 'ego', 'Surtout pour une soupe. C’est là qu’on baisse la garde.']] },
  // — Aux casemates —
  { lieu: 'dortoir', l: [['A', 'neutre', '{B}, tu dors ?'], ['B', 'neutre', 'Non. J’entends le ballon. Celui que j’ai raté ce matin.'], ['A', 'sourire', 'Moi j’entends tes ronflements depuis une semaine.'], ['B', 'sourire', 'Menteur. Je ne dors jamais, ici.'], ['', '', 'Trois minutes plus tard, il ronflait.']] },
  { lieu: 'dortoir', l: [['A', 'serieux', 'Regarde. J’ai dessiné tous ses appuis. Il part toujours du gauche.'], ['B', 'choc', 'Tu étudies les autres la nuit ?!'], ['A', 'ego', 'Le jour, je joue. La nuit, je prépare le jour.'], ['B', 'serieux', '… Montre-moi le mien.']] },
  { lieu: 'dortoir', l: [['A', 'neutre', 'Quatre-vingt-dix-huit… quatre-vingt-dix-neuf…'], ['B', 'sourire', 'Arrête-toi à quatre-vingt-dix-neuf. C’est le nombre d’attaquants arrivés au Fort.'], ['A', 'ego', 'Cent. Comme ça j’en ai fait un de plus que tout le monde.'], ['C', 'neutre', 'Taisez-vous. Certains veulent gagner demain.']] },
  { lieu: 'dortoir', l: [['A', 'triste', 'J’ai rêvé que mon nom tombait du Tableau.'], ['B', 'serieux', 'Moi aussi, la première semaine. Toutes les nuits.'], ['A', 'neutre', 'Et maintenant ?'], ['B', 'ego', 'Maintenant je rêve que le tien tombe. Je dors beaucoup mieux.']] },
  { lieu: 'dortoir', l: [['A', 'neutre', 'Le lit du dessus grince quand tu bouges.'], ['B', 'sourire', 'Alors je vais bouger toute la nuit. C’est de la guerre psychologique.'], ['A', 'serieux', 'Je dormirai sur le terrain. Et je te prendrai ta place dessus aussi.']] },
  // — Sur la chaussée —
  { lieu: 'chaussee', l: [['A', 'neutre', 'Six kilomètres. En courant, je serais chez moi avant la marée.'], ['B', 'serieux', 'Et après ? Tu raconterais quoi ? Que t’as eu peur d’un tableau ?'], ['A', 'sourire', 'J’ai pas dit que je partais. J’ai dit que je pourrais.'], ['B', 'sourire', 'Alors cours-la dans l’autre sens. Vers le terrain.']] },
  { lieu: 'chaussee', l: [['A', 'crie', 'Le dernier à la balise range les ballons !'], ['B', 'ego', 'Tu viens de perdre. Je suis plus rapide que la marée.'], ['', '', 'Il rangea les ballons.'], ['B', 'triste', 'La marée était en avance.']] },
  { lieu: 'chaussee', l: [['A', 'serieux', 'Tu penses à quoi, quand tu regardes le continent ?'], ['B', 'neutre', 'À ceux qui disaient que je ne serais jamais rien.'], ['A', 'sourire', 'Moi aussi. On pourrait leur envoyer une carte postale du Tableau.'], ['B', 'ego', 'Pas du Tableau. De la première place.']] },
  { lieu: 'chaussee', l: [['A', 'choc', 'L’eau monte ! On a mal compté !'], ['B', 'crie', 'Cours ! Sprint jusqu’à la porte !'], ['', '', 'Ils arrivèrent trempés jusqu’aux genoux.'], ['A', 'sourire', 'Meilleur fractionné de la semaine.']] },
  // — Devant le Tableau —
  { lieu: 'tableau', l: [['A', 'serieux', 'Je déteste ce bruit. Les plaques qui tournent.'], ['B', 'neutre', 'Moi je l’aime. C’est le seul moment où tout le monde a peur pareil.'], ['A', 'sourire', 'Respire. Ce soir, on ne descend pas.']] },
  { lieu: 'tableau', l: [['A', 'neutre', 'Si je monte de dix places, je t’offre mon dessert pendant une semaine.'], ['B', 'sourire', 'Et si tu descends ?'], ['A', 'ego', 'Je ne descends pas. Je ne prévois pas ce qui n’arrive pas.'], ['B', 'serieux', 'Note-le quelque part. Je veux m’en souvenir quand ce sera mon dessert.']] },
  { lieu: 'tableau', l: [['A', 'serieux', 'Regarde les noms du bas. Ils ont tous la même tête que nous il y a un mois.'], ['B', 'neutre', 'Et ceux du haut ?'], ['A', 'ego', 'Ceux du haut ont la tête qu’on aura dans un mois.']] },
  { lieu: 'tableau', l: [['A', 'neutre', 'Tu viens le regarder la nuit, toi aussi ?'], ['B', 'serieux', 'Je viens compter les places. Combien il en reste entre lui et moi.'], ['A', 'sourire', 'Et alors ?'], ['B', 'ego', 'Moins qu’hier.']] },
  // — Au vestiaire —
  { lieu: 'vestiaire', l: [['A', 'triste', 'Ma cheville a doublé de volume.'], ['B', 'neutre', 'Mets-la dans l’eau de mer. C’est gratuit et il y en a partout.'], ['A', 'sourire', 'C’est un conseil médical, ça ?'], ['B', 'ego', 'C’est un conseil de quelqu’un qui joue encore demain.']] },
  { lieu: 'vestiaire', l: [['A', 'choc', 'C’est ta brosse à dents, ça ?'], ['B', 'serieux', 'C’était. Maintenant c’est mon arme.'], ['C', 'sourire', 'Ne lui prête jamais rien, {A}. Il transforme tout en arme.']] },
  { lieu: 'vestiaire', l: [['A', 'neutre', 'Tu lasses toujours le gauche en premier ?'], ['B', 'serieux', 'Toujours. Le jour où j’ai fait l’inverse, j’ai raté un penalty.'], ['A', 'sourire', 'C’est pas le lacet qui a raté le penalty.'], ['B', 'ego', 'Prouve-le.']] },
  // — Dans la cour —
  { lieu: 'cour', l: [['A', 'neutre', 'Tu as vu sa course, ce matin ? Il ne regarde jamais le ballon.'], ['B', 'serieux', 'Parce qu’il sait déjà où il sera. Il regarde l’espace.'], ['A', 'ego', 'Alors je vais apprendre à regarder l’espace.'], ['B', 'sourire', 'Commence par regarder tes lacets. Ils sont défaits.']] },
  { lieu: 'cour', l: [['A', 'crie', 'Encore une ! Cette fois, du gauche !'], ['B', 'triste', 'C’est la quarantième, {A}.'], ['A', 'serieux', 'Le match dure plus que quarante ballons. Encore une.'], ['B', 'sourire', '… Encore une.']] },
  { lieu: 'cour', l: [['A', 'serieux', 'Contre le mur, le ballon revient toujours.'], ['B', 'neutre', 'Et alors ?'], ['A', 'ego', 'Alors je m’entraîne contre le seul partenaire qui ne me lâche jamais.']] },
  // — N'importe où au Fort —
  { l: [['A', 'serieux', 'Pourquoi tu m’aides ? On est rivaux.'], ['B', 'neutre', 'Parce que je veux te battre quand tu es au meilleur de toi.'], ['A', 'sourire', 'C’est la phrase la plus égoïste que j’aie jamais entendue.'], ['B', 'ego', 'Merci.']] },
  { l: [['A', 'neutre', 'Tu as déjà passé un ballon que tu pouvais frapper ?'], ['B', 'serieux', 'Une fois. Il a marqué. Tout le monde a parlé de lui.'], ['A', 'sourire', 'Et depuis ?'], ['B', 'ego', 'Depuis, je frappe.']] },
  { l: [['A', 'triste', 'Mon petit frère me croit déjà professionnel.'], ['B', 'serieux', 'Alors ne le fais pas mentir.'], ['A', 'sourire', 'Facile à dire.'], ['B', 'ego', 'Facile à faire. Il suffit de marquer plus que les autres.']] },
  { l: [['A', 'neutre', 'Qu’est-ce que tu ferais, si tu n’étais pas footballeur ?'], ['B', 'serieux', 'Je serais en train de regarder ceux qui le sont. Et ce serait insupportable.'], ['A', 'sourire', 'Alors on n’a pas le choix.']] },
  { l: [['A', 'serieux', 'J’ai compté. Je touche le ballon vingt fois par match.'], ['B', 'neutre', 'C’est peu.'], ['A', 'ego', 'C’est assez, si chaque fois est la bonne.']] },
  { l: [['A', 'choc', 'Tu as vu ce qu’il a fait ce matin ? Ce geste-là ?'], ['B', 'serieux', 'Je l’ai vu.'], ['A', 'neutre', 'Et alors ?'], ['B', 'ego', 'Alors ce soir, je le fais aussi. Et demain, je le fais mieux.']] },
  { l: [['A', 'neutre', 'Le vent change toutes les heures, ici.'], ['B', 'sourire', 'Tant mieux. Les frappes des autres partent n’importe où.'], ['A', 'serieux', 'Les tiennes aussi.'], ['B', 'ego', 'Les miennes, je les fais tourner contre le vent.']] },
  { l: [['A', 'serieux', 'Tu crois qu’on peut être amis, ici ?'], ['B', 'neutre', 'Bien sûr. Jusqu’au prochain classement.'], ['A', 'sourire', 'Et après le classement ?'], ['B', 'sourire', 'On redevient amis. Jusqu’au suivant.']] },
  { l: [['A', 'neutre', 'Je n’ai jamais eu aussi mal aux jambes.'], ['B', 'serieux', 'C’est bon signe. Les jambes ont mal quand elles changent.'], ['A', 'triste', 'Elles changent en quoi ?'], ['B', 'ego', 'En jambes qui gagnent.']] },
  { l: [['A', 'serieux', 'Dans mon ancien club, on me disait de jouer pour l’équipe.'], ['B', 'neutre', 'Et ici ?'], ['A', 'ego', 'Ici, on me dit de jouer pour moi. Je crois que je préfère.'], ['B', 'sourire', 'Tout le monde préfère. C’est bien le problème.']] },
  { l: [['A', 'choc', 'Ta frappe de tout à l’heure… elle a cassé le filet ?'], ['B', 'sourire', 'Le filet était vieux.'], ['A', 'serieux', 'Le gardien aussi a l’air vieux, depuis.']] },
  { l: [['A', 'neutre', 'On a joué combien de matchs depuis qu’on est arrivés ?'], ['B', 'serieux', 'Je ne compte pas les matchs. Je compte les buts.'], ['A', 'sourire', 'Et tu en es à combien ?'], ['B', 'triste', '… Pas assez pour en parler.']] },
  { l: [['A', 'serieux', 'Quand tu tires, tu regardes le gardien ou le but ?'], ['B', 'neutre', 'Ni l’un ni l’autre. Je regarde l’endroit où il ne sera pas.'], ['A', 'choc', 'Comment tu sais où il ne sera pas ?'], ['B', 'ego', 'Je l’ai décidé avant lui.']] },
  { l: [['A', 'neutre', 'Tu as écrit à quelqu’un, cette semaine ?'], ['B', 'serieux', 'À mon ancien entraîneur. Il m’avait mis sur le banc toute une saison.'], ['A', 'sourire', 'Qu’est-ce que tu lui as dit ?'], ['B', 'ego', 'Rien. Je lui ai envoyé le classement.']] },
  { l: [['A', 'sourire', 'Si on finit tous les deux en haut, on fera quoi ?'], ['B', 'serieux', 'On se battra pour la première place.'], ['A', 'neutre', 'Et si on finit tous les deux en bas ?'], ['B', 'ego', 'Ça n’arrivera pas. Je n’ai pas prévu de place pour ça.']] },
  { l: [['A', 'serieux', 'J’ai peur de rater, des fois. Juste avant de frapper.'], ['B', 'neutre', 'Tout le monde a peur.'], ['A', 'triste', 'Même toi ?'], ['B', 'sourire', 'Moi, j’ai peur de ne pas avoir le ballon. C’est pire.']] },
  { l: [['A', 'neutre', 'Tu cours encore ? La séance est finie.'], ['B', 'serieux', 'La séance des autres est finie.'], ['A', 'sourire', 'Attends-moi. Je ne te laisse pas prendre d’avance.']] },
  { l: [['A', 'choc', 'Il m’a fait un petit pont. Devant tout le monde.'], ['B', 'sourire', 'Je sais. Tout le monde en parle.'], ['A', 'serieux', 'Demain, il en parlera aussi. Je vais lui rendre.']] },
  { l: [['A', 'neutre', 'Comment tu fais pour rester calme avant les matchs ?'], ['B', 'serieux', 'Je ne reste pas calme. J’ai juste appris à le cacher.'], ['A', 'sourire', 'Alors apprends-moi à cacher.'], ['B', 'ego', 'Non. Ta peur, c’est mon avantage.']] },
  { l: [['A', 'serieux', 'Le plus dur ici, ce n’est pas le foot.'], ['B', 'neutre', 'C’est quoi ?'], ['A', 'triste', 'C’est d’attendre le soir pour savoir si on reste.'], ['B', 'serieux', 'Alors ne pense pas au soir. Pense au prochain ballon.']] },
  { l: [['A', 'sourire', 'Tu as vu ? Les mouettes suivent nos ballons.'], ['B', 'neutre', 'Elles croient que c’est du pain.'], ['A', 'ego', 'Les miens, elles ne les rattrapent jamais.']] },
  { l: [['A', 'neutre', 'Tu crois qu’on nous regarde, depuis le continent ?'], ['B', 'serieux', 'Pas encore.'], ['A', 'sourire', 'Pas encore ?'], ['B', 'ego', 'Un jour, ils ne regarderont plus que nous.']] },
  { l: [['A', 'serieux', 'Tu m’as pris le ballon, tout à l’heure. Alors que j’étais seul.'], ['B', 'neutre', 'J’étais mieux placé.'], ['A', 'choc', 'Tu étais derrière moi !'], ['B', 'ego', 'Derrière toi, c’est déjà mieux placé que toi.']] },
  { l: [['A', 'neutre', 'Mon ancien coach disait que j’étais trop petit.'], ['B', 'sourire', 'Le ballon ne mesure pas les joueurs.'], ['A', 'ego', 'Et le but non plus. Il compte juste ce qui rentre.']] },
  { l: [['A', 'serieux', 'Il y a un mois, je ne savais pas frapper du gauche.'], ['B', 'neutre', 'Et maintenant ?'], ['A', 'sourire', 'Maintenant je sais rater du gauche. C’est un début.']] },
  { l: [['', '', 'Un ballon traîne dans un coin. Personne n’ose le prendre.'], ['A', 'neutre', 'Il est à qui ?'], ['B', 'ego', 'À celui qui le garde le plus longtemps.'], ['', '', 'Dix minutes de jonglage plus tard, personne ne l’avait laissé tomber.']] },
  { l: [['A', 'serieux', 'Tu t’es déjà demandé pourquoi on est là ?'], ['B', 'neutre', 'Pour devenir le meilleur attaquant du pays.'], ['A', 'sourire', 'Tous en même temps ?'], ['B', 'ego', 'Non. Un seul. Les autres sont là pour qu’il le devienne.']] },
  // — Encore, n'importe où au Fort —
  { l: [['A', 'neutre', 'Qui a pris mon maillot ? Il sèche depuis hier sur la fenêtre.'], ['B', 'sourire', 'La mouette. Je l’ai vue partir avec.'], ['A', 'choc', 'Une mouette a volé mon maillot ?!'], ['B', 'ego', 'Elle a bon goût. C’était le seul maillot propre du Fort.']] },
  { l: [['A', 'serieux', 'Tu fais quoi avec ce carnet ?'], ['B', 'neutre', 'J’écris chaque but que j’encaisse en défendant. Avec le nom du buteur.'], ['A', 'sourire', 'Il y a mon nom dedans ?'], ['B', 'ego', 'Trois fois. Je te rendrai les trois.']] },
  { l: [['A', 'neutre', 'C’est mon anniversaire, aujourd’hui.'], ['B', 'choc', 'Pourquoi tu ne l’as pas dit ?'], ['A', 'sourire', 'Parce qu’ici, personne ne fait de cadeau.'], ['B', 'sourire', 'Tiens. Je te laisse le premier ballon de la séance. C’est tout ce que j’ai.']] },
  { l: [['A', 'serieux', 'Tu touches toujours le poteau avant les matchs. Pourquoi ?'], ['B', 'neutre', 'Pour qu’il me connaisse. Comme ça, il ne me renvoie jamais le ballon.'], ['A', 'sourire', 'Il t’a renvoyé une frappe hier.'], ['B', 'triste', 'Il ne m’a pas encore reconnu. Ça viendra.']] },
  { l: [['A', 'neutre', 'Ils nous ont pris nos téléphones en arrivant.'], ['B', 'sourire', 'Moi je ne regrette pas. Je regardais des buts des autres toute la journée.'], ['A', 'serieux', 'Et maintenant ?'], ['B', 'ego', 'Maintenant je marque les miens.']] },
  { l: [['A', 'choc', 'Tu t’es coupé les cheveux tout seul ?'], ['B', 'serieux', 'Ils me tombaient dans les yeux quand je frappais.'], ['A', 'sourire', 'Il en manque d’un côté.'], ['B', 'ego', 'C’est le côté où je ne regarde jamais. Je frappe toujours de l’autre.']] },
  { l: [['A', 'neutre', 'J’ai encore perdu aux cartes.'], ['B', 'sourire', 'Contre qui ?'], ['A', 'triste', 'Contre tout le monde. Je bluffe très mal.'], ['B', 'serieux', 'Pourtant tu feintes bien, sur le terrain.'], ['A', 'ego', 'Sur le terrain, je ne fais pas semblant. Je mens vraiment.']] },
  { l: [['A', 'serieux', 'Tu as un joueur préféré ?'], ['B', 'neutre', 'J’en avais un. Quand j’étais petit.'], ['A', 'sourire', 'Et maintenant ?'], ['B', 'ego', 'Maintenant je veux qu’un petit m’ait comme joueur préféré.']] },
  { l: [['A', 'neutre', 'Pourquoi tu manges si vite ?'], ['B', 'serieux', 'Le premier qui finit a le terrain pour lui tout seul pendant dix minutes.'], ['A', 'choc', 'Dix minutes ?'], ['B', 'ego', 'Dix minutes par jour, ça fait des heures d’avance sur toi.']] },
  { l: [['A', 'triste', 'J’ai mal partout. Même aux oreilles.'], ['B', 'sourire', 'Aux oreilles ?'], ['A', 'neutre', 'À force d’entendre les coups de sifflet.'], ['B', 'serieux', 'Alors bouche-toi les oreilles. Et écoute juste le ballon.']] },
  { l: [['A', 'serieux', 'Je déteste perdre aux exercices.'], ['B', 'neutre', 'Ce n’est qu’un exercice.'], ['A', 'ego', 'Non. C’est une défaite qu’on a le droit de recommencer.']] },
  { l: [['A', 'sourire', 'Si je marque demain, je fais une célébration.'], ['B', 'neutre', 'Laquelle ?'], ['A', 'ego', 'Je ne fais rien. Je rentre au rond central comme si c’était normal.'], ['B', 'sourire', 'C’est la célébration la plus prétentieuse du monde.']] },
  { l: [['A', 'neutre', 'Tu crois que le gardien a peur, lui aussi ?'], ['B', 'serieux', 'Le gardien a peur de nous tous. Quatre-vingt-dix fois par jour.'], ['A', 'sourire', 'Le pauvre.'], ['B', 'ego', 'Ne le plains pas. Demain, c’est toi qu’il arrêtera.']] },
  { l: [['A', 'serieux', 'J’ai lu que les meilleurs dorment dix heures.'], ['B', 'neutre', 'Alors pourquoi tu es réveillé ?'], ['A', 'sourire', 'Parce que je ne suis pas encore le meilleur.']] },
  { l: [['A', 'choc', 'Il pleut depuis trois jours.'], ['B', 'sourire', 'Tant mieux. Le ballon glisse, les gardiens aussi.'], ['A', 'serieux', 'Et nous ?'], ['B', 'ego', 'Nous, on tombe en avant. C’est toujours dans la bonne direction.']] },
  { l: [['A', 'neutre', 'Ma grand-mère me disait de toujours finir mon assiette.'], ['B', 'sourire', 'Elle avait raison.'], ['A', 'ego', 'Alors je finis tout. L’assiette, le match, et ceux qui me barrent la route.']] },
  { l: [['A', 'serieux', 'Pourquoi tu ne parles jamais pendant les repas ?'], ['B', 'neutre', 'J’écoute. Les gens racontent leurs faiblesses en mangeant.'], ['A', 'choc', 'Tu es sérieux ?'], ['B', 'sourire', 'Toi, par exemple, tu as peur des têtes.'], ['A', 'serieux', '… Qui t’a dit ça ?']] },
  { l: [['A', 'sourire', 'J’ai appris à jongler avec une orange.'], ['B', 'neutre', 'Pourquoi une orange ?'], ['A', 'ego', 'Parce que si elle tombe, je n’ai plus de dessert. Ça motive.']] },
  { l: [['A', 'neutre', 'Le premier jour, je voulais repartir.'], ['B', 'serieux', 'Et maintenant ?'], ['A', 'ego', 'Maintenant, il faudra me sortir d’ici à la marée haute. Et encore.']] },
  { l: [['A', 'serieux', 'Tu crois qu’on est trop égoïstes ?'], ['B', 'neutre', 'Trop égoïstes pour qui ?'], ['A', 'sourire', 'Pour être aimés.'], ['B', 'ego', 'On n’est pas là pour être aimés. On est là pour être regardés.']] },
  { l: [['A', 'choc', 'Tu as cassé une vitre avec ta frappe ?!'], ['B', 'triste', 'Elle était déjà fêlée.'], ['A', 'sourire', 'Maintenant elle est en morceaux.'], ['B', 'ego', 'Note bien la puissance. Et ne dis rien à personne.']] },
  { l: [['A', 'neutre', 'J’ai compté les marches jusqu’au Phare.'], ['B', 'serieux', 'Combien ?'], ['A', 'sourire', 'Trop. Je les monte en courant demain.'], ['B', 'ego', 'Je les monte avant toi. En sautant une sur deux.']] },
  { l: [['A', 'serieux', 'Pourquoi tu cries mon nom quand tu veux le ballon ? Je t’entends.'], ['B', 'neutre', 'Je ne crie pas pour toi.'], ['A', 'choc', 'Pour qui alors ?'], ['B', 'ego', 'Pour les défenseurs. Qu’ils sachent que je suis là, et qu’ils aient peur.']] },
  { l: [['A', 'sourire', 'Hier, j’ai rêvé que je marquais du talon.'], ['B', 'neutre', 'Et alors ?'], ['A', 'ego', 'Alors ce matin, j’ai essayé. Trente fois.'], ['B', 'serieux', 'Et ?'], ['A', 'triste', 'Les rêves sont plus faciles.']] },
  { l: [['A', 'neutre', 'Tu as froid ?'], ['B', 'serieux', 'Non. J’ai décidé de ne pas avoir froid.'], ['A', 'sourire', 'Tu claques des dents.'], ['B', 'ego', 'Ce sont mes dents qui n’ont pas encore compris.']] },
  { l: [['A', 'serieux', 'Celui qui gagne ici, il devient quoi ?'], ['B', 'neutre', 'Le meilleur attaquant de sa génération.'], ['A', 'sourire', 'Et les autres ?'], ['B', 'serieux', 'Les autres se souviendront toute leur vie de son nom.'], ['A', 'ego', 'Alors je veux que ce soit le mien qu’ils retiennent.']] },
  { l: [['A', 'neutre', 'Tu fais toujours tes lacets en double nœud ?'], ['B', 'serieux', 'Triple. Un lacet défait, c’est une occasion perdue.'], ['A', 'sourire', 'Et pour les enlever ?'], ['B', 'triste', 'Je dors avec, parfois.']] },
  { l: [['A', 'choc', 'Le gardien m’a parlé pendant mon tir !'], ['B', 'sourire', 'Qu’est-ce qu’il a dit ?'], ['A', 'serieux', '« À gauche. » Et il est parti à gauche.'], ['B', 'ego', 'Alors la prochaine fois, tire à gauche. Il ne dira plus rien.']] },
  { l: [['A', 'neutre', 'Il y a quelqu’un qui chante sous la douche tous les matins.'], ['B', 'sourire', 'Il chante faux.'], ['A', 'serieux', 'Mais il marque beaucoup.'], ['B', 'ego', 'Alors je vais chanter aussi. Plus fort.']] },
  { l: [['A', 'serieux', 'Quand je suis fatigué, je pense à ceux qui sont partis.'], ['B', 'neutre', 'Ça t’aide ?'], ['A', 'ego', 'Ça me rappelle qu’ils auraient tout donné pour être fatigués ici.']] },
  { l: [['A', 'sourire', 'On fait la course jusqu’au réfectoire ?'], ['B', 'serieux', 'Le perdant débarrasse.'], ['', '', 'Ils arrivèrent en même temps. Ils débarrassèrent tous les deux.']] },
  { l: [['A', 'neutre', 'Tu regardes quoi ?'], ['B', 'serieux', 'Le terrain vide. C’est le seul moment où il est à moi.'], ['A', 'sourire', 'Je peux le regarder avec toi ?'], ['B', 'ego', 'Regarde-le bien. Demain, je le remplis de mes buts.']] },
  { l: [['A', 'choc', 'Il a fait cent jongles sans le faire tomber !'], ['B', 'neutre', 'Cent un. J’ai compté.'], ['A', 'serieux', 'Tu comptes les jongles des autres ?'], ['B', 'ego', 'Je compte tout ce que je dois battre.']] },
  { l: [['A', 'serieux', 'Tu as déjà pleuré après un match ?'], ['B', 'neutre', 'Une fois. Une finale perdue, quand j’avais douze ans.'], ['A', 'triste', 'Et depuis ?'], ['B', 'ego', 'Depuis, ce sont les autres qui pleurent.']] },
  { l: [['A', 'neutre', 'Qu’est-ce que tu feras en premier, en rentrant chez toi ?'], ['B', 'sourire', 'Manger une pizza. Une vraie.'], ['A', 'serieux', 'Et après ?'], ['B', 'ego', 'Après, je reviens. Je ne rentre pas pour rester.']] },
  { l: [['A', 'sourire', 'Le cuisinier m’a donné du rab de frites.'], ['B', 'choc', 'Pourquoi à toi ?'], ['A', 'ego', 'Je lui ai dit que je serais le premier du Tableau.'], ['B', 'serieux', 'Il t’a cru ?'], ['A', 'sourire', 'Il a dit : « Tout le monde me dit ça. » Mais il m’a donné les frites.']] },
  { l: [['A', 'serieux', 'Tu n’as jamais peur de te blesser ?'], ['B', 'neutre', 'J’ai peur de ne pas oser. Se blesser, ça guérit.'], ['A', 'sourire', 'Et ne pas oser ?'], ['B', 'ego', 'Ça, on le regrette toute sa vie.']] },
  { l: [['A', 'neutre', 'La marée est haute. On est enfermés jusqu’à demain matin.'], ['B', 'sourire', 'Enfermés avec un terrain et des ballons.'], ['A', 'ego', 'Alors ce n’est pas une prison. C’est un cadeau.']] },
  { l: [['A', 'serieux', 'Pourquoi tu t’entraînes avec un poids à la cheville ?'], ['B', 'neutre', 'Pour que le match me paraisse léger.'], ['A', 'sourire', 'Et si tu oubliais de l’enlever ?'], ['B', 'triste', 'C’est arrivé une fois. J’ai perdu un sprint contre un gardien.']] },
  { lieu: 'refectoire', l: [['A', 'neutre', 'Encore du poisson.'], ['B', 'sourire', 'On vit sur un rocher au milieu de la mer. Tu t’attendais à quoi ?'], ['A', 'triste', 'À une pizza. Un jour, une pizza.'], ['B', 'ego', 'Le jour où tu seras premier, demande une pizza. Ils ne pourront pas refuser.']] },
  { lieu: 'refectoire', l: [['A', 'serieux', 'Ne t’assois pas là. C’est la table de ceux du haut du Tableau.'], ['B', 'neutre', 'C’est écrit où ?'], ['A', 'sourire', 'Nulle part. Mais tout le monde le sait.'], ['B', 'ego', 'Alors je m’assois. Dans une semaine, ce sera vrai.']] },
  { lieu: 'dortoir', l: [['A', 'neutre', 'Quelqu’un parle en dormant.'], ['B', 'sourire', 'Qu’est-ce qu’il dit ?'], ['A', 'serieux', '« Passe-moi le ballon. » Depuis une heure.'], ['B', 'ego', 'Même en dormant, personne ne lui passe. Ça, c’est le Fort.']] },
  { lieu: 'dortoir', l: [['A', 'serieux', 'Tu as entendu ? Les vagues contre le mur.'], ['B', 'neutre', 'Je les entends toutes les nuits.'], ['A', 'sourire', 'On dirait des applaudissements.'], ['B', 'ego', 'Alors dors. Demain, il faudra les mériter.']] },
  { lieu: 'chaussee', l: [['A', 'neutre', 'Il y a des coquillages partout sur la chaussée.'], ['B', 'sourire', 'Et des crabes. Fais attention aux appuis.'], ['A', 'choc', 'Un crabe m’a pincé le lacet !'], ['B', 'ego', 'Même les crabes défendent mieux que la moitié du Fort.']] },
  { lieu: 'tableau', l: [['A', 'choc', 'Tu as vu qui est juste devant moi ?'], ['B', 'neutre', 'Celui que tu as battu ce matin.'], ['A', 'serieux', 'Alors pourquoi il est devant ?'], ['B', 'sourire', 'Parce que le Tableau compte tout. Pas seulement ce matin.']] },
  { lieu: 'vestiaire', l: [['A', 'neutre', 'Il manque une chaussette.'], ['B', 'sourire', 'Il en manque toujours une. Le Fort mange les chaussettes.'], ['A', 'serieux', 'Je joue avec une seule, alors.'], ['B', 'ego', 'C’est peut-être ça, le secret des meilleurs.']] },
  { lieu: 'cour', l: [['A', 'serieux', 'Tire sur la barre. Dix fois de suite.'], ['B', 'neutre', 'Pourquoi la barre ?'], ['A', 'ego', 'Celui qui touche la barre quand il veut met le ballon où il veut.'], ['', '', 'Il la toucha deux fois sur dix.'], ['B', 'sourire', 'Demain, trois.']] },
  { lieu: 'cour', l: [['A', 'neutre', 'Le vent a emporté le ballon par-dessus le rempart.'], ['B', 'choc', 'Dans la mer ?'], ['A', 'sourire', 'Il revient avec la marée. Dans deux jours, peut-être.'], ['B', 'ego', 'D’ici là, je frappe moins haut.']] },
  { tournoi: true, l: [['A', 'neutre', 'Ils ont un cuisinier rien que pour leur équipe.'], ['B', 'sourire', 'Nous, on a un cuisinier pour quatre-vingt-dix-neuf. Et il est de mauvaise humeur.'], ['A', 'ego', 'Ça nous a rendus plus durs. Eux, ça les a rendus lents.']] },
  { tournoi: true, lieu: 'plage', l: [['A', 'serieux', 'Dans le sable, chaque sprint coûte le double.'], ['B', 'neutre', 'Alors sur l’herbe, on volera.'], ['A', 'sourire', 'C’est le seul avantage du sable.']] },
  // — Pendant le tournoi du film —
  { tournoi: true, lieu: 'hotel', l: [['A', 'choc', 'Il y a une baignoire. Une vraie.'], ['B', 'sourire', 'Et un lit qui ne grince pas. Je ne vais jamais dormir.'], ['C', 'serieux', 'Dormez. Les autres équipes, elles, ont l’habitude du confort.'], ['A', 'ego', 'Nous, on a l’habitude de la marée. C’est plus utile.']] },
  { tournoi: true, lieu: 'hotel', l: [['A', 'serieux', 'Ils nous prennent pour des touristes.'], ['B', 'neutre', 'Tant mieux. Qu’ils continuent jusqu’au coup d’envoi.'], ['A', 'sourire', 'Et après, on leur montre le Fort.']] },
  { tournoi: true, lieu: 'hotel', l: [['A', 'neutre', 'Il y a dix sortes de pain.'], ['B', 'sourire', 'Au Fort, il y en avait une. Et elle était dure.'], ['C', 'serieux', 'Ne mangez pas trop. On joue dans trois heures.'], ['A', 'triste', 'Trois heures… Je prends juste un dessert, alors.']] },
  { tournoi: true, lieu: 'plage', l: [['A', 'sourire', 'Ici, la marée ne nous enferme pas.'], ['B', 'serieux', 'Non. Ici, c’est le tournoi qui nous enferme.'], ['A', 'ego', 'Alors on sort par la grande porte. Par la finale.']] },
  { tournoi: true, lieu: 'plage', l: [['A', 'crie', 'Accélérez ! Qu’ils nous voient passer !'], ['B', 'sourire', 'On n’est pas venus courir plus vite qu’eux. On est venus marquer plus qu’eux.'], ['A', 'ego', 'Les deux. Pourquoi choisir ?']] },
  { tournoi: true, l: [['A', 'serieux', 'Le Fort me manque. C’est bizarre ?'], ['B', 'sourire', 'Le Fort te manque, ou le Tableau ?'], ['A', 'ego', 'Le Tableau. Ici, personne ne me dit si je suis devant toi.']] },
  { tournoi: true, l: [['A', 'neutre', 'Tu as vu leurs maillots ? Neufs. Avec leurs noms dans le dos.'], ['B', 'serieux', 'Les nôtres ont des trous et du sel.'], ['A', 'ego', 'Les nôtres ont gagné contre la mer. Les leurs, contre personne.']] },
  { tournoi: true, l: [['A', 'serieux', 'Ce soir, on est une équipe. C’est bizarre.'], ['B', 'neutre', 'Pour quatre-vingt-dix minutes.'], ['A', 'sourire', 'Et après ?'], ['B', 'ego', 'Après, on redevient rivaux. Mais d’abord, on gagne.']] },
  { tournoi: true, l: [['A', 'neutre', 'Il y a des caméras partout dans le hall.'], ['B', 'serieux', 'Ne leur parle pas. Montre-leur.'], ['A', 'ego', 'Je leur montrerai sur le terrain. Ça passe mieux à la télé.']] },
];

/** Les présentations d'exercice (narrateur). */
export const EXERCICES = {
  duel: ['Exercice : un contre un, en trois manches. Le perdant range le matériel.', 'Le Cercle. Un contre un, trois manches. Pas d’arbitre.', 'Un contre un. Celui qui gagne deux manches choisit sa place demain.'],
  frappes: ['Concours de frappes. Trois tirs chacun, un gardien, aucune excuse.', 'Exercice de frappe : trois ballons chacun. Le Tableau compte tout.', 'Frappes. Trois ballons chacun. Le gardien a promis de tout arrêter.'],
  penaltys: ['Tirs au but. Trois chacun. Comme en fin de match, sans le public.', 'Séance de tirs au but. Le Fort aime les duels qui se jouent à onze mètres.', 'Tirs au but. Le perdant fait le tour du Fort en courant.'],
  deux: ['Deux contre un, avec gardien. Trois attaques. Le défenseur compte ses ballons.', 'Exercice : deux attaquants, un défenseur, un gardien. Trois attaques.'],
  volees: ['Centres et volées. Un centreur, deux attaquants qui se battent pour le même ballon.', 'Exercice : le ballon vient de l’aile. Celui qui le touche le premier frappe.'],
  toro: ['Le toro : des passeurs autour, un au milieu. Celui qui perd le ballon prend sa place.', 'Toro. Un joueur au milieu, et un ballon qu’il ne doit jamais toucher.'],
};

/** Les réactions d'après exercice. */
export const FIN_EXERCICE = {
  gagne: ['Note-le quelque part.', 'Demain, je recommence. Et je gagne encore.', 'Range les cônes. Les petits, aussi.', 'C’était serré. Pour toi.', 'Tu veux une revanche ? Je dis non.'],
  perd: ['Revanche demain. Même heure.', 'Je t’ai laissé gagner. Pour voir.', '… Je range le matériel.', 'Tu ne gagneras pas deux fois.', 'Encore une manche. Juste une.'],
  nul: ['Égalité. Personne ne range rien.', 'On recommence demain. Jusqu’à ce qu’il y en ait un.'],
};

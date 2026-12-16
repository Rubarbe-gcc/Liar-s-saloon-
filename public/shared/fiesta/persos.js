/**
 * FIESTA — la galerie des personnages (tous inventés). Chacun est rattaché à
 * son avatar (l'emoji qui sert d'identité partout dans la partie et en ligne)
 * et a son nom, sa couleur de corps, son ventre, son accessoire et sa devise.
 *
 * Accessoires dessinés en 3D (games/fiesta/js/jeux/scene3d.js, `personnage`) :
 * echarpe, bandeau, paille, lunettes, cape, karate, noeud, casquette,
 * couronne, casque, bulle, melon, ailes, jetpack, sac, bonnet, ruban.
 */
export const PERSOS = [
  { av: '🦊', nom: 'Filou', corps: '#ff8a3d', ventre: '#fff3e0', acc: 'echarpe', accC: '#e8364f', devise: 'Toujours un tour d’avance.' },
  { av: '🐼', nom: 'Bambou', corps: '#f4f4f4', ventre: '#2b2b2b', acc: 'bandeau', accC: '#3ecf6e', devise: 'Calme… puis tornade.' },
  { av: '🐸', nom: 'Crapouille', corps: '#4fc04a', ventre: '#e9f7c8', acc: 'paille', accC: '#f2d27a', devise: 'Un bond, une étoile.' },
  { av: '🐙', nom: 'Ventouse', corps: '#e85aa8', ventre: '#ffd3ea', acc: 'lunettes', accC: '#3fa9ff', devise: 'Huit bras pour tout prendre.' },
  { av: '🦄', nom: 'Paillette', corps: '#f6f0ff', ventre: '#ffd6f2', acc: 'cape', accC: '#9a5cff', devise: 'Ça brille, donc c’est à moi.' },
  { av: '🐯', nom: 'Rayure', corps: '#ff9e2c', ventre: '#fff1d6', acc: 'karate', accC: '#ffffff', devise: 'Jamais deux sans trois.' },
  { av: '🐧', nom: 'Glaçon', corps: '#26324a', ventre: '#ffffff', acc: 'noeud', accC: '#e8364f', devise: 'Classe, même sur la glace.' },
  { av: '🐵', nom: 'Banjo', corps: '#a8683a', ventre: '#f3d2a8', acc: 'casquette', accC: '#3fa9ff', devise: 'On rigole, et on gagne.' },
  { av: '🦁', nom: 'Crinière', corps: '#f2b33d', ventre: '#fff0c8', acc: 'couronne', accC: '#ffd23f', devise: 'Le plateau, c’est mon royaume.' },
  { av: '🐨', nom: 'Doudou', corps: '#9aa3ad', ventre: '#eef0f2', acc: 'casque', accC: '#ff4d6d', devise: 'Doucement, mais sûrement.' },
  { av: '🐷', nom: 'Truffe', corps: '#ff9fb8', ventre: '#ffe1ea', acc: 'melon', accC: '#2b2b2b', devise: 'Les pièces, ça se renifle.' },
  { av: '🐲', nom: 'Braise', corps: '#3fbf7a', ventre: '#f7e08a', acc: 'ailes', accC: '#2f8f5a', devise: 'Chaud devant !' },
  { av: '🤖', nom: 'Boulon', corps: '#9fb6c8', ventre: '#d6e6f2', acc: 'jetpack', accC: '#ff7a2c', devise: 'Calcul terminé : victoire.' },
  { av: '👽', nom: 'Zibou', corps: '#7be37a', ventre: '#d8ffd2', acc: 'bulle', accC: '#b7f0ff', devise: 'Je viens en paix. Et pour l’étoile.' },
  { av: '🦖', nom: 'Croc', corps: '#5fae3a', ventre: '#f2e6a8', acc: 'sac', accC: '#c8813a', devise: 'Petit bras, grand cœur.' },
  { av: '🐝', nom: 'Miellette', corps: '#ffd23f', ventre: '#2b2b2b', acc: 'ailes', accC: '#dff4ff', devise: 'Butiner, c’est gagner.' },
  { av: '🐰', nom: 'Carotte', corps: '#f6f2ee', ventre: '#ffd6e0', acc: 'ruban', accC: '#ff7a2c', devise: 'Plus vite que le dé !' },
  { av: '🦉', nom: 'Plume', corps: '#8a6a4a', ventre: '#efdcc0', acc: 'lunettes', accC: '#ffd23f', devise: 'J’avais tout prévu.' },
  { av: '🐻', nom: 'Grizzou', corps: '#8a5a32', ventre: '#d9b48a', acc: 'bonnet', accC: '#3fa9ff', devise: 'Un câlin, et je file.' },
  { av: '🐱', nom: 'Moustache', corps: '#f2a65a', ventre: '#fff4e4', acc: 'noeud', accC: '#9a5cff', devise: 'Neuf vies, une victoire.' },
];

const PAR_AV = new Map(PERSOS.map((x) => [x.av, x]));

/** Le personnage d'un avatar ; un avatar inconnu (bots en ligne…) en reçoit un tiré de son emoji. */
export function persoDe(av, couleur = '#ffffff') {
  const p = PAR_AV.get(av);
  if (p) return p;
  return { av, nom: '', corps: couleur, ventre: '#ffffff', acc: null, accC: '#ffffff', devise: '' };
}

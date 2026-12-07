/**
 * SCEAU — les arènes : leur nom et la place des obstacles (piliers, stèles, caisses).
 *
 * Déterministe : des coordonnées fixes, symétriques (x → −x et y → −y), pour
 * qu'aucun des deux côtés ne soit avantagé. Les joueurs partent en (0, ±7) ;
 * le cercle fait 15 m (ARENE.duel). L'affichage (ciel, sol, décor lointain) est
 * dans games/sceau/js/arenes3d.js.
 */

const sym = (k, x, y) => {
  const l = [[k, x, y]];
  if (x) l.push([k, -x, y]);
  if (y) l.push([k, x, -y]);
  if (x && y) l.push([k, -x, -y]);
  return l;
};
const hex = (k, r, tourne = false) => [[0, 1], [0.866, 0.5], [0.866, -0.5], [0, -1], [-0.866, -0.5], [-0.866, 0.5]].map(([a, b]) => tourne ? [k, b * r, a * r] : [k, a * r, b * r]);

/** id → { nom, lieu (une ligne), decor : [genre, x, y][] } (le genre : pilier, stele, caisse). */
export const ARENES = {
  cirque: { nom: 'Le Cirque des Pierres', lieu: 'Six piliers runiques sous un ciel de nuit.', decor: hex('pilier', 9) },
  bambous: { nom: 'La Bambouseraie', lieu: 'Des touffes de bambous dans la brume du matin.', decor: [...sym('pilier', 5.5, 3), ...sym('pilier', 10, 0)] },
  caldeira: { nom: 'La Caldeira', lieu: 'Un cratère de basalte au milieu d’un lac de lave.', decor: [...sym('pilier', 7, 0), ...sym('stele', 4.5, 10)] },
  glacier: { nom: 'Le Glacier Bleu', lieu: 'Quatre flèches de glace sur la neige.', decor: sym('pilier', 6, 6) },
  dunes: { nom: 'Les Ruines Ensablées', lieu: 'Des colonnes brisées et des stèles dans le sable.', decor: [...sym('stele', 9, 0), ...sym('pilier', 5, 8.5)] },
  lanternes: { nom: 'Le Sanctuaire des Lanternes', lieu: 'Six lanternes de pierre, des lanternes qui montent au ciel.', decor: hex('stele', 10) },
  lucioles: { nom: 'La Forêt des Lucioles', lieu: 'Des troncs immenses et des lucioles dans la nuit.', decor: [...sym('pilier', 3.5, 0), ...sym('pilier', 9, 5)] },
  nuages: { nom: 'L’Île des Nuages', lieu: 'Une île posée sur la mer de nuages, presque sans abri.', decor: sym('stele', 8, 0) },
  abysses: { nom: 'Le Récif des Abysses', lieu: 'Des coraux géants au fond de la mer.', decor: hex('pilier', 7.5, true) },
  toits: { nom: 'Les Toits de la Cité', lieu: 'Des caisses et des cheminées sur les toits, la nuit.', decor: [...sym('caisse', 4.5, 4), ...sym('caisse', 5.4, 4.6), ...sym('pilier', 10.5, 0)] },
};
export const ARENES_IDS = Object.keys(ARENES);
/** Une arène qui existe, sinon le Cirque. */
export const areneValide = (id) => (ARENES[id] ? id : 'cirque');

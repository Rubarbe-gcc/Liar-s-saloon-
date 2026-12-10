/**
 * VESTIAIRE — les raccords entre le vrai jeu (le moteur du foot de PLEIN STADE) et les actions mises en scène (chore.js),
 * pour que les matchs se suivent comme dans un anime :
 *  - le moteur joue sans but (m.sansBut : le gardien ou le poteau s'interpose, on le voit) ;
 *  - le vrai jeu ne s'arrête pas au milieu d'une occasion : après sa durée, il attend un moment calme
 *    (pas de tir en vol, un joueur au ballon), et si possible que l'équipe de l'action suivante ait le ballon ;
 *  - après une action, le vrai jeu repart d'où elle s'est arrêtée (raccorder) : mêmes places, le ballon à celui qui l'a
 *    (le gardien qui vient d'arrêter, le défenseur qui l'a pris…), un engagement après un but.
 */
import { placerEngagement } from '../foot/match.js';

/** Au plus tant de secondes de jeu en plus, à attendre le bon moment. */
export const DEPASSE = 10;

/** Le vrai jeu peut-il s'arrêter là ? t : secondes jouées ; equipe : celle qui attaque dans l'action suivante (-1 : peu importe). */
export function jeuFini(m, t, secondes, equipe = -1) {
  if (t < secondes) return false;
  if (t >= secondes + DEPASSE) return true;
  if (m.phase !== 'jeu') return false;
  const b = m.ballon;
  if (b.tir || b.porteur < 0) return false;
  const p = m.joueurs[b.porteur];
  return equipe < 0 || (p.e === equipe && p.i > 0);
}

/** Le moteur reprend où l'action s'est arrêtée : v = la vue de la fin de l'action (repère du moteur), suite = chore.suite. */
export function raccorder(m, v, suite) {
  if (suite && suite.engagement !== undefined) {
    m.engage = suite.engagement;
    placerEngagement(m);
    return;
  }
  m.joueurs.forEach((p, k) => {
    const q = v.joueurs[k];
    const n = Math.hypot(q.dx || 0, q.dy || 0) || 1;
    Object.assign(p, {
      x: q.x, y: q.y, vx: 0, vy: 0, dx: (q.dx || m.equipes[p.e].sens) / n, dy: (q.dy || 0) / n,
      etat: 'normal', t: 0, charge: 0, frappe: 0, volee: 0, geste: 0, gesteType: 0, verrou: 0, recu: 20, dec: 10, surpris: 0,
    });
  });
  const b = m.ballon, k = suite?.porteur ?? -1;
  Object.assign(b, { vx: 0, vy: 0, vz: 0, z: 0, passeur: -1, cible: -1, tireur: -1, tir: null, dansBut: false, guide: false, arc: 0 });
  if (k >= 0) {
    const p = m.joueurs[k];
    Object.assign(b, { x: p.x + p.dx * 0.45, y: p.y + p.dy * 0.45, porteur: k, dernier: k });
    // Le gardien garde le ballon dans les mains un instant, puis relance.
    if (p.i === 0) { p.etat = 'tient'; p.dec = 45; }
  } else Object.assign(b, { x: v.ballon.x, y: v.ballon.y, porteur: -1 });
  m.phase = 'jeu';
}

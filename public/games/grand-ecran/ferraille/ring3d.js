/**
 * FERRAILLE — le ring en 3D : le rendu de la boxe (CROCHET) avec les robots, piloté par shared/ferraille/ring.js.
 * creerArene(hote, scene, graine) → { entrer(plan), pas(dt) → événements, rattraper(plans), detruire() } ou null (pas de WebGL).
 * La caméra suit le plan : de côté comme à la télé, au ras du tapis sur un coup au ralenti ou une chute, en haut pour la cloche,
 * au centre du ring pour le verdict (l'arbitre lève le bras du vainqueur).
 */

import { creerRendu, HAUT } from '../../plein-stade/boxe/js/trois/rendu3d.js';
import { BOXEUR } from '../../../shared/boxe/boxeurs.js';
import { creerRing, vueRing } from '../../../shared/ferraille/ring.js';

const vueFixe = (x) => ({ x, y: 0, vx: 0, vy: 0, dx: x < 0 ? 1 : -1, dy: 0, coup: null, garde: null, esquive: 0, sonne: 0, etourdi: false, sol: false });

export function creerArene(hote, sc, graine) {
  const R = creerRing(sc.combat, graine, { entrainement: !!sc.entrainement });
  const rendu = creerRendu(hote, { boxeurs: R.ids.map((id) => BOXEUR[id]) });
  if (!rendu) return null;
  let plan = null, t = 0, annonceV = -1;
  const A = {
    R,
    /** Les plans déjà passés de la scène, joués sans image (pour reprendre au milieu d'un combat). */
    rattraper(plans) { for (const p of plans) { R.entrer(p); R.avancer(p.d); } },
    entrer(p) {
      plan = p; t = 0;
      R.entrer(p);
      rendu.camera('tele', true);
      if (p.k === 'issue') { annonceV = R.m.vainqueur ?? 0; rendu.annonce({ x: 0, y: 0, leve: -1 }); } else rendu.annonce(null);
    },
    pas(dt) {
      t += dt;
      const evs = R.avancer(dt);
      const m = R.m;
      let v = vueRing(m);
      const [a, b] = m.boxeurs;
      if (plan?.k === 'issue') {
        // Le verdict : les deux au centre, l'arbitre entre eux ; au bout d'1,6 s, le bras levé.
        v = { phase: 'fin', boxeurs: [vueFixe(-0.78), vueFixe(0.78)], humeurs: t > 1.6 ? [0, 1].map((e) => (e === annonceV ? 'annonce' : 'decu')) : ['annonce', 'annonce'] };
        if (t > 1.6 && t - dt <= 1.6) { rendu.annonce({ leve: annonceV }); rendu.flash(); }
        rendu.cadrer(t < 1.6 ? [0.2, -4.6 + t * 0.2, 1.9] : [0.5, -3.6, 1.7], [0, 0, 1.6], t < 0.05);
      } else if (plan && (plan.k === 'round' || plan.k === 'cloche' || plan.k === 'etabli')) {
        const ang = 0.6 + t * 0.12;
        rendu.cadrer([Math.sin(ang) * 7.5, -Math.cos(ang) * 7.5, 4.2 - t * 0.3], [0, 0, 1.1], t < 0.05);
      } else if (plan?.k === 'tapis' && m.phase === 'compte') {
        // Au ras du tapis, sur celui qui est tombé.
        const d = m.boxeurs[m.auTapis];
        rendu.cadrer([d.x + 1.6, d.y - 1.5, HAUT + 0.55], [d.x, d.y, HAUT + 0.3], false);
      } else if (plan?.k === 'coup' && plan.ralenti) {
        // Le coup au ralenti : de côté, près, un peu en contre-plongée.
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, px = -(b.y - a.y), py = b.x - a.x, l = Math.hypot(px, py) || 1;
        rendu.cadrer([mx + (px / l) * 3.8, my + (py / l) * 3.8, HAUT + 1.35], [mx, my, HAUT + 1.45], t < 0.05);
      } else rendu.camera('tele');
      rendu.evenements(evs, v);
      rendu.afficher(v, dt);
      return evs;
    },
    detruire() { rendu.detruire(); },
  };
  return A;
}

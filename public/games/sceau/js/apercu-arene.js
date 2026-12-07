/**
 * SCEAU — l'aperçu de l'arène sur l'écran de choix : l'arène en vrai (la même scène
 * que le combat), avec les deux sorciers en garde, vue par une caméra qui tourne.
 * « Au hasard » fait défiler les arènes. creerApercuArene(hote) → { montrer(id, sorciers), arreter() }.
 * Ne dessine que quand l'hôte est visible.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { creerCombat } from '../../../shared/sceau/combat.js';
import { ARENES, ARENES_IDS } from '../../../shared/sceau/arenes.js';
import { creerScene } from './scene3d.js';

export function creerApercuArene(hote) {
  let scene = null, m = null, cle = '', hasard = false, t = 0, tHasard = 0, iHasard = 0, avant = performance.now(), boucleId = 0, sorciers = ['ysolde', 'corentin'];

  // La caméra tourne lentement autour de l'arène, un peu au-dessus du rebord.
  const regie = (mm, temps, P, Rar) => {
    const a = t * 0.16 + 0.6;
    const r = Rar * 1.05;
    return { voulu: new THREE.Vector3(Math.cos(a) * r, 4.2 + Math.sin(t * 0.3) * 0.8, Math.sin(a) * r), vise: new THREE.Vector3(0, 1.4, 0), fov: 52, vif: true };
  };

  function construire(id) {
    if (scene) { scene.detruire(); scene = null; }
    const lab = hote.querySelector('.arene-nom');
    if (lab && ARENES[id]) lab.textContent = (hasard ? '🎲 Au hasard · ' : '') + ARENES[id].nom;
    try {
      m = creerCombat({ mode: 'duel', sorciers, controles: ['ia', 'ia'], arene: id, graine: 1 });
      m.phase = 'combat';
      scene = creerScene(hote, m, { qualite: 'moyenne', regie });
      scene.redimensionner();
    } catch (err) { console.warn(err); scene = null; }
  }

  function montrer(id, ids) {
    if (ids) sorciers = ids;
    hasard = !ARENES[id];
    const voulu = hasard ? ARENES_IDS[iHasard % ARENES_IDS.length] : id;
    const k = voulu + '|' + sorciers.join(',');
    if (k !== cle) { cle = k; construire(voulu); }
    if (!boucleId) boucleId = requestAnimationFrame(boucle);
  }

  function boucle(now) {
    boucleId = requestAnimationFrame(boucle);
    const dt = Math.min(0.05, (now - avant) / 1000);
    avant = now;
    if (!scene || document.hidden || !hote.offsetParent) return;
    t += dt;
    if (hasard && (tHasard += dt) > 3.2) {
      tHasard = 0; iHasard += 1;
      const id = ARENES_IDS[iHasard % ARENES_IDS.length];
      cle = id + '|' + sorciers.join(',');
      construire(id);
      return;
    }
    if (hote.clientWidth && +hote.dataset.w !== hote.clientWidth) { hote.dataset.w = hote.clientWidth; scene.redimensionner(); }
    scene.maj(m, dt, null);
  }

  function arreter() {
    cancelAnimationFrame(boucleId);
    boucleId = 0;
    if (scene) { scene.detruire(); scene = null; }
    cle = '';
  }

  return { montrer, arreter };
}

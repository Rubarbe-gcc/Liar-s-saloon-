/**
 * Le Fantôme (3D, 1 contre tous) : un cache-cache dans le manoir hanté, vu
 * en coupe comme une maison de poupée (deux étages de pièces).
 *
 * Une action à la fois (la partie mène les manches, voir
 * shared/fiesta/cachecache.js) :
 *   un joueur caché choisit sa pièce parmi celles qui restent ouvertes ;
 *   le fantôme regarde les ombres courir de pièce en pièce, jusqu'à la
 *   coupure de courant, puis ouvre une porte.
 * À l'entraînement, le module joue tout le cache-cache contre l'ordinateur.
 */
import { el, attendre, son } from './outils.js';
import * as CC from '../../../../shared/fiesta/cachecache.js';
import { scene3d, matiere, texteEmoji, panneau, toucher, bandeau, recul, THREE } from './scene3d.js';

const CHOIX_MS = 10000;
const PAS_OMBRE = 650;
const TEINTES = [0x8a6ab8, 0xc89060, 0x6a8ab8, 0x6ab8a8, 0xb8a86a, 0x8a4a4a];
const L = 3.2, H = 2.6;   // une pièce (m)

/** Le moment où une porte s'ouvre : qui s'y cachait ? (aussi utilisé par main.js) */
export function revelationHtml(rev, joueurs) {
  const [g, nom] = CC.PIECES[rev.piece];
  const pris = rev.trouves.map((i) => joueurs[i]).filter(Boolean);
  return `<div class="porte-ouverte"><span class="g">${g}</span><b>${nom}</b>
    <div class="dedans">${pris.length ? pris.map((j) => `<span class="pris">${j.avatar}</span>`).join('') : '<span class="vide">💨</span>'}</div></div>
    <p class="verdict-porte">${pris.length ? `😱 ${pris.map((j) => j.nom).join(' et ')} ${pris.length > 1 ? 'sont attrapés' : 'est attrapé'} !` : 'Personne ! La pièce est condamnée.'}</p>`;
}

export function demarrer(zone, { fin, ctx, joueurs, etat = null }) {
  let vivant = true, coupe = false;
  const S = scene3d(zone, { fond: 0x1a1236, sol: 0x2a3a2a });
  const { scene, camera } = S;
  scene.fog = new THREE.Fog(0x1a1236, 20, 50);
  const lune = new THREE.Mesh(new THREE.CircleGeometry(2, 32), new THREE.MeshBasicMaterial({ color: 0xfff6c8 }));
  lune.position.set(9, 11, -12);
  scene.add(lune);
  const ambiance = new THREE.AmbientLight(0x8a7aff, 0.6);
  scene.add(ambiance);
  // Le manoir : toit pointu, pièces en coupe (créées à la première action).
  const manoir = new THREE.Group();
  scene.add(manoir);
  const toit = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3, 4), matiere(0x3a2a4a));
  toit.rotation.y = Math.PI / 4;
  toit.scale.z = 0.4;
  toit.position.set(0, 2 * H + 1.5, -0.8);
  manoir.add(toit);
  const pieces = [];
  let cols = 3;
  const construire = (n) => {
    cols = Math.ceil(n / 2);
    for (let k = 0; k < n; k++) {
      const g = new THREE.Group();
      const col = k % cols, rang = Math.floor(k / cols);
      const fond = new THREE.Mesh(new THREE.BoxGeometry(L - 0.1, H - 0.1, 0.1), new THREE.MeshStandardMaterial({ color: TEINTES[k], roughness: 0.9 }));
      fond.position.set(0, H / 2, -1.4);
      const sol = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 1.6), matiere(0x6b4a2a));
      sol.position.set(0, 0.06, -0.7);
      const cote = new THREE.Mesh(new THREE.BoxGeometry(0.1, H, 1.6), matiere(0x4a3a5a));
      cote.position.set(L / 2, H / 2, -0.7);
      const signe = panneau(`${CC.PIECES[k][0]} ${CC.PIECES[k][1]}`, { l: 2.2, h: 0.45, fond: 'rgba(0,0,0,.55)' });
      signe.position.set(0, H - 0.35, -0.5);
      // Les planches clouées d'une pièce condamnée.
      const planches = new THREE.Group();
      for (const a of [0.5, -0.5]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(L * 1.05, 0.25, 0.08), matiere(0x8a6a3a));
        p.rotation.z = a; p.position.set(0, H / 2, 0.05);
        planches.add(p);
      }
      planches.visible = false;
      const lampe = new THREE.PointLight(0xffd28a, 6, 4);
      lampe.position.set(0, H - 0.4, -0.4);
      // Un cadre invisible pour toucher la pièce.
      const cadre = new THREE.Mesh(new THREE.PlaneGeometry(L, H), new THREE.MeshBasicMaterial({ visible: false }));
      cadre.position.set(0, H / 2, 0.1);
      const marque = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteEmoji('👻'), transparent: true }));
      marque.scale.set(1.1, 1.1, 1);
      marque.position.set(0, 0.9, -0.5);
      marque.visible = false;
      g.add(fond, sol, cote, signe, planches, lampe, cadre, marque);
      g.position.set((col - (cols - 1) / 2) * L, rang * H, 0);
      g.k = k; g.planches = planches; g.lampe = lampe; g.marque = marque; g.fond = fond;
      manoir.add(g);
      pieces.push(g);
    }
    toit.position.y = Math.ceil(n / cols) * H + 1.4;
    toit.scale.x = (cols * L + 1) / 9.3;
  };

  const info = bandeau(zone, '');
  const hud = el('div', 'mj-3d-hud', '<div class="manoir-bas" style="margin-top:auto;width:min(94%,460px)"><div class="stade-temps"><i></i></div><div class="manoir-pris"></div></div>');
  zone.appendChild(hud);
  const barre = hud.querySelector('.stade-temps i');
  const prisEl = hud.querySelector('.manoir-pris');
  const revele = el('div', 'mj-3d-hud mj-question', '');
  revele.style.display = 'none';
  zone.appendChild(revele);
  let noir = 0;
  const ombres = [];
  let touche = null;   // le choix en cours : (k) => …

  const dessiner = (st) => {
    if (!pieces.length) construire(st.pieces);
    for (const p of pieces) {
      const ouverte = st.ouvertes.includes(p.k);
      p.planches.visible = !ouverte;
      p.fond.material.color.setHex(ouverte ? TEINTES[p.k] : 0x333344);
      p.lampe.visible = ouverte;
      p.marque.visible = false;
    }
    const pris = st.cacheurs.filter((i) => !st.libres.includes(i)).map((i) => joueurs[i]?.avatar || '🙈');
    prisEl.textContent = pris.length ? `Attrapés : ${pris.join(' ')}` : '';
  };
  const arret = toucher(S, pieces, (g) => { if (g && touche) touche(g.k); });

  const choisir = (st) => new Promise((ok) => {
    barre.style.transition = 'none';
    barre.style.width = '100%';
    void barre.offsetWidth;
    barre.style.transition = `width ${CHOIX_MS}ms linear`;
    barre.style.width = '0%';
    let fait = false;
    const finir = (k) => {
      if (fait) return;
      fait = true;
      touche = null;
      clearTimeout(t);
      barre.style.width = getComputedStyle(barre).width;
      barre.style.transition = 'none';
      ok(k);
    };
    touche = (k) => { if (st.ouvertes.includes(k)) finir(k); };
    const t = setTimeout(() => finir(CC.cachetteAuHasard(st, Math.random)), CHOIX_MS);
  });
  /** Le centre d'une pièce, dans la scène. */
  const centre = (k) => pieces[k].position.clone().add(new THREE.Vector3(0, 0.75, -0.6));
  /** Les ombres courent de pièce en pièce, puis le courant saute. */
  const montrerOmbres = async (st) => {
    const chemins = Object.values(st.chemins || {});
    for (const o of ombres) manoir.remove(o);
    ombres.length = 0;
    chemins.forEach((_, k) => {
      const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 6, 10), new THREE.MeshBasicMaterial({ color: 0x0a0612, transparent: true, opacity: 0.85 }));
      o.position.set(-1.5 + k, 0.65, 1.2);
      o.vise = o.position.clone();
      manoir.add(o); ombres.push(o);
    });
    info.ecrire('👀 Les joueurs se cachent… regardez bien les ombres !');
    await attendre(400);
    for (let pas = 0; pas < 3 && vivant; pas++) {
      ombres.forEach((o, k) => {
        o.vise = centre(chemins[k][pas]).add(new THREE.Vector3((k - (ombres.length - 1) / 2) * 0.45, 0, 0));
      });
      son.pas();
      await attendre(PAS_OMBRE);
    }
    if (!vivant) return;
    noir = 1;
    info.ecrire('💡 Coupure de courant !');
    son.mauvais();
    await attendre(900);
    for (const o of ombres) manoir.remove(o);
    ombres.length = 0;
    noir = 0;
  };
  const agir = async (st, role) => {
    revele.style.display = 'none';
    dessiner(st);
    if (role === 'solo') {
      await montrerOmbres(st);
      if (!vivant) return null;
      info.ecrire(`Manche ${st.manche}/${st.manches} — Ouvrez une porte ! 🚪`);
    } else info.ecrire(`Manche ${st.manche}/${st.manches} — Cachez-vous ! 🙈`);
    son.tic();
    const k = await choisir(st);
    if (!vivant) return null;
    pieces[k].marque.material.map = texteEmoji(role === 'solo' ? '👻' : '🙈');
    pieces[k].marque.visible = true;
    son.top();
    info.ecrire(role === 'solo' ? `Vous ouvrez : ${CC.PIECES[k][1]}…` : `Caché dans : ${CC.PIECES[k][1]}… chut !`);
    await attendre(700);
    return k;
  };

  S.boucle((dt, t) => {
    for (const o of ombres) o.position.lerp(o.vise, Math.min(1, dt * 6));
    const lum = noir ? 0.04 : 1;
    ambiance.intensity += (0.6 * lum - ambiance.intensity) * Math.min(1, dt * 10);
    for (const p of pieces) p.lampe.intensity = (noir ? 0 : 6) * (0.85 + Math.sin(t * 7 + p.k) * 0.15);
    for (const p of pieces) if (p.marque.visible) p.marque.position.y = 0.9 + Math.sin(t * 3) * 0.1;
    const rangs = Math.max(1, Math.ceil(pieces.length / cols));
    const d = recul(camera, (cols / 2) * L + 0.6, 7);
    camera.position.set(0, (rangs * H) / 2 + 1, d);
    camera.lookAt(0, (rangs * H) / 2 + 0.3, 0);
  });

  (async () => {
    await attendre(200);
    if (etat) {
      const k = await agir(etat, ctx?.role);
      if (vivant && k !== null) { vivant = false; if (!coupe) fin(k); }
      return;
    }
    // À l'entraînement : tout le cache-cache, contre l'ordinateur.
    const st = CC.nouveau(ctx.autres);
    const R = Math.random;
    while (vivant && st.etape !== 'fini') {
      if (ctx.role === 'autres' && st.libres.includes(0)) {
        const k = await agir(st, 'autres');
        if (!vivant) return;
        CC.cacher(st, 0, k);
      }
      for (const i of CC.reste(st)) CC.cacher(st, i, CC.cachetteAuHasard(st, R));
      CC.versRecherche(st, R);
      const porte = ctx.role === 'solo' ? await agir(st, 'solo') : CC.porteOrdi(st, 'normal', R);
      if (!vivant) return;
      CC.chercher(st, porte);
      revele.innerHTML = `<div class="question revele-inline">${revelationHtml(st.revelations.at(-1), joueurs)}</div>`;
      revele.style.display = '';
      info.ecrire('');
      son[st.revelations.at(-1).trouves.length ? 'boum' : 'tic']();
      await attendre(2200);
    }
    if (!vivant) return;
    vivant = false;
    if (coupe) return;
    const pris = CC.attrapes(st);
    const gagneFantome = pris >= CC.seuilFantome(st.cacheurs.length);
    if (ctx.role === 'solo') fin(pris, { texte: `${pris} attrapé${pris > 1 ? 's' : ''} sur ${st.cacheurs.length}`, gagne: gagneFantome });
    else fin(CC.manchesTenues(st, 0), { texte: gagneFantome ? 'Le fantôme a attrapé tout le monde' : 'Le fantôme n’a pas attrapé tout le monde', gagne: !gagneFantome });
  })();
  return () => { vivant = false; coupe = true; touche = null; arret(); S.arreter(); };
}

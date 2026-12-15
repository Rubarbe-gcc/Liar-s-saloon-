/**
 * Tirs au But (3D, 1 contre tous) : en direct.
 *
 * Les tireurs frappent d'abord, trois tirs chacun : un coin, puis la
 * puissance. Plus c'est fort, plus le ballon va vite ; trop fort, c'est
 * au-dessus, trop mou, le gardien le cueille.
 *
 * Puis le gardien (le joueur seul) affronte chaque tir en direct : le tireur
 * s'élance, frappe, le ballon file vers son coin — il faut plonger du bon
 * côté avant qu'il n'entre. Tout le monde voit l'arrêt ou le but sur le
 * moment : sur le même téléphone, en regardant ; en ligne, en direct (le
 * gardien raconte chaque tir, voir `direct`).
 */
import { el, attendre, son } from './outils.js';
import { coder, chiffre, lireTir, VOL_BALLON, TIRS_PAR_TIREUR } from '../../../../shared/fiesta/minijeux.js';
import { scene3d, personnage, matiere, foule, recul, THREE } from './scene3d.js';

const COINS = ['à gauche', 'au milieu', 'à droite'];
const FLECHES = ['⬅️', '⬆️', '➡️'];
const PUISSANCES = ['placé', 'appuyé', 'boulet de canon'];
const VISER_MS = 6000;
const ELAN_MS = 900;
const LARGEUR = 7.3;      // la cage (m)
const HAUTEUR = 2.44;
const POINT = 11;         // le point de penalty

/** Où le ballon arrive dans la cage pour chaque coin (et les tirs ratés). */
const ARRIVEE = [new THREE.Vector3(-2.6, 0.9, 0), new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(2.6, 0.9, 0)];

export function demarrer(zone, { fin, ctx, joueurs, scores = [], direct = null, moi: qui = 0 }) {
  let vivant = true, coupe = false;
  const solo = ctx?.role === 'solo';
  const S = scene3d(zone, { fond: 0x9fdcff, sol: 0x4fa83a });
  const { scene, camera } = S;
  // La pelouse rayée, les lignes, la cage et son filet, la foule derrière.
  for (let k = -6; k < 6; k++) {
    const bande = new THREE.Mesh(new THREE.PlaneGeometry(40, 2), matiere(k % 2 ? 0x55b040 : 0x4a9e38));
    bande.rotation.x = -Math.PI / 2; bande.position.set(0, 0.005, k * 2 + 1);
    scene.add(bande);
  }
  const blanc = matiere(0xffffff);
  // La ligne de but et la petite surface.
  for (const [lx, lz, x, z] of [[40, 0.12, 0, 0], [18, 0.12, 0, 5.5], [0.12, 5.5, -9, 2.75], [0.12, 5.5, 9, 2.75]]) {
    const ligne = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.02, lz), blanc);
    ligne.position.set(x, 0.02, z);
    scene.add(ligne);
  }
  const pointP = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), blanc);
  pointP.rotation.x = -Math.PI / 2; pointP.position.set(0, 0.02, POINT);
  scene.add(pointP);
  const poteau = (x, y, z, l, rot) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, l, 10), blanc);
    p.position.set(x, y, z);
    if (rot) p.rotation.z = Math.PI / 2;
    p.castShadow = true;
    scene.add(p);
  };
  poteau(-LARGEUR / 2, HAUTEUR / 2, 0, HAUTEUR); poteau(LARGEUR / 2, HAUTEUR / 2, 0, HAUTEUR); poteau(0, HAUTEUR, 0, LARGEUR, true);
  const filet = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR, HAUTEUR, 2, 18, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45 }));
  filet.position.set(0, HAUTEUR / 2, -1);
  scene.add(filet);
  const gr = new THREE.Group();
  foule(gr, { rayon: 13, debut: Math.PI * 1.15, fin: Math.PI * 1.85, rangs: 4 });
  scene.add(gr);
  // Le gardien, le tireur, le ballon.
  const gj = joueurs[ctx?.solo] || { avatar: '🧤', couleur: '#ffc83d' };
  const gardien = personnage(gj.avatar, gj.couleur);
  for (const s of [-1, 1]) {
    const gant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matiere(0xffffff));
    gant.position.set(s * 0.45, 1, 0.1);
    gardien.corps.add(gant);
  }
  scene.add(gardien.g);
  const tireur = personnage('⚽', '#ffffff');
  tireur.g.visible = false;
  scene.add(tireur.g);
  const ballon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), matiere(0xffffff, { flatShading: true }));
  ballon.castShadow = true;
  scene.add(ballon);

  // L'interface par-dessus : l'info, le tableau, les flèches des coins, le bas (jauge).
  const ecran = el('div', `stade stade-3d${solo ? ' en-garde' : ''}`, `
    <div class="stade-info"></div>
    <div class="stade-tableau"></div>
    <div class="coins-3d">${COINS.map((c, k) => `<button class="coin" data-coin="${k}" type="button" aria-label="${c}">${FLECHES[k]}</button>`).join('')}</div>
    <div class="stade-bas"></div>`);
  zone.appendChild(ecran);
  const info = ecran.querySelector('.stade-info');
  const bas = ecran.querySelector('.stade-bas');
  const tableau = ecran.querySelector('.stade-tableau');

  // L'état de la scène, animé par la boucle.
  let vol = null;        // { de, vers, t0, ms, sorte, capte }
  let plonge = null;     // { c, t }
  let elan = null;       // { t0 }
  let secoueFilet = 0;
  const repos = () => {
    vol = null; plonge = null; elan = null;
    ballon.position.set(0, 0.22, POINT);
    gardien.g.position.set(0, 0, 0.3);
    gardien.g.rotation.set(0, 0, 0);
  };
  repos();
  S.boucle((dt, t) => {
    const now = performance.now();
    // Le tireur prend son élan, puis frappe.
    if (elan) {
      const u = Math.min(1, (now - elan.t0) / ELAN_MS);
      tireur.g.visible = true;
      tireur.g.position.set(-2.4 + u * 1.9, Math.abs(Math.sin(u * 12)) * 0.12, POINT + 1.6 - u * 1.3);
      tireur.g.rotation.y = Math.PI + 0.9;
    }
    // Le ballon vole vers son coin (au-dessus, ou mollement dans les gants).
    if (vol) {
      const u = Math.min(1, (now - vol.t0) / vol.ms);
      if (vol.capte && u >= 1) ballon.position.copy(gardien.g.position).add(new THREE.Vector3(0, 1, 0.4));
      else {
        ballon.position.lerpVectors(vol.de, vol.vers, u);
        ballon.position.y += Math.sin(u * Math.PI) * (vol.sorte === 'mou' ? 0.4 : 0.25);
        ballon.rotation.x -= dt * 20;
      }
    }
    // Le gardien plonge vers le coin choisi.
    if (plonge) {
      const u = Math.min(1, (now - plonge.t) / 280);
      const x = [-2.3, 0, 2.3][plonge.c];
      gardien.g.position.set(x * u, plonge.c === 1 ? u * 0.7 : Math.sin(u * Math.PI) * 0.6 + u * 0.3, 0.3);
      gardien.g.rotation.z = plonge.c === 1 ? 0 : (plonge.c === 0 ? 1 : -1) * u * 1.3;
    } else gardien.g.position.x = Math.sin(t * 3) * 0.25;
    secoueFilet = Math.max(0, secoueFilet - dt * 3);
    filet.position.z = -1 - Math.sin(secoueFilet * Math.PI) * 0.4;
    // La caméra derrière le point de penalty, la cage en face.
    const d = recul(camera, LARGEUR / 2 + 1.5, 4);
    camera.position.set(1.4, 4.4, Math.max(POINT + 5.5, d));
    camera.lookAt(0, 0.6, 3.5);
  });

  /** Un coin touché (ou une flèche du clavier). Résout avec le coin, ou null au bout de `ms`. */
  const attendreCoin = (ms) => new Promise((ok) => {
    let fait = false;
    const finir = (k) => {
      if (fait) return;
      fait = true;
      zone.removeEventListener('pointerdown', touche);
      removeEventListener('keydown', clavier);
      clearTimeout(t);
      ok(k);
    };
    const touche = (e) => {
      const c = e.target.closest('.coin');
      if (c) { e.preventDefault(); finir(Number(c.dataset.coin)); return; }
      // Le gardien peut toucher n'importe où : la position décide du côté.
      if (solo) {
        const r = zone.getBoundingClientRect();
        e.preventDefault();
        finir(Math.max(0, Math.min(2, Math.floor(((e.clientX - r.left) / r.width) * 3))));
      }
    };
    const clavier = (e) => { const k = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[e.key]; if (k !== undefined) { e.preventDefault(); finir(k); } };
    zone.addEventListener('pointerdown', touche);
    addEventListener('keydown', clavier);
    const t = ms ? setTimeout(() => finir(null), ms) : 0;
  });
  const barre = (ms) => {
    const b = el('div', 'stade-temps', '<i></i>');
    bas.replaceChildren(b);
    const i = b.querySelector('i');
    void i.offsetWidth;
    i.style.transition = `width ${ms}ms linear`;
    i.style.width = '0%';
  };
  /** La frappe : la jauge monte et descend, on tape au bon moment. Rend la puissance (0 à 1). */
  const frapper = () => new Promise((ok) => {
    bas.innerHTML = `<div class="puissance"><i class="p-mou"></i><i class="p-place"></i><i class="p-appuye"></i><i class="p-canon"></i><i class="p-fort"></i><b></b></div>
      <p>Frappez ! (touchez l’écran)</p>`;
    const b = bas.querySelector('b');
    const t0 = performance.now();
    const niveau = () => { const x = ((performance.now() - t0) / 900) % 2; return x < 1 ? x : 2 - x; };
    const anim = setInterval(() => { b.style.left = `${niveau() * 100}%`; }, 16);
    const depuis = Date.now();
    const finir = (e) => {
      if (Date.now() - depuis < 200) return;
      e?.preventDefault?.();
      clearInterval(anim);
      zone.removeEventListener('pointerdown', finir);
      removeEventListener('keydown', clavier);
      clearTimeout(t);
      ok(niveau());
    };
    const clavier = (e) => { if (e.key === ' ' || e.key === 'Enter') finir(e); };
    zone.addEventListener('pointerdown', finir);
    addEventListener('keydown', clavier);
    const t = setTimeout(() => finir(), 6000);
  });
  const envoyerBallon = (coin, ms, sorte = '') => {
    const vers = sorte === 'rate' ? new THREE.Vector3([-2.4, 0, 2.4][coin], HAUTEUR + 1.6, -3)
      : sorte === 'mou' ? new THREE.Vector3(0, 0.9, 0.6) : ARRIVEE[coin].clone();
    vol = { de: ballon.position.clone(), vers, t0: performance.now(), ms, sorte, capte: sorte === 'mou' };
    tireur.corps.rotation.x = -0.4;
  };
  const marque = [];
  const majTableau = () => { tableau.textContent = marque.join(' '); };

  (async () => {
    await attendre(300);
    /* -------------------- le gardien, en direct -------------------- */
    if (solo) {
      const arrets = [];
      const tireurs = ctx.autres || [];
      for (let s = 0; s < tireurs.length && vivant; s++) {
        const t = tireurs[s];
        const j = joueurs[t] || { avatar: '⚽', nom: '', couleur: '#ffffff' };
        for (let k = 0; k < TIRS_PAR_TIREUR && vivant; k++) {
          repos();
          const tir = lireTir(chiffre(scores[t] ?? 0, 10, k));
          scene.remove(tireur.g);
          Object.assign(tireur, personnage(j.avatar, j.couleur));
          scene.add(tireur.g);
          elan = { t0: performance.now() };
          info.innerHTML = `<span class="qui-tire">${j.avatar}</span> ${j.nom ? `${j.nom} ` : ''}prend son élan… <small>tir ${k + 1}/${TIRS_PAR_TIREUR}</small>`;
          bas.innerHTML = '<p>Touchez le côté où plonger !</p>';
          son.tic();
          const duree = tir ? VOL_BALLON[tir.puissance] : 500;
          let choix = null;
          const plongeon = attendreCoin(ELAN_MS + duree + 60).then((c) => {
            if (c === null || !vivant) return;
            choix = { c, t: performance.now() };
            plonge = { c, t: performance.now() };
            son.tape();
          });
          await attendre(ELAN_MS);
          if (!vivant) return;
          son.boum();
          const depart = performance.now();
          let resultat;
          if (!tir) {
            envoyerBallon(1, duree, 'rate');
            await plongeon;
            resultat = 'rate';
            arrets.push(1);
            info.innerHTML = 'Raté ! Le ballon passe au-dessus 😅';
            marque.push('❌');
          } else {
            envoyerBallon(tir.coin, duree);
            await plongeon;
            if (!vivant) return;
            const arrete = !!choix && choix.c === tir.coin && choix.t - depart <= duree;
            if (arrete) {
              vol.capte = true;
              info.innerHTML = 'ARRÊT ! 🧤';
              son.bon();
              marque.push('🧤');
            } else {
              secoueFilet = 1;
              info.innerHTML = `BUT ! ⚽ <small>${PUISSANCES[tir.puissance]}, ${COINS[tir.coin]}</small>`;
              son.mauvais();
              marque.push('✅');
            }
            resultat = arrete ? 'arret' : 'but';
            arrets.push(arrete ? 1 : 0);
          }
          majTableau();
          bas.replaceChildren();
          direct?.({ tireur: t, k, coin: tir ? tir.coin : null, resultat });
          await attendre(1100);
        }
      }
      if (vivant) { vivant = false; if (!coupe) fin(coder(arrets, 2)); }
      return;
    }
    /* -------------------- un tireur : trois tirs -------------------- */
    const moi = joueurs[qui];
    scene.remove(tireur.g);
    Object.assign(tireur, personnage(moi?.avatar || '⚽', moi?.couleur || '#ffffff'));
    scene.add(tireur.g);
    const tirs = [];
    for (let k = 0; k < TIRS_PAR_TIREUR && vivant; k++) {
      repos();
      elan = null;
      tireur.g.visible = true;
      tireur.g.position.set(-1.2, 0, POINT + 0.6);
      tireur.g.rotation.y = Math.PI + 0.4;
      tireur.corps.rotation.x = 0;
      info.innerHTML = `Tir ${k + 1}/${TIRS_PAR_TIREUR} — <b>Visez un coin !</b>`;
      ecran.classList.add('vise');
      barre(VISER_MS);
      let c = await attendreCoin(VISER_MS);
      ecran.classList.remove('vise');
      if (!vivant) return;
      if (c === null) c = Math.floor(Math.random() * 3);
      info.innerHTML = `Tir ${k + 1}/${TIRS_PAR_TIREUR} — ${FLECHES[c]} <b>Frappez !</b>`;
      const force = await frapper();
      if (!vivant) return;
      bas.replaceChildren();
      son.boum();
      if (force > 0.88) {
        tirs.push(0);
        envoyerBallon(c, 450, 'rate');
        info.innerHTML = 'Au-dessus ! 😱';
        son.mauvais();
        marque.push('❌');
      } else if (force < 0.15) {
        tirs.push(0);
        envoyerBallon(c, 900, 'mou');
        plonge = { c: 1, t: performance.now() };
        info.innerHTML = 'Trop mou… le gardien le cueille 🧤';
        son.mauvais();
        marque.push('❌');
      } else {
        const puissance = force < 0.5 ? 0 : force < 0.72 ? 1 : 2;
        tirs.push(1 + c * 3 + puissance);
        envoyerBallon(c, VOL_BALLON[puissance]);
        secoueFilet = 1;
        info.innerHTML = `Tir ${PUISSANCES[puissance]} ${COINS[c]} ! <small>Le gardien l’attend…</small>`;
        marque.push(['⚽', '⚽💨', '⚽🔥'][puissance]);
      }
      majTableau();
      await attendre(1100);
    }
    if (vivant) { vivant = false; if (!coupe) fin(coder(tirs, 10)); }
  })();
  return () => { vivant = false; coupe = true; S.arreter(); };
}

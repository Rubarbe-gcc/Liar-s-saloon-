/**
 * SCEAU — le calque « manga » du Cinéma, dessiné par-dessus la 3D :
 *  - lignes de vitesse (concentration vers un point, qui tremblent comme à l'encre),
 *  - images d'impact (l'écran passe en noir et blanc inversé pendant 2 ou 3 images),
 *  - onomatopées (BAM ! KRAK ! en grosses lettres encrées qui jaillissent),
 *  - trame de points (comme l'ombrage des mangas imprimés) aux moments forts,
 *  - la carte « VS » avant un combat.
 * creerManga(hote, scene3d) → { lignes, impact, onomato, trame, vs, maj(dt), detruire }.
 */

const ONOMATOS = {
  coup: ['BAM !', 'PAF !', 'VLAN !', 'TCHAK !', 'BOUM !', 'CLAC !'],
  fort: ['KRAKK !!', 'BRAOUM !!', 'DOOM !!', 'SHRAK !!', 'GRRAOW !!'],
  felure: ['KRRIIK !!!', 'FÊLURE !!!'],
  ko: ['K.O. !!!', 'ACHEVÉ !!!'],
  explosion: ['BOOOM !!', 'KABOUM !!'],
  parade: ['TCHING !', 'KLANG !'],
  dash: ['FSSHH…', 'ZOUIP !', 'SHHT !'],
  territoire: ['GOGOGOGO…', 'ZZZOOOM…'],
  choc: ['VRRRRR !!', 'GZZZT !!'],
};

/** Les onomatopées écrites (BAM !…) : coupées, un animé n'en montre pas. */
const AVEC_MOTS = false;

export function creerManga(hote, scene) {
  const cv = document.createElement('canvas');
  cv.className = 'manga-calque';
  hote.appendChild(cv);
  const ctx = cv.getContext('2d');
  const mots = document.createElement('div');
  mots.className = 'manga-mots';
  hote.appendChild(mots);
  let L = 0, Lx = 0.5, Ly = 0.5, Lc = '#ffffff', Lnoir = false;   // les lignes de vitesse
  let trameV = 0, imp = 0, impT = 0, gelLignes = 0, w = 0, h = 0, dpr = 1;
  let graine = 1;
  const R = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };

  function retailler() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = hote.clientWidth || innerWidth; h = hote.clientHeight || innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  retailler();

  /** Des lignes de vitesse vers (x, y) en fraction d'écran ; noir = encre noire (sinon blanc lumineux). */
  function lignes(force, x = 0.5, y = 0.45, { couleur = '#ffffff', noir = false } = {}) {
    if (force < L * 0.6) return;
    L = Math.min(1.2, Math.max(L, force)); Lx = x; Ly = y; Lc = couleur; Lnoir = noir;
  }
  /** Lignes vers un point du terrain (coordonnées du combat). */
  function lignesSur(x, y, z, force, o) {
    const p = scene.ecranDe(x, y, z);
    if (!p.devant) return lignes(force, 0.5, 0.45, o);
    lignes(force, Math.max(0.1, Math.min(0.9, p.x / w)), Math.max(0.1, Math.min(0.9, p.y / h)), o);
  }
  /** L'image d'impact : n images en négatif, puis en noir et blanc très contrasté. */
  function impact(n = 3) { imp = Math.max(imp, Math.min(n, 2)); impT = 0; }   // court : plus, ça fatigue les yeux
  function trame(v) { trameV = Math.max(trameV, v); }

  /** Une onomatopée qui jaillit à (px, py) en pixels (ou au centre). */
  function onomato(texte, px = w / 2, py = h * 0.42, { couleur = '#ffffff', taille = 1 } = {}) {
    if (!AVEC_MOTS) return;   // comme dans un animé : pas de mots écrits à l'écran
    const d = document.createElement('b');
    d.className = 'manga-mot';
    d.textContent = texte;
    const t = Math.round(Math.min(w, h) * 0.11 * taille);
    d.style.cssText = `left:${px}px;top:${py}px;font-size:${t}px;--c:${couleur};--r:${(R() - 0.5) * 26}deg`;
    mots.appendChild(d);
    setTimeout(() => d.remove(), 1100);
  }
  const au = (k) => ONOMATOS[k][Math.floor(R() * ONOMATOS[k].length)];
  /** Onomatopée tirée d'une famille, posée sur un point du terrain. */
  function onomatoSur(k, x, y, z, o) {
    const p = scene.ecranDe(x, y, z);
    const px = p.devant ? Math.max(w * 0.12, Math.min(w * 0.88, p.x + (R() - 0.5) * w * 0.1)) : w / 2;
    const py = p.devant ? Math.max(h * 0.2, Math.min(h * 0.75, p.y - h * 0.08)) : h * 0.42;
    onomato(au(k), px, py, o);
  }

  /** La carte « VS » : deux bandes qui se croisent, deux noms, et VS au milieu. */
  function vs(a, b) {
    const d = document.createElement('div');
    d.className = 'manga-vs';
    d.innerHTML = `<div class="mv-a" style="--c:${a.couleur}"><b>${a.nom}</b><small>${a.surnom}</small></div>
      <div class="mv-b" style="--c:${b.couleur}"><b>${b.nom}</b><small>${b.surnom}</small></div><i>VS</i>`;
    hote.appendChild(d);
    impact(2); trame(1);
    setTimeout(() => d.classList.add('part'), 1700);
    setTimeout(() => d.remove(), 2300);
  }

  function maj(dt) {
    // L'image d'impact (filtre CSS sur la 3D) : négatif, puis noir et blanc, puis rien.
    if (imp > 0) {
      impT += 1;
      const negatif = impT <= Math.ceil(imp / 2);
      hote.style.setProperty('--impact', negatif ? 'invert(1) grayscale(1) contrast(3.2)' : 'grayscale(1) contrast(2.6) brightness(1.2)');
      hote.classList.add('impact');
      if (impT >= imp) { imp = 0; hote.classList.remove('impact'); }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // La trame de points, dans les coins.
    trameV = Math.max(0, trameV - dt * 1.3);
    if (trameV > 0.02) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.4, trameV * 0.35)})`;
      const pas = Math.max(7, Math.round(Math.min(w, h) / 70));
      for (let y = 0; y < h; y += pas) {
        for (let x = (y / pas) % 2 ? pas / 2 : 0; x < w; x += pas) {
          const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2);
          const r = Math.max(0, Math.hypot(dx, dy) - 0.85) * pas * 0.9 * Math.min(1, trameV);
          if (r > 0.3) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
        }
      }
    }
    // Les lignes de vitesse : redessinées au hasard toutes les deux images (elles « vibrent »).
    L = Math.max(0, L - dt * 1.35);
    if (L > 0.03) {
      gelLignes -= 1;
      if (gelLignes <= 0) { gelLignes = 4; graine = 1 + Math.floor(Math.random() * 1e6); }
      const s = graine;
      const cx = Lx * w, cy = Ly * h, rmax = Math.hypot(w, h);
      const n = Math.round(22 + 26 * Math.min(1, L));
      const libre = Math.min(w, h) * (0.62 - 0.12 * Math.min(1, L));   // le trou autour du sujet
      ctx.fillStyle = Lnoir ? `rgba(8,6,14,${Math.min(0.5, L * 0.6)})` : hexa(Lc, Math.min(0.4, L * 0.45));
      for (let i = 0; i < n; i++) {
        const a = R() * 6.2832, debut = libre * (0.85 + R() * 0.9), larg = 0.002 + R() * 0.006 * (0.5 + L);
        const ca = Math.cos(a), sa = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(cx + ca * debut, cy + sa * debut);
        ctx.lineTo(cx + Math.cos(a - larg) * rmax, cy + Math.sin(a - larg) * rmax);
        ctx.lineTo(cx + Math.cos(a + larg) * rmax, cy + Math.sin(a + larg) * rmax);
        ctx.closePath();
        ctx.fill();
      }
      graine = s;
    }
  }

  function detruire() { cv.remove(); mots.remove(); hote.classList.remove('impact'); }
  return { lignes, lignesSur, impact, trame, onomato, onomatoSur, vs, maj, retailler, detruire };
}

function hexa(c, a) {
  if (!/^#[0-9a-f]{6}$/i.test(c)) return `rgba(255,255,255,${a})`;
  const n = parseInt(c.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * VESTIAIRE — les images d'anime (faites par l'utilisateur avec une IA d'images), dans vestiaire/images/.
 * liste.json = la liste des fichiers (écrite par scripts/vestiaire-images.mjs).
 * Noms : <perso>-<expression>.png|jpg|webp (ex. noe-ego.png) et decor-<lieu>.jpg (ex. decor-vestiaire.jpg).
 * Un personnage sur fond vert uni est détouré à la volée (fond vert → transparent).
 * Sans image, le lecteur garde les visages dessinés en SVG.
 * Les plans d'insert ({ plan: 'e101-chaussee' } dans l'histoire) : la vidéo vestiaire/videos/e101-chaussee.mp4 (faite avec Sora),
 * sinon l'image vestiaire/images/plan-e101-chaussee.jpg (Midjourney ou Flux), sinon rien (le plan est sauté).
 * Les prompts : node scripts/vestiaire-prompts.mjs → docs/vestiaire-prompts.md.
 */

const DOSSIER = new URL('./images/', import.meta.url);
const DOSSIER_VIDEOS = new URL('./videos/', import.meta.url);
let liste = null;            // nom sans extension → nom du fichier
let videos = null;
let lue = null;
const detoures = new Map();  // url → Promise<string|null> (image détourée, en data URL)

/** Depuis v287, la série est entièrement dessinée par le jeu (visages SVG, joueurs 3D) : les images d'IA ne sont plus lues. */
const IMAGES_IA = false;

/** Lit la liste des images (une fois). */
export function preparerImages() {
  if (!lue && !IMAGES_IA) { liste = new Map(); videos = new Map(); lue = Promise.resolve(); }
  if (!lue) {
    liste = new Map();
    lue = fetch(new URL('liste.json', DOSSIER)).then((r) => (r.ok ? r.json() : [])).then((l) => {
      for (const f of l) liste.set(f.replace(/\.(png|jpe?g|webp)$/i, ''), f);
    }).catch(() => {});
    videos = new Map();
    lue = Promise.all([lue, fetch(new URL('liste.json', DOSSIER_VIDEOS)).then((r) => (r.ok ? r.json() : [])).then((l) => {
      for (const f of l) videos.set(f.replace(/\.(mp4|webm)$/i, ''), f);
    }).catch(() => {})]);
  }
  return lue;
}

const url = (nom) => (liste?.has(nom) ? new URL(liste.get(nom), DOSSIER).href : null);

/* Si l'expression manque, la plus proche. */
const PROCHE = { ego: ['serieux', 'crie'], crie: ['serieux', 'choc'], choc: ['crie', 'neutre'], serieux: ['neutre'], sourire: ['neutre'], triste: ['neutre'], neutre: ['serieux'] };

/** L'image d'un personnage pour une expression (ou la plus proche), ou null. */
export function imagePerso(cle, ex = 'neutre') {
  for (const e of [ex, ...(PROCHE[ex] || []), 'neutre', 'serieux']) { const u = url(`${cle}-${e}`); if (u) return u; }
  // Sinon, n'importe quelle image du personnage plutôt que le dessin.
  for (const [nom, f] of liste || []) if (nom.startsWith(`${cle}-`)) return new URL(f, DOSSIER).href;
  return null;
}

/** Un plan d'insert : { video } ou { image }, ou null s'il n'y a ni l'une ni l'autre. */
export function insert(nom) {
  if (videos?.has(nom)) return { video: new URL(videos.get(nom), DOSSIER_VIDEOS).href };
  const i = url(`plan-${nom}`);
  return i ? { image: i } : null;
}

/** L'image du décor d'un lieu, ou null. */
export const imageDecor = (lieu) => url(`decor-${lieu}`);

/** Charge les images d'une liste de [cle, expression] à l'avance. */
export function prevoirImages(paires) {
  for (const [cle, ex] of paires) { const u = imagePerso(cle, ex); if (u) detourer(u); }
}

/** L'image, détourée si elle est sur fond vert uni (sinon telle quelle). Promise<string>. */
export function detourer(src) {
  if (!detoures.has(src)) {
    detoures.set(src, new Promise((ok) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
          // Fond vert si les deux coins du haut sont verts (en bas, le corps touche souvent le bord).
          const vert = (i) => p[i + 1] > 120 && p[i + 1] > p[i] * 1.4 && p[i + 1] > p[i + 2] * 1.4;
          const w = c.width, coin = (x, y) => (y * w + x) * 4;
          if (![coin(2, 2), coin(w - 3, 2)].every(vert)) return ok(src);
          // Seul le vert relié au bord est le fond : un liseré vert sur un maillot reste.
          const h = c.height, n = w * h, ec = (k) => p[k * 4 + 1] - Math.max(p[k * 4], p[k * 4 + 2]);
          const fond = new Uint8Array(n), pile = [];
          const pousser = (k) => { if (!fond[k] && ec(k) > 20) { fond[k] = 1; pile.push(k); } };
          for (let x = 0; x < w; x++) { pousser(x); pousser((h - 1) * w + x); }
          for (let y = 0; y < h; y++) { pousser(y * w); pousser(y * w + w - 1); }
          while (pile.length) {
            const k = pile.pop(), x = k % w;
            if (x > 0) pousser(k - 1); if (x < w - 1) pousser(k + 1);
            if (k >= w) pousser(k - w); if (k < n - w) pousser(k + w);
          }
          // Les trous fermés (entre un bras et le corps) : la couleur exacte du fond.
          const fr = p[8], fv = p[9], fb = p[10];
          for (let k = 0; k < n; k++) if (!fond[k] && Math.abs(p[k * 4] - fr) + Math.abs(p[k * 4 + 1] - fv) + Math.abs(p[k * 4 + 2] - fb) < 70) fond[k] = 1;
          // Les bords du personnage (2 pixels autour du fond) perdent leur reflet vert.
          const bord = fond.slice();
          for (let t = 0; t < 2; t++) {
            const avant = bord.slice();
            for (let k = 0; k < n; k++) if (!avant[k]) { const x = k % w; if ((x > 0 && avant[k - 1]) || (x < w - 1 && avant[k + 1]) || (k >= w && avant[k - w]) || (k < n - w && avant[k + w])) bord[k] = 1; }
          }
          for (let i = 0; i < p.length; i += 4) {
            if (!bord[i / 4]) continue;
            const r = p[i], v = p[i + 1], b = p[i + 2], ecart = v - Math.max(r, b);
            if (ecart > 60) p[i + 3] = 0;
            else if (ecart > 20) { p[i + 3] = Math.round(255 * (1 - (ecart - 20) / 40)); p[i + 1] = Math.max(r, b); }
            else if (ecart > 0) p[i + 1] = Math.max(r, b) + ecart * 0.3;   // le liseré vert des bords
          }
          g.putImageData(d, 0, 0);
          ok(c.toDataURL('image/png'));
        } catch { ok(src); }
      };
      img.onerror = () => ok(null);
      img.src = src;
    }));
  }
  return detoures.get(src);
}

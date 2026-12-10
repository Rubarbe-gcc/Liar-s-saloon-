/**
 * VESTIAIRE : met à jour la liste des images d'anime (public/games/grand-ecran/vestiaire/images/liste.json).
 * Mets tes images dans ce dossier, nommées <perso>-<expression>.png (ex. noe-ego.png), decor-<lieu>.jpg ou plan-<plan>.jpg
 * (les plans d'insert, ex. plan-e101-chaussee.jpg), et tes vidéos Sora dans vestiaire/videos/ (ex. e101-chaussee.mp4),
 * puis lance : node scripts/vestiaire-images.mjs  (les noms attendus : docs/vestiaire-prompts.md)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'games', 'grand-ecran', 'vestiaire', 'images');
const BON = /^([a-z]+-(neutre|serieux|sourire|crie|choc|ego|triste)|decor-[a-z]+|plan-e[0-9]{3}-[a-z0-9-]+)\.(png|jpe?g|webp)$/;
const fichiers = fs.readdirSync(DOSSIER).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
const bons = [];
for (const f of fichiers) {
  const n = f.toLowerCase();
  if (!BON.test(n)) { console.log(`Nom pas reconnu, ignoré : ${f}`); continue; }
  if (n !== f) fs.renameSync(path.join(DOSSIER, f), path.join(DOSSIER, n));
  const ko = fs.statSync(path.join(DOSSIER, n)).size / 1024;
  if (ko > 1500) console.log(`Lourd (${Math.round(ko)} Ko), à réduire : ${n}`);
  bons.push(n);
}
fs.writeFileSync(path.join(DOSSIER, 'liste.json'), JSON.stringify(bons));
console.log(`${bons.length} images dans la liste.`);

/* Les vidéos (Sora) : vestiaire/videos/<plan>.mp4 */
const VIDEOS = path.join(DOSSIER, '..', 'videos');
fs.mkdirSync(VIDEOS, { recursive: true });
const vids = [];
for (const f of fs.readdirSync(VIDEOS).filter((x) => /\.(mp4|webm)$/i.test(x)).sort()) {
  const n = f.toLowerCase();
  if (!/^e\d{3}-[a-z0-9-]+\.(mp4|webm)$/.test(n)) { console.log(`Nom pas reconnu, ignoré : ${f}`); continue; }
  if (n !== f) fs.renameSync(path.join(VIDEOS, f), path.join(VIDEOS, n));
  const mo = fs.statSync(path.join(VIDEOS, n)).size / 1048576;
  if (mo > 8) console.log(`Lourde (${mo.toFixed(1)} Mo), à réduire : ${n}`);
  vids.push(n);
}
fs.writeFileSync(path.join(VIDEOS, 'liste.json'), JSON.stringify(vids));
console.log(`${vids.length} vidéos dans la liste.`);

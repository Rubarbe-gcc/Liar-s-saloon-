/**
 * VESTIAIRE : met à jour la liste des images d'anime (public/games/grand-ecran/vestiaire/images/liste.json).
 * Mets tes images dans ce dossier, nommées <perso>-<expression>.png (ex. isaac-ego.png) ou decor-<lieu>.jpg,
 * puis lance : node scripts/vestiaire-images.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'games', 'grand-ecran', 'vestiaire', 'images');
const BON = /^([a-z]+-(neutre|serieux|sourire|crie|choc|ego|triste)|decor-[a-z]+)\.(png|jpe?g|webp)$/;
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

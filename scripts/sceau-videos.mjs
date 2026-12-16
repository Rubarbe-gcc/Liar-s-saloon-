/**
 * SCEAU : les vidéos d'IA (Kling…) des combats de la saison 1 des Carnets de Côme.
 *   node scripts/sceau-videos.mjs
 * 1. écrit docs/sceau-kling.md : pour chaque plan, le nom du fichier et le texte à coller dans Kling ;
 * 2. met à jour public/games/sceau/videos/liste.json avec les vidéos présentes (<nom>.mp4 ou .webm).
 * Les plans et les textes : public/shared/sceau/videos.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { PLANS_VIDEO, NEGATIF } = await import(pathToFileURL(path.join(RACINE, 'public', 'shared', 'sceau', 'videos.js')).href);
const DOSSIER = path.join(RACINE, 'public', 'games', 'sceau', 'videos');
fs.mkdirSync(DOSSIER, { recursive: true });

/* Les vidéos présentes */
const attendus = new Set(PLANS_VIDEO.map((v) => v.nom));
const presentes = [];
for (const f of fs.readdirSync(DOSSIER).filter((x) => /\.(mp4|webm)$/i.test(x)).sort()) {
  const n = f.toLowerCase();
  if (!attendus.has(n.replace(/\.(mp4|webm)$/, ''))) { console.log(`Nom pas reconnu, ignorée : ${f}`); continue; }
  if (n !== f) fs.renameSync(path.join(DOSSIER, f), path.join(DOSSIER, n));
  const mo = fs.statSync(path.join(DOSSIER, n)).size / 1048576;
  if (mo > 8) console.log(`Lourde (${mo.toFixed(1)} Mo), à réduire : ${n}`);
  presentes.push(n);
}
fs.writeFileSync(path.join(DOSSIER, 'liste.json'), JSON.stringify(presentes));
console.log(`${presentes.length} vidéos sur ${PLANS_VIDEO.length} dans la liste.`);

/* Le document des textes */
const fait = new Set(presentes.map((f) => f.replace(/\.(mp4|webm)$/, '')));
const l = [
  '# SCEAU · Les Carnets de Côme, saison 1 : les vidéos des combats (Kling)',
  '',
  `${PLANS_VIDEO.length} plans : pour chaque combat, l’ouverture (les deux face à face) et le sommet (le moment le plus fort).`,
  'Une vidéo présente se joue à son moment, par-dessus la 3D ; le combat attend qu’elle finisse (un clic la passe). Sans vidéo, rien ne change.',
  '',
  '## Comment faire',
  '1. Dans Kling : **Texte vers vidéo**, format **16:9**, durée **5 s**.',
  '2. Copie le texte du plan (en anglais : l’IA le comprend mieux) et, dans « Negative prompt », celui-ci :',
  `   \`${NEGATIF}\``,
  '3. Télécharge la vidéo, renomme-la exactement comme indiqué (ex. `s1e01-c1-ouverture.mp4`).',
  '4. Mets-la dans `public/games/sceau/videos/`, puis lance `node scripts/sceau-videos.mjs`.',
  '5. Garde chaque vidéo sous 8 Mo.',
  '',
  'Astuce : pour que les personnages se ressemblent d’une vidéo à l’autre, fais d’abord une image de chacun et utilise **Image vers vidéo** avec la même image.',
  '',
];
let ep = 0;
for (const v of PLANS_VIDEO) {
  if (v.ep !== ep) { ep = v.ep; l.push(`## Épisode ${ep}`, ''); }
  l.push(`### ${fait.has(v.nom) ? '✅' : '⬜'} \`${v.nom}.mp4\` · combat ${v.combat} (${v.acteurs.join(' contre ')}), ${v.genre}`);
  l.push('', '```', v.prompt, '```', '');
}
fs.mkdirSync(path.join(RACINE, 'docs'), { recursive: true });
fs.writeFileSync(path.join(RACINE, 'docs', 'sceau-kling.md'), l.join('\n'));
console.log('Écrit : docs/sceau-kling.md');

// SCEAU : le taux de victoire de chaque sorcier (IA contre IA, comme le test d'équilibre), trié.
//   node scripts/sceau-equilibre.mjs [combats par paire ordonnée, 4 par défaut]
import { simuler } from '../public/shared/sceau/combat.js';
import { SORCIERS, aTerritoire } from '../public/shared/sceau/sorciers.js';

const n = +process.argv[2] || 4;
const ids = SORCIERS.map((s) => s.id);
const g = Object.fromEntries(ids.map((i) => [i, 0])), j = { ...g };
let graine = 1;
for (const a of ids) for (const b of ids) {
  if (a === b) continue;
  for (let k = 0; k < n; k++) {
    const m = simuler({ sorciers: [a, b], graine: graine++ });
    j[a]++; j[b]++; g[m.gagnant === 0 ? a : b]++;
  }
}
const r = ids.map((i) => [i, Math.round((g[i] / j[i]) * 100), aTerritoire(SORCIERS.find((s) => s.id === i))]).sort((x, y) => x[1] - y[1]);
console.log(r.map(([i, p, t]) => `${i}${t ? '*' : ''} ${p}`).join('  '));
const moy = (t) => { const l = r.filter((x) => x[2] === t); return Math.round(l.reduce((s, x) => s + x[1], 0) / l.length); };
console.log(`avec Territoire (*) : ${moy(true)} %, sans : ${moy(false)} %`);

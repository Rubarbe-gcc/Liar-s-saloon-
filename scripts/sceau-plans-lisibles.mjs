// Mesure, sur de vrais combats du Cinéma, quels plans de combat se suivent (mêmes règles que scene3d.js lisible).
const R = new URL('../public/', import.meta.url).href;
const THREE = await import(R + 'vendor/three/three.module.min.js');
const { creerCombat, camp } = await import(R + 'shared/sceau/combat.js');
const C = await import(R + 'shared/sceau/cinema.js');
const VY = await import(R + 'shared/sceau/voyage.js');
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cam = new THREE.PerspectiveCamera();
function lisible(plan, P, aspect) {
  cam.position.copy(plan.voulu); cam.fov = plan.fov; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.lookAt(plan.vise); cam.updateMatrixWorld();
  const ecran = (p, h) => { const q = p.clone().add(V(0, h, 0)); const devant = q.clone().applyMatrix4(cam.matrixWorldInverse).z < -0.3; q.project(cam); q.devant = devant; return q; };
  const dedans = (q) => q.devant && Math.abs(q.x) < 0.9 && Math.abs(q.y) < 0.9;
  const qui = plan.seul === 0 || plan.seul === 1 ? [plan.seul] : [0, 1];
  const torse = [ecran(P[0], 1), ecran(P[1], 1)], tete = [ecran(P[0], 1.7), ecran(P[1], 1.7)];
  if (qui.some((i) => !dedans(torse[i]) || !dedans(tete[i]))) return 'hors';
  if (qui.length === 2) {
    if (Math.hypot(torse[0].x - torse[1].x, (torse[0].y - torse[1].y) * 0.6) < 0.28) return 'colles';
    for (const i of [0, 1]) if (tete[i].y - ecran(P[i], 0).y > 1.5) return 'pres';
    const mil = P[0].clone().lerp(P[1], 0.5); if (Math.atan2(plan.voulu.y - mil.y, Math.hypot(plan.voulu.x - mil.x, plan.voulu.z - mil.z)) > 0.96) return 'vertical';
  }
  return 'ok';
}
function plans(P, f, u, a0) {
  const mil = P[0].clone().lerp(P[1], 0.5), d = P[0].distanceTo(P[1]);
  const face = (i) => V(f[i][0], 0, f[i][1]).normalize(), cote = (i) => { const q = face(i); return V(-q.z, 0, q.x); };
  const tete = (i) => P[i].clone().add(V(0, 1.5, 0));
  const ab = P[1].clone().sub(P[0]).setY(0); const L = ab.length() || 1; ab.divideScalar(L);
  const sg = a0 > 3.14 ? 1 : -1, lat = V(-ab.z, 0, ab.x).multiplyScalar(sg), e3 = (x) => 1 - (1 - x) ** 3;
  const o = {};
  o.cote = { voulu: mil.clone().addScaledVector(lat, d * 0.9 + 5.5 - u * 1.5).add(V(0, 1.8, 0)), vise: mil.clone().add(V(0, 1.1, 0)), fov: 44 };
  { const a = a0 + u * 2, r = d * 0.6 + 6.5; o.orbite = { voulu: mil.clone().add(V(Math.cos(a) * r, 3.2, Math.sin(a) * r)), vise: mil.clone().add(V(0, 1.1, 0)), fov: 46 }; }
  o.plongee = { voulu: mil.clone().addScaledVector(lat, d * 0.7 + 8).add(V(0, d * 0.4 + 6.5 - u * 1.5, 0)), vise: mil.clone().add(V(0, 0.8, 0)), fov: 48 };
  o.affrontement = { voulu: mil.clone().addScaledVector(lat, d * 0.55 + 3 - u * 0.8).add(V(0, 0.3, 0)), vise: mil.clone().add(V(0, 1.05, 0)), fov: 62 };
  o.contreplongee = { voulu: P[0].clone().addScaledVector(ab, 3.2).addScaledVector(lat, 1.1).add(V(0, 0.15, 0)), vise: P[0].clone().add(V(0, 1.55 + 0.35 - u * 0.2, 0)), fov: 62, seul0: true };
  o.penche = { voulu: mil.clone().addScaledVector(lat, L * 0.7 + 4.2).add(V(0, 0.6, 0)), vise: mil.clone().add(V(0, 1.3, 0)), fov: 50 };
  for (const i of [0, 1]) { const ar = i === 0 ? ab.clone().negate() : ab; o['epaule' + i] = { voulu: P[i].clone().addScaledVector(ar, 3.4).addScaledVector(lat, 1.6).add(V(0, 2.2, 0)), vise: P[1 - i].clone().add(V(0, 1.2, 0)).lerp(P[i].clone().add(V(0, 1.2, 0)), 0.25), fov: 50 }; }
  { const p = P[0].clone().lerp(P[1], e3(u) * 0.5); o.suiveur = { voulu: p.clone().addScaledVector(lat, L * 0.55 + 3.6).add(V(0, 1.4, 0)), vise: P[0].clone().lerp(P[1], 0.35 + e3(u) * 0.3).add(V(0, 1.1, 0)), fov: 54 }; }
  { const w = clamp((u - 0.25) / 0.18, 0, 1); o.fouet = { seul: w < 0.43 ? 0 : 1, voulu: mil.clone().addScaledVector(lat, L * 0.6 + 4.5).add(V(0, 1.5, 0)), vise: tete(0).lerp(tete(1), 0.2 + w * 0.6), fov: 44 }; }
  o.face = { voulu: P[1].clone().addScaledVector(ab, 3.6).addScaledVector(lat, 1.9).add(V(0, 2.3, 0)), vise: P[0].clone().lerp(P[1], 0.3).add(V(0, 1.3, 0)), fov: 46 - u * 8 };
  o.suivi = { voulu: P[0].clone().addScaledVector(ab, -(4.6)).addScaledVector(lat, 3 + L * 0.3).add(V(0, 2.8, 0)), vise: mil.clone().add(V(0, 1, 0)), fov: 52 };
  o.lointain = { voulu: mil.clone().addScaledVector(lat, L * 1.3 + 15 - u * 2).add(V(0, 5, 0)), vise: mil.clone().add(V(0, 1, 0)), fov: 34 };
  return o;
}
const st = {};
let n = 0;
for (const o of [...C.EPISODES, ...C.FILMS]) for (const [i, sc] of o.scenes.entries()) {
  if (!sc.combat || n > 40) continue; n++;
  { const p = VY.nouveauProfil(); if (sc.combat.heros) { p.equipes = [0, 1, 2, 3].map((k) => sc.combat.heros.sorts?.[k] || null); p.porte = sc.combat.heros.porte || {}; } VY.definirHeros(p, sc.combat.heros?.terr ?? 0); }
  const m = creerCombat({ mode: 'duel', sorciers: C.distribuer(sc).ids, controles: ['ia', 'ia'], niveaux: sc.combat.niveaux, arene: sc.arene, graine: 5 + i, regles: { victoires: 99, ...sc.combat.regles } });
  m.phase = 'combat'; C.renforcer(m, sc);
  const arb = C.arbitre(m, sc.combat.gagnant, sc.combat);
  for (let f = 0; f < 60 * 50; f++) {
    arb.pas(false);
    if (f % 20 || m.phase !== 'combat') continue;
    const h = m.c[0]; let t = 1, bd = Infinity;
    m.c.forEach((c, k) => { if (camp(c) === camp(h) || c.hors || c.renfort > 0) return; const d = (c.x - h.x) ** 2 + (c.y - h.y) ** 2; if (d < bd) { bd = d; t = k; } });
    const A = m.c[0], B = m.c[t]; if (!B) continue;
    const P = [V(A.x, A.z, A.y), V(B.x, B.z, B.y)], F = [[A.fx, A.fy], [B.fx, B.fy]];
    const u = (f / 20 % 7) / 6, a0 = (f * 0.37) % 6.28;
    for (const [k, p] of Object.entries(plans(P, F, u, a0))) {
      const pl = p.seul0 ? { ...p, seul: 0 } : p;
      for (const asp of [16 / 9]) { const r = lisible(pl, P, asp); (st[k] ??= {})[r] = (st[k][r] || 0) + 1; }
    }
  }
}
for (const [k, v] of Object.entries(st)) { const tot = Object.values(v).reduce((a, b) => a + b, 0); console.log(k.padEnd(14), 'lisible', Math.round(100 * (v.ok || 0) / tot) + '%', JSON.stringify(v)); }

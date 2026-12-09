/**
 * VESTIAIRE — la chorégraphie des actions de match (déterministe, sans le moteur du foot).
 * Une action du scénario ({ a: 'but', qui: 'isaac', passeur: 'adem', dribble: ['ferret'], frappe: 'lucarne', issue: 'but' })
 * devient une suite de segments : où va chaque joueur, ce que fait le ballon, ce qui se passe (tir, but, arrêt…)
 * et le plan de caméra conseillé. `etat(t)` donne la vue du match à l'instant t, dans le format du rendu 3D
 * de PLEIN STADE ({ joueurs, ballon, humeurs, heros }).
 *
 * Tout est écrit du point de vue de l'équipe qui attaque, vers le but en x = +20, puis retourné (x → −x)
 * quand c'est l'équipe 1 qui attaque. Terrain : x de −20 à 20, y de −10 à 10, buts de 3 m sur 2 m.
 */

export const ACTIONS = ['but', 'perte', 'course'];
export const FRAPPES = ['puissante', 'lucarne', 'enroulee', 'pointe', 'lob', 'volee', 'loin'];
export const ISSUES = ['but', 'arret', 'poteau', 'dehors', 'contre'];

const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Les places de départ, vues de l'équipe qui attaque (vers x = +20). */
const ATT = [[-17, 0], [-5, 0], [2, -4.5], [2, 4.5], [9, 0]];
const DEF = [[19.2, 0], [13, 0], [8, -3.5], [8, 3.5], [1, 1]];

/**
 * Construit l'action.
 * @param {object} a  l'action du scénario
 * @param {[string[], string[]]} effectifs  les clés des 5 joueurs de chaque équipe (dans l'ordre du club)
 */
export function choregraphie(a, effectifs) {
  const id = (cle) => {
    for (let e = 0; e < 2; e++) { const i = effectifs[e].indexOf(cle); if (i >= 0) return e * 5 + i; }
    throw new Error(`Vestiaire : joueur inconnu « ${cle} »`);
  };
  const qui = id(a.qui);
  const eAtt = Math.floor(qui / 5), eDef = 1 - eAtt;
  const sens = eAtt === 0 ? 1 : -1;
  const s = a.cote ?? 1;
  const gardien = a.gardien ? id(a.gardien) : eDef * 5;
  const seuls = a.seuls ? new Set(a.seuls.map(id)) : null;
  const roles = new Set([qui, gardien]);

  // Les places de départ (repère de l'attaque).
  const pos0 = [];
  for (let k = 0; k < 10; k++) { const e = Math.floor(k / 5), i = k % 5; pos0[k] = [...(e === eAtt ? ATT : DEF)[i]]; }
  pos0[gardien] = [19.2, 0];

  const segs = [];
  let fin = pos0.map((p) => [...p]);
  let balle = { x: 0, y: 0, z: 0 };
  // Un segment : d (s), mv { id: [x, y] }, ballon { porte: id } | { vol: [x, y, z], h, courbe, par } | { pose: [x, y, z] },
  // etats { id: { etat, vyPlonge, haut, spin } }, hum { id: humeur }, ev [{ type, … }] (au début), cam (plan conseillé), lisse (fin douce).
  const seg = (o) => {
    const mv = o.mv || {};
    // Le ballon à la fin du segment, pour faire suivre les autres.
    let bx = balle.x, by = balle.y;
    if (o.ballon?.vol) [bx, by] = o.ballon.vol;
    else if (o.ballon?.pose) [bx, by] = o.ballon.pose;
    else if (o.ballon?.porte !== undefined) [bx, by] = mv[o.ballon.porte] || fin[o.ballon.porte];
    const nf = fin.map((p, k) => {
      if (mv[k]) return [...mv[k]];
      if (roles.has(k) || o.fige) return p;
      // Les autres suivent le jeu, chacun dans sa zone.
      const e = Math.floor(k / 5), i = k % 5;
      const [sx, sy] = (e === eAtt ? ATT : DEF)[i];
      if (i === 0) return e === eDef ? [19.2, clamp(by * 0.25, -1.2, 1.2)] : p;
      const tx = clamp(sx + (bx - 6) * 0.45, -17, 17.5), ty = clamp(sy + by * 0.3, -8.5, 8.5);
      return [lerp(p[0], tx, 0.6), lerp(p[1], ty, 0.6)];
    });
    segs.push({ ...o, de: fin, a: nf, b0: { ...balle } });
    fin = nf;
    if (o.ballon?.vol) balle = { x: o.ballon.vol[0], y: o.ballon.vol[1], z: o.ballon.vol[2] ?? 0 };
    else if (o.ballon?.pose) balle = { x: o.ballon.pose[0], y: o.ballon.pose[1], z: o.ballon.pose[2] ?? 0 };
    else if (o.ballon?.porte !== undefined) { const p = nf[o.ballon.porte]; balle = { x: p[0] + 0.45, y: p[1], z: 0 }; }
  };

  const marques = [];
  if (a.a === 'course') {
    // Un temps de jeu sans enjeu : le porteur avance, les autres suivent.
    const porteur = qui;
    fin[porteur] = [-4, s * 2];
    balle = { x: -3.6, y: s * 2, z: 0 };
    seg({ d: 1.6, mv: { [porteur]: [2, s * 3] }, ballon: { porte: porteur }, cam: 'tele' });
    seg({ d: 1.4, mv: { [porteur]: [7, s * 1.5] }, ballon: { porte: porteur }, cam: 'tele' });
  } else if (a.a === 'perte') {
    // Le porteur file au but… et se fait prendre le ballon.
    const par = id(a.par);
    roles.add(par);
    fin[qui] = [3, s * 2.5]; fin[par] = [12.5, s * 1];
    balle = { x: 3.45, y: s * 2.5, z: 0 };
    seg({ d: 1.3, mv: { [qui]: [8.5, s * 1.6], [par]: [11, s * 1.4] }, ballon: { porte: qui }, cam: 'suivi' });
    seg({ d: 0.45, mv: { [qui]: [9.6, s * 1.3], [par]: [9.9, s * 1.1] }, ballon: { porte: qui }, etats: { [par]: { etat: 'tacle' } }, ev: [{ type: 'tacle', joueur: par, reussi: true }], cam: 'face' });
    seg({ d: 0.9, mv: { [qui]: [10.2, s * 0.8], [par]: [10.5, s * 0.6] }, ballon: { vol: [7.5, -s * 2.5, 0], h: 0 }, etats: { [qui]: { etat: 'sol' }, [par]: { etat: 'tacle' } }, cam: 'face', lisse: true });
    seg({ d: 1.2, ballon: { pose: [7.5, -s * 2.5, 0] }, etats: { [qui]: { etat: 'sol' } }, hum: { [qui]: 'decu' }, cam: 'reaction' });
  } else {
    // ---- Le but (ou l'occasion) ----
    const passeur = a.passeur ? id(a.passeur) : -1;
    if (passeur >= 0) roles.add(passeur);
    const defs = (a.dribble || []).map(id);
    for (const d of defs) roles.add(d);
    const loin = a.frappe === 'loin';
    const volee = a.frappe === 'volee';
    // Le départ.
    let q = loin ? [-1, s * 2] : [4, s * 2.5];
    if (passeur >= 0) { fin[passeur] = [-2, -s * 3]; fin[qui] = q; balle = { x: -1.55, y: -s * 3, z: 0 }; }
    else { fin[qui] = [q[0] - 3, q[1]]; balle = { x: q[0] - 2.55, y: q[1], z: 0 }; }
    defs.forEach((d, k) => { fin[d] = [13 + k * 1.5, s * (1 - k * 0.8)]; });
    // 1. La montée.
    if (passeur >= 0) {
      const rec = loin ? [3, s * 1.5] : volee ? [12.6, s * 1.6] : [10.6, s * 1.7];
      seg({ d: 1.3, mv: { [passeur]: [5, -s * 2.5], [qui]: [rec[0] - 1.2, rec[1] + s * 0.5] }, ballon: { porte: passeur }, cam: 'tele' });
      // 2. La passe.
      seg({ d: volee ? 0.8 : 0.55, mv: { [qui]: rec }, ballon: { vol: [rec[0] + 0.3, rec[1], volee ? 1.05 : 0], h: volee ? 2.4 : 0, par: passeur }, ev: [{ type: 'passe' }], cam: volee ? 'face' : 'tele' });
      q = rec;
    } else {
      seg({ d: 1.4, mv: { [qui]: q }, ballon: { porte: qui }, cam: 'suivi' });
    }
    // 3. Les dribbles.
    defs.forEach((d, k) => {
      const alt = k % 2 ? -1 : 1;
      seg({ d: 0.35, mv: { [qui]: [q[0] + 0.8, q[1]], [d]: [q[0] + 2.1, q[1]] }, ballon: { porte: qui }, cam: k === 0 ? 'face' : 'suivi' });
      const n = [q[0] + 2.6, clamp(q[1] - s * alt * 1.7, -6, 6)];
      seg({ d: 0.5, mv: { [qui]: n, [d]: [q[0] + 1.6, q[1] + s * alt * 0.6] }, ballon: { porte: qui }, etats: { [qui]: { spin: a.roulette ? 1 : 0 }, [d]: { etat: k === defs.length - 1 && a.chute !== false ? 'sol' : 'normal' } }, ev: [{ type: 'geste', nom: a.roulette ? 'roulette' : 'crochet' }], cam: 'suivi' });
      q = n;
    });
    // 4. L'arrêt sur image (la « vision ») : marqué juste avant la frappe.
    // La cible : le côté opposé au gardien.
    const cy = clamp(-Math.sign(q[1] || s) * 1, -1, 1);
    const CIBLES = { puissante: [cy * 0.95, 0.85], lucarne: [cy * 1.25, 1.75], enroulee: [cy * 1.3, 1.25], pointe: [cy * 0.55, 0.2], lob: [cy * 0.3, 1.55], volee: [cy * 1.05, 1.1], loin: [cy * 1.2, 1.5] };
    let [ty, tz] = CIBLES[a.frappe] || CIBLES.puissante;
    const issue = a.issue || 'but';
    if (issue === 'poteau') ty = cy * 1.5;
    if (issue === 'dehors') { ty = cy * 2.4; tz = Math.max(tz, 1.4); }
    const VIT = { puissante: 28, lucarne: 24, enroulee: 20, pointe: 26, lob: 11, volee: 25, loin: 27 };
    const L = Math.hypot(20 - q[0], ty - q[1]);
    const dTir = clamp(L / (VIT[a.frappe] || 24), 0.28, 1.6);
    // Un temps pour armer : on s'arrête net, le pied en arrière.
    seg({ d: 0.3, mv: { [qui]: [q[0] + 0.5, q[1]] }, ballon: { porte: qui }, cam: 'derriere' });
    q = [q[0] + 0.5, q[1]];
    const tVision = segs.reduce((t, x) => t + x.d, 0);
    marques.push({ t: tVision, type: 'vision', qui, cible: [20, ty, tz], de: [...q] });
    // 5. La frappe.
    const gy = issue === 'arret' ? ty : ty * 0.55;
    const plonge = { etat: Math.abs(gy) > 0.4 || tz > 1.2 ? 'plonge' : 'normal', vyPlonge: gy, haut: tz > 1.1 };
    if (a.frappe === 'lob') fin[gardien] = [16.5, q[1] * 0.3];
    const ev = [{ type: 'tir', puissance: a.frappe === 'lob' ? 0.3 : a.frappe === 'loin' || a.frappe === 'puissante' ? 1 : 0.7, geste: volee ? 'volee' : null }];
    if (issue === 'contre') {
      const bloc = defs.length ? defs[0] : eDef * 5 + 1;
      roles.add(bloc);
      seg({ d: 0.18, mv: { [bloc]: [q[0] + 1.3, q[1]] }, ballon: { vol: [q[0] + 1.1, q[1], 0.6], h: 0, par: qui }, ev, cam: 'derriere' });
      seg({ d: 0.8, ballon: { vol: [q[0] - 3, q[1] + s * 4, 0], h: 1.6 }, etats: { [bloc]: { etat: 'sol' } }, ev: [{ type: 'arret' }], cam: 'reaction', lisse: true });
    } else {
      const vise = [20.15, ty, tz];
      seg({ d: dTir, mv: { [gardien]: [19.25, clamp(gy, -1.4, 1.4)] }, ballon: { vol: vise, h: a.frappe === 'lob' ? 3.6 : a.frappe === 'loin' ? 0.8 : 0.15, courbe: a.frappe === 'enroulee' ? -cy * 1.6 : 0, par: qui }, etats: { [gardien]: plonge }, ev, cam: 'derriere' });
      if (issue === 'but') {
        seg({ d: 0.35, ballon: { vol: [20.95, ty * 0.92, tz * 0.7], h: 0 }, etats: { [gardien]: { ...plonge, etat: plonge.etat === 'plonge' ? 'sol' : 'normal' } }, ev: [{ type: 'but', equipe: eAtt }, { type: 'filet' }], cam: 'but', fige: true });
        const coin = [15.5, s * 7.5];
        const mv = { [qui]: coin };
        const hum = { [qui]: 'heros' };
        // Seuls les vrais coéquipiers fêtent : pas ceux qu'il vient de dribbler ni le gardien (à l'entraînement, ils sont du même club),
        // et dans un exercice (`seuls`, entre rivaux du même club), seul le passeur le rejoint.
        const battus = new Set([...defs, gardien]);
        for (let k = 0; k < 10; k++) if (k !== qui && Math.floor(k / 5) === eAtt && k % 5 && !battus.has(k) && (!seuls || k === passeur)) { mv[k] = [coin[0] - 2 - (k % 5) * 0.9, coin[1] - s * (1 + (k % 5) * 0.7)]; hum[k] = 'joie'; }
        for (let k = 0; k < 10; k++) if (k !== qui && (Math.floor(k / 5) === eDef || battus.has(k))) hum[k] = 'decu';
        seg({ d: 2.6, mv, ballon: { pose: [21.0, ty * 0.9, 0] }, etats: { [gardien]: { etat: 'sol' } }, hum, cam: 'celebration', lisse: true, fige: true });
      } else if (issue === 'arret') {
        seg({ d: 0.7, ballon: { vol: [16.5, ty + s * 4, 0], h: 1.4 }, etats: { [gardien]: { ...plonge, etat: 'sol' } }, ev: [{ type: 'arret' }], cam: 'but', lisse: true });
        seg({ d: 1.2, ballon: { pose: [16.5, ty + s * 4, 0] }, etats: { [gardien]: { etat: 'sol' } }, hum: { [qui]: 'decu' }, cam: 'reaction' });
      } else if (issue === 'poteau') {
        seg({ d: 0.7, ballon: { vol: [15, ty + s * 3.5, 0], h: 1 }, ev: [{ type: 'poteau' }], cam: 'but', lisse: true });
        seg({ d: 1.1, ballon: { pose: [15, ty + s * 3.5, 0] }, hum: { [qui]: 'decu' }, cam: 'reaction' });
      } else {
        seg({ d: 0.6, ballon: { vol: [23, ty * 1.3, tz * 0.6], h: 0.3 }, cam: 'but' });
        seg({ d: 1.1, ballon: { pose: [23.5, ty * 1.3, 0] }, hum: { [qui]: 'decu' }, cam: 'reaction' });
      }
    }
  }

  // Les temps de début, les événements.
  let t = 0;
  for (const x of segs) { x.t0 = t; t += x.d; for (const ev of x.ev || []) marques.push({ ...ev, t: x.t0 }); }
  const duree = t;
  marques.sort((m1, m2) => m1.t - m2.t);
  const absents = seuls ? new Set([...Array(10).keys()].filter((k) => !seuls.has(k))) : new Set();

  const segA = (tt) => { let k = 0; while (k < segs.length - 1 && tt >= segs[k].t0 + segs[k].d) k++; return segs[k]; };
  const posA = (k, tt) => {
    const x = segA(tt), u = clamp((tt - x.t0) / x.d, 0, 1);
    const w = x.lisse ? 1 - (1 - u) * (1 - u) : u;
    return [lerp(x.de[k][0], x.a[k][0], w), lerp(x.de[k][1], x.a[k][1], w)];
  };
  const balleA = (tt) => {
    const x = segA(tt), u = clamp((tt - x.t0) / x.d, 0, 1);
    const b = x.ballon || {};
    if (b.porte !== undefined) {
      const p = posA(b.porte, tt), p2 = posA(b.porte, tt - 0.06);
      let dx = p[0] - p2[0], dy = p[1] - p2[1];
      const n = Math.hypot(dx, dy);
      if (n < 1e-4) { dx = 1; dy = 0; } else { dx /= n; dy /= n; }
      return { x: p[0] + dx * 0.45, y: p[1] + dy * 0.45, z: 0, porteur: b.porte };
    }
    if (b.vol) {
      const w = x.lisse ? 1 - (1 - u) * (1 - u) : u;
      const z = lerp(x.b0.z, b.vol[2] ?? 0, w) + 4 * (b.h || 0) * w * (1 - w);
      return { x: lerp(x.b0.x, b.vol[0], w), y: lerp(x.b0.y, b.vol[1], w) + (b.courbe || 0) * 4 * w * (1 - w), z: Math.max(0, z), porteur: -1 };
    }
    if (b.pose) return { x: b.pose[0], y: b.pose[1], z: b.pose[2] ?? 0, porteur: -1 };
    return { x: x.b0.x, y: x.b0.y, z: x.b0.z, porteur: -1 };
  };

  /** La vue du match à l'instant t (repère du moteur : l'équipe 1 attaque vers x = −20). */
  function etat(tt) {
    tt = clamp(tt, 0, duree);
    const x = segA(tt);
    const b = balleA(tt), b2 = balleA(Math.max(0, tt - 0.03));
    const joueurs = [];
    for (let k = 0; k < 10; k++) {
      const p = posA(k, tt), p2 = posA(k, Math.max(0, tt - 0.05));
      const vx = (p[0] - p2[0]) / 0.05, vy = (p[1] - p2[1]) / 0.05;
      const v = Math.hypot(vx, vy);
      let dx = vx / (v || 1), dy = vy / (v || 1);
      if (v < 0.5) { const ex = b.x - p[0], ey = b.y - p[1], n = Math.hypot(ex, ey) || 1; dx = ex / n; dy = ey / n; }
      const st = x.etats?.[k] || {};
      const frappe = x.ballon?.par === k ? Math.max(0, 12 - (tt - x.t0) * 60) : 0;
      joueurs.push({
        x: p[0] * sens, y: p[1], vx: vx * sens, vy, dx: dx * sens, dy,
        etat: st.etat || 'normal', vyPlonge: st.vyPlonge || 0, haut: !!st.haut, frappe,
        spin: st.spin ? clamp((tt - x.t0) / x.d, 0, 1) * st.spin : 0, gesteType: st.spin ? 1 : 0, geste: st.spin ? 1 : 0, roul: 0,
        charge: 0, volee: 0, absent: absents.has(k),
      });
    }
    const humeurs = new Array(10).fill(null);
    for (const [k, h] of Object.entries(x.hum || {})) humeurs[k] = h;
    return {
      phase: 'jeu', joueurs, tab: false, actifs: [-1, -1],
      ballon: { x: b.x * sens, y: b.y, z: b.z, vx: (b.x - b2.x) / 0.03 * sens, vy: (b.y - b2.y) / 0.03, vz: (b.z - b2.z) / 0.03, porteur: b.porteur },
      humeurs, heros: Object.values(x.hum || {}).includes('heros') ? qui : -1,
    };
  }

  return { duree, segs, marques, etat, sens, qui, eAtt, camA: (tt) => segA(clamp(tt, 0, duree)).cam || 'tele' };
}

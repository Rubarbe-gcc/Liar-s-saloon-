/**
 * VESTIAIRE — la chorégraphie des actions de match (déterministe, sans le moteur du foot).
 * Une action du scénario ({ a: 'but', qui: 'noe', passeur: 'octave', dribble: ['toure'], frappe: 'lucarne', issue: 'but' })
 * devient une suite de segments : où va chaque joueur, ce que fait le ballon, ce qui se passe (tir, but, arrêt…)
 * et le plan de caméra conseillé. `etat(t)` donne la vue du match à l'instant t, dans le format du rendu 3D
 * de PLEIN STADE ({ joueurs, ballon, humeurs, heros }).
 *
 * Tout est écrit du point de vue de l'équipe qui attaque, vers le but en x = +20, puis retourné (x → −x)
 * quand c'est l'équipe 1 qui attaque. Terrain : x de −20 à 20, y de −10 à 10, buts de 3 m sur 2 m.
 */

export const ACTIONS = ['but', 'perte', 'course', 'duel'];
/** Les gestes du face-à-face (action 'duel'). */
export const GESTES = ['crochet', 'sombrero', 'petitpont', 'roulette', 'elastico', 'arc', 'talonnade', 'passement', 'grandpont', 'feinte', 'aveugle'];
export const FRAPPES = ['puissante', 'lucarne', 'enroulee', 'pointe', 'lob', 'volee', 'loin'];
export const ISSUES = ['but', 'arret', 'poteau', 'dehors', 'contre', 'perdu'];

const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Les places de départ, vues de l'équipe qui attaque (vers x = +20). */
const ATT = [[-17, 0], [-5, 0], [2, -4.5], [2, 4.5], [9, 0]];
const DEF = [[19.2, 0], [13, 0], [8, -3.5], [8, 3.5], [1, 1]];

/**
 * Construit l'action.
 * @param {object} a  l'action du scénario
 * @param {[string[], string[]]} effectifs  les clés des 5 joueurs de chaque équipe (dans l'ordre du club)
 * @param {{ joueurs: [number, number][], ballon: [number, number], porteur: number }} [depuis]  où en est le jeu (repère du moteur) :
 *   l'action part de là, sans téléporter personne. Celui qui lance l'action reçoit le ballon (passe d'un coéquipier),
 *   le récupère (sur l'adversaire, ou s'il traîne) ou l'a déjà ; puis tout se place en courant, et l'action s'adapte
 *   à l'endroit où il est (il ne recule jamais pour tirer de loin).
 */
export function choregraphie(a, effectifs, depuis = null) {
  const id = (cle) => {
    for (let e = 0; e < 2; e++) { const i = effectifs[e].indexOf(cle); if (i >= 0) return e * 5 + i; }
    throw new Error(`Vestiaire : joueur inconnu « ${cle} »`);
  };
  const qui = id(a.qui);
  const eAtt = Math.floor(qui / 5), eDef = 1 - eAtt;
  const sens = eAtt === 0 ? 1 : -1;
  // Où en est le jeu, dans le repère de l'attaque.
  const D = depuis ? depuis.joueurs.map(([x, y]) => [clamp(x * sens, -19.6, 19.6), clamp(y, -9.6, 9.6)]) : null;
  const B = depuis ? [clamp(depuis.ballon[0] * sens, -19.5, 19.5), clamp(depuis.ballon[1], -9.5, 9.5)] : null;
  const s = a.cote ?? (D ? (D[qui][1] >= 0 ? 1 : -1) : 1);
  // Celui qui a le ballon au début de l'action, et l'endroit d'où il part vraiment.
  const passeA = a.a === 'duel' && a.cloche ? (a.passeur ? id(a.passeur) : eAtt * 5 + (qui % 5 === 2 ? 3 : 2)) : -1;
  const h0 = a.a === 'but' && a.passeur ? id(a.passeur) : passeA >= 0 ? passeA : qui;
  const hp = depuis ? depuis.porteur ?? -1 : -1;
  const memeEquipe = hp >= 0 && Math.floor(hp / 5) === Math.floor(h0 / 5);
  const H = D ? (hp === h0 || memeEquipe ? D[h0] : B) : null;
  const gardien = a.gardien ? id(a.gardien) : eDef * 5;
  const seuls = a.seuls ? new Set(a.seuls.map(id)) : null;
  const roles = new Set([qui, gardien]);

  // Les places de départ (repère de l'attaque).
  const pos0 = [];
  for (let k = 0; k < 10; k++) { const e = Math.floor(k / 5), i = k % 5; pos0[k] = [...(e === eAtt ? ATT : DEF)[i]]; }
  pos0[gardien] = [19.2, 0];

  const segs = [];
  let fin = D ? D.map((p) => [...p]) : pos0.map((p) => [...p]);
  let balle = D ? { x: B[0], y: B[1], z: 0 } : { x: 0, y: 0, z: 0 };
  // Les places de départ des rôles : sans « depuis », on y met les joueurs ; avec, ils y vont en courant (la liaison).
  const cible = {};
  const place = (k, xy) => { cible[k] = [...xy]; if (!D) fin[k] = [...xy]; };
  const placeBalle = (b) => { if (!D) balle = b; };
  let lie = !D;
  // Un segment : d (s), mv { id: [x, y] }, ballon { porte: id } | { vol: [x, y, z], h, courbe, par } | { pose: [x, y, z] },
  // etats { id: { etat, vyPlonge, haut, spin } }, hum { id: humeur }, ev [{ type, … }] (au début), cam (plan conseillé), lisse (fin douce).
  const seg = (o) => {
    if (!lie) { lie = true; liaison(); }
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
      // Personne ne court plus vite qu'un sprinteur : au plus 8 m/s pour suivre le jeu.
      const vx = lerp(p[0], tx, 0.6) - p[0], vy = lerp(p[1], ty, 0.6) - p[1], n = Math.hypot(vx, vy), max = 8 * (o.d || 1);
      return n > max ? [p[0] + vx * max / n, p[1] + vy * max / n] : [p[0] + vx, p[1] + vy];
    });
    // Celui qui doit aller loin prend le temps d'y aller (9,5 m/s au plus) : on rallonge le moment.
    const loin = Math.max(0, ...Object.keys(mv).map((k) => Math.hypot(nf[k][0] - fin[k][0], nf[k][1] - fin[k][1])));
    if (o.d && loin / o.d > 9.5) o = { ...o, d: Math.min(loin / 9.5, o.d * 3) };
    segs.push({ ...o, de: fin, a: nf, b0: { ...balle } });
    fin = nf;
    if (o.ballon?.vol) balle = { x: o.ballon.vol[0], y: o.ballon.vol[1], z: o.ballon.vol[2] ?? 0 };
    else if (o.ballon?.pose) balle = { x: o.ballon.pose[0], y: o.ballon.pose[1], z: o.ballon.pose[2] ?? 0 };
    else if (o.ballon?.porte !== undefined) { const p = nf[o.ballon.porte]; balle = { x: p[0] + 0.45, y: p[1], z: 0 }; }
  };

  /** Du jeu en cours au début de l'action, sans coupure. */
  function liaison() {
    const loinDe = (mv) => Math.max(0, ...Object.entries(mv).map(([k, p]) => Math.hypot(p[0] - fin[k][0], p[1] - fin[k][1])));
    const duree = (mv, v = 7.5) => clamp(loinDe(mv) / v, 0.45, 3);
    const sans = (mv, k) => { const c = { ...mv }; delete c[k]; return c; };
    const t0 = cible[h0] || fin[h0];
    if (hp === h0) {
      if (loinDe(cible) > 0.3) seg({ d: duree(cible), mv: cible, ballon: { porte: h0 }, cam: 'tele', lisse: true });
    } else if (memeEquipe) {
      // Un coéquipier l'a : il la lui donne.
      const L = Math.hypot(t0[0] - fin[hp][0], t0[1] - fin[hp][1]);
      const mv = sans(cible, hp);
      seg({ d: Math.max(clamp(L / 14, 0.45, 1.4), duree(mv)), mv, ballon: { vol: [t0[0] + 0.45, t0[1], 0], h: L > 12 ? 1.6 : 0.1, par: hp }, ev: [{ type: 'passe' }], cam: 'tele' });
    } else {
      // L'adversaire l'a (ou il traîne) : il va le chercher et le prend.
      const bp = [B[0] - 0.5, B[1]];
      seg({ d: clamp(Math.hypot(bp[0] - fin[h0][0], bp[1] - fin[h0][1]) / 8, 0.35, 1.8), mv: { [h0]: bp }, ballon: hp >= 0 ? { porte: hp } : { pose: [B[0], B[1], 0] }, cam: 'tele' });
      seg({ d: 0.35, ballon: { porte: h0 }, etats: hp >= 0 ? { [hp]: { etat: 'sol' } } : {}, ev: hp >= 0 ? [{ type: 'tacle', joueur: h0, reussi: true }] : [], cam: 'tele' });
      if (loinDe(cible) > 0.3) seg({ d: duree(cible), mv: cible, ballon: { porte: h0 }, cam: 'tele', lisse: true });
    }
  }

  const marques = [];
  // Qui a le ballon à la fin (le vrai jeu repart de là) : { porteur } ou { engagement: équipe } après un but.
  let suite = { porteur: qui };
  if (a.a === 'course') {
    // Un temps de jeu sans enjeu : le porteur avance, les autres suivent.
    const porteur = qui;
    const x0 = H ? clamp(H[0], -12, 6) : -4, y0 = H ? clamp(H[1], -7, 7) : s * 2;
    place(porteur, [x0, y0]);
    placeBalle({ x: x0 + 0.4, y: y0, z: 0 });
    seg({ d: 1.6, mv: { [porteur]: [x0 + 6, lerp(y0, s * 3, 0.5)] }, ballon: { porte: porteur }, cam: 'tele' });
    seg({ d: 1.4, mv: { [porteur]: [x0 + 11, s * 1.5] }, ballon: { porte: porteur }, cam: 'tele' });
    suite = { porteur };
  } else if (a.a === 'perte') {
    // Le porteur file au but… et se fait prendre le ballon.
    const par = id(a.par);
    roles.add(par);
    const o = H ? clamp(H[0], -6, 7) - 3 : 0, y0 = H ? clamp(H[1], -6, 6) : s * 2.5;
    place(qui, [3 + o, y0]); place(par, [12.5 + o, s * 1]);
    placeBalle({ x: 3.45 + o, y: y0, z: 0 });
    seg({ d: 1.3, mv: { [qui]: [8.5 + o, lerp(y0, s * 1.6, 0.6)], [par]: [11 + o, s * 1.4] }, ballon: { porte: qui }, cam: 'suivi' });
    seg({ d: 0.45, mv: { [qui]: [9.6 + o, s * 1.3], [par]: [9.9 + o, s * 1.1] }, ballon: { porte: qui }, etats: { [par]: { etat: 'tacle' } }, ev: [{ type: 'tacle', joueur: par, reussi: true }], cam: 'face' });
    seg({ d: 0.9, mv: { [qui]: [10.2 + o, s * 0.8], [par]: [10.5 + o, s * 0.6] }, ballon: { vol: [7.5 + o, -s * 2.5, 0], h: 0 }, etats: { [qui]: { etat: 'sol' }, [par]: { etat: 'tacle' } }, cam: 'face', lisse: true });
    seg({ d: 1.2, ballon: { pose: [7.5 + o, -s * 2.5, 0] }, etats: { [qui]: { etat: 'sol' } }, hum: { [qui]: 'decu' }, cam: 'reaction' });
    suite = { porteur: par };
  } else if (a.a === 'duel') {
    // ---- Le face-à-face : l'attaquant (qui) et son défenseur (contre) s'arrêtent à deux mètres ; on se parle (marque « face »),
    // puis le geste technique de l'attaquant (son arme) : il passe… ou se fait prendre le ballon (issue 'perdu'). Jamais de but.
    const def = id(a.contre);
    roles.add(def);
    const geste = a.geste || 'crochet';
    const perdu = a.issue === 'perdu';
    // Le face-à-face se joue là où l'attaquant a le ballon (décalé vers l'avant ou l'arrière, jamais collé au but).
    const o = D ? clamp((a.cloche ? D[qui][0] - 1.1 : H[0]) - 3.5, -9, 2.5) : 0;
    let q = [7.4 + o, s * 2];
    place(def, [14 + o, s * 1.2]);
    // Les autres restent à l'écart du couloir du duel : ni dans le champ, ni devant la caméra.
    const ECART = [[[-14, 0], [-1, -s * 5.5], [3, -s * 7.5], [-5, -s * 3], [-3, s * 6.5]], [[19.2, 0], [15.5, -s * 5], [12.5, -s * 7.5], [17, s * 6.8], [6, -s * 6.5]]];
    // La passe aveugle : le coéquipier qui la reçoit est déjà lancé, pas au bout du terrain.
    if (geste === 'aveugle' && !perdu) { const cop = eAtt * 5 + (qui % 5 === 4 ? 3 : 4); roles.add(cop); place(cop, [7.5 + o, -s * 3.2]); }
    for (let k = 0; k < 10; k++) if (!roles.has(k) && k !== passeA) { const p = ECART[Math.floor(k / 5) === eAtt ? 0 : 1][k % 5]; place(k, k % 5 ? [p[0] + o, p[1]] : p); }
    if (a.cloche) {
      // Le ballon tombe du ciel (une passe en cloche) : l'amorti, le ballon meurt sur le pied.
      const pas = passeA;
      roles.add(pas);
      const pp = H ? [clamp(H[0], -16, q[0] - 7), clamp(H[1], -8, 8)] : [-7, -s * 3];
      place(pas, pp); place(qui, [4.6 + o, s * 2.8]);
      placeBalle({ x: pp[0] + 0.45, y: pp[1], z: 0 });
      seg({ fige: true, d: 1.35, mv: { [qui]: q, [def]: [12.8 + o, s * 1.4], [pas]: [pp[0] + 1, pp[1] * 0.9] }, ballon: { vol: [q[0] + 0.4, q[1], 0.35], h: 4.4, par: pas }, ev: [{ type: 'passe' }], cam: 'cloche' });
      seg({ fige: true, d: 0.5, mv: { [qui]: [q[0] + 0.25, q[1]] }, ballon: { pose: [q[0] + 0.62, q[1], 0] }, etats: { [qui]: { geste: 'amorti' } }, ev: [{ type: 'geste', nom: 'amorti' }], cam: 'face', lisse: true });
      q = [q[0] + 0.25, q[1]];
    } else {
      place(qui, [3.5 + o, s * 2.5]); placeBalle({ x: 3.95 + o, y: s * 2.5, z: 0 });
      seg({ fige: true, d: 1.15, mv: { [qui]: q, [def]: [12.8 + o, s * 1.4] }, ballon: { porte: qui }, cam: 'suivi' });
    }
    // Ils marchent l'un vers l'autre, puis plus rien ne bouge.
    const F = [11.4 + o, s * 1.75];
    seg({ fige: true, d: 0.9, mv: { [qui]: [9.3 + o, s * 1.8], [def]: F }, ballon: { porte: qui }, cam: 'duel', lisse: true });
    q = [9.3 + o, s * 1.8];
    marques.push({ t: segs.reduce((t, x) => t + x.d, 0), type: 'face', qui, contre: def });
    seg({ fige: true, d: 0.5, mv: { [qui]: [9.45 + o, s * 1.8] }, ballon: { porte: qui }, cam: 'duel' });
    q = [9.45 + o, s * 1.8];
    const geste1 = { type: 'geste', nom: geste };

    if (perdu) {
      // Il tente… le défenseur a tout lu : il glisse, le ballon file en touche.
      seg({ fige: true, d: 0.3, mv: { [qui]: [q[0] + 0.5, q[1] + s * 0.5] }, ballon: { porte: qui }, etats: { [qui]: { geste: geste === 'arc' ? 'arc' : 'amorti' } }, ev: [geste1], cam: 'duel' });
      seg({ fige: true, d: 0.45, mv: { [def]: [q[0] + 1, q[1] + s * 0.4] }, ballon: { vol: [q[0] - 1, q[1] + s * 4.5, 0], h: 0.3 }, etats: { [def]: { etat: 'tacle' } }, ev: [{ type: 'tacle', joueur: def, reussi: true }], cam: 'face' });
      seg({ fige: true, d: 1.3, ballon: { pose: [q[0] - 1, q[1] + s * 4.5, 0] }, etats: { [qui]: { etat: 'sol' } }, hum: { [qui]: 'decu', [def]: 'joie' }, cam: 'reaction', lisse: true });
      suite = { porteur: def };
    } else {
      const [dx, dy] = F;
      if (geste === 'sombrero') {
        // Le ballon passe par-dessus sa tête, l'attaquant le contourne et le récupère derrière.
        seg({ fige: true, d: 0.62, mv: { [qui]: [dx - 0.2, dy + s * 1.1] }, ballon: { vol: [dx + 1.6, dy - s * 0.1, 0], h: 2.1 }, etats: { [qui]: { geste: 'arc' } }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.42, mv: { [qui]: [dx + 1.3, dy] }, ballon: { pose: [dx + 1.6, dy - s * 0.1, 0] }, cam: 'suivi' });
      } else if (geste === 'petitpont') {
        // Entre ses jambes.
        seg({ fige: true, d: 0.36, mv: { [qui]: [dx - 0.1, dy + s * 1.1] }, ballon: { vol: [dx + 1.5, dy, 0], h: 0 }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.42, mv: { [qui]: [dx + 1.2, dy] }, ballon: { pose: [dx + 1.5, dy, 0] }, cam: 'suivi' });
      } else if (geste === 'roulette') {
        // Un tour complet sur le ballon ; le défenseur plonge dans le vide.
        seg({ fige: true, d: 0.6, mv: { [qui]: [dx, dy + s * 1.2], [def]: [dx - 0.5, dy - s * 0.2] }, ballon: { porte: qui }, etats: { [qui]: { spin: 1 }, [def]: { etat: 'tacle' } }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.3, mv: { [qui]: [dx + 1.2, dy + s * 0.6] }, ballon: { porte: qui }, etats: { [def]: { etat: 'sol' } }, cam: 'suivi' });
      } else if (geste === 'elastico') {
        // Il montre l'extérieur, revient à l'intérieur d'un coup de fouet : le défenseur part du mauvais côté et tombe.
        seg({ fige: true, d: 0.2, mv: { [qui]: [q[0] + 0.25, q[1] - s * 0.45], [def]: [dx, dy - s * 0.7] }, ballon: { porte: qui }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.24, mv: { [qui]: [dx - 0.3, dy + s * 1.15] }, ballon: { porte: qui }, etats: { [def]: { etat: 'sol' } }, cam: 'duel' });
        seg({ fige: true, d: 0.3, mv: { [qui]: [dx + 1.1, dy + s * 0.8] }, ballon: { porte: qui }, etats: { [def]: { etat: 'sol' } }, cam: 'suivi' });
      } else if (geste === 'arc') {
        // L'arc-en-ciel : le talon fouette le ballon dans son dos, par-dessus les deux têtes.
        seg({ fige: true, d: 0.32, mv: { [qui]: [q[0] + 0.35, q[1]] }, ballon: { porte: qui }, etats: { [qui]: { geste: 'arc' } }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.7, mv: { [qui]: [dx + 0.3, dy + s * 0.95] }, ballon: { vol: [dx + 2.2, dy, 0], h: 2.5 }, cam: 'duel' });
        seg({ fige: true, d: 0.35, mv: { [qui]: [dx + 1.9, dy + s * 0.2] }, ballon: { pose: [dx + 2.2, dy, 0] }, cam: 'suivi' });
      } else if (geste === 'talonnade') {
        // Il tourne le dos, une talonnade dans la course du défenseur, et il file de l'autre côté.
        seg({ fige: true, d: 0.34, mv: { [qui]: [q[0] + 0.6, q[1]] }, ballon: { vol: [dx + 1.2, dy - s * 1.4, 0], h: 0.25 }, etats: { [qui]: { spin: 0.5 } }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.5, mv: { [qui]: [dx + 1, dy - s * 1.3] }, ballon: { pose: [dx + 1.2, dy - s * 1.4, 0] }, cam: 'suivi' });
      } else if (geste === 'passement') {
        // Les jambes passent au-dessus du ballon, trois fois ; le défenseur suit… de moins en moins.
        for (let k = 0; k < 3; k++) seg({ fige: true, d: 0.2, mv: { [qui]: [q[0] + 0.15 * (k + 1), q[1] + s * (k % 2 ? 0.35 : -0.35)], [def]: [dx, dy + s * (k % 2 ? 0.25 : -0.25)] }, ballon: { porte: qui }, etats: { [qui]: { geste: 'amorti' } }, ev: k ? [] : [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.42, mv: { [qui]: [dx + 0.6, dy + s * 1.15] }, ballon: { porte: qui }, cam: 'suivi' });
      } else if (geste === 'grandpont') {
        // Il pousse le ballon d'un côté, passe de l'autre, et gagne la course.
        seg({ fige: true, d: 0.34, mv: { [qui]: [dx - 0.2, dy + s * 1.8] }, ballon: { vol: [dx + 4, dy - s * 1.4, 0], h: 0.1 }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.62, mv: { [qui]: [dx + 3.6, dy - s * 1.2], [def]: [dx + 1.6, dy - s * 0.6] }, ballon: { pose: [dx + 4, dy - s * 1.4, 0] }, cam: 'suivi' });
      } else if (geste === 'feinte') {
        // Il arme la frappe ; le défenseur se jette pour contrer… dans le vide.
        seg({ fige: true, d: 0.32, mv: { [def]: [dx - 1.1, dy - s * 0.1] }, ballon: { porte: qui }, etats: { [qui]: { geste: 'arme' }, [def]: { etat: 'tacle' } }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.34, mv: { [qui]: [dx - 0.5, dy + s * 1.3] }, ballon: { porte: qui }, etats: { [def]: { etat: 'sol' } }, cam: 'suivi' });
      } else if (geste === 'aveugle') {
        // La passe sans regarder : le ballon passe à côté du défenseur, droit dans la course d'un coéquipier.
        const cop = eAtt * 5 + (qui % 5 === 4 ? 3 : 4);
        roles.add(cop);
        seg({ fige: true, d: 0.55, mv: { [cop]: [dx + 3.4, -s * 2.4] }, ballon: { vol: [dx + 3.6, -s * 2.4, 0], h: 0, par: qui }, ev: [geste1, { type: 'passe' }], cam: 'duel' });
        seg({ fige: true, d: 0.9, mv: { [cop]: [dx + 6.4, -s * 1.6] }, ballon: { porte: cop }, cam: 'suivi', lisse: true });
        suite = { porteur: cop };
      } else {
        // Le crochet.
        seg({ fige: true, d: 0.36, mv: { [qui]: [dx - 0.4, dy + s * 1.4], [def]: [dx - 0.4, dy - s * 0.2] }, ballon: { porte: qui }, etats: { [def]: { etat: 'tacle' } }, ev: [geste1], cam: 'duel' });
        seg({ fige: true, d: 0.3, mv: { [qui]: [dx + 0.8, dy + s * 0.9] }, ballon: { porte: qui }, etats: { [def]: { etat: 'sol' } }, cam: 'suivi' });
      }
      if (geste !== 'aveugle') {
        const gardien = eDef * 5;
        roles.add(gardien);
        if (a.tir) {
          // Il file au but et frappe : arrêt, poteau ou à côté (le scénario décide des buts, pas les face-à-face).
          const p0 = fin[qui];
          const pt = [Math.min(16, p0[0] + 2.4), clamp(p0[1] * 0.6, -4, 4)];
          seg({ fige: true, d: 0.55, mv: { [qui]: pt }, ballon: { porte: qui }, cam: 'derriere' });
          const cy = pt[1] > 0 ? -1 : 1;
          const vise = a.tir === 'dehors' ? [20.3, cy * 2.3, 1.3] : a.tir === 'poteau' ? [20.1, cy * 1.5, 1] : [20.1, cy * 0.9, 1.1];
          seg({ fige: true, d: 0.42, mv: { [gardien]: [19.25, cy * 0.85] }, ballon: { vol: vise, h: 0.2, par: qui }, etats: { [gardien]: { etat: 'plonge', vyPlonge: cy * 0.9, haut: true } }, ev: [{ type: 'tir', puissance: 0.9 }], cam: 'derriere' });
          if (a.tir === 'arret') seg({ fige: true, d: 0.8, ballon: { vol: [16.5, cy * 5, 0], h: 1.3 }, etats: { [gardien]: { etat: 'sol' } }, ev: [{ type: 'arret' }], cam: 'but', lisse: true });
          else if (a.tir === 'poteau') seg({ fige: true, d: 0.8, ballon: { vol: [15.5, cy * 4, 0], h: 1 }, etats: { [gardien]: { etat: 'sol' } }, ev: [{ type: 'poteau' }], cam: 'but', lisse: true });
          else seg({ fige: true, d: 0.7, ballon: { vol: [23.5, cy * 3, 0.4], h: 0.3 }, etats: { [gardien]: { etat: 'sol' } }, cam: 'but', lisse: true });
          seg({ fige: true, d: 0.9, hum: { [qui]: 'decu' }, cam: 'reaction' });
          suite = { porteur: gardien };
        } else {
          seg({ fige: true, d: 1.0, mv: { [qui]: [Math.min(16.5, fin[qui][0] + 3.6), clamp(fin[qui][1] * 0.5, -5, 5)] }, ballon: { porte: qui }, hum: { [def]: 'decu' }, cam: 'suivi', lisse: true });
        }
      }
    }
  } else {
    // ---- Le but (ou l'occasion) ----
    const passeur = a.passeur ? id(a.passeur) : -1;
    if (passeur >= 0) roles.add(passeur);
    const defs = (a.dribble || []).map(id);
    for (const d of defs) roles.add(d);
    const loin = a.frappe === 'loin';
    const volee = a.frappe === 'volee';
    const nd = defs.length;
    // Là où part la frappe : dans la surface (de 7 à 9 m du but), de loin seulement si l'histoire le veut.
    const xTir = loin ? 4.5 : volee ? 13 : 12;
    const pas = (x0) => clamp((15.8 - x0) / Math.max(1, nd), 1.2, 2.6);
    // Le départ.
    let q, monte, passe = null;
    if (passeur >= 0) {
      const pp = H ? [clamp(H[0], -16, 16), clamp(H[1], -8, 8)] : [-2, -s * 3];
      place(passeur, pp); placeBalle({ x: pp[0] + 0.45, y: pp[1], z: 0 });
      if (!D) fin[qui] = loin ? [-1, s * 2] : [4, s * 2.5];
      // Il reçoit devant lui (ou en retrait si le passeur est déjà au fond).
      const xr = loin ? Math.max(3, Math.min(pp[0] + 4, 6)) : volee ? 12.6 : clamp(xTir - 1.4 - nd * 2.2, 3, 11);
      const rec = [xr, s * (loin ? 1.5 : 1.7)];
      const avance = [clamp(Math.max(pp[0] + 2.5, Math.min(5, xr - 4)), -16, 16.5), lerp(pp[1], -s * 2.5, 0.4)];
      const mv = { [passeur]: avance, [qui]: [rec[0] - 1.2, rec[1] + s * 0.5] };
      monte = () => {
        const loinDe = Math.max(Math.hypot(avance[0] - fin[passeur][0], avance[1] - fin[passeur][1]), Math.hypot(mv[qui][0] - fin[qui][0], mv[qui][1] - fin[qui][1]));
        seg({ d: clamp(loinDe / 6.5, 1, 2.6), mv, ballon: { porte: passeur }, cam: 'tele' });
      };
      passe = () => seg({ d: volee ? 0.8 : 0.55, mv: { [qui]: rec }, ballon: { vol: [rec[0] + 0.3, rec[1], volee ? 1.05 : 0], h: volee ? 2.4 : 0, par: passeur }, ev: [{ type: 'passe' }], cam: volee ? 'face' : 'tele' });
      q = rec;
    } else {
      // Il a le ballon : il part d'où il est et va vers le but (jamais en arrière).
      const x0 = xTir - 0.5 - nd * pas(xTir - 0.5 - nd * 2.6);
      const st = H ? [clamp(H[0], -17, 16), clamp(H[1], -8, 8)] : [x0 - 3, s * 2.5];
      place(qui, st); placeBalle({ x: st[0] + 0.45, y: st[1], z: 0 });
      q = [loin ? Math.max(st[0] + 1, Math.min(x0, 6)) : clamp(Math.max(x0, st[0] + 1), -15, 15.8 - nd * 1.2), clamp(lerp(st[1], s * 2.5, 0.5), -6, 6)];
      const qq = q;
      monte = () => seg({ d: clamp(Math.hypot(qq[0] - fin[qui][0], qq[1] - fin[qui][1]) / 6.5, 0.6, 2.8), mv: { [qui]: qq }, ballon: { porte: qui }, cam: 'suivi' });
    }
    // Le gardien sur sa ligne, celui qui contre déjà près du tireur.
    if (D) place(gardien, [19.2, clamp(q[1] * 0.25, -1.2, 1.2)]);
    if (a.issue === 'contre' && !defs.length && D) place(eDef * 5 + 1, [Math.min(17, q[0] + 4), q[1] * 0.6]);
    // Les dribblés l'attendent sur sa route (placés avant que rien ne bouge : ils y vont pendant la liaison).
    const step = pas(q[0]);
    defs.forEach((d, k) => place(d, [q[0] + 2.1 + k * step, clamp(q[1] * 0.5 + s * (1 - k * 0.8), -7, 7)]));
    // 1. La montée, 2. la passe.
    monte();
    if (passe) passe();
    // 3. Les dribbles.
    defs.forEach((d, k) => {
      const alt = k % 2 ? -1 : 1;
      seg({ d: 0.35, mv: { [qui]: [q[0] + 0.8, q[1]], [d]: [q[0] + 2.1, q[1]] }, ballon: { porte: qui }, cam: k === 0 ? 'face' : 'suivi' });
      const n = [Math.min(16.3, q[0] + step), clamp(q[1] - s * alt * 1.7, -6, 6)];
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
      suite = { porteur: bloc };
    } else {
      const vise = [20.15, ty, tz];
      seg({ d: dTir, mv: { [gardien]: [19.25, clamp(gy, -1.4, 1.4)] }, ballon: { vol: vise, h: a.frappe === 'lob' ? 3.6 : a.frappe === 'loin' ? 0.8 : 0.15, courbe: a.frappe === 'enroulee' ? -cy * 1.6 : 0, par: qui }, etats: { [gardien]: plonge }, ev, cam: 'derriere' });
      suite = { porteur: gardien };
      if (issue === 'but') {
        suite = { engagement: eDef };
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
      const st = x.etats?.[k] || {}, u = clamp((tt - x.t0) / x.d, 0, 1);
      const frappe = x.ballon?.par === k ? Math.max(0, 12 - (tt - x.t0) * 60) : 0;
      joueurs.push({
        x: p[0] * sens, y: p[1], vx: vx * sens, vy, dx: dx * sens, dy,
        etat: st.etat || 'normal', vyPlonge: st.vyPlonge || 0, haut: !!st.haut, frappe,
        spin: st.spin ? u * st.spin : 0, gesteType: st.geste === 'arc' ? 2 : st.spin ? 1 : 0, geste: st.geste === 'arc' ? 22 - u * 12 : st.spin ? 1 : 0, roul: st.spin ? u : 0,
        charge: st.geste === 'amorti' || st.geste === 'arme' ? Math.sin(u * Math.PI) : 0, volee: 0, absent: absents.has(k),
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

  return { duree, segs, marques, etat, sens, qui, eAtt, suite, contre: a.a === 'duel' ? id(a.contre) : -1, camA: (tt) => segA(clamp(tt, 0, duree)).cam || 'tele' };
}

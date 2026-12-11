/**
 * VESTIAIRE — le contact entre les joueurs et les gestes propres à chacun, par-dessus les poses du rendu 3D de PLEIN STADE
 * (option `retouche` de creerRendu, appelée pour chaque joueur à chaque image).
 *
 * Contacts (lus dans la vue du match, rien n'est changé dans le moteur) :
 * - le porteur et son défenseur collé : épaule contre épaule, le porteur protège le ballon du bras, le défenseur pousse,
 *   la main dans le dos, et glisse la jambe pour piquer le ballon ; les corps se touchent (on rapproche les deux joueurs) ;
 * - le ballon libre : les deux plus proches se le disputent, jambes tendues, épaules qui se cognent ;
 * - le ballon en l'air : ceux qui sont dessous sautent, bras levés, et se gênent ;
 * - à la course, deux adversaires côte à côte se donnent des coups d'épaule ;
 * - celui qui perd le ballon dans un contact trébuche.
 * Gestes (l'arme de chaque joueur, PERSOS[cle].arme) : dribble (passements de jambes, le corps qui ondule), vitesse (couché vers
 * l'avant, les bras qui moulinent), défense (le Verrou : très bas, les bras en grand), passe (la tête qui balaie, le doigt qui
 * montre où ira le ballon), vision (le Dernier Pas : à l'affût près du but), frappe (l'armé démesuré), volée (la jambe levée
 * vers le ballon qui tombe), miroir (il copie le porteur, en miroir).
 */

const doux = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * @param {string[]} armes  l'arme des 10 joueurs (dans l'ordre du rendu), ou null
 * @param {{ choc?: (force: number) => void }} o  choc : un bruit de contact
 */
export function creerContacts(armes, o = {}) {
  let vueVue = null, tVu = -1;
  let liens = new Map();      // i → { autre, role: 'porteur' | 'defenseur' | 'dispute' | 'epaule', d }
  let tetes = new Set();      // ceux qui sautent pour un ballon aérien
  let porteurAvant = -1, avantLien = -1;
  let dernierChoc = 0;

  /** Les liens de l'image (calculés une fois, au premier joueur). */
  function analyser(v, t) {
    liens = new Map(); tetes = new Set();
    const J = v.joueurs, b = v.ballon;
    const libre = (k) => J[k] && !J[k].absent && J[k].etat !== 'sol' && J[k].etat !== 'tacle' && J[k].etat !== 'plonge';
    const champ = (k) => k % 5 !== 0;
    const c = b.porteur;
    if (c >= 0 && libre(c)) {
      // Le défenseur le plus proche du porteur.
      let best = -1, bd = 1.7;
      for (let k = 0; k < 10; k++) {
        if (Math.floor(k / 5) === Math.floor(c / 5) || !libre(k) || !champ(k)) continue;
        const d = dist(J[k], J[c]);
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) { liens.set(c, { autre: best, role: 'porteur', d: bd }); liens.set(best, { autre: c, role: 'defenseur', d: bd }); }
    } else if (c < 0 && b.z < 0.6) {
      // Le ballon libre : le plus proche de chaque équipe, s'ils sont tous deux dessus.
      const pres = [0, 1].map((e) => {
        let best = -1, bd = 1.6;
        for (let k = e * 5 + 1; k < e * 5 + 5; k++) { if (!libre(k)) continue; const d = dist(J[k], b); if (d < bd) { bd = d; best = k; } }
        return best;
      });
      if (pres[0] >= 0 && pres[1] >= 0 && dist(J[pres[0]], J[pres[1]]) < 1.8) {
        const d = dist(J[pres[0]], J[pres[1]]);
        liens.set(pres[0], { autre: pres[1], role: 'dispute', d }); liens.set(pres[1], { autre: pres[0], role: 'dispute', d });
      }
    }
    if (b.z > 0.9 && b.z < 2.9 && c < 0) {
      for (let k = 0; k < 10; k++) if (libre(k) && champ(k) && dist(J[k], b) < 1.3) tetes.add(k);
    }
    // À la course, côte à côte.
    for (let k = 1; k < 5; k++) {
      if (liens.has(k) || !libre(k)) continue;
      for (let m = 6; m < 10; m++) {
        if (liens.has(m) || !libre(m)) continue;
        const d = dist(J[k], J[m]);
        const vk = Math.hypot(J[k].vx, J[k].vy), vm = Math.hypot(J[m].vx, J[m].vy);
        if (d < 1.15 && vk > 3 && vm > 3) { liens.set(k, { autre: m, role: 'epaule', d }); liens.set(m, { autre: k, role: 'epaule', d }); break; }
      }
    }
    // Le porteur qui perd le ballon dans un contact trébuche.
    if (porteurAvant >= 0 && c !== porteurAvant && avantLien >= 0 && (c === avantLien || c < 0)) {
      const f = figures[porteurAvant];
      if (f) f.trebuche = 0.75;
    }
    porteurAvant = c;
    avantLien = c >= 0 && liens.get(c)?.role === 'porteur' ? liens.get(c).autre : -1;
    // Un bruit de contact quand deux corps se touchent fort.
    if (o.choc && t - dernierChoc > 0.9) {
      for (const [, l] of liens) if (l.d < 0.85 && l.role !== 'epaule') { o.choc(0.6); dernierChoc = t; break; }
    }
  }

  const figures = [];

  /** La retouche d'un joueur (option `retouche` de creerRendu). */
  return function retouche(f, P, i, v, dt, t) {
    figures[i] = f;
    if (v !== vueVue || t !== tVu) { vueVue = v; tVu = t; analyser(v, t); }
    const p = v.joueurs[i];
    if (!f.dec) f.dec = { x: 0, z: 0 };
    let cx = 0, cz = 0;   // le décalage voulu (pour que les corps se touchent)
    const rot = f.racine.rotation.y;
    // Le repère du joueur : où est l'autre (lx > 0 : du côté du bras A ; lz > 0 : devant).
    const local = (q) => {
      const wx = q.x - p.x, wz = -q.y + p.y;
      return { lx: wx * Math.cos(rot) - wz * Math.sin(rot), lz: wx * Math.sin(rot) + wz * Math.cos(rot), wx, wz };
    };
    const vit = Math.hypot(p.vx, p.vy);
    const pulse = 0.5 + 0.5 * Math.sin(t * 6.5 + i * 1.7);   // la bousculade
    const debout = p.etat !== 'sol' && p.etat !== 'tacle' && p.etat !== 'plonge' && !(p.frappe > 0) && !(p.volee > 0);
    const arme = armes?.[i];
    const porteur = v.ballon.porteur === i;
    f.tete.rotation.y *= 0.85;

    const l = liens.get(i);
    if (l && debout) {
      const q = v.joueurs[l.autre];
      const { lx, lz, wx, wz } = local(q);
      const sd = lx >= 0 ? 1 : -1;
      const n = Math.hypot(wx, wz) || 1;
      // Les corps se touchent : on rapproche les deux joueurs (chacun fait la moitié du chemin).
      const vise = l.role === 'epaule' ? 0.5 : 0.6;
      const k = Math.max(0, Math.min(0.4, (l.d - vise) / 2));
      cx = (wx / n) * k; cz = (wz / n) * k;
      const coup = l.role === 'epaule' ? doux((pulse - 0.6) / 0.4) : pulse;
      if (l.role === 'porteur') {
        // Il protège le ballon : penché vers l'autre, le bras tendu qui le tient à distance, plus bas sur ses appuis.
        P.torseZ = -sd * (0.16 + 0.1 * coup);
        P.by = Math.min(P.by, 0.87); P.genouA += 0.18; P.genouB += 0.18; P.hancheA -= 0.1; P.hancheB -= 0.1;
        if (sd > 0) { P.epAz = 0.95; P.epAx = lz < 0 ? 0.45 : -0.35; P.coudeA = -0.35; }
        else { P.epBz = -0.95; P.epBx = lz < 0 ? 0.45 : -0.35; P.coudeB = -0.35; }
      } else if (l.role === 'defenseur') {
        // Il pousse de l'épaule, la main dans le dos du porteur, et pique le ballon de la jambe de temps en temps.
        P.torseZ = -sd * (0.22 + 0.12 * coup); P.torse = Math.max(P.torse, 0.28);
        P.by = Math.min(P.by, 0.86); P.genouA += 0.25; P.genouB += 0.25;
        if (sd > 0) { P.epAx = -0.95; P.epAz = 0.55; P.coudeA = -0.25; } else { P.epBx = -0.95; P.epBz = -0.55; P.coudeB = -0.25; }
        const pique = doux((Math.sin(t * 3.1 + i) - 0.55) / 0.45);
        if (pique > 0) { if (sd > 0) { P.hancheA = -1.0 * pique; P.genouA = 0.15; } else { P.hancheB = -1.0 * pique; P.genouB = 0.15; } }
      } else if (l.role === 'dispute') {
        // Le ballon libre : la jambe tendue vers lui, l'épaule dans l'autre.
        P.torseZ = -sd * (0.25 + 0.12 * coup); P.torse = Math.max(P.torse, 0.3);
        const jambe = doux((Math.sin(t * 5 + i * 2) + 0.2) / 0.8);
        if (sd > 0) { P.hancheB = -0.95 * jambe; P.genouB = 0.2; P.epAz = 0.7; } else { P.hancheA = -0.95 * jambe; P.genouA = 0.2; P.epBz = -0.7; }
      } else if (l.role === 'epaule') {
        // Côte à côte à la course : le coup d'épaule, bras collé.
        P.torseZ = -sd * 0.32 * coup;
        if (sd > 0) { P.epAz = 0.05; P.epAx *= 0.4; } else { P.epBz = -0.05; P.epBx *= 0.4; }
        cx += (wx / n) * 0.12 * coup; cz += (wz / n) * 0.12 * coup;
      }
    }

    // Le duel aérien : il saute, les bras levés, la tête en arrière vers le ballon.
    if (tetes.has(i) && debout) {
      const b = v.ballon;
      const h = Math.min(0.48, Math.max(0, (b.z - 0.7) * 0.32));
      Object.assign(P, { y: h, genouA: 0.9, genouB: 0.5, hancheA: -0.5, hancheB: 0.1, epAz: 1.5, epBz: -1.5, epAx: -0.5, epBx: -0.5, coudeA: -0.6, coudeB: -0.6, tete: -0.45, torse: -0.05 });
      for (const m of tetes) if (m !== i && Math.floor(m / 5) !== Math.floor(i / 5)) {
        const { lx, wx, wz } = local(v.joueurs[m]);
        P.torseZ = -(lx >= 0 ? 1 : -1) * 0.3;
        const n = Math.hypot(wx, wz) || 1, d = n;
        const k = Math.max(0, Math.min(0.35, (d - 0.55) / 2));
        cx = (wx / n) * k; cz = (wz / n) * k;
      }
    }

    // Les gestes de son arme.
    if (debout && arme) {
      const J = v.joueurs;
      const pres = (e, r) => { for (let k = e * 5 + 1; k < e * 5 + 5; k++) if (!J[k].absent && dist(J[k], p) < r) return k; return -1; };
      const adv = 1 - Math.floor(i / 5);
      if (arme === 'dribble' && porteur && pres(adv, 3.2) >= 0) {
        // Le dribble sauvage : passements de jambes, le corps qui ondule, les bras écartés.
        const u = t * 9 + i;
        P.hancheA = -0.55 * Math.max(0, Math.sin(u)); P.hancheB = -0.55 * Math.max(0, -Math.sin(u));
        P.genouA = 0.35 + 0.4 * Math.max(0, Math.sin(u)); P.genouB = 0.35 + 0.4 * Math.max(0, -Math.sin(u));
        P.torseZ += Math.sin(t * 4.5 + i) * 0.28; P.epAz = 0.75; P.epBz = -0.75; P.by = Math.min(P.by, 0.86);
      } else if (arme === 'vitesse' && vit > 5) {
        // La ligne droite : couché vers l'avant, les bras qui moulinent.
        P.torse += 0.22; P.epAx *= 1.45; P.epBx *= 1.45; P.coudeA = -1.6; P.coudeB = -1.6; P.tete = -0.25;
      } else if (arme === 'defense' && !porteur && v.ballon.porteur >= 0 && Math.floor(v.ballon.porteur / 5) === adv && dist(J[v.ballon.porteur], p) < 4.5) {
        // Le Verrou : très bas, les bras en grand, il ferme tout.
        P.by = Math.min(P.by, 0.8); P.genouA += 0.45; P.genouB += 0.45; P.hancheA -= 0.3; P.hancheB -= 0.3;
        P.torse = Math.max(P.torse, 0.38); P.epAz = Math.max(P.epAz, 1.05); P.epBz = Math.min(P.epBz, -1.05); P.epAx = -0.3; P.epBx = -0.3;
      } else if (arme === 'passe' && porteur) {
        // La passe prédictive : la tête balaie le terrain, le doigt montre où ira le ballon.
        f.tete.rotation.y = Math.sin(t * 2.2 + i) * 0.75;
        if (!l) { P.epAx = -1.35; P.epAz = 0.35; P.coudeA = -0.05; }
      } else if (arme === 'vision' && !porteur) {
        // Le Dernier Pas : près du but adverse, à l'affût, penché, les bras en arrière, prêt à partir.
        const versBut = adv === 1 ? p.x : -p.x;
        if (versBut > 9) { P.torse = Math.max(P.torse, 0.32); P.epAx = Math.max(P.epAx, 0.45); P.epBx = Math.max(P.epBx, 0.45); P.coudeA = -0.3; P.coudeB = -0.3; P.tete = -0.2; P.by = Math.min(P.by, 0.88); }
      } else if (arme === 'miroir' && !porteur && v.ballon.porteur >= 0 && Math.floor(v.ballon.porteur / 5) === adv) {
        // Le miroir : il copie le porteur, en miroir (le buste, les bras).
        const fq = figures[v.ballon.porteur];
        if (fq && dist(J[v.ballon.porteur], p) < 3.5) {
          const a = fq.actuel;
          Object.assign(P, { torseZ: -a.torseZ, epAz: -a.epBz, epBz: -a.epAz, epAx: a.epBx, epBx: a.epAx, torse: a.torse, by: a.by });
        }
      } else if (arme === 'volee' && !porteur && v.ballon.z > 0.5 && v.ballon.z < 1.6 && dist(v.ballon, p) < 1.6) {
        // La volée : la jambe se lève vers le ballon qui tombe.
        Object.assign(P, { hancheB: -1.35, genouB: 0.25, torse: -0.15, epAz: 1.1, epBz: -1.1 });
      }
    }
    if (arme === 'frappe' && p.frappe > 0) {
      // La frappe totale : l'armé démesuré, les bras jetés, le buste qui vrille.
      const u = 1 - p.frappe / 16;
      P.hancheB *= 1.25; P.epAz = 1.45; P.epBz = -1.25; P.torseZ = Math.sin(u * Math.PI) * 0.3; P.tete = 0.15;
    }

    // Il trébuche : il a perdu le ballon dans le contact.
    if (f.trebuche > 0) {
      f.trebuche -= dt;
      const u = Math.max(0, f.trebuche) / 0.75;
      const s = Math.sin(u * Math.PI);
      P.torse += 0.65 * s; P.epAz = 1.3 * s + P.epAz * (1 - s); P.epBz = -1.3 * s + P.epBz * (1 - s); P.epAx = -0.7 * s; P.epBx = -0.4 * s;
      P.hancheA = -0.7 * s; P.genouA = 0.2; P.y -= 0.05 * s; P.tete = 0.35 * s;
    }

    // Le décalage, en douceur.
    const kk = Math.min(1, dt * 7);
    f.dec.x += (cx - f.dec.x) * kk; f.dec.z += (cz - f.dec.z) * kk;
    f.racine.position.x += f.dec.x; f.racine.position.z += f.dec.z;
  };
}

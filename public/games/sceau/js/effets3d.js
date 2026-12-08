/**
 * SCEAU — les effets : un grand nuage de particules (additif), les éclairs
 * (des tubes en zigzag), les ondes de choc (anneaux), les éclats de lumière,
 * les débris qui tombent et les images rémanentes de l'esquive.
 *
 * Tout ici est décoratif : le hasard de Math.random() n'a aucun effet sur le
 * combat (le moteur, lui, est déterministe).
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

const R = Math.random;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Du moteur (x, y au sol, z en hauteur) à la 3D (y en haut). */
export const vers3d = (x, y, z = 0) => V(x, z, y);

function texteLueur() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.25, 'rgba(255,255,255,.6)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
export const LUEUR = texteLueur();

export function creerEffets(scene, qualite = 'haute') {
  const MAX = qualite === 'basse' ? 1500 : qualite === 'moyenne' ? 2800 : 4500;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), taille = new Float32Array(MAX), alpha = new Float32Array(MAX);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('taille', new THREE.BufferAttribute(taille, 1));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const matP = new THREE.ShaderMaterial({
    uniforms: { carte: { value: LUEUR }, echelle: { value: innerHeight / 2 } },
    vertexShader: `attribute float taille; attribute float alpha; varying vec3 vC; varying float vA; uniform float echelle;
      void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = taille * echelle / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D carte; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(carte, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb, t.a * vA); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
  });
  const points = new THREE.Points(geo, matP);
  points.frustumCulled = false;
  scene.add(points);
  const P = { vx: new Float32Array(MAX), vy: new Float32Array(MAX), vz: new Float32Array(MAX), vie: new Float32Array(MAX), max: new Float32Array(MAX), grav: new Float32Array(MAX), frein: new Float32Array(MAX), t0: new Float32Array(MAX), t1: new Float32Array(MAX), a0: new Float32Array(MAX) };
  let prochain = 0;
  const tmp = new THREE.Color();

  /** Une particule. o : { p (Vector3), v, couleur, taille, fin (taille à la fin), vie, grav, frein, alpha } */
  function emettre(o) {
    const i = prochain;
    prochain = (prochain + 1) % MAX;
    pos[i * 3] = o.p.x; pos[i * 3 + 1] = o.p.y; pos[i * 3 + 2] = o.p.z;
    P.vx[i] = o.v ? o.v.x : 0; P.vy[i] = o.v ? o.v.y : 0; P.vz[i] = o.v ? o.v.z : 0;
    tmp.set(o.couleur ?? 0xffffff);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    P.vie[i] = P.max[i] = o.vie ?? 0.6;
    P.grav[i] = o.grav ?? 0;
    P.frein[i] = o.frein ?? 1.5;
    P.t0[i] = o.taille ?? 0.3;
    P.t1[i] = o.fin ?? 0;
    P.a0[i] = o.alpha ?? 1;
    taille[i] = P.t0[i];
    alpha[i] = P.a0[i];
  }

  /** Une gerbe : n particules autour d'un point. */
  function gerbe(p, n, { vitesse = 6, couleur = 0xffffff, couleurs = null, taille = 0.35, fin = 0, vie = 0.6, grav = 0, frein = 2, haut = 0, etale = 0.2, alpha = 1 } = {}) {
    n = Math.round(n * (qualite === 'basse' ? 0.45 : qualite === 'moyenne' ? 0.7 : 1));
    for (let i = 0; i < n; i++) {
      const th = R() * Math.PI * 2, ph = Math.acos(R() * 2 - 1), s = vitesse * (0.3 + R() * 0.7);
      emettre({
        p: V(p.x + (R() - 0.5) * etale, p.y + (R() - 0.5) * etale, p.z + (R() - 0.5) * etale),
        v: V(Math.sin(ph) * Math.cos(th) * s, Math.cos(ph) * s * 0.7 + haut, Math.sin(ph) * Math.sin(th) * s),
        couleur: couleurs ? couleurs[(R() * couleurs.length) | 0] : couleur, taille: taille * (0.6 + R() * 0.8), fin, vie: vie * (0.6 + R() * 0.8), grav, frein, alpha,
      });
    }
  }

  /* ---------------- Les éclairs ---------------- */
  const eclairs = [];
  function zigzag(a, b, ecart, n) {
    const pts = [a.clone()];
    const d = b.clone().sub(a);
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const p = a.clone().addScaledVector(d, u);
      const k = Math.sin(u * Math.PI) * ecart;
      p.x += (R() - 0.5) * k; p.y += (R() - 0.5) * k; p.z += (R() - 0.5) * k;
      pts.push(p);
    }
    pts.push(b.clone());
    return pts;
  }
  function tube(pts, rayon, couleur, opacite) {
    const courbe = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
    const m = new THREE.Mesh(new THREE.TubeGeometry(courbe, pts.length * 3, rayon, 5, false), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(m);
    return m;
  }
  /** Un éclair de a à b (Vector3). */
  function eclair(a, b, couleur, { epaisseur = 0.09, duree = 0.22, branches = 2, ecart = null } = {}) {
    const L = a.distanceTo(b);
    const n = Math.max(6, Math.round(L * 1.6));
    const pts = zigzag(a, b, ecart ?? Math.min(2.4, L * 0.12), n);
    const morceaux = [tube(pts, epaisseur * 0.35, 0xffffff, 1), tube(pts, epaisseur, couleur, 0.55), tube(pts, epaisseur * 2.6, couleur, 0.14)];
    for (let i = 0; i < branches; i++) {
      const j = 1 + ((R() * (pts.length - 2)) | 0);
      const fin = pts[j].clone().add(V((R() - 0.5) * L * 0.25, (R() - 0.5) * L * 0.2, (R() - 0.5) * L * 0.25));
      morceaux.push(tube(zigzag(pts[j], fin, L * 0.05, 5), epaisseur * 0.4, couleur, 0.7));
    }
    eclairs.push({ morceaux, vie: duree, max: duree });
  }

  /* ---------------- Les anneaux (ondes de choc) ---------------- */
  const anneaux = [];
  const geoAnneau = new THREE.RingGeometry(0.85, 1, 64);
  /** o : { couleur, rayon, duree, epais (0..1), vertical : face à la caméra ou à plat, opacite } */
  function anneau(p, { couleur = 0xffffff, rayon = 4, duree = 0.5, plat = true, opacite = 0.9, depart = 0.2, face = null } = {}) {
    const m = new THREE.Mesh(geoAnneau, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(p);
    if (plat) m.rotation.x = -Math.PI / 2;
    else if (face) m.lookAt(face);
    m.scale.setScalar(depart);
    scene.add(m);
    anneaux.push({ m, vie: duree, max: duree, rayon, depart, opacite });
  }

  /* ---------------- Les éclats de lumière ---------------- */
  const lumieres = [];
  const nLum = qualite === 'basse' ? 2 : 5;
  for (let i = 0; i < nLum; i++) {
    const l = new THREE.PointLight(0xffffff, 0, 14, 2);
    scene.add(l);
    lumieres.push({ l, vie: 0, max: 1, force: 0 });
  }
  let li = 0;
  function eclat(p, couleur, force = 30, duree = 0.25, portee = 14) {
    const L = lumieres[li];
    li = (li + 1) % lumieres.length;
    L.l.position.copy(p); L.l.color.set(couleur); L.l.distance = portee;
    L.vie = L.max = duree; L.force = Math.min(force, 45);   // au-delà, l'image devient une tache blanche
  }

  /* ---------------- Les débris ---------------- */
  const debrisListe = [];
  const geoDebris = new THREE.DodecahedronGeometry(0.2, 0);
  function debris(p, n, couleur, { taille = 1, vitesse = 7, vie = 2.2 } = {}) {
    if (qualite === 'basse') n = Math.ceil(n / 2);
    const matD = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.9, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geoDebris, matD);
      m.position.set(p.x + (R() - 0.5), p.y + R() * 1.5, p.z + (R() - 0.5));
      m.scale.setScalar(taille * (0.5 + R() * 1.4));
      m.castShadow = qualite === 'haute';
      scene.add(m);
      debrisListe.push({ m, v: V((R() - 0.5) * vitesse, 3 + R() * vitesse, (R() - 0.5) * vitesse), rot: V(R() * 8, R() * 8, R() * 8), vie: vie + R() });
    }
  }

  /* ---------------- Les images rémanentes ---------------- */
  const fantomes = [];
  function fantome(objet, couleur) {
    const c = objet.clone(true);
    const matF = new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
    c.traverse((o) => { if (o.isMesh) o.material = matF; });
    scene.add(c);
    fantomes.push({ c, matF, vie: 0.3 });
  }

  function maj(dt) {
    const n = MAX;
    for (let i = 0; i < n; i++) {
      if (P.vie[i] <= 0) continue;
      P.vie[i] -= dt;
      if (P.vie[i] <= 0) { alpha[i] = 0; taille[i] = 0; continue; }
      const f = Math.max(0, 1 - P.frein[i] * dt);
      P.vx[i] *= f; P.vy[i] = P.vy[i] * f - P.grav[i] * dt; P.vz[i] *= f;
      pos[i * 3] += P.vx[i] * dt; pos[i * 3 + 1] += P.vy[i] * dt; pos[i * 3 + 2] += P.vz[i] * dt;
      const u = P.vie[i] / P.max[i];
      taille[i] = P.t1[i] + (P.t0[i] - P.t1[i]) * u;
      alpha[i] = P.a0[i] * Math.min(1, u * 2.5);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.taille.needsUpdate = true;
    geo.attributes.alpha.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    for (let i = eclairs.length - 1; i >= 0; i--) {
      const e = eclairs[i];
      e.vie -= dt;
      const vis = e.vie > 0 && (e.vie / e.max > 0.5 || Math.random() < 0.6);
      for (const m of e.morceaux) { m.visible = vis; m.material.opacity *= 0.93; }
      if (e.vie <= 0) { for (const m of e.morceaux) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } eclairs.splice(i, 1); }
    }
    for (let i = anneaux.length - 1; i >= 0; i--) {
      const a = anneaux[i];
      a.vie -= dt;
      const u = 1 - a.vie / a.max;
      a.m.scale.setScalar(a.depart + (a.rayon - a.depart) * (1 - (1 - u) * (1 - u)));
      a.m.material.opacity = a.opacite * (1 - u);
      if (a.vie <= 0) { scene.remove(a.m); a.m.material.dispose(); anneaux.splice(i, 1); }
    }
    for (const L of lumieres) {
      if (L.vie <= 0) { L.l.intensity = 0; continue; }
      L.vie -= dt;
      L.l.intensity = L.force * Math.max(0, L.vie / L.max);
    }
    for (let i = debrisListe.length - 1; i >= 0; i--) {
      const d = debrisListe[i];
      d.vie -= dt;
      d.v.y -= 20 * dt;
      d.m.position.addScaledVector(d.v, dt);
      if (d.m.position.y < 0.1) { d.m.position.y = 0.1; d.v.y *= -0.3; d.v.x *= 0.6; d.v.z *= 0.6; d.rot.multiplyScalar(0.6); }
      d.m.rotation.x += d.rot.x * dt; d.m.rotation.y += d.rot.y * dt;
      if (d.vie < 0.5) d.m.scale.multiplyScalar(0.92);
      if (d.vie <= 0) { scene.remove(d.m); debrisListe.splice(i, 1); }
    }
    for (let i = fantomes.length - 1; i >= 0; i--) {
      const f = fantomes[i];
      f.vie -= dt;
      f.matF.opacity = Math.max(0, f.vie / 0.3) * 0.45;
      if (f.vie <= 0) { scene.remove(f.c); f.matF.dispose(); fantomes.splice(i, 1); }
    }
  }

  function redimensionner() { matP.uniforms.echelle.value = innerHeight / 2; }

  function detruire() {
    scene.remove(points);
    geo.dispose(); matP.dispose();
  }

  return { emettre, gerbe, eclair, anneau, eclat, debris, fantome, maj, redimensionner, detruire };
}

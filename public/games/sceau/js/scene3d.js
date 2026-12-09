/**
 * SCEAU — la scène 3D : l'arène (le Cirque des Pierres, la nuit), le décor
 * qui se casse, les sorts, le dôme des Territoires (il se referme sur l'arène,
 * le ciel et le sol changent), la caméra à la troisième personne et ses
 * plans de cinéma (le signe, le dôme, le Choc, la fin).
 *
 * Elle ne décide rien : elle montre l'état du moteur (shared/sceau/combat.js)
 * et ses événements.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { SORCIER, BOSS, TERRITOIRES } from '../../../shared/sceau/sorciers.js';
import { TERRITOIRE, SORTS, CINE, dureeIntro } from '../../../shared/sceau/regles.js';
import { creerSorcier3d, creerBoss3d, creerMannequin3d } from './persos3d.js';
import { creerPostFx } from './postfx.js';
import { tenueDe } from './arcade.js';
import { creerEffets, vers3d, LUEUR } from './effets3d.js';
import { sortDe } from '../../../shared/sceau/combat.js';
import { creerTerritoires } from './territoires3d.js';
import { themeDe, textureSol, decorLointain, flottants as creerFlottants, bougerFlottants, air, obstacle3d } from './arenes3d.js';

/** Les couleurs de chaque genre de sort (le « look » du moteur) : [cœur, lueur]. */
const LOOKS = {
  feu: ['#fff1b0', '#ff7a1a'], etincelle: ['#fff3a0', '#ff9a2a'], flamme: ['#ffd36a', '#ff5a10'], braise: ['#ffd36a', '#ff5a10'],
  givre: ['#dff8ff', '#7fe0ff'], aiguille: ['#effcff', '#9fe9ff'], glace: ['#dff8ff', '#7fd8ff'],
  pierre: ['#a89c88', '#ffb347'], rocher: ['#8a7d68', '#ff8a2a'], perle: ['#effeff', '#8ff4ff'], meteore: ['#ffe0c0', '#ff6ad8'],
  encre: ['#2a1640', '#b04aff'], foudre: ['#ffffff', '#7fd8ff'], statique: ['#e8fbff', '#5ac8ff'],
  onde: ['#fff1c0', '#ffc94a'], gravite: ['#e8d8ff', '#9a6aff'], puits: ['#c8b0ff', '#6a3aff'],
  eclat: ['#f0fffa', '#9ffcd8'], prisme: ['#ffffff', '#ffb8f0'], miroir: ['#e8fffa', '#b8fff0'],
  lame: ['#ffffff', '#ff3d4a'], epee: ['#f4f4fa', '#ff2a2a'], portail: ['#e8ecff', '#7a8cff'], espace: ['#ffffff', '#9aa8ff'], glaise: ['#d8b890', '#ffa36a'],
  epine: ['#d8ffb0', '#ff5a9a'], ronce: ['#6aa040', '#ff5a9a'], fleur: ['#ffd0e0', '#ff5a9a'],
  soleil: ['#fffbe0', '#ffc83a'], vent: ['#f0fcff', '#9ae8ff'], poison: ['#d8ff9a', '#6aff1a'], eau: ['#e0f6ff', '#2a9aff'], ombre: ['#1a1030', '#7a5aff'],
  fer: ['#d0d0d8', '#ff4a3a'], reve: ['#fff0ff', '#ff9ae0'], abeille: ['#ffe060', '#ffa418'], miel: ['#ffd070', '#ff9a10'], plume: ['#2a2030', '#c04aff'],
  corbeau: ['#141018', '#c04aff'], papier: ['#fffaf0', '#ff5a4a'], chaine: ['#e8c880', '#ffb030'], spore: ['#e0ffe8', '#5affb0'], carte: ['#fff8f0', '#ff3a8a'],
  follet: ['#e8ffff', '#6af0ff'], fumee: ['#9a9494', '#ff8a3a'], note: ['#fff4f0', '#ffb0a0'],
  craie: ['#ffffff', '#bfe6ff'], soie: ['#fbf6ff', '#d8b0ff'], rouage: ['#e8c890', '#ffb84a'], sel: ['#ffffff', '#9ae0ff'], mercure: ['#f4f8ff', '#b8c8e0'], vide: ['#050508', '#ffffff'],
  sable: ['#fff0c0', '#ffd06a'], horloge: ['#fff6dc', '#ffc040'], loup: ['#eef6ff', '#a8d8ff'], lune: ['#ffffff', '#a8d8ff'],
};
const look = (k) => LOOKS[k] || ['#ffffff', '#ffb347'];

const R = Math.random;
const lisse = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- Les textures dessinées ---------------- */

/** Un glyphe inventé : quelques traits dans une case (rien d'une vraie écriture). */
function glyphe(g, x, y, t, graine) {
  let s = graine;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.beginPath();
  const n = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = [x + (r() - 0.5) * t, y + (r() - 0.5) * t], b = [x + (r() - 0.5) * t, y + (r() - 0.5) * t];
    g.moveTo(...a);
    if (r() < 0.4) g.arc(a[0], a[1], t * 0.18, 0, Math.PI * (1 + r()));
    else g.lineTo(...b);
  }
  g.stroke();
}

/** Les cercles et les glyphes gravés (ils s'allument : c'est la carte d'émission du sol). */
function textureRunes(couleur = '#ffffff', fond = '#000000', densite = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = fond;
  g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = couleur;
  g.lineCap = 'round';
  const cx = 512;
  for (const [r, l] of [[500, 6], [470, 3], [330, 4], [300, 2], [120, 4], [90, 2]]) { g.lineWidth = l; g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.stroke(); }
  // Une étoile à six branches entre les cercles.
  g.lineWidth = 3;
  for (const dec of [0, Math.PI / 6]) {
    g.beginPath();
    for (let i = 0; i <= 3; i++) { const a = dec + (i * Math.PI * 2) / 3; const p = [cx + Math.cos(a) * 330, cx + Math.sin(a) * 330]; i ? g.lineTo(...p) : g.moveTo(...p); }
    g.stroke();
  }
  g.lineWidth = 4;
  for (let i = 0; i < 48 * densite; i++) { const a = (i / (48 * densite)) * Math.PI * 2; glyphe(g, cx + Math.cos(a) * 400, cx + Math.sin(a) * 400, 42, 1000 + i * 7); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; glyphe(g, cx + Math.cos(a) * 210, cx + Math.sin(a) * 210, 34, 77 + i * 13); }
  return new THREE.CanvasTexture(c);
}

/** Le sceau du signe (un cercle de glyphes), pour le lanceur et le Choc. */
function textureSceau() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  for (const r of [240, 200, 90]) { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 5;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; glyphe(g, 256 + Math.cos(a) * 220, 256 + Math.sin(a) * 220, 34, 300 + i * 11); }
  g.beginPath();
  for (let i = 0; i <= 5; i++) { const a = (i * 4 * Math.PI) / 5 - Math.PI / 2; const p = [256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190]; i ? g.lineTo(...p) : g.moveTo(...p); }
  g.stroke();
  return new THREE.CanvasTexture(c);
}

/* ---------------- La scène ---------------- */

export function creerScene(hote, m, { local = 0, qualite = 'haute', tenues = [], regie = null } = {}) {
  // regie(mm, temps, P, Rar) → { voulu, vise, fov, vif } : une caméra pilotée de l'extérieur (aperçu, cinématiques).
  let regieF = regie;
  const renderer = new THREE.WebGLRenderer({ antialias: qualite !== 'basse', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualite === 'haute' ? 2 : qualite === 'moyenne' ? 1.5 : 1));
  renderer.setSize(hote.clientWidth || innerWidth, hote.clientHeight || innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = qualite === 'haute';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  hote.appendChild(renderer.domElement);
  // Le post-traitement (bloom, rayons, étalonnage) : en qualité haute et moyenne.
  let postfx = null;
  try { if (qualite !== 'basse') postfx = creerPostFx(renderer, { leger: qualite !== 'haute' }); } catch (err) { console.warn(err); postfx = null; }
  const couleurPost = new THREE.Color(), sommetDome = new THREE.Vector3(), blanc = new THREE.Color('#ffffff');

  // L'arène : ses couleurs (arenes3d.js).
  const TH = themeDe(m.arene);
  const BASE = { ciel: TH.ciel, horizon: TH.horizon, brume: TH.brume, runes: TH.runes };
  const scene = new THREE.Scene();
  const brume = new THREE.FogExp2(BASE.brume, TH.densite);
  scene.fog = brume;
  const camera = new THREE.PerspectiveCamera(58, (hote.clientWidth || innerWidth) / (hote.clientHeight || innerHeight), 0.1, 600);
  const fx = creerEffets(scene, qualite);
  const Rar = m.R;

  // Le ciel : un dégradé, des étoiles.
  const cielMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { haut: { value: new THREE.Color(BASE.ciel) }, bas: { value: new THREE.Color(BASE.horizon) }, eclat: { value: 0 }, temps: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 haut; uniform vec3 bas; uniform float eclat; uniform float temps; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ float y = clamp(vD.y * 1.4 + 0.15, 0.0, 1.0); vec3 c = mix(bas, haut, y);
        vec3 q = floor(vD * 260.0); float s = h(q); float e = step(0.9965, s) * (0.6 + 0.4 * sin(temps * 2.0 + s * 50.0)) * y;
        float bande = smoothstep(0.0, 0.25, vD.y) * (1.0 - smoothstep(0.25, 0.7, vD.y)) * (0.5 + 0.5 * sin(vD.x * 6.0 + temps * 0.2 + vD.z * 3.0));
        c += vec3(0.25, 0.45, 0.6) * bande * 0.18;
        gl_FragColor = vec4(c + vec3(e) + vec3(eclat), 1.0); }`,
  });
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), cielMat);
  scene.add(ciel);
  const lune = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: TH.lune || '#ffffff', fog: false, depthWrite: false }));
  lune.visible = !!TH.lune;
  lune.position.set(-120, 140, -260); lune.scale.setScalar(60);
  scene.add(lune);

  // Les lumières.
  const hemi = new THREE.HemisphereLight(TH.hemi[0], TH.hemi[1], TH.hemi[2]);
  scene.add(hemi);
  const soleil = new THREE.DirectionalLight(TH.soleil[0], TH.soleil[1]);
  soleil.position.set(-18, 30, -12);
  soleil.castShadow = qualite === 'haute';
  soleil.shadow.mapSize.set(2048, 2048);
  const ch = soleil.shadow.camera;
  ch.left = ch.bottom = -Rar - 4; ch.right = ch.top = Rar + 4; ch.far = 80;
  soleil.shadow.bias = -0.0005;
  scene.add(soleil);
  const accent = new THREE.PointLight(BASE.runes, 18, 40, 1.6);
  accent.position.set(0, 6, 0);
  scene.add(accent);

  // Le sol de l'arène : des dalles, et les runes gravées qui s'allument.
  const solTex = new THREE.CanvasTexture(textureSol(TH));
  solTex.colorSpace = THREE.SRGBColorSpace;
  const runesTex = textureRunes();
  const solMat = new THREE.MeshStandardMaterial({ map: solTex, emissiveMap: runesTex, emissive: new THREE.Color(BASE.runes), emissiveIntensity: 1.2, roughness: 0.85, metalness: 0.1 });
  const sol = new THREE.Mesh(new THREE.CircleGeometry(Rar, 96), solMat);
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);
  const dehors = new THREE.Mesh(new THREE.RingGeometry(TH.dehorsY ? 0.1 : Rar, Rar + 140, 96, 1), new THREE.MeshStandardMaterial({ color: TH.dehors || '#000000', roughness: 1, emissive: TH.dehorsLueur ? TH.dehorsLueur[0] : '#000000', emissiveIntensity: TH.dehorsLueur ? TH.dehorsLueur[1] : 0 }));
  dehors.rotation.x = -Math.PI / 2; dehors.position.y = TH.dehorsY ?? -0.02; dehors.receiveShadow = true;
  dehors.visible = !!TH.dehors;
  scene.add(dehors);
  // Le rebord : des pierres en cercle.
  const nPierres = Math.round(Rar * 5);
  const rebord = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: TH.rebord, roughness: 0.95, flatShading: true }), nPierres);
  const o3 = new THREE.Object3D();
  for (let i = 0; i < nPierres; i++) {
    const a = (i / nPierres) * Math.PI * 2;
    o3.position.set(Math.cos(a) * (Rar + 0.5), 0.25, Math.sin(a) * (Rar + 0.5));
    o3.rotation.set(0, -a + (R() - 0.5) * 0.2, (R() - 0.5) * 0.1);
    o3.scale.set(0.9, 0.5 + R() * 0.5, 0.9 + R() * 0.3);
    o3.updateMatrix();
    rebord.setMatrixAt(i, o3.matrix);
  }
  rebord.castShadow = rebord.receiveShadow = qualite === 'haute';
  scene.add(rebord);
  // Le décor lointain de l'arène (il s'enfonce pendant certains Territoires) et ce qui flotte.
  const loin = decorLointain(m.arene, scene, Rar, qualite);
  const pics = loin.groupe;
  const runeFlot = new THREE.MeshBasicMaterial({ color: BASE.runes });
  const flottants = creerFlottants(m.arene, scene, Rar, runeFlot);
  // Six braseros au bord.
  const braseros = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.25, 0.9, 10), new THREE.MeshStandardMaterial({ color: '#3a3440', metalness: 0.6, roughness: 0.4 }));
    b.position.set(Math.cos(a) * (Rar + 1.6), 0.45, Math.sin(a) * (Rar + 1.6));
    scene.add(b);
    braseros.push(new THREE.Vector3(b.position.x, 1, b.position.z));
  }

  /* ---------------- Le décor qui se casse ---------------- */
  const pierreMat = new THREE.MeshStandardMaterial({ color: TH.pierre, roughness: 0.9, flatShading: true });
  const boisMat = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.85 });
  const runeDecor = new THREE.MeshBasicMaterial({ color: BASE.runes });
  const decors = new Map();
  for (const ob of m.decor) {
    const g = new THREE.Group();
    let entier = obstacle3d(m.arene, ob, { pierre: pierreMat, rune: runeDecor });
    if (entier) { /* l'allure de l'arène */ } else if (ob.k === 'pilier') {
      entier = new THREE.Group();
      const fut = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.85, ob.r, ob.h, 10), pierreMat);
      fut.position.y = ob.h / 2;
      const chap = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 2.4, 0.4, ob.r * 2.4), pierreMat);
      chap.position.y = ob.h;
      const bande = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.9, ob.r * 0.92, 0.18, 10, 1, true), runeDecor);
      bande.position.y = ob.h * 0.6;
      entier.add(fut, chap, bande);
    } else if (ob.k === 'caisse') {
      entier = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.7, ob.h, ob.r * 1.7), boisMat);
      entier.position.y = ob.h / 2;
      entier.rotation.y = R();
    } else {
      entier = new THREE.Group();
      const dalle = new THREE.Mesh(new THREE.BoxGeometry(ob.r * 1.8, ob.h, 0.45), pierreMat);
      dalle.position.y = ob.h / 2;
      const ru = new THREE.Mesh(new THREE.PlaneGeometry(ob.r * 1.2, ob.h * 0.6), new THREE.MeshBasicMaterial({ map: textureSceau(), color: BASE.runes, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      ru.position.set(0, ob.h * 0.55, 0.23);
      entier.add(dalle, ru);
      entier.rotation.y = Math.atan2(ob.x, ob.y);
    }
    const mailles = [];
    entier.traverse((o) => { if (o.isMesh) { o.castShadow = qualite === 'haute'; o.receiveShadow = true; o.material = o.material.clone(); o.material.transparent = true; o.userData.op0 = o.material.opacity; mailles.push(o); } });
    const souche = new THREE.Mesh(new THREE.CylinderGeometry(ob.r * 0.9, ob.r, 0.35, 8), ob.k === 'caisse' ? boisMat : pierreMat);
    souche.position.y = 0.17;
    souche.visible = false;
    g.add(entier, souche);
    g.position.copy(vers3d(ob.x, ob.y));
    scene.add(g);
    decors.set(ob.id, { g, entier, souche, ob, secoue: 0, mailles, op: 1 });
  }

  /* ---------------- Les combattants ---------------- */
  const persos = m.c.map((c, e) => {
    const p = c.kind === 'boss' ? creerBoss3d(BOSS[c.id]) : c.kind === 'mannequin' ? creerMannequin3d() : creerSorcier3d(tenueDe(SORCIER[c.id], tenues[e]));
    p.racine.traverse((o) => { if (o.isMesh && o.material && !o.material.transparent) o.castShadow = qualite === 'haute'; });
    scene.add(p.racine);
    // La boule de feu qu'on charge, et le bouclier.
    const coul = p.couleur;
    p.boule = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    p.boule.visible = false;
    scene.add(p.boule);
    p.bouclier = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { couleur: { value: coul.clone() }, force: { value: 1 }, temps: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform vec3 couleur; uniform float force; uniform float temps; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float hex = step(0.92, fract(vP.y * 6.0 + temps)) + step(0.94, fract(atan(vP.z, vP.x) * 4.0));
          gl_FragColor = vec4(couleur * (f * 1.6 + hex * 0.35 + 0.08) * force, (f + hex * 0.2 + 0.05) * force); }`,
    }));
    p.bouclier.visible = false;
    scene.add(p.bouclier);
    // Le sceau qui tourne derrière celui qui fait le signe.
    p.sceau = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: textureSceau(), color: coul, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    p.sceau.visible = false;
    scene.add(p.sceau);
    return p;
  });

  /* ---------------- Le dôme des Territoires ---------------- */
  const domeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { prog: { value: 0 }, couleur: { value: new THREE.Color() }, temps: { value: 0 }, force: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float prog; uniform vec3 couleur; uniform float temps; uniform float force; varying vec3 vP;
      void main(){ float r = length(vP); float h = vP.y / r; if (h > prog) discard;
        float bord = smoothstep(prog - 0.08, prog, h) * step(0.001, 1.0 - prog) ;
        float a = atan(vP.z, vP.x);
        float lignes = step(0.96, fract(a * 9.549 + h * 2.0)) + step(0.97, fract(h * 14.0 - temps * 0.4));
        float glyphes = step(0.985, fract(sin(floor(a * 40.0) * 12.9 + floor(h * 30.0) * 78.2) * 4375.5)) * 0.8;
        float base = 0.06 + 0.12 * (1.0 - h);
        gl_FragColor = vec4(couleur * (base + lignes * 0.35 + glyphes + bord * 2.5) * force, (base + lignes * 0.3 + bord) * force); }`,
  });
  // La bataille de Territoires : un front d'énergie entre les deux sorciers, aux couleurs des deux Territoires.
  const frontMat = new THREE.ShaderMaterial({
    uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, temps: { value: 0 }, force: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0; uniform vec3 c1; uniform float temps; uniform float force; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = vUv * vec2(8.0, 5.0);
        float a = n(p + vec2(temps * 1.3, -temps * 2.0)) + 0.5 * n(p * 2.3 - vec2(temps * 2.1, temps));
        float bande = smoothstep(0.62, 0.0, abs(a - 0.75));
        float eclair = pow(1.0 - abs(fract(vUv.y * 3.0 + n(vec2(vUv.x * 20.0, temps * 6.0)) * 0.6 + temps * 0.4) - 0.5) * 2.0, 18.0);
        vec3 col = mix(c0, c1, smoothstep(0.35, 0.65, a * 0.6 + vUv.y * 0.2 + 0.1 * sin(temps * 3.0 + vUv.x * 9.0)));
        col = col * (0.6 + bande * 1.6) + vec3(1.0) * eclair * 0.9;
        float bord = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(1.0, 0.7, vUv.y) * smoothstep(0.0, 0.04, vUv.y);
        gl_FragColor = vec4(col, (0.35 + bande * 0.45 + eclair * 0.4) * bord * force);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), frontMat);
  front.visible = false;
  scene.add(front);
  let frontK = 0, batCle = null;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(Rar + 1.2, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.visible = false;
  scene.add(dome);
  // Le monde de chaque Territoire (sol, ciel, décor, lumières) : territoires3d.js.
  const terr3d = creerTerritoires(scene, { Rar, qualite, fx });

  /* ---------------- Les objets du combat ---------------- */
  const projs = new Map(), murs = new Map(), mines = new Map(), runes = new Map(), ondes = new Map(), zones = new Map();
  const murMat = new THREE.MeshStandardMaterial({ color: '#8a8070', roughness: 0.95, flatShading: true });
  const MURS = {
    flamme: () => new THREE.MeshStandardMaterial({ color: '#5a2a10', emissive: '#ff5a10', emissiveIntensity: 1.1, roughness: 0.8, flatShading: true }),
    glace: () => new THREE.MeshStandardMaterial({ color: '#cff4ff', emissive: '#3aa8d8', emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.2, flatShading: true }),
    miroir: () => new THREE.MeshStandardMaterial({ color: '#dffcff', emissive: '#7fe8d8', emissiveIntensity: 0.3, roughness: 0.12, metalness: 0.6, flatShading: true }),
  };
  function nouveauMur(w) {
    const geo = new THREE.BoxGeometry(w.demi * 2, w.h, w.ep * 2, 6, 5, 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (R() - 0.5) * 0.12, p.getY(i) + (R() - 0.5) * 0.12, p.getZ(i) + (R() - 0.5) * 0.25);
    geo.computeVertexNormals();
    geo.translate(0, w.h / 2, 0);
    const mat = MURS[w.look] ? MURS[w.look]() : murMat.clone();
    mat.transparent = true;
    const g = new THREE.Mesh(geo, mat);
    g.castShadow = qualite === 'haute'; g.receiveShadow = true;
    g.position.copy(vers3d(w.x, w.y));
    g.rotation.y = Math.atan2(-w.uy, w.ux);
    const ru = new THREE.Mesh(new THREE.PlaneGeometry(w.demi * 1.4, 0.15), new THREE.MeshBasicMaterial({ color: persos[w.e].couleur, transparent: true, opacity: 0.9 }));
    ru.position.set(0, w.h * 0.55, w.ep + 0.13);
    g.add(ru);
    scene.add(g);
    return g;
  }
  function nouvelleMine(mi) {
    const g = new THREE.Group();
    const coul = mi.look ? new THREE.Color(look(mi.look)[1]) : persos[mi.e].couleur;
    const disque = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ map: textureSceau(), color: coul, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    disque.rotation.x = -Math.PI / 2; disque.position.y = 0.05;
    const noyau = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: coul }));
    noyau.position.y = 0.3;
    g.add(disque, noyau);
    g.position.copy(vers3d(mi.x, mi.y));
    g.userData = { disque, noyau };
    scene.add(g);
    return g;
  }
  const FAMILLE = { perle: 'boule', feu: 'boule', etincelle: 'boule', encre: 'boule', givre: 'pointe', aiguille: 'pointe', eclat: 'pointe', pierre: 'roc', rocher: 'roc', meteore: 'roc', glaise: 'roc', lame: 'croissant', epee: 'epee', portail: 'anneau', epine: 'pointe', sable: 'boule', horloge: 'anneau', loup: 'boule', vent: 'croissant', ombre: 'pointe', fer: 'pointe', plume: 'pointe', papier: 'pointe', carte: 'pointe', chaine: 'anneau', corbeau: 'boule', soie: 'pointe', craie: 'pointe', rouage: 'anneau', sel: 'pointe', mercure: 'boule', vide: 'boule' };
  function nouveauProj(p) {
    const g = new THREE.Group();
    const lk = look(p.k);
    g.userData.famille = FAMILLE[p.k] || 'boule';
    if (g.userData.famille === 'boule') {
      const c = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: lk[0] }));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: lk[1], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.setScalar(p.k === 'encre' ? 3.5 : 5);
      c.add(s);
      g.add(c);
      g.scale.setScalar(p.r);
    } else if (g.userData.famille === 'pointe') {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(p.r * 1.2), new THREE.MeshStandardMaterial({ color: lk[0], emissive: lk[1], emissiveIntensity: 1.2, roughness: 0.1, metalness: 0.3 }));
      c.scale.set(0.7, 0.7, 2.2);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: lk[1], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.setScalar(p.r * 6);
      g.add(c, s);
    } else if (g.userData.famille === 'croissant') {
      // Un croissant d'air tranchant, qui tourne sur lui-même.
      const c = new THREE.Mesh(new THREE.TorusGeometry(p.r * 2.2, p.r * 0.3, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: lk[0], toneMapped: false }));
      const bord = new THREE.Mesh(new THREE.TorusGeometry(p.r * 2.2, p.r * 0.6, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: lk[1], transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      const tourne = new THREE.Group(); tourne.add(c, bord);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: lk[1], blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.setScalar(p.r * 7);
      g.add(tourne, s);
      g.userData.tourne = tourne;
    } else if (g.userData.famille === 'epee') {
      // Une épée qui tombe du ciel, la pointe en bas.
      const acier = new THREE.MeshStandardMaterial({ color: '#d8dce6', metalness: 0.7, roughness: 0.2, emissive: lk[1], emissiveIntensity: 0.35 });
      const lame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.035), acier);
      const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.35, 4), acier); pointe.rotation.x = Math.PI; pointe.position.y = -1.27; pointe.scale.z = 0.3;
      const garde = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.12), new THREE.MeshStandardMaterial({ color: '#2a1a1a', metalness: 0.6, roughness: 0.4 })); garde.position.y = 1.15;
      const poignee = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.45, 8), new THREE.MeshStandardMaterial({ color: '#3a0c10', roughness: 0.6 })); poignee.position.y = 1.42;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: lk[1], blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(2.2);
      g.add(lame, pointe, garde, poignee, s);
    } else if (g.userData.famille === 'anneau') {
      // Un portail : un anneau de lumière autour d'un trou noir.
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(p.r * 1.7, p.r * 0.16, 8, 32), new THREE.MeshBasicMaterial({ color: lk[1], toneMapped: false }));
      const trou = new THREE.Mesh(new THREE.CircleGeometry(p.r * 1.6, 32), new THREE.MeshBasicMaterial({ color: '#03040e', side: THREE.DoubleSide }));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: lk[1], blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(p.r * 8);
      g.add(s, trou, anneau);
    } else {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 0), new THREE.MeshStandardMaterial({ color: lk[0], emissive: lk[1], emissiveIntensity: p.k === 'meteore' ? 0.9 : 0.35, flatShading: true, roughness: 1 }));
      c.castShadow = true;
      g.add(c);
    }
    scene.add(g);
    return g;
  }
  function nouvelleRune(r) {
    const g = new THREE.Group();
    const cr = r.genre === 'plonge' ? '#c8a0ff' : r.genre === 'foudre' ? '#8ff4ff' : '#ff6a2a';
    const anneau = new THREE.Mesh(new THREE.RingGeometry(r.r - 0.12, r.r, 40), new THREE.MeshBasicMaterial({ color: cr, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    const rempli = new THREE.Mesh(new THREE.CircleGeometry(r.r, 40), new THREE.MeshBasicMaterial({ map: textureSceau(), color: cr, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    anneau.rotation.x = rempli.rotation.x = -Math.PI / 2;
    anneau.position.y = 0.06; rempli.position.y = 0.05;
    g.add(anneau, rempli);
    g.position.copy(vers3d(r.x, r.y));
    g.userData = { rempli, t0: r.t };
    scene.add(g);
    return g;
  }
  function nouvelleZone(z) {
    const lk = look(z.look);
    const g = new THREE.Group();
    const disque = new THREE.Mesh(new THREE.CircleGeometry(z.rayon, 48), new THREE.MeshBasicMaterial({ map: textureSceau(), color: lk[1], transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    const bord = new THREE.Mesh(new THREE.RingGeometry(z.rayon - 0.1, z.rayon, 48), new THREE.MeshBasicMaterial({ color: lk[0], transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    disque.rotation.x = bord.rotation.x = -Math.PI / 2;
    disque.position.y = 0.04; bord.position.y = 0.05;
    g.add(disque, bord);
    g.position.copy(vers3d(z.x, z.y));
    g.userData = { disque, bord, lk };
    scene.add(g);
    return g;
  }
  function nouvelleOnde(o) {
    const g = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 6, 72), new THREE.MeshBasicMaterial({ color: o.look ? look(o.look)[1] : '#ffb347', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.rotation.x = Math.PI / 2;
    g.position.copy(vers3d(o.x, o.y, 0.25));
    scene.add(g);
    return g;
  }
  /** Rapproche une liste d'objets du moteur et leurs dessins (création, suppression). */
  function synchro(liste, carte, creer, maj) {
    const vus = new Set();
    for (const o of liste) {
      vus.add(o.id);
      let g = carte.get(o.id);
      if (!g) { g = creer(o); carte.set(o.id, g); }
      maj(g, o);
    }
    for (const [id, g] of carte) if (!vus.has(id)) { scene.remove(g); carte.delete(id); }
  }

  /* ---------------- La caméra ---------------- */
  const cam = { pos: new THREE.Vector3(0, 8, -Rar), vise: new THREE.Vector3(), secousse: 0, fov: 58 };
  let temps = 0, terrK = 0, terrCle = null, domeFerme = false, domeProg = 0, domeForce = 0, flashCiel = 0, introT = 0;
  const choc = { faisceaux: [0, 1].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 10, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }))), coeur: new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, blending: THREE.AdditiveBlending, depthWrite: false })) };
  for (const f of choc.faisceaux) { f.visible = false; scene.add(f); }
  choc.coeur.visible = false;
  scene.add(choc.coeur);

  /* ---------------- Le Choc des Territoires : la colonne de lumière, la tornade d'anneaux, les éclairs ---------------- */
  const vortex = new THREE.Group();
  vortex.visible = false;
  scene.add(vortex);
  const colMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, temps: { value: 0 }, force: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0; uniform vec3 c1; uniform float temps; uniform float force; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float s = n(vec2(vUv.x * 14.0, vUv.y * 4.0 - temps * 7.0)) * 0.7 + n(vec2(vUv.x * 31.0 + 3.0, vUv.y * 9.0 - temps * 12.0)) * 0.5;
        float trait = pow(clamp(s, 0.0, 1.0), 3.0);
        float haut = pow(1.0 - vUv.y, 1.6) * smoothstep(0.0, 0.04, vUv.y);
        vec3 c = mix(c0, c1, 0.5 + 0.5 * sin(vUv.x * 6.2832 * 2.0 + temps * 3.0));
        gl_FragColor = vec4(mix(c, vec3(1.0), trait) * (0.16 + trait * 1.25) * haut * force, 1.0); }`,
  });
  const HCOL = 34;
  const colonne = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 0.9, 1, 32, 1, true), colMat);
  colonne.scale.y = HCOL; colonne.position.y = HCOL / 2;
  const ame = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  ame.scale.y = HCOL; ame.position.y = HCOL / 2;
  // L'éclat : une étoile de rayons (dessinée une fois sur un canvas), deux qui tournent en sens contraires.
  const RAYONS = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'); g.translate(128, 128);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.1, 'rgba(255,248,225,.95)'); gr.addColorStop(0.35, 'rgba(255,215,150,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2 + Math.random() * 0.1, L = 55 + Math.random() * 73, w = 0.008 + Math.random() * 0.022;
      const lg = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L);
      lg.addColorStop(0, 'rgba(255,255,255,.95)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const eclats = [0, 1].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: RAYONS, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  // La tornade : des anneaux qui montent en s'élargissant, orange, or et aux couleurs des deux sorciers.
  const ANNEAUX = 8;
  const anneaux = Array.from({ length: ANNEAUX }, () => {
    const a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 72), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    a.rotation.x = Math.PI / 2;
    return a;
  });
  const lumVortex = new THREE.PointLight('#ffd9a0', 0, 40, 1.6);
  lumVortex.position.y = 2;
  vortex.add(colonne, ame, ...eclats, ...anneaux, lumVortex);
  const ORANGES = ['#ff6a14', '#ffb02e', '#ffd25a'].map((c) => new THREE.Color(c));
  let vortexK = 0, phaseAvant = null, batDebut = -99, prochainEclair = 0, prochaineOnde = 0;
  const vortexPos = new THREE.Vector3(), vortexCote = new THREE.Vector3(1, 0, 0);
  /** Le vortex, à `pos` (au sol), avec la force k (0 à 1). */
  function majVortex(dt, k, pos, ca, cb) {
    vortex.visible = k > 0.01;
    if (!vortex.visible) { lumVortex.intensity = 0; return; }
    vortex.position.copy(pos);
    colMat.uniforms.c0.value.copy(ca).lerp(ORANGES[1], 0.35);
    colMat.uniforms.c1.value.copy(cb).lerp(ORANGES[0], 0.35);
    colMat.uniforms.temps.value = temps;
    colMat.uniforms.force.value = k * (0.85 + Math.sin(temps * 31) * 0.15);
    const pouls = 1 + Math.sin(temps * 22) * 0.12;
    colonne.scale.set(pouls * (0.6 + k * 0.4), HCOL, pouls * (0.6 + k * 0.4));
    ame.material.opacity = 0.5 * k;
    eclats[0].position.set(0, 1.4, 0); eclats[1].position.set(0, 1.4, 0);
    eclats[0].scale.setScalar((8 + Math.sin(temps * 17) * 1.2) * k); eclats[1].scale.setScalar((5 + Math.sin(temps * 23) * 1) * k); eclats[0].material.opacity = 0.6;
    eclats[0].material.rotation = temps * 0.6; eclats[1].material.rotation = -temps * 1.1;
    eclats[1].material.color.copy(ca).lerp(cb, 0.5 + 0.5 * Math.sin(temps * 2)).lerp(blanc, 0.4);
    anneaux.forEach((a, i) => {
      const ph = (temps * 0.7 + i / ANNEAUX) % 1;
      const r = 0.7 + ph * ph * 6.5;
      a.position.y = 0.25 + ph * 10;
      a.scale.set(r, r, r * 0.7);
      a.rotation.y = Math.sin(temps * 3 + i) * 0.12;
      a.material.color.copy(i % 4 === 1 ? ca : i % 4 === 3 ? cb : ORANGES[i % 3]);
      a.material.opacity = Math.sin(ph * Math.PI) * k;
    });
    lumVortex.intensity = 30 * k * pouls;
    // Les éclairs qui jaillissent du cœur, les ondes au sol, les braises qui montent en spirale.
    const coeur = pos.clone().add(new THREE.Vector3(0, 1.4, 0));
    if (temps > prochainEclair && k > 0.3) {
      prochainEclair = temps + 0.05 + R() * 0.06;
      const a = R() * Math.PI * 2, L = 3 + R() * 6;
      const bout = coeur.clone().add(new THREE.Vector3(Math.cos(a) * L, (R() - 0.3) * 6, Math.sin(a) * L));
      fx.eclair(coeur, bout, R() < 0.5 ? '#ffffff' : '#bfe4ff', { epaisseur: 0.05 + R() * 0.05, duree: 0.14, branches: 2 });
    }
    if (temps > prochaineOnde && k > 0.3) {
      prochaineOnde = temps + 0.42;
      fx.anneau(pos.clone().setY(0.12), { couleur: ORANGES[0], rayon: 8, duree: 0.6, opacite: 0.9 * k });
    }
    for (let j = 0; j < 4; j++) {
      const a = temps * 7 + j * Math.PI / 2, rr = 1.2 + R() * 1.5;
      const q = pos.clone().add(new THREE.Vector3(Math.cos(a) * rr, 0.2 + R() * 2, Math.sin(a) * rr));
      fx.emettre({ p: q, v: new THREE.Vector3(-Math.sin(a) * 6, 5 + R() * 6, Math.cos(a) * 6), couleur: ORANGES[j % 3], taille: 0.22, vie: 0.7 });
    }
  }

  /* ---------------- Les cases manga du Choc : les deux visages qui crient, le vortex au milieu ---------------- */
  const cases = document.createElement('div');
  // Au Cinéma (regie), les cases vont en haut de l'image : en bas, il y a la boîte des dialogues.
  const casesHaut = !!regie;
  cases.className = `choc-cases cache${casesHaut ? ' haut' : ''}`;
  cases.innerHTML = '<div class="cc-case c0"></div><div class="cc-case c1"></div><div class="cc-case c2"></div><svg class="cc-traits" viewBox="0 0 300 100" preserveAspectRatio="none"><path d="M0 0 H300" /><path d="M103.5 0 L96.5 100 M203.5 0 L196.5 100" /></svg>';
  hote.appendChild(cases);
  const camCase = new THREE.PerspectiveCamera(30, 1, 0.05, 300);
  const tailleR = new THREE.Vector2();
  let casesT = -99;
  const CASES_DUREE = 1.9, CASES_H = 0.4;
  function lancerCases(ca, cb) {
    casesT = temps;
    cases.style.setProperty('--ca', `#${ca.getHexString()}`);
    cases.style.setProperty('--cb', `#${cb.getHexString()}`);
    cases.classList.remove('cache');
    cases.classList.remove('joue'); void cases.offsetWidth; cases.classList.add('joue');
  }
  const teteDe = (i) => {
    const p = persos[i];
    if (p.tete) return p.tete.getWorldPosition(new THREE.Vector3());
    return p.racine.position.clone().add(new THREE.Vector3(0, 1.7 * (p.racine.scale.y || 1), 0));
  };
  /** Les trois cases, rendues par-dessus l'image (en bas de l'écran), chacune avec sa caméra. */
  function rendreCases() {
    const age = temps - casesT;
    if (age > CASES_DUREE || persos.length < 2) { if (!cases.classList.contains('cache')) cases.classList.add('cache'); return; }
    renderer.getSize(tailleR);
    const W = tailleR.x, H = tailleR.y, h = Math.round(H * CASES_H), w = W / 3, y0 = casesHaut ? Math.round(H * 0.89) - h : 0;
    const ta = teteDe(0), tb = teteDe(1);
    const vues = [
      { de: 0, vers: ta, face: tb, x: 0 },
      { de: 2, x: w },
      { de: 1, vers: tb, face: ta, x: 2 * w },
    ];
    renderer.setScissorTest(true);
    for (const [n, v] of vues.entries()) {
      if (age < n * 0.12) continue;   // elles arrivent l'une après l'autre
      if (v.de === 2) {
        camCase.fov = 62;
        camCase.position.copy(vortexPos).addScaledVector(vortexCote, 5).add(new THREE.Vector3(0, 0.5, 0));
        camCase.lookAt(vortexPos.clone().add(new THREE.Vector3(0, 6, 0)));
      } else {
        const dir = v.face.clone().sub(v.vers).setY(0).normalize();
        const cote = new THREE.Vector3(-dir.z, 0, dir.x);
        camCase.fov = 26 - Math.min(age, 1.5) * 4;   // un zoom lent sur le cri
        camCase.position.copy(v.vers).addScaledVector(dir, 0.95).addScaledVector(cote, n === 0 ? 0.18 : -0.18).add(new THREE.Vector3(0, -0.04, 0));
        camCase.lookAt(v.vers.clone().add(new THREE.Vector3(0, -0.03, 0)));
      }
      camCase.aspect = w / h;
      camCase.updateProjectionMatrix();
      renderer.setViewport(v.x, y0, w, h);
      renderer.setScissor(v.x, y0, w, h);
      renderer.render(scene, camCase);
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
  }

  const pos3 = (c, interp, i) => {
    const a = interp?.[i];
    const k = interp?.a ?? 1;
    return a ? vers3d(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k, a.z + (c.z - a.z) * k) : vers3d(c.x, c.y, c.z);
  };

  /* ---- Au Cinéma : la caméra ne filme pas le combat à travers le décor ---- */
  const deg = { k: -1, t: 0 };
  /** Le point p (3D) est-il dans un obstacle ? (murs des sorts, rochers qui flottent, gros projectiles) */
  function dansObstacle(p, mm) {
    for (const w of mm.murs) {
      const dx = p.x - w.x, dz = p.z - w.y, le = dx * w.ux + dz * w.uy, tr = -dx * w.uy + dz * w.ux;
      if (Math.abs(le) < w.demi + 0.3 && Math.abs(tr) < w.ep / 2 + 0.45 && p.y < w.h + 0.3) return true;
    }
    for (const f of flottants) { const r = f.userData.rCam ??= new THREE.Box3().setFromObject(f).getSize(new THREE.Vector3()).length() / 2; if (p.distanceTo(f.position) < r + 0.3) return true; }
    for (const q of mm.proj) if (q.r >= 0.6 && Math.hypot(p.x - q.x, p.y - q.z, p.z - q.y) < q.r + 0.4) return true;
    return false;
  }
  /** La caméra en c voit-elle les deux sorciers ? */
  function voitBien(c, mm, P) {
    if (dansObstacle(c, mm)) return false;
    for (const pi of P.slice(0, 2)) {
      const cible = pi.clone().add(new THREE.Vector3(0, 1.2, 0)), L = c.distanceTo(cible);
      for (let d = 0.6; d < L - 0.8; d += 0.5) if (dansObstacle(c.clone().lerp(cible, d / L), mm)) return false;
    }
    return true;
  }
  /** Le plan se suit-il ? Les deux (ou celui du gros plan) dans l'image, séparés à l'écran, pas trop près, pas filmés à la verticale. */
  const camTest = new THREE.PerspectiveCamera();
  function lisible(plan, P) {
    camTest.position.copy(plan.voulu); camTest.fov = plan.fov; camTest.aspect = camera.aspect; camTest.updateProjectionMatrix();
    camTest.lookAt(plan.vise); camTest.updateMatrixWorld();
    const ecran = (p, h) => { const q = p.clone().add(new THREE.Vector3(0, h, 0)); const devant = q.clone().applyMatrix4(camTest.matrixWorldInverse).z < -0.3; q.project(camTest); q.devant = devant; return q; };
    const dedans = (q) => q.devant && Math.abs(q.x) < 0.9 && Math.abs(q.y) < 0.9;
    const qui = plan.seul === 0 || plan.seul === 1 ? [plan.seul] : [0, 1];
    const torse = [], tete = [];
    for (const i of [0, 1]) { torse[i] = ecran(P[i], 1.0); tete[i] = ecran(P[i], 1.7); }
    if (qui.some((i) => !dedans(torse[i]) || !dedans(tete[i]))) return false;
    if (qui.length === 2) {
      if (Math.hypot(torse[0].x - torse[1].x, (torse[0].y - torse[1].y) * 0.6) < 0.28) return false;   // l'un devant l'autre
      for (const i of [0, 1]) if (tete[i].y - ecran(P[i], 0).y > 1.5) return false;   // trop près
      const mil = P[0].clone().lerp(P[1], 0.5), h = plan.voulu.y - mil.y, hz = Math.hypot(plan.voulu.x - mil.x, plan.voulu.z - mil.z);
      if (Math.atan2(h, hz) > 0.96) return false;   // trop à la verticale (55°)
    }
    return true;
  }
  /** Le plan voulu, ou un plan de côté qui montre les deux (gardé un moment, pour ne pas sauter d'un plan à l'autre). */
  function degager(plan, mm, P, dt) {
    deg.t = Math.max(0, deg.t - dt);
    const mil = P[0].clone().lerp(P[1], 0.5), ab = P[1].clone().sub(P[0]).setY(0), L = ab.length() || 1; ab.divideScalar(L);
    const lat = new THREE.Vector3(-ab.z, 0, ab.x);
    const vise = mil.clone().add(new THREE.Vector3(0, 1.1, 0));
    // Assez loin pour que les deux tiennent en largeur (écran étroit compris).
    const demiH = Math.atan(Math.tan((50 * Math.PI) / 360) * Math.min(camera.aspect, 1.8));
    const loin = Math.max(6, (L / 2 + 1.8) / Math.tan(demiH));
    const secours = [
      () => mil.clone().addScaledVector(lat, loin).add(new THREE.Vector3(0, 2.4, 0)),
      () => mil.clone().addScaledVector(lat, -loin).add(new THREE.Vector3(0, 2.4, 0)),
      () => mil.clone().addScaledVector(lat, loin * 1.15).addScaledVector(ab, -2).add(new THREE.Vector3(0, 5, 0)),
      () => mil.clone().addScaledVector(lat, -loin * 1.15).addScaledVector(ab, 2).add(new THREE.Vector3(0, 5, 0)),
      () => mil.clone().addScaledVector(lat, loin * 1.4).add(new THREE.Vector3(0, 8, 0)),
      () => mil.clone().addScaledVector(lat, -loin * 1.4).add(new THREE.Vector3(0, 8, 0)),
    ];
    const ok = (c, p) => voitBien(c, mm, P) && lisible(p, P);
    if (deg.t > 0 && deg.k >= 0) { const c = secours[deg.k](), p = { voulu: c, vise, fov: 50 }; if (ok(c, p)) return p; }
    const bon = ok(plan.voulu, plan);
    if (bon) { deg.k = -1; return plan; }
    for (let i = 0; i < secours.length; i++) {
      const c = secours[i](), p = { voulu: c, vise, fov: 50 };
      if (ok(c, p)) { p.vif = deg.k !== i; deg.k = i; deg.t = 1.2; return p; }
    }
    const p = { voulu: secours[0](), vise, fov: 50, vif: deg.k !== 0 }; deg.k = 0; deg.t = 1.2;
    return p;
  }

  function camera3e(mm, dt, P) {
    const L = mm.c[local], O = mm.c[1 - local];
    const pl = P[local], po = P[1 - local];
    const fxv = new THREE.Vector3(L.fx, 0, L.fy);
    const droite = new THREE.Vector3(-L.fy, 0, L.fx);
    const boss = O.kind === 'boss';
    const recul = boss ? 9.5 : 5.6, haut = boss ? 4.4 : 2.5;
    const voulu = pl.clone().addScaledVector(fxv, -recul).addScaledVector(droite, 0.9).add(new THREE.Vector3(0, haut + pl.y * 0.3, 0));
    // La caméra reste dans l'arène (un peu au-dessus du rebord).
    const d = Math.hypot(voulu.x, voulu.z);
    if (d > Rar + 4) voulu.multiplyScalar((Rar + 4) / d);
    const vise = pl.clone().lerp(po.clone().add(new THREE.Vector3(0, boss ? 3 : 1.1, 0)), boss ? 0.55 : 0.62).add(new THREE.Vector3(0, 0.9, 0));
    return { voulu, vise, fov: 58 };
  }

  function cameraCine(mm, P) {
    const tr = mm.territoire;
    if (mm.phase === 'intro' && dureeIntro(mm) > 150) {
      // Première manche : la caméra présente chaque sorcier de près pendant son entrée.
      const u = mm.t / dureeIntro(mm);
      if (u >= 0.93) return null;
      const j = u < 0.47 ? 0 : 1;
      const v = j ? (u - 0.47) / 0.46 : u / 0.47;
      const c = mm.c[j], p = P[j];
      const f = new THREE.Vector3(c.fx, 0, c.fy), cote = new THREE.Vector3(-f.z, 0, f.x);
      const a = (j ? -1 : 1) * (0.55 - v * 0.3);
      const r = 4.4 - v * 1.1;
      const haut = c.id === 'isaure' ? 1.6 * (1 - v) : 0;
      const voulu = p.clone().addScaledVector(f, Math.cos(a) * r).addScaledVector(cote, Math.sin(a) * r).add(new THREE.Vector3(0, 1.35 + haut, 0));
      return { voulu, vise: p.clone().add(new THREE.Vector3(0, 1.1 + haut * 0.8, 0)), fov: 42, vif: v < 0.03 };
    }
    if (mm.phase === 'intro') {
      const u = clamp(introT / 1.8, 0, 1);
      const a = Math.PI * (1.15 - u * 0.9);
      const r = Rar * (1.05 - u * 0.4);
      return { voulu: new THREE.Vector3(Math.cos(a) * r, 3 + (1 - u) * 6, Math.sin(a) * r), vise: new THREE.Vector3(0, 1.5, 0), fov: 52, vif: true };
    }
    if (tr && tr.phase === 'dome') {
      const c = mm.c[tr.e], p = P[tr.e];
      const f = new THREE.Vector3(c.fx, 0, c.fy);
      const cote = new THREE.Vector3(-f.z, 0, f.x);
      const mains = p.clone().addScaledVector(f, 0.45).add(new THREE.Vector3(0, 1.25, 0));
      const visage = p.clone().add(new THREE.Vector3(0, 1.62, 0));
      // Plan 1 : les mains, la caméra tourne lentement autour du signe.
      if (tr.t < CINE.regard) {
        const u = tr.t / CINE.regard;
        const a = -1.05 + u * 0.75;
        const r = 2.7 - u * 0.5;
        const voulu = mains.clone().addScaledVector(f, Math.cos(a) * r).addScaledVector(cote, Math.sin(a) * r).add(new THREE.Vector3(0, 0.35 - u * 0.15, 0));
        return { voulu, vise: mains.clone().add(new THREE.Vector3(0, 0.15, 0)), fov: 40 - u * 6, vif: true };
      }
      // Plan 2 : le regard, en contre-plongée, qui s'approche.
      if (tr.t < CINE.dome) {
        const u = (tr.t - CINE.regard) / (CINE.dome - CINE.regard);
        const voulu = visage.clone().addScaledVector(f, 2.3 - u * 0.7).addScaledVector(cote, 0.35).add(new THREE.Vector3(0, -0.75 + u * 0.15, 0));
        return { voulu, vise: visage, fov: 38 - u * 6, vif: true };
      }
      // Plan 3 : derrière le lanceur, la caméra s'élève pendant que le dôme se ferme.
      const u = lisse(clamp((tr.t - CINE.dome) / (CINE.ferme - CINE.dome + 15), 0, 1));
      const dos = p.clone().addScaledVector(f, -3.2).addScaledVector(cote, 0.9).add(new THREE.Vector3(0, 1.9, 0));
      const large = p.clone().addScaledVector(f, -Rar * 0.55).add(new THREE.Vector3(0, Rar * 0.75, 0));
      const voulu = dos.lerp(large, u);
      const vise = visage.clone().lerp(new THREE.Vector3(0, 0, 0), u * 0.75);
      return { voulu, vise, fov: 50 + u * 14, vif: tr.t < CINE.dome + 2 };
    }
    if (tr && tr.phase === 'choc') {
      const a = P[0], b = P[1];
      const mil = a.clone().lerp(b, 0.5);
      const ab = b.clone().sub(a).setY(0).normalize();
      const cote = new THREE.Vector3(-ab.z, 0, ab.x);
      const d = a.distanceTo(b);
      return { voulu: mil.clone().addScaledVector(cote, Math.max(8, d * 0.9)).add(new THREE.Vector3(0, 3.2, 0)), vise: mil.add(new THREE.Vector3(0, 3.4, 0)), fov: 64, vif: tr.t < 2 };
    }
    if (mm.phase === 'fin' || mm.phase === 'fin-manche') {
      const g = mm.phase === 'fin' ? mm.gagnant : null;
      const centre = g !== null && g >= 0 ? P[g] : P[local];
      const a = temps * 0.35;
      const r = mm.c[g ?? local]?.kind === 'boss' ? 14 : 6;
      return { voulu: centre.clone().add(new THREE.Vector3(Math.cos(a) * r, 2.5 + r * 0.2, Math.sin(a) * r)), vise: centre.clone().add(new THREE.Vector3(0, 1.2, 0)), fov: 50 };
    }
    return null;
  }

  /* ---------------- Une image ---------------- */
  function maj(mm, dt, interp) {
    temps += dt;
    const P = mm.c.map((c, i) => pos3(c, interp, i));
    introT = mm.phase === 'intro' ? introT + dt : 0;

    // Les combattants.
    mm.c.forEach((c, i) => {
      const p = persos[i];
      p.racine.position.copy(P[i]);
      p.racine.visible = !c.cache;
      p.maj(c, mm, dt, temps);
      // « Vidé » par Nihil : une brume pâle et des éclats noirs montent de lui.
      if (c.vide && !c.cache && R() < 0.5) fx.emettre({ p: P[i].clone().add(new THREE.Vector3((R() - 0.5) * 1, R() * 1.8, (R() - 0.5) * 1)), v: new THREE.Vector3(0, 0.8, 0), couleur: R() < 0.5 ? '#f4f4f8' : '#16161c', taille: 0.35, fin: 0.6, vie: 1, frein: 0.5, alpha: 0.45 });
      const coul = p.couleur;
      // Le moment fort de l'entrée en scène : un éclat de sa couleur dans ses mains (ou un portail, au sol).
      if (p.eclat) {
        p.eclat = false;
        const m0 = p.mains[0].getWorldPosition(new THREE.Vector3()), m1 = p.mains[1].getWorldPosition(new THREE.Vector3());
        const ici = m0.lerp(m1, 0.5);
        if (c.id === 'ilian') fx.anneau(P[i].clone().setY(1.0), { couleur: coul, rayon: 1.6, duree: 0.5, plat: false, face: camera.position, opacite: 1 });
        else if (c.id === 'tobias' || c.id === 'isaure' || c.id === 'corentin') fx.anneau(P[i].clone().setY(0.06), { couleur: coul, rayon: 3, duree: 0.45, opacite: 0.9 });
        fx.gerbe(ici, 26, { vitesse: 5, couleurs: ['#ffffff', '#' + coul.getHexString()], taille: 0.22, vie: 0.5, frein: 3 });
      }
      // La boule de feu qui grossit dans les mains.
      const charge = !!(c.action && c.action.k === 'charge');
      p.boule.visible = charge;
      if (charge) {
        const sp = c.kind === 'sorcier' ? sortDe(c, c.action.slot) : null;
        const lk = look(sp && sp.look);
        const u = Math.min(1, c.action.t / ((sp && sp.charge && sp.charge.duree) || 60));
        p.boule.material.color.set(lk[1]);
        p.boule.position.copy(P[i]).add(new THREE.Vector3(c.fx * 0.6, 1.25, c.fy * 0.6));
        p.boule.scale.setScalar(0.12 + u * 0.4 + Math.sin(temps * 30) * 0.02);
        if (R() < 0.7) {
          const dir = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(1.2);
          fx.emettre({ p: p.boule.position.clone().add(dir), v: dir.multiplyScalar(-2.4), couleur: u > 0.95 ? lk[0] : lk[1], taille: 0.25, vie: 0.4, frein: 0 });
        }
      }
      // Le bouclier.
      const garde = !!(c.action && c.action.k === 'garde');
      const bouc = garde || !!(c.action && c.action.k === 'bouclier');
      p.bouclier.visible = bouc;
      if (bouc) {
        p.bouclier.position.copy(P[i]).add(new THREE.Vector3(0, 1.05, 0));
        p.bouclier.material.uniforms.temps.value = temps;
        p.bouclier.material.uniforms.force.value = garde ? 1.4 : c.action.t <= SORTS.bouclier.parade ? 1.8 : 0.9;
        if (garde && R() < 0.5) fx.emettre({ p: P[i].clone().add(new THREE.Vector3((R() - 0.5) * 1.6, R() * 2, (R() - 0.5) * 1.6)), v: new THREE.Vector3(0, 1.5, 0), couleur: '#ffd36a', taille: 0.2, vie: 0.4 });
        p.bouclier.rotation.y = temps;
      }
      // Le signe : le sceau tourne derrière, de plus en plus grand.
      const signe = !!(c.action && c.action.k === 'signe');
      p.sceau.visible = signe;
      // Pendant les deux premiers plans du dôme, le sceau grandit derrière lui et la lumière s'enroule vers ses mains.
      const trd = mm.territoire;
      const cineMains = !!(trd && trd.phase === 'dome' && trd.e === i && trd.t < CINE.dome);
      if (cineMains) {
        p.sceau.visible = true;
        p.sceau.position.copy(P[i]).add(new THREE.Vector3(-c.fx * 0.9, 1.5, -c.fy * 0.9));
        p.sceau.lookAt(P[i].clone().add(new THREE.Vector3(c.fx * 5, 1.5, c.fy * 5)));
        p.sceau.rotateZ(temps * 0.8);
        p.sceau.scale.setScalar(1.2 + (trd.t / CINE.dome) * 1.4);
        const mains = P[i].clone().add(new THREE.Vector3(c.fx * 0.45, 1.25, c.fy * 0.45));
        for (let k = 0; k < 3; k++) {
          const a = R() * Math.PI * 2, r = 0.9 + R() * 0.9;
          const d = new THREE.Vector3(Math.cos(a) * r, (R() - 0.5) * 1.2, Math.sin(a) * r);
          fx.emettre({ p: mains.clone().add(d), v: d.clone().multiplyScalar(-2.2).add(new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(1.4)), couleur: R() < 0.25 ? '#ffffff' : coul, taille: 0.09 + R() * 0.08, fin: 0.02, vie: 0.45, frein: 0 });
        }
      }
      if (signe) {
        const u = Math.min(1, c.action.t / TERRITOIRE.signe);
        p.sceau.position.copy(P[i]).add(new THREE.Vector3(-c.fx * 0.6, 1.4, -c.fy * 0.6));
        p.sceau.lookAt(P[i].clone().add(new THREE.Vector3(c.fx * 5, 1.4, c.fy * 5)));
        p.sceau.rotateZ(temps * 2);
        p.sceau.scale.setScalar(0.3 + u * 0.9);
        if (R() < 0.8) fx.emettre({ p: P[i].clone().add(new THREE.Vector3((R() - 0.5) * 2, 0.1, (R() - 0.5) * 2)), v: new THREE.Vector3(0, 3 + R() * 3, 0), couleur: coul, taille: 0.22, vie: 0.8 });
      }
      // L'Éveil (après une Fêlure) : il brûle de sa couleur.
      if (c.eveil > 0 && R() < 0.9) fx.emettre({ p: P[i].clone().add(new THREE.Vector3((R() - 0.5) * 0.8, R() * 1.6, (R() - 0.5) * 0.8)), v: new THREE.Vector3(0, 2.5, 0), couleur: coul, taille: 0.3, fin: 0.05, vie: 0.5 });
      // Ralenti par le givre : du givre qui tombe.
      if (c.lent > 0 && R() < 0.4) fx.emettre({ p: P[i].clone().add(new THREE.Vector3((R() - 0.5) * 0.8, 0.5 + R() * 1.4, (R() - 0.5) * 0.8)), v: new THREE.Vector3(0, -0.8, 0), couleur: '#bff3ff', taille: 0.12, vie: 0.7 });
    });

    // Le décor.
    for (const d of decors.values()) {
      const casse = d.ob.pv <= 0;
      d.entier.visible = !casse;
      d.souche.visible = casse;
      if (d.secoue > 0) { d.secoue = Math.max(0, d.secoue - dt * 4); d.entier.rotation.z = Math.sin(temps * 60) * d.secoue * 0.05; }
    }
    // Les objets.
    synchro(mm.proj, projs, nouveauProj, (g, p) => {
      g.position.copy(vers3d(p.x, p.y, p.z));
      const lk = look(p.k), fam = g.userData.famille;
      if (fam === 'boule') {
        g.scale.setScalar(p.r * (1 + Math.sin(temps * 40) * 0.08));
        const feu = p.k === 'feu' || p.k === 'etincelle';
        for (let k = 0; k < (p.k === 'feu' ? 2 : 1); k++) fx.emettre({ p: g.position.clone().add(new THREE.Vector3((R() - 0.5) * p.r, (R() - 0.5) * p.r, (R() - 0.5) * p.r)), v: new THREE.Vector3((R() - 0.5), feu ? 1 + R() : -0.5, (R() - 0.5)), couleur: feu ? ['#ffe27a', '#ff7a1a', '#ff3a10'][(R() * 3) | 0] : lk[1], taille: p.r * 1.6, vie: 0.35, frein: 3 });
        if (p.renvoye && R() < 0.5) fx.emettre({ p: g.position.clone(), couleur: persos[p.e].couleur, taille: p.r * 2, vie: 0.3 });
      } else if (fam === 'pointe') {
        g.lookAt(g.position.clone().add(new THREE.Vector3(p.vx, p.vz, p.vy)));
        if (R() < 0.8) fx.emettre({ p: g.position.clone(), v: new THREE.Vector3((R() - 0.5), (R() - 0.5), (R() - 0.5)), couleur: p.renvoye ? persos[p.e].couleur : lk[0], taille: 0.18, vie: 0.5 });
      } else if (fam === 'croissant') {
        g.lookAt(g.position.clone().add(new THREE.Vector3(p.vx, p.vz, p.vy)));
        g.userData.tourne.rotation.z += dt * 18;
        if (R() < 0.7) fx.emettre({ p: g.position.clone(), couleur: p.renvoye ? persos[p.e].couleur : lk[1], taille: 0.25, vie: 0.25 });
      } else if (fam === 'epee') {
        if (R() < 0.9) fx.emettre({ p: g.position.clone().add(new THREE.Vector3(0, 1, 0)), couleur: lk[1], taille: 0.35, vie: 0.3 });
      } else if (fam === 'anneau') {
        g.lookAt(camera.position);
        g.scale.setScalar(1 + Math.sin(temps * 20) * 0.08);
        if (R() < 0.8) fx.emettre({ p: g.position.clone(), v: new THREE.Vector3((R() - 0.5) * 2, (R() - 0.5) * 2, (R() - 0.5) * 2), couleur: p.renvoye ? persos[p.e].couleur : lk[1], taille: 0.2, vie: 0.4 });
      } else {
        g.rotation.x += dt * 6; g.rotation.z += dt * 4;
        if (R() < 0.6) fx.emettre({ p: g.position.clone(), couleur: p.renvoye ? persos[p.e].couleur : lk[1], taille: p.k === 'meteore' ? 0.7 : 0.5, vie: 0.4 });
      }
    });
    synchro(mm.murs, murs, nouveauMur, (g, w) => {
      g.scale.y = Math.min(1, w.t / SORTS.mur.monte);
      g.material.opacity = (w.look === 'glace' ? 0.6 : 0.85) + (w.pv / w.pvMax) * 0.15;
      g.children[0].material.opacity = 0.4 + (w.pv / w.pvMax) * 0.6;
      if (w.look === 'flamme' && R() < 0.9) fx.emettre({ p: g.position.clone().add(new THREE.Vector3((R() - 0.5) * 2 * w.demi * Math.cos(g.rotation.y), w.h * R(), -(R() - 0.5) * 2 * w.demi * Math.sin(g.rotation.y))), v: new THREE.Vector3(0, 3 + R() * 2, 0), couleur: ['#ffe27a', '#ff7a1a', '#ff3a10'][(R() * 3) | 0], taille: 0.5, vie: 0.5 });
      if (w.look === 'glace' && R() < 0.2) fx.emettre({ p: g.position.clone().add(new THREE.Vector3(0, w.h, 0)), v: new THREE.Vector3(R() - 0.5, -1, R() - 0.5), couleur: '#cfffff', taille: 0.15, vie: 0.8 });
    });
    synchro(mm.mines, mines, nouvelleMine, (g, mi) => {
      const arme = mi.arme <= 0;
      g.userData.disque.rotation.z = temps * (arme ? 2 : 0.5);
      g.userData.noyau.position.y = 0.3 + Math.sin(temps * 4 + mi.id) * 0.06;
      const vis = mi.e === local ? 1 : 0.5;
      g.userData.disque.material.opacity = (arme ? 0.75 + Math.sin(temps * 8) * 0.25 : 0.3) * vis;
    });
    synchro(mm.runes, runes, nouvelleRune, (g, r) => { const u = 1 - r.t / g.userData.t0; g.userData.rempli.scale.setScalar(Math.max(0.05, u)); g.userData.rempli.material.opacity = 0.3 + u * 0.6; });
    synchro(mm.ondes, ondes, nouvelleOnde, (g, o) => {
      g.scale.set(o.r, o.r, 1);
      if (R() < 0.9) { const a = R() * Math.PI * 2; fx.emettre({ p: new THREE.Vector3(o.x + Math.cos(a) * o.r, 0.2, o.y + Math.sin(a) * o.r), v: new THREE.Vector3(0, 2 + R() * 2, 0), couleur: '#c8a070', taille: 0.6, vie: 0.5 }); }
    });

    synchro(mm.zones || [], zones, nouvelleZone, (g, z) => {
      const u = z.vie / z.vieMax, d = g.userData;
      d.disque.rotation.z = temps * (z.attire ? -2.5 : 0.4);
      d.disque.material.opacity = 0.5 * Math.min(1, u * 4);
      d.bord.material.opacity = 0.8 * Math.min(1, u * 4);
      if (R() < 0.6) {
        const a = R() * Math.PI * 2, r = z.rayon * Math.sqrt(R());
        const ici = g.position.clone().add(new THREE.Vector3(Math.cos(a) * r, 0.1, Math.sin(a) * r));
        fx.emettre(z.attire ? { p: ici, v: g.position.clone().sub(ici).multiplyScalar(1.5).setY(1.5), couleur: d.lk[0], taille: 0.2, vie: 0.6 } : { p: ici, v: new THREE.Vector3(0, 0.6, 0), couleur: d.lk[0], taille: 0.25, vie: 0.8 });
      }
    });

    // Les Territoires.
    majTerritoire(mm, dt, P);

    // L'arène qui vit : braseros, rochers qui flottent.
    for (const b of braseros) if (R() < 0.6) fx.emettre({ p: b.clone().add(new THREE.Vector3((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4)), v: new THREE.Vector3(0, 2 + R() * 1.5, 0), couleur: terrCle ? TERRITOIRES[terrCle].lumiere : TH.feu, taille: 0.45, fin: 0.05, vie: 0.6 });
    bougerFlottants(flottants, temps, dt);
    loin.maj(temps, dt);
    if (terrK < 0.5) air(m.arene, fx, Rar, camera.position);
    cielMat.uniforms.temps.value = temps;
    flashCiel = Math.min(0.6, Math.max(0, flashCiel - dt * 4));
    cielMat.uniforms.eclat.value = flashCiel * 0.25;

    // La caméra.
    const rp = regieF && regieF(mm, temps, P, Rar), cc = !rp && cameraCine(mm, P);
    let plan = rp || cc || camera3e(mm, dt, P);
    // Au Cinéma, un plan de combat doit se suivre : les deux dans l'image, bien séparés, rien devant ; sinon un plan de côté qui les montre.
    if (regieF && P.length > 1 && regieF.jeu && !cc) { const [a, b] = regieF.paire || [0, 1]; if (P[a] && P[b]) plan = degager(plan, mm, [P[a], P[b]], dt); }
    // plan.colle : la caméra suit le plan sans retard (mouvements rapides des cinématiques : tourbillon, travelling, vertigo).
    const k = plan.vif || plan.colle ? 1 : 1 - Math.exp(-dt * (mm.territoire && mm.territoire.phase !== 'actif' ? 5 : 7));
    cam.pos.lerp(plan.voulu, k);
    cam.vise.lerp(plan.vise, plan.vif || plan.colle ? 1 : 1 - Math.exp(-dt * 9));
    cam.fov = plan.vif || plan.colle ? plan.fov : cam.fov + (plan.fov - cam.fov) * Math.min(1, dt * 4);
    camera.position.copy(cam.pos);
    cam.secousse = Math.max(0, cam.secousse - dt * 2.2);
    if (cam.secousse > 0) {
      const s = cam.secousse * cam.secousse * 0.6;
      camera.position.add(new THREE.Vector3((R() - 0.5) * s, (R() - 0.5) * s, (R() - 0.5) * s));
    }
    camera.lookAt(cam.vise);
    // L'angle penché des cinématiques (plan.roulis, en radians).
    cam.roulis = (cam.roulis || 0) + ((plan.roulis || 0) - (cam.roulis || 0)) * (plan.vif ? 1 : Math.min(1, dt * 4));
    if (Math.abs(cam.roulis) > 0.001) camera.rotateZ(cam.roulis);
    if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    // Un pilier entre la caméra et son sorcier devient transparent.
    // (Dans une cinématique : entre la caméra et chacun des deux, et le milieu.)
    const cp = camera.position;
    const cibles = regieF && P.length > 1 ? [P[0], P[1], P[0].clone().lerp(P[1], 0.5)] : [P[local]];
    const masque = (d, pl) => {
      const sx = pl.x - cp.x, sz = pl.z - cp.z, L2 = sx * sx + sz * sz || 1;
      const u = clamp(((d.ob.x - cp.x) * sx + (d.ob.y - cp.z) * sz) / L2, 0, 1);
      return u < 0.98 && Math.hypot(d.ob.x - (cp.x + sx * u), d.ob.y - (cp.z + sz * u)) < d.ob.r + 0.8 + (1 - u) * 1.4;
    };
    for (const d of decors.values()) {
      if (d.ob.pv <= 0) continue;
      const cache = cibles.some((pl) => masque(d, pl));
      const op = d.op + ((cache ? 0.2 : 1) - d.op) * Math.min(1, dt * 8);
      if (Math.abs(op - d.op) < 0.002 && (op === 1 || cache)) continue;
      d.op = Math.abs(1 - op) < 0.01 ? 1 : op;
      for (const o of d.mailles) { o.material.opacity = o.userData.op0 * d.op; o.material.depthWrite = d.op >= 1; }
    }

    fx.maj(dt);
    if (postfx) {
      // Le Territoire pousse la lumière : bloom, rayons qui tombent du sommet du dôme, teinte, vignette.
      const T = terrCle ? TERRITOIRES[terrCle] : null;
      const k = terrK, choc = mm.territoire && mm.territoire.phase === 'choc' ? 1 : mm.territoire && mm.territoire.phase === 'bataille' ? 0.5 : 0;
      couleurPost.copy(T ? couleurPost.set(T.lumiere) : blanc);
      if (mm.territoire && mm.territoire.phase === 'bataille') couleurPost.set(TERRITOIRES[mm.territoire.ka].lumiere).lerp(new THREE.Color(TERRITOIRES[mm.territoire.kb].lumiere), 1 - mm.territoire.em);
      const v = sommetDome.set(0, Rar * 0.85, 0).project(camera);
      const centre = v.z < 1 && Math.abs(v.x) < 1.6 ? [v.x * 0.5 + 0.5, Math.min(1.2, v.y * 0.5 + 0.5)] : [0.5, 1.1];
      postfx.regler({
        expo: 1.12 + flashCiel * 0.1, bloom: 0.28 + k * 0.22 + flashCiel * 0.14, seuil: 1.15 - k * 0.12,
        rayons: 0.04 + k * 0.28, centre, long: 0.5 + k * 0.3, couleurRayons: couleurPost,
        teinte: couleurPost, teinteK: k * 0.22, sat: 1.08 + k * 0.18, contraste: 1.06 + k * 0.12,
        vignette: 0.22 + k * 0.22 + choc * 0.15, aberr: 0.002 + k * 0.003 + choc * 0.006,
      });
      postfx.rendre(scene, camera, temps);
    } else renderer.render(scene, camera);
    rendreCases();
  }

  function majTerritoire(mm, dt, P) {
    const tr = mm.territoire;
    const actif = tr && (tr.phase === 'actif' || (tr.phase === 'dome' && (tr.t > CINE.dome || tr.recouvre)));
    const bat = tr && tr.phase === 'bataille';
    if (tr && (tr.phase === 'dome' || tr.phase === 'actif' || bat)) terrCle = tr.recouvre && tr.phase === 'dome' && tr.t < CINE.ferme ? tr.recouvre : tr.k;   // Cinéma : le monde du plus fort recouvre l'autre quand son dôme se ferme
    if (bat && batCle && batCle !== tr.k) { flashCiel = Math.max(flashCiel, 0.7); secouer(0.35); }
    batCle = bat ? tr.k : null;
    const visee = bat ? 0.72 + Math.abs(tr.em - 0.5) * 0.56 : actif ? 1 : 0;
    terrK += (visee - terrK) * Math.min(1, dt * (actif || bat ? 2.5 : 1.5));
    if (terrK < 0.01 && !tr) terrCle = null;
    // Le dôme : il monte du sol et se referme en haut.
    const montee = tr && tr.phase === 'dome' ? lisse(clamp((tr.t - CINE.dome) / (CINE.ferme - CINE.dome), 0, 1)) : tr && (tr.phase === 'actif' || bat) ? 1 : domeProg;
    domeProg = montee;
    // Le dôme se ferme : un coup sourd, une onde qui court au sol, la lumière qui éclate au sommet.
    const fermeNow = !!(tr && tr.phase === 'dome' && tr.t >= CINE.ferme);
    if (fermeNow && !domeFerme) {
      const T = TERRITOIRES[tr.k];
      secouer(0.6);
      fx.anneau(new THREE.Vector3(0, 0.15, 0), { couleur: T.lumiere, rayon: Rar * 1.1, duree: 0.9, depart: 0.5, opacite: 1 });
      fx.anneau(new THREE.Vector3(0, 0.15, 0), { couleur: '#ffffff', rayon: Rar * 0.7, duree: 0.6, depart: 0.3, opacite: 0.8 });
      fx.eclat(new THREE.Vector3(0, Rar * 0.9, 0), T.lumiere, 60, 0.7, 50);
    }
    domeFerme = fermeNow;
    domeForce += ((tr && (tr.phase === 'actif' || tr.phase === 'dome' || bat) ? 1 : 0) - domeForce) * Math.min(1, dt * 3);
    dome.visible = domeForce > 0.01 && !!terrCle;
    const T = terrCle ? TERRITOIRES[terrCle] : null;
    if (T) {
      domeMat.uniforms.couleur.value.set(T.lumiere);
      if (bat) domeMat.uniforms.couleur.value.set(TERRITOIRES[tr.ka].lumiere).lerp(new THREE.Color(TERRITOIRES[tr.kb].lumiere), 1 - tr.em);
      domeMat.uniforms.prog.value = domeProg * 1.001;
      domeMat.uniforms.temps.value = temps;
      domeMat.uniforms.force.value = domeForce * (tr && tr.phase === 'actif' && tr.t > TERRITOIRE.duree - 60 ? 0.5 + 0.5 * Math.sin(temps * 20) : 1);
    }
    // Le ciel, la brume, la lumière.
    const ciel1 = new THREE.Color(BASE.ciel), ciel2 = new THREE.Color(BASE.horizon), br = new THREE.Color(BASE.brume), ru = new THREE.Color(BASE.runes);
    if (T) { ciel1.lerp(new THREE.Color(T.ciel), terrK); ciel2.lerp(new THREE.Color(T.brume), terrK); br.lerp(new THREE.Color(T.brume).multiplyScalar(0.5), terrK); ru.lerp(new THREE.Color(T.lumiere), terrK); }
    cielMat.uniforms.haut.value.copy(ciel1);
    cielMat.uniforms.bas.value.copy(ciel2);
    brume.color.copy(br);
    brume.density = TH.densite + terrK * 0.012;
    solMat.emissive.copy(ru);
    runeDecor.color.copy(ru);
    runeFlot.color.copy(ru);
    accent.color.copy(ru);
    accent.intensity = 18 + terrK * 25;
    hemi.color.set(TH.hemi[0]).lerp(T ? new THREE.Color(T.lumiere) : new THREE.Color(TH.hemi[0]), terrK * 0.6);
    // Le monde du Territoire, et les aiguilles de roche qui s'enfoncent quand il n'en a pas.
    const victime = tr && mm.c[1 - tr.e] ? vers3d(mm.c[1 - tr.e].x, mm.c[1 - tr.e].y, 1.2) : null;
    terr3d.maj(terrCle, terrK, temps, dt, { brume: brume.color, eclat: flashCiel, victime, flash: (v) => { flashCiel = Math.max(flashCiel, v); } });
    pics.position.y = ['ciel', 'puits', 'encre', 'horizon', 'atelier'].includes(terrCle) ? -terrK * 40 : 0;
    // La bataille : le front, entre les deux, là où les Territoires se touchent.
    frontK += ((bat ? 1 : 0) - frontK) * Math.min(1, dt * 4);
    front.visible = frontK > 0.01;
    if (front.visible && bat) {
      const a = P[0], b = P[1];
      const ab = b.clone().sub(a).setY(0);
      const d = Math.max(0.5, ab.length());
      ab.divideScalar(d);
      // em = 1 : le Territoire du joueur 0 a tout pris, le front est collé au joueur 1.
      const u = clamp(tr.em, 0.04, 0.96);
      const mil = a.clone().lerp(b, u).setY(0);
      // Le front s'étend jusqu'au bord du dôme, de part et d'autre.
      const larg = Rar * 2.2, haut = Rar * 0.95;
      front.scale.set(larg, haut, 1);
      front.position.set(mil.x, haut * 0.5 - 0.2, mil.z);
      front.lookAt(mil.x + ab.x, haut * 0.5 - 0.2, mil.z + ab.z);
      frontMat.uniforms.c0.value.set(TERRITOIRES[tr.ka].lumiere);
      frontMat.uniforms.c1.value.set(TERRITOIRES[tr.kb].lumiere);
      frontMat.uniforms.temps.value = temps;
      frontMat.uniforms.force.value = frontK * (0.9 + Math.sin(temps * 13) * 0.1);
      // Des étincelles le long du front.
      const cote = new THREE.Vector3(-ab.z, 0, ab.x);
      for (let i = 0; i < 3; i++) {
        const q = mil.clone().addScaledVector(cote, (R() - 0.5) * Rar * 1.6).setY(0.3 + R() * 4);
        fx.gerbe(q, 2, { vitesse: 5, couleurs: [new THREE.Color(TERRITOIRES[tr.ka].lumiere), new THREE.Color(TERRITOIRES[tr.kb].lumiere), new THREE.Color('#ffffff')], taille: 0.25, vie: 0.35 });
      }
    }
    // Le Choc : deux faisceaux qui se poussent.
    const enChoc = !!(tr && tr.phase === 'choc');
    choc.coeur.visible = enChoc;
    for (const f of choc.faisceaux) f.visible = enChoc;
    if (enChoc) {
      const tot = tr.appuis[0] + tr.appuis[1] + 4;
      const u = clamp(0.5 + (tr.appuis[0] - tr.appuis[1]) / tot * 0.9, 0.12, 0.88);
      const a = P[0].clone().add(new THREE.Vector3(0, 1.3, 0)), b = P[1].clone().add(new THREE.Vector3(0, 1.3, 0));
      const mil = a.clone().lerp(b, u);
      [[a, 0], [b, 1]].forEach(([de, i]) => {
        const f = choc.faisceaux[i];
        f.material.color.copy(persos[i].couleur);
        const L = de.distanceTo(mil);
        f.position.copy(de).lerp(mil, 0.5);
        f.scale.set(1 + Math.sin(temps * 30 + i) * 0.2, L, 1 + Math.sin(temps * 30 + i) * 0.2);
        f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mil.clone().sub(de).normalize());
      });
      choc.coeur.position.copy(mil);
      choc.coeur.scale.setScalar(3 + Math.sin(temps * 25) * 0.8);
      choc.coeur.material.color.copy(persos[0].couleur).lerp(persos[1].couleur, u);
      fx.gerbe(mil, 3, { vitesse: 8, couleurs: [persos[0].couleur, persos[1].couleur, new THREE.Color('#ffffff')], taille: 0.3, vie: 0.4 });
      cam.secousse = Math.max(cam.secousse, 0.35);
      vortexPos.copy(mil).setY(0);
      vortexCote.set(-(b.z - a.z), 0, b.x - a.x).normalize();
    }
    // Le vortex : tout le Choc, et les premières secondes d'une bataille (au Cinéma, la bataille commence sans Choc).
    const ph = tr ? tr.phase : null;
    if (ph !== phaseAvant) {
      if (persos.length > 1 && (ph === 'choc' || (ph === 'bataille' && phaseAvant !== 'choc'))) lancerCases(persos[0].couleur, persos[1].couleur);
      if (ph === 'bataille') batDebut = temps;
      phaseAvant = ph;
    }
    if (bat && persos.length > 1) {
      const a = P[0], b = P[1];
      vortexPos.copy(a).lerp(b, clamp(tr.em, 0.04, 0.96)).setY(0);
      vortexCote.set(-(b.z - a.z), 0, b.x - a.x).normalize();
    }
    const vVoulu = enChoc ? 1 : bat && temps - batDebut < 2.2 ? 1 : 0;
    vortexK += (vVoulu - vortexK) * Math.min(1, dt * (vVoulu ? 6 : 1.5));
    if (persos.length > 1) majVortex(dt, vortexK, vortexPos, persos[0].couleur, persos[1].couleur);
    if (vortexK > 0.3) flashCiel = Math.max(flashCiel, 0.1 * vortexK);
  }

  const P0 = (mm, i) => vers3d(mm.c[i].x, mm.c[i].y, 0);
  /* ---------------- Les événements ---------------- */
  function evenements(evs, mm) {
    for (const e of evs) {
      const coul = e.joueur >= 0 && persos[e.joueur] ? persos[e.joueur].couleur : new THREE.Color('#ffffff');
      const ici = e.x !== undefined ? vers3d(e.x, e.y, e.z ?? 1) : null;
      switch (e.type) {
        case 'eclair': {
          const a = vers3d(e.x, e.y, e.z), b = vers3d(e.x2, e.y2, e.z2);
          const c = e.nom && e.nom !== 'foudre' ? new THREE.Color(look(e.nom)[1]) : coul.clone().lerp(new THREE.Color('#e8fbff'), 0.45);
          fx.eclair(a, b, c, { epaisseur: e.nom === 'prisme' ? 0.22 : e.texte === 'renvoi' ? 0.14 : 0.1, branches: e.nom === 'prisme' || e.nom === 'gravite' ? 0 : 3, ecart: e.nom === 'prisme' ? 0.02 : e.nom === 'gravite' ? 0.4 : null });
          if (e.nom === 'prisme') fx.eclair(a, b, new THREE.Color('#ffffff'), { epaisseur: 0.08, branches: 0, ecart: 0.02 });
          fx.eclat(b, c, 25, 0.18);
          fx.gerbe(b, 18, { vitesse: 7, couleur: c, taille: 0.2, vie: 0.35 });
          flashCiel = Math.max(flashCiel, 0.4);
          break;
        }
        case 'resonance': if (e.n >= 2) fx.anneau(ici, { couleur: coul, rayon: 0.8 + e.n * 0.35, duree: 0.3, plat: false, face: camera.position, opacite: 0.5 + e.n * 0.1 }); break;
        case 'gong': {
          const sol = vers3d(e.x, e.y, 0.12);
          fx.anneau(sol, { couleur: '#ffd36a', rayon: 7, duree: 0.7, depart: 0.5, opacite: 1 });
          fx.anneau(sol, { couleur: '#ffffff', rayon: 4.5, duree: 0.45, depart: 0.3, opacite: 0.8 });
          fx.anneau(vers3d(e.x, e.y, 1.3), { couleur: '#ffc94a', rayon: 3.2, duree: 0.4, plat: false, face: camera.position, opacite: 1 });
          fx.eclat(vers3d(e.x, e.y, 1.5), '#ffd36a', 70, 0.35, 20);
          secouer(0.35);
          break;
        }
        case 'echo': fx.anneau(ici, { couleur: '#ffd36a', rayon: 1.6, duree: 0.35, plat: false, face: camera.position, opacite: 0.9 }); fx.gerbe(ici, 14, { vitesse: 5, couleurs: ['#ffd36a', '#ffffff'], taille: 0.22, vie: 0.3 }); fx.eclat(ici, '#ffd36a', 18, 0.15); break;
        case 'capture': fx.anneau(ici, { couleur: coul, rayon: 2.4, duree: 0.4, plat: false, face: camera.position, opacite: 0.9 }); fx.gerbe(ici, 24, { vitesse: 4, couleurs: [coul, new THREE.Color('#ffffff')], taille: 0.2, vie: 0.5 }); break;
        case 'relance': fx.eclat(ici, coul, 35, 0.25); fx.gerbe(ici, 20, { vitesse: 8, couleurs: [coul, new THREE.Color('#ffffff')], taille: 0.25, vie: 0.35 }); break;
        case 'orbite-fin': fx.gerbe(vers3d(e.x, e.y, 1.25), 16, { vitesse: 3, couleur: coul, taille: 0.2, vie: 0.5 }); break;
        case 'teleport': {
          const a = vers3d(e.x, e.y, 1), b = vers3d(e.x2, e.y2, 1);
          fx.gerbe(a, 40, { vitesse: 6, couleurs: [coul, new THREE.Color('#ffffff')], taille: 0.22, vie: 0.45 });
          fx.gerbe(b, 40, { vitesse: 6, couleurs: [coul, new THREE.Color('#ffffff')], taille: 0.22, vie: 0.45 });
          fx.anneau(b.clone().setY(0.12), { couleur: coul, rayon: 2.2, duree: 0.4, depart: 0.2 });
          fx.eclat(b, coul, 40, 0.25);
          break;
        }
        case 'ricochet': fx.eclat(ici, '#b8fff0', 22, 0.15); fx.gerbe(ici, 16, { vitesse: 7, couleurs: ['#ffffff', '#9ffcd8', '#ffb8f0'], taille: 0.16, vie: 0.35 }); break;
        case 'portail': {
          // Un sort avalé par un portail ressort ailleurs.
          const a = vers3d(e.x, e.y, e.z ?? 1.3), b = vers3d(e.x2, e.y2, 1.3);
          for (const q of [a, b]) { fx.anneau(q, { couleur: '#7a8cff', rayon: 1.6, duree: 0.45, plat: false, face: camera.position, opacite: 1 }); fx.eclat(q, '#9aa8ff', 30, 0.25); }
          fx.gerbe(b, 24, { vitesse: 6, couleurs: ['#ffffff', '#7a8cff'], taille: 0.22, vie: 0.4 });
          break;
        }
        case 'saigne': fx.gerbe(ici, 6, { vitesse: 2.5, couleurs: ['#ff2a3a', '#8a0010'], taille: 0.14, vie: 0.5 }); break;
        case 'tir': {
          if (e.texte === 'ciel') { fx.anneau(vers3d(e.x, e.y, 0.08), { couleur: '#ff2a2a', rayon: 1.1, duree: 0.4, depart: 1, opacite: 0.9 }); break; }
          if (e.texte === 'portail') fx.anneau(ici, { couleur: '#7a8cff', rayon: 1.1, duree: 0.35, plat: false, face: camera.position, opacite: 1 });
          const lk = look(e.nom); fx.eclat(ici, lk[1], e.texte === 'max' ? 40 : 16, 0.2); fx.gerbe(ici, e.texte === 'max' ? 20 : 8, { vitesse: 5, couleurs: lk, taille: 0.3, vie: 0.35 }); break; }
        case 'souffle': {
          const lk = look(e.nom), sol = vers3d(e.x, e.y, 0.15);
          if (e.texte === 'rond') {
            fx.anneau(sol, { couleur: lk[1], rayon: e.n, duree: 0.45, depart: 0.5, opacite: 1 });
            fx.anneau(vers3d(e.x, e.y, 1.2), { couleur: lk[0], rayon: e.n * 0.7, duree: 0.35, plat: false, face: camera.position, opacite: 0.9 });
            fx.eclat(vers3d(e.x, e.y, 1.3), lk[1], 60, 0.3, 20);
            secouer(0.35);
          } else {
            const dep = vers3d(e.x + e.fx * 0.8, e.y + e.fy * 0.8, 1.2);
            for (let k = 0; k < 30; k++) {
              const a = (R() - 0.5) * 1.1, ca = Math.cos(a), sa = Math.sin(a);
              const v = new THREE.Vector3(e.fx * ca - e.fy * sa, (R() - 0.3) * 0.3, e.fx * sa + e.fy * ca).multiplyScalar(e.n * (2 + R() * 1.5));
              fx.emettre({ p: dep.clone(), v, couleur: R() < 0.3 ? lk[0] : lk[1], taille: 0.35, vie: 0.3, frein: 2 });
            }
            fx.anneau(dep, { couleur: lk[1], rayon: 1.6, duree: 0.25, plat: false, face: camera.position, opacite: 0.9 });
          }
          break;
        }
        case 'attire': {
          const a = vers3d(e.x, e.y, e.z), b = vers3d(e.x2, e.y2, e.z2);
          fx.eclair(a, b, new THREE.Color(look(e.nom)[1]), { epaisseur: 0.07, branches: 0, duree: 0.35, ecart: 0.25 });
          if (e.texte === 'touche') fx.gerbe(b, 20, { vitesse: 5, couleur: look(e.nom)[1], taille: 0.3, vie: 0.4 });
          break;
        }
        case 'ruee': if (persos[e.joueur]) fx.fantome(persos[e.joueur].racine, '#ffd36a'); fx.gerbe(ici ? ici.clone().setY(0.4) : vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 0.4), 20, { vitesse: 5, couleurs: ['#ffd36a', '#ffffff'], taille: 0.3, vie: 0.35 }); break;
        case 'garde': fx.anneau(vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 0.1), { couleur: '#ffd36a', rayon: 1.8, duree: 0.3 }); break;
        case 'contre': fx.anneau(ici, { couleur: '#ffd36a', rayon: 2.8, duree: 0.35, plat: false, face: camera.position, opacite: 1 }); fx.eclat(ici, '#ffd36a', 50, 0.3); fx.gerbe(ici, 30, { vitesse: 9, couleurs: ['#ffffff', '#ffd36a'], taille: 0.3, vie: 0.35 }); secouer(0.4); break;
        case 'zone': fx.anneau(ici.clone().setY(0.08), { couleur: look(e.nom)[1], rayon: 3.5, duree: 0.4, depart: 0.3 }); break;
        case 'charge': break;
        case 'explosion': {
          const gros = e.texte === 'max';
          const roc = e.nom === 'rocher' || e.nom === 'pierre' || e.nom === 'meteore';
          fx.gerbe(ici, gros ? 120 : 60, { vitesse: gros ? 14 : 9, couleurs: roc ? ['#ffb347', '#c8a070', '#7a6a58'] : ['#fff1b0', '#ffb347', '#ff6a1a', '#ff3a10'], taille: gros ? 0.9 : 0.6, fin: 0.1, vie: 0.7, frein: 3, haut: 2 });
          fx.gerbe(ici, gros ? 30 : 14, { vitesse: 3, couleur: '#3a3036', taille: 1.4, fin: 2, vie: 1.4, frein: 1, haut: 2, alpha: 0.35 });
          fx.anneau(ici.clone().setY(0.15), { couleur: roc ? '#ffb347' : '#ff8a2a', rayon: gros ? 6 : 3.5, duree: 0.5 });
          fx.eclat(ici, '#ff7a1a', gros ? 90 : 45, 0.4, 22);
          if (roc) fx.debris(ici, 8, '#77705f', { taille: 1.4 });
          secouer(gros || roc ? 0.7 : 0.35);
          break;
        }
        case 'touche': {
          const givre = e.nom === 'givre';
          fx.gerbe(ici, givre ? 24 : e.dg > 8 ? 26 : 14, { vitesse: givre ? 5 : 8, couleurs: givre ? ['#ffffff', '#9fe9ff'] : ['#ffffff', '#fff1b0', coul], taille: 0.22, vie: 0.3 });
          if (e.nom === 'frappe' && !e.visuel) { fx.anneau(ici, { couleur: '#ffffff', rayon: 1.2, duree: 0.18, plat: false, face: camera.position }); secouer(0.18); }
          // Le coup porte la couleur de celui qui frappe ; un gros coup éclaire et secoue plus.
          const at = persos[e.src];
          if (at && at.couleur && e.dg > 8) {
            fx.anneau(ici, { couleur: at.couleur, rayon: 2 + e.dg * 0.06, duree: 0.28, plat: false, face: camera.position, opacite: 1 });
            fx.gerbe(ici, 18, { vitesse: 11, couleurs: [at.couleur, new THREE.Color('#ffffff')], taille: 0.18, vie: 0.35, frein: 3 });
            fx.eclat(ici, at.couleur, 30 + e.dg * 2, 0.2, 12);
            secouer(Math.min(0.55, 0.2 + e.dg * 0.015));
          }
          const p = persos[e.joueur];
          if (p.taper) p.taper();
          break;
        }
        case 'felure': {
          // La Fêlure : la couleur du frappeur fend l'air.
          const c = persos[e.joueur].couleur;
          for (let i = 0; i < 9; i++) {
            const dir = new THREE.Vector3(R() - 0.5, (R() - 0.3) * 0.8, R() - 0.5).normalize().multiplyScalar(2 + R() * 3);
            fx.eclair(ici, ici.clone().add(dir), i % 3 ? c : new THREE.Color('#ffffff'), { epaisseur: 0.07, duree: 0.5, branches: 1, ecart: 0.6 });
          }
          fx.anneau(ici, { couleur: c, rayon: 5, duree: 0.45, plat: false, face: camera.position, opacite: 1 });
          fx.anneau(ici.clone().setY(0.1), { couleur: c, rayon: 7, duree: 0.6 });
          fx.gerbe(ici, 90, { vitesse: 14, couleurs: [c, new THREE.Color('#ffffff'), new THREE.Color('#111111')], taille: 0.35, vie: 0.6, frein: 2.5 });
          fx.eclat(ici, c, 120, 0.5, 26);
          secouer(1);
          break;
        }
        case 'parade': fx.anneau(ici, { couleur: coul, rayon: 2.6, duree: 0.35, plat: false, face: camera.position, opacite: 1 }); fx.gerbe(ici, 30, { vitesse: 9, couleurs: ['#ffffff', coul], taille: 0.25, vie: 0.35 }); fx.eclat(ici, '#ffffff', 40, 0.25); break;
        case 'bloque': fx.gerbe(ici, 12, { vitesse: 6, couleur: coul, taille: 0.2, vie: 0.25 }); break;
        case 'renvoi': fx.gerbe(ici, 20, { vitesse: 6, couleur: coul, taille: 0.3, vie: 0.3 }); break;
        case 'esquive': if (persos[e.joueur]) fx.gerbe(ici.clone().setY(1), 10, { vitesse: 4, couleur: '#ffffff', taille: 0.2, vie: 0.25 }); break;
        case 'arrivee': if (ici) { fx.anneau(ici.clone().setY(0.1), { couleur: coul, rayon: 2.2, duree: 0.6, opacite: 0.9 }); fx.gerbe(ici.clone().setY(0.8), 30, { vitesse: 5, couleur: coul, taille: 0.3, vie: 0.5 }); } break;   // un renfort du Cinéma
        case 'dash': fx.fantome(persos[e.joueur].racine, persos[e.joueur].couleur); fx.gerbe(ici.clone().setY(0.3), 14, { vitesse: 4, couleur: coul, taille: 0.25, vie: 0.35 }); break;
        case 'saut2': fx.anneau(vers3d(e.x, e.y, mm.c[e.joueur].z), { couleur: coul, rayon: 1.4, duree: 0.3 }); break;
        case 'atterrit': fx.gerbe(ici.clone().setY(0.1), 12, { vitesse: 3, couleur: '#8a8496', taille: 0.5, vie: 0.5, alpha: 0.4 }); break;
        case 'mur': fx.gerbe(ici.clone().setY(0.2), 30, { vitesse: 5, couleur: '#a89c88', taille: 0.7, vie: 0.8, alpha: 0.5, haut: 1 }); fx.debris(ici, 5, '#8a8070', { taille: 0.8, vitesse: 4 }); secouer(0.25); break;
        case 'mur-brise': fx.debris(ici, 12, '#8a8070', { taille: 1.4 }); fx.gerbe(ici.clone().setY(1), 30, { vitesse: 5, couleur: '#a89c88', taille: 0.8, vie: 0.9, alpha: 0.4 }); break;
        case 'decor-brise': {
          const d = decors.get(e.n);
          const bois = e.nom === 'caisse';
          fx.debris(ici, bois ? 10 : 18, bois ? '#8a5a32' : '#7d7888', { taille: bois ? 1.1 : 1.8, vitesse: 9 });
          fx.gerbe(ici.clone().setY(1.5), 50, { vitesse: 6, couleur: bois ? '#b08a5a' : '#9a96a8', taille: 1, fin: 1.8, vie: 1.1, alpha: 0.35, frein: 1.5 });
          if (d && e.nom === 'pilier') fx.anneau(ici.clone().setY(0.1), { couleur: '#9a96a8', rayon: 4, duree: 0.6 });
          secouer(e.nom === 'pilier' ? 0.6 : 0.25);
          break;
        }
        case 'decor-touche': { const d = decors.get(e.n); if (d) d.secoue = 1; fx.debris(ici.clone().setY(1.2), 2, '#7d7888', { taille: 0.5, vitesse: 4, vie: 1 }); break; }
        case 'mine': fx.anneau(ici.clone().setY(0.08), { couleur: coul, rayon: 1.6, duree: 0.4 }); break;
        case 'mine-boom': fx.gerbe(ici.clone().setY(0.4), 70, { vitesse: 10, couleurs: [coul, new THREE.Color('#ffffff'), new THREE.Color('#ffd36a')], taille: 0.5, vie: 0.6, haut: 5 }); fx.anneau(ici.clone().setY(0.1), { couleur: coul, rayon: 4, duree: 0.45 }); fx.eclat(ici.clone().setY(1), coul, 60, 0.35); fx.debris(ici, 6, '#5d5a66', { taille: 0.8 }); secouer(0.5); break;
        case 'signe': fx.anneau(vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 0.1), { couleur: coul, rayon: 5, duree: 0.8 }); break;
        case 'secret': { const ici2 = vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 1.3); fx.anneau(ici2.clone().setY(0.1), { couleur: coul, rayon: 9, duree: 0.7, opacite: 1 }); fx.anneau(ici2, { couleur: '#ffd23a', rayon: 5, duree: 0.5, plat: false, face: camera.position, opacite: 1 }); fx.eclat(ici2, coul, 140, 0.7, 40); fx.gerbe(ici2, 90, { vitesse: 12, couleurs: [coul, new THREE.Color('#ffd23a'), new THREE.Color('#ffffff')], taille: 0.4, vie: 0.7 }); flashCiel = 0.8; secouer(0.8); break; }
        case 'sceau-brise': fx.gerbe(vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 1.4), 60, { vitesse: 9, couleurs: [coul, new THREE.Color('#ffffff')], taille: 0.3, vie: 0.6 }); fx.anneau(vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 1.4), { couleur: coul, rayon: 4, duree: 0.4, plat: false, face: camera.position }); secouer(0.4); break;
        case 'territoire': secouer(0.3); fx.anneau(vers3d(mm.c[e.joueur].x, mm.c[e.joueur].y, 0.1), { couleur: coul, rayon: Rar, duree: 1.6, opacite: 1 }); break;
        case 'territoire-actif': secouer(0.8); fx.eclat(new THREE.Vector3(0, 8, 0), TERRITOIRES[e.nom].lumiere, 80, 0.6, 40); break;
        case 'territoire-fin': fx.anneau(new THREE.Vector3(0, 0.2, 0), { couleur: '#ffffff', rayon: Rar, duree: 0.8, depart: Rar * 0.2 }); break;
        case 'bataille': {
          secouer(1); flashCiel = 1;
          for (const i of [0, 1]) { fx.anneau(P0(mm, i).setY(0.15), { couleur: persos[i].couleur, rayon: Rar, duree: 0.9, opacite: 1 }); fx.eclat(P0(mm, i).setY(1.4), persos[i].couleur, 80, 0.6, 30); }
          break;
        }
        case 'pousse': fx.anneau(vers3d(e.x, e.y, 1.2), { couleur: coul, rayon: 1.4, duree: 0.25, plat: false, face: camera.position, opacite: 0.8 }); break;
        case 'bataille-fin': {
          secouer(1.3); flashCiel = 1;
          const ici3 = vers3d(e.x, e.y, 1.4);
          const perdu = persos[1 - e.joueur]?.couleur || new THREE.Color('#ffffff');
          fx.eclat(ici3, perdu, 160, 0.8, 50);
          fx.gerbe(ici3, 120, { vitesse: 14, couleurs: [perdu, new THREE.Color('#ffffff')], taille: 0.45, vie: 0.9 });
          fx.anneau(new THREE.Vector3(0, 0.2, 0), { couleur: coul, rayon: Rar * 1.2, duree: 1, depart: 0.5, opacite: 1 });
          break;
        }
        case 'choc-fin': secouer(1); fx.eclat(new THREE.Vector3(0, 4, 0), '#ffffff', 120, 0.5, 40); flashCiel = 1; break;
        case 'ronce':
          if (e.texte === 'pousse') fx.anneau(ici.clone().setY(0.06), { couleur: '#ff5a9a', rayon: 1.4, duree: 0.45 });
          else { fx.gerbe(ici.clone().setY(0.3), 18, { vitesse: 4, couleurs: ['#3a6a20', '#6aa040', '#ff5a9a'], taille: 0.22, vie: 0.6, haut: 6 }); secouer(0.15); }
          break;
        case 'brule': fx.gerbe(ici.clone().setY(0.6), 8, { vitesse: 2, couleurs: ['#ff7a1a', '#ffd36a'], taille: 0.25, vie: 0.5, haut: 2 }); break;
        case 'onde':
          if (mm.c[1]?.id === 'meduse') { fx.anneau(ici.clone().setY(0.1), { couleur: '#8ff4ff', rayon: 3, duree: 0.35 }); secouer(0.4); break; }
          fx.debris(ici, 6, '#77705f', { taille: 0.9 }); fx.anneau(ici.clone().setY(0.1), { couleur: '#c8a070', rayon: 2.5, duree: 0.35 }); secouer(0.6); break;
        case 'boss-fouet': fx.anneau(ici.clone().setY(0.2), { couleur: '#c8a0ff', rayon: 5.5, duree: 0.35 }); fx.gerbe(ici.clone().setY(0.4), 40, { vitesse: 9, couleurs: ['#c8a0ff', '#8ff4ff'], taille: 0.3, vie: 0.5 }); secouer(0.5); break;
        case 'boss-perles': fx.gerbe(ici.clone().setY(4.5), 30, { vitesse: 5, couleurs: ['#effeff', '#8ff4ff'], taille: 0.35, vie: 0.5 }); break;
        case 'boss-aspire': fx.anneau(ici.clone().setY(0.15), { couleur: '#8ff4ff', rayon: 1, depart: 9, duree: 1, opacite: 0.7 }); fx.anneau(ici.clone().setY(0.15), { couleur: '#c8a0ff', rayon: 1, depart: 6, duree: 0.8, opacite: 0.7 }); break;
        case 'boss-eclate': fx.anneau(ici.clone().setY(0.2), { couleur: '#8ff4ff', rayon: 6.5, duree: 0.45 }); fx.eclat(ici.clone().setY(4), '#8ff4ff', 110, 0.6, 30); fx.gerbe(ici.clone().setY(2), 80, { vitesse: 12, couleurs: ['#effeff', '#8ff4ff', '#c8a0ff'], taille: 0.4, vie: 0.6 }); secouer(0.9); break;
        case 'boss-plonge': fx.anneau(ici.clone().setY(0.1), { couleur: '#c8a0ff', rayon: 5, duree: 0.5 }); fx.gerbe(ici.clone().setY(0.5), 70, { vitesse: 10, couleurs: ['#c8a0ff', '#8ff4ff', '#ffffff'], taille: 0.45, vie: 0.7, haut: 5 }); secouer(1); break;
        case 'combo': if (e.n >= 3) fx.anneau(vers3d(e.x, e.y, e.z), { couleur: e.n >= 4 ? '#ffd23a' : '#ffffff', rayon: 1.6 + e.n * 0.3, duree: 0.35, plat: false, face: camera.position }); break;
        case 'rune-boom':
          if (e.genre === 'plonge') break;
          if (e.genre === 'foudre') { fx.eclair(ici.clone().setY(16), ici.clone().setY(0), '#8ff4ff', { epaisseur: 0.25, duree: 0.25 }); fx.gerbe(ici.clone().setY(0.5), 30, { vitesse: 8, couleurs: ['#effeff', '#8ff4ff'], taille: 0.4, vie: 0.5, haut: 5 }); fx.anneau(ici.clone().setY(0.1), { couleur: '#8ff4ff', rayon: 2, duree: 0.3 }); secouer(0.25); break;
          } fx.eclair(ici.clone().setY(16), ici.clone().setY(0), '#ffb347', { epaisseur: 0.3, duree: 0.3 }); fx.gerbe(ici.clone().setY(0.5), 50, { vitesse: 9, couleurs: ['#ffb347', '#ff6a2a'], taille: 0.5, vie: 0.6, haut: 6 }); fx.anneau(ici.clone().setY(0.1), { couleur: '#ff6a2a', rayon: 3, duree: 0.4 }); secouer(0.35); break;
        case 'boss-poing': fx.anneau(ici.clone().setY(0.1), { couleur: '#ffb347', rayon: 4.5, duree: 0.45 }); fx.debris(ici, 12, '#77705f', { taille: 1.2, vitesse: 8 }); fx.gerbe(ici.clone().setY(0.3), 40, { vitesse: 6, couleur: '#a89c88', taille: 0.9, vie: 0.8, alpha: 0.4 }); secouer(0.9); break;
        case 'boss-mur': fx.debris(ici, 10, '#77705f', { taille: 1.2 }); secouer(0.7); break;
        case 'boss-sonne': fx.gerbe(ici.clone().setY(5), 50, { vitesse: 8, couleur: '#ffffff', taille: 0.5, vie: 0.5 }); break;
        case 'phase': fx.anneau(vers3d(e.x, e.y, 3), { couleur: '#ff3b1a', rayon: 14, duree: 1.2, plat: false, face: camera.position }); fx.eclat(vers3d(e.x, e.y, 5), '#ff3b1a', 120, 1, 40); secouer(1); break;
        case 'ko': fx.gerbe(ici.clone().setY(1), 80, { vitesse: 12, couleurs: ['#ffffff', persos[e.src].couleur], taille: 0.4, vie: 0.8 }); fx.anneau(ici.clone().setY(0.1), { couleur: persos[e.src].couleur, rayon: 6, duree: 0.7 }); secouer(0.8); break;
        case 'releve': fx.gerbe(vers3d(mm.c[e.joueur ?? 1].x, mm.c[e.joueur ?? 1].y, 1), 30, { vitesse: 4, couleur: '#ffd27a', taille: 0.4, vie: 0.6 }); break;
        default:
      }
    }
  }

  function secouer(f) { cam.secousse = Math.max(cam.secousse, f); }

  /** Où tombe un point du combat sur l'écran (en pixels). */
  function ecranDe(x, y, z) {
    const v = vers3d(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * renderer.domElement.clientWidth, y: (-v.y * 0.5 + 0.5) * renderer.domElement.clientHeight, devant: v.z < 1 };
  }

  function redimensionner() {
    const w = hote.clientWidth || innerWidth, h = hote.clientHeight || innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fx.redimensionner();
  }
  addEventListener('resize', redimensionner);

  function detruire() {
    removeEventListener('resize', redimensionner);
    fx.detruire();
    postfx?.detruire();
    cases.remove();
    renderer.dispose();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    renderer.domElement.remove();
  }

  return { maj, evenements, secouer, ecranDe, redimensionner, detruire, Rar, regie: (f) => { regieF = f; }, flash: (v) => { flashCiel = Math.max(flashCiel, v); } };
}

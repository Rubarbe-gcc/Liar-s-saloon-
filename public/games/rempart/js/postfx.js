/**
 * REMPART — le rendu « réaliste » : la scène est rendue en HDR (demi-flottants,
 * anticrénelage 4×) dans une cible, puis :
 *  1. occlusion ambiante (SSAO, demi-résolution, flou qui respecte la profondeur) ;
 *  2. bloom (seuil doux, 5 niveaux de flou) pour les lueurs, la lave, l'ambre ;
 *  3. composition : tone mapping ACES, étalonnage (contraste, saturation, teinte
 *     des ombres et des lumières), vignette, légère aberration et grain, sRGB.
 * Tout est écrit ici (pas de modules complémentaires de Three.js).
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const passe = (fs, uniforms = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });

const FS_AO = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tProf;
uniform mat4 uProj, uProjInv;
uniform vec2 uTaille;
uniform float uRayon, uForce;
vec3 posVue(vec2 uv) {
  float z = texture2D(tProf, uv).x * 2.0 - 1.0;
  vec4 p = uProjInv * vec4(uv * 2.0 - 1.0, z, 1.0);
  return p.xyz / p.w;
}
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float d = texture2D(tProf, vUv).x;
  if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 P = posVue(vUv);
  vec3 N = normalize(cross(dFdx(P), dFdy(P)));
  float a0 = h12(vUv * uTaille) * 6.2831;
  float occ = 0.0;
  const int NB = 12;
  for (int i = 0; i < NB; i++) {
    float fi = float(i);
    float a = a0 + fi * 2.39996;
    float r = uRayon * (0.25 + 0.75 * fract(fi * 0.618 + h12(vUv + fi)));
    vec3 dir = vec3(cos(a), sin(a), 0.6 + 0.4 * fract(fi * 0.37));
    // Un repère autour de la normale, vers l'hémisphère visible.
    vec3 t = normalize(abs(N.z) < 0.9 ? cross(N, vec3(0.0, 0.0, 1.0)) : cross(N, vec3(1.0, 0.0, 0.0)));
    vec3 b = cross(N, t);
    vec3 S = P + (t * dir.x + b * dir.y + N * dir.z) * r;
    vec4 q = uProj * vec4(S, 1.0);
    vec2 uv = q.xy / q.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
    float zs = posVue(uv).z;
    float portee = smoothstep(0.0, 1.0, r / max(abs(P.z - zs), 1e-4));
    occ += (zs >= S.z + 0.02 ? 1.0 : 0.0) * portee;
  }
  float ao = 1.0 - occ / float(NB) * uForce;
  gl_FragColor = vec4(vec3(clamp(ao, 0.0, 1.0)), 1.0);
}`;

const FS_FLOU_AO = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tAO, tProf;
uniform vec2 uPas;
void main() {
  float d0 = texture2D(tProf, vUv).x;
  float s = 0.0, w = 0.0;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
    vec2 o = vec2(float(x), float(y)) * uPas;
    float dd = texture2D(tProf, vUv + o).x;
    float k = 1.0 / (1.0 + abs(dd - d0) * 4000.0);
    s += texture2D(tAO, vUv + o).x * k; w += k;
  }
  gl_FragColor = vec4(vec3(s / w), 1.0);
}`;

const FS_CLAIR = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene;
uniform float uSeuil;
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uSeuil, uSeuil * 1.8, l);
  gl_FragColor = vec4(min(c * k, vec3(40.0)), 1.0);
}`;

// Flou gaussien séparable à 9 prises (poids linéaires).
const FS_FLOU = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uDir;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
  c += texture2D(tSrc, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture2D(tSrc, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture2D(tSrc, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
  c += texture2D(tSrc, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
  gl_FragColor = vec4(c, 1.0);
}`;

const FS_FINAL = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene, tAO, tB0, tB1, tB2, tB3, tB4;
uniform float uExpo, uBloom, uTemps, uAO, uSat, uContraste, uVignette, uGrain;
uniform vec3 uOmbre, uLumiere;
uniform vec2 uTaille;
vec3 aces(vec3 x) {
  const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  x = A * x;
  vec3 a = x * (x + 0.0245786) - 0.000090537;
  vec3 b = x * (0.983729 * x + 0.4329510) + 0.238081;
  return clamp(B * (a / b), 0.0, 1.0);
}
vec3 versSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 dc = (vUv - 0.5);
  float r2 = dot(dc, dc);
  // Légère aberration chromatique sur les bords.
  vec2 ab = dc * r2 * 0.012;
  vec3 c;
  c.r = texture2D(tScene, vUv + ab).r;
  c.g = texture2D(tScene, vUv).g;
  c.b = texture2D(tScene, vUv - ab).b;
  float ao = mix(1.0, texture2D(tAO, vUv).r, uAO);
  c *= ao;
  vec3 bl = texture2D(tB0, vUv).rgb * 0.5 + texture2D(tB1, vUv).rgb * 0.6 + texture2D(tB2, vUv).rgb * 0.7
          + texture2D(tB3, vUv).rgb * 0.8 + texture2D(tB4, vUv).rgb * 0.9;
  c += bl * uBloom;
  c = versSRGB(aces(c * uExpo));
  // Étalonnage (en espace perceptuel) : ombres et lumières teintées, contraste doux, saturation.
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c * uOmbre, c * uLumiere, smoothstep(0.2, 0.8, l));
  c = mix(c, (c - 0.5) * uContraste + 0.5, smoothstep(0.0, 0.25, l));
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c *= 1.0 - uVignette * smoothstep(0.12, 0.62, r2 * 1.6);
  c = clamp(c, 0.0, 1.0);
  c += (h12(vUv * uTaille + fract(uTemps) * 91.7) - 0.5) * uGrain;
  gl_FragColor = vec4(c, 1.0);
}`;

export function creerPostFx(renderer, { mobile = false } = {}) {
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const ecran = new THREE.Scene();
  ecran.add(quad);

  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const rtScene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4, depthTexture: depth, depthBuffer: true });
  const rtAO = new THREE.WebGLRenderTarget(1, 1, { ...opts, type: THREE.UnsignedByteType });
  const rtAO2 = new THREE.WebGLRenderTarget(1, 1, { ...opts, type: THREE.UnsignedByteType });
  const NIV = 5;
  const bloomA = [], bloomB = [];
  for (let i = 0; i < NIV; i++) { bloomA.push(new THREE.WebGLRenderTarget(1, 1, opts)); bloomB.push(new THREE.WebGLRenderTarget(1, 1, opts)); }
  const rtClair = new THREE.WebGLRenderTarget(1, 1, opts);

  const mAO = passe(FS_AO, { tProf: { value: depth }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() }, uTaille: { value: new THREE.Vector2() }, uRayon: { value: 0.55 }, uForce: { value: 1.25 } });
  const mFlouAO = passe(FS_FLOU_AO, { tAO: { value: null }, tProf: { value: depth }, uPas: { value: new THREE.Vector2() } });
  const mClair = passe(FS_CLAIR, { tScene: { value: rtScene.texture }, uSeuil: { value: 1.15 } });
  const mFlou = passe(FS_FLOU, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  const mFinal = passe(FS_FINAL, {
    tScene: { value: rtScene.texture }, tAO: { value: rtAO.texture },
    tB0: { value: bloomA[0].texture }, tB1: { value: bloomA[1].texture }, tB2: { value: bloomA[2].texture }, tB3: { value: bloomA[3].texture }, tB4: { value: bloomA[4].texture },
    uExpo: { value: 1 }, uBloom: { value: 0.55 }, uTemps: { value: 0 }, uAO: { value: 1 }, uSat: { value: 1.08 }, uContraste: { value: 1.06 },
    uVignette: { value: 0.22 }, uGrain: { value: 0.018 }, uOmbre: { value: new THREE.Color(0.96, 0.98, 1.06) }, uLumiere: { value: new THREE.Color(1.04, 1.0, 0.95) },
    uTaille: { value: new THREE.Vector2() },
  });
  let avecAO = !mobile;

  let L = 0, H = 0;
  function taille(w, h) {
    if (w === L && h === H) return;
    L = w; H = h;
    rtScene.setSize(w, h);
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1);
    rtAO.setSize(w2, h2); rtAO2.setSize(w2, h2); rtClair.setSize(w2, h2);
    for (let i = 0; i < NIV; i++) {
      const k = 2 ** (i + 1);
      bloomA[i].setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)));
      bloomB[i].setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)));
    }
    mAO.uniforms.uTaille.value.set(w2, h2);
    mFinal.uniforms.uTaille.value.set(w, h);
  }

  function dessiner(m, cible) {
    quad.material = m;
    renderer.setRenderTarget(cible);
    renderer.render(ecran, ortho);
  }

  /** Règle l'étalonnage selon l'ambiance (exposition, force du bloom…). */
  function regler(o = {}) {
    const u = mFinal.uniforms;
    if (o.expo != null) u.uExpo.value = o.expo;
    if (o.bloom != null) u.uBloom.value = o.bloom;
    if (o.sat != null) u.uSat.value = o.sat;
    if (o.contraste != null) u.uContraste.value = o.contraste;
    if (o.ombre) u.uOmbre.value.set(o.ombre);
    if (o.lumiere) u.uLumiere.value.set(o.lumiere);
    if (o.seuil != null) mClair.uniforms.uSeuil.value = o.seuil;
    if (o.ao != null) avecAO = !!o.ao && !mobile;
  }

  function rendre(scene, camera, temps) {
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
    taille(sz.x, sz.y);
    const tm = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);
    renderer.toneMapping = tm;

    if (avecAO) {
      mAO.uniforms.uProj.value.copy(camera.projectionMatrix);
      mAO.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      dessiner(mAO, rtAO2);
      mFlouAO.uniforms.tAO.value = rtAO2.texture;
      mFlouAO.uniforms.uPas.value.set(1 / rtAO.width, 1 / rtAO.height);
      dessiner(mFlouAO, rtAO);
      mFinal.uniforms.uAO.value = 1;
    } else mFinal.uniforms.uAO.value = 0;

    // Bloom : parties claires, puis flous de plus en plus larges.
    dessiner(mClair, rtClair);
    let src = rtClair;
    for (let i = 0; i < NIV; i++) {
      mFlou.uniforms.tSrc.value = src.texture;
      mFlou.uniforms.uDir.value.set(1 / bloomA[i].width, 0);
      dessiner(mFlou, bloomB[i]);
      mFlou.uniforms.tSrc.value = bloomB[i].texture;
      mFlou.uniforms.uDir.value.set(0, 1 / bloomA[i].height);
      dessiner(mFlou, bloomA[i]);
      src = bloomA[i];
    }
    mFinal.uniforms.uTemps.value = temps;
    dessiner(mFinal, null);
  }

  return { rendre, regler, rtAO };
}

/**
 * SCEAU — le post-traitement : la scène est rendue en HDR (demi-flottants) dans une cible, puis :
 *  1. bloom (seuil doux, 5 niveaux de flou) : tout ce qui brille déborde de lumière ;
 *  2. rayons de lumière (flou radial des parties claires vers un point : le sommet du dôme) ;
 *  3. composition : tone mapping ACES (comme Three, avec son ×1/0,6), étalonnage (contraste,
 *     saturation, teinte du Territoire), vignette, aberration sur les bords, grain, sRGB.
 * Le Territoire pousse tout ça (regler à chaque image). Écrit à la main, sans modules de Three.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const passe = (fs, uniforms = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });

const FS_CLAIR = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene;
uniform float uSeuil;
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uSeuil, uSeuil * 1.8, l);
  gl_FragColor = vec4(min(c * k, vec3(30.0)), 1.0);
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

// Les rayons : on remonte vers la source de lumière en accumulant les parties claires.
const FS_RAYONS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uCentre;
uniform float uLong;
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 d = (uCentre - vUv) * uLong / 28.0;
  vec2 uv = vUv + d * h12(vUv * 913.0);
  vec3 s = vec3(0.0);
  float poids = 1.0;
  for (int i = 0; i < 28; i++) {
    s += texture2D(tSrc, uv).rgb * poids;
    poids *= 0.955;
    uv += d;
  }
  gl_FragColor = vec4(s / 14.0, 1.0);
}`;

const FS_FINAL = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene, tB0, tB1, tB2, tB3, tB4, tRayons;
uniform float uExpo, uBloom, uRayons, uTemps, uSat, uContraste, uVignette, uGrain, uAberr, uTeinteK;
uniform vec3 uTeinte, uCouleurRayons;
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
  vec2 dc = vUv - 0.5;
  float r2 = dot(dc, dc);
  vec2 ab = dc * r2 * uAberr;
  vec3 c;
  c.r = texture2D(tScene, vUv + ab).r;
  c.g = texture2D(tScene, vUv).g;
  c.b = texture2D(tScene, vUv - ab).b;
  vec3 bl = texture2D(tB0, vUv).rgb * 0.5 + texture2D(tB1, vUv).rgb * 0.6 + texture2D(tB2, vUv).rgb * 0.7
          + texture2D(tB3, vUv).rgb * 0.8 + texture2D(tB4, vUv).rgb * 0.9;
  c += bl * uBloom;
  c += texture2D(tRayons, vUv).rgb * uCouleurRayons * uRayons;
  c = versSRGB(aces(c * uExpo));
  // Étalonnage : la teinte du Territoire dans les ombres et les tons moyens, contraste, saturation.
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, c * mix(vec3(1.0), uTeinte * 1.25, 0.55), uTeinteK * (1.0 - smoothstep(0.55, 1.0, l)));
  c = mix(c, (c - 0.5) * uContraste + 0.5, smoothstep(0.0, 0.25, l));
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c *= 1.0 - uVignette * smoothstep(0.1, 0.62, r2 * 1.6);
  c = clamp(c, 0.0, 1.0);
  c += (h12(vUv * uTaille + fract(uTemps) * 91.7) - 0.5) * uGrain;
  gl_FragColor = vec4(c, 1.0);
}`;

export function creerPostFx(renderer, { leger = false } = {}) {
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const ecran = new THREE.Scene();
  ecran.add(quad);

  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: leger ? 0 : 4, depthBuffer: true });
  const NIV = leger ? 4 : 5;
  const bloomA = [], bloomB = [];
  for (let i = 0; i < 5; i++) { bloomA.push(new THREE.WebGLRenderTarget(1, 1, opts)); bloomB.push(new THREE.WebGLRenderTarget(1, 1, opts)); }
  const rtClair = new THREE.WebGLRenderTarget(1, 1, opts);
  const rtRayons = new THREE.WebGLRenderTarget(1, 1, opts);
  const noir = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  noir.needsUpdate = true;

  const mClair = passe(FS_CLAIR, { tScene: { value: rtScene.texture }, uSeuil: { value: 1.1 } });
  const mFlou = passe(FS_FLOU, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  const mRayons = passe(FS_RAYONS, { tSrc: { value: null }, uCentre: { value: new THREE.Vector2(0.5, 0.9) }, uLong: { value: 0.6 } });
  const mFinal = passe(FS_FINAL, {
    tScene: { value: rtScene.texture },
    tB0: { value: bloomA[0].texture }, tB1: { value: bloomA[1].texture }, tB2: { value: bloomA[2].texture }, tB3: { value: bloomA[3].texture }, tB4: { value: leger ? noir : bloomA[4].texture },
    tRayons: { value: rtRayons.texture },
    uExpo: { value: 1.15 / 0.6 }, uBloom: { value: 0.35 }, uRayons: { value: 0 }, uTemps: { value: 0 }, uSat: { value: 1.06 }, uContraste: { value: 1.05 },
    uVignette: { value: 0.22 }, uGrain: { value: 0.014 }, uAberr: { value: 0.01 }, uTeinteK: { value: 0 },
    uTeinte: { value: new THREE.Color(1, 1, 1) }, uCouleurRayons: { value: new THREE.Color(1, 1, 1) },
    uTaille: { value: new THREE.Vector2() },
  });

  let L = 0, H = 0;
  function taille(w, h) {
    if (w === L && h === H) return;
    L = w; H = h;
    rtScene.setSize(w, h);
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1);
    rtClair.setSize(w2, h2);
    rtRayons.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
    for (let i = 0; i < 5; i++) {
      const k = 2 ** (i + 1);
      bloomA[i].setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)));
      bloomB[i].setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)));
    }
    mFinal.uniforms.uTaille.value.set(w, h);
  }

  function dessiner(m, cible) {
    quad.material = m;
    renderer.setRenderTarget(cible);
    renderer.render(ecran, ortho);
  }

  /**
   * Les réglages de l'image : expo, bloom, seuil, rayons (force), centre ([x, y] de 0 à 1), long,
   * couleurRayons, teinte (Color) et teinteK, sat, contraste, vignette, aberr, grain.
   */
  function regler(o = {}) {
    const u = mFinal.uniforms;
    if (o.expo != null) u.uExpo.value = o.expo / 0.6;
    if (o.bloom != null) u.uBloom.value = o.bloom;
    if (o.seuil != null) mClair.uniforms.uSeuil.value = o.seuil;
    if (o.rayons != null) u.uRayons.value = o.rayons;
    if (o.centre) mRayons.uniforms.uCentre.value.set(o.centre[0], o.centre[1]);
    if (o.long != null) mRayons.uniforms.uLong.value = o.long;
    if (o.couleurRayons) u.uCouleurRayons.value.copy(o.couleurRayons);
    if (o.teinte) u.uTeinte.value.copy(o.teinte);
    if (o.teinteK != null) u.uTeinteK.value = o.teinteK;
    if (o.sat != null) u.uSat.value = o.sat;
    if (o.contraste != null) u.uContraste.value = o.contraste;
    if (o.vignette != null) u.uVignette.value = o.vignette;
    if (o.aberr != null) u.uAberr.value = o.aberr;
    if (o.grain != null) u.uGrain.value = o.grain;
  }

  function rendre(scene, camera, temps) {
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
    taille(sz.x, sz.y);
    const tm = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);
    renderer.toneMapping = tm;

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
    if (mFinal.uniforms.uRayons.value > 0.01) {
      mRayons.uniforms.tSrc.value = bloomA[0].texture;
      dessiner(mRayons, rtRayons);
    }
    mFinal.uniforms.uTemps.value = temps;
    dessiner(mFinal, null);
  }

  function detruire() {
    for (const rt of [rtScene, rtClair, rtRayons, ...bloomA, ...bloomB]) rt.dispose();
    for (const m of [mClair, mFlou, mRayons, mFinal]) m.dispose();
    noir.dispose();
  }

  return { rendre, regler, detruire };
}

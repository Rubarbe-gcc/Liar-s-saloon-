/**
 * SCEAU — les décors des Territoires : quand le dôme se referme, l'arène devient
 * un autre monde. Chaque Territoire a son sol animé (shader), son ciel, le monde
 * autour de l'arène (au-delà du bord), ses pièces en 3D et ses lumières.
 *
 * Tout est seulement visuel (rien ne gêne le combat) et construit à la première
 * apparition. creerTerritoires(...) → { maj(k, force, temps, dt, o) }.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { LUEUR } from './effets3d.js';

const R = Math.random;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MODES = { forge: 0, ciel: 1, lac: 2, menhirs: 3, encre: 4, echos: 5, puits: 6, miroirs: 7, epees: 8, horizon: 9, atelier: 10, jardin: 11, clepsydre: 12, meute: 13,
  zenith: 14, tempete: 15, marais: 16, maree: 17, eclipse: 18, pole: 19, reverie: 20, ruche: 21, nuee: 22, origami: 23, geole: 24, sporee: 25, grandjeu: 26, limbes: 27, brouillard: 28, concert: 29,
  grandetoile: 30, mecanique: 31, saline: 32, creuset: 33, blanc: 34, tableau: 35, fournaise: 0, page: 34, vivant: 35 };   // fournaise : le démon du Cinéma (sol de lave de la forge, son propre décor)

/* ---------------- Les shaders ---------------- */

const OUTILS = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < OCT; i++) { s += a * bruit(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
vec3 voro(vec2 p){ vec2 n = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = vec2(h21(n + g), h21(n + g + 17.3));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = h21(n + g + 3.7); } else if (d < d2) d2 = d; }
  return vec3(d1, d2 - d1, id); }
vec3 arcenciel(float t){ return 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67))); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

/** Le sol : le même shader dessine l'arène (dehors = 0) et le monde autour (dehors = 1). */
const SOL_FRAG = `
uniform float temps; uniform float force; uniform int mode; uniform float dehors; uniform float Rar; uniform vec3 brume;
varying vec2 vP;
${OUTILS}
void main(){
  vec2 p = vP; float r = length(p);
  vec3 col = vec3(0.0);
  if (mode == 0) {
    // La Forge : une croûte de basalte, fendue de lave qui coule.
    vec2 q = p * (dehors > 0.5 ? 0.22 : 0.55);
    vec3 v = voro(q + vec2(fbm(p * 0.3) * 0.8));
    float fente = 1.0 - smoothstep(0.0, dehors > 0.5 ? 0.25 : 0.09, v.y);
    float flux = fbm(p * 0.8 + vec2(temps * 0.15, -temps * 0.1));
    float chaleur = smoothstep(0.5, 0.9, fbm(p * 0.25 - temps * 0.05));
    vec3 croute = mix(vec3(0.05, 0.035, 0.03), vec3(0.17, 0.11, 0.08), fbm(p * 3.0)) * (0.6 + 0.6 * v.x);
    vec3 lave = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.85, 0.35), flux);
    col = croute + lave * (fente * (1.3 + 0.4 * sin(temps * 3.0 + v.z * 20.0)) + chaleur * 0.4 * (1.0 - v.x));
    if (dehors > 0.5) col = mix(col, lave * (0.8 + flux), smoothstep(0.55, 0.7, fbm(p * 0.08 + temps * 0.02)));
  } else if (mode == 1) {
    if (dehors > 0.5) {
      // Le Ciel Fendu : une mer de nuages, sous l'arène qui flotte.
      vec2 q = p * 0.05 + vec2(temps * 0.01, 0.0);
      float n = fbm(q * 2.0 + fbm(q * 3.0 - temps * 0.02));
      col = mix(vec3(0.05, 0.07, 0.16), vec3(0.55, 0.62, 0.8), smoothstep(0.35, 0.8, n));
      col += vec3(0.4, 0.8, 1.0) * pow(n, 6.0) * 0.6;
    } else {
      // Une plateforme d'ardoise mouillée, parcourue de circuits de foudre.
      vec3 v = voro(p * 0.35);
      float ligne = 1.0 - smoothstep(0.0, 0.035, v.y);
      vec3 base = vec3(0.06, 0.07, 0.12) + fbm(p * 2.0) * 0.08 + 0.05 * v.z;
      float pulse = pow(0.5 + 0.5 * sin(v.x * 12.0 - temps * 5.0 + v.z * 30.0), 8.0);
      float reflet = pow(fbm(vec2(p.x * 0.15, p.y * 2.0) + temps * 0.05), 3.0) * 0.3;
      float anneau = 1.0 - smoothstep(0.0, 0.03, abs(fract(r * 0.5) - 0.5));
      col = base + vec3(0.5, 0.9, 1.0) * (ligne * (0.3 + 1.5 * pulse) + anneau * 0.12) + vec3(0.35, 0.45, 0.8) * reflet;
    }
  } else if (mode == 2) {
    // Le Lac Immobile : de la glace profonde, fendue, avec des bulles prises dedans.
    float prof = fbm(p * 0.18 + vec2(temps * 0.01));
    vec3 base = mix(vec3(0.02, 0.17, 0.27), vec3(0.35, 0.7, 0.82), prof);
    vec3 v = voro(p * 0.4);
    float fente = 1.0 - smoothstep(0.0, 0.02, v.y);
    float fente2 = 1.0 - smoothstep(0.0, 0.015, voro(p * 1.3 + 3.1).y);
    float givre = smoothstep(0.45, 0.8, fbm(p * 1.6));
    vec2 b = fract(p * 3.0) - 0.5;
    float bulles = step(0.96, h21(floor(p * 3.0))) * (1.0 - smoothstep(0.05, 0.12, length(b)));
    float eclat = pow(max(0.0, sin(p.x * 0.4 + p.y * 0.25 - temps * 0.6)), 30.0) * 0.6;
    col = base + vec3(0.9, 0.97, 1.0) * (fente * 0.8 + fente2 * 0.35 + givre * 0.4 + bulles * 0.6 + eclat);
    col = mix(col, vec3(0.9, 0.97, 1.0), (dehors > 0.5 ? smoothstep(0.4, 0.7, fbm(p * 0.1)) : smoothstep(Rar * 0.75, Rar, r)) * 0.6);
  } else if (mode == 3) {
    // Le Cercle des Menhirs : terre, herbe, dalles anciennes et cercles de runes d'or.
    float n = fbm(p * 0.6);
    vec3 terre = mix(vec3(0.2, 0.14, 0.08), vec3(0.32, 0.24, 0.13), fbm(p * 2.5));
    vec3 herbe = mix(vec3(0.1, 0.19, 0.05), vec3(0.26, 0.34, 0.1), fbm(p * 4.0));
    col = mix(terre, herbe, smoothstep(0.42, 0.62, n + dehors * 0.15));
    if (dehors < 0.5) {
      vec3 v = voro(p * 0.9);
      float dalle = step(3.0, r) * (1.0 - step(6.5, r));
      col = mix(col, vec3(0.38, 0.35, 0.3) * (0.75 + 0.5 * fbm(p * 5.0)) * (0.8 + 0.4 * v.z), dalle * smoothstep(0.03, 0.08, v.y));
      float c = (1.0 - smoothstep(0.0, 0.06, abs(r - 3.0))) + (1.0 - smoothstep(0.0, 0.06, abs(r - 6.5))) + (1.0 - smoothstep(0.0, 0.09, abs(r - Rar + 1.2)));
      float an = atan(p.y, p.x);
      float gl = step(0.5, h21(vec2(floor(an * 9.0), floor(r * 2.0)))) * (1.0 - smoothstep(0.0, 0.35, abs(r - 4.75))) * step(0.3, fract(an * 9.0));
      col += vec3(1.0, 0.7, 0.28) * (c * (0.8 + 0.3 * sin(temps * 2.0)) + gl * (0.5 + 0.3 * sin(temps * 3.0 + an * 4.0)));
    }
  } else if (mode == 4) {
    // La Toile d'Encre : une encre noire qui tourne, veinée de violet.
    vec2 q = p * (dehors > 0.5 ? 0.08 : 0.25);
    vec2 w = vec2(fbm(q + temps * 0.05), fbm(q + 5.2 - temps * 0.04));
    float f = fbm(q + 2.5 * w + vec2(temps * 0.03));
    vec3 base = mix(vec3(0.01, 0.0, 0.02), vec3(0.13, 0.02, 0.21), f * f);
    float veine = pow(1.0 - abs(f - 0.5) * 2.0, 18.0);
    float vague = pow(0.5 + 0.5 * sin(r * 2.5 - temps * 1.5 + f * 6.0), 20.0) * 0.15;
    col = base + vec3(0.75, 0.35, 1.0) * (veine * 0.9 + vague) + vec3(0.6, 0.5, 0.8) * pow(fbm(p * 0.5 - temps * 0.1), 6.0) * 0.6;
  } else if (mode == 5) {
    if (dehors > 0.5) {
      // Autour de l'Arène des Échos : un désert d'or, en dunes.
      float d = sin(p.x * 0.12 + fbm(p * 0.05) * 6.0) * 0.5 + 0.5;
      col = mix(vec3(0.35, 0.22, 0.08), vec3(0.85, 0.6, 0.28), d * 0.7 + fbm(p * 0.6) * 0.3);
    } else {
      // Le bronze martelé, les sillons d'un gong, le son qui court.
      vec3 v = voro(p * 2.5);
      vec3 bronze = mix(vec3(0.33, 0.2, 0.07), vec3(0.78, 0.56, 0.24), fbm(p * 6.0)) * (0.85 + 0.3 * v.x);
      bronze = mix(bronze, vec3(0.2, 0.38, 0.3), smoothstep(0.72, 0.85, fbm(p * 1.3)) * 0.5);
      float sillon = smoothstep(0.44, 0.5, abs(fract(r * 0.7) - 0.5));
      float onde = pow(0.5 + 0.5 * sin(r * 1.8 - temps * 5.0), 12.0) * exp(-r * 0.06);
      float reflet = pow(max(0.0, sin(p.x * 0.3 - p.y * 0.2 + temps * 0.3)), 20.0) * 0.3;
      col = bronze * 0.7 - sillon * 0.12 + vec3(1.0, 0.8, 0.35) * (onde * 0.8 + sillon * 0.15 + reflet);
    }
  } else if (mode == 6) {
    // Le Puits des Étoiles : l'espace, une spirale de lumière qui tombe au centre.
    float a = -temps * 0.35 + 5.0 / (r + 1.2);
    vec2 s = rot(a) * p;
    float tour = fbm(s * 0.3 + 3.0);
    vec3 nebuleuse = mix(vec3(0.02, 0.03, 0.12), vec3(0.35, 0.12, 0.45), tour) + vec3(0.9, 0.45, 0.2) * pow(tour, 4.0);
    float disque = exp(-pow((r - 3.0) / 1.6, 2.0)) * (0.6 + 0.6 * fbm(s * 1.5));
    vec2 g = floor(p * 3.0);
    float etoile = step(0.93, h21(g)) * (1.0 - smoothstep(0.0, 0.08, length(fract(p * 3.0) - 0.5))) * (0.6 + 0.4 * sin(temps * 3.0 + h21(g) * 40.0));
    col = nebuleuse * 0.7 + vec3(1.0, 0.7, 0.4) * disque * (dehors > 0.5 ? 0.0 : 1.0) + vec3(etoile);
    col *= dehors > 0.5 ? 1.0 : smoothstep(0.6, 1.6, r);
  } else if (mode == 8) {
    // Le Champ des Mille Épées : une terre rouge, sèche et craquelée, rayée d'entailles qui saignent.
    vec2 q = p * (dehors > 0.5 ? 0.15 : 0.4);
    vec3 v = voro(q);
    float herbe = fbm(p * 0.7);
    vec3 terre = mix(vec3(0.16, 0.035, 0.03), vec3(0.32, 0.09, 0.05), herbe);
    float fente = 1.0 - smoothstep(0.0, 0.05, v.y);
    // De longues entailles droites, en travers, qui palpitent.
    float ent = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 dir = normalize(vec2(cos(fi * 1.9 + 0.4), sin(fi * 1.9 + 0.4)));
      float dl = abs(dot(p - vec2(fi * 3.0 - 4.0, fi * 2.0 - 3.0), vec2(-dir.y, dir.x)));
      ent += (1.0 - smoothstep(0.02, 0.09, dl)) * step(abs(dot(p, dir)), 9.0 - fi);
    }
    float pouls = 0.6 + 0.4 * sin(temps * 3.0);
    col = terre * (1.0 - fente * 0.6) + vec3(0.9, 0.05, 0.08) * (ent * pouls * (dehors > 0.5 ? 0.0 : 1.0) + fente * 0.12);
  } else if (mode == 9) {
    // L'Horizon Plié : des feuillets de lumière qui se replient, comme du papier vu de près.
    vec2 q = p * (dehors > 0.5 ? 0.12 : 0.3);
    float pli = abs(fract(q.x + q.y * 0.3 + temps * 0.08) - 0.5) * 2.0;
    float pli2 = abs(fract(q.y - q.x * 0.4 - temps * 0.05) - 0.5) * 2.0;
    float ombre = pli * pli2;
    vec3 base = mix(vec3(0.05, 0.06, 0.16), vec3(0.42, 0.45, 0.62), ombre);
    float arete = (1.0 - smoothstep(0.0, 0.04, pli)) + (1.0 - smoothstep(0.0, 0.04, pli2));
    float anneaux = pow(0.5 + 0.5 * sin(r * 2.2 - temps * 2.0), 18.0) * (dehors > 0.5 ? 0.3 : 1.0);
    col = base + vec3(0.6, 0.7, 1.0) * (arete * 0.55 + anneaux * 0.4);
  } else if (mode == 10) {
    // L'Atelier des Formes : un plancher de glaise et de copeaux, des traces d'outil, de la poussière.
    vec2 q = p * (dehors > 0.5 ? 0.18 : 0.5);
    float n = fbm(q * 1.5);
    vec3 glaise = mix(vec3(0.25, 0.16, 0.1), vec3(0.5, 0.36, 0.24), n);
    vec3 v = voro(q * 1.3);
    float craquele = 1.0 - smoothstep(0.0, 0.035, v.y);
    float trace = pow(0.5 + 0.5 * sin(dot(p, vec2(0.8, 0.6)) * 6.0 + fbm(p) * 4.0), 8.0) * 0.15;
    float chaleur = exp(-r * r / 40.0) * (0.7 + 0.3 * sin(temps * 1.5));
    col = glaise * (1.0 - craquele * 0.5 - trace) + vec3(1.0, 0.6, 0.3) * (craquele * 0.25 * chaleur + chaleur * 0.08);
  } else if (mode == 11) {
    // Le Jardin des Ronces : une terre sombre, de la mousse, des fleurs roses qui s'allument.
    vec2 q = p * (dehors > 0.5 ? 0.15 : 0.45);
    float n = fbm(q * 1.3);
    vec3 terre = mix(vec3(0.06, 0.05, 0.03), vec3(0.1, 0.22, 0.08), smoothstep(0.35, 0.7, n));
    vec3 v = voro(q * 2.2);
    float racine = (1.0 - smoothstep(0.0, 0.05, v.y)) * smoothstep(0.4, 0.6, fbm(q * 0.7 + 3.0));
    float fleur = (1.0 - smoothstep(0.05, 0.16, v.x)) * step(0.82, v.z) * (0.6 + 0.4 * sin(temps * 2.0 + v.z * 30.0));
    col = terre + vec3(0.12, 0.2, 0.06) * racine + vec3(1.0, 0.35, 0.6) * fleur;
  } else if (mode == 12) {
    // Le Sablier Renversé : du sable doré qui ondule et s'écoule en spirale vers le centre.
    float ang = atan(p.y, p.x);
    float ondes = 0.5 + 0.5 * sin(r * (dehors > 0.5 ? 0.6 : 2.4) + ang * 2.0 + temps * 1.4 + fbm(p * 0.3) * 3.0);
    vec3 sable = mix(vec3(0.35, 0.26, 0.12), vec3(0.75, 0.6, 0.32), ondes * 0.6 + fbm(p * 2.0) * 0.4);
    float aiguilles = 0.0;
    if (dehors < 0.5) { for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 d = vec2(cos(a), sin(a)); aiguilles += (1.0 - smoothstep(0.0, 0.08, abs(dot(p, vec2(-d.y, d.x))))) * step(0.0, dot(p, d)) * smoothstep(Rar - 2.5, Rar - 1.5, r); } }
    float centre = exp(-r * r / 6.0);
    col = sable * (1.0 - centre * 0.6) + vec3(1.0, 0.8, 0.4) * (aiguilles * 0.6 + centre * 0.15);
  } else if (mode == 13) {
    // La Nuit de la Meute : de l'herbe givrée sous la lune, des traces de pattes qui brillent.
    vec2 q = p * (dehors > 0.5 ? 0.18 : 0.5);
    float n = fbm(q * 1.6);
    vec3 herbe = mix(vec3(0.03, 0.05, 0.1), vec3(0.18, 0.24, 0.36), n);
    float givre = pow(h21(floor(p * 14.0)), 30.0) * (0.5 + 0.5 * sin(temps * 3.0 + p.x));
    vec2 cell = floor(p * 0.9); vec2 fp = fract(p * 0.9) - 0.5;
    float patte = (1.0 - smoothstep(0.08, 0.14, length(fp + vec2(0.0, 0.08)))) * step(0.7, h21(cell)) * (dehors > 0.5 ? 0.0 : 1.0);
    col = herbe + vec3(0.7, 0.85, 1.0) * (givre * 0.8 + patte * 0.35) + vec3(0.3, 0.4, 0.6) * exp(-r * r / 60.0) * 0.2;
  } else if (mode == 14) {
    // Le Zénith : un marbre blanchi de soleil, des rayons qui tournent depuis le centre.
    float ang = atan(p.y, p.x);
    vec3 v = voro(p * (dehors > 0.5 ? 0.15 : 0.4));
    vec3 marbre = mix(vec3(0.78, 0.66, 0.42), vec3(0.98, 0.9, 0.68), fbm(p * 0.6));
    float joint = 1.0 - smoothstep(0.0, 0.04, v.y);
    float rayons = pow(0.5 + 0.5 * sin(ang * 16.0 + temps * 0.5), 6.0) * exp(-r * 0.05);
    col = marbre * (1.0 - joint * 0.3) + vec3(1.0, 0.85, 0.4) * rayons * 0.35;
  } else if (mode == 15) {
    // L'Œil de la Tempête : une pierre mouillée, des traînées de vent en spirale.
    float ang = atan(p.y, p.x);
    float sp = fbm(vec2(ang * 3.0 + r * 0.35 - temps * 1.5, r * 0.2));
    col = mix(vec3(0.1, 0.13, 0.16), vec3(0.3, 0.38, 0.42), sp) + vec3(0.6, 0.85, 1.0) * pow(sp, 6.0) * 0.6;
  } else if (mode == 16) {
    // Le Marais Fiélé : une vase verte, des bulles qui crèvent.
    vec2 q = p * (dehors > 0.5 ? 0.2 : 0.6);
    float n = fbm(q + temps * 0.05);
    vec3 vase = mix(vec3(0.05, 0.08, 0.02), vec3(0.18, 0.28, 0.06), n);
    vec3 v = voro(q * 1.5 + vec2(0.0, temps * 0.1));
    float bulle = (1.0 - smoothstep(0.02, 0.08, abs(v.x - 0.2 - 0.1 * sin(temps * 3.0 + v.z * 20.0)))) * step(0.7, v.z);
    col = vase + vec3(0.5, 1.0, 0.2) * bulle * 0.6;
  } else if (mode == 17) {
    // La Marée Haute : de l'eau, et la lumière qui danse au fond.
    vec2 q = p * (dehors > 0.5 ? 0.15 : 0.45);
    float c1 = voro(q * 1.2 + vec2(temps * 0.2, temps * 0.13)).y;
    float c2 = voro(q * 1.7 - vec2(temps * 0.17, -temps * 0.1)).y;
    float caus = pow(1.0 - smoothstep(0.0, 0.12, min(c1, c2)), 2.0);
    col = mix(vec3(0.02, 0.12, 0.22), vec3(0.05, 0.3, 0.45), fbm(q)) + vec3(0.6, 0.9, 1.0) * caus * 0.5;
  } else if (mode == 18) {
    // L'Éclipse : de l'obsidienne, un anneau violet qui tourne.
    vec3 v = voro(p * (dehors > 0.5 ? 0.2 : 0.5));
    col = vec3(0.02, 0.015, 0.03) + vec3(0.25, 0.18, 0.5) * (1.0 - smoothstep(0.0, 0.03, v.y)) * 0.6;
    float anneau = exp(-pow(r - 6.0, 2.0) * 0.8) * (0.6 + 0.4 * sin(atan(p.y, p.x) * 8.0 - temps * 2.0));
    col += vec3(0.5, 0.4, 1.0) * anneau * 0.5;
  } else if (mode == 19) {
    // Le Pôle Magnétique : des plaques de fer, les lignes du champ entre deux pôles.
    vec2 a = p - vec2(6.0, 0.0), b = p + vec2(6.0, 0.0);
    float champ = atan(a.y, a.x) - atan(b.y, b.x);
    float lignes = pow(0.5 + 0.5 * sin(champ * 12.0 - temps * 2.0), 10.0);
    vec3 v = voro(p * 0.35);
    vec3 fer = mix(vec3(0.12, 0.11, 0.12), vec3(0.25, 0.22, 0.22), v.z) * (1.0 - (1.0 - smoothstep(0.0, 0.04, v.y)) * 0.5);
    col = fer + mix(vec3(1.0, 0.3, 0.2), vec3(0.3, 0.5, 1.0), step(0.0, p.x)) * lignes * 0.5;
  } else if (mode == 20) {
    // Le Rêve Éveillé : un sol de nuages pastel.
    vec2 q = p * (dehors > 0.5 ? 0.08 : 0.22);
    float n = fbm(q + vec2(temps * 0.03, 0.0));
    col = mix(vec3(0.55, 0.45, 0.75), vec3(0.95, 0.8, 0.95), n) + arcenciel(n + temps * 0.02) * 0.08;
  } else if (mode == 21) {
    // La Ruche d'Or : des alvéoles de cire et de miel.
    vec2 q = p * (dehors > 0.5 ? 0.4 : 0.9);
    vec2 sz = vec2(1.0, 1.732);
    vec2 a = mod(q, sz) - sz * 0.5, b = mod(q - sz * 0.5, sz) - sz * 0.5;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    vec2 ag = abs(g); float d = max(dot(ag, vec2(0.5, 0.866)), ag.x);
    float id = h21(floor((q - g) * 10.0));
    col = mix(vec3(0.7, 0.42, 0.06) * (0.7 + 0.3 * id), vec3(0.25, 0.14, 0.02), smoothstep(0.42, 0.48, d)) + vec3(1.0, 0.7, 0.2) * step(0.9, id) * 0.2;
  } else if (mode == 22) {
    // Le Ciel aux Corbeaux : une ardoise sombre, des plumes partout.
    vec2 q = p * (dehors > 0.5 ? 0.15 : 0.4);
    vec3 v = voro(q * 1.5);
    float plume = (1.0 - smoothstep(0.0, 0.05, abs(v.x - 0.25))) * step(0.6, v.z);
    col = mix(vec3(0.04, 0.03, 0.05), vec3(0.12, 0.1, 0.14), fbm(q)) + vec3(0.6, 0.3, 0.9) * plume * 0.25;
  } else if (mode == 23) {
    // La Cité de Papier : un sol plié en triangles, un sceau rouge au centre.
    vec2 q = p * (dehors > 0.5 ? 0.2 : 0.5);
    vec2 fq = fract(q), iq = floor(q);
    float tri = step(fq.x, fq.y);
    float t = h21(iq + tri * 7.0);
    col = vec3(0.92, 0.88, 0.8) * (0.75 + 0.25 * t) - vec3(0.15) * (1.0 - smoothstep(0.0, 0.03, min(min(fq.x, fq.y), abs(fq.x - fq.y))));
    col = mix(col, vec3(0.9, 0.2, 0.15), exp(-r * r / 8.0) * 0.4 * (dehors < 0.5 ? 1.0 : 0.0));
  } else if (mode == 24) {
    // La Geôle des Chaînes : des dalles et des grilles de fer.
    vec2 q = p * (dehors > 0.5 ? 0.25 : 0.6);
    vec2 fq = abs(fract(q) - 0.5);
    float grille = 1.0 - smoothstep(0.42, 0.46, max(fq.x, fq.y));
    col = mix(vec3(0.12, 0.1, 0.08) * (0.7 + 0.5 * h21(floor(q))), vec3(0.03), 1.0 - grille);
    col += vec3(1.0, 0.7, 0.3) * exp(-r * r / 30.0) * 0.15;
  } else if (mode == 25) {
    // La Forêt de Spores : de la mousse, des spores qui luisent.
    vec2 q = p * (dehors > 0.5 ? 0.2 : 0.5);
    col = mix(vec3(0.04, 0.08, 0.05), vec3(0.1, 0.22, 0.14), fbm(q * 1.5));
    float pt = pow(h21(floor(p * 5.0)), 40.0) * (0.5 + 0.5 * sin(temps * 2.0 + h21(floor(p * 5.0)) * 30.0));
    vec3 v = voro(q * 0.8); float rond = (1.0 - smoothstep(0.0, 0.05, abs(v.x - 0.3))) * step(0.85, v.z);
    col += vec3(0.4, 1.0, 0.75) * (pt * 1.2 + rond * 0.4);
  } else if (mode == 26) {
    // Le Grand Jeu : un tapis vert, des lignes d'or, des carreaux.
    vec2 q = p * (dehors > 0.5 ? 0.2 : 0.4);
    col = vec3(0.03, 0.22, 0.1) * (0.8 + 0.3 * fbm(q * 4.0));
    float lignes = (1.0 - smoothstep(0.0, 0.05, abs(r - 9.0))) + (1.0 - smoothstep(0.0, 0.05, abs(r - 12.5)));
    vec2 fq = fract(q) - 0.5; float los = 1.0 - smoothstep(0.08, 0.11, abs(fq.x) + abs(fq.y));
    col += vec3(1.0, 0.8, 0.3) * lignes * 0.6 * (dehors < 0.5 ? 1.0 : 0.0) + vec3(0.8, 0.1, 0.2) * los * 0.25;
  } else if (mode == 27) {
    // Les Limbes Bleues : une brume bleue, des lueurs qui dérivent.
    vec2 q = p * (dehors > 0.5 ? 0.1 : 0.3);
    float n = fbm(q + vec2(temps * 0.04, -temps * 0.03));
    col = mix(vec3(0.0, 0.03, 0.08), vec3(0.05, 0.25, 0.35), n * n);
    col += vec3(0.5, 1.0, 1.0) * pow(h21(floor(p * 2.0 + temps * 0.2)), 30.0) * 0.8;
  } else if (mode == 28) {
    // Le Brouillard Noir : de la cendre, des braises dans les fentes.
    vec3 v = voro(p * (dehors > 0.5 ? 0.15 : 0.45));
    float fente = 1.0 - smoothstep(0.0, 0.04, v.y);
    col = mix(vec3(0.06, 0.055, 0.055), vec3(0.16, 0.15, 0.15), fbm(p * 0.3)) + vec3(1.0, 0.45, 0.1) * fente * (0.5 + 0.5 * sin(temps * 2.0 + v.z * 20.0)) * 0.6;
  } else if (mode == 29) {
    // Le Grand Concert : un plancher de scène, une portée qui fait le tour.
    vec2 q = p * (dehors > 0.5 ? 0.15 : 0.5);
    float planche = fract(q.x); float idp = h21(vec2(floor(q.x), 0.0));
    col = vec3(0.25, 0.13, 0.07) * (0.7 + 0.4 * idp) * (0.85 + 0.15 * fbm(vec2(q.x * 2.0, q.y * 0.3) * 4.0)) * (1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.04, planche)));
    float portee = 0.0; for (int i = 0; i < 5; i++) portee += 1.0 - smoothstep(0.0, 0.03, abs(r - 10.0 - float(i) * 0.35));
    col += vec3(1.0, 0.75, 0.6) * portee * 0.4 * (dehors < 0.5 ? 1.0 : 0.0);
  } else if (mode == 30) {
    // La Grande Toile : une pierre sombre, une toile d'argent tendue du centre au bord.
    float ang = atan(p.y, p.x);
    col = mix(vec3(0.06, 0.04, 0.08), vec3(0.16, 0.12, 0.2), fbm(p * 0.4));
    float rayons = 1.0 - smoothstep(0.0, 0.05, abs(fract(ang * 16.0 / 6.2832 + 0.5) - 0.5) * r * 0.4);
    float cercles = 1.0 - smoothstep(0.0, 0.06, abs(fract(r * 0.45 + sin(ang * 16.0) * 0.04) - 0.5));
    col += vec3(0.9, 0.8, 1.0) * max(rayons, cercles) * 0.5 * (0.7 + 0.3 * sin(temps * 2.0 + r));
  } else if (mode == 31) {
    // La Grande Mécanique : des plaques de fonte rivetées, des engrenages qui tournent sous le sol.
    vec2 q = p * (dehors > 0.5 ? 0.15 : 0.35);
    vec2 c = fract(q) - 0.5; vec2 id = floor(q);
    col = mix(vec3(0.16, 0.12, 0.08), vec3(0.3, 0.22, 0.14), h21(id)) * (0.8 + 0.3 * fbm(q * 3.0));
    float rivet = 1.0 - smoothstep(0.03, 0.05, length(abs(c) - 0.42));
    col += vec3(0.9, 0.7, 0.4) * rivet * 0.4;
    float a = atan(c.y, c.x) + temps * (mod(id.x + id.y, 2.0) < 1.0 ? 1.0 : -1.0);
    float dent = step(0.0, sin(a * 10.0)) * 0.04;
    float roue = (1.0 - smoothstep(0.0, 0.02, abs(length(c) - 0.3 - dent))) * step(0.5, h21(id + 7.0));
    col += vec3(1.0, 0.65, 0.25) * roue * 0.5;
  } else if (mode == 32) {
    // Les Salines Blanches : une croûte de sel en hexagones, qui scintille.
    vec3 v = voro(p * (dehors > 0.5 ? 0.25 : 0.7));
    float bord = 1.0 - smoothstep(0.0, 0.06, v.y);
    col = mix(vec3(0.82, 0.86, 0.9), vec3(0.98, 0.99, 1.0), fbm(p * 0.5)) * (1.0 - bord * 0.25);
    col += vec3(1.0) * pow(h21(floor(p * 6.0) + floor(temps * 3.0)), 40.0) * 0.8;
    col = mix(col, vec3(0.6, 0.8, 0.9), (1.0 - smoothstep(0.0, 0.15, v.x)) * 0.2);
  } else if (mode == 33) {
    // Le Creuset d'Argent : un miroir de vif-argent qui ondule, des cercles qui s'en vont.
    float onde = sin(r * 2.5 - temps * 3.0) * 0.5 + 0.5;
    float n = fbm(p * 0.3 + vec2(temps * 0.05));
    col = mix(vec3(0.3, 0.33, 0.38), vec3(0.85, 0.9, 0.98), pow(onde * 0.6 + n * 0.4, 2.0));
    col += vec3(1.0) * pow(onde, 30.0) * 0.4;
  } else if (mode == 35) {
    // Le Grand Tableau : une ardoise immense, des cercles et des signes tracés à la craie qui s'allument.
    vec2 q = p * (dehors > 0.5 ? 0.12 : 0.35);
    col = mix(vec3(0.05, 0.09, 0.075), vec3(0.11, 0.16, 0.14), fbm(p * 0.25)) + vec3(0.25) * pow(fbm(p * 1.3 + 3.0), 4.0) * 0.5;
    float ang = atan(p.y, p.x);
    float cercle = (1.0 - smoothstep(0.0, 0.08, abs(r - 6.0 - 0.15 * sin(ang * 9.0)))) + (1.0 - smoothstep(0.0, 0.06, abs(r - 11.0)));
    float rayon = (1.0 - smoothstep(0.0, 0.05, abs(fract(ang * 6.0 / 6.2832 + 0.5) - 0.5) * r * 0.3)) * step(6.0, r) * step(r, 11.0);
    vec2 c = fract(q) - 0.5; vec2 id = floor(q);
    float signe = (1.0 - smoothstep(0.0, 0.03, abs(length(c) - 0.3))) * step(0.6, h21(id));
    signe += (1.0 - smoothstep(0.0, 0.025, abs(c.x + c.y))) * step(0.75, h21(id + 3.0)) * step(length(c), 0.35);
    float trace = clamp(cercle + rayon + signe * 0.7, 0.0, 1.0) * (0.75 + 0.25 * fbm(p * 6.0));
    col += vec3(0.92, 0.96, 1.0) * trace * 0.55 * (0.6 + 0.4 * sin(temps * 1.5 - r * 0.5));
  } else if (mode == 34) {
    // Le Monde Blanc : rien. Un blanc parfait, où seules des fêlures noires apparaissent.
    vec3 v = voro(p * (dehors > 0.5 ? 0.12 : 0.3));
    float fele = 1.0 - smoothstep(0.0, 0.015, v.y);
    col = vec3(0.97, 0.97, 0.98) - vec3(0.97) * fele * smoothstep(0.3, 0.9, h21(floor(v.zz * 50.0)) + sin(temps * 0.5) * 0.2);
  } else if (mode == 7) {
    // Le Palais des Miroirs : des dalles de verre, chacune de sa couleur, qui scintillent.
    vec3 v = voro(p * (dehors > 0.5 ? 0.2 : 0.45));
    vec3 teinte = arcenciel(v.z + temps * 0.05 + r * 0.02);
    vec3 base = mix(vec3(0.05, 0.09, 0.1), teinte * 0.35, 0.5 + 0.5 * sin(v.z * 40.0 + temps));
    float arete = 1.0 - smoothstep(0.0, 0.03, v.y);
    float scint = pow(h21(floor(p * 8.0) + floor(temps * 6.0)), 40.0);
    float reflet = pow(max(0.0, sin(dot(p, vec2(0.5, 0.3)) - temps * 1.2 + v.z * 6.0)), 16.0);
    col = base + vec3(0.85, 1.0, 0.97) * (arete * 0.9 + scint * 1.2) + teinte * reflet * 0.5;
  }
  float a = force;
  if (dehors > 0.5) col = mix(col, brume, smoothstep(Rar + 4.0, Rar + 70.0, r));
  else a *= 1.0 - smoothstep(Rar - 0.4, Rar, r);
  gl_FragColor = vec4(col, a);
}`;
const SOL_VERT = 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';

/** Le ciel de chaque Territoire (par-dessus le ciel de l'arène). */
const CIEL_FRAG = `
uniform float temps; uniform float force; uniform int mode; uniform float eclat;
varying vec3 vD;
${OUTILS}
void main(){
  vec3 d = normalize(vD);
  float y = clamp(d.y, -0.2, 1.0);
  vec2 uv = d.xz / (max(d.y, 0.0) + 0.25);
  vec3 col;
  vec2 g = floor(d.xy * 180.0 + d.z * 77.0);
  float etoiles = step(0.996, h21(g)) * (0.5 + 0.5 * sin(temps * 2.0 + h21(g) * 60.0));
  if (mode == 0) {
    // Fumée de forge, rougie par en dessous, et des braises qui montent.
    float n = fbm(uv * 1.2 + vec2(temps * 0.03, temps * 0.01));
    col = mix(vec3(0.35, 0.06, 0.01), vec3(0.04, 0.01, 0.01), smoothstep(-0.05, 0.6, y));
    col = mix(col, vec3(0.08, 0.04, 0.03) + vec3(0.6, 0.15, 0.02) * (1.0 - y), smoothstep(0.35, 0.75, n));
    col += vec3(1.0, 0.5, 0.1) * step(0.997, h21(g + floor(temps * 2.0))) * (1.0 - y);
  } else if (mode == 1) {
    // Un orage qui tourne au-dessus de l'arène, éclairé par la foudre.
    vec2 q = rot(temps * 0.03 + length(uv) * 0.15) * uv;
    float n = fbm(q * 0.9 + fbm(q * 1.7 - temps * 0.05));
    col = mix(vec3(0.02, 0.03, 0.09), vec3(0.18, 0.22, 0.38), smoothstep(0.3, 0.8, n));
    col += vec3(0.5, 0.8, 1.0) * eclat * (0.4 + n);
    col = mix(vec3(0.08, 0.1, 0.25), col, smoothstep(-0.05, 0.25, y));
  } else if (mode == 2) {
    // Une nuit polaire : des étoiles et une aurore qui ondule.
    col = mix(vec3(0.1, 0.22, 0.3), vec3(0.01, 0.03, 0.07), smoothstep(0.0, 0.7, y)) + vec3(etoiles);
    float x = atan(d.z, d.x);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float courbe = 0.35 + 0.12 * sin(x * 3.0 + temps * 0.15 + fi * 2.0) + 0.06 * fbm(vec2(x * 4.0 + temps * 0.1, fi));
      float bande = exp(-pow((y - courbe) / (0.05 + 0.03 * fi), 2.0)) * smoothstep(0.0, 1.0, (y - courbe) * 4.0 + 1.0);
      float rideau = 0.5 + 0.5 * sin(x * 40.0 + fbm(vec2(x * 8.0, temps * 0.3)) * 8.0);
      col += mix(vec3(0.1, 1.0, 0.55), vec3(0.4, 0.5, 1.0), fi * 0.5) * bande * (0.4 + 0.6 * rideau) * 0.7;
    }
  } else if (mode == 3) {
    // Un crépuscule sur la lande : soleil bas, nuages effilochés.
    vec3 soleil = normalize(vec3(-0.6, 0.08, -0.8));
    float s = max(0.0, dot(d, soleil));
    col = mix(vec3(0.95, 0.55, 0.25), vec3(0.15, 0.12, 0.22), smoothstep(-0.05, 0.6, y));
    col += vec3(1.0, 0.8, 0.45) * (pow(s, 400.0) * 3.0 + pow(s, 12.0) * 0.5);
    float n = fbm(vec2(uv.x * 0.6, uv.y * 2.0) + temps * 0.01);
    col = mix(col, vec3(0.45, 0.28, 0.22) + vec3(1.0, 0.6, 0.3) * pow(s, 4.0), smoothstep(0.55, 0.8, n) * 0.7);
  } else if (mode == 4) {
    // Un ciel d'encre qui tourbillonne.
    vec2 q = uv * 0.6;
    vec2 w = vec2(fbm(q + temps * 0.04), fbm(q + 7.0 - temps * 0.03));
    float f = fbm(q + 3.0 * w);
    col = mix(vec3(0.01, 0.0, 0.02), vec3(0.25, 0.05, 0.4), f * f) + vec3(0.8, 0.4, 1.0) * pow(1.0 - abs(f - 0.5) * 2.0, 20.0) * 0.5;
  } else if (mode == 5) {
    // Une brume d'or, des rayons qui tombent d'en haut.
    float x = atan(d.z, d.x);
    float rayons = pow(0.5 + 0.5 * sin(x * 14.0 + sin(x * 3.0 + temps * 0.2) * 2.0), 6.0) * smoothstep(0.1, 0.9, y);
    col = mix(vec3(0.75, 0.48, 0.15), vec3(0.15, 0.08, 0.02), smoothstep(0.0, 0.8, y)) + vec3(1.0, 0.85, 0.45) * rayons * 0.35;
    col += vec3(1.0, 0.8, 0.4) * fbm(uv * 2.0 + temps * 0.05) * 0.15 * (1.0 - y);
  } else if (mode == 6) {
    // La galaxie, une nébuleuse et, bas dans le ciel, le puits noir qui avale la lumière.
    float bandeG = exp(-pow(dot(d, normalize(vec3(0.3, 1.0, 0.5))) / 0.25, 2.0));
    float n = fbm(uv * 0.8 + 2.0);
    col = vec3(0.0, 0.005, 0.02) + vec3(0.35, 0.15, 0.55) * pow(n, 3.0) * 1.5 + vec3(0.7, 0.75, 1.0) * bandeG * (0.25 + 0.5 * fbm(d.xy * 12.0));
    col += vec3(etoiles) * 1.3 + vec3(step(0.985, h21(g * 0.5 + 3.0))) * bandeG;
    vec3 trou = normalize(vec3(0.35, 0.32, -0.88));
    float t = acos(clamp(dot(d, trou), -1.0, 1.0));
    float anneau = exp(-pow((t - 0.11) / 0.012, 2.0)) * (1.2 + 0.6 * sin(atan(d.y - trou.y, d.x - trou.x) * 3.0 + temps));
    col = col * smoothstep(0.08, 0.1, t) + vec3(1.0, 0.75, 0.45) * (anneau + exp(-t * 9.0) * 0.4 * step(0.1, t));
  } else if (mode == 8) {
    // Un crépuscule rouge sang, un soleil énorme posé sur l'horizon, des nuages déchirés.
    vec3 soleil = normalize(vec3(-0.6, 0.06, -0.8));
    float sd = acos(clamp(dot(d, soleil), -1.0, 1.0));
    col = mix(vec3(0.75, 0.12, 0.05), vec3(0.1, 0.0, 0.02), smoothstep(-0.02, 0.55, y));
    float nuages = smoothstep(0.5, 0.75, fbm(vec2(uv.x * 0.8 + temps * 0.01, uv.y * 3.0)));
    col = mix(col, vec3(0.06, 0.0, 0.01), nuages * 0.8 * smoothstep(0.02, 0.3, y));
    col += vec3(1.0, 0.35, 0.15) * (smoothstep(0.16, 0.14, sd) * 1.5 + exp(-sd * 5.0) * 0.6);
  } else if (mode == 9) {
    // Le ciel courbé en anneau : l'horizon remonte et se referme au-dessus de la tête.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.12, 0.13, 0.3), vec3(0.01, 0.01, 0.05), smoothstep(0.0, 0.6, y));
    // Une bande de « sol » qui fait le tour du ciel, vue de loin, avec ses plis.
    vec3 axe = normalize(vec3(0.0, 0.25, 1.0));
    float bande = exp(-pow(dot(d, axe) / 0.08, 2.0));
    float plis = 0.5 + 0.5 * sin(x * 30.0 + temps * 0.3);
    col += vec3(0.45, 0.5, 0.9) * bande * (0.5 + 0.5 * plis) + vec3(0.9, 0.95, 1.0) * bande * pow(plis, 12.0);
    col += vec3(etoiles) * 0.9;
  } else if (mode == 10) {
    // Une verrière poussiéreuse : lumière chaude qui tombe en biais, poussière dans l'air.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.4, 0.26, 0.15), vec3(0.08, 0.05, 0.03), smoothstep(0.0, 0.7, y));
    float verriere = step(0.92, abs(sin(x * 10.0))) + step(0.92, abs(sin(y * 14.0)));
    col *= 1.0 - min(verriere, 1.0) * 0.55 * smoothstep(0.3, 0.6, y);
    float rayon = pow(max(0.0, sin(x * 3.0 + 1.0)), 30.0) * smoothstep(0.1, 0.8, y);
    col += vec3(1.0, 0.8, 0.5) * rayon * 0.35 + vec3(1.0, 0.85, 0.6) * fbm(uv * 3.0 + temps * 0.04) * 0.08;
  } else if (mode == 11) {
    // Une nuit verte et tiède, du pollen qui flotte.
    col = mix(vec3(0.06, 0.12, 0.05), vec3(0.01, 0.03, 0.01), smoothstep(0.0, 0.6, y));
    col += vec3(1.0, 0.5, 0.75) * pow(fbm(uv * 4.0 + temps * 0.05), 4.0) * 0.5 + vec3(etoiles) * 0.4;
  } else if (mode == 12) {
    // Un ciel ambré, et un immense cadran qui tourne au-dessus de l'arène.
    col = mix(vec3(0.4, 0.28, 0.1), vec3(0.05, 0.03, 0.01), smoothstep(0.0, 0.7, y));
    vec2 c = d.xz / max(d.y, 0.05);
    float rc = length(c), ac = atan(c.y, c.x);
    float cercle = (1.0 - smoothstep(0.0, 0.03, abs(rc - 1.6))) + (1.0 - smoothstep(0.0, 0.02, abs(rc - 1.75)));
    float traits = step(0.97, cos(ac * 12.0)) * step(1.3, rc) * step(rc, 1.6);
    float a1 = temps * 0.5, a2 = temps * 0.04;
    float aig1 = (1.0 - smoothstep(0.0, 0.03, abs(dot(c, vec2(-sin(a1), cos(a1)))))) * step(0.0, dot(c, vec2(cos(a1), sin(a1)))) * step(rc, 1.5);
    float aig2 = (1.0 - smoothstep(0.0, 0.05, abs(dot(c, vec2(-sin(a2), cos(a2)))))) * step(0.0, dot(c, vec2(cos(a2), sin(a2)))) * step(rc, 1.0);
    col += vec3(1.0, 0.82, 0.45) * (cercle + traits + aig1 + aig2) * 0.6 * smoothstep(0.2, 0.5, y);
  } else if (mode == 13) {
    // Une nuit bleue, très claire, et la pleine lune.
    vec3 lune = normalize(vec3(0.3, 0.42, -0.85));
    float dl = acos(clamp(dot(d, lune), -1.0, 1.0));
    col = mix(vec3(0.08, 0.12, 0.25), vec3(0.01, 0.015, 0.05), smoothstep(0.0, 0.7, y));
    float disque = smoothstep(0.13, 0.12, dl);
    float mers = fbm(d.xy * 40.0) * 0.25;
    col = mix(col, vec3(0.92, 0.95, 1.0) - mers, disque) + vec3(0.6, 0.75, 1.0) * exp(-dl * 4.0) * 0.5 + vec3(etoiles) * 0.8;
  } else if (mode == 14) {
    // Un ciel blanc et or, et le soleil arrêté au zénith.
    col = mix(vec3(1.0, 0.85, 0.55), vec3(0.95, 0.95, 1.0), smoothstep(0.0, 0.6, y));
    col += vec3(1.0, 0.95, 0.7) * exp(-acos(clamp(d.y, -1.0, 1.0)) * 4.0) * 1.2;
  } else if (mode == 15) {
    // Des nuages noirs qui tournent, des éclairs.
    float x = atan(d.z, d.x);
    float n = fbm(vec2(x * 3.0 - temps * 0.3, y * 5.0));
    col = mix(vec3(0.25, 0.3, 0.35), vec3(0.05, 0.07, 0.09), n) * (1.0 - y * 0.4) + vec3(0.8, 0.95, 1.0) * eclat;
  } else if (mode == 16) {
    // Une brume verte et lourde.
    col = mix(vec3(0.12, 0.2, 0.06), vec3(0.02, 0.04, 0.01), smoothstep(0.0, 0.7, y)) + vec3(0.4, 0.8, 0.2) * pow(fbm(uv * 2.0 + temps * 0.02), 3.0) * 0.3;
  } else if (mode == 17) {
    // Sous la mer : la surface qui ondule tout là-haut.
    col = mix(vec3(0.03, 0.2, 0.32), vec3(0.2, 0.55, 0.7), smoothstep(0.0, 0.8, y));
    float c = voro(uv * 2.0 + temps * 0.15).y;
    col += vec3(0.8, 1.0, 1.0) * (1.0 - smoothstep(0.0, 0.08, c)) * 0.3 * smoothstep(0.2, 0.8, y);
  } else if (mode == 18) {
    // Un soleil noir, sa couronne violette.
    vec3 sl = normalize(vec3(0.0, 0.6, -0.8)); float ds = acos(clamp(dot(d, sl), -1.0, 1.0));
    col = vec3(0.01, 0.0, 0.02) + vec3(etoiles) * 0.5;
    float couronne = exp(-(ds - 0.16) * 12.0) * step(0.15, ds) * (0.8 + 0.2 * sin(atan(d.x - sl.x, d.y - sl.y) * 20.0 + temps));
    col = mix(col + vec3(0.6, 0.5, 1.0) * couronne, vec3(0.0), smoothstep(0.16, 0.15, ds));
  } else if (mode == 19) {
    // Des lignes de champ rouges et bleues dans le ciel.
    col = mix(vec3(0.12, 0.05, 0.05), vec3(0.02, 0.02, 0.04), smoothstep(0.0, 0.7, y));
    float x = atan(d.z, d.x); float l = pow(0.5 + 0.5 * sin(x * 8.0 + y * 20.0 - temps), 12.0) * smoothstep(0.1, 0.6, y);
    col += mix(vec3(1.0, 0.3, 0.2), vec3(0.3, 0.5, 1.0), 0.5 + 0.5 * sin(x * 2.0)) * l * 0.4;
  } else if (mode == 20) {
    // Un ciel rose et mauve, deux lunes.
    col = mix(vec3(0.95, 0.7, 0.85), vec3(0.4, 0.3, 0.7), smoothstep(0.0, 0.8, y)) + vec3(etoiles) * 0.8;
    vec3 l1 = normalize(vec3(-0.4, 0.5, -0.7)), l2 = normalize(vec3(0.5, 0.3, -0.6));
    col += vec3(1.0, 0.95, 1.0) * smoothstep(0.09, 0.08, acos(clamp(dot(d, l1), -1.0, 1.0))) + vec3(1.0, 0.8, 0.95) * smoothstep(0.05, 0.045, acos(clamp(dot(d, l2), -1.0, 1.0))) * 0.8;
  } else if (mode == 21) {
    // L'intérieur de la ruche : des alvéoles ambrées jusqu'au sommet.
    vec2 q = vec2(atan(d.z, d.x) * 4.0, y * 7.0);
    vec2 sz = vec2(1.0, 1.732); vec2 a = mod(q, sz) - sz * 0.5, b = mod(q - sz * 0.5, sz) - sz * 0.5; vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 ag = abs(g);
    col = mix(vec3(0.8, 0.5, 0.08), vec3(0.2, 0.1, 0.0), smoothstep(0.4, 0.48, max(dot(ag, vec2(0.5, 0.866)), ag.x))) * (0.5 + 0.5 * y);
  } else if (mode == 22) {
    // Un ciel violet, des vols de corbeaux qui passent.
    col = mix(vec3(0.25, 0.1, 0.3), vec3(0.03, 0.02, 0.05), smoothstep(0.0, 0.6, y));
    col *= 1.0 - step(0.75, fbm(uv * 6.0 + vec2(temps * 0.3, 0.0))) * 0.7 * smoothstep(0.05, 0.3, y);
  } else if (mode == 23) {
    // Un ciel de papier plié, un soleil rouge.
    float x = atan(d.z, d.x); vec2 q = vec2(x * 3.0, y * 6.0); vec2 fq = fract(q);
    col = vec3(0.95, 0.9, 0.82) * (0.8 + 0.2 * h21(floor(q) + step(fq.x, fq.y) * 3.0));
    vec3 sl = normalize(vec3(0.3, 0.35, -0.9)); col = mix(col, vec3(0.85, 0.15, 0.12), smoothstep(0.2, 0.19, acos(clamp(dot(d, sl), -1.0, 1.0))));
  } else if (mode == 24) {
    // Une voûte de cachot, des arcs de chaînes.
    col = mix(vec3(0.08, 0.06, 0.04), vec3(0.01), smoothstep(0.0, 0.5, y));
    float x = atan(d.z, d.x); col += vec3(0.3, 0.25, 0.15) * pow(0.5 + 0.5 * sin(x * 12.0), 20.0) * smoothstep(0.1, 0.5, y) * 0.3;
  } else if (mode == 25) {
    // Une nuit verte, des spores qui flottent.
    col = mix(vec3(0.04, 0.12, 0.09), vec3(0.0, 0.02, 0.02), smoothstep(0.0, 0.6, y)) + vec3(0.4, 1.0, 0.7) * pow(fbm(uv * 5.0 + temps * 0.05), 5.0) * 0.6 + vec3(etoiles) * vec3(0.4, 1.0, 0.7) * 0.6;
  } else if (mode == 26) {
    // Un velours sombre, une lampe au-dessus de la table.
    col = mix(vec3(0.15, 0.02, 0.06), vec3(0.03, 0.0, 0.01), smoothstep(0.0, 0.6, y));
    col += vec3(1.0, 0.85, 0.6) * exp(-pow(acos(clamp(d.y, -1.0, 1.0)), 2.0) * 6.0) * 0.25;
  } else if (mode == 27) {
    // Un bleu profond, des âmes qui passent.
    col = mix(vec3(0.02, 0.12, 0.2), vec3(0.0, 0.02, 0.05), smoothstep(0.0, 0.7, y)) + vec3(0.4, 1.0, 1.0) * pow(fbm(uv * 3.0 - temps * 0.04), 4.0) * 0.5 + vec3(etoiles) * 0.5;
  } else if (mode == 28) {
    // De la fumée noire, une lueur de braise à l'horizon.
    col = mix(vec3(0.15, 0.08, 0.04), vec3(0.03), smoothstep(0.0, 0.4, y)) * (0.6 + 0.6 * fbm(uv * 1.5 + vec2(temps * 0.05, 0.0)));
  } else if (mode == 29) {
    // Une salle de concert dans le noir, des projecteurs.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.12, 0.05, 0.1), vec3(0.01, 0.0, 0.02), smoothstep(0.0, 0.6, y));
    col += vec3(1.0, 0.8, 0.7) * pow(max(0.0, sin(x * 5.0 + temps * 0.4)), 40.0) * smoothstep(0.0, 0.7, y) * 0.4 + vec3(etoiles) * 0.3;
  } else if (mode == 30) {
    // Une nuit violette, des fils d'argent qui tombent du ciel.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.12, 0.08, 0.16), vec3(0.02, 0.01, 0.04), smoothstep(0.0, 0.6, y));
    col += vec3(0.85, 0.75, 1.0) * pow(max(0.0, sin(x * 40.0)), 200.0) * smoothstep(0.0, 0.5, y) * 0.8 + vec3(etoiles) * 0.4;
  } else if (mode == 31) {
    // Une fumée d'usine dorée, une grande roue dans le ciel.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.3, 0.18, 0.08), vec3(0.05, 0.03, 0.02), smoothstep(0.0, 0.6, y)) * (0.7 + 0.5 * fbm(uv * 2.0 + vec2(temps * 0.03, 0.0)));
    float dents = step(0.0, sin(x * 24.0 + temps * 0.2));
    col += vec3(1.0, 0.65, 0.25) * (1.0 - smoothstep(0.0, 0.015, abs(y - 0.55 - dents * 0.02))) * 0.5;
  } else if (mode == 32) {
    // Un ciel blanc et bleu pâle, aveuglant.
    col = mix(vec3(0.95, 0.97, 1.0), vec3(0.6, 0.78, 0.92), smoothstep(0.0, 0.8, y)) + vec3(1.0) * pow(fbm(uv * 2.0 + temps * 0.01), 3.0) * 0.2;
  } else if (mode == 33) {
    // Un ciel de plomb, des reflets d'argent qui coulent.
    col = mix(vec3(0.35, 0.38, 0.45), vec3(0.06, 0.07, 0.09), smoothstep(0.0, 0.6, y)) + vec3(0.9, 0.95, 1.0) * pow(fbm(uv * 3.0 - vec2(0.0, temps * 0.05)), 5.0) * 0.5;
  } else if (mode == 35) {
    // Un ciel d'ardoise : des constellations tracées à la craie, reliées par des traits.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.07, 0.12, 0.1), vec3(0.015, 0.03, 0.025), smoothstep(0.0, 0.6, y));
    vec2 q = vec2(x * 3.0, y * 8.0);
    vec2 c = fract(q) - 0.5; vec2 id = floor(q);
    float ligne = (1.0 - smoothstep(0.0, 0.03, abs(c.y - c.x * (h21(id) - 0.5) * 2.0))) * step(0.55, h21(id + 1.0)) * step(abs(c.x), 0.45);
    col += vec3(0.9, 0.95, 1.0) * (ligne * 0.35 * (0.6 + 0.4 * sin(temps + id.x)) + etoiles * 0.6) * smoothstep(0.05, 0.3, y);
  } else if (mode == 34) {
    // Rien : un blanc sans fin, et une seule fissure noire qui traverse le ciel.
    float x = atan(d.z, d.x);
    col = vec3(0.98, 0.98, 0.99) - vec3(0.06) * smoothstep(0.0, 0.8, y);
    float fis = 1.0 - smoothstep(0.0, 0.006 + 0.004 * sin(temps), abs(y - 0.35 - 0.12 * sin(x * 3.0) - 0.04 * sin(x * 17.0)));
    col *= 1.0 - fis;
  } else {
    // Un ciel prismatique : des voiles de couleur qui glissent.
    float x = atan(d.z, d.x);
    col = mix(vec3(0.3, 0.45, 0.48), vec3(0.03, 0.06, 0.08), smoothstep(0.0, 0.7, y));
    float voile = fbm(vec2(x * 3.0 + temps * 0.05, y * 4.0));
    col += arcenciel(x * 0.5 + y + temps * 0.03) * pow(voile, 3.0) * 0.6 + vec3(etoiles) * 0.6;
  }
  gl_FragColor = vec4(col, force);
}`;

/** La coulée de métal fondu (creusets de la Forge). */
const COULEE_FRAG = `
uniform float temps; uniform float force; varying vec2 vU;
${OUTILS}
void main(){ float n = fbm(vec2(vU.x * 6.0, vU.y * 10.0 + temps * 4.0));
  gl_FragColor = vec4(mix(vec3(1.0, 0.3, 0.03), vec3(1.0, 0.92, 0.55), n) * 1.6, force); }`;
const UV_VERT = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/** La brume au ras du sol (Lac Immobile). */
const BRUME_FRAG = `
uniform float temps; uniform float force; uniform vec3 couleur; varying vec2 vP;
${OUTILS}
void main(){ float n = fbm(vP * 0.12 + vec2(temps * 0.03, temps * 0.02));
  float a = smoothstep(0.45, 0.85, n) * force * 0.35 * (1.0 - smoothstep(14.0, 22.0, length(vP)));
  gl_FragColor = vec4(couleur, a); }`;

/* ---------------- Les textures dessinées ---------------- */

function canvas(n = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return [c, c.getContext('2d')];
}
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/** Des runes gravées (menhirs). */
function texRunes() {
  const [c, g] = canvas(256);
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = 'round'; g.shadowColor = '#ffffff'; g.shadowBlur = 12;
  for (let k = 0; k < 4; k++) {
    const y = 30 + k * 58;
    g.beginPath(); g.moveTo(128, y); g.lineTo(128, y + 44);
    const v = (R() * 4) | 0;
    if (v === 0) { g.moveTo(128, y + 10); g.lineTo(160, y + 26); }
    if (v === 1) { g.moveTo(96, y + 8); g.lineTo(160, y + 36); }
    if (v === 2) { g.moveTo(128, y + 22); g.lineTo(98, y + 4); g.moveTo(128, y + 22); g.lineTo(158, y + 4); }
    if (v === 3) { g.moveTo(100, y + 14); g.lineTo(156, y + 14); g.moveTo(100, y + 34); g.lineTo(156, y + 34); }
    g.stroke();
  }
  return tex(c);
}
/** Un coup de pinceau d'encre (calligraphies qui flottent). */
function texPinceau() {
  const [c, g] = canvas(512);
  g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 512, 512);
  const pts = [];
  let x = 40, y = 256 + (R() - 0.5) * 120;
  for (let i = 0; i < 26; i++) { pts.push([x, y]); x += 17; y += (R() - 0.5) * 50; }
  pts.forEach(([px, py], i) => {
    const e = Math.sin((i / pts.length) * Math.PI) * 46 + 6;
    for (let k = 0; k < 14; k++) {
      g.fillStyle = `rgba(${20 + R() * 30},${R() * 10},${40 + R() * 40},${0.05 + R() * 0.08})`;
      g.beginPath(); g.ellipse(px + (R() - 0.5) * 10, py + (R() - 0.5) * e, e * (0.4 + R() * 0.6), e * 0.3, R(), 0, Math.PI * 2); g.fill();
    }
  });
  g.strokeStyle = 'rgba(190,110,255,.5)'; g.lineWidth = 3; g.beginPath();
  pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.stroke();
  return tex(c);
}
/** Une planète : bandes de gaz, ou roche cratérisée. */
function texPlanete(gaz, teintes) {
  const [c, g] = canvas(512);
  if (gaz) {
    for (let y = 0; y < 512; y += 2) {
      const t = (Math.sin(y * 0.05 + Math.sin(y * 0.013) * 3) + 1) / 2;
      const a = teintes[(t * (teintes.length - 1)) | 0], b = teintes[Math.min(teintes.length - 1, ((t * (teintes.length - 1)) | 0) + 1)];
      g.fillStyle = new THREE.Color(a).lerp(new THREE.Color(b), (t * (teintes.length - 1)) % 1).getStyle();
      g.fillRect(0, y, 512, 2);
    }
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + R() * 0.1})`; g.beginPath(); g.ellipse(R() * 512, R() * 512, 30 + R() * 50, 8 + R() * 12, 0, 0, Math.PI * 2); g.fill(); }
  } else {
    g.fillStyle = teintes[0]; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      const x = R() * 512, y = R() * 512, r = 3 + R() * 26;
      g.fillStyle = `rgba(0,0,0,${0.15 + R() * 0.2})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = teintes[1]; g.globalAlpha = 0.4; g.lineWidth = 2; g.beginPath(); g.arc(x - 1, y - 1, r, Math.PI, Math.PI * 1.8); g.stroke(); g.globalAlpha = 1;
    }
  }
  return tex(c);
}
/** Les anneaux d'une planète (bandes transparentes). */
function texAnneaux() {
  const [c, g] = canvas(512);
  for (let x = 0; x < 512; x++) { g.fillStyle = `rgba(230,200,160,${(Math.sin(x * 0.2) * 0.3 + 0.4) * (0.4 + R() * 0.6)})`; g.fillRect(x, 0, 1, 512); }
  return tex(c);
}
/** Un nuage doux (sprites du Ciel Fendu). */
function texNuage() {
  const [c, g] = canvas(256);
  for (let i = 0; i < 26; i++) {
    const x = 60 + R() * 136, y = 90 + R() * 76, r = 30 + R() * 50;
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return tex(c);
}
/** Des cercles gravés (gongs). */
function texGong() {
  const [c, g] = canvas(256);
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, '#ffe7a0'); d.addColorStop(0.15, '#c8902e'); d.addColorStop(0.7, '#9a6a1e'); d.addColorStop(1, '#5a3a10');
  g.fillStyle = d; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(60,30,0,.5)';
  for (let r = 14; r < 128; r += 9) { g.lineWidth = 1 + R() * 2; g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  return tex(c);
}

/** Bosse une géométrie (pierres, cristaux, rochers plus naturels). */
function bosseler(geo, amp) {
  const p = geo.attributes.position;
  const cle = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!cle.has(k)) cle.set(k, [(R() - 0.5) * amp, (R() - 0.5) * amp, (R() - 0.5) * amp]);
    const d = cle.get(k);
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  geo.computeVertexNormals();
  return geo;
}
const autour = (a, r, y = 0) => V(Math.cos(a) * r, y, Math.sin(a) * r);

/* ---------------- Les Territoires ---------------- */

export function creerTerritoires(scene, { Rar, qualite = 'haute', fx }) {
  const OCT = qualite === 'basse' ? 3 : qualite === 'moyenne' ? 4 : 5;
  const defines = { OCT };
  const pleine = qualite !== 'basse';

  // Le sol de l'arène, et le monde autour.
  const uSol = { temps: { value: 0 }, force: { value: 0 }, mode: { value: 0 }, dehors: { value: 0 }, Rar: { value: Rar }, brume: { value: new THREE.Color() } };
  const sol = new THREE.Mesh(new THREE.CircleGeometry(Rar, 96), new THREE.ShaderMaterial({ defines, uniforms: uSol, vertexShader: SOL_VERT, fragmentShader: SOL_FRAG, transparent: true, depthWrite: false }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = 0.03; sol.renderOrder = 1;
  const uMonde = { ...uSol, dehors: { value: 1 } };
  const monde = new THREE.Mesh(new THREE.RingGeometry(Rar + 0.85, Rar + 120, 96, 1), new THREE.ShaderMaterial({ defines, uniforms: uMonde, vertexShader: SOL_VERT, fragmentShader: SOL_FRAG, transparent: true, depthWrite: false }));
  monde.rotation.x = -Math.PI / 2; monde.position.y = 0.01;
  // Le ciel.
  const uCiel = { temps: uSol.temps, force: uSol.force, mode: uSol.mode, eclat: { value: 0 } };
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), new THREE.ShaderMaterial({ defines, uniforms: uCiel, side: THREE.BackSide, depthWrite: false, transparent: true, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: CIEL_FRAG }));
  for (const o of [sol, monde, ciel]) { o.visible = false; scene.add(o); }

  // Trois lumières pour tous les Territoires (fixes, pour ne jamais recompiler les matériaux).
  const lampes = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffffff', 0, 36, 1.4); scene.add(l); return l; });

  const monde3d = {};
  const construire = {
    fournaise() {
      // La Fournaise sans Fin (le démon Malcendre, Cinéma) : des côtes noires géantes qui sortent de la lave,
      // un soleil noir cerclé de feu, de la cendre qui tombe sans arrêt.
      const g = new THREE.Group();
      const os = new THREE.MeshStandardMaterial({ color: '#140c0a', roughness: 0.6, metalness: 0.15, emissive: '#5a1004', emissiveIntensity: 0.5 });
      const braise = new THREE.MeshBasicMaterial({ color: '#ff4a0a', toneMapped: false });
      const cotes = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, c = new THREE.Group();
        const h = 9 + (i % 3) * 4;
        for (let k = 0; k < 6; k++) {
          const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.35 - k * 0.04, 0.45 - k * 0.04, h / 6 + 0.2, 7), k === 5 ? braise : os);
          seg.position.set(0, (k + 0.5) * h / 6, -k * k * 0.18); seg.rotation.x = -k * 0.16; c.add(seg);
        }
        c.position.copy(autour(a, Rar + 4 + (i % 2) * 3, -0.5)); c.lookAt(0, -0.5, 0); c.rotateY(Math.PI);
        g.add(c); cotes.push(c);
      }
      const soleil = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), new THREE.MeshBasicMaterial({ color: '#050202' }));
      soleil.position.set(0, 34, -40); g.add(soleil);
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.5, 10, 64), braise); anneau.position.copy(soleil.position); g.add(anneau);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ff3a0a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      halo.position.copy(soleil.position); halo.scale.setScalar(36); g.add(halo);
      return {
        g,
        lampes: [[autour(0.4, Rar - 2, 3), '#ff3a0a', 34, 1], [autour(3.4, Rar - 2, 3), '#ff6a1a', 28, 1], [V(0, 14, 0), '#c0200a', 20, 0.6]],
        maj(t, dt, f) {
          g.position.y = (f - 1) * 10;
          cotes.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.4 + i) * 0.04; });
          anneau.rotation.z += dt * 0.3; halo.material.opacity = 0.7 + Math.sin(t * 3) * 0.2;
          if (R() < 1.2 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 8), 14 + R() * 6), v: V((R() - 0.5) * 0.6, -1.4, (R() - 0.5) * 0.6), couleur: R() < 0.7 ? '#2a2422' : '#ff6a1a', taille: 0.18 + R() * 0.15, vie: 6, frein: 0 });
          if (R() < 0.6 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.2), v: V((R() - 0.5), 2 + R() * 3, (R() - 0.5)), couleur: R() < 0.5 ? '#ff4a0a' : '#ffb347', taille: 0.15, vie: 1.4, frein: 0.3 });
        },
      };
    },
    forge() {
      const g = new THREE.Group();
      const fer = new THREE.MeshStandardMaterial({ color: '#2a2422', metalness: 0.75, roughness: 0.45 });
      const chaud = new THREE.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a0a', emissiveIntensity: 2.2 });
      // Quatre enclumes géantes, au bord de la lave.
      for (let i = 0; i < 4; i++) {
        const e = new THREE.Group();
        const pieces = [[1.6, 0.5, 1.1, 0, 0.25, 0], [0.9, 0.7, 0.65, 0, 0.85, 0], [2.4, 0.55, 1.0, 0, 1.45, 0], [0.5, 0.35, 0.8, -1.35, 1.5, 0]];
        for (const [w, h, d, x, y, z] of pieces) { const b = new THREE.Mesh(bosseler(new THREE.BoxGeometry(w, h, d, 2, 2, 2), 0.04), fer); b.position.set(x, y, z); e.add(b); }
        const corne = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 10), fer);
        corne.rotation.z = -Math.PI / 2; corne.position.set(2, 1.45, 0); e.add(corne);
        const lingot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.3), chaud);
        lingot.position.set(0.2, 1.82, 0); lingot.rotation.y = R(); e.add(lingot);
        e.scale.setScalar(2.2);
        e.position.copy(autour(i * Math.PI / 2 + Math.PI / 4, Rar + 5));
        e.lookAt(0, 0, 0);
        g.add(e);
      }
      // Des chaînes qui pendent du haut, avec leurs crochets.
      const nCh = 6, nMa = 16;
      const maillons = new THREE.InstancedMesh(new THREE.TorusGeometry(0.26, 0.07, 6, 12), fer, nCh * nMa);
      const chaines = [];
      for (let i = 0; i < nCh; i++) {
        const haut = autour((i / nCh) * Math.PI * 2 + 0.3, Rar + 2.5 + (i % 2) * 3, 26);
        const crochet = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 6, 14, Math.PI * 1.4), fer);
        g.add(crochet);
        chaines.push({ haut, p: R() * 6, crochet });
      }
      g.add(maillons);
      // Trois creusets, très haut, qui versent du métal en fusion.
      const coulees = [];
      const uC = { temps: uSol.temps, force: uSol.force };
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.9;
        const c = new THREE.Group();
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.2, 2.2, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#3a2e28', metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }));
        const fond = new THREE.Mesh(new THREE.CircleGeometry(1.55, 16), new THREE.MeshBasicMaterial({ color: '#ffb347' }));
        fond.rotation.x = -Math.PI / 2; fond.position.y = 0.7;
        c.add(pot, fond);
        c.position.copy(autour(a, Rar + 8, 14));
        c.rotation.z = 0.7; c.rotation.y = -a;
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 14, 10, 1, true), new THREE.ShaderMaterial({ defines, uniforms: uC, vertexShader: UV_VERT, fragmentShader: COULEE_FRAG, transparent: true, depthWrite: false }));
        jet.position.copy(autour(a, Rar + 6.6, 7));
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ff6a1a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        halo.position.copy(autour(a, Rar + 6.6, 0.6)); halo.scale.setScalar(8);
        g.add(c, jet, halo);
        coulees.push({ pied: autour(a, Rar + 6.6, 0.3), halo });
      }
      return {
        g,
        lampes: [[autour(0.5, Rar - 2, 3), '#ff5a10', 30, 1], [autour(2.6, Rar - 2, 3), '#ff8a2a', 26, 1], [V(0, 12, 0), '#ff3a0a', 18, 0.5]],
        maj(t, dt, f) {
          const o3 = new THREE.Object3D();
          chaines.forEach((ch, i) => {
            const th = Math.sin(t * 0.7 + ch.p) * 0.06, ph = Math.cos(t * 0.5 + ch.p) * 0.05;
            for (let k = 0; k < nMa; k++) {
              const L = k * 0.42;
              o3.position.set(ch.haut.x + Math.sin(th) * L, ch.haut.y - L, ch.haut.z + Math.sin(ph) * L);
              o3.rotation.set(0, k % 2 ? Math.PI / 2 : 0, th);
              o3.updateMatrix();
              maillons.setMatrixAt(i * nMa + k, o3.matrix);
            }
            const L = nMa * 0.42;
            ch.crochet.position.set(ch.haut.x + Math.sin(th) * L, ch.haut.y - L - 0.4, ch.haut.z + Math.sin(ph) * L);
            ch.crochet.rotation.set(0, i, Math.PI * 0.8 + th);
          });
          maillons.instanceMatrix.needsUpdate = true;
          for (const c of coulees) {
            c.halo.material.opacity = f * (0.7 + Math.sin(t * 9 + c.pied.x) * 0.2);
            if (R() < 0.5 * f) fx.emettre({ p: c.pied.clone(), v: V((R() - 0.5) * 6, 3 + R() * 5, (R() - 0.5) * 6), couleur: R() < 0.5 ? '#ffd36a' : '#ff7a1a', taille: 0.3, vie: 0.8, grav: 9, frein: 0.2 });
          }
          // Des braises qui montent de partout, et la chaleur qui fait trembler l'air.
          for (let i = 0; i < 4; i++) {
            const p = autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 10), 0.2);
            fx.emettre({ p, v: V((R() - 0.5), 2 + R() * 4, (R() - 0.5)), couleur: R() < 0.5 ? '#ff7a1a' : '#ffd36a', taille: 0.15 + R() * 0.2, vie: 1.6, frein: 0.3 });
          }
        },
      };
    },
    ciel() {
      const g = new THREE.Group();
      const metal = new THREE.MeshStandardMaterial({ color: '#4a5068', metalness: 0.9, roughness: 0.3 });
      const cuivre = new THREE.MeshStandardMaterial({ color: '#b86a3a', metalness: 0.9, roughness: 0.35, emissive: '#3a8aff', emissiveIntensity: 0.15 });
      const orbeMat = new THREE.MeshBasicMaterial({ color: '#bff6ff' });
      // Six paratonnerres autour de l'arène, avec leurs bobines.
      const orbes = [];
      for (let i = 0; i < 6; i++) {
        const t = new THREE.Group();
        const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 10, 8), metal); mat.position.y = 5;
        const socle = new THREE.Mesh(bosseler(new THREE.CylinderGeometry(0.9, 1.2, 0.8, 8), 0.1), new THREE.MeshStandardMaterial({ color: '#2a2e3a', roughness: 0.9, flatShading: true })); socle.position.y = 0.4;
        t.add(mat, socle);
        for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.45 - k * 0.06, 0.07, 6, 18), cuivre); b.rotation.x = Math.PI / 2; b.position.y = 6.2 + k * 0.55; t.add(b); }
        const orbe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), orbeMat); orbe.position.y = 10.2;
        const lueur = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#7fe9ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); lueur.scale.setScalar(4); orbe.add(lueur);
        t.add(orbe);
        t.position.copy(autour((i / 6) * Math.PI * 2, Rar + 2));
        g.add(t);
        orbes.push({ orbe, lueur, monde: autour((i / 6) * Math.PI * 2, Rar + 2, 10.2) });
      }
      // Des nuages qui passent autour (sous l'arène qui flotte).
      const nuageTex = texNuage();
      const nuages = [];
      for (let i = 0; i < (pleine ? 22 : 10); i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nuageTex, color: i % 3 ? '#8a9ac8' : '#c8d4f0', transparent: true, depthWrite: false }));
        s.scale.setScalar(12 + R() * 14);
        s.userData = { a: R() * Math.PI * 2, r: Rar + 8 + R() * 30, y: -3 + R() * 7, v: 0.01 + R() * 0.02 };
        g.add(s); nuages.push(s);
      }
      let arc = 0;
      return {
        g,
        lampes: [[V(0, 11, 0), '#7fe9ff', 22, 1], [autour(1, Rar, 6), '#5a8aff', 16, 1], [autour(4, Rar, 6), '#5a8aff', 16, 1]],
        maj(t, dt, f, o) {
          for (const s of nuages) { const u = s.userData; u.a += u.v * dt; s.position.copy(autour(u.a, u.r, u.y)); s.material.opacity = f * 0.8; }
          orbes.forEach((b, i) => b.lueur.scale.setScalar(3.5 + Math.sin(t * 13 + i) * 0.8));
          // Des arcs entre les paratonnerres, et la foudre qui tombe dans l'arène.
          arc -= dt;
          if (arc <= 0 && f > 0.5) {
            arc = 0.25 + R() * 0.6;
            const i = (R() * orbes.length) | 0, j = (i + 1) % orbes.length;
            fx.eclair(orbes[i].monde, orbes[j].monde, '#9ff2ff', { epaisseur: 0.08, duree: 0.2, branches: 2 });
          }
          if (R() < dt * 3.5 * f) {
            const bas = autour(R() * Math.PI * 2, R() * Rar * 0.9, 0);
            fx.eclair(bas.clone().add(V((R() - 0.5) * 4, Rar * 0.9, (R() - 0.5) * 4)), bas, '#8fefff', { epaisseur: 0.14, duree: 0.25, branches: 3 });
            fx.eclat(bas.clone().setY(2), '#8fefff', 40, 0.2, 20);
            fx.anneau(bas.clone().setY(0.08), { couleur: '#8fefff', rayon: 2.2, duree: 0.35 });
            o.flash(1);
          }
          // La pluie.
          for (let i = 0; i < (pleine ? 7 : 3); i++) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 12 + R() * 4), v: V(1.5, -22, 0.5), couleur: '#9fb8e8', taille: 0.06, vie: 0.7, frein: 0, alpha: 0.6 });
        },
      };
    },
    lac() {
      const g = new THREE.Group();
      const glace = new THREE.MeshStandardMaterial({ color: '#bfefff', emissive: '#3aa8d8', emissiveIntensity: 0.28, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.85, flatShading: true });
      // Des amas de cristaux de glace au bord, et de grandes falaises au loin.
      const cristaux = [];
      for (let i = 0; i < 12; i++) {
        const amas = new THREE.Group();
        for (let k = 0; k < 5; k++) {
          const h = 1.5 + R() * 4;
          const c = new THREE.Mesh(bosseler(new THREE.CylinderGeometry(0, 0.25 + R() * 0.4, h, 6, 2), 0.05), glace);
          c.position.set((R() - 0.5) * 1.6, h / 2 - 0.2, (R() - 0.5) * 1.6);
          c.rotation.set((R() - 0.5) * 0.7, R() * 3, (R() - 0.5) * 0.7);
          amas.add(c);
        }
        amas.position.copy(autour((i / 12) * Math.PI * 2 + R() * 0.3, Rar + 1.2 + R() * 4));
        g.add(amas); cristaux.push(amas);
      }
      const falaise = new THREE.MeshStandardMaterial({ color: '#9fd0e6', roughness: 0.6, flatShading: true, emissive: '#2a5a7a', emissiveIntensity: 0.2 });
      for (let i = 0; i < 16; i++) {
        const h = 10 + R() * 18;
        const b = new THREE.Mesh(bosseler(new THREE.ConeGeometry(3 + R() * 4, h, 6, 4), 1.2), falaise);
        b.position.copy(autour((i / 16) * Math.PI * 2 + R() * 0.2, Rar + 22 + R() * 18, h / 2 - 1));
        g.add(b);
      }
      // La brume au ras de la glace.
      const brumes = [0.35, 1.1].map((y, i) => {
        const b = new THREE.Mesh(new THREE.CircleGeometry(Rar + 6, 48), new THREE.ShaderMaterial({ defines, uniforms: { temps: uSol.temps, force: uSol.force, couleur: { value: new THREE.Color(i ? '#e8f8ff' : '#cfefff') } }, vertexShader: SOL_VERT, fragmentShader: BRUME_FRAG, transparent: true, depthWrite: false }));
        b.rotation.x = -Math.PI / 2; b.position.y = y; b.renderOrder = 2;
        g.add(b);
        return b;
      });
      return {
        g,
        lampes: [[V(0, 9, 0), '#d8f6ff', 20, 0], [autour(0.8, Rar, 2), '#5ac8ff', 14, 0], [autour(3.9, Rar, 2), '#3affb0', 10, 0]],
        maj(t, dt, f) {
          brumes[0].rotation.z = t * 0.02; brumes[1].rotation.z = -t * 0.015;
          cristaux.forEach((c, i) => { c.scale.y = 0.2 + 0.8 * f; c.children[0].material.emissiveIntensity = 0.22 + Math.sin(t * 1.5 + i) * 0.06; });
          for (let i = 0; i < (pleine ? 6 : 3); i++) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 10 + R() * 6), v: V((R() - 0.5) * 0.8 + Math.sin(t) * 0.4, -1.6 - R(), (R() - 0.5) * 0.8), couleur: '#ffffff', taille: 0.1 + R() * 0.1, vie: 5, frein: 0 });
          // Des éclats de givre qui scintillent au sol.
          if (R() < 0.5) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.1), couleur: '#ffffff', taille: 0.12, vie: 0.4, frein: 0 });
        },
      };
    },
    menhirs() {
      const g = new THREE.Group();
      const runes = texRunes();
      const pierre = () => {
        const geo = new THREE.BoxGeometry(1.4, 6.5, 0.95, 3, 8, 2);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + 3.25) / 6.5; p.setX(i, p.getX(i) * (1 - u * 0.3)); p.setZ(i, p.getZ(i) * (1 - u * 0.25)); }
        bosseler(geo, 0.18);
        geo.translate(0, 3.25, 0);
        const coul = [];
        const n = geo.attributes.normal;
        for (let i = 0; i < p.count; i++) {
          const mousse = n.getY(i) > 0.4 || (p.getY(i) < 1.2 && R() < 0.5);
          const c = mousse ? new THREE.Color('#3f5a22').lerp(new THREE.Color('#6b7a30'), R()) : new THREE.Color('#6b6458').lerp(new THREE.Color('#857a66'), R());
          coul.push(c.r, c.g, c.b);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(coul, 3));
        return geo;
      };
      const roc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
      const runeMat = new THREE.MeshBasicMaterial({ map: runes, color: '#ffc060', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const pierres = [];
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Group();
        const mh = new THREE.Mesh(pierre(), roc);
        const ru = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.2), runeMat); ru.position.set(0, 3.1, 0.52);
        m.add(mh, ru);
        m.position.copy(autour((i / 12) * Math.PI * 2, Rar + 0.5));
        m.lookAt(0, 0, 0);
        m.rotateZ((R() - 0.5) * 0.08);
        g.add(m); pierres.push(m);
      }
      // Quatre trilithes au-delà, deux pierres debout et un linteau.
      for (let i = 0; i < 4; i++) {
        const t = new THREE.Group();
        for (const x of [-1.6, 1.6]) { const d = new THREE.Mesh(pierre(), roc); d.scale.set(1.3, 1.15, 1.3); d.position.x = x; t.add(d); }
        const l = new THREE.Mesh(bosseler(new THREE.BoxGeometry(5.2, 1.2, 1.4, 4, 2, 2), 0.15), roc); l.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(l.geometry.attributes.position.count * 3).fill(0.42), 3));
        l.position.y = 8; t.add(l);
        t.position.copy(autour(i * Math.PI / 2 + Math.PI / 4, Rar + 8));
        t.lookAt(0, 0, 0);
        g.add(t);
      }
      // L'herbe de la lande.
      const nH = pleine ? 900 : 350;
      const herbe = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.6, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), nH);
      const o3 = new THREE.Object3D();
      for (let i = 0; i < nH; i++) {
        o3.position.copy(autour(R() * Math.PI * 2, Rar + 1 + R() * 14, 0.25));
        o3.rotation.set((R() - 0.5) * 0.5, R() * 3, (R() - 0.5) * 0.5);
        o3.scale.setScalar(0.6 + R() * 1.2);
        o3.updateMatrix(); herbe.setMatrixAt(i, o3.matrix);
        herbe.setColorAt(i, new THREE.Color('#3a5a1a').lerp(new THREE.Color('#8a9a3a'), R()));
      }
      g.add(herbe);
      return {
        g,
        lampes: [[autour(-2.2, Rar + 4, 4), '#ffb060', 30, 0], [V(0, 6, 0), '#f0c060', 14, 0.3], [autour(1, Rar, 1.5), '#ff9a40', 10, 0.3]],
        maj(t, dt, f) {
          pierres.forEach((m, i) => { m.scale.y = 0.05 + 0.95 * f; });
          runeMat.opacity = f * (0.7 + 0.3 * Math.sin(t * 2));
          for (let i = 0; i < 2; i++) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 6), 0.5 + R() * 3), v: V((R() - 0.5) * 0.6, 0.3 + R() * 0.4, (R() - 0.5) * 0.6), couleur: R() < 0.7 ? '#ffd27a' : '#c8ff8a', taille: 0.1 + R() * 0.1, vie: 2.4, frein: 0.4 });
        },
      };
    },
    encre() {
      const g = new THREE.Group();
      const peau = new THREE.MeshStandardMaterial({ color: '#12061c', emissive: '#4a1080', emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.35 });
      const bout = new THREE.MeshBasicMaterial({ color: '#d68aff' });
      // Des tentacules faits de segments, qui ondulent.
      const tentacules = [];
      for (let i = 0; i < 9; i++) {
        const racine = new THREE.Group();
        racine.position.copy(autour((i / 9) * Math.PI * 2, Rar + 1.6 + (i % 2) * 2.5, -0.3));
        racine.lookAt(0, -0.3, 0);
        let parent = racine;
        const segs = [];
        const n = 13;
        for (let k = 0; k < n; k++) {
          const r0 = 0.6 * (1 - k / n) + 0.06, r1 = 0.6 * (1 - (k + 1) / n) + 0.05;
          const s = new THREE.Group();
          const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 0.8, 12), peau);
          m.position.y = 0.4;
          s.add(m);
          s.position.y = k ? 0.8 : 0;
          parent.add(s); parent = s; segs.push(s);
        }
        const pointe = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bout); pointe.position.y = 0.85; parent.add(pointe);
        g.add(racine);
        tentacules.push({ segs, p: R() * 6, racine });
      }
      // Des calligraphies qui flottent autour.
      const traits = [];
      for (let i = 0; i < 10; i++) {
        const t = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: texPinceau(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
        t.userData = { a: (i / 10) * Math.PI * 2, r: Rar + 3 + R() * 6, y: 3 + R() * 7, p: R() * 6 };
        g.add(t); traits.push(t);
      }
      return {
        g,
        lampes: [[V(0, 8, 0), '#b04aff', 24, 0.3], [autour(0.6, Rar, 2), '#7a2ad0', 16, 0.3], [autour(3.7, Rar, 2), '#e070ff', 12, 0.3]],
        maj(t, dt, f) {
          for (const te of tentacules) {
            te.racine.scale.setScalar(Math.max(0.01, f));
            te.segs.forEach((s, k) => {
              s.rotation.x = 0.16 + Math.sin(t * 1.4 - k * 0.45 + te.p) * 0.2;
              s.rotation.z = Math.cos(t * 1.1 - k * 0.35 + te.p) * 0.12;
            });
          }
          for (const tr of traits) {
            const u = tr.userData;
            u.a += dt * 0.05;
            tr.position.copy(autour(u.a, u.r, u.y + Math.sin(t * 0.6 + u.p) * 0.6));
            tr.lookAt(0, tr.position.y, 0);
            tr.material.opacity = f * 0.9;
          }
          // L'encre qui goutte du dôme, et ses éclaboussures.
          if (R() < 0.35 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 14), v: V(0, -9, 0), couleur: '#2a0a40', taille: 0.18, vie: 1.5, frein: 0 });
          if (R() < dt * 3 * f) { const p = autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.06); fx.anneau(p, { couleur: '#b04aff', rayon: 1.4, duree: 0.6, depart: 0.1, opacite: 0.6 }); }
          for (let i = 0; i < 2; i++) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.1), v: V(0, 1 + R() * 2.5, 0), couleur: R() < 0.5 ? '#c56bff' : '#5a1a9a', taille: 0.3, vie: 1.4, frein: 0.5 });
        },
      };
    },
    echos() {
      const g = new THREE.Group();
      const bronze = new THREE.MeshStandardMaterial({ color: '#b07a2a', metalness: 0.7, roughness: 0.32, emissive: '#3a2205', emissiveIntensity: 0.5 });
      const or = new THREE.MeshBasicMaterial({ color: '#ffd36a' });
      const bois = new THREE.MeshStandardMaterial({ color: '#3a2414', roughness: 0.8 });
      // Six cloches géantes suspendues.
      const profil = [[1.8, 0], [1.6, 0.2], [1.3, 0.8], [1.15, 1.5], [1.0, 2.0], [0.55, 2.3], [0, 2.35]].map(([x, y]) => new THREE.Vector2(x, y));
      const cloche = new THREE.LatheGeometry(profil, 32);
      cloche.translate(0, -2.35, 0);
      const cloches = [];
      for (let i = 0; i < 6; i++) {
        const pivot = new THREE.Group();
        pivot.position.copy(autour((i / 6) * Math.PI * 2 + Math.PI / 6, Rar + 4, 11 + (i % 2) * 2));
        const c = new THREE.Mesh(cloche, new THREE.MeshStandardMaterial({ color: '#b07a2a', metalness: 0.7, roughness: 0.32, emissive: '#3a2205', emissiveIntensity: 0.5, side: THREE.DoubleSide }));
        c.scale.setScalar(1.6);
        const bande = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.06, 6, 40), or); bande.rotation.x = Math.PI / 2; bande.position.y = -2.4;
        const battant = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), bronze); battant.position.y = -3.2;
        const corde = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 20, 5), bois); corde.position.y = 10;
        pivot.add(c, bande, battant, corde);
        g.add(pivot);
        cloches.push({ pivot, p: R() * 6, bande });
      }
      // Quatre gongs sur leurs portiques, face à l'arène.
      const gongTex = texGong();
      const gongs = [];
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Group();
        for (const x of [-1.9, 1.9]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), bois); m.position.set(x, 2.5, 0); p.add(m); }
        const barre = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 0.35), bois); barre.position.y = 5; p.add(barre);
        const disque = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 40), [new THREE.MeshStandardMaterial({ color: '#7a5418', metalness: 0.8, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: gongTex, metalness: 0.6, roughness: 0.35, emissive: '#5a3a08', emissiveIntensity: 0.4 }), new THREE.MeshStandardMaterial({ map: gongTex, metalness: 0.6, roughness: 0.35 })]);
        disque.rotation.x = Math.PI / 2; disque.position.y = 2.9;
        p.add(disque);
        p.position.copy(autour(i * Math.PI / 2, Rar + 1.8));
        p.lookAt(0, 0, 0);
        g.add(p);
        gongs.push(disque);
      }
      let sonne = 0;
      return {
        g,
        lampes: [[V(0, 10, 0), '#ffd36a', 22, 0], [autour(0.4, Rar, 3), '#ffb040', 16, 0], [autour(3.5, Rar, 3), '#ffe0a0', 14, 0]],
        maj(t, dt, f) {
          for (const c of cloches) { c.pivot.rotation.z = Math.sin(t * 1.3 + c.p) * 0.22; c.pivot.rotation.x = Math.cos(t * 0.9 + c.p) * 0.1; c.bande.material.color.setScalar(1).lerp(new THREE.Color('#ffd36a'), 1); }
          // Le son qui part du centre : un anneau d'or, et les gongs qui vibrent.
          sonne -= dt;
          if (sonne <= 0 && f > 0.4) { sonne = 0.7; fx.anneau(V(0, 0.15, 0), { couleur: '#ffd36a', rayon: Rar, duree: 1.4, depart: 0.5, opacite: 0.7 }); }
          gongs.forEach((d, i) => { const v = Math.max(0, sonne - 0.4) * 0.15; d.scale.set(1 + Math.sin(t * 60 + i) * v, 1, 1 + Math.cos(t * 60 + i) * v); });
          for (let i = 0; i < 2; i++) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 5), 0.3 + R() * 6), v: V((R() - 0.5) * 0.3, 0.2, (R() - 0.5) * 0.3), couleur: '#ffe0a0', taille: 0.06 + R() * 0.08, vie: 3, frein: 0.2 });
        },
      };
    },
    puits() {
      const g = new THREE.Group();
      // Trois planètes en orbite, l'une avec ses anneaux.
      const planetes = [
        { r: 5, d: Rar + 26, y: 14, v: 0.02, gaz: true, teintes: ['#d8a070', '#f0d8b0', '#a06a40', '#e8c090'], anneaux: true },
        { r: 2.4, d: Rar + 14, y: 8, v: -0.05, gaz: false, teintes: ['#6a7a9a', '#b8c8e8'] },
        { r: 3.2, d: Rar + 34, y: 22, v: 0.012, gaz: true, teintes: ['#3a6ad8', '#8ac8ff', '#2a3a8a'] },
      ].map((o, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(o.r, 40, 24), new THREE.MeshStandardMaterial({ map: texPlanete(o.gaz, o.teintes), roughness: 0.9, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }));
        m.rotation.z = 0.3;
        if (o.anneaux) {
          const a = new THREE.Mesh(new THREE.RingGeometry(o.r * 1.4, o.r * 2.3, 64), new THREE.MeshBasicMaterial({ map: texAnneaux(), transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.8 }));
          a.rotation.x = Math.PI / 2 - 0.35;
          m.add(a);
        }
        g.add(m);
        return { m, ...o, a: i * 2.1 };
      });
      // Une ceinture de débris qui tourne autour de l'arène.
      const nD = pleine ? 260 : 120;
      const debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: '#4a4a5a', roughness: 0.9, flatShading: true, emissive: '#2a3a7a', emissiveIntensity: 0.3 }), nD);
      const o3 = new THREE.Object3D();
      for (let i = 0; i < nD; i++) {
        o3.position.copy(autour(R() * Math.PI * 2, Rar + 2.5 + R() * 5, 1 + R() * 5));
        o3.rotation.set(R() * 3, R() * 3, R() * 3);
        o3.scale.setScalar(0.3 + R() * 1.6);
        o3.updateMatrix(); debris.setMatrixAt(i, o3.matrix);
      }
      const ceinture = new THREE.Group(); ceinture.add(debris); g.add(ceinture);
      return {
        g,
        lampes: [[autour(2, 30, 18), '#ffe0b0', 40, 0], [V(0, 4, 0), '#ffb37a', 18, 0.2], [autour(5, Rar, 3), '#6a8aff', 14, 0]],
        maj(t, dt, f) {
          for (const p of planetes) { p.a += p.v * dt; p.m.position.copy(autour(p.a, p.d, p.y)); p.m.rotation.y += dt * 0.08; p.m.scale.setScalar(Math.max(0.01, f)); }
          ceinture.rotation.y += dt * 0.06;
          ceinture.scale.setScalar(Math.max(0.01, f));
          // Des étoiles filantes qui tombent en spirale vers le centre.
          for (let i = 0; i < 3; i++) {
            const p = autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.5 + R() * 8);
            fx.emettre({ p, v: V(-p.z * 0.1 - p.x * 0.05, 0.1, p.x * 0.1 - p.z * 0.05), couleur: R() < 0.3 ? '#ffb37a' : '#ffffff', taille: 0.06 + R() * 0.12, vie: 2.5, frein: 0 });
          }
          if (R() < dt * 0.8 * f) { const a = autour(R() * Math.PI * 2, 60, 30 + R() * 20); fx.emettre({ p: a, v: a.clone().multiplyScalar(-0.6), couleur: '#ffffff', taille: 0.5, fin: 0.05, vie: 1.2, frein: 0 }); }
        },
      };
    },
    miroirs() {
      const g = new THREE.Group();
      const verre = new THREE.MeshStandardMaterial({ color: '#d8fff6', emissive: '#5fe8c8', emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
      const cadreMat = new THREE.MeshStandardMaterial({ color: '#b8c4cc', metalness: 0.8, roughness: 0.3, emissive: '#9ffcd8', emissiveIntensity: 0.25 });
      // De grands miroirs qui flottent autour de l'arène.
      const panneaux = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const p = new THREE.Group();
        const vitre = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6), verre);
        const cadre = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 6, 4), cadreMat);
        cadre.rotation.z = Math.PI / 4; cadre.scale.set(0.78, 1.25, 1);
        p.add(vitre, cadre);
        p.position.copy(autour(a, Rar - 1.6, 2.6));
        p.userData.a = -a + Math.PI / 2;
        g.add(p); panneaux.push(p);
      }
      // Des amas de cristaux taillés, qui changent de couleur.
      const amas = [];
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: '#e8fffa', emissive: '#7fe8d8', emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.04, transparent: true, opacity: 0.8, flatShading: true });
        for (let k = 0; k < 6; k++) {
          const r = 0.25 + R() * 0.45, h = 1.5 + R() * (k ? 4 : 7);
          const prisme = new THREE.Group();
          const f = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat); f.position.y = h / 2;
          const pointe = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 6), mat); pointe.position.y = h + r * 0.8;
          prisme.add(f, pointe);
          prisme.position.set((R() - 0.5) * 1.8, -0.2, (R() - 0.5) * 1.8);
          prisme.rotation.set((R() - 0.5) * 0.6, R() * 3, (R() - 0.5) * 0.6);
          c.add(prisme);
        }
        c.position.copy(autour((i / 10) * Math.PI * 2 + 0.3, Rar + 2.5 + R() * 6));
        g.add(c); amas.push({ c, mat, p: i / 10 });
      }
      // Des faisceaux de lumière, comme passés à travers un prisme.
      const faisceaux = [];
      for (let i = 0; i < 6; i++) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 1.2, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        f.geometry.translate(0, 20, 0);
        const pied = new THREE.Group(); pied.add(f);
        pied.position.copy(autour((i / 6) * Math.PI * 2, Rar + 4));
        g.add(pied); faisceaux.push({ pied, f, p: i / 6 });
      }
      const c = new THREE.Color();
      return {
        g,
        lampes: [[V(0, 8, 0), '#b8fff0', 20, 0], [autour(1.2, Rar, 3), '#ffb8f0', 14, 0], [autour(4.3, Rar, 3), '#b8d0ff', 14, 0]],
        maj(t, dt, f) {
          panneaux.forEach((p, i) => { p.scale.setScalar(Math.max(0.01, f)); p.position.y = 2.6 + Math.sin(t * 0.8 + i) * 0.4; p.rotation.y = p.userData.a + Math.sin(t * 0.5 + i) * 0.2; });
          for (const a of amas) { c.setHSL((a.p + t * 0.05) % 1, 0.8, 0.6); a.mat.emissive.copy(c); a.c.scale.y = Math.max(0.01, f); }
          for (const b of faisceaux) { c.setHSL((b.p + t * 0.07) % 1, 0.9, 0.65); b.f.material.color.copy(c); b.f.material.opacity = 0.12 * f; b.pied.rotation.z = Math.sin(t * 0.3 + b.p * 6) * 0.35; b.pied.rotation.x = Math.cos(t * 0.25 + b.p * 6) * 0.35; }
          if (R() < 0.8) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 0.5 + R() * 5), v: V((R() - 0.5) * 0.4, 0.3, (R() - 0.5) * 0.4), couleur: c.getHex(), taille: 0.1, vie: 1.6, frein: 0.2 });
        },
      };
    },
    epees() {
      // Le Champ des Mille Épées : une plaine rouge au crépuscule, hérissée de lames plantées.
      const g = new THREE.Group();
      const acier = new THREE.MeshStandardMaterial({ color: '#8a8e98', metalness: 0.85, roughness: 0.32 });
      const sombre = new THREE.MeshStandardMaterial({ color: '#1e1214', metalness: 0.5, roughness: 0.6 });
      const rouge = new THREE.MeshBasicMaterial({ color: '#ff2a3a', toneMapped: false });
      const geoLame = new THREE.BoxGeometry(0.12, 1.6, 0.025).translate(0, 0.8, 0);
      const geoGarde = new THREE.BoxGeometry(0.5, 0.06, 0.08).translate(0, 1.62, 0);
      const geoPoignee = new THREE.CylinderGeometry(0.035, 0.035, 0.36, 6).translate(0, 1.83, 0);
      const n = pleine ? 260 : 110;
      const lames = new THREE.InstancedMesh(geoLame, acier, n), gardes = new THREE.InstancedMesh(geoGarde, sombre, n), poignees = new THREE.InstancedMesh(geoPoignee, sombre, n);
      const o3 = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const r = Rar + 1.2 + Math.pow(R(), 0.8) * 48;
        o3.position.copy(autour(R() * Math.PI * 2, r, -0.25 - R() * 0.5));
        o3.rotation.set((R() - 0.5) * 0.55, R() * Math.PI, (R() - 0.5) * 0.55);
        o3.scale.setScalar(1 + R() * 0.7 + r * 0.012);
        o3.updateMatrix();
        for (const im of [lames, gardes, poignees]) im.setMatrixAt(i, o3.matrix);
      }
      g.add(lames, gardes, poignees);
      // Cinq épées géantes au loin, le fil rougi.
      for (let i = 0; i < 5; i++) {
        const e = new THREE.Group();
        e.add(new THREE.Mesh(geoLame, acier), new THREE.Mesh(geoGarde, sombre), new THREE.Mesh(geoPoignee, sombre));
        for (const k of [-1, 1]) e.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.45, 0.03).translate(k * 0.062, 0.85, 0), rouge));
        e.position.copy(autour(i * 1.25 + 0.4, 55 + i * 9, -2.5));
        e.rotation.set((R() - 0.5) * 0.4, R() * 3, (R() - 0.5) * 0.4);
        e.scale.setScalar(13 + R() * 7);
        g.add(e);
      }
      // Des étendards déchirés, plantés près de l'arène.
      const tissu = new THREE.MeshStandardMaterial({ color: '#5a0a10', roughness: 0.9, side: THREE.DoubleSide });
      const drapeaux = [];
      for (let i = 0; i < 6; i++) {
        const d = new THREE.Group();
        const hampe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7, 6), sombre); hampe.position.y = 3.5; d.add(hampe);
        const geo = new THREE.PlaneGeometry(2.2, 3.2, 8, 6).translate(1.1, -1.6, 0);
        const toile = new THREE.Mesh(geo, tissu); toile.position.y = 6.8; d.add(toile);
        d.position.copy(autour((i / 6) * Math.PI * 2 + 0.5, Rar + 4 + (i % 2) * 3, 0));
        d.rotation.z = (R() - 0.5) * 0.15;
        g.add(d);
        drapeaux.push({ geo, base: geo.attributes.position.array.slice(), p: R() * 6 });
      }
      return {
        g,
        lampes: [[V(-24, 4, -32), '#ff4a2a', 40, 0], [V(0, 12, 0), '#ff2a2a', 16, 0.2], [autour(2.5, Rar, 2), '#ff8a6a', 12, 0]],
        maj(t, dt, f) {
          g.position.y = (f - 1) * 4;
          for (const d of drapeaux) {
            const a = d.geo.attributes.position;
            for (let i = 0; i < a.count; i++) {
              const x = d.base[i * 3];
              a.setZ(i, Math.sin(t * 3 + x * 1.8 + d.p) * 0.25 * x);
            }
            a.needsUpdate = true;
          }
          // Des pétales rouges et des cendres, emportés par le vent.
          if (R() < 0.9 * f) fx.emettre({ p: autour(R() * Math.PI * 2, R() * (Rar + 10), 3 + R() * 7), v: V(2.5 + R(), -0.5, 1 + R()), couleur: R() < 0.6 ? '#ff2a3a' : '#ffb0a0', taille: 0.1 + R() * 0.08, vie: 3, frein: 0.05 });
        },
      };
    },
    horizon() {
      // L'Horizon Plié : le monde se replie en feuillets autour de l'arène, des portails flottent.
      const g = new THREE.Group();
      const papier = new THREE.MeshStandardMaterial({ color: '#c8ccdc', roughness: 0.55, metalness: 0.1, emissive: '#2a3070', emissiveIntensity: 0.45, side: THREE.DoubleSide });
      const fil = new THREE.LineBasicMaterial({ color: '#9aa8ff', transparent: true, opacity: 1 });
      const plis = [];
      const N = 12;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const pivot = new THREE.Group();
        pivot.position.copy(autour(a, Rar + 1.2, 0.05));
        pivot.lookAt(0, 0.05, 0);
        const segs = [];
        let parent = pivot;
        for (let k = 0; k < 3; k++) {
          const L = 12, w = 8.4 + k * 6.4;
          const geo = new THREE.PlaneGeometry(w, L).rotateX(-Math.PI / 2).translate(0, 0, -L / 2);
          const s = new THREE.Group();
          s.add(new THREE.Mesh(geo, papier), new THREE.LineSegments(new THREE.EdgesGeometry(geo), fil));
          if (k > 0) s.position.z = -L;
          parent.add(s); segs.push(s); parent = s;
        }
        plis.push({ segs, p: R() * 6 });
        g.add(pivot);
      }
      // Des portails qui flottent autour de l'arène.
      const portails = [];
      for (let i = 0; i < 7; i++) {
        const q = new THREE.Group();
        const r = 1.2 + R() * 1.8;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#7a8cff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        sp.scale.setScalar(r * 4.5);
        q.add(sp, new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 40), new THREE.MeshBasicMaterial({ color: '#02030a', side: THREE.DoubleSide })), new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 48), new THREE.MeshBasicMaterial({ color: '#b8c4ff', toneMapped: false })));
        q.position.copy(autour((i / 7) * Math.PI * 2 + 0.2, Rar + 3 + R() * 6, 3 + R() * 6));
        q.lookAt(0, q.position.y, 0);
        g.add(q);
        portails.push({ q, p: R() * 6, y: q.position.y, r });
      }
      // L'anneau du ciel : l'horizon qui remonte et passe au-dessus de la tête.
      const anneaux = [];
      for (const [r, ep, op] of [[150, 2.2, 0.55], [160, 0.5, 0.8]]) {
        const a = new THREE.Mesh(new THREE.TorusGeometry(r, ep, 6, 160), new THREE.MeshBasicMaterial({ color: '#8a96ff', transparent: true, opacity: op, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
        a.rotation.x = Math.PI / 2 - 0.25;
        g.add(a); anneaux.push(a);
      }
      return {
        g,
        lampes: [[V(0, 10, 0), '#9aa8ff', 22, 0], [autour(1, Rar, 3), '#ffffff', 14, 0], [autour(4, Rar, 3), '#5a6aff', 16, 0]],
        maj(t, dt, f) {
          for (const pl of plis) pl.segs.forEach((s, k) => { s.rotation.x = f * (0.1 + 0.32 * k + 0.16 * Math.sin(t * 0.45 + pl.p + k)); });
          fil.opacity = 0.5 + 0.5 * Math.sin(t * 2);
          for (const pt of portails) {
            pt.q.position.y = pt.y + Math.sin(t * 0.8 + pt.p) * 0.5;
            pt.q.children[2].rotation.z = t * 1.5;
            pt.q.scale.setScalar(Math.max(0.01, f) * (1 + Math.sin(t * 6 + pt.p) * 0.04));
            if (R() < 0.25 * f) fx.emettre({ p: pt.q.position.clone().add(V((R() - 0.5) * pt.r * 2, (R() - 0.5) * pt.r * 2, (R() - 0.5) * pt.r * 2)), v: V(0, 0.2, 0), couleur: R() < 0.5 ? '#ffffff' : '#9aa8ff', taille: 0.12, vie: 0.8, frein: 0.4 });
          }
          anneaux.forEach((a, i) => { a.rotation.z = t * (i ? -0.02 : 0.015); a.material.opacity = (i ? 0.8 : 0.55) * f; });
        },
      };
    },
    jardin() {
      // Le Jardin des Ronces : de grandes ronces qui se tordent autour de l'arène, des roses géantes, des pétales.
      const g = new THREE.Group();
      const tige = new THREE.MeshStandardMaterial({ color: '#2a4a18', roughness: 0.85, emissive: '#0a1a04', emissiveIntensity: 0.6 });
      const epineM = new THREE.MeshStandardMaterial({ color: '#5a6a30', roughness: 0.7 });
      const petale = new THREE.MeshStandardMaterial({ color: '#ff5a9a', roughness: 0.5, emissive: '#ff2a6a', emissiveIntensity: 0.45, side: THREE.DoubleSide });
      const ronces = [];
      for (let i = 0; i < 10; i++) {
        const a0 = (i / 10) * Math.PI * 2, d = Rar + 2 + (i % 3) * 2.5;
        const pts = [];
        for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(autour(a0 + u * 0.9, d + Math.sin(u * 6 + i) * 1.2, Math.sin(u * Math.PI) * (6 + (i % 4) * 2.5))); }
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.35 + (i % 2) * 0.15, 6, false), tige);
        g.add(tube);
        const courbe = new THREE.CatmullRomCurve3(pts);
        for (let k = 0; k < 14; k++) { const ep = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 4), epineM); ep.position.copy(courbe.getPoint(k / 14)); ep.rotation.set(R() * 3, R() * 3, R() * 3); g.add(ep); }
        ronces.push({ tube, p: R() * 6 });
      }
      const roses = [];
      for (let i = 0; i < 6; i++) {
        const r = new THREE.Group();
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 12, 6), tige); t.position.y = 6; r.add(t);
        const fleur = new THREE.Group(); fleur.position.y = 12.5;
        for (let c = 0; c < 3; c++) for (let k = 0; k < 6; k++) {
          const pe = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8, 0, Math.PI), petale);
          pe.scale.set(1.2 - c * 0.3, 1.6 - c * 0.35, 0.5); const a = (k / 6) * Math.PI * 2 + c * 0.5;
          pe.position.set(Math.cos(a) * (1 - c * 0.3), c * 0.4, Math.sin(a) * (1 - c * 0.3)); pe.rotation.set(-0.5 + c * 0.25, -a + Math.PI / 2, 0); fleur.add(pe);
        }
        fleur.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd0e0', toneMapped: false })));
        r.add(fleur);
        r.position.copy(autour(i * 1.05 + 0.4, Rar + 9 + (i % 2) * 6, 0));
        r.scale.setScalar(1 + (i % 3) * 0.3);
        g.add(r); roses.push({ fleur, p: R() * 6 });
      }
      return {
        g,
        lampes: [[V(0, 12, 0), '#ffb0d0', 18, 0], [autour(1, Rar, 3), '#8aff6a', 12, 0.1], [autour(4, Rar, 3), '#ff5a9a', 14, 0.15]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const rs of roses) { rs.fleur.rotation.y += dt * 0.15; rs.fleur.scale.setScalar(0.85 + 0.15 * Math.sin(t * 1.2 + rs.p)); }
          if (R() < 1.2 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 6 + R() * 6), v: V((R() - 0.5) * 0.6, -0.5, (R() - 0.5) * 0.6), couleur: R() < 0.7 ? '#ff7ab0' : '#ffd0e0', taille: 0.14, vie: 4, frein: 0.1 });
          if (o.victime && R() < 0.3 * f) fx.emettre({ p: o.victime.clone().setY(0.2).add(V((R() - 0.5) * 1.2, 0, (R() - 0.5) * 1.2)), v: V(0, 1.5, 0), couleur: '#6aa040', taille: 0.12, vie: 0.6, frein: 0.5 });
        },
      };
    },
    clepsydre() {
      // Le Sablier Renversé : des sabliers géants autour de l'arène, des rouages qui flottent, du sable qui tombe.
      const g = new THREE.Group();
      const or = new THREE.MeshStandardMaterial({ color: '#b8904a', roughness: 0.35, metalness: 0.8, emissive: '#3a2a08', emissiveIntensity: 0.5 });
      const verre = new THREE.MeshStandardMaterial({ color: '#fff6dc', roughness: 0.05, transparent: true, opacity: 0.25, emissive: '#ffd06a', emissiveIntensity: 0.15, depthWrite: false });
      const sableM = new THREE.MeshStandardMaterial({ color: '#e8c070', roughness: 1, emissive: '#5a4010', emissiveIntensity: 0.4 });
      const sabliers = [];
      for (let i = 0; i < 6; i++) {
        const h = new THREE.Group();
        for (const y of [0, 10]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 24), or); d.position.y = y; h.add(d); }
        for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 10, 6), or); const a = (k / 4) * Math.PI * 2; c.position.set(Math.cos(a) * 2.4, 5, Math.sin(a) * 2.4); h.add(c); }
        for (const k of [-1, 1]) { const cn = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.6, 24, 1, true), verre); cn.position.y = 5 + k * 2.3; cn.rotation.x = k > 0 ? Math.PI : 0; h.add(cn); }
        const haut = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 20), sableM); haut.position.y = 7; haut.rotation.x = Math.PI; h.add(haut);
        const bas = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.2, 20), sableM); bas.position.y = 1.4; h.add(bas);
        h.position.copy(autour((i / 6) * Math.PI * 2 + 0.3, Rar + 6 + (i % 2) * 4, 0));
        h.scale.setScalar(1.1 + (i % 3) * 0.25);
        g.add(h); sabliers.push({ h, haut, bas, p: R() });
      }
      const rouages = [];
      for (let i = 0; i < 8; i++) {
        const n = 10 + (i % 3) * 4;
        const r = new THREE.Mesh(new THREE.TorusGeometry(2 + (i % 3), 0.35, 6, n * 2), or);
        for (let k = 0; k < n; k++) { const dent = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.6), or); const a = (k / n) * Math.PI * 2; dent.position.set(Math.cos(a) * (2.4 + (i % 3)), Math.sin(a) * (2.4 + (i % 3)), 0); dent.rotation.z = a; r.add(dent); }
        r.position.copy(autour((i / 8) * Math.PI * 2, Rar + 16 + (i % 3) * 6, 9 + (i % 4) * 4));
        r.lookAt(0, r.position.y, 0);
        g.add(r); rouages.push({ r, v: (i % 2 ? 1 : -1) * (0.2 + (i % 3) * 0.1) });
      }
      return {
        g,
        lampes: [[V(0, 16, 0), '#ffe0a0', 26, 0], [autour(0.5, Rar, 3), '#ffc040', 14, 0.05], [autour(3.6, Rar, 3), '#ff9a3a', 12, 0.05]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const rg of rouages) rg.r.rotation.z += rg.v * dt;
          for (const sb of sabliers) { const u = (t * 0.06 + sb.p) % 1; sb.haut.scale.setScalar(Math.max(0.05, 1 - u)); sb.bas.scale.setScalar(0.2 + u); }
          if (R() < 1.5 * f) { const sb = sabliers[(R() * sabliers.length) | 0]; const p = sb.h.position.clone().setY(5 * sb.h.scale.y); fx.emettre({ p, v: V(0, -3, 0), couleur: '#ffd06a', taille: 0.1, vie: 0.5, frein: 0 }); }
          if (R() < 0.9 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.3), v: V((R() - 0.5) * 0.4, 0.05, (R() - 0.5) * 0.4), couleur: '#e8c070', taille: 0.07, vie: 2, frein: 0.4 });
          if (o.victime && R() < 0.5 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 0.6, 1.8, (R() - 0.5) * 0.6)), v: V(0, -1.2, 0), couleur: '#ffe0a0', taille: 0.07, vie: 0.9, frein: 0 });
        },
      };
    },
    meute() {
      // La Nuit de la Meute : une forêt de sapins sous la lune, des yeux qui s'allument entre les arbres.
      const g = new THREE.Group();
      const sapinM = new THREE.MeshStandardMaterial({ color: '#0e1a24', roughness: 0.9, emissive: '#0a1428', emissiveIntensity: 0.5 });
      const neige = new THREE.MeshStandardMaterial({ color: '#c8d8f0', roughness: 0.8, emissive: '#2a3a5a', emissiveIntensity: 0.4 });
      const nS = pleine ? 70 : 40;
      for (let i = 0; i < nS; i++) {
        const s = new THREE.Group();
        for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.55, 3.4, 7), sapinM); c.position.y = 2.2 + k * 1.9; s.add(c); const n = new THREE.Mesh(new THREE.ConeGeometry(1.3 - k * 0.35, 1, 7), neige); n.position.y = 3.6 + k * 1.9; s.add(n); }
        s.position.copy(autour(R() * Math.PI * 2, Rar + 4 + R() * 30, 0));
        s.scale.setScalar(1.2 + R() * 1.8);
        g.add(s);
      }
      const yeuxM = new THREE.MeshBasicMaterial({ color: '#bfe4ff', toneMapped: false, transparent: true });
      const yeux = [];
      for (let i = 0; i < 14; i++) {
        const pr = new THREE.Group();
        for (const k of [-1, 1]) { const oe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), yeuxM); oe.position.x = k * 0.22; oe.scale.y = 0.55; pr.add(oe); }
        const a = R() * Math.PI * 2;
        pr.position.copy(autour(a, Rar + 4 + R() * 10, 0.8 + R() * 0.6));
        pr.lookAt(0, pr.position.y, 0);
        g.add(pr); yeux.push({ pr, p: R() * 20, v: 0.3 + R() * 0.5 });
      }
      return {
        g,
        lampes: [[V(18, 30, -40), '#cfe6ff', 40, 0], [V(0, 6, 0), '#8ab8ff', 10, 0.1], [autour(2.5, Rar, 2), '#bfe4ff', 8, 0.2]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          // Les yeux clignent et se déplacent lentement entre les arbres.
          for (const y of yeux) { const b = Math.sin(t * y.v + y.p); y.pr.visible = b > -0.2 && (t * 3 + y.p) % 4 > 0.15; }
          if (R() < 0.8 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 8), 10 + R() * 4), v: V(0.2, -0.8, 0), couleur: '#e8f2ff', taille: 0.08, vie: 6, frein: 0 });
          if (o.victime && R() < 0.25 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 2, 0.2, (R() - 0.5) * 2)), v: V(0, 0.6, 0), couleur: '#a8d8ff', taille: 0.12, vie: 0.8, frein: 0.4 });
        },
      };
    },
    zenith() {
      // Le Zénith Sans Ombre : des colonnes blanches couronnées de disques d'or, un soleil immense au-dessus.
      const g = new THREE.Group();
      const marbre = new THREE.MeshStandardMaterial({ color: '#f4ead4', roughness: 0.4, metalness: 0.05 });
      const or = new THREE.MeshStandardMaterial({ color: '#ffd23a', roughness: 0.2, metalness: 0.8, emissive: '#ffb020', emissiveIntensity: 0.8 });
      const disques = [];
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Group(), h = 9 + (i % 3) * 3;
        const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, h, 16), marbre); fut.position.y = h / 2; c.add(fut);
        const d = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 8, 32), or); d.position.y = h + 1.6; c.add(d);
        c.position.copy(autour((i / 10) * Math.PI * 2, Rar + 5 + (i % 2) * 3, 0)); g.add(c); disques.push(d);
      }
      const soleil = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#fff2b0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
      soleil.position.set(0, 60, 0); soleil.scale.setScalar(70); g.add(soleil);
      return {
        g,
        lampes: [[V(0, 20, 0), '#fff4c8', 40, 0], [autour(0.5, Rar, 5), '#ffd23a', 14, 0], [autour(3.6, Rar, 5), '#ffd23a', 14, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const d of disques) d.lookAt(0, d.getWorldPosition(V(0, 0, 0)).y, 0);
          soleil.material.opacity = f * (0.8 + 0.2 * Math.sin(t * 2));
          if (R() < 1.2 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.2), v: V(0, 1 + R(), 0), couleur: '#fff0a0', taille: 0.1, vie: 2.5, frein: 0 });
          if (o.victime && R() < 0.4 * f) fx.emettre({ p: o.victime.clone().setY(3), v: V(0, -6, 0), couleur: '#ffe080', taille: 0.15, vie: 0.5, frein: 0 });
        },
      };
    },
    tempete() {
      // L'Œil de la Tempête : des trombes qui tournent au loin, des rochers emportés par le vent.
      const g = new THREE.Group();
      const trombeM = new THREE.MeshStandardMaterial({ color: '#9ab8c8', roughness: 1, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
      const trombes = [];
      for (let i = 0; i < 5; i++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(6, 1, 40, 20, 4, true), trombeM); tr.position.copy(autour((i / 5) * Math.PI * 2 + 0.4, Rar + 25 + (i % 2) * 15, 20)); g.add(tr); trombes.push(tr); }
      const roc = new THREE.MeshStandardMaterial({ color: '#3a4448', roughness: 1, flatShading: true });
      const rocs = [];
      for (let i = 0; i < (pleine ? 40 : 20); i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + R() * 1.2, 0), roc); rocs.push({ r, a: R() * Math.PI * 2, d: Rar + 3 + R() * 14, y: 1 + R() * 12, v: 0.4 + R() * 0.6 }); g.add(r); }
      return {
        g,
        lampes: [[V(0, 14, 0), '#c8e8ff', 20, 0], [autour(1, Rar, 6), '#9ad8ff', 14, 0.3], [autour(4, Rar, 6), '#ffffff', 10, 0.5]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const tr of trombes) tr.rotation.y += dt * 3;
          for (const k of rocs) { k.a += k.v * dt; k.r.position.copy(autour(k.a, k.d, k.y + Math.sin(t + k.d) * 0.5)); k.r.rotation.x += dt; }
          if (R() < 0.006 * f) o.flash(0.6);
          for (let n = 0; n < 2; n++) if (R() < f) { const a = R() * Math.PI * 2, d = 3 + R() * (Rar + 4); fx.emettre({ p: autour(a, d, 0.3 + R() * 3), v: V(-Math.sin(a) * 9, 0, Math.cos(a) * 9), couleur: '#dff4ff', taille: 0.06, fin: 0.02, vie: 0.6, frein: 0 }); }
        },
      };
    },
    marais() {
      // Le Marais Fiélé : des arbres morts, des racines tordues, des bulles vertes qui crèvent.
      const g = new THREE.Group();
      const bois = new THREE.MeshStandardMaterial({ color: '#2a2418', roughness: 1 });
      for (let i = 0; i < (pleine ? 26 : 14); i++) {
        const a = new THREE.Group(), h = 6 + R() * 8;
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, h, 7), bois); tr.position.y = h / 2; tr.rotation.z = (R() - 0.5) * 0.3; a.add(tr);
        for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 3, 5), bois); b.position.set(0, h * (0.5 + k * 0.15), 0); b.rotation.set(R() - 0.5, R() * 3, 0.9 + R() * 0.5); a.add(b); }
        a.position.copy(autour(R() * Math.PI * 2, Rar + 3 + R() * 25, -0.5)); g.add(a);
      }
      const flaqueM = new THREE.MeshBasicMaterial({ color: '#6aff2a', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let i = 0; i < 8; i++) { const fl = new THREE.Mesh(new THREE.CircleGeometry(1.5 + R() * 2, 20), flaqueM); fl.rotation.x = -Math.PI / 2; fl.position.copy(autour(R() * Math.PI * 2, Rar + 2 + R() * 10, 0.05)); g.add(fl); }
      return {
        g,
        lampes: [[V(0, 10, 0), '#9aff4a', 18, 0.1], [autour(1.2, Rar, 2), '#6aff2a', 12, 0.2], [autour(4.4, Rar, 2), '#c8ff6a', 10, 0.2]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 6;
          if (R() < 1.5 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 8), 0.1), v: V(0, 0.6, 0), couleur: '#8aff3a', taille: 0.18, fin: 0.3, vie: 0.8, frein: 0.5 });
          if (o.victime && R() < 0.5 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 0.8, (R() - 0.5) * 1.5, (R() - 0.5) * 0.8)), v: V(0, 0.8, 0), couleur: '#6aff1a', taille: 0.12, vie: 0.7, frein: 0.5 });
        },
      };
    },
    maree() {
      // La Marée Haute : un mur d'eau tout autour, des colonnes d'eau qui montent, des rochers.
      const g = new THREE.Group();
      const eau = new THREE.MeshStandardMaterial({ color: '#2a8ac8', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55, emissive: '#0a3a5a', emissiveIntensity: 0.5, side: THREE.DoubleSide, depthWrite: false });
      const mur = new THREE.Mesh(new THREE.CylinderGeometry(Rar + 18, Rar + 18, 30, 64, 6, true), eau); mur.position.y = 13; g.add(mur);
      const colonnes = [];
      for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, 10, 16, 1, true), eau); c.position.copy(autour((i / 8) * Math.PI * 2, Rar + 5, 5)); g.add(c); colonnes.push({ c, p: R() * 6 }); }
      const roc = new THREE.MeshStandardMaterial({ color: '#1a2a34', roughness: 0.6, flatShading: true });
      for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + R() * 2.5, 0), roc); r.position.copy(autour(R() * Math.PI * 2, Rar + 3 + R() * 10, 0)); g.add(r); }
      return {
        g,
        lampes: [[V(0, 18, 0), '#8ae0ff', 30, 0], [autour(0.5, Rar, 3), '#2a9aff', 14, 0.1], [autour(3.6, Rar, 3), '#4affe0', 12, 0.1]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 10;
          mur.rotation.y += dt * 0.05;
          for (const k of colonnes) { const h = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 1.3 + k.p)); k.c.scale.y = h; k.c.position.y = 5 * h; }
          if (R() < 1.2 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.1), v: V(0, 1.2, 0), couleur: '#bfefff', taille: 0.1, vie: 2, frein: 0.2 });
          if (o.victime && R() < 0.4 * f) fx.emettre({ p: o.victime.clone().setY(0.2), v: V((R() - 0.5) * 2, 2, (R() - 0.5) * 2), couleur: '#8ad8ff', taille: 0.14, vie: 0.5, grav: 8, frein: 0 });
        },
      };
    },
    eclipse() {
      // L'Éclipse Sans Fin : des obélisques noirs, des éclats d'ombre qui flottent vers le centre.
      const g = new THREE.Group();
      const noir = new THREE.MeshStandardMaterial({ color: '#0a0810', roughness: 0.25, metalness: 0.6 });
      const rune = new THREE.MeshBasicMaterial({ color: '#8a7aff', toneMapped: false });
      for (let i = 0; i < 12; i++) {
        const h = 8 + (i % 4) * 3;
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.0, h, 4), noir); ob.position.copy(autour((i / 12) * Math.PI * 2, Rar + 4 + (i % 2) * 4, h / 2)); g.add(ob);
        const ra = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 0.6, 0.08), rune); ra.position.copy(ob.position).add(V(0, 0, 0)); ra.position.y = h * 0.45; ra.lookAt(0, ra.position.y, 0); ra.translateZ(0.55); g.add(ra);
      }
      const eclats = [];
      for (let i = 0; i < (pleine ? 30 : 16); i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.3 + R() * 0.5, 0), noir); e.scale.y = 2; eclats.push({ e, a: R() * Math.PI * 2, d: Rar + R() * 20, y: 2 + R() * 10 }); g.add(e); }
      return {
        g,
        lampes: [[V(0, 12, 0), '#7a6aff', 22, 0], [autour(0.8, Rar, 3), '#a08aff', 10, 0.2], [autour(3.9, Rar, 3), '#5a4aff', 10, 0.2]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of eclats) { k.a += dt * 0.1; k.e.position.copy(autour(k.a, k.d, k.y + Math.sin(t + k.d) * 0.4)); k.e.rotation.y += dt; }
          if (R() < f) { const p = autour(R() * Math.PI * 2, Rar + 2, 0.5 + R() * 3); fx.emettre({ p, v: p.clone().multiplyScalar(-0.25).setY(0), couleur: '#6a5aff', taille: 0.12, vie: 3, frein: 0 }); }
        },
      };
    },
    pole() {
      // Le Pôle Magnétique : des aimants géants en fer à cheval, de la ferraille qui tourne autour.
      const g = new THREE.Group();
      const rouge = new THREE.MeshStandardMaterial({ color: '#c8281e', roughness: 0.35, metalness: 0.5 });
      const bleu = new THREE.MeshStandardMaterial({ color: '#2a5ac8', roughness: 0.35, metalness: 0.5 });
      const gris = new THREE.MeshStandardMaterial({ color: '#b8b8c0', roughness: 0.3, metalness: 0.9 });
      for (let i = 0; i < 4; i++) {
        const a = new THREE.Group();
        const arc = new THREE.Mesh(new THREE.TorusGeometry(3, 0.9, 10, 24, Math.PI), i % 2 ? bleu : rouge); arc.position.y = 9; a.add(arc);
        for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9, 1.8), i % 2 ? bleu : rouge); b.position.set(k * 3, 4.5, 0); a.add(b); const p = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.2, 1.85), gris); p.position.set(k * 3, 0.6, 0); a.add(p); }
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        a.position.copy(autour(ang, Rar + 7, 0)); a.lookAt(0, 0, 0); g.add(a);
      }
      const ferraille = [];
      for (let i = 0; i < (pleine ? 50 : 25); i++) { const m = new THREE.Mesh(R() < 0.5 ? new THREE.BoxGeometry(0.2, 0.2, 1 + R()) : new THREE.TorusGeometry(0.3, 0.08, 4, 8), gris); ferraille.push({ m, a: R() * Math.PI * 2, d: Rar + 2 + R() * 6, y: 1 + R() * 8, v: (R() < 0.5 ? 1 : -1) * (0.3 + R() * 0.5) }); g.add(m); }
      return {
        g,
        lampes: [[V(0, 12, 0), '#ff8a6a', 20, 0], [autour(Math.PI / 4, Rar, 4), '#ff4a3a', 16, 0.1], [autour(Math.PI * 1.25, Rar, 4), '#4a8aff', 16, 0.1]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of ferraille) { k.a += k.v * dt; k.m.position.copy(autour(k.a, k.d, k.y)); k.m.rotation.x += dt * 2; k.m.rotation.z += dt; }
          if (R() < 0.8 * f) { const a = R() * Math.PI * 2; fx.emettre({ p: autour(a, Rar + 1, 0.3), v: V(-Math.cos(a) * 3, 0.3, -Math.sin(a) * 3), couleur: R() < 0.5 ? '#ff6a4a' : '#6a9aff', taille: 0.08, vie: 1.5, frein: 0 }); }
          if (o.victime && R() < 0.3 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 3, 1 + R(), (R() - 0.5) * 3)), v: V(0, 0, 0), couleur: '#d0d0d8', taille: 0.1, vie: 0.4, frein: 0 });
        },
      };
    },
    reverie() {
      // Le Rêve Éveillé : des îles de nuages qui flottent, des escaliers qui ne mènent nulle part, des portes ouvertes sur le ciel.
      const g = new THREE.Group();
      const nuage = new THREE.MeshStandardMaterial({ color: '#f8ecff', roughness: 1, emissive: '#8a6ab8', emissiveIntensity: 0.3 });
      const pierre = new THREE.MeshStandardMaterial({ color: '#d8c8f0', roughness: 0.6 });
      const iles = [];
      for (let i = 0; i < 9; i++) {
        const il = new THREE.Group();
        for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.5 + R() * 1.5, 12, 8), nuage); b.position.set((R() - 0.5) * 4, (R() - 0.5), (R() - 0.5) * 3); b.scale.y = 0.6; il.add(b); }
        if (i % 3 === 0) for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.6), pierre); m.position.set(0, 1 + k * 0.4, k * 0.6); il.add(m); }
        if (i % 3 === 1) { const cadre = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 6, 4, Math.PI), pierre); cadre.position.y = 2; il.add(cadre); }
        il.position.copy(autour((i / 9) * Math.PI * 2, Rar + 6 + (i % 3) * 6, 4 + (i % 4) * 3)); g.add(il); iles.push({ il, y: il.position.y, p: R() * 6 });
      }
      return {
        g,
        lampes: [[V(0, 14, 0), '#ffc8f0', 24, 0], [autour(1, Rar, 4), '#c8a0ff', 12, 0], [autour(4, Rar, 4), '#ff9ae0', 12, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of iles) { k.il.position.y = k.y + Math.sin(t * 0.6 + k.p) * 0.8; k.il.rotation.y += dt * 0.05; }
          if (R() < 0.9 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 6), 0.5 + R() * 5), v: V((R() - 0.5), Math.sin(t * 9) * 0.6, (R() - 0.5)), couleur: R() < 0.5 ? '#ff9ae0' : '#c8a0ff', taille: 0.16, vie: 2.5, frein: 0.2 });
          if (o.victime && R() < 0.2 * f) fx.emettre({ p: o.victime.clone().setY(2.2), v: V(0, 0.4, 0), couleur: '#ffffff', taille: 0.2, vie: 1, frein: 0.5 });
        },
      };
    },
    ruche() {
      // La Ruche d'Or : des colonnes de cire hexagonales, le miel qui coule, des abeilles partout.
      const g = new THREE.Group();
      const cire = new THREE.MeshStandardMaterial({ color: '#d89a28', roughness: 0.35, emissive: '#5a3008', emissiveIntensity: 0.5 });
      const miel = new THREE.MeshStandardMaterial({ color: '#ffb020', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#ff8a00', emissiveIntensity: 0.5 });
      const gouttes = [];
      for (let i = 0; i < (pleine ? 40 : 22); i++) {
        const a = R() * Math.PI * 2, d = Rar + 2 + R() * 14, h = 3 + R() * 14;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, h, 6), cire); c.position.copy(autour(a, d, h / 2)); g.add(c);
        if (i % 3 === 0) { const gt = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), miel); gt.scale.y = 1.6; gt.position.copy(autour(a, d - 1.1, h - 0.5)); g.add(gt); gouttes.push({ gt, h, p: R() }); }
      }
      return {
        g,
        lampes: [[V(0, 12, 0), '#ffc84a', 26, 0], [autour(0.7, Rar, 3), '#ffa418', 14, 0.05], [autour(3.8, Rar, 3), '#ffd06a', 14, 0.05]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of gouttes) { const u = (t * 0.2 + k.p) % 1; k.gt.position.y = k.h - 0.5 - u * (k.h - 0.6); }
          for (let n = 0; n < 2; n++) if (R() < f) fx.emettre({ p: autour(R() * Math.PI * 2, Rar + R() * 6, 1 + R() * 5), v: V((R() - 0.5) * 4, (R() - 0.5) * 2, (R() - 0.5) * 4), couleur: '#ffc020', taille: 0.08, vie: 1, frein: 0 });
        },
      };
    },
    nuee() {
      // Le Ciel aux Corbeaux : des flèches gothiques, des arbres morts couverts de corbeaux.
      const g = new THREE.Group();
      const ardoise = new THREE.MeshStandardMaterial({ color: '#1a1620', roughness: 0.8 });
      const plume = new THREE.MeshStandardMaterial({ color: '#08060c', roughness: 0.4 });
      const oeil = new THREE.MeshBasicMaterial({ color: '#d07aff', toneMapped: false });
      for (let i = 0; i < 7; i++) {
        const t = new THREE.Group(), h = 14 + R() * 10;
        const tour = new THREE.Mesh(new THREE.BoxGeometry(3, h, 3), ardoise); tour.position.y = h / 2; t.add(tour);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8, 4), ardoise); fl.position.y = h + 4; fl.rotation.y = Math.PI / 4; t.add(fl);
        t.position.copy(autour((i / 7) * Math.PI * 2, Rar + 18 + R() * 10, 0)); g.add(t);
      }
      const corbeaux = [];
      for (let i = 0; i < (pleine ? 30 : 16); i++) {
        const c = new THREE.Group();
        c.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), plume));
        const tete = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), plume); tete.position.set(0, 0.2, 0.18); c.add(tete);
        const o1 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), oeil); o1.position.set(0.06, 0.24, 0.3); c.add(o1);
        const bec = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), plume); bec.rotation.x = Math.PI / 2; bec.position.set(0, 0.18, 0.36); c.add(bec);
        c.position.copy(autour(R() * Math.PI * 2, Rar + 1.5 + R() * 3, R() < 0.5 ? 0.4 : 2 + R() * 3)); c.lookAt(0, c.position.y, 0); g.add(c); corbeaux.push({ c, p: R() * 10 });
      }
      return {
        g,
        lampes: [[V(0, 12, 0), '#c07aff', 20, 0], [autour(1, Rar, 3), '#8a4aff', 10, 0.1], [autour(4, Rar, 3), '#e0a0ff', 8, 0.2]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of corbeaux) k.c.rotation.z = Math.sin(t * 3 + k.p) > 0.95 ? 0.3 : 0;
          if (R() < 0.6 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 9), v: V((R() - 0.5), -1, (R() - 0.5)), couleur: '#2a1a34', taille: 0.18, vie: 5, frein: 0, alpha: 0.9 });
        },
      };
    },
    origami() {
      // La Cité de Papier : des maisons pliées, des lanternes, des grues géantes qui volent en rond.
      const g = new THREE.Group();
      const papier = new THREE.MeshStandardMaterial({ color: '#f4eee0', roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
      const rouge = new THREE.MeshStandardMaterial({ color: '#c83a30', roughness: 0.7, flatShading: true });
      for (let i = 0; i < (pleine ? 24 : 14); i++) {
        const m = new THREE.Group(), l = 3 + R() * 3, h = 3 + R() * 6;
        const corps = new THREE.Mesh(new THREE.BoxGeometry(l, h, l), papier); corps.position.y = h / 2; m.add(corps);
        const toit = new THREE.Mesh(new THREE.ConeGeometry(l * 0.85, 2.5, 4), i % 3 ? papier : rouge); toit.position.y = h + 1.25; toit.rotation.y = Math.PI / 4; m.add(toit);
        m.position.copy(autour(R() * Math.PI * 2, Rar + 5 + R() * 25, 0)); m.rotation.y = R() * 3; g.add(m);
      }
      const grues = [];
      for (let i = 0; i < 5; i++) {
        const gr = new THREE.Group();
        const corps = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), papier); corps.scale.set(0.6, 0.6, 1.8); gr.add(corps);
        const ailes = [];
        for (const k of [-1, 1]) { const a = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 3), papier); a.rotation.z = k * 1.3; a.position.x = k * 1.6; gr.add(a); ailes.push(a); }
        gr.userData = { a: (i / 5) * Math.PI * 2, d: Rar + 8 + i * 2, y: 10 + i * 1.5, ailes };
        g.add(gr); grues.push(gr);
      }
      return {
        g,
        lampes: [[V(0, 12, 0), '#fff0e0', 26, 0], [autour(0.6, Rar, 3), '#ff7a5a', 12, 0.05], [autour(3.7, Rar, 3), '#ffd0a0', 12, 0.05]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const gr of grues) { const u = gr.userData; u.a += dt * 0.15; gr.position.copy(autour(u.a, u.d, u.y + Math.sin(t + u.d) * 0.6)); gr.rotation.y = -u.a; u.ailes.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (1.3 + Math.sin(t * 2.5) * 0.3); }); }
          if (R() < 0.6 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 8), v: V((R() - 0.5) * 1.5, -0.8, (R() - 0.5) * 1.5), couleur: R() < 0.8 ? '#fff8ec' : '#ff5a4a', taille: 0.14, vie: 5, frein: 0 });
        },
      };
    },
    geole() {
      // La Geôle des Chaînes : des barreaux de fer tout autour, des chaînes qui pendent de la voûte, des torches.
      const g = new THREE.Group();
      const fer = new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: 0.5, metalness: 0.8 });
      const or = new THREE.MeshStandardMaterial({ color: '#b8904a', roughness: 0.4, metalness: 0.8 });
      for (let i = 0; i < 48; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 18, 6), fer); b.position.copy(autour((i / 48) * Math.PI * 2, Rar + 3, 9)); g.add(b); }
      for (const y of [0.4, 9, 17.6]) { const c = new THREE.Mesh(new THREE.TorusGeometry(Rar + 3, 0.2, 6, 64), fer); c.rotation.x = Math.PI / 2; c.position.y = y; g.add(c); }
      const chaines = [];
      for (let i = 0; i < 10; i++) {
        const ch = new THREE.Group(), n = 10 + (i % 4) * 3;
        for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 4, 10), i % 3 ? fer : or); m.position.y = -k * 0.38; m.rotation.y = (k % 2) * Math.PI / 2; ch.add(m); }
        ch.position.copy(autour(R() * Math.PI * 2, Rar * 0.5 + R() * (Rar + 4), 20)); g.add(ch); chaines.push({ ch, p: R() * 6 });
      }
      const torches = [];
      for (let i = 0; i < 8; i++) torches.push(autour((i / 8) * Math.PI * 2 + 0.2, Rar + 2.6, 4));
      return {
        g,
        lampes: [[V(0, 10, 0), '#ffc85a', 18, 0.1], [torches[0], '#ff9a3a', 12, 0.4], [torches[4], '#ff9a3a', 12, 0.4]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of chaines) k.ch.rotation.z = Math.sin(t * 0.8 + k.p) * 0.06;
          for (const p of torches) if (R() < 0.4 * f) fx.emettre({ p: p.clone().add(V(0, (f - 1) * 8, 0)), v: V(0, 1.5, 0), couleur: '#ff8a2a', taille: 0.3, fin: 0.05, vie: 0.5 });
          if (o.victime && R() < 0.3 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 0.8, 0.3, (R() - 0.5) * 0.8)), v: V(0, 0.5, 0), couleur: '#ffc85a', taille: 0.08, vie: 0.6, frein: 0.5 });
        },
      };
    },
    sporee() {
      // La Forêt de Spores : des champignons géants aux chapeaux qui luisent, des spores dans l'air.
      const g = new THREE.Group();
      const pied = new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.8 });
      const couleurs = ['#5affb0', '#4ac8ff', '#c87aff'];
      const chapeaux = [];
      for (let i = 0; i < (pleine ? 28 : 16); i++) {
        const c = new THREE.Group(), h = 3 + R() * 10, r = 1.5 + h * 0.3;
        const coul = couleurs[i % 3];
        const p = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.15, r * 0.25, h, 10), pied); p.position.y = h / 2; c.add(p);
        const ch = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1a2a24', roughness: 0.6, emissive: coul, emissiveIntensity: 0.35 }));
        ch.scale.y = 0.45; ch.position.y = h; c.add(ch);
        const lames = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 18), new THREE.MeshBasicMaterial({ color: coul, toneMapped: false, side: THREE.DoubleSide }));
        lames.rotation.x = Math.PI / 2; lames.position.y = h - 0.02; c.add(lames);
        c.position.copy(autour(R() * Math.PI * 2, Rar + 2 + R() * 28, 0)); g.add(c); chapeaux.push({ m: ch.material, p: R() * 6 });
      }
      return {
        g,
        lampes: [[V(0, 10, 0), '#6affc0', 18, 0], [autour(1, Rar, 3), '#4ac8ff', 12, 0.1], [autour(4, Rar, 3), '#c87aff', 12, 0.1]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of chapeaux) k.m.emissiveIntensity = 0.25 + 0.2 * Math.sin(t * 1.5 + k.p);
          for (let n = 0; n < 2; n++) if (R() < f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 8), R() * 6), v: V((R() - 0.5) * 0.4, 0.2, (R() - 0.5) * 0.4), couleur: couleurs[(R() * 3) | 0], taille: 0.1, vie: 4, frein: 0.1 });
        },
      };
    },
    grandjeu() {
      // Le Grand Jeu : des cartes géantes plantées autour de la table, des dés, des piles de jetons.
      const g = new THREE.Group();
      const [c, x] = canvas(256);
      x.fillStyle = '#fff8f0'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = '#c8a050'; x.lineWidth = 8; x.strokeRect(12, 12, 232, 232);
      x.fillStyle = '#c81e3a'; x.font = 'bold 120px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♦', 128, 135);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const carteM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide });
      const cartes = [];
      for (let i = 0; i < 12; i++) { const ca = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), carteM); ca.position.copy(autour((i / 12) * Math.PI * 2, Rar + 4, 3)); ca.lookAt(0, 3, 0); ca.rotateX(-0.15); g.add(ca); cartes.push(ca); }
      const de = new THREE.MeshStandardMaterial({ color: '#f4f0e8', roughness: 0.3 });
      const des = [];
      for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), de); d.position.copy(autour(i * 1.6 + 0.4, Rar + 10, 3 + i)); g.add(d); des.push(d); }
      const jetons = ['#c81e3a', '#1e3ac8', '#1a1a1a', '#e8c040'];
      for (let i = 0; i < 10; i++) { const n = 4 + ((R() * 8) | 0); const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, n * 0.18, 18), new THREE.MeshStandardMaterial({ color: jetons[i % 4], roughness: 0.4 })); pile.position.copy(autour(R() * Math.PI * 2, Rar + 1.5 + R() * 2, n * 0.09)); g.add(pile); }
      return {
        g,
        lampes: [[V(0, 16, 0), '#ffe0b0', 32, 0], [autour(1, Rar, 3), '#ff4a8a', 10, 0], [autour(4, Rar, 3), '#ffd06a', 10, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const d of des) { d.rotation.x += dt * 0.7; d.rotation.y += dt * 0.5; }
          if (R() < 0.4 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 7), v: V((R() - 0.5), -1.2, (R() - 0.5)), couleur: R() < 0.5 ? '#ff3a6a' : '#ffd06a', taille: 0.12, vie: 4, frein: 0 });
        },
      };
    },
    limbes() {
      // Les Limbes Bleues : des piliers fantômes, des lanternes qui dérivent, des feux follets.
      const g = new THREE.Group();
      const spectre = new THREE.MeshStandardMaterial({ color: '#8ae8ff', roughness: 0.2, transparent: true, opacity: 0.25, emissive: '#2a8aa8', emissiveIntensity: 0.6, depthWrite: false });
      for (let i = 0; i < 14; i++) { const h = 6 + R() * 12; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, h, 8, 1, true), spectre); p.position.copy(autour((i / 14) * Math.PI * 2, Rar + 4 + R() * 10, h / 2)); g.add(p); }
      const lanternes = [];
      const verre = new THREE.MeshBasicMaterial({ color: '#7af4ff', toneMapped: false });
      for (let i = 0; i < 20; i++) {
        const l = new THREE.Group();
        l.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.5, 6), verre));
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#6af0ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })); halo.scale.setScalar(2.2); l.add(halo);
        l.position.copy(autour(R() * Math.PI * 2, Rar + 2 + R() * 20, 2 + R() * 10)); g.add(l); lanternes.push({ l, y: l.position.y, p: R() * 6 });
      }
      return {
        g,
        lampes: [[V(0, 10, 0), '#7af4ff', 22, 0], [autour(1, Rar, 3), '#4ac8ff', 12, 0.2], [autour(4, Rar, 3), '#bfffff', 10, 0.2]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const k of lanternes) { k.l.position.y = k.y + Math.sin(t * 0.7 + k.p) * 0.6; }
          if (R() < f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 6), 0.3 + R() * 3), v: V((R() - 0.5) * 0.5, 0.4, (R() - 0.5) * 0.5), couleur: '#8af8ff', taille: 0.18, vie: 3, frein: 0.2 });
          if (o.victime && R() < 0.4 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 0.6, (R() - 0.5) * 1.6, (R() - 0.5) * 0.6)), v: V(0, -0.5, 0), couleur: '#4ac8e8', taille: 0.1, vie: 0.8, frein: 0.4 });
        },
      };
    },
    brouillard() {
      // Le Brouillard Noir : des ruines et des cheminées, des colonnes de fumée, des braises.
      const g = new THREE.Group();
      const brique = new THREE.MeshStandardMaterial({ color: '#2a2220', roughness: 1 });
      const bouches = [];
      for (let i = 0; i < 12; i++) {
        const h = 6 + R() * 14;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, h, 8), brique); c.position.copy(autour((i / 12) * Math.PI * 2 + R() * 0.3, Rar + 6 + R() * 18, h / 2)); g.add(c);
        bouches.push(c.position.clone().setY(h));
      }
      for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2 + R() * 4, 1 + R() * 4, 0.8), brique); m.position.copy(autour(R() * Math.PI * 2, Rar + 3 + R() * 8, 0.8)); m.rotation.y = R() * 3; g.add(m); }
      return {
        g,
        lampes: [[V(0, 8, 0), '#ff8a3a', 14, 0.2], [autour(1, Rar, 1), '#ff6a1a', 12, 0.4], [autour(4, Rar, 1), '#ffa04a', 10, 0.4]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const b of bouches) if (R() < 0.5 * f) fx.emettre({ p: b.clone().add(V(0, (f - 1) * 8, 0)), v: V(0.3, 1.5, 0), couleur: '#4a4444', taille: 1.6, fin: 3, vie: 3, frein: 0.2, alpha: 0.35 });
          if (R() < f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 0.3), v: V((R() - 0.5), 1 + R(), (R() - 0.5)), couleur: '#ff8a3a', taille: 0.07, vie: 1.5, frein: 0 });
          if (R() < 0.5 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.5), v: V(0.4, 0.1, 0), couleur: '#3a3434', taille: 2.5, fin: 3.5, vie: 3, frein: 0, alpha: 0.25 });
        },
      };
    },
    concert() {
      // Le Grand Concert : des tuyaux d'orgue tout autour, des lustres, des portées de lumière qui tournent.
      const g = new THREE.Group();
      const laiton = new THREE.MeshStandardMaterial({ color: '#c8a060', roughness: 0.25, metalness: 0.9 });
      const bois = new THREE.MeshStandardMaterial({ color: '#4a1e10', roughness: 0.6 });
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2, h = 8 + Math.abs(Math.sin(i * 0.6)) * 12;
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, h, 12), laiton); t.position.copy(autour(a, Rar + 6, h / 2)); g.add(t);
      }
      const socle = new THREE.Mesh(new THREE.CylinderGeometry(Rar + 7.5, Rar + 7.5, 1.5, 48, 1, true), bois); socle.position.y = 0.75; g.add(socle);
      const lumiereM = new THREE.MeshBasicMaterial({ color: '#ffc0a0', toneMapped: false, transparent: true, opacity: 0.8 });
      const portees = [];
      for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(Rar + 1 + k * 0.4, 0.03, 4, 96), lumiereM); r.rotation.x = Math.PI / 2; r.position.y = 6 + k * 0.4; g.add(r); portees.push(r); }
      const lustre = new THREE.Group();
      for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), lumiereM); b.position.copy(autour((i / 12) * Math.PI * 2, 2.5, 0)); lustre.add(b); }
      lustre.add(new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.08, 6, 32), laiton)).rotation.x = Math.PI / 2;
      lustre.position.y = 18; g.add(lustre);
      return {
        g,
        lampes: [[V(0, 16, 0), '#ffe0c8', 28, 0], [autour(1, Rar, 4), '#ff9ad0', 12, 0], [autour(4, Rar, 4), '#9ad0ff', 12, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          portees.forEach((p, k) => { p.position.y = 6 + k * 0.4 + Math.sin(t * 2 + k * 0.6) * 0.3; });
          lustre.rotation.y += dt * 0.2;
          if (R() < 0.8 * f) { const a = R() * Math.PI * 2; fx.emettre({ p: autour(a, Rar + 1, 6 + R() * 2), v: V(-Math.sin(a) * 2, 0.3, Math.cos(a) * 2), couleur: ['#ffb0a0', '#ffd06a', '#9ad0ff'][(R() * 3) | 0], taille: 0.2, vie: 2, frein: 0 }); }
        },
      };
    },
    grandetoile() {
      // La Grande Toile : des piliers de pierre, une toile immense tendue au-dessus, des cocons qui pendent.
      const g = new THREE.Group();
      const pierre = new THREE.MeshStandardMaterial({ color: '#2a2230', roughness: 0.9 });
      const fil = new THREE.LineBasicMaterial({ color: '#e8d8ff', transparent: true, opacity: 0.7 });
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, h = 14 + R() * 6;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, h, 7), pierre); c.position.copy(autour(a, Rar + 8, h / 2)); g.add(c);
        pts.push(autour(a, Rar + 8, h - 1));
      }
      const lignes = [];
      for (const q of pts) lignes.push(V(0, 18, 0), q);
      for (let k = 1; k <= 5; k++) for (let i = 0; i < 8; i++) { const a = pts[i], b = pts[(i + 1) % 8]; const t = k / 6; lignes.push(V(0, 18, 0).lerp(a, t), V(0, 18, 0).lerp(b, t)); }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lignes), fil));
      const soie = new THREE.MeshStandardMaterial({ color: '#f4eefa', roughness: 0.6, emissive: '#5a4a7a', emissiveIntensity: 0.4 });
      const cocons = [];
      for (let i = 0; i < 10; i++) { const co = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), soie); co.scale.y = 2; co.position.copy(autour(R() * Math.PI * 2, Rar + 2 + R() * 6, 9 + R() * 5)); g.add(co); cocons.push(co); }
      return {
        g,
        lampes: [[V(0, 16, 0), '#e8d0ff', 20, 0], [autour(1, Rar, 3), '#b08aff', 12, 0.3], [autour(4, Rar, 3), '#ffd0f0', 10, 0.3]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          cocons.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.8 + i) * 0.15; });
          if (R() < 0.6 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 12), v: V(0, -2, 0), couleur: '#f4eeff', taille: 0.05, fin: 0.05, vie: 5, frein: 0 });
        },
      };
    },
    mecanique() {
      // La Grande Mécanique : des roues dentées géantes debout tout autour, qui tournent, et des pistons.
      const g = new THREE.Group();
      const cuivre = new THREE.MeshStandardMaterial({ color: '#b8864a', roughness: 0.35, metalness: 0.85 });
      const fonte = new THREE.MeshStandardMaterial({ color: '#2a221a', roughness: 0.6, metalness: 0.6 });
      const roues = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, rr = 3 + R() * 4;
        const roue = new THREE.Group();
        roue.add(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.35, 8, 32), i % 2 ? cuivre : fonte));
        for (let k = 0; k < 16; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.6), i % 2 ? cuivre : fonte); const b = (k / 16) * Math.PI * 2; d.position.set(Math.cos(b) * (rr + 0.5), Math.sin(b) * (rr + 0.5), 0); d.rotation.z = b; roue.add(d); }
        for (let k = 0; k < 3; k++) { const rayon = new THREE.Mesh(new THREE.BoxGeometry(rr * 2, 0.3, 0.3), fonte); rayon.rotation.z = (k / 3) * Math.PI; roue.add(rayon); }
        roue.position.copy(autour(a, Rar + 7 + R() * 4, rr + 0.5)); roue.lookAt(0, roue.position.y, 0);
        roue.userData.v = (i % 2 ? 1 : -1) * (0.3 + R() * 0.4);
        g.add(roue); roues.push(roue);
      }
      const pistons = [];
      for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 12), cuivre); p.position.copy(autour((i / 6) * Math.PI * 2 + 0.3, Rar + 3, 3)); g.add(p); pistons.push(p); }
      return {
        g,
        lampes: [[V(0, 14, 0), '#ffb84a', 22, 0], [autour(1, Rar, 2), '#ff7a2a', 12, 0.4], [autour(4, Rar, 2), '#ffd07a', 12, 0.4]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const r of roues) r.rotateZ(r.userData.v * dt);
          pistons.forEach((p, i) => { p.position.y = 3 + Math.max(0, Math.sin(t * 4 + i)) * 2.5; });
          if (R() < 0.5 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Rar + 3, 6), v: V((R() - 0.5) * 2, 3, (R() - 0.5) * 2), couleur: '#ffb84a', taille: 0.08, vie: 1.2, frein: 0 });
          if (R() < 0.3 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Rar + 6, 10), v: V(0, 1.5, 0), couleur: '#5a4a3a', taille: 1.4, fin: 3, vie: 3, frein: 0.2, alpha: 0.3 });
        },
      };
    },
    saline() {
      // Les Salines Blanches : des pyramides de sel, des bassins d'eau claire, des cristaux géants.
      const g = new THREE.Group();
      const sel = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#a8c8d8', emissiveIntensity: 0.25, flatShading: true });
      for (let i = 0; i < 14; i++) { const h = 3 + R() * 7; const tas = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 6), sel); tas.position.copy(autour(R() * Math.PI * 2, Rar + 6 + R() * 14, h / 2)); tas.rotation.y = R(); g.add(tas); }
      const cristaux = [];
      for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1 + R() * 1.5), sel); c.scale.y = 2.5; c.position.copy(autour((i / 10) * Math.PI * 2, Rar + 3 + R() * 2, 2.5)); c.rotation.set(R() * 0.4, R() * 3, R() * 0.4); g.add(c); cristaux.push(c); }
      const eau = new THREE.MeshStandardMaterial({ color: '#7ad8ff', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.7 });
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CircleGeometry(2 + R() * 2, 6), eau); b.rotation.x = -Math.PI / 2; b.position.copy(autour(R() * Math.PI * 2, Rar + 10 + R() * 8, 0.05)); g.add(b); }
      return {
        g,
        lampes: [[V(0, 18, 0), '#ffffff', 26, 0], [autour(1, Rar, 3), '#bfe8ff', 12, 0], [autour(4, Rar, 3), '#ffffff', 12, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          cristaux.forEach((c, i) => { c.position.y = 2.5 + Math.sin(t + i) * 0.2; });
          if (R() < f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 6), 0.2 + R() * 4), v: V(0.6, 0.2, 0), couleur: '#ffffff', taille: 0.06, vie: 2, frein: 0 });
        },
      };
    },
    creuset() {
      // Le Creuset d'Argent : des alambics et des cornues géants, des gouttes d'argent qui flottent.
      const g = new THREE.Group();
      const verre = new THREE.MeshStandardMaterial({ color: '#c8e0ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 });
      const argent = new THREE.MeshStandardMaterial({ color: '#e8eef8', metalness: 1, roughness: 0.05 });
      const laiton = new THREE.MeshStandardMaterial({ color: '#a8884a', roughness: 0.3, metalness: 0.9 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2, o2 = autour(a, Rar + 8, 0), h = 2.5 + R() * 2;
        const boule = new THREE.Mesh(new THREE.SphereGeometry(h, 16, 12), verre); boule.position.copy(o2).setY(h + 1); g.add(boule);
        const metal = new THREE.Mesh(new THREE.SphereGeometry(h * 0.8, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), argent); metal.position.copy(boule.position); g.add(metal);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 6, 8), verre); col.position.copy(o2).setY(h * 2 + 3.5); col.rotation.z = 0.4; g.add(col);
        const pied = new THREE.Mesh(new THREE.TorusGeometry(h * 0.7, 0.2, 6, 20), laiton); pied.rotation.x = Math.PI / 2; pied.position.copy(o2).setY(1); g.add(pied);
      }
      const gouttes = [];
      for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2 + R() * 0.5, 12, 8), argent); b.position.copy(autour(R() * Math.PI * 2, Rar + 1 + R() * 6, 2 + R() * 8)); b.userData.y = b.position.y; g.add(b); gouttes.push(b); }
      return {
        g,
        lampes: [[V(0, 16, 0), '#d8e8ff', 24, 0], [autour(1, Rar, 3), '#8ab8ff', 12, 0.3], [autour(4, Rar, 3), '#ffffff', 12, 0.3]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          gouttes.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 1.3 + i) * 0.6; });
          if (R() < 0.6 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * Rar, 0.2), v: V(0, 1.5 + R(), 0), couleur: '#e8f0ff', taille: 0.08, vie: 1, frein: 0 });
        },
      };
    },
    tableau() {
      // Le Grand Tableau : des tableaux noirs géants en cercle, des dessins de craie qui flottent et tournent, des bâtons de craie plantés.
      const g = new THREE.Group();
      const ardoise = new THREE.MeshStandardMaterial({ color: '#16241e', roughness: 0.95 });
      const cadre = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.8 });
      const craie = new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 1, emissive: '#bfe6ff', emissiveIntensity: 0.25 });
      const trait = new THREE.MeshBasicMaterial({ color: '#eef6ff', transparent: true, opacity: 0.85, toneMapped: false });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.2, l = 9 + R() * 4, h = 6 + R() * 3;
        const p = new THREE.Group();
        const fond = new THREE.Mesh(new THREE.BoxGeometry(l, h, 0.3), ardoise); fond.position.y = h / 2 + 2;
        const bord = new THREE.Mesh(new THREE.BoxGeometry(l + 0.8, h + 0.8, 0.2), cadre); bord.position.set(0, h / 2 + 2, -0.15);
        p.add(fond, bord);
        // Des dessins à la craie sur le tableau : un cercle, un triangle, des traits.
        const c1 = new THREE.Mesh(new THREE.TorusGeometry(h * 0.28, 0.06, 4, 40), trait); c1.position.set(-l * 0.2, h / 2 + 2, 0.2); p.add(c1);
        const tri = new THREE.Mesh(new THREE.TorusGeometry(h * 0.22, 0.06, 3, 3), trait); tri.position.set(l * 0.22, h / 2 + 2, 0.2); p.add(tri);
        for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(l * (0.2 + R() * 0.3), 0.08, 0.05), trait); s.position.set((R() - 0.5) * l * 0.6, 2.6 + k * 0.5, 0.2); s.rotation.z = (R() - 0.5) * 0.3; p.add(s); }
        p.position.copy(autour(a, Rar + 10 + R() * 4, 0)); p.lookAt(0, h / 2 + 2, 0);
        g.add(p);
      }
      // De grands dessins qui flottent au-dessus de l'arène et tournent.
      const flottants = [];
      for (let i = 0; i < 5; i++) {
        const t = new THREE.Mesh(new THREE.TorusGeometry(3 + i * 1.6, 0.07, 4, i % 2 ? 6 : 64), trait);
        t.position.y = 10 + i * 2.2; t.rotation.x = Math.PI / 2 + (R() - 0.5) * 0.3; g.add(t); flottants.push(t);
      }
      // Des bâtons de craie géants plantés de travers.
      for (let i = 0; i < 6; i++) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 7 + R() * 4, 10), craie);
        b.position.copy(autour(R() * Math.PI * 2, Rar + 4 + R() * 3, 2.5)); b.rotation.set((R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.8); g.add(b);
      }
      return {
        g,
        lampes: [[V(0, 18, 0), '#e8f4ff', 26, 0], [autour(1, Rar, 4), '#bfe6ff', 12, 0], [autour(4, Rar, 4), '#ffffff', 12, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          flottants.forEach((r, k) => { r.rotation.z += dt * (k % 2 ? -0.15 : 0.2); });
          if (R() < 0.9 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 8 + R() * 6), v: V((R() - 0.5) * 0.4, -0.6, (R() - 0.5) * 0.4), couleur: '#f4f8ff', taille: 0.14, fin: 0, vie: 3, frein: 0 });
        },
      };
    },
    blanc() {
      // Le Monde Blanc : rien autour.
      // Quelques fragments d'arènes passées qui flottent et s'effacent.
      const g = new THREE.Group();
      const noir = new THREE.MeshBasicMaterial({ color: '#000000' });
      const blancM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
      const morceaux = [];
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(i % 3 ? new THREE.BoxGeometry(1 + R() * 3, 0.4 + R() * 2, 1 + R() * 3) : new THREE.CylinderGeometry(0.4, 0.5, 3 + R() * 5, 6), i % 4 ? blancM : noir);
        m.position.copy(autour(R() * Math.PI * 2, Rar + 6 + R() * 20, 1 + R() * 14)); m.rotation.set(R(), R(), R());
        m.userData.v = V((R() - 0.5) * 0.3, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3);
        g.add(m); morceaux.push(m);
      }
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(10, 0.25, 8, 64), noir); anneau.position.y = 24; anneau.rotation.x = Math.PI / 2; g.add(anneau);
      return {
        g,
        lampes: [[V(0, 20, 0), '#ffffff', 30, 0], [autour(1, Rar, 3), '#ffffff', 10, 0], [autour(4, Rar, 3), '#f0f0ff', 10, 0]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 8;
          for (const m of morceaux) { m.rotation.x += m.userData.v.x * dt; m.rotation.y += m.userData.v.y * dt; m.position.y += Math.sin(t + m.position.x) * 0.002; }
          anneau.scale.setScalar(1 + Math.sin(t * 0.5) * 0.05);
          if (R() < 0.8 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 6), 0.3 + R() * 6), v: V(0, 0.6, 0), couleur: '#000000', taille: 0.12, fin: 0, vie: 2.5, frein: 0 });
        },
      };
    },
    page() {
      // La Page Arrachée (Nihil éveillé) : l'envers du Monde Blanc. Un trou noir au zénith, cerclé de violet pâle ;
      // des pages arrachées qui tombent vers le haut, des morceaux du monde qui s'en vont avec elles.
      const g = new THREE.Group();
      const papier = new THREE.MeshStandardMaterial({ color: '#f4f4f6', roughness: 1, side: THREE.DoubleSide, emissive: '#303040', emissiveIntensity: 0.2 });
      const encre = new THREE.MeshBasicMaterial({ color: '#111114', side: THREE.DoubleSide });
      const noir = new THREE.MeshBasicMaterial({ color: '#000000' });
      const bord = new THREE.MeshBasicMaterial({ color: '#b8b8ff', toneMapped: false });
      const pages = [];
      for (let i = 0; i < 44; i++) {
        const p = new THREE.Group();
        const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.8), papier); p.add(f);
        for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * (0.5 + R() * 0.5), 0.06), encre); l.position.set(-0.1, 0.55 - k * 0.3, 0.01); p.add(l); }
        p.position.copy(autour(R() * Math.PI * 2, Rar + 2 + R() * 22, -2 + R() * 32));
        p.rotation.set(R() * 6, R() * 6, R() * 6);
        p.scale.setScalar(0.8 + R() * 1.6);
        p.userData = { v: 1 + R() * 2.2, rot: V((R() - 0.5) * 1.4, (R() - 0.5) * 1.4, (R() - 0.5) * 1.4) };
        g.add(p); pages.push(p);
      }
      // Des morceaux d'arènes passées, arrachés eux aussi.
      const blocs = [];
      for (let i = 0; i < 12; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1 + R() * 3, 0.4 + R() * 1.5, 1 + R() * 3), i % 3 ? papier : noir);
        b.position.copy(autour(R() * Math.PI * 2, Rar + 8 + R() * 16, R() * 26)); b.rotation.set(R(), R(), R());
        b.userData.v = 0.4 + R() * 0.8; g.add(b); blocs.push(b);
      }
      // Le trou au zénith : un disque noir, son bord, sa lueur.
      const trou = new THREE.Mesh(new THREE.CircleGeometry(10, 64), noir); trou.position.y = 34; trou.rotation.x = Math.PI / 2; g.add(trou);
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.35, 8, 80), bord); anneau.position.y = 34; anneau.rotation.x = Math.PI / 2; g.add(anneau);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#9a9aff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      halo.position.y = 34; halo.scale.setScalar(26); halo.material.opacity = 0.35; g.add(halo);
      // Des fêlures noires dressées autour de l'arène, comme des déchirures.
      for (let i = 0; i < 9; i++) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + R() * 0.6, 10 + R() * 12), encre);
        d.position.copy(autour((i / 9) * Math.PI * 2 + R() * 0.3, Rar + 5 + R() * 4, 6 + R() * 4)); d.lookAt(0, d.position.y, 0); d.rotation.z = (R() - 0.5) * 0.5; g.add(d);
      }
      return {
        g,
        lampes: [[V(0, 26, 0), '#8a8aff', 14, 0.3], [autour(1, Rar, 3), '#d0d0ff', 6, 0], [autour(4, Rar, 3), '#a0a0c0', 6, 0]],
        maj(t, dt, f) {
          g.position.y = (f - 1) * 8;
          for (const p of pages) {
            p.position.y += p.userData.v * dt; p.rotation.x += p.userData.rot.x * dt; p.rotation.y += p.userData.rot.y * dt; p.rotation.z += p.userData.rot.z * dt;
            if (p.position.y > 33) { p.position.copy(autour(R() * Math.PI * 2, Rar + 2 + R() * 22, -2)); }
          }
          for (const b of blocs) { b.position.y += b.userData.v * dt; b.rotation.y += dt * 0.2; if (b.position.y > 32) b.position.y = -3; }
          anneau.scale.setScalar(1 + Math.sin(t * 0.8) * 0.04); halo.material.opacity = 0.3 + Math.sin(t * 2) * 0.1;
          if (R() < 1.1 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 0.2 + R() * 3), v: V((R() - 0.5) * 0.3, 1.5 + R() * 1.5, (R() - 0.5) * 0.3), couleur: R() < 0.7 ? '#000000' : '#9a9aff', taille: 0.13, fin: 0, vie: 3, frein: 0 });
        },
      };
    },
    vivant() {
      // Le Tableau Vivant (Côme éveillé) : les dessins de craie sortent de l'ardoise et vivent. Des grues qui volent,
      // des loups de craie qui courent autour de l'arène, des étoiles, et cinq anneaux aux couleurs des cinq villes.
      const g = new THREE.Group();
      const COUL = ['#c4c8d0', '#5ab0ff', '#eaf8ff', '#dfe6f0', '#ffd34a'];   // gris, bleu, transparent, argenté, doré
      const mats = COUL.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
      const ardoise = new THREE.MeshStandardMaterial({ color: '#16241e', roughness: 0.95 });
      const cadre = new THREE.MeshStandardMaterial({ color: '#7a5a2a', roughness: 0.6, metalness: 0.3, emissive: '#3a2a08', emissiveIntensity: 0.5 });
      const haut = V(0, 1, 0);
      /** Un trait de craie (un bâton fin) de a à b. */
      const trait = (a, b, mat, ep = 0.07) => {
        const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(ep, ep, d.length(), 5), mat);
        m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(haut, d.normalize()); return m;
      };
      const dessin = (segs, mat, ep) => { const d = new THREE.Group(); for (const [a, b] of segs) d.add(trait(V(...a), V(...b), mat, ep)); return d; };
      // Les tableaux noirs, vides : leurs dessins en sont sortis (il ne reste que des cadres dorés).
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.2, l = 9 + R() * 4, h = 6 + R() * 3, p = new THREE.Group();
        const fond = new THREE.Mesh(new THREE.BoxGeometry(l, h, 0.3), ardoise); fond.position.y = h / 2 + 2;
        const bordT = new THREE.Mesh(new THREE.BoxGeometry(l + 0.8, h + 0.8, 0.2), cadre); bordT.position.set(0, h / 2 + 2, -0.15);
        p.add(fond, bordT); p.position.copy(autour(a, Rar + 10 + R() * 4, 0)); p.lookAt(0, h / 2 + 2, 0); g.add(p);
      }
      // Les grues de craie : un corps, deux ailes qui battent.
      const grues = [];
      for (let i = 0; i < 12; i++) {
        const o = new THREE.Group(), mat = mats[i % 5];
        o.add(dessin([[[-0.9, 0, 0], [0.9, 0, 0]], [[0.9, 0, 0], [1.2, 0.35, 0]]], mat, 0.06));
        const ailes = [-1, 1].map((s) => { const a = dessin([[[0, 0, 0], [0.2, 0.1, s * 1.3]], [[0.2, 0.1, s * 1.3], [-0.5, 0, s * 0.4]]], mat, 0.05); o.add(a); return a; });
        o.userData = { r: Rar + 1 + R() * 14, h: 6 + R() * 14, v: (0.25 + R() * 0.3) * (i % 2 ? 1 : -1), a: R() * 6, ailes };
        o.scale.setScalar(1 + R() * 0.8); g.add(o); grues.push(o);
      }
      // Les loups de craie : un dos, une tête, une queue, quatre pattes qui courent.
      const loups = [];
      for (let i = 0; i < 4; i++) {
        const o = new THREE.Group(), mat = mats[(i * 2) % 5];
        o.add(dessin([[[-1, 1.2, 0], [1, 1.3, 0]], [[1, 1.3, 0], [1.6, 1.8, 0]], [[1.6, 1.8, 0], [2.1, 1.5, 0]], [[2.1, 1.5, 0], [1.4, 1.35, 0]], [[1.6, 1.8, 0], [1.5, 2.2, 0]], [[-1, 1.2, 0], [-1.8, 1.7, 0]]], mat, 0.08));
        const pattes = [[-0.8, 0.1], [-0.6, -0.1], [0.8, 0.1], [0.6, -0.1]].map(([x, z]) => { const p = dessin([[[0, 0, 0], [0, -1.2, 0]]], mat, 0.07); p.position.set(x, 1.25, z); o.add(p); return p; });
        o.userData = { a: (i / 4) * Math.PI * 2, r: Rar + 3 + (i % 2) * 2, v: 0.35 + R() * 0.1, pattes };
        g.add(o); loups.push(o);
      }
      // Les étoiles d'Isaure, dorées, et les cinq anneaux des cinq villes.
      const etoiles = [];
      for (let i = 0; i < 18; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.35 + R() * 0.3), mats[4]); e.position.copy(autour(R() * Math.PI * 2, R() * (Rar + 12), 8 + R() * 16)); g.add(e); etoiles.push(e); }
      const anneaux = COUL.map((c, k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(4 + k * 1.8, 0.09, 5, 72), mats[k]); t.position.y = 12 + k * 2.2; t.rotation.x = Math.PI / 2 + (R() - 0.5) * 0.3; g.add(t); return t; });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ffd34a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      halo.position.y = 26; halo.scale.setScalar(30); g.add(halo);
      return {
        g,
        lampes: [[V(0, 18, 0), '#ffe08a', 28, 0], [autour(1, Rar, 4), '#5ab0ff', 14, 0], [autour(4, Rar, 4), '#ffffff', 14, 0]],
        maj(t, dt, f) {
          g.position.y = (f - 1) * 8;
          for (const o of grues) {
            const u = o.userData; u.a += u.v * dt;
            o.position.copy(autour(u.a, u.r, u.h + Math.sin(t + u.r) * 0.8)); o.rotation.y = -u.a - (u.v > 0 ? Math.PI / 2 : -Math.PI / 2);
            u.ailes.forEach((a, s) => { a.rotation.x = (s ? -1 : 1) * Math.sin(t * 7 + u.r) * 0.6; });
          }
          for (const o of loups) {
            const u = o.userData; u.a += u.v * dt;
            o.position.copy(autour(u.a, u.r, Math.abs(Math.sin(t * 8 + u.a * 9)) * 0.25)); o.rotation.y = -u.a - Math.PI / 2;
            u.pattes.forEach((p, k) => { p.rotation.z = Math.sin(t * 9 + k * Math.PI / 2 + (k > 1 ? Math.PI : 0)) * 0.5; });
          }
          etoiles.forEach((e, k) => { e.rotation.y += dt * 1.5; e.position.y += Math.sin(t * 2 + k) * 0.01; });
          anneaux.forEach((r, k) => { r.rotation.z += dt * (k % 2 ? -0.18 : 0.22); });
          halo.material.opacity = 0.5 + Math.sin(t * 1.5) * 0.15;
          if (R() < 1.3 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 4), 9 + R() * 6), v: V((R() - 0.5) * 0.4, -0.7, (R() - 0.5) * 0.4), couleur: COUL[(R() * 5) | 0], taille: 0.15, fin: 0, vie: 3, frein: 0 });
        },
      };
    },
    atelier() {
      // L'Atelier des Formes : un atelier géant, des statues inachevées qui tournent la tête.
      const g = new THREE.Group();
      const glaise = new THREE.MeshStandardMaterial({ color: '#b88a66', roughness: 0.9, emissive: '#3a2010', emissiveIntensity: 0.5 });
      const seche = new THREE.MeshStandardMaterial({ color: '#d8c4a8', roughness: 1, emissive: '#3a2a18', emissiveIntensity: 0.4 });
      const bois = new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.8 });
      const yeux = new THREE.MeshBasicMaterial({ color: '#ffb37a', toneMapped: false });
      const statues = [];
      const tetes = [];
      const N = 9;
      for (let i = 0; i < N; i++) {
        const s = new THREE.Group();
        // Le bloc brut, taillé à grands coups, d'où sort un corps à moitié modelé.
        const bloc = new THREE.Mesh(bosseler(new THREE.BoxGeometry(1.6, 1.6, 1.3, 3, 3, 3), 0.25), seche); bloc.position.y = 0.8;
        const corps = new THREE.Mesh(bosseler(new THREE.CapsuleGeometry(0.42, 0.9, 4, 10), 0.08), glaise); corps.position.y = 2.15; corps.scale.set(1.15, 1, 0.75);
        const bras = new THREE.Mesh(bosseler(new THREE.CapsuleGeometry(0.13, 0.8, 3, 8), 0.05), glaise); bras.position.set(0.55, 2.2, 0.1); bras.rotation.z = 0.35 + R() * 0.4;
        s.add(bloc, corps, bras);
        const cou = new THREE.Group(); cou.position.y = 2.95;
        const tete = new THREE.Mesh(bosseler(new THREE.SphereGeometry(0.3, 12, 10), 0.06), glaise); tete.scale.set(0.9, 1.1, 0.95); tete.position.y = 0.25;
        cou.add(tete);
        for (const k of [-1, 1]) { const oe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), yeux); oe.position.set(k * 0.1, 0.3, 0.25); cou.add(oe); }
        s.add(cou);
        const a = (i / N) * Math.PI * 2 + 0.15;
        s.position.copy(autour(a, Rar + 3 + (i % 3) * 3, 0));
        s.lookAt(0, 0, 0);
        s.scale.setScalar(2.6 + (i % 3) * 0.6);
        g.add(s);
        statues.push({ s, cou, p: R() * 6 });
      }
      // Trois têtes colossales au loin, à peine sorties de la glaise.
      for (let i = 0; i < 3; i++) {
        const h = new THREE.Group();
        const crane = new THREE.Mesh(bosseler(new THREE.SphereGeometry(1, 18, 14), 0.12), glaise); crane.scale.set(0.85, 1.1, 0.9);
        h.add(crane);
        for (const k of [-1, 1]) { const oe = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), yeux); oe.position.set(k * 0.3, 0.12, 0.8); h.add(oe); }
        const nez = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 5), glaise); nez.rotation.x = Math.PI / 2; nez.position.set(0, -0.05, 0.92); h.add(nez);
        const a = i * 2.1 + 1;
        h.position.copy(autour(a, 50 + i * 8, 4));
        h.scale.setScalar(9 + i * 2);
        h.lookAt(0, 4, 0);
        g.add(h);
        tetes.push({ h, a });
      }
      // La charpente de l'atelier, au-dessus, et ses lampes qui pendent.
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 110), bois);
        p.position.y = 24; p.rotation.y = (i / 6) * Math.PI;
        g.add(p);
      }
      const lampesPendues = [];
      for (let i = 0; i < 5; i++) {
        const l = new THREE.Group();
        const corde = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 10, 4), bois); corde.position.y = 5; l.add(corde);
        const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe0b0', toneMapped: false })); l.add(ampoule);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: LUEUR, color: '#ffb37a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.scale.setScalar(4); l.add(sp);
        l.position.copy(autour((i / 5) * Math.PI * 2 + 0.6, Rar + 1 + (i % 2) * 4, 14));
        g.add(l); lampesPendues.push({ l, p: R() * 6 });
      }
      const loc = new THREE.Vector3();
      return {
        g,
        lampes: [[V(0, 14, 0), '#ffd0a0', 24, 0], [autour(0.8, Rar, 4), '#ffb37a', 16, 0.15], [autour(3.9, Rar, 4), '#ff8a4a', 14, 0.15]],
        maj(t, dt, f, o) {
          g.position.y = (f - 1) * 5;
          // Les statues tournent la tête vers celui qui est pris dans l'Atelier.
          for (const st of statues) {
            let cible = Math.sin(t * 0.3 + st.p) * 0.6;
            if (o.victime) { loc.copy(o.victime); st.s.worldToLocal(loc); cible = Math.max(-1.3, Math.min(1.3, Math.atan2(loc.x, loc.z))); }
            st.cou.rotation.y += (cible - st.cou.rotation.y) * Math.min(1, dt * 2.5);
          }
          for (const lp of lampesPendues) lp.l.rotation.z = Math.sin(t * 0.9 + lp.p) * 0.05;
          // De la poussière de glaise dans la lumière.
          if (R() < 0.7 * f) fx.emettre({ p: autour(R() * Math.PI * 2, Math.sqrt(R()) * (Rar + 6), 0.5 + R() * 6), v: V((R() - 0.5) * 0.3, 0.15, (R() - 0.5) * 0.3), couleur: R() < 0.5 ? '#d8b890' : '#ffcf9a', taille: 0.08, vie: 2.5, frein: 0.2 });
          // Celui qui est pris se couvre peu à peu de glaise.
          if (o.victime && R() < 0.6 * f) fx.emettre({ p: o.victime.clone().add(V((R() - 0.5) * 0.8, (R() - 0.5) * 1.6, (R() - 0.5) * 0.8)), v: V(0, -0.8, 0), couleur: R() < 0.5 ? '#8a6a4a' : '#b8946a', taille: 0.12, vie: 0.7, frein: 0.3 });
        },
      };
    },
  };

  let affiche = null;
  return {
    /** k : le Territoire (ou null) ; f : 0 → 1 ; o : { brume (couleur), flash(v), eclat }. */
    maj(k, f, temps, dt, o) {
      const visible = !!k && f > 0.01;
      sol.visible = monde.visible = ciel.visible = visible;
      if (affiche && affiche !== k) monde3d[affiche].g.visible = false;
      if (!visible) {
        if (affiche) monde3d[affiche].g.visible = false;
        affiche = null;
        for (const l of lampes) l.intensity = 0;
        return;
      }
      if (!monde3d[k] && construire[k]) { monde3d[k] = construire[k](); scene.add(monde3d[k].g); }
      const W = monde3d[k];
      affiche = k;
      W.g.visible = true;
      uSol.temps.value = temps;
      uSol.force.value = f;
      uSol.mode.value = MODES[k] ?? 0;
      uSol.brume.value.copy(o.brume);
      uCiel.eclat.value = o.eclat || 0;
      W.lampes.forEach(([p, coul, force, vacille], i) => {
        const l = lampes[i];
        l.position.copy(p); l.color.set(coul);
        l.intensity = force * f * (1 - vacille * 0.5 + vacille * 0.5 * Math.sin(temps * 11 + i * 3) * Math.sin(temps * 7.3 + i));
      });
      W.maj(temps, dt, f, o);
    },
  };
}

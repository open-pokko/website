// La peau d'un Pok : un vinyle doux qui laisse un peu passer la lumière, et un visage dessiné par le shader.
// Les yeux sont des creux d'encre, comme dans l'app, mais bombés : ils accrochent la lumière.
import { Color, MeshPhysicalMaterial, Vector2, Vector3, Vector4, type IUniform } from "three";

// Chaque œil : décalage, demi-largeur, demi-hauteur, arrondi (0 : ovale, sinon rectangle arrondi).
type Eye = [x: number, rx: number, ry: number, box: number];
const EYES: Record<string, [Eye, Eye | null]> = {
  capsules: [[-3.6, 1.8, 2.7, 0], [3.6, 1.8, 2.7, 0]],
  dots: [[-3.6, 1.75, 1.75, 0], [3.6, 1.75, 1.75, 0]],
  round: [[-4, 2.4, 2.4, 0], [4, 2.4, 2.4, 0]],
  sleepy: [[-3.6, 1.9, 1.05, 0], [3.6, 1.9, 1.05, 0]],
  visor: [[0, 5.6, 1.3, 1.3], null],
  pixel: [[-3.6, 1.4, 1.6, 0.5], [3.6, 1.4, 1.6, 0.5]],
  cyclops: [[0, 2.6, 2.8, 0], null],
  wink: [[-3.6, 1.8, 2.7, 0], [3.6, 2.45, 0.75, 0.75]],
};
const MOUTHS = ["none", "smile", "grin", "flat", "o", "cat", "smirk"];

const FACE = /* glsl */ `
varying vec3 vBody; uniform mat3 normalMatrix;
uniform vec2 uOrigin, uGaze; uniform float uTurn, uOpen, uHappy, uTalk, uGlow; uniform int uMouth;
uniform vec4 uEyeA, uEyeB; uniform vec3 uSpark;
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// Une courbe : assez de petits segments pour qu'on n'en voie aucun.
float sdCurve(vec2 p, vec2 a, vec2 b, vec2 c) {
  float d = 1e3; vec2 q = a;
  for (int i = 1; i <= 8; i++) { float t = float(i) / 8.; vec2 r = mix(mix(a, b, t), mix(b, c, t), t); d = min(d, sdSeg(p, q, r)); q = r; }
  return d;
}
float sdOval(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.) * k / max(length(p / (r * r)), 1e-4); }
float sdEye(vec2 p, vec4 eye, out vec2 dome) {
  p.x -= eye.x;
  vec2 r = vec2(eye.y, max(eye.z * uOpen, .5));
  dome = p / r;
  float d;
  if (eye.w > 0.) { float k = min(eye.w, r.y); vec2 q = abs(p) - r + k; d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - k; }
  else d = sdOval(p, r);
  float shut = sdCurve(p, vec2(-1.8, .9), vec2(0., -1.7), vec2(1.8, .9)) - .75;
  return mix(d, shut, uHappy);
}
// Le creux du visage au point p du dessin : distance au bord (négative dedans), et la pente de son bombé.
float face(vec2 p, out vec2 dome) {
  dome = vec2(0.);
  vec2 d1, d2;
  float d = sdEye(p, uEyeA, d1); dome = d1;
  if (uEyeB.y > 0.) { float e = sdEye(p, uEyeB, d2); if (e < d) { d = e; dome = d2; } }
  float m = 1e3;
  if (uMouth == 1) m = sdCurve(p, vec2(-1.6, 4.4), vec2(0., 5.9), vec2(1.6, 4.4)) - .6;
  else if (uMouth == 2) m = max(sdOval(p - vec2(0., 4.), vec2(2., 2.4)), 4. - p.y) - .12;
  else if (uMouth == 3) m = sdSeg(p, vec2(-1.2, 5.), vec2(1.2, 5.)) - .6;
  else if (uMouth == 4) m = sdOval(p - vec2(0., 5.2), vec2(1., 1.2));
  else if (uMouth == 5) m = min(sdCurve(p, vec2(-2., 4.4), vec2(-1., 5.4), vec2(0., 4.4)), sdCurve(p, vec2(0., 4.4), vec2(1., 5.4), vec2(2., 4.4))) - .6;
  else if (uMouth == 6) m = sdCurve(p, vec2(-1.4, 5.2), vec2(.4, 5.6), vec2(1.6, 4.)) - .6;
  if (uTalk > .02) m = mix(min(m, 2.), sdOval(p - vec2(0., 5.4), vec2(1.15 + .25 * uTalk, .35 + 1.25 * uTalk)), min(1., uTalk * 4.));
  if (m < d) { d = m; dome = vec2(0.); }
  return d;
}
`;

export type Skin = MeshPhysicalMaterial & { face: Record<string, IUniform> };

export function skin(withFace = true): Skin {
  const material = new MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.28, clearcoatRoughness: 0.38, sheen: 0.35, sheenRoughness: 0.55, envMapIntensity: 1 }) as Skin;
  material.face = {
    uOrigin: { value: new Vector2(20, 36) }, uGaze: { value: new Vector2(24, 20) }, uTurn: { value: 1 }, uOpen: { value: 1 }, uHappy: { value: 0 }, uTalk: { value: 0 },
    uMouth: { value: 0 }, uEyeA: { value: new Vector4() }, uEyeB: { value: new Vector4() }, uSpark: { value: new Vector3() }, uGlow: { value: 1 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, material.face);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBody;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBody = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${withFace ? FACE : "uniform vec3 uSpark; uniform float uGlow;"}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 flesh = diffuseColor.rgb;
        float ink = 0.; vec2 dome = vec2(0.);
        ${withFace ? `if (vBody.z > 0.) {
          vec2 p = vec2(vBody.x, -vBody.y) * 40. + uOrigin - uGaze;
          float a = radians(8.) * uTurn, ca = cos(a), sa = sin(a);
          p = mat2(ca, sa, -sa, ca) * p;
          float d = face(p, dome);
          float soft = max(fwidth(d), .02);
          ink = 1. - smoothstep(-soft, soft, d);
          // Le bord du creux prend un peu d'ombre.
          diffuseColor.rgb *= 1. - .32 * (1. - smoothstep(0., .9, d)) * (1. - ink);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0052, .0052, .0062), ink);` : ""}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, ink);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${withFace ? "normal = normalize(normal + ink * .55 * (normalMatrix * vec3(dome.x, -dome.y, 0.)));" : ""}`)
      .replace("#include <clearcoat_normal_fragment_begin>", "#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = mix(clearcoatNormal, normal, ink);\n#endif")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          // La lumière traverse un peu la matière : les bords et le côté à l'ombre gardent la couleur du Pok.
          vec3 toEye = normalize(vViewPosition), toSpark = uSpark + vViewPosition;
          float far = length(toSpark); toSpark /= far;
          float edge = pow(1. - saturate(dot(normal, toEye)), 2.6);
          float wrap = saturate((dot(normal, toSpark) + .75) / 1.75);
          totalEmissiveRadiance += flesh * (1. - ink) * uGlow * (.05 + .30 * edge * (.35 + wrap) + .16 * wrap * wrap * 9. / (6. + far * far));
        }`);
  };
  material.customProgramCacheKey = () => (withFace ? "pok-face" : "pok-skin");
  return material;
}

export function wear(material: Skin, look: { color: string; eyes?: string; mouth?: string }, origin?: [number, number]) {
  material.color.set(look.color);
  // Un reflet de velours, dans une version claire de sa couleur.
  material.sheenColor.copy(material.color).lerp(new Color("#fff"), 0.45);
  const [a, b] = EYES[look.eyes ?? "capsules"] ?? EYES.capsules;
  material.face.uEyeA.value.set(...a);
  if (b) material.face.uEyeB.value.set(...b); else material.face.uEyeB.value.set(0, 0, 0, 0);
  material.face.uMouth.value = Math.max(0, MOUTHS.indexOf(look.mouth ?? "none"));
  if (origin) material.face.uOrigin.value.set(...origin);
}

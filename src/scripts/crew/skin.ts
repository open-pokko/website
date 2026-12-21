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

export const NEAR = 5; // voisins dont l'ombre et la couleur se posent sur lui
// Entre voisins : un creux d'ombre là où ils se touchent, et la couleur de l'un qui déteint sur l'autre.
const ROOM = /* glsl */ `
varying vec3 vBody; uniform vec3 uSpark; uniform float uGlow; uniform vec4 uNear[${NEAR}]; uniform vec3 uNearTint[${NEAR}];
float speck(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 huddle(vec3 light, vec3 flesh, vec3 n, vec3 view) {
  vec3 bounce = vec3(0.); float shade = 1.;
  for (int i = 0; i < ${NEAR}; i++) {
    vec4 s = uNear[i]; if (s.w <= 0.) continue;
    vec3 to = s.xyz + view; float far = max(length(to), s.w * .8);
    float seen = min(1., s.w * s.w / (far * far)) * pow(saturate(dot(n, to / far) * .6 + .4), 2.);
    shade *= 1. - .62 * seen; bounce += uNearTint[i] * seen;
  }
  return light * shade + flesh * bounce * .5 * uGlow;
}
`;

const FACE = /* glsl */ `
uniform mat3 normalMatrix; uniform float uSleep; uniform vec2 uShine;
uniform vec2 uOrigin, uGaze; uniform float uTurn, uOpen, uHappy, uTalk; uniform int uMouth;
uniform vec4 uEyeA, uEyeB;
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
  // Il dort : la paupière fermée fait un petit creux.
  float dream = sdCurve(p, vec2(-1.9, -.2), vec2(0., 1.9), vec2(1.9, -.2)) - .5;
  return mix(mix(d, dream, uSleep), shut, uHappy);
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
  const material = new MeshPhysicalMaterial({ roughness: 0.52, clearcoat: 0.32, clearcoatRoughness: 0.3, sheen: 0.6, sheenRoughness: 0.45, envMapIntensity: 1 }) as Skin;
  material.face = {
    uOrigin: { value: new Vector2(20, 36) }, uGaze: { value: new Vector2(24, 20) }, uTurn: { value: 1 }, uOpen: { value: 1 }, uHappy: { value: 0 }, uTalk: { value: 0 },
    uMouth: { value: 0 }, uEyeA: { value: new Vector4() }, uEyeB: { value: new Vector4() }, uSpark: { value: new Vector3() }, uGlow: { value: 1 }, uSleep: { value: 0 }, uShine: { value: new Vector2(-0.3, -0.4) },
    uNear: { value: Array.from({ length: NEAR }, () => new Vector4()) }, uNearTint: { value: Array.from({ length: NEAR }, () => new Color()) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, material.face);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBody;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBody = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${ROOM}${withFace ? FACE : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        // Un peu plus clair en haut, plus profond en bas, et un grain très fin : une matière, pas un aplat.
        float grain = speck(floor(vBody * 260.)) - .5;
        diffuseColor.rgb *= mix(.84, 1.1, smoothstep(.02, .78, vBody.y)) * (1. + grain * .05);
        vec3 flesh = diffuseColor.rgb;
        float shine = 0.;
        float ink = 0.; vec2 dome = vec2(0.);
        ${withFace ? `if (vBody.z > 0.) {
          vec2 p = vec2(vBody.x, -vBody.y) * 40. + uOrigin - uGaze;
          float a = radians(8.) * uTurn, ca = cos(a), sa = sin(a);
          p = mat2(ca, sa, -sa, ca) * p;
          float d = face(p, dome);
          float soft = max(fwidth(d), .02);
          ink = 1. - smoothstep(-soft, soft, d);
          // Le reflet dans l'œil : net, du côté de la lumière.
          float awake = smoothstep(.3, .75, uOpen) * (1. - uHappy) * (1. - uSleep) * step(.01, dot(dome, dome));
          float small = max(fwidth(dome.x), .02);
          shine = awake * ink * max(1. - smoothstep(.25 - small, .25 + small, length(dome - uShine)), .55 * (1. - smoothstep(.12 - small, .12 + small, length(dome + uShine * .85))));
          // Le bord du creux prend un peu d'ombre.
          diffuseColor.rgb *= 1. - .32 * (1. - smoothstep(0., .9, d)) * (1. - ink);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0052, .0052, .0062), ink);` : ""}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .42, ink);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${withFace ? "normal = normalize(normal + ink * .55 * (normalMatrix * vec3(dome.x, -dome.y, 0.)));" : ""}`)
      .replace("#include <clearcoat_normal_fragment_begin>", "#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = mix(clearcoatNormal, normal, ink);\n#endif")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - ink * .7; material.sheenColor *= 1. - ink;")
      .replace("#include <opaque_fragment>", "outgoingLight = huddle(outgoingLight, flesh * (1. - ink), normal, vViewPosition);\n#include <opaque_fragment>")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          // La lumière traverse un peu la matière : les bords et le côté à l'ombre gardent la couleur du Pok.
          vec3 toEye = normalize(vViewPosition), toSpark = uSpark + vViewPosition;
          float far = length(toSpark); toSpark /= far;
          float edge = pow(1. - saturate(dot(normal, toEye)), 2.6);
          float wrap = saturate((dot(normal, toSpark) + .75) / 1.75);
          totalEmissiveRadiance += flesh * (1. - ink) * uGlow * (.13 + .34 * edge * (.35 + wrap) + .16 * wrap * wrap * 9. / (6. + far * far)) + vec3(1., .98, .95) * shine * .9;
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

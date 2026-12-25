// La peau d'un Pok : un silicone doux qui laisse entrer la lumière, et un visage dessiné par le shader.
// L'éclairage est à nous, pas celui de three : il ne lit que ses lampes (couleur, force, ombre) et la pièce (room.ts).
// Changer la couleur d'une lampe suffit donc à passer de l'aube à la nuit.
import { Color, MeshStandardMaterial, Vector2, Vector3, Vector4, type IUniform } from "three";
import { swing } from "./room";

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
// La finesse du rendu, de 1 (tout) à 0 (le moins cher) : à baisser quand la machine peine. Lue à chaque image, ici et par le sol (floor.ts).
export const fine: IUniform<number> = { value: 1 };

// Des prises réparties en spirale : une ombre douce, la même à chaque pixel, donc sans grain (three tire les siennes au sort).
const TAPS = 14;
const taps = Array.from({ length: TAPS }, (_, i) => { const r = Math.sqrt((i + 0.5) / TAPS), a = i * 2.39996; return `vec2(${(Math.cos(a) * r).toFixed(4)},${(Math.sin(a) * r).toFixed(4)})`; });
export const SHADOW = /* glsl */ `
#if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS > 0
const vec2 TAPS[${TAPS}] = vec2[](${taps.join(",")});
float shadowed(float wide) {
  SpotLightShadow s = spotLightShadows[0]; vec4 c = vSpotLightCoord[0];
  #ifdef SHADOWMAP_TYPE_PCF
    c.xyz /= c.w; c.z += s.shadowBias;
    if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
    int n = uFine > .5 ? ${TAPS} : 6; vec2 reach = wide * s.shadowRadius / s.shadowMapSize * sqrt(float(${TAPS}) / float(n)); float sum = 0.;
    for (int i = 0; i < n; i++) sum += texture(spotShadowMap[0], vec3(c.xy + TAPS[i] * reach, c.z));
    return mix(1., sum / float(n), s.shadowIntensity);
  #else
    return getShadow(spotShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, c);
  #endif
}
#else
float shadowed(float wide) { return 1.; }
#endif
`;
// Un tramage régulier d'un demi-niveau : les dégradés sombres ne se voient plus par bandes, et le grain ne se voit pas.
export const DITHER = /* glsl */ `gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;`;

const MATTER = /* glsl */ `
centroid varying vec3 vBody, vPlace, vFlank; varying float vHollow; uniform vec3 uSpark; uniform float uGlow, uFine; uniform vec2 uSwing; uniform vec4 uNear[${NEAR}]; uniform vec3 uNearTint[${NEAR}];
// La lumière entre dans la matière et ressort un peu plus loin : elle passe la limite de l'ombre, et y prend la couleur du Pok.
vec3 soak(float nl, vec3 flesh, float thin) { vec3 w = .42 + (.16 + .45 * thin) * flesh, t = saturate((nl + w) / (1. + w)); return t * t; }
float gloss(vec3 l, vec3 v, vec3 n, float r) {
  vec3 h = normalize(l + v); float nh = saturate(dot(n, h)), lh = saturate(dot(l, h)), a = r * r, d = nh * nh * (a * a - 1.) + 1.;
  float f = 1. - lh; f *= f * f * f * f;
  return a * a / (d * d) * (.04 + .96 * f) / (4. * max(.1, lh * lh) * (r + .5)) * saturate(dot(n, l));
}
// Ce que la pièce renvoie : F0 et bord (Karis, 2014).
vec2 sheenOf(float r, float nv) { vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); return vec2(-1.04, 1.04) * (min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y) + q.zw; }
vec3 room(vec3 d, float r) {
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
    return textureLod(envMap, envMapRotation * (vec4(d, 0.) * viewMatrix).xyz, roughnessToMip(r)).rgb * envMapIntensity;
  #else
    return vec3(0.);
  #endif
}
float peak(vec3 c) { return max(c.r, max(c.g, c.b)); }
// Une lumière orange ne doit pas rendre un Pok vert olive : comme l'œil, on s'y habitue un peu. Les reflets, eux, gardent toute sa couleur.
vec3 calm(vec3 c) { return mix(vec3(dot(c, vec3(.3, .52, .18))), c, .55); }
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
float sdEye(vec2 p, vec4 eye, out vec4 dome) {
  p.x -= eye.x;
  vec2 r = vec2(eye.y, max(eye.z * uOpen, .5));
  dome = vec4(p / r, p / (r * r));
  float d;
  if (eye.w > 0.) { float k = min(eye.w, r.y); vec2 q = abs(p) - r + k; d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - k; }
  else d = sdOval(p, r);
  float shut = sdCurve(p, vec2(-1.8, .9), vec2(0., -1.7), vec2(1.8, .9)) - .75;
  // Il dort : la paupière fermée fait un petit creux.
  float dream = sdCurve(p, vec2(-1.9, -.2), vec2(0., 1.9), vec2(1.9, -.2)) - .5;
  return mix(mix(d, dream, uSleep), shut, uHappy);
}
// Le creux du visage au point p du dessin : distance au bord (négative dedans), le bombé de l'œil (xy) et la direction de son bord (zw).
float face(vec2 p, out vec4 dome) {
  dome = vec4(0.);
  vec4 d1, d2;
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
  if (m < d) { d = m; dome = vec4(0.); }
  return d;
}
vec2 onFace(vec3 body) { vec2 p = vec2(body.x, -body.y) * 40. + uOrigin - uGaze; float a = radians(8.) * uTurn, ca = cos(a), sa = sin(a); return mat2(ca, sa, -sa, ca) * p; }
`;
export const face = FACE; // le reflet au sol (floor.ts) a le même visage

// Tout l'éclairage d'un point : ce qui entre dans la matière (diffuse) et ce qui glisse dessus (specular).
const LIGHTS = /* glsl */ `
{
  vec3 eyeward = normalize(vViewPosition), at = -vViewPosition;
  float turned = dot(normal, eyeward); if (turned < .07) normal = normalize(normal + eyeward * (.07 - turned)); // au ras du bord, jamais tourné vers l'arrière : pas de points brillants
  vec3 up = (vec4(normal, 0.) * viewMatrix).xyz, bounce = vec3(0.), off = reflect(-eyeward, normal);
  float nv = max(turned, .07), thin = exp(-abs(vBody.z) * 8.);
  // Ses voisins : ils lui cachent la pièce, se reflètent sur lui, et leur couleur déteint.
  float open = 1. - .8 * vHollow; vec3 seen = vec3(0.); float hidden = 0.; // un pli voit moins la pièce
  for (int i = 0; i < ${NEAR}; i++) {
    vec4 s = uNear[i]; if (s.w <= 0.) continue;
    vec3 to = s.xyz - at; float far = max(length(to), s.w * 1.02), wide = s.w / far; to /= far;
    float facing = saturate(dot(normal, to) * .62 + .38), near = wide * wide * facing * facing;
    open *= 1. - .86 * near; bounce += uNearTint[i] * near;
    if (uFine > .3) { float hit = smoothstep(-.34, .12, dot(off, to) - sqrt(1. - wide * wide)); seen = mix(seen, uNearTint[i], hit); hidden = max(hidden, hit); }
  }
  // Le sol : sombre sous lui, un peu plus clair dès qu'on s'en éloigne.
  float below = saturate(.5 - .5 * up.y), lift = smoothstep(0., .75, vPlace.y);
  float ground = below * below * (1. - lift);
  vec3 dim = pow(vec3(open * (1. - .66 * ground)), 1. - .4 * flesh); // une ombre colorée, jamais grise

  vec3 lit = vec3(0.), shine = vec3(0.), tone = vec3(1.);
  #if NUM_SPOT_LIGHTS > 0
  {
    // La grande lumière : une boîte douce, un peu plus sur le côté que la lampe (room.ts). Son reflet vient de la pièce, qui tourne avec elle.
    IncidentLight l; getSpotLightInfo(spotLights[0], at, l);
    vec3 w = (vec4(l.direction, 0.) * viewMatrix).xyz; w.xz = vec2(w.x * uSwing.x + w.z * uSwing.y, w.z * uSwing.x - w.x * uSwing.y);
    float nl = dot(normal, (viewMatrix * vec4(w, 0.)).xyz), s = shadowed(1.);
    s = mix(1., s, smoothstep(-.02, .34, min(nl, dot(normal, l.direction)))); // sa propre ombre ne coupe pas le dégradé
    lit += calm(l.color) * soak(nl, flesh, thin) * mix(vec3(s), vec3(sqrt(s)), flesh * .7) * (1. - .5 * vHollow);
    tone = spotLights[0].color / max(peak(spotLights[0].color), 1e-3); tone = mix(vec3(1.), tone, step(1e-3, peak(spotLights[0].color)));
  }
  #endif
  #if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
    // Les deux lumières de derrière : un liseré net, et ce qui traverse les bords fins.
    vec3 l = directionalLights[i].direction, c = directionalLights[i].color;
    float through = pow(saturate(dot(eyeward, -normalize(l + normal * .45))), 3.);
    lit += c * (soak(dot(normal, l) - .12, flesh, 0.) * .5 + flesh * through * thin * .9) * open;
    shine += c * gloss(l, eyeward, normal, .4) * .55 * open;
  }
  #endif
  #if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
    // L'écran de Nori d'abord, large, puis l'étincelle : une petite lumière toute proche, au reflet vif.
    IncidentLight l; getPointLightInfo(pointLights[i], at, l);
    lit += calm(l.color) * soak(dot(normal, l.direction), flesh, thin) * open * 2.;
    shine += l.color * gloss(l.direction, eyeward, normal, i < NUM_POINT_LIGHTS - 1 ? .55 : .3) * open;
  }
  #endif
  #if NUM_HEMI_LIGHTS > 0
    lit += mix(hemisphereLights[0].groundColor * (.25 + .5 * lift), hemisphereLights[0].skyColor, .5 + .5 * up.y) * dim;
  #endif
  lit += room(normal, 1.) * PI * calm(tone) * dim;
  lit *= RECIPROCAL_PI;
  // Dans les creux et sur les bords fins, la matière garde un peu de la lumière qu'elle a reçue.
  lit += uGlow * (bounce * .5 + flesh * .10 * thin);
  // En pleine lumière, la couleur plafonne au lieu de pâlir : NeutralToneMapping lave tout ce qui dépasse. Le blanc reste aux reflets.
  float most = peak(lit); if (most > .6) lit *= (1.35 - .75 * exp((.6 - most) / .75)) / most;

  // Le vernis : une couche satinée, large, et une autre plus fine, presque nette. Le grain varie à peine, comme une pièce moulée à la main.
  float rough = roughnessFactor + .045 * sin(vBody.x * 11. + sin(vBody.y * 7.) * 1.4) * sin(vBody.y * 9. + vBody.z * 6.);
  vec2 k = sheenOf(rough, nv), c = sheenOf(.24, nv);
  float clear = (1. - .8 * ground) * (1. - .8 * vHollow);
  vec3 satin = room(normalize(mix(off, normal, rough * rough * rough)), rough) * tone, coat = uFine > .3 ? room(off, .24) * tone : satin;
  satin = mix(satin, seen * uGlow * .5, hidden * .85); coat = mix(coat, seen * uGlow * .6, hidden * .9);
  shine *= RECIPROCAL_PI;
  shine += (satin * (.04 * k.x + k.y) * .7 + coat * (.04 * c.x + c.y) * .75) * clear;
  shine *= 1. - .55 * edge; // le creux de l'œil ne s'entoure pas de blanc

  // NeutralToneMapping retire un peu de blanc à tout, et les couleurs virent au fluo : on ajoute juste ce qu'il va retirer (l'inverse de son pied).
  vec3 own = lit * flesh * (1. - .6 * (.04 * k.x + k.y)); float least = min(own.r, min(own.g, own.b));
  reflectedLight.directDiffuse = own + (least < .04 ? .4 * sqrt(least) - least : .04);
  reflectedLight.directSpecular = shine;
`;
const INK = /* glsl */ `
  if (ink > 0.) {
    // L'encre : un noir profond, laqué ; le bas prend un peu de la couleur du Pok.
    vec3 deep = vec3(.0042, .0042, .005) + flesh * .035 * smoothstep(.15, 1.1, dome.y) * peak(lit);
    reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, deep, ink); reflectedLight.directSpecular *= 1. - ink;
    totalEmissiveRadiance += mix(vec3(1.), tone, .5) * catchlight * (.42 + .58 * uGlow);
  }
`;

export type Skin = MeshStandardMaterial & { face: Record<string, IUniform> };

export function skin(withFace = true): Skin {
  const material = new MeshStandardMaterial({ roughness: 0.38 }) as Skin;
  material.face = {
    uOrigin: { value: new Vector2(20, 36) }, uGaze: { value: new Vector2(24, 20) }, uTurn: { value: 1 }, uOpen: { value: 1 }, uHappy: { value: 0 }, uTalk: { value: 0 },
    uMouth: { value: 0 }, uEyeA: { value: new Vector4() }, uEyeB: { value: new Vector4() }, uSpark: { value: new Vector3() }, uGlow: { value: 1 }, uSleep: { value: 0 }, uShine: { value: new Vector2(-0.3, -0.4) },
    uNear: { value: Array.from({ length: NEAR }, () => new Vector4()) }, uNearTint: { value: Array.from({ length: NEAR }, () => new Color()) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, material.face, { uFine: fine, uSwing: swing });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float hollow; varying float vHollow; centroid varying vec3 vBody, vPlace, vFlank;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBody = position; vPlace = (modelMatrix * vec4(position, 1.)).xyz; vFlank = transformedNormal; vHollow = hollow;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <clipping_planes_pars_fragment>", `#include <clipping_planes_pars_fragment>\n${MATTER}${SHADOW}${withFace ? FACE : ""}`)
      .replace("#include <color_fragment>", `
        // La couleur de l'app, un peu plus dense vers le bas ; un blanc garde de quoi s'éclairer.
        vec3 flesh = diffuseColor.rgb * (1. - .08 * smoothstep(.5, .9, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))));
        flesh = pow(flesh, vec3(mix(1.06, .97, smoothstep(0., .6, vBody.y))));
        float ink = 0., catchlight = 0., edge = 0.; vec4 dome = vec4(0.); vec3 lip = vec3(0.);
        ${withFace ? `
        float d = face(onFace(vBody), dome), soft = clamp(fwidth(d), .02, 1.5), small = clamp(fwidth(dome.x), .02, .8);
        if (vBody.z > 0. && d < 2.) {
          ink = 1. - smoothstep(-soft, soft, d);
          // Le reflet dans l'œil : net, du côté de la lumière, et jamais plus petit qu'un pixel.
          float awake = smoothstep(.3, .75, uOpen) * (1. - uHappy) * (1. - uSleep) * step(.01, dot(dome.xy, dome.xy)), big = max(.27, small * 1.2);
          catchlight = awake * ink * max(1. - smoothstep(big - small, big + small, length(dome.xy - uShine)), .5 * (1. - smoothstep(.11 - small, .11 + small, length(dome.xy + uShine * .9))));
          // Le bord du creux est adouci, comme moulé : il s'assombrit, et penche vers l'intérieur.
          edge = 1. - smoothstep(-soft, .7, d); flesh *= 1. - .2 * edge * edge;
          lip = normalMatrix * vec3(-dome.z, dome.w, 0.) / max(length(dome.zw), 1e-3) * edge * (1. - uHappy) * (1. - uSleep);
        }` : ""}`)
      .replace("#include <normal_fragment_maps>", "normal = normalize(normalize(vFlank) + lip * .2);")
      .replace("#include <lights_physical_fragment>", "").replace("#include <lights_fragment_begin>", `${LIGHTS}${withFace ? INK : ""}}`).replace("#include <lights_fragment_maps>", "").replace("#include <lights_fragment_end>", "")
      .replace("#include <dithering_fragment>", DITHER);
  };
  material.customProgramCacheKey = () => (withFace ? "pok-face" : "pok-skin");
  return material;
}

export function wear(material: Skin, look: { color: string; eyes?: string; mouth?: string }, origin?: [number, number]) {
  material.color.set(look.color);
  const [a, b] = EYES[look.eyes ?? "capsules"] ?? EYES.capsules;
  material.face.uEyeA.value.set(...a);
  if (b) material.face.uEyeB.value.set(...b); else material.face.uEyeB.value.set(0, 0, 0, 0);
  material.face.uMouth.value = Math.max(0, MOUTHS.indexOf(look.mouth ?? "none"));
  if (origin) material.face.uOrigin.value.set(...origin);
}

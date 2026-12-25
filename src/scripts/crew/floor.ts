// Le sol : un satin sombre. On n'en voit que ce qu'il reçoit : la lumière, les ombres, et le reflet flou des Poks posés dessus.
// Le reflet est une petite image à part, dessinée juste avant la vraie (world.onBeforeRender) : le plateau n'a rien à appeler.
import {
  Color, CustomBlending, HalfFloatType, Matrix4, Mesh, NoBlending, OneFactor, OrthographicCamera, PlaneGeometry, Scene as World, ShaderMaterial, SrcAlphaFactor, UniformsLib, UniformsUtils,
  Vector2, Vector3, Vector4, WebGLRenderTarget, ZeroFactor, type Camera, type DirectionalLight, type HemisphereLight, type IUniform, type Object3D, type PerspectiveCamera, type SpotLight, type SpriteMaterial, type WebGLRenderer,
} from "three";
import { swing, turnTo } from "./room";
import { DITHER, face, fine, SHADOW, type Skin } from "./skin";

export const SEATS = 12; // Poks dont la couleur se reflète au sol
// La lumière s'ajoute à la page : le canvas n'a pas de fond, et rien n'a de bord.
export const additive = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as const;

// Un grand halo très pâle se voit par anneaux ; tramé comme le sol, il se fond dans la page. À appeler une fois sur son matériau.
export function velvet<M extends SpriteMaterial>(material: M): M {
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <fog_fragment>", `gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, 1.); ${DITHER} gl_FragColor.rgb = max(vec3(0.), gl_FragColor.rgb);`); };
  material.customProgramCacheKey = () => "velvet";
  return material;
}

export function ground(world: World) {
  const uniforms = {
    uSeats: { value: Array.from({ length: SEATS }, () => new Vector4()) }, uTints: { value: Array.from({ length: SEATS }, () => new Color()) }, uPool: { value: 1 }, uMid: { value: new Vector2() }, uWide: { value: 5 },
    uFeet: { value: Array.from({ length: SEATS }, () => new Vector4()) }, uFine: fine,
  };
  Object.assign(uniforms, mirror(world, uniforms.uFeet.value));
  const material = new ShaderMaterial({
    lights: true, uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...uniforms }, ...additive,
    vertexShader: `
      varying vec3 vAt, vPlace; varying vec2 vGround;
      #include <common>
      #include <shadowmap_pars_vertex>
      void main() {
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <project_vertex>
        #include <worldpos_vertex>
        #include <shadowmap_vertex>
        vAt = mvPosition.xyz; vGround = vec2(position.x, -position.y);
      }`,
    fragmentShader: `
      varying vec3 vAt; varying vec2 vGround; uniform vec4 uSeats[${SEATS}], uFeet[${SEATS}]; uniform vec3 uTints[${SEATS}]; uniform float uPool, uWide, uFine, uClear; uniform vec2 uMid, uPixel; uniform sampler2D uMirror;
      #include <common>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      ${SHADOW}
      void main() {
        vec3 n = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), v = normalize(-vAt), off = reflect(-v, n), lit = vec3(0.), streak = vec3(0.);
        #if NUM_SPOT_LIGHTS > 0
          IncidentLight key; getSpotLightInfo(spotLights[0], vAt, key); lit += key.color * saturate(dot(n, key.direction)) * mix(.1, 1., .45 * shadowed(1.8) + .55 * shadowed(5.5)); // une boîte douce : un cœur net, une grande pénombre
        #endif
        #if NUM_POINT_LIGHTS > 0
          for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
            IncidentLight l; getPointLightInfo(pointLights[i], vAt, l); lit += l.color * saturate(dot(n, l.direction)) * 1.2;
            // La lumière elle-même se devine dans le satin, étirée vers nous.
            streak += l.color * pow(saturate(dot(off, l.direction)), 26.);
          }
        #endif
        #if NUM_HEMI_LIGHTS > 0
          lit += hemisphereLights[0].skyColor * .5;
        #endif
        vec3 tint = vec3(0.); float shade = 1.;
        for (int i = 0; i < ${SEATS}; i++) {
          vec4 s = uSeats[i]; if (s.w <= 0.) continue;
          vec2 d = (vGround - s.xy + vec2(0., .1)) / s.w; float r = dot(d, d), high = exp(-s.z * 2.2);
          // Sa couleur, renvoyée devant lui, et le voile sombre de son corps.
          vec2 e = d * vec2(1., d.y > 0. ? .62 : 1.3); tint += uTints[i] * exp(-dot(e, e) * 1.25) * high;
          shade *= 1. - high * .34 * exp(-r * 1.9);
        }
        for (int i = 0; i < ${SEATS}; i++) {
          // Le contact : un creux noir et serré, juste là où il touche (milieu, demi-largeur, hauteur).
          vec4 f = uFeet[i]; if (f.z <= 0.) continue;
          vec2 d = vGround - f.xy; d.x = max(abs(d.x) - f.z, 0.); shade *= 1. - .8 * exp(-dot(d, d) * 26. / (1. + f.w * 30.)) * exp(-f.w * 5.);
        }
        vec2 q = (vGround - uMid) / vec2(uWide, uWide * .6); float pool = exp(-dot(q, q) * 1.9);
        lit = mix(vec3(dot(lit, vec3(.3, .5, .2))), lit, .45); // le sol prend la couleur de la lumière, sans virer au brun
        vec3 light = lit * RECIPROCAL_PI * vec3(.056, .055, .060) * pool * uPool + tint * .02 * (.3 + pool);
        light = light * shade + streak * .012 * pool;
        vec2 at = gl_FragCoord.xy * uPixel;
        float slant = pow(1. - saturate(dot(n, v)), 3.); // plus on regarde le sol en rasant, plus il reflète
        light += texture2D(uMirror, at).rgb * uClear * (.14 + .42 * slant) * mix(.35, 1., shade);
        // Aucun bord : le sol s'éteint avant sa limite, et avant celles du canvas.
        light *= 1. - smoothstep(.55, 1., length(vGround / vec2(15., 8.)));
        light *= smoothstep(0., .13, at.y) * smoothstep(0., .07, at.x) * smoothstep(0., .07, 1. - at.x);
        gl_FragColor = vec4(light, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float some = step(.0015, gl_FragColor.r + gl_FragColor.g + gl_FragColor.b);
        ${DITHER}
        gl_FragColor.rgb = max(vec3(0.), gl_FragColor.rgb) * some;
      }`,
  });
  const plane = new Mesh(new PlaneGeometry(30, 16), material);
  plane.rotation.x = -Math.PI / 2; plane.renderOrder = -1; plane.receiveShadow = true;
  world.add(plane);
  return uniforms;
}
export type Floor = ReturnType<typeof ground>;

// ── Le reflet ──
// Chaque Pok a un jumeau, la tête en bas, dessiné en petit avec un éclairage simplifié ; plus il est haut, plus il est flou et pâle.
const HEIGHT = 300; // hauteur de cette image, en pixels, quel que soit l'écran
function mirror(world: World, feet: Vector4[]) {
  const uMirror: IUniform = { value: null }, uClear = { value: 0 }, uPixel = { value: new Vector2(1, 1) };
  const below = new World(), twins = new Map<Mesh, Mesh>(), over = new Matrix4().makeScale(1, -1, 1);
  const lights = {
    uKey: { value: new Vector3(0, 1, 0) }, uKeyTone: { value: new Color() }, uSky: { value: new Color() }, uEarth: { value: new Color() },
    uRims: { value: [new Vector3(), new Vector3()] }, uRimTones: { value: [new Color(0), new Color(0)] },
  };
  const twin = (mesh: Mesh) => {
    const skin = mesh.material as Skin;
    const t = new Mesh(mesh.geometry, new ShaderMaterial({
      uniforms: { ...skin.face, ...lights, uTint: { value: skin.color } }, blending: NoBlending,
      vertexShader: "varying vec3 vBody, vPlace, vUp; void main() { vBody = position; vec4 w = modelMatrix * vec4(position, 1.); vPlace = w.xyz; vUp = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        varying vec3 vBody, vPlace, vUp; uniform vec3 uTint, uKey, uKeyTone, uSky, uEarth, uRims[2], uRimTones[2]; uniform float uGlow; uniform vec4 uNear[5]; uniform vec3 uNearTint[5], uSpark;
        ${face.replace("uniform mat3 normalMatrix;", "")}
        #define saturate(a) clamp(a, 0., 1.)
        void main() {
          vec3 n = normalize(vUp) * vec3(1., -1., 1.); float high = max(0., -vPlace.y);
          vec3 t = saturate((dot(n, uKey) + .3 + .3 * uTint) / (1.3 + .3 * uTint)), lit = uKeyTone * t * t;
          for (int i = 0; i < 2; i++) lit += uRimTones[i] * pow(saturate(dot(n, uRims[i]) * .7 + .3), 2.) * .5;
          lit += mix(uEarth, uSky, .5 + .5 * n.y) + uKeyTone * (.12 + .4 * exp(-high * 6.)); // de la lumière sous le ventre : le reflet part des pieds, vif, puis se perd
          vec3 c = uTint * lit * .3183;
          vec4 dome; if (vBody.z > 0.) c *= smoothstep(-.4, .4, face(onFace(vBody), dome));
          gl_FragColor = vec4(c * exp(-high * 3.2) * 1.5, high + .05);
        }`,
    }));
    t.matrixAutoUpdate = false; t.frustumCulled = false; below.add(t);
    return t;
  };
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: true, generateMipmaps: false });
  const sharp = target(), half = target(), soft = target(); half.depthBuffer = soft.depthBuffer = false; uMirror.value = soft.texture;
  // Chaque point s'étale selon sa hauteur : net au contact, flou plus loin. Une fois en largeur, une fois en hauteur.
  const REACH = 15;
  const blur = new ShaderMaterial({
    uniforms: { map: { value: null }, uStep: { value: new Vector2() }, uUnit: { value: 40 } }, depthTest: false, depthWrite: false, blending: NoBlending,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D map; uniform vec2 uStep; uniform float uUnit;
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(map, 0) - 1, way = ivec2(sign(uStep)); vec3 sum = vec3(0.); float high = 0., all = 0., k = uStep.x + uStep.y;
        for (int i = -${REACH}; i <= ${REACH}; i++) {
          vec4 s = texelFetch(map, clamp(at + way * i, ivec2(0), last), 0); if (s.a <= 0.) continue;
          float wide = clamp((.014 + .22 * (s.a - .05)) * uUnit * k, .55, ${(REACH / 2.4).toFixed(2)}), w = exp(-.5 * float(i * i) / (wide * wide)) / (wide * 2.5066);
          sum += s.rgb * w; high += s.a * w; all += w;
        }
        gl_FragColor = vec4(sum, all > .001 ? high / all : 0.);
      }`,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), blur), flat = new OrthographicCamera(); quad.frustumCulled = false;
  const size = new Vector2(), from = new Vector3(), to = new Vector3();
  let ready: "no" | "soon" | "yes" = "no", last = 0;

  world.onBeforeRender = (renderer: WebGLRenderer, _scene: World, camera: Camera) => {
    const gl = renderer.getContext(), photo = gl.getContextAttributes()?.preserveDrawingBuffer;
    renderer.getDrawingBufferSize(size); uPixel.value.set(1 / size.x, 1 / size.y);
    // Les lampes du plateau, telles qu'elles sont à cette image.
    let rim = 0;
    for (const o of world.children as Object3D[]) {
      if ((o as SpotLight).isSpotLight) {
        const l = o as SpotLight; from.setFromMatrixPosition(l.matrixWorld); l.target.updateMatrixWorld(); to.setFromMatrixPosition(l.target.matrixWorld);
        lights.uKey.value.copy(from).sub(to).normalize(); lights.uKeyTone.value.copy(l.color).multiplyScalar(l.intensity);
        const { x, z } = lights.uKey.value; world.environmentRotation.y = turnTo(Math.atan2(x, z));
        lights.uKey.value.x = x * swing.value.x + z * swing.value.y; lights.uKey.value.z = z * swing.value.x - x * swing.value.y;
      } else if ((o as DirectionalLight).isDirectionalLight && rim < 2) {
        const l = o as DirectionalLight; lights.uRims.value[rim].copy(l.position).sub(l.target.position).normalize(); lights.uRimTones.value[rim++].copy(l.color).multiplyScalar(l.intensity);
      } else if ((o as HemisphereLight).isHemisphereLight) {
        const l = o as HemisphereLight; lights.uSky.value.copy(l.color).multiplyScalar(l.intensity); lights.uEarth.value.copy(l.groundColor).multiplyScalar(l.intensity * 0.35);
      }
    }
    if (fine.value < 0.35) { uClear.value = 0; return; }
    for (const t of twins.values()) t.visible = false;
    let seat = 0; for (const f of feet) f.z = 0;
    for (const root of world.children) for (const m of root.visible ? root.children : []) {
      const mesh = m as Mesh; if (!mesh.isMesh || !(mesh.material as Skin).face) continue;
      let t = twins.get(mesh); if (!t) twins.set(mesh, (t = twin(mesh)));
      t.visible = mesh.visible; t.geometry = mesh.geometry.userData.small ?? mesh.geometry; t.matrix.multiplyMatrices(over, mesh.matrixWorld);
      const foot = mesh.geometry.userData.foot as [number, number] | undefined;
      if (foot && mesh.visible && seat < feet.length && root.children[0] === m) { from.set(foot[0], 0, 0).applyMatrix4(mesh.matrixWorld); feet[seat++].set(from.x, from.z, Math.max(0.01, foot[1] * mesh.matrixWorld.getMaxScaleOnAxis() * 0.7), Math.max(0, from.y)); }
    }
    const h = Math.round(HEIGHT * (fine.value > 0.7 ? 1 : 0.6)), w = Math.max(1, Math.round((h * size.x) / size.y));
    if (sharp.width !== w || sharp.height !== h) for (const t of [sharp, half, soft]) t.setSize(w, h);
    const before = renderer.getRenderTarget(), clear = renderer.autoClear; renderer.autoClear = true;
    renderer.setRenderTarget(sharp);
    // La première fois, on compile sans bloquer la page : le reflet arrive un instant après, en fondu. Pour les photos, tout de suite.
    if (ready === "no" && !photo) { ready = "soon"; renderer.compileAsync(below, camera).then(() => { ready = "yes"; }); }
    if (ready === "yes" || photo) {
      renderer.render(below, camera);
      blur.uniforms.uUnit.value = ((camera as PerspectiveCamera).projectionMatrix.elements[5] * h) / 2 / Math.max(1, camera.position.length());
      for (const [a, b, x, y] of [[sharp, half, 1, 0], [half, soft, 0, 1.5]] as const) { blur.uniforms.map.value = a.texture; blur.uniforms.uStep.value.set(x, y); renderer.setRenderTarget(b); renderer.render(quad, flat); }
      const now = performance.now(); uClear.value = photo ? 1 : Math.min(1, uClear.value + Math.min(0.05, (now - last) / 700)); last = now;
    }
    renderer.setRenderTarget(before); renderer.autoClear = clear;
  };
  return { uMirror, uClear, uPixel };
}

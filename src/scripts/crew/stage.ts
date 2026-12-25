// Le plateau : une seule scène WebGL pour toute la page. Le canvas passe d'un décor à l'autre, et dort quand aucun n'est à l'écran.
import {
  CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, MathUtils, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene as World, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader,
  Vector2, Vector3, Vector4, WebGLRenderer, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CREW, type Look, type Name } from "../../data/crew";
import { moment, now as clock } from "../hours";
import { additive, ground, SEATS, velvet, type Floor } from "./floor";
import { Pok } from "./pok";
import { studio } from "./room";
import { scenes, type Scene, type SceneName } from "./scenes";
import { fine } from "./skin";

const { clamp, lerp } = MathUtils;
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
// La qualité, par crans : ce qui coûte cher et se voit peu part d'abord. Netteté de l'image, finesse des matières (skin.ts).
const GRADES: [sharp: number, fine: number][] = [[2, 1], [1.25, 0.6], [1, 0.6], [1, 0.4], [0.75, 0.4], [0.75, 0.2]];
const FAR = 15; // recul de la caméra
const LIFT = 0.17; // elle regarde un peu d'en haut
const LAMP = new Color("#fff8ef"), COOL = new Color("#e8eeff"), WARM = new Color("#fff3e6"), SKY = new Color("#cdd4ea"); // la lumière de tous les jours

function halo() {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) { const t = i / 12; r.addColorStop(t, `rgba(255,255,255,${(Math.pow(1 - t, 2.6)).toFixed(4)})`); }
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export const breathe = () => new Promise<void>((r) => setTimeout(r));

export type Host = { el: HTMLElement; box: HTMLElement; frames: Record<string, HTMLElement>; scene: SceneName; panel?: HTMLElement | null };

export class Stage {
  canvas: HTMLCanvasElement;
  camera = new PerspectiveCamera(20, 1, 1, 60);
  world = new World();
  poks = new Map<string, Pok>();
  host: Host | null = null;
  pointer = { x: 0, y: 0, at: -1e9, inside: false };
  progress = 0; // de 0 à 1 : l'ouverture s'en va vers le haut
  still = false; // pour les photos : rien ne bouge
  dozing = false; // l'ouverture commence dans le noir, tout le monde dort (wake)
  private play: Scene = scenes.hero();
  private name: SceneName = "hero";
  private since = 0;
  private time = 0;
  private ratio = 1;
  private rect = { w: 1, h: 1, fx: 0, fy: 0, ppu: 100 };
  private focus = { w: 0, h: 0, y: 0, fx: 0, fy: 0, fw: 0, fh: 0 };
  private centre = new Vector3(0, 2, 0);
  private day = 1;
  private power = 1; // celle de l'étincelle : 0, elle est couchée
  private tone = new Color(LAMP); private air = new Color(SKY); private haze = 0;
  private dark = 1; // une lumière qui flanche assombrit tout, un instant
  private key = new SpotLight("#fff", 2.6, 0, 0.62, 0.9, 0);
  private ambient = new HemisphereLight("#cdd4ea", "#ffd9c2", 0.5);
  private rims = [new DirectionalLight("#e8eeff", 1.5), new DirectionalLight("#fff3e6", 1.1)];
  private lamp = new PointLight("#dfe8ff", 0, 9, 1.3); // l'écran de Nori
  private glowLight = new PointLight("#fff6ea", 5, 0, 1.5);
  private spark = new Group();
  private sparkAt = new Vector3(1.5, 4, 3);
  private sparkGoal = new Vector3(1.5, 4, 3);
  private core: Mesh; private haloSprite: Sprite; private back: Sprite;
  private motes: Sprite[] = [];
  private monitor = new Group(); private screens: Texture[] = []; private screen!: MeshBasicMaterial; private monitorSize = 0;
  private floor: Floor;
  private ray = new Raycaster();
  private view = new Vector3();
  private grabbed: { pok: Pok; from: Vector3 } | null = null;
  private grades: [sharp: number, fine: number][];
  private pace = { grade: 0, best: 0, climbed: false, calm: 0, n: 0, sum: 0, wait: 30, stuck: 0 };
  private drawn = ""; // la taille du canvas, et sa netteté

  // Par étapes, en rendant la main entre chacune : la page répond pendant que le plateau se monte.
  static async build(base: string, small: boolean, photo = false) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: photo });
    if (!context) throw new Error("no webgl2");
    await breathe();
    const renderer = new WebGLRenderer({ canvas, context, alpha: true });
    renderer.debug.checkShaderErrors = import.meta.env.DEV; // demander si tout va bien bloque la page
    renderer.setClearColor(0, 0);
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    await breathe();
    const room = studio(renderer);
    await breathe();
    const stage = new Stage(base, small, renderer, room);
    await breathe();
    return stage;
  }

  private constructor(private base: string, small: boolean, public renderer: WebGLRenderer, room: Texture) {
    this.canvas = renderer.domElement;
    const full = Math.min(devicePixelRatio, small ? 1.75 : 1.5);
    this.grades = GRADES.map(([sharp, how]): [number, number] => [Math.min(full, sharp), how]).filter((g, i, all) => !i || g.join() !== all[i - 1].join());
    this.ratio = full; fine.value = 1;
    this.world.environment = room;
    this.key.castShadow = true;
    this.key.shadow.mapSize.setScalar(small ? 768 : 1024);
    this.key.shadow.radius = 7; this.key.shadow.bias = -0.0012; this.key.shadow.normalBias = 0.09;
    this.key.shadow.camera.near = 3; this.key.shadow.camera.far = 24;
    this.rims[0].position.set(-5, 5, -7); this.rims[1].position.set(6, 3.5, -6);
    this.world.add(this.key, this.key.target, this.ambient, ...this.rims, this.lamp);

    const soft = halo();
    this.core = new Mesh(new SphereGeometry(0.042, 20, 16), new MeshBasicMaterial({ color: "#fffaf2", toneMapped: false }));
    this.haloSprite = new Sprite(velvet(new SpriteMaterial({ map: soft, color: "#fff4e4", opacity: 0.5, ...additive })));
    this.haloSprite.scale.setScalar(1.5);
    this.spark.add(this.core, this.haloSprite, this.glowLight);
    this.back = new Sprite(velvet(new SpriteMaterial({ map: soft, color: "#ffffff", opacity: 0.05, ...additive, depthTest: false })));
    this.back.renderOrder = -1;
    this.world.add(this.spark, this.back);
    for (let i = 0; i < 7; i++) {
      const m = new Sprite(new SpriteMaterial({ map: soft, color: "#eafff5", opacity: 0, ...additive }));
      m.scale.setScalar(0.42); this.motes.push(m); this.world.add(m);
    }
    this.floor = ground(this.world);
    this.computer();
  }

  private computer() {
    const shell = new MeshStandardMaterial({ color: "#2b2b31", roughness: 0.4, metalness: 0.3 });
    const back = new Mesh(new RoundedBoxGeometry(2.5, 1.66, 0.16, 5, 0.08), shell);
    back.position.y = 1.55; back.castShadow = back.receiveShadow = true;
    const foot = new Mesh(new RoundedBoxGeometry(0.22, 0.9, 0.12, 4, 0.05), shell); foot.position.set(0, 0.5, -0.06);
    const base = new Mesh(new RoundedBoxGeometry(1.05, 0.07, 0.6, 4, 0.03), shell); base.position.y = 0.035;
    for (const m of [foot, base]) m.castShadow = m.receiveShadow = true;
    this.screen = new MeshBasicMaterial({ color: "#cfd3dd", toneMapped: false });
    const glass = new Mesh(new PlaneGeometry(2.34, 1.5), this.screen); glass.position.set(0, 1.55, 0.083);
    this.monitor.add(back, foot, base, glass);
    this.monitor.position.set(1.15, 0, -0.15); this.monitor.rotation.y = -0.62; this.monitor.scale.setScalar(0.001);
    this.world.add(this.monitor);
  }
  private loadScreens() {
    if (this.screens.length) return;
    const loader = new TextureLoader();
    this.screens = ["signin", "filled", "invoices"].map((n) => { const t = loader.load(`${this.base}demo/screens/page-${n}.jpg`); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; });
    this.screen.color.set("#d5d8e0");
  }

  pok(name: string, look?: Look) {
    let p = this.poks.get(name);
    if (!p) { p = new Pok(name, look ?? CREW[name as Name] ?? CREW.pip); this.poks.set(name, p); this.world.add(p.root); }
    return p;
  }

  // Tout préparer avant de montrer quoi que ce soit : les matières se compilent en parallèle, la page reste fluide.
  async prepare(box: HTMLElement, scene: SceneName) {
    for (const name of Object.keys(scenes[scene]().cast)) { this.pok(name); await breathe(); }
    this.rect.w = box.clientWidth; this.rect.h = box.clientHeight;
  }
  async warm() { await this.renderer.compileAsync(this.world, this.camera); }

  attach(host: Host) {
    if (this.host === host) return;
    this.host = host;
    host.box.append(this.canvas);
    this.measure();
    this.scene(host.scene, true);
  }

  scene(name: SceneName, now = false) {
    if (!now && this.name === name) return;
    this.name = name; this.since = 0;
    const play: Scene = (this.play = scenes[name]());
    for (const key of Object.keys(play.cast)) this.pok(key);
    for (const [key, p] of this.poks) {
      const place = play.cast[key as Name];
      if (this.dozing && place) place.mood = "asleep";
      if (now) p.snap(place ?? { x: 0, size: 0 });
      else if (place) p.go(place);
      else if (p.home.size) p.go({ ...p.home, size: 0, delay: 0 });
    }
    if (name === "computer") this.loadScreens();
    if (now) { this.day = this.dozing ? 0.1 : play.day; this.power = this.dozing ? 0 : 1; this.monitorSize = name === "computer" ? 1 : 0; this.frame(0, true); this.place(0, true); this.sparkAt.copy(this.sparkGoal); }
  }

  measure() {
    if (!this.host) return false;
    const { box } = this.host, w = box.clientWidth, h = box.clientHeight, size = `${w} ${h} ${this.ratio}`, changed = size !== this.drawn;
    this.rect.w = w; this.rect.h = h;
    if (changed) { this.drawn = size; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); } // efface l'image
    const b = box.getBoundingClientRect();
    for (const f of Object.values(this.host.frames)) { const r = f.getBoundingClientRect(); Object.assign(f, { at: { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width, h: r.height } }); }
    return changed;
  }
  // La page a changé de taille : on remesure, et si l'image s'est effacée on la redessine tout de suite.
  resize() { if (this.measure()) { this.frame(0); this.renderer.render(this.world, this.camera); } }

  // Cadrer : la boîte de la scène remplit l'élément `frame` de la page, quelle que soit la taille du canvas.
  private frame(dt: number, now = false) {
    const { frames } = this.host!, el = frames[this.play.frame ?? "wide"] ?? Object.values(frames)[0];
    const at = (el as any).at ?? { x: this.rect.w / 2, y: this.rect.h / 2, w: this.rect.w, h: this.rect.h };
    const k = now ? 1 : ease(3.4, dt), f = this.focus, [w, h, y] = this.play.box;
    f.w = lerp(f.w, w, k); f.h = lerp(f.h, h, k); f.y = lerp(f.y, y, k); f.fx = lerp(f.fx, at.x, k); f.fy = lerp(f.fy, at.y, k); f.fw = lerp(f.fw, at.w, k); f.fh = lerp(f.fh, at.h, k);
    const ppu = Math.min(f.fw / f.w, f.fh / f.h);
    this.rect.ppu = ppu;
    const { w: W, h: H } = this.rect, cam = this.camera;
    cam.aspect = W / H;
    cam.fov = MathUtils.radToDeg(2 * Math.atan(H / (2 * FAR * ppu)));
    cam.setViewOffset(W, H, W / 2 - f.fx, H / 2 - f.fy, W, H);
    this.centre.set(0, f.y, 0);
    const drift = this.still ? 0 : 1, px = (this.pointer.x / W - 0.5) * 2, py = (this.pointer.y / H - 0.5) * 2;
    const fresh = drift * (performance.now() - this.pointer.at < 6000 ? 1 : 0);
    this.swing.x = lerp(this.swing.x, clamp(px, -1, 1) * 0.07 * fresh, now ? 1 : ease(2, dt));
    this.swing.y = lerp(this.swing.y, LIFT + clamp(py, -1, 1) * 0.035 * fresh + this.progress * 0.16, now ? 1 : ease(2, dt));
    const { x: az, y: el2 } = this.swing;
    cam.position.set(Math.sin(az) * Math.cos(el2) * FAR, f.y + Math.sin(el2) * FAR, Math.cos(az) * Math.cos(el2) * FAR);
    cam.lookAt(this.centre);
    cam.updateMatrixWorld();
  }
  private swing = new Vector2(0, LIFT);

  // Un point de l'écran (dans le canvas), ramené dans la scène à la profondeur z.
  private point(x: number, y: number, z: number, out = new Vector3()) {
    this.ray.setFromCamera(new Vector2((x / this.rect.w) * 2 - 1, 1 - (y / this.rect.h) * 2), this.camera);
    const { origin, direction } = this.ray.ray;
    return out.copy(origin).addScaledVector(direction, (z - origin.z) / direction.z);
  }

  // L'étincelle : elle suit la souris, flâne toute seule, ou joue son rôle dans la scène.
  private place(dt: number, now = false) {
    const t = this.still ? 0 : this.time, goal = this.sparkGoal, [w, h, y] = this.play.box;
    const own = performance.now() - this.pointer.at > 5000 || !this.pointer.inside || this.still;
    const held = !own && !this.play.tied;
    if (held) this.point(this.pointer.x, this.pointer.y, 2.3, goal);
    else switch (this.play.spark) {
      case "behind": goal.set(Math.sin(t * 0.3) * 1.6 + (own ? 0 : (this.pointer.x / this.rect.w - 0.5) * 5), y + h * 0.42 + Math.sin(t * 0.7) * 0.12, -2.4); break;
      case "sun": {
        // Le soleil a sa place dans la fenêtre, pas dans la scène : il traverse l'écran d'un bord à l'autre.
        const [u, v, z] = moment(clock.hour).sun;
        this.point((u + Math.sin(t * 0.31) * 0.004) * this.rect.w, (v + Math.sin(t * 0.47) * 0.006) * this.rect.h, z, goal); break;
      }
      case "above": goal.set(Math.sin(t * 0.6) * 0.9, y + h * 0.46 + Math.sin(t * 1.1) * 0.1, 1.4); break;
      case "pok": goal.set(Math.cos(t * 0.8) * 2, 1.9 + Math.sin(t * 1.3) * 0.7, 1.2 + Math.sin(t * 0.8) * 0.8); break;
      default:
        goal.set(w * (-0.2 + 0.24 * Math.sin(t * 0.42)), y + h * (0.36 + 0.07 * Math.sin(t * 0.77)), 2.5);
    }
    if (this.progress > 0.001) { goal.y -= this.progress * 7; goal.x *= 1 - this.progress; }
    if (this.play.spark !== "sun") { goal.x = clamp(goal.x, -w * 1.6, w * 1.6); goal.y = clamp(goal.y, this.progress ? -3 : 0.25, y + h * 0.9); }
    this.sparkAt.lerp(goal, now ? 1 : ease(4.2, dt));
  }

  private direct(dt: number) {
    const s = this.since, spark = this.sparkAt, panel = this.host?.panel;
    let aim = this.aim;
    if (this.play.look === "panel" && panel) {
      const r = panel.getBoundingClientRect(), b = this.host!.box.getBoundingClientRect();
      this.point(r.left - b.left + r.width * 0.4, clamp(r.top - b.top + r.height * 0.5, -200, this.rect.h + 200), 3, aim);
      // De temps en temps, il vérifie que vous suivez.
      if (s % 6 > 4.3) aim.set(0, this.centre.y + 0.6, 14);
    } else aim.copy(spark);
    for (const p of this.poks.values()) { p.target.copy(aim); p.talk = 0; }

    if (this.name === "talk") {
      // Chacun son tour, et les autres écoutent.
      const order = ["mochi", "tora", "mochi", "pip"], turn = Math.floor(s / 2.1), who = this.poks.get(order[turn % order.length])!;
      const said = s % 2.1;
      for (const n of ["pip", "mochi", "tora"]) { const p = this.poks.get(n)!; if (p !== who) p.target.set(who.at.x, who.at.y + who.centre, who.at.z + 1.6); else p.target.set(-who.at.x * 1.4, 1, 2.6); }
      if (s > 0.9) { who.talk = said < 1.6 ? 1 : 0; if (said < dt * 1.5) who.hop(0.22); }
    }
    const orbit = this.name === "remember" ? 1 : 0;
    const swap = this.name === "model" ? 1 : 0;
    this.motes.forEach((m, i) => {
      const material = m.material as SpriteMaterial;
      if (swap && i < 2) {
        // Deux modèles : quand le premier lâche, le second prend la place.
        const phase = (s % 9) / 9, first = phase < 0.5 ? 1 : 0, on = i === 0 ? first : 1 - first;
        const x = on ? 0 : i === 0 ? -1.75 : 1.75;
        const fail = phase > 0.42 && phase < 0.5 && i === 0 ? (Math.sin(s * 40) > 0 ? 1 : 0.15) : 1;
        if (i === 0) this.dark = lerp(this.dark, phase > 0.42 && phase < 0.55 ? 0.25 + 0.5 * (fail === 1 && phase < 0.5 ? 1 : 0) : 1, ease(14, dt));
        m.position.lerp(this.tmp.set(x, on ? 3.75 + Math.sin(s * 2) * 0.06 : 2.2, 0.7), ease(5, dt));
        material.color.set(i === 0 ? "#bcd0ff" : "#ffe2b0");
        material.opacity = lerp(material.opacity, (on ? 1 : 0.35) * fail, ease(12, dt)); m.scale.setScalar(lerp(m.scale.x, on ? 1.1 : 0.5, ease(6, dt)));
      } else {
        const a = (i / 7) * Math.PI * 2 + s * 0.55, r = 1.95 + 0.25 * Math.sin(s * 0.7 + i * 2);
        if (orbit) { m.position.set(Math.cos(a) * r, 1.55 + Math.sin(a * 1 + i) * 0.75, Math.sin(a) * r); material.color.set("#d8ffec"); m.scale.setScalar(0.4); }
        material.opacity = lerp(material.opacity, orbit * (0.55 + 0.3 * Math.sin(s * 2 + i * 1.7)), ease(5, dt));
      }
      m.visible = material.opacity > 0.01;
    });
    if (!swap) this.dark = lerp(this.dark, 1, ease(8, dt));
    if (swap) { const lead = this.motes[(s % 9) / 9 < 0.5 ? 0 : 1].position; spark.copy(lead); for (const p of this.poks.values()) p.target.set(lead.x, lead.y, 3); }
    this.monitorSize = lerp(this.monitorSize, this.name === "computer" ? 1 : 0, ease(7, dt));
    this.monitor.visible = this.monitorSize > 0.05;
    if (this.monitor.visible) {
      this.monitor.scale.setScalar(this.monitorSize);
      const shot = this.screens[Math.floor(s / 3) % 3];
      if (shot?.image && this.screen.map !== shot) { const first = !this.screen.map; this.screen.map = shot; if (first) this.screen.needsUpdate = true; }
      const nori = this.poks.get("nori"); if (nori && s % 6 < 4.6) nori.target.set(1.5, 1.15, 3.6);
    }
    this.lamp.position.set(0.25, 1.7, 1.9); this.lamp.intensity = 11 * this.monitorSize;
  }
  private aim = new Vector3();
  private tmp = new Vector3();

  private light(dt: number, now = false) {
    // Dans la journée, l'heure décide de tout ; ailleurs, c'est la lampe de tous les jours.
    const sky = this.play.spark === "sun" || this.name === "model" ? moment(clock.hour) : null, k = now ? 1 : ease(sky ? 5 : 2.6, dt);
    this.day = lerp(this.day, this.dozing ? 0.1 : sky ? sky.day : this.play.day, k);
    this.power = lerp(this.power, this.dozing ? 0 : sky && this.name !== "model" ? sky.power : 1, now ? 1 : ease(4, dt));
    if (sky) this.shade.setRGB(sky.light[0] / 255, sky.light[1] / 255, sky.light[2] / 255, SRGBColorSpace);
    this.tone.lerp(sky ? this.shade : LAMP, k);
    if (sky) this.shade.setRGB(sky.sky[0] / 255, sky.sky[1] / 255, sky.sky[2] / 255, SRGBColorSpace);
    this.air.lerp(sky ? this.shade : SKY, k); this.haze = lerp(this.haze, sky ? sky.haze * 1.6 : 0, k);

    const day = this.day * (1 - this.progress * 0.55) * this.dark, spark = this.sparkAt, mid = this.centre, power = this.power;
    // La grande lumière vient du côté de l'étincelle : les ombres tournent avec elle.
    const behind = this.play.spark === "behind";
    this.key.position.set(clamp(spark.x * 1.1, -6, 6) + (behind ? 1.5 : sky ? 0 : -1.2), 8.2 + clamp(spark.y - mid.y, -2, 2) * 0.7, behind ? 6 : 7.2);
    this.key.target.position.set(spark.x * 0.08, mid.y * 0.55, 0);
    this.key.angle = clamp(Math.atan((this.play.box[0] * 0.62) / 10.5), 0.3, 0.75);
    this.key.intensity = 2.9 * day; this.key.color.copy(this.tone);
    this.ambient.intensity = 0.14 + 0.62 * day; // le sol renvoie un peu de lumière sous les ventres
    this.ambient.color.copy(SKY).lerp(this.air, Math.min(0.8, this.haze * 1.4));
    this.world.environmentIntensity = 0.1 + 0.42 * day;
    this.rims[0].intensity = (behind ? 2.9 : 2.1) * (0.28 + 0.72 * day); this.rims[1].intensity = (behind ? 2.6 : 1.6) * (0.2 + 0.8 * day);
    this.rims[0].color.copy(COOL).lerp(this.air, Math.min(0.75, this.haze)); this.rims[1].color.copy(WARM).lerp(this.air, Math.min(0.85, this.haze * 1.3));
    this.glowLight.intensity = (behind ? 16 : this.name === "night" ? 5.5 : 4.2) * power; this.glowLight.color.copy(this.tone);
    for (const p of this.poks.values()) p.glow(0.3 + 0.7 * day);
    this.spark.position.copy(spark);
    const hide = this.name === "model" || this.progress > 0.9 || power < 0.02;
    const core = this.core.material as MeshBasicMaterial, ring = this.haloSprite.material as SpriteMaterial, back = this.back.material as SpriteMaterial;
    this.core.visible = !hide; core.color.copy(this.tone).lerp(this.white, 0.72); this.core.scale.setScalar((sky ? 1.7 : 1) * Math.min(1, power + 0.2));
    ring.opacity = hide ? 0 : (behind ? 0.7 : 0.42) * Math.min(1, power); ring.color.copy(this.tone);
    this.haloSprite.scale.setScalar(behind ? 3.4 : sky ? 2.4 : 1.35);
    this.back.position.set(spark.x * 0.5, mid.y + (spark.y - mid.y) * 0.3, -3); this.back.scale.set(this.play.box[0] * 2, this.play.box[1] * 2.1, 1);
    back.opacity = (behind ? 0.12 : 0.055) * (0.25 + day * 0.75); back.color.copy(this.tone);
    this.floor.uPool.value = 0.22 + day * 0.78; this.floor.uMid.value.set(spark.x * 0.16, 0.5); this.floor.uWide.value = this.play.box[0] * 0.82;
    let i = 0;
    for (const p of this.poks.values()) {
      if (p.size < 0.05 || i >= SEATS) continue;
      const seat = this.floor.uSeats.value[i] as Vector4;
      seat.set(p.at.x, p.at.z + 0.1, Math.max(0, p.at.y), p.size * 0.62);
      (this.floor.uTints.value[i] as Color).copy(this.shade.set(p.look.color)).multiplyScalar(0.25 + 0.75 * day);
      i++;
    }
    for (; i < SEATS; i++) (this.floor.uSeats.value[i] as Vector4).w = 0;
  }
  private white = new Color("#fff");
  private shade = new Color();

  tick(dt: number) {
    if (!this.host) return;
    this.adapt(dt);
    dt = clamp(dt, 0, 1 / 24); // jamais négatif : l'heure d'une image peut précéder celle du départ, et tout partirait à l'envers
    this.time += dt; this.since += dt;
    this.frame(dt); this.place(dt); this.direct(dt); this.light(dt);
    this.view.copy(this.sparkAt).applyMatrix4(this.camera.matrixWorldInverse);
    for (const p of this.poks.values()) { p.alive = this.still ? 0 : Math.min(1, p.alive + dt * 0.8); p.update(dt, this.view); }
    for (const p of this.poks.values()) if (p.root.visible) p.crowd(this.poks.values(), this.camera.matrixWorldInverse);
    this.renderer.render(this.world, this.camera);
  }

  // La lumière s'allume, et ils se réveillent l'un après l'autre.
  wake() {
    if (!this.dozing) return;
    this.dozing = false; this.since = 0; this.sparkAt.set(0.4, 8.5, 2.6);
    [...this.poks.values()].filter((p) => p.size > 0.1).sort((m, n) => n.at.y - m.at.y || Math.abs(m.at.x) - Math.abs(n.at.x)).forEach((p, i) => p.rouse(0.3 + i * 0.1));
  }
  // On éteint : ils s'endorment l'un après l'autre.
  doze() {
    if (this.dozing) return;
    this.dozing = true; this.since = 0;
    [...this.poks.values()].filter((p) => p.size > 0.1).forEach((p) => setTimeout(() => { if (this.dozing) p.home.mood = "asleep"; }, 250 + Math.random() * 1100));
  }
  // Où tombe l'étincelle dans la fenêtre : la lumière de toute la page (light.ts) part de là.
  get lantern() {
    const b = this.canvas.getBoundingClientRect(), v = this.view.copy(this.sparkAt).project(this.camera);
    return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height, on: this.power > 0.15 };
  }
  // Le dessus d'une tête, en pixels dans le canvas : c'est là qu'on accroche sa bulle.
  crown(name: string) {
    const p = this.poks.get(name);
    if (!p || p.size < 0.2) return null;
    const v = this.tmp.set(p.at.x, p.at.y + p.centre * 2.02, p.at.z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.rect.w, y: ((1 - v.y) / 2) * this.rect.h };
  }

  // La machine peine : on dessine moins fin plutôt que moins vite.
  // La machine peine : on descend d'un cran. Tout est fluide depuis un moment : on en remonte un, sauf s'il a déjà fait ramer.
  private adapt(dt: number) {
    const p = this.pace;
    if (this.still) return;
    if (dt > 0.2) { if (++p.stuck === 6) dispatchEvent(new Event("pokko:stuck")); return; } // une image longue, ça arrive ; six de suite, la 3D n'est pas pour cette machine
    p.stuck = 0;
    if (p.wait-- > 0) return;
    p.sum += dt;
    if (++p.n < 45) return;
    const mean = p.sum / p.n; p.n = p.sum = 0;
    if (mean > 0.0205) {
      p.calm = 0; if (p.climbed) p.best = p.grade + 1;
      p.climbed = false; if (p.grade < this.grades.length - 1) this.grade(p.grade + 1);
      dispatchEvent(new CustomEvent("pokko:slow", { detail: p.grade }));
    } else if (mean < 0.0178 && p.grade > p.best && ++p.calm > 5) { p.calm = 0; p.climbed = true; this.grade(p.grade - 1); }
  }
  private grade(n: number) {
    const shadow = this.key.shadow;
    this.pace.grade = n; this.pace.wait = 20; [this.ratio, fine.value] = this.grades[n];
    if (n > 1 && shadow.mapSize.x > 512) { shadow.mapSize.setScalar(512); shadow.map?.dispose(); shadow.map = null; }
    this.measure();
  }
  get sharpness() { return this.ratio; }

  // ── La souris ──
  private hit(x: number, y: number) {
    this.point(x, y, 0);
    const { origin, direction } = this.ray.ray;
    let best: Pok | null = null, close = 1e9;
    for (const p of this.poks.values()) { if (p.size < 0.1) continue; const { near, along } = p.reach(origin, direction); if (near < 1 && along < close) { best = p; close = along; } }
    return best;
  }
  over(x: number, y: number) { return this.host ? this.hit(x, y) : null; }
  onpoke: ((name: string, asleep: boolean) => void) | null = null;
  press(x: number, y: number, drag: boolean) {
    const p = this.hit(x, y);
    if (!p) return false;
    this.napping = p.home.mood === "asleep";
    if (p.home.mood === "asleep") { p.home.mood = "awake"; setTimeout(() => { if (this.name === "night" || this.dozing) p.home.mood = "asleep"; }, 2600); }
    if (drag) this.grabbed = { pok: p, from: this.point(x, y, p.at.z) };
    p.nudge(-3);
    return true;
  }
  drag(x: number, y: number) {
    if (!this.grabbed) return;
    const { pok, from } = this.grabbed, to = this.point(x, y, pok.at.z).sub(from);
    to.y = Math.max(to.y, -pok.at.y);
    pok.pull = to.clampLength(0, 2.6);
  }
  release() {
    const g = this.grabbed; this.grabbed = null;
    if (g) { const far = g.pok.pull?.length() ?? 0; g.pok.pull = null; if (far < 0.12) this.poke(g.pok); }
  }
  // Il saute de joie, et secoue ceux qui sont posés sur lui ou à côté.
  private napping = false;
  poke(p: Pok) {
    p.cheer(0.5); this.onpoke?.(p.name, this.napping || p.home.mood === "asleep"); this.napping = false;
    for (const q of this.poks.values()) {
      if (q === p || q.size < 0.1) continue;
      const dx = q.at.x - p.at.x, dy = q.at.y - p.at.y, near = Math.hypot(dx, dy) / (p.size + q.size);
      if (near > 0.75) continue;
      if (dy > 0.3) q.hop(0.3, 0.07); else { q.shove(Math.sign(dx) * 1.6); q.nudge(-1.2); }
      q.wonder = 1;
    }
  }
  pokeAt(x: number, y: number) { const p = this.hit(x, y); if (p) this.poke(p); return Boolean(p); }
  cheer() { let i = 0; for (const p of [...this.poks.values()].filter((q) => q.size > 0.1).sort((m, n) => m.at.x - n.at.x)) p.cheer(0.42, i++ * 0.055); }
  hatch(look: Look) {
    const p = this.pok("mine", look);
    p.wear(look);
    if (this.name === "hatch") { p.nudge(-4.5); p.hop(0.32); }
  }
  answer(yes: boolean) { const p = this.poks.get("pip"); if (!p || this.name !== "ask") return; if (yes) { p.cheer(0.6); } else { p.nudge(-6); p.shove(1.2); } }
}

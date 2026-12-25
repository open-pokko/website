// Un Pok vivant : il saute, s'écrase, s'étire, cligne des yeux et suit quelque chose du regard.
import { Group, MathUtils, Matrix4, Mesh, Vector3, type Color, type Vector4 } from "three";
import type { Look } from "../../data/crew";
import { bodyOf, type Body } from "./body";
import { NEAR, skin, wear, type Skin } from "./skin";

const { clamp, lerp } = MathUtils;
export type Mood = "awake" | "asleep";
export type Place = { x: number; y?: number; z?: number; size: number; yaw?: number; roll?: number; mood?: Mood; delay?: number };

const a = new Matrix4(), b = new Matrix4();
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

export class Pok {
  root = new Group();
  body!: Body;
  look!: Look;
  at = new Vector3();
  size = 0;
  home: Required<Omit<Place, "delay">> = { x: 0, y: 0, z: 0, size: 0, yaw: 0, roll: 0, mood: "awake" };
  target = new Vector3(0, 1, 9); // ce qu'il regarde
  talk = 0;
  alive = 1; // 0 : immobile, comme sur la photo ; 1 : il respire
  pull: Vector3 | null = null; // où la souris l'emmène
  private material: Skin = skin();
  private leafMaterial: Skin = skin(false);
  private mesh = new Mesh();
  private leaf = new Mesh();
  private jumps: { from: Vector3; to: Vector3; size: [number, number]; t: number; time: number; height: number }[] = [];
  private wait = 0;
  private next: (() => void) | null = null;
  private squash = { x: 0, v: 0 };
  private lean = { x: 0, v: 0 };
  private off = new Vector3();
  private offSpeed = new Vector3();
  private turn = 0; private tilt = 0; private yaw = 0; private roll = 0;
  private open = 1; private happy = 0; private joy = 0; private blink = 2; private lid = 0;
  private idle = 3; private glance = new Vector3(); private cock = 0; private wide = 0; private sleep = 0;
  wonder = 0; // surpris ou curieux : les yeux s'agrandissent, le temps que ça passe
  private clock: number;
  private speed = 0;

  constructor(public name: string, look: Look) {
    let seed = 7;
    for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) % 997;
    this.clock = seed; this.blink = 1 + (seed % 40) / 10; this.idle = 1.5 + (seed % 60) / 12;
    this.root.matrixAutoUpdate = false;
    this.mesh.material = this.material; this.leaf.material = this.leafMaterial;
    this.leaf.matrixAutoUpdate = false;
    for (const m of [this.mesh, this.leaf]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
    this.root.add(this.mesh, this.leaf);
    this.mesh.matrixAutoUpdate = false;
    this.wear(look);
  }

  wear(look: Look) {
    this.look = look;
    this.body = bodyOf(look.shape);
    this.mesh.geometry = this.body.geometry;
    this.leaf.visible = Boolean(this.body.sprout);
    if (this.body.sprout) this.leaf.geometry = this.body.sprout;
    wear(this.material, look, this.body.origin);
    wear(this.leafMaterial, look);
  }

  get centre() { return this.size * this.body.centre; }
  get busy() { return this.jumps.length > 0 || this.wait > 0; }

  // Se poser quelque part, tout de suite.
  snap(p: Place) {
    this.home = { y: 0, z: 0, yaw: 0, roll: 0, mood: "awake", ...p };
    this.at.set(p.x, p.y ?? 0, p.z ?? 0); this.size = p.size; this.yaw = p.yaw ?? 0; this.roll = p.roll ?? 0;
    this.jumps = []; this.wait = 0; this.next = null; this.pull = null;
    this.squash.x = this.squash.v = this.lean.x = this.lean.v = 0;
    this.off.set(0, 0, 0); this.offSpeed.set(0, 0, 0);
    this.open = p.mood === "asleep" ? 0 : 1; this.sleep = p.mood === "asleep" ? 1 : 0;
  }

  // Y aller en sautant. Un Pok absent (taille 0) surgit ou disparaît sur place.
  go(p: Place) {
    const was = this.home;
    this.home = { y: 0, z: 0, yaw: 0, roll: 0, mood: "awake", ...p };
    const { x, y, z, size } = this.home;
    if (Math.abs(was.x - x) + Math.abs(was.y - y) + Math.abs(was.z - z) < 0.01 && Math.abs(was.size - size) < 0.01) return;
    const start = () => {
      if (this.size < 0.05) this.at.set(x, y, z);
      const from = this.at.clone(), to = new Vector3(x, y, z), far = from.distanceTo(to);
      const count = Math.max(1, Math.round(far / 2.4));
      const sizes = [this.size, size];
      this.jumps = Array.from({ length: count }, (_, i) => ({
        from: from.clone().lerp(to, i / count), to: from.clone().lerp(to, (i + 1) / count),
        size: [lerp(sizes[0], sizes[1], i / count), lerp(sizes[0], sizes[1], (i + 1) / count)] as [number, number],
        t: 0, time: 0.42 + 0.05 * Math.min(far / count, 3), height: 0.55 + 0.22 * (far / count),
      }));
      this.squash.v -= 5;
    };
    this.wait = p.delay ?? 0;
    if (this.wait) this.next = start; else start();
  }

  hop(height = 0.45, delay = 0) {
    if (this.busy || this.size < 0.1) return;
    const start = () => {
      this.squash.v -= 5;
      this.jumps.push({ from: this.at.clone(), to: this.at.clone(), size: [this.size, this.size], t: 0, time: 0.3 + height * 0.35, height });
    };
    this.wait = delay;
    if (delay) this.next = start; else start();
  }
  // Tiré du sommeil : il ouvre de grands yeux et fait un petit bond.
  rouse(delay = 0) {
    const up = () => { this.home.mood = "awake"; this.wonder = 1.4; this.hop(0.3); };
    if (delay) { this.wait = delay; this.next = up; } else up();
  }
  cheer(height = 0.5, delay = 0) { this.joy = 1.1 + delay; this.hop(height, delay); }
  nudge(force: number) { this.squash.v += force; }
  shove(force: number) { this.lean.v += force; }

  update(dt: number, spark: Vector3) {
    this.clock += dt;
    if (this.wait > 0 && (this.wait -= dt) <= 0) { this.wait = 0; this.next?.(); this.next = null; }

    // Les sauts : une cloche, étiré en montant, écrasé en retombant.
    let stretch = 0, push = 0;
    const jump = this.jumps[0];
    if (jump) {
      jump.t = Math.min(1, jump.t + dt / jump.time);
      const t = jump.t;
      this.at.lerpVectors(jump.from, jump.to, t);
      this.at.y += jump.height * 4 * t * (1 - t);
      this.size = lerp(jump.size[0], jump.size[1], t * t * (3 - 2 * t));
      stretch = Math.abs(1 - 2 * t) * 0.16;
      push = (jump.to.x - jump.from.x) * 0.1 * Math.sin(Math.PI * t);
      if (t >= 1) { this.jumps.shift(); this.squash.v -= 3.4; this.lean.v += (jump.to.x - jump.from.x) * 0.9; }
    } else this.size = lerp(this.size, this.home.size, ease(10, dt));

    // Tiré par la souris, puis lâché : un ressort.
    if (this.pull) this.off.lerp(this.pull, ease(16, dt)), this.offSpeed.set(0, 0, 0);
    else if (this.off.lengthSq() + this.offSpeed.lengthSq() > 1e-6) {
      this.offSpeed.addScaledVector(this.off, -130 * dt).multiplyScalar(Math.exp(-9 * dt));
      this.off.addScaledVector(this.offSpeed, dt);
      if (this.at.y + this.off.y < this.home.y && this.offSpeed.y < 0) { this.squash.v += this.offSpeed.y * 0.35; this.offSpeed.y *= -0.3; this.off.y = this.home.y - this.at.y; }
    }
    const speed = this.offSpeed.x * 0.03 + (this.pull ? (this.pull.x - this.off.x) * 0.35 : 0);

    for (const [s, k, c] of [[this.squash, 260, 13], [this.lean, 150, 9]] as const) { s.v += (-k * s.x - c * s.v) * dt; s.x = clamp(s.x + s.v * dt, -0.34, 0.34); }

    const asleep = this.home.mood === "asleep";
    const breath = Math.sin(this.clock * (asleep ? 1.3 : 2.1)) * (asleep ? 0.028 : 0.011) * this.alive;
    const tall = (1 + this.squash.x + breath) * (1 + stretch);
    const wide = 1 / Math.sqrt(tall);

    // Rien à faire : il jette un œil ailleurs, penche la tête, sautille. Chacun à son moment.
    this.wonder = Math.max(0, this.wonder - dt); this.idle -= dt * this.alive;
    if (this.idle < 0) {
      this.idle = 2.5 + Math.random() * 5;
      const dice = Math.random();
      if (!asleep && dice < 0.45) this.glance.set((Math.random() - 0.5) * 9, (Math.random() - 0.35) * 3, 0);
      else if (!asleep && dice < 0.75) { this.cock = (Math.random() < 0.5 ? -1 : 1) * 0.13; this.wonder = 1.3; }
      else if (!asleep && dice < 0.9 && !this.busy) this.nudge(-2.6); // un petit rebond sur place
    }
    this.glance.multiplyScalar(Math.exp(-dt * 0.8)); this.cock *= Math.exp(-dt * 0.9);
    // Le regard : la tête tourne un peu, le visage glisse dessus, les yeux arrivent avant.
    const dx = this.target.x + this.glance.x - this.at.x - this.off.x, dy = this.target.y + this.glance.y - this.at.y - this.off.y - this.centre, dz = Math.max(1.6, this.target.z - this.at.z);
    const turn = asleep ? 0.35 : clamp(dx / dz / 1.15, -1, 1), tilt = asleep ? -0.5 : clamp(dy / dz / 1.15, -1, 1);
    this.turn = lerp(this.turn, turn, ease(7, dt)); this.tilt = lerp(this.tilt, tilt, ease(7, dt));
    this.yaw = lerp(this.yaw, this.home.yaw + this.turn * 0.3, ease(5, dt));
    this.roll = lerp(this.roll, this.home.roll + this.cock, ease(5, dt));

    // Les paupières.
    this.blink -= dt * this.alive; // pas de clin d'œil sur les photos
    if (this.blink < 0) { this.lid = 1; this.blink = Math.random() < 0.18 ? 0.22 : 2 + Math.random() * 4.5; }
    this.lid = Math.max(0, this.lid - dt / 0.16);
    this.open = lerp(this.open, asleep ? 0 : 1, ease(asleep ? 4 : 12, dt));
    this.joy = Math.max(0, this.joy - dt);
    this.happy = lerp(this.happy, this.joy > 0 && this.joy < 1.2 ? 1 : 0, ease(18, dt));
    const face = this.material.face;
    face.uOpen.value = this.open * (1 - Math.sin(this.lid * Math.PI) * 0.94);
    this.sleep = lerp(this.sleep, asleep ? 1 : 0, ease(asleep ? 3 : 14, dt)); face.uSleep.value = this.sleep > 0.5 ? 1 : 0;
    this.wide = lerp(this.wide, this.wonder > 0 ? 1 : 0, ease(12, dt)); face.uOpen.value *= 1 + this.wide * 0.14;
    face.uShine.value.set(-0.24 + this.turn * 0.2, -0.4 - this.tilt * 0.1);
    face.uHappy.value = this.happy > 0.5 ? 1 : 0;
    face.uTalk.value = lerp(face.uTalk.value, this.talk ? Math.abs(Math.sin(this.clock * 9.5) * Math.sin(this.clock * 5.3)) * 0.9 + 0.1 : 0, ease(26, dt));
    const [ex, ey] = this.body.eye;
    face.uGaze.value.set(20 + (ex - 20) * this.turn, ey - this.tilt * 2.3);
    face.uTurn.value = this.turn;

    // Corps : posé sur ses pieds, penché, écrasé, tourné autour de son centre.
    const c = this.body.centre, s = this.size;
    this.root.visible = s > 0.02;
    if (!this.root.visible) return;
    const leaning = this.lean.x + push + speed;
    this.root.matrix.makeTranslation(this.at.x + this.off.x, this.at.y + this.off.y, this.at.z)
      .multiply(a.set(1, leaning, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1))
      .multiply(a.makeScale(s * wide, s * tall, s * wide));
    this.mesh.matrix.makeTranslation(0, c, 0)
      .multiply(a.makeRotationY(this.yaw)).multiply(a.makeRotationX(-this.tilt * 0.14)).multiply(a.makeRotationZ(this.roll)).multiply(a.makeTranslation(0, -c, 0));
    if (this.leaf.visible) {
      this.speed = lerp(this.speed, this.squash.v * 0.05 - leaning * 1.4, ease(10, dt));
      const wave = Math.sin(this.clock * 1.7) * 0.07 * this.alive + this.speed;
      this.leaf.matrix.copy(this.mesh.matrix).multiply(b.makeTranslation(this.body.stem.x, this.body.stem.y - 0.012, 0)).multiply(b.makeRotationZ(wave)).multiply(b.makeRotationY(-0.35)).multiply(b.makeScale(1.12, 1.12, 1.12));
    }
    this.material.face.uSpark.value.copy(spark); this.leafMaterial.face.uSpark.value.copy(spark);
  }

  // Ses voisins les plus proches : leur ombre et leur couleur se posent sur lui.
  crowd(others: Iterable<Pok>, view: Matrix4) {
    const close = [...others].filter((q) => q !== this && q.root.visible).map((q) => ({ q, d: q.at.distanceTo(this.at) - q.size * 0.4 })).sort((m, n) => m.d - n.d);
    const { uNear, uNearTint } = this.material.face;
    for (let i = 0; i < NEAR; i++) {
      const spot = uNear.value[i] as Vector4, q = close[i]?.q;
      if (!q) { spot.w = 0; continue; }
      this.seat.set(q.at.x + q.off.x, q.at.y + q.off.y + q.centre, q.at.z).applyMatrix4(view);
      spot.set(this.seat.x, this.seat.y, this.seat.z, q.size * 0.4); (uNearTint.value[i] as Color).copy(q.material.color);
    }
  }
  private seat = new Vector3();

  glow(amount: number) { this.material.face.uGlow.value = this.leafMaterial.face.uGlow.value = amount; }

  // La distance d'un rayon à son ventre (en proportion de sa taille) : sous 1, on le touche.
  reach(origin: Vector3, direction: Vector3) {
    const c = new Vector3(this.at.x + this.off.x, this.at.y + this.off.y + this.centre, this.at.z).sub(origin);
    const along = c.dot(direction);
    return { near: Math.sqrt(Math.max(0, c.lengthSq() - along * along)) / (this.size * 0.42), along };
  }
  dispose() { this.material.dispose(); this.leafMaterial.dispose(); }
}

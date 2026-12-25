// Les décors de la page ([data-stage]) et ce qui s'y passe. Chargé après tout le reste.
import type { Look } from "../../data/crew";
import { SAYS } from "../../data/says";
import { follow } from "../light";
import { scenes, type SceneName } from "./scenes";
import { Stage, type Host } from "./stage";

export async function start(base: string) {
  const page = document.documentElement.classList;
  const narrow = matchMedia("(max-width: 980px)"), small = matchMedia("(max-width: 640px)").matches;
  const fit = (name: string) => (narrow.matches && `${name}_small` in scenes ? `${name}_small` : name) as SceneName;
  const stage = await Stage.build(base, small);
  if (import.meta.env.DEV) Object.assign(window, { stage });

  const hosts = [...document.querySelectorAll<HTMLElement>("[data-stage]")].map((el): Host & { seen: number; play: string } => ({
    el, box: el.querySelector<HTMLElement>("[data-box]")!, play: el.dataset.stage!, scene: fit(el.dataset.stage!), seen: 0,
    frames: Object.fromEntries([...el.querySelectorAll<HTMLElement>("[data-frame]")].map((f) => [f.dataset.frame!, f])),
  }));
  const shown = () => hosts.reduce<(typeof hosts)[number] | null>((best, h) => (h.seen > (best?.seen ?? 0) ? h : best), null);

  // L'acte au milieu de l'écran dit quelle scène jouer.
  const acts = [...document.querySelectorAll<HTMLElement>("[data-act]")];
  const perform = (act: HTMLElement) => {
    const host = hosts.find((h) => h.el.contains(act))!;
    host.scene = fit((host.play = act.dataset.act!));
    host.panel = act.querySelector<HTMLElement>(".panel");
    if (stage.host === host) stage.scene(host.scene);
    rail.dataset.now = act.dataset.act;
  };
  // Les noms de l'équipe suivent la bande : ils passent dans le décor qui reste à l'écran.
  const rail = document.querySelector<HTMLElement>(".rail")!;
  rail.querySelector(".frame.wide")!.append(document.querySelector("#names")!);
  // Une tablette qu'on tourne : cinq Poks ou sept, comme leurs noms.
  narrow.addEventListener("change", () => { for (const h of hosts) h.scene = fit(h.play); if (stage.host) stage.scene(stage.host.scene); });
  let ready = false, lost = false, frame = 0, last = 0, scroll = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const dt = Math.max(0, now - last) / 1000; last = now;
    if (stage.host === hosts[0]) { scroll += (Math.min(1, scrollY / Math.max(1, hosts[0].el.offsetHeight)) - scroll) * Math.min(1, dt * 9); stage.progress = scroll; } else stage.progress = 0;
    stage.tick(dt);
    const { x, y, on } = stage.lantern;
    follow(on ? { x, y } : null);
    if (talker) { const at = stage.crown(talker); if (at) bubble.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`; }
  };
  const wake = () => {
    const host = shown();
    if (ready && host && !document.hidden) {
      if (stage.host !== host) { if (page.contains("dark")) lights(true); stage.attach(host); if (!lost) host.el.classList.add("live"); }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
    } else if (frame) { cancelAnimationFrame(frame); frame = 0; follow(null); }
  };

  // Le navigateur reprend parfois la carte graphique, le temps d'une veille : les photos la remplacent. Et si la 3D rame pour de bon, elles restent.
  const photos = () => { for (const h of hosts) h.el.classList.remove("live"); };
  stage.canvas.addEventListener("webglcontextlost", () => { lost = true; photos(); });
  stage.canvas.addEventListener("webglcontextrestored", () => { lost = false; hosts.find((h) => h === stage.host)?.el.classList.add("live"); });
  addEventListener("pokko:stuck", () => { ready = false; wake(); photos(); page.remove("three", "awake", "dark", "can-poke"); }, { once: true });

  // On en touche un : il a quelque chose à dire. Une seule bulle pour toute la page, accrochée à sa tête.
  const bubble = Object.assign(document.createElement("div"), { className: "says" }), words = bubble.appendChild(document.createElement("span"));
  let talker = "", hush = 0; const told: Record<string, number> = {};
  stage.onpoke = (name, asleep) => {
    page.add("poked");
    const lines = asleep ? SAYS.asleep : SAYS[name] ?? SAYS.mine, n = (told[name] = (told[name] ?? -1) + 1);
    words.textContent = lines[n % lines.length]; talker = name;
    stage.host!.box.append(bubble);
    bubble.classList.remove("on"); void bubble.offsetWidth; bubble.classList.add("on");
    clearTimeout(hush); hush = window.setTimeout(() => { bubble.classList.remove("on"); setTimeout(() => { if (!bubble.classList.contains("on")) talker = ""; }, 300); }, 2600);
  };

  // Les grosses étapes (compiler les matières) se font sans bloquer, derrière la photo.
  stage.dozing = true;
  await stage.prepare(hosts[0].box, hosts[0].scene);
  await stage.warm();
  ready = true;
  page.add("three");
  // Le temps que le plateau prenne la place de sa photo, puis on allume.
  const hint = document.querySelector<HTMLElement>(".hint")!, knob = hint.querySelector("button")!;
  const lights = (on: boolean) => {
    if (on) stage.wake(); else { stage.doze(); bubble.classList.remove("on"); }
    page.toggle("awake", on); page.toggle("dark", !on);
    hint.querySelector("span")!.textContent = on ? "Go on, poke one. Or" : "Shhh.";
    knob.textContent = on ? "turn off the lights" : "Turn the lights back on";
  };
  setTimeout(() => lights(true), 650);
  knob.addEventListener("click", () => lights(page.contains("dark")));

  const near = new IntersectionObserver((entries) => {
    for (const e of entries) hosts.find((h) => h.box === e.target)!.seen = e.isIntersecting ? Math.max(0.001, e.intersectionRatio) : 0;
    wake();
  }, { rootMargin: "60px", threshold: [0, 0.25, 0.5, 0.75, 1] });
  for (const h of hosts) near.observe(h.box);
  const middle = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) perform(e.target as HTMLElement); }, { rootMargin: "-50% 0px -50% 0px" });
  for (const a of acts) middle.observe(a);
  document.addEventListener("visibilitychange", wake);
  const fitted = new ResizeObserver(() => stage.resize());
  for (const el of [document.documentElement, ...hosts.map((h) => h.box)]) fitted.observe(el);

  // ── La souris et le doigt ──
  let box = { left: 0, top: 0 };
  const track = (e: PointerEvent) => {
    if (!stage.host) return;
    const b = (box = stage.host.box.getBoundingClientRect());
    stage.pointer = { x: e.clientX - b.left, y: e.clientY - b.top, at: performance.now(), inside: e.clientY > b.top && e.clientY < b.bottom };
  };
  const free = (e: Event) => !(e.target as Element).closest("a, button, input, textarea, select, iframe, .panel, .nav, .window, .lede, [role=tab]");
  let held = false, shownHand = false;
  addEventListener("pointermove", (e) => {
    track(e);
    if (held) stage.drag(stage.pointer.x, stage.pointer.y);
    else if (e.pointerType === "mouse" && stage.host && frame) {
      const on = stage.pointer.inside && free(e) && Boolean(stage.over(stage.pointer.x, stage.pointer.y));
      if (on !== shownHand) { shownHand = on; page.toggle("can-poke", on); }
    }
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button || !frame || !free(e)) return;
    track(e);
    if (stage.press(stage.pointer.x, stage.pointer.y, true)) { held = true; e.preventDefault(); page.add("poking"); }
  });
  const drop = () => { if (held) { held = false; stage.release(); page.remove("poking"); } };
  addEventListener("pointerup", drop); addEventListener("blur", drop);
  document.addEventListener("pointerleave", () => { stage.pointer.inside = false; });
  // Au doigt, un simple toucher : glisser reste le défilement de la page.
  addEventListener("click", (e) => {
    if ((e as PointerEvent).pointerType === "mouse" || !frame || !stage.host || !free(e)) return;
    box = stage.host.box.getBoundingClientRect();
    stage.pokeAt(e.clientX - box.left, e.clientY - box.top);
  });
  for (const cta of document.querySelectorAll("[data-cheer]")) cta.addEventListener("pointerenter", () => frame && stage.cheer());

  // Ce que disent les cartes de l'app (cards/entry.tsx).
  addEventListener("pokko:hatch", (e) => stage.hatch((e as CustomEvent<Look>).detail));
  addEventListener("pokko:answer", (e) => stage.answer((e as CustomEvent<boolean>).detail));
  const made = (window as any).pokkoHatched; if (made) stage.hatch(made);
  return stage;
}

// Les décors de la page ([data-stage]) et ce qui s'y passe. Chargé après tout le reste.
import type { Look } from "../../data/crew";
import { scenes, type SceneName } from "./scenes";
import { Stage, type Host } from "./stage";

export async function start(base: string) {
  const narrow = matchMedia("(max-width: 980px)"), small = matchMedia("(max-width: 640px)").matches;
  const fit = (name: string) => (narrow.matches && `${name}_small` in scenes ? `${name}_small` : name) as SceneName;
  const stage = await Stage.build(base, small);
  if (import.meta.env.DEV) Object.assign(window, { stage });

  const hosts = [...document.querySelectorAll<HTMLElement>("[data-stage]")].map((el): Host & { seen: number; first: string } => ({
    el, box: el.querySelector<HTMLElement>("[data-box]")!, first: el.dataset.stage!, scene: fit(el.dataset.stage!), seen: 0,
    frames: Object.fromEntries([...el.querySelectorAll<HTMLElement>("[data-frame]")].map((f) => [f.dataset.frame!, f])),
  }));
  const shown = () => hosts.reduce<(typeof hosts)[number] | null>((best, h) => (h.seen > (best?.seen ?? 0) ? h : best), null);

  // L'acte au milieu de l'écran dit quelle scène jouer.
  const acts = [...document.querySelectorAll<HTMLElement>("[data-act]")];
  const perform = (act: HTMLElement) => {
    const host = hosts.find((h) => h.el.contains(act))!;
    host.scene = fit(act.dataset.act!);
    host.panel = act.querySelector<HTMLElement>(".panel");
    if (stage.host === host) stage.scene(host.scene);
  };
  let ready = false, frame = 0, last = 0, scroll = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const dt = (now - last) / 1000; last = now;
    if (stage.host === hosts[0]) { scroll += (Math.min(1, scrollY / Math.max(1, hosts[0].el.offsetHeight)) - scroll) * Math.min(1, dt * 9); stage.progress = scroll; } else stage.progress = 0;
    stage.tick(dt);
  };
  const wake = () => {
    const host = shown();
    if (ready && host && !document.hidden) {
      if (stage.host !== host) { stage.attach(host); host.el.classList.add("live"); }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
    } else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  };

  // Les grosses étapes (compiler les matières) se font sans bloquer, derrière la photo.
  await stage.prepare(hosts[0].box, hosts[0].scene);
  await stage.warm();
  ready = true;
  document.documentElement.classList.add("three");

  const near = new IntersectionObserver((entries) => {
    for (const e of entries) hosts.find((h) => h.box === e.target)!.seen = e.isIntersecting ? Math.max(0.001, e.intersectionRatio) : 0;
    wake();
  }, { rootMargin: "60px", threshold: [0, 0.25, 0.5, 0.75, 1] });
  for (const h of hosts) near.observe(h.box);
  const middle = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) perform(e.target as HTMLElement); }, { rootMargin: "-50% 0px -50% 0px" });
  for (const a of acts) middle.observe(a);
  document.addEventListener("visibilitychange", wake);
  new ResizeObserver(() => stage.host && stage.measure()).observe(document.documentElement);
  for (const h of hosts) new ResizeObserver(() => stage.host === h && stage.measure()).observe(h.box);

  // ── La souris et le doigt ──
  let box = { left: 0, top: 0 };
  const track = (e: PointerEvent) => {
    if (!stage.host) return;
    const b = (box = stage.host.box.getBoundingClientRect());
    stage.pointer = { x: e.clientX - b.left, y: e.clientY - b.top, at: performance.now(), inside: e.clientY > b.top && e.clientY < b.bottom };
  };
  const free = (e: Event) => !(e.target as Element).closest("a, button, input, textarea, select, iframe, .panel, .nav, .window, [role=tab]");
  let held = false, shownHand = false;
  addEventListener("pointermove", (e) => {
    track(e);
    if (held) stage.drag(stage.pointer.x, stage.pointer.y);
    else if (e.pointerType === "mouse" && stage.host && frame) {
      const on = stage.pointer.inside && free(e) && Boolean(stage.over(stage.pointer.x, stage.pointer.y));
      if (on !== shownHand) { shownHand = on; document.documentElement.classList.toggle("can-poke", on); }
    }
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button || !frame || !free(e)) return;
    track(e);
    if (stage.press(stage.pointer.x, stage.pointer.y, true)) { held = true; e.preventDefault(); document.documentElement.classList.add("poking"); }
  });
  const drop = () => { if (held) { held = false; stage.release(); document.documentElement.classList.remove("poking"); } };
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

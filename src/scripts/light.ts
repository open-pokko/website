// Une seule lumière pour toute la page. Quand la bande 3D est à l'écran, c'est son étincelle (follow) ; sinon elle suit
// la souris, et sans souris elle descend avec le défilement. Les bords ([.edge]) et les grands titres ([.lit])
// s'éclairent quand elle passe près d'eux, et les Poks dessinés la regardent.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hover = matchMedia("(hover: hover)").matches;
export const light = { x: -1, y: 0 }; // placée à la première image : lire la taille de la page ici la bloquerait

const lit = new Map<HTMLElement, string>(), lookers = new Map<Element, { turn: number; tilt: number; face: SVGGElement; eye: number[] }>();
const clamp = (v: number) => Math.max(-1, Math.min(1, v));
let mouse: { x: number; y: number } | null = null, lead: { x: number; y: number } | null = null, frame = 0, lamp: HTMLElement | null;

function goal() {
  if (lead) return lead;
  if (mouse) return mouse;
  return { x: innerWidth * (0.5 + 0.42 * Math.sin(scrollY / 620 + 0.6)), y: innerHeight * (0.42 + 0.2 * Math.cos(scrollY / 910)) };
}
function move() {
  frame = 0;
  const to = goal(), k = lead ? 0.5 : 0.13;
  if (light.x < 0) Object.assign(light, to);
  light.x += (to.x - light.x) * k; light.y += (to.y - light.y) * k;
  // Tout lire, puis tout écrire.
  // Une grande lettre se repeint en entier : sa lumière, très large, avance par pas de huit pixels, et ça ne se voit pas.
  const edges = [...lit].map(([el, was]) => { const r = el.getBoundingClientRect(), step = el.classList.contains("edge") ? 1 : 8, at = (v: number) => `${Math.round(v / step) * step}px`; return [el, was, at(light.x - r.left), at(light.y - r.top)] as const; });
  const faces = [...lookers].map(([el, now]) => [el.getBoundingClientRect(), now] as const);
  if (lamp) lamp.style.transform = `translate3d(${light.x.toFixed(1)}px, ${light.y.toFixed(1)}px, 0)`;
  for (const [el, was, x, y] of edges) if (was !== x + y) { lit.set(el, x + y); el.style.setProperty("--x", x); el.style.setProperty("--y", y); }
  for (const [r, now] of faces) {
    const turn = clamp((light.x - r.left - r.width / 2) / 260), tilt = clamp((light.y - r.top - r.height / 2) / 260) * 2.4;
    if (Math.abs(turn - now.turn) + Math.abs(tilt - now.tilt) < 0.01) continue;
    now.turn += (turn - now.turn) * 0.2; now.tilt += (tilt - now.tilt) * 0.2;
    const [x, y] = now.eye;
    now.face.setAttribute("transform", `translate(${(20 + (x - 20) * now.turn).toFixed(2)} ${(y + now.tilt).toFixed(2)}) rotate(${(-8 * now.turn).toFixed(1)})`);
  }
  if (Math.abs(to.x - light.x) + Math.abs(to.y - light.y) > 0.6) ask();
}
const ask = () => { frame ||= requestAnimationFrame(move); };
// L'étincelle prend la main, ou la rend (null).
export function follow(at: { x: number; y: number } | null) { lead = at; if (!reduced) ask(); }

export function shine() {
  lamp = document.querySelector(".lamp");
  const near = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) isIntersecting ? lit.set(target as HTMLElement, "") : lit.delete(target as HTMLElement);
    ask();
  }, { rootMargin: "80px" });
  document.querySelectorAll<HTMLElement>(".edge, .lit, .clock").forEach((el) => near.observe(el));
  if (reduced) return;
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) { lookers.delete(target); continue; }
      const face = target.querySelector<SVGGElement>(".gaze")!;
      lookers.set(target, { turn: 1, tilt: 0, face, eye: face.dataset.eye!.split(",").map(Number) });
    }
    ask();
  });
  document.querySelectorAll("[data-look]").forEach((el) => seen.observe(el));
  if (hover) {
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouse = { x: e.clientX, y: e.clientY }; ask(); } }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse = null; ask(); });
  }
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask, { passive: true });
}

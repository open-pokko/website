import { BODIES, EYES, MOUTHS } from "./poks.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, html !== undefined ? { innerHTML: html } : {});

document.documentElement.classList.add("js");

// La bande : forme, couleur, yeux, bouche.
const CREW = {
  pip: ["pebble", "#FF6B4A", "capsules", "smile"],
  mochi: ["hexagon", "#3B82F6", "capsules", "none"],
  tora: ["cloud", "#F59E0B", "round", "none"],
  kumo: ["leaf", "#10B981", "capsules", "smile"],
  nori: ["squircle", "#8B5CF6", "sleepy", "none"],
  white: ["circle", "#F4F4F5", "sleepy", "none"],
  green: ["squircle", "#10B981", "capsules", "grin"],
  violet: ["squircle", "#8B5CF6", "wink", "none"],
  heart: ["heart", "#EC4899", "round", "smile"],
  red: ["circle", "#EF4444", "cyclops", "none"],
  cyan: ["circle", "#06B6D4", "dots", "none"],
  chirp: ["drop", "#06B6D4", "capsules", "o"],
};

// Un Pok : une forme pleine, le visage découpé dedans. `turn` va de -1 (regarde à gauche) à 1 (à droite).
let uid = 0;
const gaze = ([x, y], turn = 1, tilt = 0) => `translate(${(20 + (x - 20) * turn).toFixed(2)} ${(y + tilt).toFixed(2)}) rotate(${(-8 * turn).toFixed(1)})`;
function draw([shape, color, eyes, mouth]) {
  const id = `pok${++uid}`;
  const { d, eye } = BODIES[shape];
  return `<svg viewBox="0 0 40 40"><mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="60" height="60"><path fill="#fff" d="M-10-10h60v60h-60z"/><g class="gaze" data-eye="${eye}" transform="${gaze(eye)}" fill="#000" stroke="#000">${EYES[eyes]}${MOUTHS[mouth]}</g></mask><path d="${d}" fill="${color}" mask="url(#${id})"/></svg>`;
}
function paint(root = document) {
  for (const node of root.querySelectorAll("[data-pok]")) {
    if (node.dataset.done) continue;
    node.innerHTML = draw(CREW[node.dataset.pok]);
    node.style.setProperty("--blink", `${-Math.random() * 5}s`);
    node.dataset.done = "1";
  }
}
paint();

// Les Poks à l'écran suivent la souris du regard, et sautent quand on les touche.
const lookers = new Map();
const onScreen = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting ? lookers.set(e.target, lookers.get(e.target) ?? { turn: 1, tilt: 0 }) : lookers.delete(e.target);
});
document.querySelectorAll("[data-look]").forEach((n) => onScreen.observe(n));
if (!reduced && matchMedia("(hover: hover)").matches) {
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  let mouse = null, frame = 0;
  const follow = () => {
    frame = 0;
    let moving = false;
    const boxes = [...lookers.keys()].map((n) => n.getBoundingClientRect());
    [...lookers].forEach(([node, now], i) => {
      const turn = clamp((mouse.x - boxes[i].left - boxes[i].width / 2) / 260);
      const tilt = clamp((mouse.y - boxes[i].top - boxes[i].height / 2) / 260) * 2.4;
      if (Math.abs(turn - now.turn) + Math.abs(tilt - now.tilt) < 0.01) return;
      now.turn += (turn - now.turn) * 0.16; now.tilt += (tilt - now.tilt) * 0.16; moving = true;
      const g = $(".gaze", node);
      g?.setAttribute("transform", gaze(g.dataset.eye.split(",").map(Number), now.turn, now.tilt));
    });
    if (moving) frame = requestAnimationFrame(follow);
  };
  addEventListener("pointermove", (e) => { mouse = { x: e.clientX, y: e.clientY }; frame ||= requestAnimationFrame(follow); }, { passive: true });
}
const hop = (node) => { node.classList.remove("hop"); void node.offsetWidth; node.classList.add("hop"); };
$(".crowd").addEventListener("pointerdown", (e) => { const node = e.target.closest(".pok"); if (node) hop(node); });

// Apparition au défilement, barre du haut.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}, { threshold: 0.12 });
for (const node of document.querySelectorAll(".reveal")) seen.observe(node);
const nav = $(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });

// ── La démo : l'app entière, dans un cadre (demo.html) ──────
// Trois scènes s'y jouent d'elles-mêmes, jusqu'à ce qu'on y touche.
const stage = $("#stage");
const tabs = [...stage.querySelectorAll(".scenes button")];
const LASTS = [17, 17, 20]; // secondes, pour la barre de chaque scène
let demo = null, ready = false, visible = false, auto = true, scene = -1, queued = 0;
function play(index) {
  queued = index;
  if (!ready || !visible) return;
  queued = null;
  scene = index;
  tabs.forEach((t, i) => t.setAttribute("aria-selected", String(i === index)));
  const bar = $("i", tabs[index]); // relancer la barre de progression
  bar.replaceWith(bar.cloneNode());
  tabs[index].style.setProperty("--dur", `${LASTS[index]}s`);
  stage.classList.remove("yours");
  demo.contentWindow.postMessage({ play: index }, location.origin);
}
tabs.forEach((t, i) => t.addEventListener("click", () => { auto = !reduced; play(i); }));
addEventListener("message", (e) => {
  if (!demo || e.source !== demo.contentWindow || e.origin !== location.origin) return;
  if (e.data.pokko === "ready") { ready = true; demo.classList.add("on"); if (queued !== null) play(queued); }
  if (e.data.pokko === "yours") { auto = false; stage.classList.add("yours"); }
  if (e.data.pokko === "next" && auto && !reduced) play((scene + 1) % tabs.length);
});
new IntersectionObserver((e) => { visible = e.at(-1).isIntersecting; if (visible && queued !== null) play(queued); }, { threshold: 0.25 }).observe(stage);
const load = new IntersectionObserver((e) => {
  if (!e[0].isIntersecting) return;
  load.disconnect();
  demo = Object.assign(el("iframe"), { title: "Open-Pokko, live demo", src: "demo.html" });
  $(".app", stage).append(demo);
}, { rootMargin: "600px" });
load.observe(stage);

// ── Les cartes du chat : les composants de l'app (demo/cards.js), chargés à l'approche ──
const near = new IntersectionObserver(async (entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    near.unobserve(target);
    const { mount } = await import("./demo/cards.js");
    mount(target);
    target.classList.add("on");
  }
}, { rootMargin: "300px" });
document.querySelectorAll("[data-card]").forEach((n) => near.observe(n));

// ── Le terminal ──────────────────────────────────────────
const COMMANDS = ["git clone https://github.com/open-pokko/open-pokko.git", "cd open-pokko", "docker compose up -d"];
const code = $("#terminal code");
async function terminal() {
  for (;;) {
    code.innerHTML = "";
    for (const cmd of COMMANDS) {
      const line = el("span", "", '<span class="p">$ </span>');
      code.append(line);
      for (const ch of cmd) { line.append(ch); await sleep(28); }
      code.append("\n");
      await sleep(350);
      if (cmd.startsWith("git")) { code.append(el("span", "p", "Cloning into 'open-pokko'… done.\n")); await sleep(400); }
      if (cmd.startsWith("docker")) {
        for (const svc of ["searxng", "pokko"]) { code.append(el("span", "", `<span class="ok">✔</span> Container ${svc}  <span class="p">Started</span>\n`)); await sleep(500); }
      }
    }
    code.append(el("span", "", '\n<span class="p">Open</span> <span class="hl">http://localhost:3000</span> <span class="p">and hatch your first Pok.</span>\n'));
    code.append(el("span", "caret"));
    if (reduced) return;
    await sleep(6000);
  }
}
const termWatch = new IntersectionObserver((e) => { if (e[0].isIntersecting) { termWatch.disconnect(); terminal(); } }, { threshold: 0.3 });
termWatch.observe($("#terminal"));
const copy = $(".copy");
copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText(COMMANDS.join("\n"));
  copy.textContent = "Copied";
  setTimeout(() => (copy.textContent = "Copy"), 1600);
});


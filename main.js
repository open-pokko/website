import { BODIES, COLORS, EYES, MOUTHS } from "./poks.js";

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
const face = (name) => `<span class="pok" data-pok="${name}"></span>`;
paint();

// Les Poks à l'écran suivent la souris du regard, et sautent quand on les touche.
const lookers = new Map();
const onScreen = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting ? lookers.set(e.target, lookers.get(e.target) ?? { turn: 1, tilt: 0 }) : lookers.delete(e.target);
});
document.querySelectorAll("[data-look], #hatched").forEach((n) => onScreen.observe(n));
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

// ── La scène : l'app rejouée ──────────────────────────────
const stage = $("#stage");
const app = $(".app", stage);
const msgs = $(".msgs", stage);
const composer = $(".composer", stage);
const typed = $(".typed", stage);
const state = $(".thread-head .state", stage);
const page = $(".page", stage);
const cursor = $(".cursor", stage);
const tabs = [...stage.querySelectorAll(".scenes button")];
let run = 0;
// Attendre dans une scène ; si on en a lancé une autre entre-temps, celle-ci s'arrête net.
const STOP = Symbol("stop");
const pace = async (id, ms) => { await sleep(ms); if (id !== run) throw STOP; };

// Le fil garde ce qui tient : les plus anciens messages sortent par le haut.
const fit = () => { const top = msgs.getBoundingClientRect().top + 6; while (msgs.children.length > 1 && msgs.firstElementChild.getBoundingClientRect().top < top) msgs.firstElementChild.remove(); };
const add = (node) => { msgs.append(node); paint(msgs); fit(); return node; };
const busy = (who, status) => {
  for (const item of stage.querySelectorAll(".item")) {
    const on = item.dataset.who === who;
    if (on && status) { item.classList.add("busy"); item.dataset.prev ??= $(".status", item).textContent; $(".status", item).textContent = status; }
    if (on && !status) { item.classList.remove("busy"); if (item.dataset.prev) $(".status", item).textContent = item.dataset.prev; delete item.dataset.prev; }
  }
};
const select = (who) => stage.querySelectorAll(".item").forEach((i) => i.classList.toggle("on", i.dataset.who === who));

async function type(text, id) {
  typed.classList.add("typing");
  for (const ch of text) { if (id !== run) return; typed.textContent += ch; await pace(id, 24); }
  composer.classList.add("ready");
  await pace(id, 350);
  composer.classList.add("sent");
  await pace(id, 150);
  typed.textContent = "";
  typed.classList.remove("typing");
  composer.classList.remove("ready", "sent");
  add(el("p", "bubble me", text));
}
async function think(label, ms, id) {
  const node = add(el("div", "thinking", `<span class="shimmer">${label}</span>`));
  await pace(id, ms);
  if (id === run) node.remove();
}
async function tools(lines, id) {
  const list = add(el("ul", "tools"));
  for (const [name, result] of lines) {
    if (id !== run) return;
    const li = el("li", "", `<span class="tick spin"></span><b>${name}</b>`);
    list.append(li);
    paint(list);
    await pace(id, 850);
    $(".tick", li).className = "tick done";
    li.insertAdjacentHTML("beforeend", `<span>→</span>${result}`);
    paint(list);
  }
}
async function say(who, html, id, name) {
  const node = add(el("div", "said", `${face(who)}<p class="bubble">${name ? `<span class="who">${name}</span>` : ""}<span class="words"></span></p>`));
  const words = $(".words", node);
  // Mot à mot pour le texte ; un élément (mention) arrive d'un bloc.
  const source = el("span", "", html);
  for (const child of [...source.childNodes]) {
    if (child.nodeType !== Node.TEXT_NODE) { words.append(child); paint(words); await pace(id, 60); continue; }
    for (const part of child.textContent.split(/(\s+)/)) { if (id !== run) return; words.append(part); fit(); await pace(id, part.trim() ? 38 : 0); }
  }
}
const moveTo = (x, y) => { cursor.style.left = `${x}%`; cursor.style.top = `${y}%`; };
async function click(id) { cursor.classList.add("click"); await pace(id, 160); cursor.classList.remove("click"); }

const SCENES = [
  // 1. Une demande, des outils, une réponse, une validation.
  async (id) => {
    select("pip"); state.textContent = "";
    await pace(id, 600);
    await type("Find a cheap weekend in Lisbon in March, and ask Mochi about the weather.", id);
    busy("pip", "Thinking…"); state.textContent = "Working…";
    await think("Thinking…", 1100, id);
    busy("mochi", "Checking the forecast…");
    await tools([["Web search", "<span>12 results</span>"], ["Ask a Pok", `${face("mochi")}<span>Mochi</span>`], ["Open a page", '<span>flights.example</span>']], id);
    busy("mochi");
    await say("pip", `Three flights under €120, 14–16 March. <span class="mention">${face("mochi")}Mochi</span> says 18 °C and sunny. Want a reminder to book on Friday?`, id);
    await pace(id, 600);
    const card = add(el("div", "approval", '<div><b>Create a reminder</b><span>Friday · 9:00 · “Book the Lisbon flights”</span></div><span class="btn yes">Allow</span><span class="btn">Refuse</span>'));
    state.textContent = "Waiting for you";
    await pace(id, 1600);
    const yes = $(".btn.yes", card);
    yes.classList.add("pressed"); await pace(id, 180); yes.classList.remove("pressed");
    card.classList.add("ok");
    card.querySelectorAll(".btn").forEach((b) => b.remove());
    card.insertAdjacentHTML("beforeend", '<span class="done">✓ Done</span>');
    busy("pip"); state.textContent = "";
    await pace(id, 2400);
  },
  // 2. Un débat, un vote.
  async (id) => {
    select("pip"); state.textContent = "";
    await pace(id, 500);
    await type("Lisbon or Porto for the team offsite? Ask the crew and vote.", id);
    add(el("div", "sep", `Debate with ${face("mochi")} Mochi, ${face("tora")} Tora and ${face("kumo")} Kumo`));
    for (const [who, name, text] of [
      ["mochi", "Mochi", "Lisbon: direct flights from everywhere, and 18 °C."],
      ["tora", "Tora", "Porto is half the price for the venue, though."],
      ["kumo", "Kumo", "Lisbon. Easier for the two people coming from Berlin."],
    ]) {
      if (id !== run) return;
      busy(who, "Typing…");
      await pace(id, 700);
      await say(who, text, id, name);
      busy(who);
      await pace(id, 350);
    }
    const vote = add(el("div", "vote", '<b>Crew vote</b><div class="bar win"><span>Lisbon</span><i></i><span>3</span></div><div class="bar"><span>Porto</span><i></i><span>1</span></div>'));
    await pace(id, 200);
    const bars = vote.querySelectorAll(".bar i");
    bars[0].style.setProperty("--w", "75%"); bars[1].style.setProperty("--w", "25%");
    await pace(id, 1500);
    await say("pip", "Lisbon wins, 3 to 1. I've added it to the calendar.", id);
    await pace(id, 2600);
  },
  // 3. Son ordinateur : se connecter, télécharger, rendre le fichier.
  async (id) => {
    select("pip"); state.textContent = "";
    page.innerHTML = '<h4>Sign in</h4><div class="field" data-f="email"></div><div class="field pw" data-f="pw"></div><div class="go">Continue</div><span class="hint">energy.example</span>';
    moveTo(70, 80);
    await pace(id, 500);
    await type("Get my March invoice from my energy account.", id);
    app.classList.add("with-screen");
    busy("pip", "On its computer…"); state.textContent = "Working…";
    await pace(id, 900);
    const list = add(el("ul", "tools"));
    const step = async (name, work) => {
      const li = el("li", "", `<span class="tick spin"></span><b>${name}</b>`);
      list.append(li);
      const result = await work();
      $(".tick", li).className = "tick done";
      li.insertAdjacentHTML("beforeend", `<span>→</span>${result}`);
    };
    await step("Sign in", async () => {
      const email = $('[data-f="email"]', page);
      moveTo(40, 33); await pace(id, 900); await click(id); email.classList.add("focus");
      for (const ch of "you@example.com") { if (id !== run) return ""; email.textContent += ch; await pace(id, 40); }
      email.classList.remove("focus");
      const pw = $('[data-f="pw"]', page);
      moveTo(40, 45); await pace(id, 700); await click(id); pw.classList.add("focus");
      for (let i = 0; i < 10; i++) { pw.textContent += "•"; await pace(id, 45); }
      pw.classList.remove("focus");
      moveTo(40, 57); await pace(id, 700); await click(id);
      return '<span class="chip">approve <b>42</b> on your phone</span>';
    });
    await pace(id, 1100);
    page.innerHTML = '<h4>Invoices</h4><div class="rowline"><span>March 2026</span><a>Download</a></div><div class="rowline"><span>February 2026</span><a>Download</a></div><div class="rowline"><span>January 2026</span><a>Download</a></div>';
    await step("Find the invoice", async () => { await pace(id, 700); return "<span>March 2026</span>"; });
    await step("Download", async () => { moveTo(84, 26); await pace(id, 900); await click(id); await pace(id, 500); return "<span>invoice-march.pdf</span>"; });
    await say("pip", "Here's your March invoice: €64.20, due on the 28th.", id);
    add(el("div", "file", "invoice-march.pdf · 84 KB"));
    busy("pip"); state.textContent = "";
    await pace(id, 2800);
  },
];

async function play(index) {
  const id = ++run;
  tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === index)); t.style.setProperty("--dur", "16s"); });
  // Relancer la barre de progression.
  const bar = $("i", tabs[index]); bar.replaceWith(bar.cloneNode());
  msgs.innerHTML = ""; typed.textContent = ""; app.classList.remove("with-screen");
  stage.querySelectorAll(".item").forEach((i) => { i.classList.remove("busy"); if (i.dataset.prev) $(".status", i).textContent = i.dataset.prev; delete i.dataset.prev; });
  const started = Date.now();
  try { await SCENES[index](id); } catch (e) { if (e === STOP) return; throw e; }
  if (reduced) return; // Sans animation, la scène choisie reste affichée.
  // Chaque scène dure le temps de sa barre, puis la suivante commence.
  await sleep(Math.max(0, 16000 - (Date.now() - started)));
  if (id === run) play((index + 1) % SCENES.length);
}
tabs.forEach((t, i) => t.addEventListener("click", () => play(i)));
// La scène démarre quand on la voit.
const watch = new IntersectionObserver((e) => { if (e[0].isIntersecting) { watch.disconnect(); if (!run) play(0); } }, { threshold: 0.25 });
watch.observe(stage);

// ── Les cartes du chat : les composants de l'app (cards.js), chargés à l'approche ──
const near = new IntersectionObserver(async (entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    near.unobserve(target);
    const { mount } = await import("./cards.js");
    mount(target);
    target.classList.add("on");
  }
}, { rootMargin: "300px" });
document.querySelectorAll("[data-card]").forEach((n) => near.observe(n));

// ── L'atelier : composer un Pok ─────────────────────────
const NAMES = ["Pip", "Momo", "Juno", "Basil", "Pixel", "Fern", "Ada", "Lulu", "Rex", "Olive", "Miso", "Zig"];
const CHOICES = { shape: Object.keys(BODIES), color: COLORS, eyes: Object.keys(EYES), mouth: Object.keys(MOUTHS) };
const PARTS = Object.keys(CHOICES);
const mine = { shape: "pebble", color: "#FF6B4A", eyes: "capsules", mouth: "smile" };
const hatched = $("#hatched");
const icon = {
  shape: (v) => `<svg viewBox="0 0 40 40"><path d="${BODIES[v].d}"/></svg>`,
  eyes: (v) => `<svg viewBox="-8 -8 16 16">${EYES[v]}</svg>`,
  mouth: (v) => (v === "none" ? '<svg viewBox="-8 -8 16 16"><path d="M-3 3l6-6" stroke-width="1.6" stroke-linecap="round"/></svg>' : `<svg viewBox="-4 1 8 8">${MOUTHS[v]}</svg>`),
  color: () => "",
};
function show() {
  hatched.innerHTML = draw(PARTS.map((part) => mine[part]));
  for (const b of document.querySelectorAll("[data-pick] button")) b.setAttribute("aria-pressed", String(mine[b.parentNode.dataset.pick] === b.value));
  hop(hatched);
}
for (const part of PARTS) {
  for (const value of CHOICES[part]) {
    const b = Object.assign(el("button", "", icon[part](value)), { type: "button", value, title: value });
    b.setAttribute("aria-label", value);
    if (part === "color") b.style.setProperty("--c", value);
    b.addEventListener("click", () => { mine[part] = value; show(); });
    $(`[data-pick="${part}"]`).append(b);
  }
}
const other = (list, now) => { const rest = list.filter((v) => v !== now); return rest[Math.floor(Math.random() * rest.length)]; };
$("#shuffle").addEventListener("click", () => {
  for (const part of PARTS) mine[part] = other(CHOICES[part], mine[part]);
  $("#hatched-name").textContent = other(NAMES, $("#hatched-name").textContent);
  show();
});
show();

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


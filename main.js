import { POKS } from "./poks.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, html !== undefined ? { innerHTML: html } : {});

// Un Pok, dessiné en SVG en ligne. Les identifiants sont rendus uniques (plusieurs fois la même tête).
let uid = 0;
function pok(name) {
  const n = ++uid;
  return POKS[name].replace(/(id="|url\(#)([a-z0-9]+)/g, `$1$2_${n}`);
}
function paint(root = document) {
  for (const node of root.querySelectorAll("[data-pok]")) {
    if (node.dataset.done) continue;
    node.innerHTML = pok(node.dataset.pok);
    node.style.setProperty("--blink", `${-Math.random() * 5}s`);
    node.dataset.done = "1";
  }
}
const face = (name) => `<span class="pok" data-pok="${name}"></span>`;
paint();

// Apparition au défilement, barre du haut.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}, { threshold: 0.12 });
for (const node of document.querySelectorAll(".reveal")) seen.observe(node);
document.querySelectorAll(".tile").forEach((tile, i) => tile.style.setProperty("--i", i));
for (const group of [".bento .card", ".family .repo"]) document.querySelectorAll(group).forEach((n, i) => n.style.setProperty("--delay", `${(i % 3) * 0.08}s`));
const nav = $(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });

// La lumière suit la souris sur les cartes.
for (const card of document.querySelectorAll(".card")) {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
}

// Le défilé des services.
const SERVICES = [
  ["github.png", "GitHub"], ["notion.png", "Notion"], ["google-calendar.png", "Google Calendar"], ["gmail.png", "Gmail"], ["slack.svg", "Slack"],
  ["linear.jpg", "Linear", true], ["todoist.svg", "Todoist", true], ["trello.svg", "Trello", true], ["home-assistant.svg", "Home Assistant"], ["tailscale.svg", "Tailscale"],
  ["google-drive.png", "Google Drive"], ["zapier.svg", "Zapier"], ["stripe.svg", "Stripe"], ["sentry.svg", "Sentry"], ["vercel.svg", "Vercel"],
  ["canva.jpg", "Canva", true], ["miro.svg", "Miro", true], ["airtable.svg", "Airtable"], ["jellyfin.svg", "Jellyfin"], ["steam.svg", "Steam"],
  ["ntfy.svg", "ntfy"], ["cloudflare.svg", "Cloudflare"], ["supabase.svg", "Supabase"], ["huggingface.png", "Hugging Face"],
];
const track = $(".track");
for (const round of [0, 1]) {
  for (const [file, name, full] of SERVICES) {
    const item = el("span", "logo", `<img src="assets/logos/${file}" alt="" loading="lazy"${full ? ' class="full"' : ""}>${name}`);
    if (round) item.setAttribute("aria-hidden", "true");
    track.append(item);
  }
}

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
  for (const ch of text) { if (id !== run) return; typed.textContent += ch; await sleep(24); }
  composer.classList.add("ready");
  await sleep(350);
  composer.classList.add("sent");
  await sleep(150);
  typed.textContent = "";
  typed.classList.remove("typing");
  composer.classList.remove("ready", "sent");
  add(el("p", "bubble me", text));
}
async function think(label, ms, id) {
  const node = add(el("div", "thinking", `<span class="shimmer">${label}</span>`));
  await sleep(ms);
  if (id === run) node.remove();
}
async function tools(lines, id) {
  const list = add(el("ul", "tools"));
  for (const [name, result] of lines) {
    if (id !== run) return;
    const li = el("li", "", `<span class="tick spin"></span><b>${name}</b>`);
    list.append(li);
    paint(list);
    await sleep(850);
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
    if (child.nodeType !== Node.TEXT_NODE) { words.append(child); paint(words); await sleep(60); continue; }
    for (const part of child.textContent.split(/(\s+)/)) { if (id !== run) return; words.append(part); fit(); await sleep(part.trim() ? 38 : 0); }
  }
}
const moveTo = (x, y) => { cursor.style.left = `${x}%`; cursor.style.top = `${y}%`; };
async function click() { cursor.classList.add("click"); await sleep(160); cursor.classList.remove("click"); }

const SCENES = [
  // 1. Une demande, des outils, une réponse, une validation.
  async (id) => {
    select("pip"); state.textContent = "";
    await sleep(600);
    await type("Find a cheap weekend in Lisbon in March, and ask Mochi about the weather.", id);
    busy("pip", "Thinking…"); state.textContent = "Working…";
    await think("Thinking…", 1100, id);
    busy("mochi", "Checking the forecast…");
    await tools([["Web search", "<span>12 results</span>"], ["Ask a Pok", `${face("mochi")}<span>Mochi</span>`], ["Open a page", '<span>flights.example</span>']], id);
    busy("mochi");
    await say("pip", `Three flights under €120, 14–16 March. <span class="mention">${face("mochi")}Mochi</span> says 18 °C and sunny. Want a reminder to book on Friday?`, id);
    await sleep(600);
    const card = add(el("div", "approval", '<div><b>Create a reminder</b><span>Friday · 9:00 · “Book the Lisbon flights”</span></div><span class="btn yes">Allow</span><span class="btn">Refuse</span>'));
    state.textContent = "Waiting for you";
    await sleep(1600);
    const yes = $(".btn.yes", card);
    yes.classList.add("pressed"); await sleep(180); yes.classList.remove("pressed");
    card.classList.add("ok");
    card.querySelectorAll(".btn").forEach((b) => b.remove());
    card.insertAdjacentHTML("beforeend", '<span class="done">✓ Done</span>');
    busy("pip"); state.textContent = "";
    await sleep(2400);
  },
  // 2. Un débat, un vote.
  async (id) => {
    select("pip"); state.textContent = "";
    await sleep(500);
    await type("Lisbon or Porto for the team offsite? Ask the crew and vote.", id);
    add(el("div", "sep", `Debate with ${face("mochi")} Mochi, ${face("tora")} Tora and ${face("zuzu")} Zuzu`));
    for (const [who, name, text] of [
      ["mochi", "Mochi", "Lisbon: direct flights from everywhere, and 18 °C."],
      ["tora", "Tora", "Porto is half the price for the venue, though."],
      ["zuzu", "Zuzu", "Lisbon. Easier for the two people coming from Berlin."],
    ]) {
      if (id !== run) return;
      busy(who, "Typing…");
      await sleep(700);
      await say(who, text, id, name);
      busy(who);
      await sleep(350);
    }
    const vote = add(el("div", "vote", '<b>Crew vote</b><div class="bar win"><span>Lisbon</span><i></i><span>3</span></div><div class="bar"><span>Porto</span><i></i><span>1</span></div>'));
    await sleep(200);
    const bars = vote.querySelectorAll(".bar i");
    bars[0].style.setProperty("--w", "75%"); bars[1].style.setProperty("--w", "25%");
    await sleep(1500);
    await say("pip", "Lisbon wins, 3 to 1. I've added it to the agenda.", id);
    await sleep(2600);
  },
  // 3. Son ordinateur : se connecter, télécharger, rendre le fichier.
  async (id) => {
    select("pip"); state.textContent = "";
    page.innerHTML = '<h4>Sign in</h4><div class="field" data-f="email"></div><div class="field pw" data-f="pw"></div><div class="go">Continue</div><span class="hint">energy.example</span>';
    moveTo(70, 80);
    await sleep(500);
    await type("Get my March invoice from my energy account.", id);
    app.classList.add("with-screen");
    busy("pip", "On its computer…"); state.textContent = "Working…";
    await sleep(900);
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
      moveTo(40, 33); await sleep(900); await click(); email.classList.add("focus");
      for (const ch of "you@example.com") { if (id !== run) return ""; email.textContent += ch; await sleep(40); }
      email.classList.remove("focus");
      const pw = $('[data-f="pw"]', page);
      moveTo(40, 45); await sleep(700); await click(); pw.classList.add("focus");
      for (let i = 0; i < 10; i++) { pw.textContent += "•"; await sleep(45); }
      pw.classList.remove("focus");
      moveTo(40, 57); await sleep(700); await click();
      return '<span class="chip">approve <b>42</b> on your phone</span>';
    });
    await sleep(1100);
    page.innerHTML = '<h4>Invoices</h4><div class="rowline"><span>March 2026</span><a>Download</a></div><div class="rowline"><span>February 2026</span><a>Download</a></div><div class="rowline"><span>January 2026</span><a>Download</a></div>';
    await step("Find the invoice", async () => { await sleep(700); return "<span>March 2026</span>"; });
    await step("Download", async () => { moveTo(84, 26); await sleep(900); await click(); await sleep(500); return "<span>invoice-march.pdf</span>"; });
    await say("pip", "Here's your March invoice: €64.20, due on the 28th.", id);
    add(el("div", "file", "invoice-march.pdf · 84 KB"));
    busy("pip"); state.textContent = "";
    await sleep(2800);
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
  await SCENES[index](id);
  if (id !== run) return;
  // Chaque scène dure le temps de sa barre, puis la suivante commence.
  await sleep(Math.max(0, 16000 - (Date.now() - started)));
  if (id === run) play((index + 1) % SCENES.length);
}
tabs.forEach((t, i) => t.addEventListener("click", () => play(i)));
// La scène démarre quand on la voit.
const watch = new IntersectionObserver((e) => { if (e[0].isIntersecting) { watch.disconnect(); play(0); } }, { threshold: 0.25 });
watch.observe(stage);

// ── Éclosion : une tête, un nom, un métier ───────────────
const HATCH = [
  ["pip", "Pip", "Assistant"], ["h1", "Momo", "Researcher"], ["h4", "Juno", "Coach"], ["h2", "Basil", "Chef"], ["h7", "Pixel", "Developer"],
  ["h5", "Fern", "Gardener"], ["h9", "Ada", "Teacher"], ["bip", "Bip", "Sysadmin"], ["h3", "Lulu", "Assistant"], ["h10", "Rex", "Researcher"],
];
const hatched = $("#hatched");
const roles = [...document.querySelectorAll(".roles span")];
let h = 0;
async function hatchNext() {
  const [key, name, role] = HATCH[h % HATCH.length];
  hatched.classList.add("out");
  await sleep(300);
  hatched.innerHTML = pok(key);
  const color = (POKS[key].match(/fill="(#[0-9A-Fa-f]{6})"/) ?? [])[1] ?? "#8B5CF6";
  $(".egg").style.setProperty("--c", color);
  $("#hatched-name").textContent = name;
  $("#hatched-role").textContent = role;
  roles.forEach((r) => { const on = r.textContent === role; r.classList.toggle("on", on); r.style.setProperty("--c", color); });
  hatched.classList.remove("out");
  h++;
}
hatchNext();
if (!reduced) setInterval(hatchNext, 2200);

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


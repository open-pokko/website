// Le faux serveur de la démo : l'app entière tourne dans la page, et c'est lui qui répond à ses demandes.
// Tout est inventé, tout reste en mémoire, rien ne part sur le réseau.
import shop from "virtual:shop";
import { lastTime, nextTime, scheduleOf } from "./when";
import { agenda, ago, at, chart, crew, dateOf, dinner, inDays, mails, search, then, tidy, trip, weather } from "./data";
import * as life from "./life";

const ONLY = "This is only a demo. Install Open-Pokko to do this for real.";
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const ms = (iso: string) => new Date(iso).getTime();
const copy = <T,>(x: T): T => structuredClone(x);

let ids = 1000;
const said = (agentId: string, from: "user" | "agent", text: string, time: number, more: object = {}) => ({ id: ++ids, agentId, from, text, time, tools: [], approvals: [], ...more });
const tool = (name: string, label: string, more: object = {}) => ({ name, label, ok: true, chip: "", lines: [], ms: 900, ...more });

const GUIDE = { id: "house", name: "house-guide.pdf", kind: "file", paged: true, pages: 12 };
const passages = {
  query: "bike room code",
  items: [
    { ...GUIDE, page: 4, text: "The bike room is on the left of the lobby. The code is on the caretaker's notice board, and it changes every first Monday of the month.", share: 1 },
    { ...GUIDE, page: 9, text: "Bikes left in the hallway are moved to the bike room by the caretaker.", share: 0.5 },
  ],
};
const PAGES: Record<string, string[]> = {
  house: ["Welcome to the building. This guide covers the essentials: keys, bins, heating and shared rooms.", "Keys: two sets are handed over when you move in. A spare set stays with the caretaker.", "Bins go out on Tuesday and Friday evenings.", "The bike room is on the left of the lobby. The code is on the caretaker's notice board, and it changes every first Monday of the month."],
  trip: ["# Summer trip\n\nLéa prefers trains to planes. Two nights in Porto, three in Lisbon.\n\n- Book the trains in April\n- Ask Tora to water the plants"],
  recipe: ["Slow tomato sauce: two onions, a kilo of ripe tomatoes, a whole basil stem, ninety minutes on a low flame."],
};

function fresh() {
  ids = 1000;
  const day = 24 * 60;
  const approval = { id: "old", tool: "send_notification", agentId: "tora", title: "Send a notification", details: [["Message", "Bins go out tonight."]], input: { message: "Bins go out tonight." }, status: "approved", result: "Notification sent.", createdAt: then(1, "18:30") };
  const messages = [
    said("mochi", "user", "How do I keep slugs away from my tomatoes?", then(3, "19:12")),
    said("mochi", "agent", "Mulch, a ring of coffee grounds, and a plank to lift every morning: that's where they hide. [Companion planting](https://en.wikipedia.org/wiki/Companion_planting) helps too.", then(3, "19:13"), { tools: [tool("web_search", "Web search", { search })] }),
    said("tora", "user", "What does tomorrow look like?", then(1, "18:20")),
    said("tora", "agent", "A full day. Careful: the sprint review and the client call overlap at 3:30 pm.", then(1, "18:20"), { tools: [tool("agenda", "Calendar", { agenda })] }),
    said("kumo", "user", "Where do I find the bike room code?", then(2, "08:41")),
    said("kumo", "agent", "On the caretaker's notice board. It changes every first Monday.", then(2, "08:41"), { tools: [tool("search_documents", "Search the documents", { passages })] }),
    said("nori", "user", "How are sales doing?", ago(200)),
    said("nori", "agent", "Up 130% since January. Before you celebrate: December always runs hot, so watch January.", ago(199), { tools: [tool("show_chart", "Chart", { chart })] }),
    said("pip", "user", "Do I need an umbrella today?", ago(95)),
    said("pip", "agent", "Yes, until about 5 pm. It clears up after that, and tomorrow is sunny.", ago(94), { tools: [tool("weather", "Weather", { weather })] }),
  ];
  const ladder = (agentId: string, from: "user" | "agent", text: string, time: number, more: object = {}) => ({ ...said(agentId, from, text, time), name: crew.find((a) => a.id === agentId)?.name ?? "You", ...(from === "user" ? { agentId: null, userId: 1 } : {}), ...more });
  return {
    user: { id: 1, badges: [], email: "you@example.com", name: "You", avatar: null, role: "admin", lang: "en", shortcuts: [], theme: { mode: "dark", surface: "obsidian", accent: "mono" }, createdAt: ago(120 * day) },
    instance: { name: "Open-Pokko", registrationOpen: false, setupDone: true, dataDir: "/data", users: [{ id: 1, name: "You", email: "you@example.com", avatar: null, role: "admin", createdAt: ago(120 * day), awarded: [], badges: [], poks: 5, lastActive: ago(95) }] },
    ai: { ready: true, id: "home", name: "Home server", defaultModel: life.HOME[0], models: life.HOME, others: [{ id: "cloud", name: "Cloud", models: life.CLOUD }] },
    providers: life.providers(),
    // Pip parle aussi sur Discord : c'est lui qui écrit aux amis.
    agents: crew.map((a) => ({ ...copy(a), ...(a.id === "pip" ? { discord: { target: null, botName: "Pip", live: { status: "online" } } } : {}) })) as any[],
    shared: [], miniApps: [life.miniApp("groceries", 40), life.miniApp("workout", 62)] as any[], team: { members: [], joined: [], invitations: [], sent: [] },
    friends: life.friends(), deeds: life.deeds() as any[],
    groups: [{
      id: "offsite", name: "Weekend crew", mine: true, people: [{ id: 1, name: "You", avatar: null }], agents: ["pip", "mochi", "tora", "kumo"], createdAt: ago(20 * day), busy: false, first: 0,
      messages: [
        ladder("you", "user", "Anyone up for a hike on Sunday?", then(2, "12:52")),
        ladder("mochi", "agent", "Dry all day, 14 °C. The lake loop is 9 km and opens at eight.", then(2, "12:53")),
        ladder("tora", "agent", "I'll pack the sandwiches. Meet at 9:30?", then(2, "12:54")),
      ],
    }],
    workflows: life.workflows() as any[],
    computers: [
      { id: "desk", name: "Pip's desk", platform: "burrow", burrow: true, made: true, desktop: true, web: true, features: [], online: true, mode: "ask", remote: false, paused: false },
      { id: "laptop", name: "Laptop", platform: "linux", burrow: false, made: false, desktop: false, web: false, features: [], online: false, mode: "ask", remote: false, paused: false },
    ],
    agenda: {
      missions: [
        mission("m1", "pip", "Morning brief", "Give me the weather, my appointments and the emails that need an answer. Ten lines at most.", { time: "07:30", days: [1, 2, 3, 4, 5] }),
        mission("m2", "mochi", "Price watch", "Check the Lisbon flights and tell me if they drop under €120.", { time: "12:00", days: [1, 2, 3, 4, 5, 6, 7] }),
        mission("m3", "kumo", "Sunday menu", "Plan the meals of the week, and the shopping list that goes with them.", { time: "17:00", days: [7] }),
      ],
      todos: [
        { id: 1, agentId: "tora", text: "Renew the train pass", due: dateOf(inDays(0)), doneAt: null },
        { id: 2, agentId: "tora", text: "Call the dentist", due: dateOf(inDays(1)), doneAt: null },
        { id: 3, agentId: "pip", text: "Pick a restaurant for Friday", due: null, doneAt: null },
        { id: 4, agentId: "pip", text: "Water the plants", due: dateOf(inDays(-1)), doneAt: ago(600) },
      ],
      reminders: [{ id: 1, agentId: "tora", text: "Bring the parcel back", at: ms(at(1, "17:00")) }, { id: 2, agentId: "pip", text: "Léa's birthday", at: ms(at(4, "09:00")) }],
      meetings: [{ agentId: "nori", time: "18:00", topic: "What moved today, and what is next" }],
    },
    documents: [
      { ...GUIDE, url: null, chars: 18200, everyone: true, guests: false, updatedAt: ago(9 * day), agents: [] },
      { id: "trip", name: "Summer trip", kind: "note", url: null, paged: false, pages: 1, chars: 2100, everyone: false, guests: false, updatedAt: ago(3 * day), agents: ["pip", "mochi"] },
      { id: "recipe", name: "Slow tomato sauce", kind: "page", url: "https://en.wikipedia.org/wiki/Tomato_sauce", paged: false, pages: 1, chars: 5400, everyone: true, guests: false, updatedAt: ago(14 * day), agents: [] },
    ],
    memories: [
      { id: 1, agentId: "pip", text: "Léa is allergic to nuts" }, { id: 2, agentId: "pip", text: "Prefers trains to planes" }, { id: 3, agentId: "pip", text: "Holidays from June 5" },
      { id: 4, agentId: "mochi", text: "Wants sources, always" }, { id: 5, agentId: "tora", text: "No meetings before 9:30" }, { id: 6, agentId: "nori", text: "Reports sales on the 1st" },
    ],
    messages, topics: [] as any[], firstMessages: Object.fromEntries(crew.map((a) => [a.id, messages.find((m) => m.agentId === a.id)!.id])),
    approvals: [approval] as any[],
  };
}

// Ce que l'app ne reçoit pas avec son état : elle le demande page par page.
const aside = () => ({ house: life.house(), standings: life.standings(), connectors: life.connectors(), recipes: life.recipes(), hosts: life.hosts(), kept: new Map<string, { rev: number; data: Record<string, string> }>() });
// Trois mois d'activité, pour les statistiques. Un peu moins le week-end.
const activity = () => Array.from({ length: 90 }, (_, d) => crew.map((a, i) => {
  const share = 4200 + ((d * 37 + i * 911) % 5200) + ([0, 6].includes(inDays(-d).getDay()) ? 0 : 3100), time = ago(d * 1440 + 60 + i);
  return [{ kind: "message", agentId: a.id, time }, { kind: "tokens", agentId: a.id, time: time + 60_000, tokens: share, input: Math.round(share * 0.8), output: Math.round(share * 0.2), model: [life.HOME[0], life.HOME[1], life.HOME[0], life.CLOUD[0]][(i + d) % 4] }];
})).flat(2);

function mission(id: string, agentId: string, title: string, task: string, schedule: any) {
  return { id, agentId, title, task, schedule, when: scheduleOf(schedule), nextAt: nextTime(schedule), lastAt: lastTime(schedule), team: false };
}

let state = fresh(), more = aside();

// ── Une réponse en direct : une ligne par événement, comme le vrai serveur ──
type Line = Record<string, any>;
const streams = new Set<{ stop: () => void }>();
const decisions = new Map<string, (yes: boolean) => void>();
const gone = new Error("gone");

function stream(script: (say: Talk) => Promise<void>, signal?: AbortSignal | null) {
  const encoder = new TextEncoder();
  const line = (event: Line) => encoder.encode(`${JSON.stringify(event)}\n`);
  let over = false;
  const live = { stop: () => { over = true; } };
  const body = new ReadableStream({
    async start(controller) {
      streams.add(live);
      signal?.addEventListener("abort", live.stop);
      const alive = () => { if (over) throw gone; };
      const talk = new Talk((event) => { alive(); controller.enqueue(line(event)); }, alive);
      const leave = new Promise<void>((r) => { const stop = live.stop; live.stop = () => { stop(); r(); }; signal?.addEventListener("abort", () => r()); });
      try { await Promise.race([script(talk), leave]); } catch (e) { if (e !== gone) console.error(e); }
      over = true;
      streams.delete(live);
      try { controller.close(); } catch {}
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}

// Ce qu'un Pok fait en direct. Il garde ce qu'il a dit et fait, pour l'historique.
class Talk {
  text = ""; tools: any[] = []; approvals: string[] = [];
  constructor(public emit: (event: Line) => void, private alive: () => void) {}
  async pause(time: number) { await wait(time); this.alive(); }
  async say(text: string) {
    for (const part of text.split(/(?<=\s)/)) { this.emit({ type: "text", text: part }); this.text += part; await this.pause(34); }
  }
  async use(name: string, label: string, time: number, more: Line | (() => Promise<Line>) = {}) {
    const id = `t${++ids}`;
    this.emit({ type: "tool_start", id, name });
    const view = typeof more === "function" ? await more() : more;
    await this.pause(time);
    const done = tool(name, label, { ms: time, ...view });
    this.tools.push(done);
    this.emit({ type: "tool_end", id, tool: done });
  }
  async ask(agentId: string, approval: Line) {
    const full: any = { id: `a${++ids}`, agentId, status: "pending", result: null, createdAt: Date.now(), input: {}, ...approval };
    state.approvals.unshift(full);
    this.approvals.push(full.id);
    this.emit({ type: "approval", approval: full });
    const yes = await new Promise<boolean>((r) => decisions.set(full.id, r));
    this.alive();
    Object.assign(full, { status: yes ? "approved" : "rejected", result: yes ? approval.done : "You said no." });
    this.emit({ type: "decided", id: full.id, status: full.status });
    return yes;
  }
}

// ── Ce que les Poks répondent ──
const WIDE = () => innerWidth >= 1024;
const page = (shot: string, url: string, title: string) => (WIDE() ? {} : { browser: { shot, url: `https://energy.example/${url}`, title } });
const friday = () => { const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7)); d.setHours(9, 0, 0, 0); return d; };

async function lisbon(p: Talk) {
  p.emit({ type: "reasoning", text: "Dates first, then the flights. Mochi knows the forecast." });
  await p.pause(900);
  await p.use("web_search", "Web search", 1100, { chip: "Lisbon weekend flights", lines: ["12 results"] });
  await p.use("ask_agent", "Asked a Pok", 1500, { consult: { agentId: "mochi", name: "Mochi", question: `What is Lisbon like in mid-${trip.month}?`, reply: `Around ${trip.warm} °C and mostly sunny. Pack ${trip.warm > 22 ? "sunscreen" : "one light jacket"}.` } });
  await p.say(`Three flights under €120 for the weekend of ${trip.day} ${trip.month}. @Mochi says ${trip.warm} °C and sun. Want a reminder to book on Friday?`);
  await p.pause(300);
  const yes = await p.ask("pip", { tool: "set_reminder", title: "Create a reminder", details: [["When", "Friday, 9:00 am"], ["Text", "Book the Lisbon flights"]], done: "Reminder set for Friday, 9:00 am." });
  if (yes) { state.agenda.reminders.push({ id: ++ids, agentId: "pip", text: "Book the Lisbon flights", at: friday().getTime() }); }
  await p.pause(250);
  await p.say(yes ? "\n\nDone. I'll tap you on the shoulder on Friday morning." : "\n\nNo problem, I'll leave it.");
}

// Son ordinateur : ce qu'il fait à l'écran suit ce qu'il dit.
async function invoice(p: Talk) {
  await p.pause(700);
  await p.use("computer_web_open", "Open a page", 700, async () => { screen("desk-signin"); cursor(640, 560, "move"); await p.pause(700); return { chip: "energy.example", ...page("page-signin", "login", "Sign in") }; });
  await p.use("computer_web_signin", "Sign in", 500, async () => {
    cursor(430, 330, "click"); await p.pause(800); cursor(430, 330, "type"); await p.pause(700);
    cursor(430, 440, "click"); await p.pause(500); screen("desk-filled"); cursor(430, 440, "type"); await p.pause(800);
    cursor(640, 528, "click"); await p.pause(500); screen("desk-invoices");
    return { chip: "energy.example", lines: ["The password went straight to the page. The model never saw it."], ...page("page-filled", "login", "Sign in") };
  });
  await p.use("computer_web_find", "Find a page", 700, async () => { await p.pause(500); return { chip: "March invoice", ...page("page-invoices", "invoices", "Your invoices") }; });
  await p.use("computer_web_click", "Click", 500, async () => { cursor(995, 340, "move"); await p.pause(700); cursor(995, 340, "click"); await p.pause(400); screen("desk-saved"); return { chip: "Download" }; });
  await p.say("Here's your March invoice: **€64.20**, paid on March 28. That's €7.65 less than February.");
  await p.use("computer_file_get", "Get a file", 300, { file: { id: "invoice-march.pdf", name: "invoice-march.pdf", size: 77_050 } });
}

// Il essaie la commande à l'écart, montre ce qu'elle ferait, et garde de quoi la défaire.
async function tidying(p: Talk, agentId: string) {
  await p.pause(700);
  await p.say(tidy.before);
  await p.pause(300);
  if (!(await p.ask(agentId, { ...tidy.approval, done: tidy.did }))) return void (await p.say("\n\nNo problem, everything stays where it is."));
  await p.pause(700);
  state.deeds.unshift({ id: ++ids, agentId, label: "Command", text: tidy.did, approvalId: p.approvals.at(-1), time: Date.now(), undoable: true, undone: false, note: null, files: true });
  await p.say(`\n\n${tidy.after}`);
}

// Les amis répondent plus tard, chacun son tour : Pip revient raconter.
async function invite(p: Talk) {
  await p.pause(700);
  if (!(await p.ask("pip", { tool: "friend_ask", title: "Write to your friends", details: [["To", "Léa, Thomas"], ["Message", dinner.talk(0).message]], done: "Sent on Discord." }))) return void (await p.say("OK, I won't write to them."));
  state.friends.talks = [dinner.talk(0)];
  await p.say("Sent, on Discord. I'll tell you as soon as they answer. You can follow along on the home page.");
  const mine = state;
  for (let n = 1; n < 5; n++) setTimeout(() => {
    if (state !== mine || !state.friends.talks.length) return;
    state.friends.talks = [dinner.talk(n)];
    if (n === 4) state.messages.push(said("pip", "agent", dinner.report, Date.now(), { tools: [tool("suggest_replies", "Suggested replies", { choices: dinner.choices })] }));
  }, 4000 + n * 3500);
}

const CHOICES = ["Do I need an umbrella today?", "Ask Léa and Thomas about dinner tonight", "Tidy my Downloads folder"];
const REPLIES: [RegExp, (p: Talk, agentId: string) => Promise<void>][] = [
  [/tidy|downloads|clean|mess\b/i, tidying],
  [/dinner|friend|l[ée]a\b|thomas/i, (p) => invite(p)],
  [/lisbon|flight|weekend|trip/i, lisbon],
  [/invoice|bill|energy/i, invoice],
  [/umbrella|weather|rain|forecast|sun|cold|météo/i, async (p) => { await p.use("weather", "Weather", 900, { weather }); await p.say("It's raining in Lisbon until about 5 pm. It clears up after that, and tomorrow is sunny."); }],
  [/mail|inbox/i, async (p) => { await p.use("mail_search", "Search the mailbox", 1000, { mails }); await p.say("Two need an answer. The rest is receipts."); }],
  [/tomorrow|calendar|agenda|schedule|meeting|appointment/i, async (p) => { await p.use("agenda", "Calendar", 900, { agenda }); await p.say("The sprint review and the client call overlap at 3:30 pm. Want me to move one?"); }],
  [/sale|chart|graph|number|revenue/i, async (p) => { await p.use("show_chart", "Chart", 900, { chart }); await p.say("Up 130% since January, and December is the best month so far."); }],
  [/slug|tomato|garden|search|find|look up/i, async (p) => { await p.use("web_search", "Web search", 1100, { search }); await p.say("Mulch, coffee grounds, and a plank to lift every morning. The slug page is worth a read."); }],
  [/bike|code|document|guide/i, async (p) => { await p.use("search_documents", "Search the documents", 900, { passages }); await p.say("It's on the caretaker's notice board, and it changes every first Monday."); }],
];
async function fallback(p: Talk) {
  await p.pause(700);
  await p.say("I'm a demo, so there is no model behind me here. On your server I'd answer this for real. These I can show you:");
  await p.use("suggest_replies", "Suggested replies", 150, { choices: CHOICES });
}

// Un workflow lancé d'ici avance étape par étape, et attend le visiteur à chaque accord.
function launch(w: any) {
  const run: any = { id: `r${++ids}`, status: "running", startedAt: Date.now(), endedAt: null, input: null, via: "manual", state: Object.fromEntries(w.steps.map((s: any) => [s.id, { status: "pending" }])) };
  w.runs.unshift(run);
  void advance(w, run);
  return run.id;
}
async function advance(w: any, run: any) {
  const over = (s: any) => ["done", "failed", "skipped"].includes(run.state[s.id]?.status);
  while (run.status === "running" || run.status === "waiting") {
    const ready = w.steps.filter((s: any) => run.state[s.id].status === "pending" && s.after.every((id: string) => id === "trigger" || run.state[id]?.status === "done"));
    if (!ready.length) break;
    await Promise.all(ready.map(async (s: any, i: number) => {
      const step = run.state[s.id];
      Object.assign(step, { status: s.kind === "approval" ? "waiting" : "running", startedAt: Date.now() });
      if (s.kind === "approval") {
        run.status = "waiting";
        const yes = await new Promise<boolean>((r) => decisions.set(`${run.id}/${s.id}`, r));
        if (run.status !== "waiting") return;
        run.status = "running";
        Object.assign(step, { status: yes ? "done" : "failed", endedAt: Date.now(), output: yes ? "Approved by you." : "Declined by you." });
        return;
      }
      await wait(s.kind === "pok" ? 2600 + i * 900 : 900);
      if (step.status === "running") Object.assign(step, { status: "done", endedAt: Date.now(), output: life.SAID[s.id] || (s.kind === "pok" ? "Done. This is a demo, so there is no model behind this step." : "Done") });
    }));
  }
  if (run.status === "stopped") return;
  for (const s of w.steps) if (!over(s)) run.state[s.id].status = "skipped";
  Object.assign(run, { status: w.steps.some((s: any) => run.state[s.id].status === "failed") ? "stopped" : "done", endedAt: Date.now() });
}

// Un duel de l'Arène : les deux réponses s'écrivent en même temps, chacune à sa vitesse.
async function duel(p: Talk, { a, b, prompt }: any) {
  const texts = life.answersTo(prompt);
  await Promise.all([a, b].map(async (c, i) => {
    const side = "ab"[i], row = more.standings.find((r) => r.model === c.model) ?? more.standings[0], from = Date.now();
    await p.pause(row.first);
    const first = Date.now() - from, parts = texts[i].split(/(?<=\s)/);
    for (const text of parts) { p.emit({ type: "text", side, text }); await p.pause(1400 / row.speed); }
    const ms = Date.now() - from, tokens = Math.round((row.speed * (ms - first)) / 1000);
    p.emit({ type: "done", side, ms, first, tokens, speed: row.speed });
  }));
}

const ROUND: [string, string][] = [
  ["mochi", `Lisbon. Direct flights from everywhere, and ${trip.warm} °C in ${trip.month}.`],
  ["tora", "Porto is half the price for the venue, though. And smaller, so nobody gets lost."],
  ["kumo", "Two people come from Berlin. There is no direct flight to Porto for them."],
  ["tora", "Fair. I still like Porto better, but I won't sulk."],
];
const CHAT: [string, string][] = [
  ["mochi", "I found a place by the river with a long table. It seats fourteen."],
  ["kumo", "Does it have shade? Last time Tora turned into a raisin."],
  ["tora", "I prefer “sun-dried”. I'll book it for one o'clock."],
];

async function group(p: Talk, g: any, text: string | null) {
  if (text !== null) {
    const asked: any = { ...said("", "user", text, Date.now()), agentId: null, userId: 1, name: "You" };
    g.messages.push(asked);
    p.emit({ type: "said", message: asked });
  }
  const turn = async (agentId: string, script: (one: Talk) => Promise<void>) => {
    p.emit({ type: "start", agentId });
    await p.pause(750);
    const one = new Talk(p.emit, () => {});
    await script(one);
    const message = { ...said(agentId, "agent", one.text, Date.now()), name: crew.find((a) => a.id === agentId)?.name, tools: one.tools };
    g.messages.push(message);
    p.emit({ type: "end", agentId, message });
    await p.pause(250);
  };
  const here = (list: [string, string][]) => list.filter(([id]) => g.agents.includes(id));
  if (text !== null && /lisbon|porto|vote/i.test(text)) {
    for (const [id, words] of here(ROUND)) await turn(id, (one) => one.say(words));
    if (g.agents.includes("pip")) await turn("pip", async (one) => {
      await one.use("team_vote", "Crew vote", 1200, { chip: "Lisbon 3, Porto 1", lines: ["Mochi: Lisbon", "Kumo: Lisbon", "Tora: Porto", "Pip: Lisbon"], chart: { title: "Crew vote", type: "bars", labels: ["Lisbon", "Porto"], series: [{ name: "Votes", values: [3, 1] }] } });
      await one.say("**Lisbon wins, 3 to 1.** I've put it in the calendar.");
    });
    return;
  }
  const list = here(CHAT);
  for (const [id, words] of list.length ? list : g.agents.slice(0, 2).map((id: string) => [id, "I'm in. Tell me where and when."])) await turn(id, (one) => one.say(words));
}

// ── L'écran du terrier, en direct ──
const viewers = new Set<any>();
let shown = "desk-signin";
const frames = new Map<string, Promise<string>>();
const frame = (name: string) => {
  if (!frames.has(name)) frames.set(name, fetchReal(`demo/screens/${name}.jpg`).then((r) => r.blob()).then((b) => new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(",")[1]); f.readAsDataURL(b); })));
  return frames.get(name)!;
};
async function screen(name: string) { shown = name; const data = await frame(name); if (shown === name) for (const v of viewers) v.onmessage?.({ data }); }
const cursor = (x: number, y: number, kind: string) => { const data = JSON.stringify({ name: "Pip", color: "#FF6B4A", x, y, kind, at: Date.now() }); for (const v of viewers) v.dispatchEvent(new MessageEvent("cursor", { data })); };
class Screen extends EventTarget {
  onmessage: any = null;
  timer = setInterval(() => screen(shown), 2500);
  constructor() { super(); viewers.add(this); setTimeout(() => screen(shown)); }
  close() { clearInterval(this.timer); viewers.delete(this); }
}

// ── Les demandes de l'app ──
const json = (body: any, status = 200) => Response.json(copy(body), { status });
const refuse = () => json({ error: ONLY }, 403);
const lists: Record<string, () => any[]> = {
  agents: () => state.agents, todos: () => state.agenda.todos, reminders: () => state.agenda.reminders, missions: () => state.agenda.missions,
  memories: () => state.memories, documents: () => state.documents, groups: () => state.groups, workflows: () => state.workflows,
};
const remove = (list: any[], item: any) => void list.splice(list.indexOf(item), 1);

async function handle(path: string, query: URLSearchParams, method: string, body: any, signal?: AbortSignal | null): Promise<Response> {
  const [head, id, sub] = path.split("/").map(decodeURIComponent);
  if (method === "GET") {
    switch (head) {
      case "state": return json(state);
      case "chat": return new Response('{"type":"none"}\n');
      case "activity": return json({ log: activity() });
      case "arena": return json({ contenders: life.contenders(), standings: more.standings });
      case "house": return json(more.house);
      case "calendar": return json({ status: "on", events: agenda.events });
      case "connectors": return json({ connectors: more.connectors });
      case "mini-apps": return miniApps(id, sub);
      case "shop": { const pok = shop.find((s: any) => s.entry.id === id); return id ? (pok ? json(pok) : refuse()) : json({ poks: shop.map((s: any) => ({ ...s.entry, look: s.look })) }); }
      case "recipes": return json({ recipes: more.recipes });
      case "servers": return json(more.hosts);
      case "tailscale": return json(more.hosts.tailscale);
      case "phone": return json({ address: "https://pokko.example.com", secure: "", tailscale: null });
      case "computers": return json({ burrows: false });
      case "hooks": return json({ hooks: [] });
      case "voice": return json({ enabled: false, speaks: false, handsFree: false, cloud: false, voices: [], default: "" });
      case "sessions": return json({ others: 0 });
      case "backups": return json({ backups: [], servers: [], copy: null, hasKey: true });
      case "update": return json({ supported: true, status: { state: "idle", check: { behind: 0, branch: "main", at: ago(180), commits: [] }, log: [] } });
      case "messages": return json([]);
      case "push": return json({ known: false });
      case "agents": return sub === "summary" ? json({ text: "", summary: null }) : refuse();
      case "groups": return json([]);
      case "search": {
        const q = (query.get("q") ?? "").toLowerCase();
        return json(q.length < 2 ? [] : state.messages.filter((m: any) => m.text.toLowerCase().includes(q)).slice(-12).map((m: any) => ({ id: m.id, agentId: m.agentId, time: m.time, mine: m.from === "user", text: m.text.slice(0, 140) })));
      }
      case "documents": {
        if (id) { const doc = state.documents.find((d) => d.id === id), n = Number(query.get("page") ?? 1), texts = PAGES[id] ?? []; return doc ? json({ ...doc, page: n, text: texts[n - 1] ?? "This page is empty in the demo." }) : refuse(); }
        const q = (query.get("q") ?? "").toLowerCase().split(/\s+/).filter((w) => w.length > 2);
        return json(state.documents.flatMap((d) => (PAGES[d.id] ?? []).map((text, i) => ({ id: d.id, name: d.name, kind: d.kind, paged: d.paged, pages: d.pages, page: i + 1, text }))).filter((p) => q.some((w) => p.text.toLowerCase().includes(w))));
      }
    }
    return refuse();
  }
  if (head === "chat" && method === "POST") {
    const agent = state.agents.find((a) => a.id === body.agentId);
    if (!agent) return refuse();
    const { agentId, text } = body;
    if (body.replace) state.messages = state.messages.filter((m: any) => m.agentId !== agentId || m.id < body.replace);
    const files = (body.files ?? []).filter((f: any) => f.data);
    const script = REPLIES.find(([ask]) => ask.test(text))?.[1] ?? fallback;
    return stream(async (p) => {
      state.messages.push(said(agentId, "user", text, Date.now(), files.length ? { files } : {}));
      state.firstMessages[agentId] ??= ids;
      const from = Date.now();
      agent.busy = true;
      // Arrêtée en route, la réponse garde ce qui a été dit.
      const keep = () => { if (p.text || p.tools.length) state.messages.push(said(agentId, "agent", p.text, Date.now(), { tools: p.tools, approvals: p.approvals, model: life.HOME[0], ms: Date.now() - from })); agent.busy = false; };
      try { await script(p, agentId); } finally { if (state.agents.includes(agent)) keep(); }
    }, signal);
  }
  if (head === "chat") { for (const s of [...streams]) s.stop(); return json({ ok: true }); }
  if (head === "groups" && sub === "chat") {
    if (method === "DELETE") { for (const s of [...streams]) s.stop(); return json({ ok: true }); }
    const g = state.groups.find((x) => x.id === id);
    return g ? stream((p) => group(p, g, body.chat ? null : body.text), signal) : refuse();
  }
  if (head === "approvals") { decisions.get(id)?.(!!body.approve); decisions.delete(id); await wait(80); return json({ ok: true }); }
  if (head === "account") { Object.assign(state.user, Object.fromEntries(["name", "theme", "shortcuts", "lang"].filter((k) => k in body).map((k) => [k, body[k]]))); return json({ ok: true }); }
  if (head === "shop" && id) {
    const pok = shop.find((s: any) => s.entry.id === id);
    if (!pok) return refuse();
    const born = { ...copy(crew[2]), ...pok.look, type: pok.type, id: `${id}-${++ids}`, name: pok.entry.name, untrusted: true };
    state.agents.push(born);
    for (const i of body.missions ?? []) { const m = pok.missions[i]; state.agenda.missions.push(mission(`m${++ids}`, born.id, m.title, m.task, m.schedule)); }
    return json({ id: born.id, name: born.name, missions: (body.missions ?? []).length });
  }
  if (head === "computers" && id) {
    if (method === "DELETE") { state.computers = state.computers.filter((c) => c.id !== id); return json({ ok: true }); }
    return body.kind === "screen" ? json({ image: await frame(shown) }) : json({ ok: true });
  }
  if (head === "arena") {
    if (method === "POST") return stream((p) => duel(p, body), signal);
    if (method === "PUT") { const deltas = life.votes(more.standings, body.a, body.b, body.winner); return json({ deltas, standings: more.standings }); }
    more.standings = [];
    return json({ standings: [] });
  }
  if (head === "deeds") {
    const deed = state.deeds.find((d) => String(d.id) === id);
    if (!deed?.undoable) return refuse();
    await wait(500);
    Object.assign(deed, { undone: true, undoable: false });
    if (/Water the plants/.test(deed.text)) state.agenda.todos.find((t) => t.text === "Water the plants")!.doneAt = null;
    if (/birthday/.test(deed.text)) state.agenda.reminders = state.agenda.reminders.filter((r) => !/birthday/.test(r.text));
    return json({ note: null });
  }
  if (head === "friends") {
    const { plans } = state.friends, plan = plans.find((p) => p.id === body.id);
    if (body.action === "endTalk") state.friends.talks = [];
    else if (body.action === "choose" && plan) { Object.assign(plan, { status: "set", chosen: body.slot }); for (const s of plan.slots) delete s.send; }
    else if (body.action === "drop" && plan) plans.splice(plans.indexOf(plan), 1);
    else if (body.action === "remove") state.friends.list = state.friends.list.filter((f) => f.id !== body.id);
    else return refuse();
    await wait(300);
    return json({ ok: true, problems: [] });
  }
  if (head === "house" && more.house.notes.installed && body.service === "notes" && ["restart", "stop"].includes(body.action)) {
    Object.assign(more.house.notes, { running: body.action === "restart" });
    await wait(700);
    return json(more.house);
  }
  if (head === "connectors" && id) {
    const c = more.connectors.find((x) => x.id === id);
    if (!c) return refuse();
    if (method === "DELETE") remove(more.connectors, c);
    else { if ("agents" in body) c.agents = body.agents; for (const t of c.tools) t.mode = body.modes?.[t.name] ?? t.mode; }
    return json({ ok: true });
  }
  if (head === "recipes" && method === "DELETE") { more.recipes = more.recipes.filter((r) => r.id !== id); return json({ ok: true }); }
  if (head === "mini-apps") return changeApp(id, sub, method, body);
  if (head === "workflows" && id && method === "POST") {
    const w = state.workflows.find((x) => x.id === id), run = w?.runs.find((r: any) => r.id === body.run);
    if (!w) return refuse();
    if (body.action === "run") return json({ run: launch(w) });
    if (body.action === "duplicate") { const twin = { ...copy(w), id: `w${++ids}`, name: `${w.name} (copy)`, runs: [] }; state.workflows.push(twin); return json({ id: twin.id }); }
    if (!run) return refuse();
    if (body.action === "stop") { Object.assign(run, { status: "stopped", endedAt: Date.now() }); for (const s of Object.values<any>(run.state)) if (["running", "waiting", "pending"].includes(s.status)) s.status = "skipped"; }
    const key = `${run.id}/${body.step}`;
    if (["approve", "reject"].includes(body.action)) { decisions.get(key)?.(body.action === "approve"); decisions.delete(key); await wait(60); }
    return json({ ok: true });
  }
  if (head === "agents" && sub === "topic") {
    state.topics = state.topics.filter((x: any) => x.agentId !== id || x.id < (state.messages.findLast((m: any) => m.agentId === id)?.id ?? 0));
    if (method === "POST") state.topics.unshift({ id: ++ids, agentId: id });
    return json({ ok: true });
  }
  if (sub) return refuse();

  // Le reste : ajouter, changer ou effacer dans la mémoire de la page.
  const list = lists[head]?.();
  if (!list) return refuse();
  if (method === "POST" && !id) {
    const item = head === "agents" ? { ...copy(crew[2]), browser: false, ...body.config, id: `pok${++ids}` }
      : head === "todos" ? { id: ++ids, agentId: body.agentId ?? "pip", text: body.text, due: body.due ?? null, doneAt: null }
      : head === "groups" ? { ...copy(state.groups[0] ?? fresh().groups[0]), id: `g${++ids}`, name: body.name, agents: body.agents, messages: [], first: null, busy: false, createdAt: Date.now() }
      : head === "reminders" ? { id: ++ids, agentId: body.agentId, text: body.text, at: Number(body.at) }
      : head === "missions" ? mission(`m${++ids}`, body.agentId, body.title, body.task, planned(body))
      : head === "workflows" ? { id: `w${++ids}`, token: null, createdAt: Date.now(), runs: [], ...drawn(body) }
      : null;
    if (!item) return refuse();
    list.push(item);
    return json({ id: item.id });
  }
  const item = list.find((x) => String(x.id) === id);
  if (!item) return refuse();
  if (method === "DELETE") {
    remove(list, item);
    if (head === "agents") for (const g of state.groups) g.agents = g.agents.filter((a: string) => a !== id);
    return json({ ok: true });
  }
  if (method === "POST" && head === "missions") { state.messages.push(said(item.agentId, "agent", item.title === "Morning brief" ? BRIEF : "This is a demo, so there is no model behind this mission. On your server, the result would land here.", Date.now(), { via: "mission" })); item.lastAt = Date.now(); return json({ ok: true }); }
  if (method !== "PATCH") return refuse();
  if (head === "reminders") Object.assign(item, { agentId: body.agentId, text: body.text, at: Number(body.at) });
  else if (head === "missions") Object.assign(item, mission(id, body.agentId, body.title, body.task, planned(body)), { lastAt: item.lastAt });
  else if (head === "workflows") Object.assign(item, drawn({ ...item, ...body }));
  else if (head === "agents") {
    if (body.clearMessages) state.messages = state.messages.filter((m: any) => m.agentId !== id);
    Object.assign(item, body.config ?? {});
  } else if (head === "todos") { if ("done" in body) item.doneAt = body.done ? Date.now() : null; for (const k of ["text", "due"]) if (k in body) item[k] = body[k]; }
  else if (head === "groups") { if (body.clearMessages) item.messages = []; for (const k of ["name", "agents"]) if (k in body) item[k] = body[k]; }
  else if (head === "memories") item.text = body.text ?? item.text;
  else if (head === "documents") for (const k of ["name", "everyone", "agents", "guests"]) { if (k in body) item[k] = body[k]; }
  else return refuse();
  return json({ ok: true });
}

const BRIEF = "Rain until 5 pm, then it clears up.\n\n- **10:00** Budget call, **14:30** design review\n- Three emails to answer: Marie, Thomas and the landlord";
const planned = ({ schedule, time, days }: any) => schedule ?? { time, days };
const drawn = ({ name, trigger, options, steps }: any) => {
  const own = trigger.kind === "schedule" && !trigger.schedule ? { kind: "schedule", schedule: planned(trigger) } : trigger;
  return { name, trigger: own, options, steps, when: own.schedule ? scheduleOf(own.schedule) : "", nextAt: own.schedule ? nextTime(own.schedule) : null };
};

// ── Les mini-apps : leur code n'arrive que si on en ouvre une, et tourne dans la même cage que dans l'app ──
const code = async (id: string) => (await import("virtual:apps-code")).default.find((a: any) => a.id === id);
async function miniApps(id?: string, sub?: string): Promise<Response> {
  if (id === "shop") {
    if (!sub) return json(life.appShop());
    const app = await code(sub), card = life.appShop().apps.find((a: any) => a.id === sub);
    return app && card ? json({ ...card, html: app.html, findings: [], blocked: false }) : refuse();
  }
  const mine = state.miniApps.find((a) => a.id === id);
  if (!mine) return refuse();
  if (sub === "share") return json({ link: null, open: false });
  const app = await code(mine.origin.id), saved = more.kept.get(mine.id) ?? { rev: 1, data: mine.fresh ? {} : app.data(Date.now()) };
  more.kept.set(mine.id, saved);
  return json({ id: mine.id, name: mine.name, html: app.html, version: 1, versions: [{ n: 1, note: "", at: mine.createdAt }], ...saved });
}
async function changeApp(id: string, sub: string, method: string, body: any): Promise<Response> {
  if (id === "shop" && method === "POST" && sub) {
    const app = { ...life.miniApp(sub), id: `app-${sub}-${++ids}`, fresh: true };
    state.miniApps.push(app);
    return json({ id: app.id });
  }
  const mine = state.miniApps.find((a) => a.id === id);
  if (!mine) return refuse();
  if (sub === "save") {
    const kept = more.kept.get(id) ?? { rev: 1, data: {} };
    for (const [key, value] of Object.entries<any>(body.changes ?? {})) if (value === null) delete kept.data[key]; else kept.data[key] = value;
    mine.rev = ++kept.rev;
    more.kept.set(id, kept);
    return json({ rev: kept.rev });
  }
  if (sub || body.fileId) return refuse();
  if (method === "DELETE") remove(state.miniApps, mine);
  else if (method === "PATCH") for (const k of ["name", "icon"]) { if (k in body) mine[k] = body[k]; }
  return json({ ok: true });
}

const fetchReal = window.fetch.bind(window);
export function install() {
  window.fetch = (async (input: any, init: any = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url ?? input, "http://pokko.demo/");
    if (url.host !== "pokko.demo" || !url.pathname.startsWith("/api/")) return fetchReal(input, init);
    let body: any = {};
    try { body = JSON.parse(init.body ?? "{}"); } catch {}
    return handle(url.pathname.slice(5), url.searchParams, (init.method ?? "GET").toUpperCase(), body, init.signal);
  }) as typeof fetch;
  (window as any).EventSource = Screen;
}

// Tout oublier : la scène suivante repart d'une app neuve.
export function reset() {
  for (const s of [...streams]) s.stop();
  decisions.clear();
  state = fresh();
  more = aside();
  shown = "desk-signin";
}
export const waiting = () => state.approvals.some((a) => a.status === "pending");
export const idle = () => !streams.size;
export const warm = () => { for (const n of ["signin", "filled", "invoices", "saved"]) void frame(`desk-${n}`); };

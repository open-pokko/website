// La vie inventée de la démo, pour les pages que les scènes ne montrent pas : l'Arène, la maison, les mini-apps,
// les amis, les services branchés. Le faux serveur (server.ts) s'en sert comme d'une base neuve.
import { shelf } from "virtual:apps";
import { ago, at, duels, inDays, models, report } from "./data";
import { lastTime, nextTime, scheduleOf } from "./when";

const DAY = 24 * 60;
const time = (iso: string) => new Date(iso).getTime();

// Des modèles inventés : un classement entre de vrais modèles serait une fausse mesure.
export const HOME = [models.home.model, "Home 27B"], CLOUD = [models.cloud.model];
export const providers = () => [
  { id: "home", name: models.home.name, kind: "openai", account: null, baseUrl: "http://models.home:8000/v1", hasKey: false, models: HOME, contexts: {}, customContexts: [], defaultModel: HOME[0], active: true, backup: 0, trouble: null, limits: { gapMs: 0, maxWaitMs: 60_000 } },
  { id: "cloud", name: models.cloud.name, kind: "openai", account: null, baseUrl: "https://models.cloud.example/v1", hasKey: true, models: CLOUD, contexts: {}, customContexts: [], defaultModel: CLOUD[0], active: false, backup: 1, trouble: null, limits: { gapMs: 0, maxWaitMs: 60_000 } },
];

// ── L'Arène ──
export const contenders = () => providers().flatMap((p) => p.models.map((model) => ({ provider: p.id, name: p.name, kind: p.kind, model })));
export const standings = () => [
  { provider: "cloud", name: models.cloud.name, model: CLOUD[0], elo: models.cloud.elo, wins: 9, ties: 2, losses: 5, runs: 16, speed: models.cloud.speed, first: models.cloud.first },
  { provider: "home", name: models.home.name, model: HOME[0], elo: models.home.elo, wins: 8, ties: 3, losses: 7, runs: 18, speed: models.home.speed, first: models.home.first },
  { provider: "home", name: models.home.name, model: HOME[1], elo: 957, wins: 4, ties: 1, losses: 9, runs: 14, speed: 21, first: 640 },
];
export function votes(list: any[], a: any, b: any, winner: "a" | "b" | "tie") {
  const row = (c: any) => list.find((r) => r.provider === c.provider && r.model === c.model), [x, y] = [row(a), row(b)];
  const delta = Math.round(32 * ({ a: 1, b: 0, tie: 0.5 }[winner] - 1 / (1 + 10 ** ((y.elo - x.elo) / 400))));
  x.elo += delta; y.elo -= delta;
  x[winner === "a" ? "wins" : winner === "b" ? "losses" : "ties"]++;
  y[winner === "b" ? "wins" : winner === "a" ? "losses" : "ties"]++;
  list.sort((p, q) => q.elo - p.elo);
  return { a: delta, b: -delta };
}
// Sans modèle derrière, la démo connaît la réponse des questions qu'elle propose, et le dit pour les autres.
const CODE = "```js\nconst isPalindrome = (text) => {\n  const s = text.normalize(\"NFD\").toLowerCase().replace(/[^a-z0-9]/g, \"\");\n  return s === [...s].reverse().join(\"\");\n};\n\nconsole.assert(isPalindrome(\"Never odd or even\"));\nconsole.assert(isPalindrome(\"Élu par cette crapule\"));\nconsole.assert(!isPalindrome(\"Pokko\"));\n```";
export function answersTo(question: string): [string, string] {
  const known = [/snail/i, /haiku/i, /recursion/i].findIndex((r) => r.test(question));
  if (known >= 0) return [duels[known].a.text, duels[known].b.text];
  if (/palindrome/i.test(question)) return [CODE, `Strip everything but letters and digits, then compare with the reverse.\n\n${CODE}`];
  return ["This is a demo, so there is no model behind me. On your server, this would be a real answer.", "Same here. Try one of the ideas under the question: those I can answer."];
}

// ── La maison : les notes tournent, la voix reste à installer ──
const room = { job: null, error: null, installed: false, running: false, restarting: false, update: false, link: null, at: null, answer: null, owner: null, found: [], blocked: null, kept: false, network: "open-pokko_default" };
export const house = () => ({
  docker: true, inDocker: true, search: true, burrows: { desk: "pokko-burrow-pips-desk" },
  voice: { ...room, container: "open-pokko-chirp", volume: "open-pokko-chirp-models", needs: { download: 985, disk: 1620, memory: 2560 } },
  notes: { ...room, installed: true, running: true, link: "ours", answer: "ok", container: "open-pokko-den", volume: "open-pokko-den-data", needs: { download: 1, disk: 2, memory: 64 } },
});

// ── Les services branchés ──
const act = (name: string, title: string, description: string, mode = "auto") => ({ name, title, description, mode });
export const connectors = () => [
  { id: "c1", catalog: "mail", name: "Mailbox", account: "you@example.com", agents: null, source: "mail.example.com", expired: false, outdated: false, tools: [act("search", "Search the mailbox", "Finds emails by sender, subject or words."), act("read", "Read an email", "Opens one email and its attachments."), act("draft", "Prepare a reply", "Leaves a draft in your mailbox."), act("send", "Send an email", "Sends it from your address.", "ask")] },
  { id: "c2", catalog: "calendar-link", name: "Calendar link", account: "Work", agents: ["pip", "tora"], source: "calendar.example.com", expired: false, outdated: false, tools: [act("events", "Read the calendar", "Your events, for the days you ask about.")] },
];
export const hosts = () => ({ hosts: [{ name: "Home server", user: "pokko", host: "192.168.1.20", port: 22, os: { id: "debian", label: "Debian 13" } }], tailscale: { state: "absent", managed: false, machines: [] } });
export const recipes = () => [{ id: "energy", name: "energy_invoice", description: "Downloads the invoice of a month from the energy account.", steps: ["Open energy.example/login", "Sign in, if the session has ended", "Open Your invoices", "Download the invoice of the month"] }];

// ── Les mini-apps : celles du catalogue public, avec les données d'exemple de leurs auteurs ──
const maker = (app: any) => ({ name: app.author, color: "#71717A" });
export const miniApp = (id: string, days = 0) => {
  const app = shelf.find((a: any) => a.id === id)!;
  return { id: `app-${id}`, agentId: null, maker: maker(app), name: app.name, icon: app.icon, fileName: null, origin: { from: "shop", shop: "official", id, release: app.release, author: app.author }, rev: 1, shared: false, createdAt: ago(days * DAY), updatedAt: ago(60), version: 1, release: app.release, files: [] as string[], update: null, withdrawn: null };
};
export const appShop = () => ({ signer: "official", shop: "official", host: "open-pokko.github.io", offline: false, at: ago(12), apps: shelf });

// ── Les amis, par Discord ──
const movie = [at(1, "20:30"), at(2, "20:30"), at(5, "20:30")];
export const friends = () => ({
  bots: [{ id: "pip", name: "Pip", online: true }],
  list: [{ id: "lea", name: "Léa", handle: "lea", pok: "Pip", refused: false, problem: null }, { id: "thomas", name: "Thomas", handle: "thomas", pok: "Pip", refused: false, problem: null }],
  invites: [] as any[],
  plans: [{
    id: "movie", what: "Movie night", minutes: 150, status: "open", chosen: null as number | null, expiresAt: ago(-20 * 60), expired: false,
    slots: movie.map((start) => ({ start: time(start), past: false, send: `Movie night is on: ${new Date(start).toLocaleDateString("en", { weekday: "long" })} at 8:30 pm. See you there.` })),
    guests: [{ id: "lea", name: "Léa", answer: [1, 2], refused: false, problem: null }, { id: "thomas", name: "Thomas", answer: [0, 2], refused: false, problem: null }],
    cancel: { to: ["Léa", "Thomas"], text: "Movie night is off for now. Sorry, another time." },
  }] as any[],
  talks: [] as any[],
});

// Ce que les Poks ont fait ces derniers jours, dans le journal de l'accueil.
export const deeds = () => [
  { id: 3, agentId: "pip", label: "Agenda", text: "Reminder added: Léa's birthday", approvalId: null, time: ago(DAY + 200), undoable: true, undone: false, note: null, files: false },
  { id: 2, agentId: "tora", label: "To-do", text: "Task done: Water the plants", approvalId: null, time: ago(600), undoable: true, undone: false, note: null, files: false },
].sort((a, b) => b.time - a.time);

// ── Les workflows ──
const daily = {
  name: "Post of the day", options: { description: "News, a post, your yes, and it's out.", enabled: true, notify: "always" }, trigger: { kind: "schedule", schedule: { time: "08:00", days: [1, 2, 3, 4, 5] } },
  steps: [
    { id: "s1", kind: "pok", after: [], agentId: "mochi", label: "Find the news", task: "Find the three stories of the day that matter to a small bakery." },
    { id: "s2", kind: "pok", after: ["s1"], agentId: "tora", label: "Write the post", task: "Turn {{Find the news}} into a short, friendly post." },
    { id: "s3", kind: "approval", after: ["s2"], label: "Your yes", question: "Publish this post?" },
    { id: "s4", kind: "library", after: ["s3"], label: "Keep it", title: "Post of the day", content: "{{Write the post}}" },
    { id: "s5", kind: "notify", after: ["s3"], label: "Tell me", message: "The post is out." },
  ],
};
// Ce que chaque étape donne quand elle a fini.
export const SAID: Record<string, string> = {
  s1: "Flour prices ease, a new oven grant opens, and a local market moves to Sundays.", s2: "Good news for early birds: the market moves to Sundays, and so do our croissants.", s5: "Sent",
  ...Object.fromEntries(report.steps.map((s) => [s.id, s.said ?? ""])),
};
const ended = (steps: any[], from: number) => ({ id: `r${from}`, status: "done", startedAt: from, endedAt: from + steps.length * 40_000, input: null, via: "schedule", state: Object.fromEntries(steps.map((s, i) => [s.id, { status: "done", startedAt: from + i * 40_000, endedAt: from + i * 40_000 + 31_000, output: SAID[s.id] || "Done" }])) });
const flow = (id: string, w: any, age: number) => ({ id, token: null, ...w, when: scheduleOf(w.trigger.schedule), nextAt: nextTime(w.trigger.schedule), createdAt: ago(age * DAY), runs: [ended(w.steps, lastTime(w.trigger.schedule))] });
export const workflows = () => [
  flow("w1", daily, 30),
  flow("w2", { ...report, steps: report.steps.map(({ said: _, ...s }) => (s.kind === "library" ? { ...s, content: "{{previous}}" } : s)) }, 45),
];

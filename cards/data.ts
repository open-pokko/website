// Les données inventées de la démo et des cartes du site.

export const two = (n: number) => String(n).padStart(2, "0");
export const dateOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
export const at = (n: number, time: string) => `${dateOf(inDays(n))}T${time}:00`;
export const ago = (minutes: number) => Date.now() - minutes * 60_000;
// Il y a `days` jours, à une heure où on est debout.
export const then = (days: number, time: string) => new Date(at(-days, time)).getTime();
// Le mois d'un voyage qu'on prépare : dans trois mois, avec le temps qu'il y fait d'habitude à Lisbonne.
const soon = new Date(new Date().getFullYear(), new Date().getMonth() + 3, 14);
export const trip = { month: soon.toLocaleDateString("en", { month: "long" }), day: 14 + ((6 - soon.getDay() + 7) % 7), warm: [15, 16, 18, 20, 22, 25, 28, 28, 26, 22, 18, 15][soon.getMonth()] };

// Une semaine à Lisbonne : [code, min, max, pluie].
const WEEK = [[63, 11, 17, 80], [1, 11, 18, 5], [0, 12, 19, 0], [2, 12, 18, 10], [3, 13, 17, 25], [95, 12, 16, 85], [2, 11, 17, 15]];
export const weather = {
  place: "Lisbon", region: "Portugal",
  now: { time: `${dateOf(inDays(0))}T14:00`, code: 63, temp: 16, feels: 15, wind: 18, humidity: 82, day: true },
  hours: WEEK.flatMap(([code, min, max, rain], d) =>
    Array.from({ length: 24 }, (_, h) => {
      const dry = d === 0 && h > 17;
      return { time: `${dateOf(inDays(d))}T${two(h)}:00`, temp: d === 0 && h === 14 ? 16 : Math.round(min + (max - min) * Math.max(0, Math.cos(((h - 15) / 24) * 2 * Math.PI) * 0.5 + 0.5)), code: dry ? (h > 20 ? 1 : 3) : d === 5 && h < 12 ? 61 : code, rain: dry ? 10 : rain, day: h >= 8 && h < 18 };
    })),
  days: WEEK.map(([code, min, max, rain], d) => ({ date: dateOf(inDays(d)), code, min, max, rain, sunrise: `${dateOf(inDays(d))}T07:50`, sunset: `${dateOf(inDays(d))}T17:18`, wind: 24, uv: 2 })),
};

export const mails = {
  query: "", total: 18,
  items: [
    { id: "1", from: "Marie Lewis", address: "marie@school.example", subject: "Parents' evening on Thursday", date: ago(25), preview: "Hello, I can confirm our meeting on Thursday at 6 pm, room 12. Let me know if that still works for you.", group: "todo", unread: true },
    { id: "2", from: "Thomas", address: "thomas@example.com", subject: "Weekend photos", date: ago(60), preview: "Here are the photos from the lake! Can you send me yours too?", group: "todo", unread: true, attachments: 12 },
    { id: "3", from: "Example Bank", address: "security@bank.example", subject: "Your sign-in code", date: ago(8), preview: "Your code is 482913. It expires in ten minutes.", group: "codes", unread: true, code: "482913" },
    { id: "4", from: "Rail Shop", address: "orders@rail.example", subject: "Your ticket to Porto", date: ago(1500), preview: "Thanks for your order. Your ticket is attached.", group: "bills", unread: false, amount: "€58.00", attachments: 1 },
    { id: "5", from: "Green Power", address: "billing@power.example", subject: "Your monthly bill", date: ago(3000), preview: "Your bill is ready. The payment goes out on the 28th.", group: "bills", unread: true, amount: "€74.20" },
  ],
};

export const agenda = {
  events: [
    { title: "Team stand-up", start: at(1, "09:30"), end: at(1, "10:00"), location: "Lavender room" },
    { title: "Lunch with Léa", start: at(1, "12:30"), end: at(1, "13:45"), location: "Chez Paulette" },
    { title: "Sprint review", start: at(1, "15:00"), end: at(1, "16:00") },
    { title: "Client call", start: at(1, "15:30"), end: at(1, "16:15") },
    { title: "Dentist", start: at(2, "09:30"), end: at(2, "10:15") },
    { title: "Gym", start: at(2, "18:00"), end: at(2, "19:00") },
    { title: "Train to Porto", start: at(3, "08:00"), end: at(3, "11:00") },
    { title: "Design workshop", start: at(4, "14:00"), end: at(4, "16:00") },
  ],
};

export const chart = { title: "Monthly sales", type: "line", unit: "€", labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], series: [{ name: "Sales", values: [21000, 23500, 22800, 26000, 28900, 31200, 30100, 33400, 36800, 39900, 44100, 48250] }] };

const wiki = (title: string, excerpt: string) => ({ title, url: `https://en.wikipedia.org/wiki/${title.replace(/ /g, "_")}`, excerpt });
export const search = {
  query: "protect tomatoes from slugs",
  results: [
    wiki("Tomato", "The tomato is a plant whose fruit is an edible berry that is eaten as a vegetable."),
    wiki("Slug", "Slug is a common name for any apparently shell-less terrestrial gastropod mollusc."),
    wiki("Companion planting", "Planting different crops close together, for pest control, pollination and better use of space."),
    wiki("Mulch", "A layer of material applied to the surface of soil, to conserve moisture and reduce weeds."),
  ],
};

// La bande de la démo. Les mêmes visages que sur le reste du site (src/data/crew.ts).
const pok = (id: string, name: string, type: string, look: object, more: object = {}) => ({
  id, name, type, pattern: "plain", banner: "portrait", accessory: "none", prompt: "", model: "", voice: "", wake: "",
  browser: false, computer: false, computerId: "", initiative: false, untrusted: false, paused: false,
  offline: null, busy: false, telegram: null, discord: null, slack: null, teams: null, ...look, ...more,
});
export const crew = [
  pok("pip", "Pip", "assistant", { shape: "pebble", color: "#FF6B4A", eyes: "capsules", mouth: "smile" }, { browser: true, computer: true, initiative: true }),
  pok("mochi", "Mochi", "researcher", { shape: "hexagon", color: "#3B82F6", eyes: "capsules", mouth: "none" }, { browser: true }),
  pok("tora", "Tora", "organizer", { shape: "cloud", color: "#F59E0B", eyes: "round", mouth: "none" }),
  pok("kumo", "Kumo", "mentor", { shape: "leaf", color: "#10B981", eyes: "capsules", mouth: "smile" }),
  pok("nori", "Nori", "skeptic", { shape: "squircle", color: "#8B5CF6", eyes: "sleepy", mouth: "none" }),
];

// ── Les cartes de la page ──
export const letter = { to: "landlord@example.com", subject: "The boiler is cold again", body: "No hot water since this morning. Could you send someone this week?" };

export const visit = [
  { shot: "page-signin", url: "https://energy.example/login", title: "Sign in" },
  { shot: "page-filled", url: "https://energy.example/login", title: "Sign in" },
  { shot: "page-invoices", url: "https://energy.example/invoices", title: "Your invoices" },
];

export const night = [
  { key: 1, label: "Backups checked", amount: "18 s", status: "done", details: ["4 servers, all backed up at 3:00 am"] },
  { key: 2, label: "Price watch", amount: "42 s", status: "done", details: ["Lisbon dropped to €112. I kept the link for you."] },
  { key: 3, label: "Morning brief", amount: "31 s", status: "done", details: ["Rain until 5 pm, two meetings, three emails to answer"] },
];

// Le point du matin, tel que la mission de Pip le pose dans la conversation.
export const brief = {
  time: () => { const d = new Date(); d.setHours(7, 30, 0, 0); return d.getTime(); },
  kpis: [{ label: "Rain until", value: "5 pm" }, { label: "Meetings", value: 2 }, { label: "To answer", value: 3 }],
  text: "Good morning. Take the umbrella, it clears up around 5 pm.\n\n- **10:00** Budget call, then **14:30** design review. Lunch is free.\n- Marie wants a yes for Thursday's parents' evening, Thomas is waiting for your lake photos, and the landlord asks when to come for the boiler.",
  choices: ["Draft the three replies", "Say yes to Marie"],
};

// Le rapport de la semaine : deux Poks côte à côte, un troisième écrit, toi tu dis oui. `said` : ce que l'étape a donné.
export const report = {
  name: "Weekly report",
  trigger: { kind: "schedule", schedule: { time: "9:00", days: [1] } },
  options: { description: "What happened, what is next, on one page.", enabled: true, notify: "always" },
  steps: [
    { id: "past", kind: "pok", after: [], agentId: "mochi", task: "Sum up last week: mail, agenda, tasks", said: "41 emails, 6 meetings, 9 tasks done, 2 late" },
    { id: "next", kind: "pok", after: [], agentId: "kumo", task: "List what is coming this week", said: "4 meetings, a train on Thursday, rent due" },
    { id: "write", kind: "pok", after: ["past", "next"], agentId: "pip", task: "Write the report, one page at most", said: "Done: one page, the two late tasks on top" },
    { id: "ok", kind: "approval", after: ["write"], question: "File this report?" },
    { id: "file", kind: "library", after: ["ok"], title: "Weekly report" },
  ] as { id: string; kind: string; after: string[]; agentId?: string; task?: string; question?: string; title?: string; said?: string }[],
};

// L'Arène : deux modèles inventés, trois questions. Le plus gros ne gagne pas toujours.
export const models: Record<string, { provider: string; name: string; kind: string; model: string; first: number; speed: number; elo: number }> = {
  home: { provider: "home", name: "Home server", kind: "openai", model: "Home 12B", first: 400, speed: 14, elo: 1012 },
  cloud: { provider: "cloud", name: "Cloud", kind: "openai", model: "Cloud large", first: 900, speed: 25, elo: 1031 },
};
export const duels = [
  {
    ask: "A snail climbs a 10 m wall. 3 m up by day, 2 m down by night. How many days to the top?",
    a: { by: "cloud", text: "**10 days.** Each day it gains 3 − 2 = 1 m, and the wall is 10 m high." },
    b: { by: "home", text: "**8 days.** After 7 nights it sits at 7 m. On day 8 it climbs the last 3 m, and it is out before it can slip." },
  },
  {
    ask: "Write a haiku about a Monday morning.",
    a: { by: "home", text: "Coffee going cold,  \nthe week opens one grey eye  \nand asks for minutes." },
    b: { by: "cloud", text: "Alarm, then silence.  \nFive more minutes, says the rain.  \nThe rain is my friend." },
  },
  {
    ask: "Explain recursion to an eight-year-old, in two sentences.",
    a: { by: "cloud", text: "You want to know your place in a queue, so you ask the person in front, who asks the person in front of them. The first one says “one”, and everybody adds one on the way back." },
    b: { by: "home", text: "It's a box with a smaller box inside, with a smaller box inside. You open them all, find the sweet in the last one, then close them again one by one." },
  },
];

// Tora range les téléchargements. Ce que l'essai a vu, puis ce qui a été fait.
export const tidy = {
  before: "I tried this on the side first. Nothing has moved yet.",
  after: "All sorted. Two half-finished downloads are gone, and there's a list of the rest in contents.txt.",
  short: "tidy ~/Downloads",
  did: "Files: 2 deleted, 2 moved, 1 created",
  approval: {
    id: "tidy", agentId: "tora", tool: "computer_run", title: "Run this command", action: "Allow",
    details: [["Computer", "Laptop"], ["Command", "cd ~/Downloads && rm *.part && mkdir Bills && mv *.pdf Bills && ls -R > contents.txt"]],
    input: { command: "cd ~/Downloads && rm *.part && mkdir Bills && mv *.pdf Bills && ls -R > contents.txt" },
    trial: {
      finished: true, tried: true, undoable: true, outside: [],
      deleted: { count: 2, names: ["~/Downloads/film.mkv.part", "~/Downloads/setup.part"] },
      moved: { count: 2, names: ["power-march.pdf", "train-porto.pdf"].map((f) => [`~/Downloads/${f}`, `~/Downloads/Bills/${f}`]) },
      changed: { count: 0, names: [] },
      created: { count: 1, names: ["~/Downloads/contents.txt"] },
    },
  },
};

// Le contrat de location, et le passage que Kumo cite.
const contract = { id: "lease", name: "Rental contract.pdf", kind: "file", paged: true, pages: 6 };
const NOTICE = "7. Notice. The tenant may end this contract at any time. The notice period is one month, and it starts on the day the landlord receives the letter. Notice is given in writing, by registered letter or by hand against a signature.";
export const lease = {
  doc: contract,
  ask: "How much notice do I give before moving out?",
  text: "One month, and it only starts when your landlord gets the letter. Send it registered, or have it signed when you hand it over [Rental contract.pdf, p. 4].",
  sources: [{ ...contract, page: 4 }],
  passages: { query: "notice period moving out", items: [{ ...contract, page: 4, text: NOTICE, share: 1 }] },
  pages: [
    "Rental contract\n\n1. The parties. This contract is made between the landlord and the tenant named on the last page.\n\n2. The home. A two-room flat on the third floor, 46 m², with a cellar and a place in the bike room.",
    "3. Length. The contract starts on the first of the month and runs for three years. It renews itself.\n\n4. Rent. The rent is paid on the 5th of each month, by transfer.",
    "5. Charges. Water, heating of the shared parts and the caretaker are paid monthly, and settled once a year.\n\n6. Repairs. The landlord looks after the boiler, the roof and the windows. The tenant looks after the rest.",
    `${NOTICE}\n\n8. Visits. During the notice period, the tenant lets visitors in for two hours a day at most, on working days.`,
    "9. Deposit. One month of rent, given back within a month of the keys, less any damage written on the way out.",
    "10. Signatures. Read and approved, in two copies, one for each party.",
  ],
};

// Un dîner ce soir. `n` : où on en est, de la question posée à la dernière réponse.
const line = (who: "pok" | "friend", text: string, minutes: number) => ({ who, text, at: ago(minutes) });
export const dinner = {
  ask: "Ask Léa and Thomas if they want dinner out tonight, around 8.",
  report: "Both are in. Léa can only make it for **8:30**, and Thomas knows a small place by the river. Shall I tell them 8:30 there?",
  choices: ["Yes, tell them", "Find somewhere else"],
  talk(n: number) {
    const thomas = { id: "t", name: "Thomas", pok: "Pip", problem: null, status: n > 1 ? "done" : n ? "talking" : "waiting", answer: n > 1 ? "Yes, and suggests the small place by the river." : null, lines: [line("pok", "Hi Thomas! Dinner out tonight, around 8?", 14), ...(n ? [line("friend", "always! what about the little place by the river?", 9)] : []), ...(n > 1 ? [line("pok", "Good idea, I'll pass it on. Thanks!", 9)] : [])] };
    const lea = { id: "l", name: "Léa", pok: "Pip", problem: null, status: n > 3 ? "done" : n > 2 ? "talking" : "waiting", answer: n > 3 ? "Yes, but not before 8:30." : null, lines: [line("pok", "Hi Léa! Dinner out tonight, around 8?", 14), ...(n > 2 ? [line("friend", "yes!! i finish at 8 though", 4)] : []), ...(n > 3 ? [line("pok", "Would 8:30 work for you?", 4), line("friend", "perfect", 3), line("pok", "Great, I'll let them know.", 3)] : [])] };
    return { id: "dinner", agentId: "pip", message: "Dinner out tonight, around 8?", expects: true, open: n < 4, createdAt: ago(14), expiresAt: ago(-24 * 60), guests: [lea, thomas] };
  },
};

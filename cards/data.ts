// Les données inventées de la démo et des cartes du site.

export const two = (n: number) => String(n).padStart(2, "0");
export const dateOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
export const at = (n: number, time: string) => `${dateOf(inDays(n))}T${time}:00`;
export const ago = (minutes: number) => Date.now() - minutes * 60_000;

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

// La bande de la démo. Les mêmes visages que sur le reste du site (CREW, dans main.js).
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

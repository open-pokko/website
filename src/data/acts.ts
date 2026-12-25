// Une journée avec la bande. `card` : la vraie carte de l'app ; la scène 3D porte le même nom (scripts/crew/scenes.ts).
// `hour` : l'heure de l'horloge et de la lumière (scripts/hours.ts), qui continue après minuit. `side` : où se tient la bande.
export const ACTS = [
  { act: "talk", hour: 9, time: "09:00", side: "left", card: "talk", height: 291, title: "They talk to each other", text: "They consult, debate and vote. Put up to six in a group chat and let them carry on." },
  { act: "ask", hour: 12.5, time: "12:30", side: "right", card: "ask", height: 300, title: "They ask first", text: "Sending, buying, signing in or running a command waits for your yes. Passwords never reach the model." },
  { act: "computer", hour: 15, time: "15:00", side: "left", card: "computer", height: 281, title: "They have their own computer", text: "A desktop on your server with a real browser and a terminal. Watch it live, take over any time." },
  { act: "remember", hour: 18.75, time: "18:45", side: "right", card: "remember", height: 265, title: "They remember", text: "Notes, reminders and your documents carry across conversations. Answers quote the page." },
  { act: "model", hour: 21.5, time: "21:30", side: "left", card: "model", height: 167, title: "They work with any model", text: "Local or hosted, one or several. Line up a second one, and it takes over when the first fails." },
  { act: "night", hour: 27, time: "03:00", side: "right", card: "night", height: 138, title: "They work while you sleep", text: "Missions run on their own schedule, and a notification reaches your phone when it matters." },
] as const;

// Le côté sérieux : de vraies cartes de l'app, là aussi. `h` : la place gardée en attendant la carte. `side` : dans quelle colonne.
export const TILES = [
  { card: "workflow", side: 0, h: 614, title: "Turn a routine into a diagram", text: "A trigger, Poks side by side, conditions, waits, and your approval before anything leaves. Follow each run live." },
  { card: "library", side: 0, h: 328, title: "Answers that quote the page", text: "Hand over a folder of PDFs, courses or contracts. One click opens the source." },
  { card: "friends", side: 0, h: 392, title: "They can ask your friends", text: "“Dinner tonight?” Your Pok asks them on Discord and brings back the answers. They don't need Open-Pokko." },
  { card: "arena", side: 1, h: 569, title: "Let two models fight it out", text: "Same question, names hidden. Vote for the better answer, and a leaderboard tells you which model suits your own questions." },
  { card: "undo", side: 1, h: 602, title: "See it before, undo it after", text: "On Linux, the desktop app tries a command away from your files first and shows what it would change. Undo works for 7 days." },
] as const;

export const FAMILY = [
  { pok: "pip", repo: "open-pokko", name: "Open-Pokko", text: "The app. Your crew, their memory, their tools.", made: "TypeScript" },
  { pok: "nori", repo: "burrow", name: "Burrow", text: "A computer of their own, in a container.", made: "Rust" },
  { pok: "white", repo: "nest", name: "Nest", text: "The desktop app that lets them work on your computer, within your limits.", made: "Rust" },
  { pok: "chirp", repo: "chirp", name: "Chirp", text: "A voice and ears, on your own machine.", made: "Python" },
  { pok: "kumo", repo: "den", name: "Den", text: "A shared memory, in linked Markdown notes.", made: "Rust" },
  { pok: "heart", repo: "shop", name: "Shop", text: "Poks made by the community, checked before they move in.", made: "JavaScript" },
  { pok: "violet", repo: "mini-apps", name: "Mini-apps", text: "Small apps to install in one click, signed and locked in.", made: "HTML" },
] as const;
export const ANSWERS = [
  { id: "weather", ask: "Do I need an umbrella today?", pok: "pip", height: 806 },
  { id: "inbox", ask: "Anything new in my inbox?", pok: "mochi", height: 576 },
  { id: "chart", ask: "How are sales doing?", pok: "tora", height: 322 },
  { id: "agenda", ask: "What does tomorrow look like?", pok: "kumo", height: 625 },
  { id: "web", ask: "How do I keep slugs away?", pok: "nori", height: 392 },
] as const;

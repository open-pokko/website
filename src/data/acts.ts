// Les six choses que sait faire la bande. `card` : la vraie carte de l'app ; la scène 3D porte le même nom (scripts/crew/scenes.ts).
export const ACTS = [
  { act: "talk", card: "talk", height: 291, title: "They talk to each other", text: "They consult, debate and vote. Put up to six in a group chat and let them carry on." },
  { act: "ask", card: "ask", height: 300, title: "They ask first", text: "Sending, buying, signing in or running a command waits for your yes. Passwords never reach the model." },
  { act: "remember", card: "remember", height: 265, title: "They remember", text: "Notes, reminders and your documents carry across conversations. Answers quote the page." },
  { act: "computer", card: "computer", height: 281, title: "They have their own computer", text: "A desktop on your server with a real browser and a terminal. Watch it live, take over any time." },
  { act: "model", card: "model", height: 167, title: "They work with any model", text: "Any OpenAI-compatible provider, local or hosted. Add a second one and it takes over when the first fails." },
  { act: "night", card: "night", height: 138, title: "They work while you sleep", text: "Missions run on their own schedule, and a notification reaches your phone when it matters." },
] as const;
export const FAMILY = [
  { pok: "pip", repo: "open-pokko", name: "Open-Pokko", text: "The app. Your crew, their memory, their tools." },
  { pok: "nori", repo: "burrow", name: "Burrow", text: "A computer of their own, in a container." },
  { pok: "white", repo: "nest", name: "Nest", text: "The desktop app that lets them work on your computer, within your limits." },
  { pok: "chirp", repo: "chirp", name: "Chirp", text: "A voice and ears, on your own machine." },
  { pok: "kumo", repo: "den", name: "Den", text: "A shared memory, in linked Markdown notes." },
  { pok: "heart", repo: "shop", name: "Shop", text: "Poks made by the community, checked before they move in." },
  { pok: "violet", repo: "mini-apps", name: "Mini-apps", text: "Small apps to install in one click, signed and locked in." },
] as const;
export const ANSWERS = [
  { id: "weather", ask: "Do I need an umbrella today?", pok: "pip", height: 806 },
  { id: "inbox", ask: "Anything new in my inbox?", pok: "mochi", height: 576 },
  { id: "chart", ask: "How are sales doing?", pok: "tora", height: 322 },
  { id: "agenda", ask: "What does tomorrow look like?", pok: "kumo", height: 625 },
  { id: "web", ask: "How do I keep slugs away?", pok: "nori", height: 392 },
] as const;

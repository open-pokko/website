// Ce qui reste à la maison, et ce qui peut en sortir. Chaque ligne vient du README, de docs/ ou du code de l'app : ne rien ajouter sans l'y vérifier.
import type { Name } from "./crew";
export const ROOMS: { pok: Name; name: string; text: string }[] = [
  { pok: "pip", name: "Conversations", text: "Every word you and your Poks write, in one SQLite file." },
  { pok: "kumo", name: "Memory", text: "What they know about you. Read it, change it, erase it." },
  { pok: "nori", name: "Keys", text: "API keys and bot tokens, encrypted with AES-256-GCM." },
  { pok: "tora", name: "Backups", text: "A copy of the database every day. The last seven are kept." },
  { pok: "chirp", name: "Voice", text: "Speech in and out, with Chirp, on your own machine." },
  { pok: "white", name: "Documents", text: "Your PDFs, courses and contracts, searched on the spot." },
];
export const LEAVES: { to: string; what: string; when: string }[] = [
  { to: "Your AI provider", what: "The conversation, and what an answer needs: memories, passages, mail, files, screenshots.", when: "Never, with a local model" },
  { to: "The web", what: "The words to look for, and the pages a Pok opens.", when: "When a Pok searches or reads" },
  { to: "Your connectors and bots", what: "What the task needs.", when: "Only those you set up" },
  { to: "Open-Meteo, Frankfurter", what: "A city, or two currencies.", when: "For weather and rates" },
  { to: "GitHub", what: "The Shop, the mini-apps and new versions.", when: "When you look" },
  { to: "Notifications", what: "A few words, encrypted for your device.", when: "If you turn them on" },
  { to: "Extras", what: "Speech recognition in the cloud, a shared mini-app, a backup on your own server.", when: "If you turn them on" },
];

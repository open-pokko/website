// Les guides de l'app, lus à la construction dans le dépôt d'à côté (open-pokko/docs). Rien n'est recopié ici :
// un guide ajouté là-bas apparaît tout seul, dans « Encore » tant qu'on ne l'a pas rangé dans GROUPS.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Name } from "../data/crew";
import { REPO } from "../data/links";
import { ids, render, type Page } from "./markdown";

export type Lang = "en" | "fr";
export interface Guide { slug: string; lang: Lang; title: string; what: string; href: string; group: Group; md: string }
export interface Group { id: string; pok: Name; name: string; what: string }

const FOLDER = path.resolve(process.env.POKKO_DOCS || "../open-pokko/docs");
const BASE = import.meta.env.BASE_URL, BLOB = `${REPO}/blob/main/docs/`, RAW = "https://raw.githubusercontent.com/open-pokko/open-pokko/main/docs/";

// [anglais, français] partout. Une phrase vraie par guide : elle sert aussi de description aux moteurs de recherche.
type Two = [en: string, fr: string];
const GROUPS: { id: string; pok: Name; name: Two; what: Two; guides: Record<string, Two> }[] = [
  { id: "start", pok: "pip", name: ["Get started", "Pour commencer"], what: ["From an empty server to a Pok in your pocket.", "D’un serveur vide à un Pok dans ta poche."], guides: {
    installation: ["Start Open-Pokko with Docker, update it with no downtime, and back it up.", "Lancer Open-Pokko avec Docker, le mettre à jour sans coupure et le sauvegarder."],
    configuration: ["Every environment variable, what is set in the app, accounts, badges and languages.", "Les variables d’environnement, les réglages de l’app, les comptes, les badges et les langues."],
    phone: ["Install it like any other app, get notifications, and share things with a Pok.", "L’installer comme une app, recevoir ses notifications et partager vers un Pok."],
  } },
  { id: "poks", pok: "nori", name: ["Your Poks", "Tes Poks"], what: ["What they are, and what they can do for you.", "Ce qu’ils sont, et ce qu’ils savent faire pour toi."], guides: {
    agents: ["Souls, looks, AI providers, tools, memory, groups and debates.", "Âmes, apparence, fournisseurs IA, outils, mémoire, groupes et débats."],
    missions: ["Jobs a Pok does on its own, at the time you want.", "Des travaux qu’un Pok fait tout seul, à l’heure que tu veux."],
    "mini-apps": ["Ask for a small app, keep it, change it by talking, share it with a link.", "Demander une petite app, la garder, la changer en parlant, la partager par lien."],
    pokapp: ["What a .pokapp file holds, and what Open-Pokko checks before trusting one.", "Ce que contient un fichier .pokapp, et ce qu’Open-Pokko vérifie avant de lui faire confiance."],
    voice: ["Talk to a Pok and hear it answer, with speech that runs on your own machine.", "Parler à un Pok et l’entendre répondre, avec une voix qui tourne sur ta machine."],
    computer: ["Give a Pok a desktop on your server, or let it use your PC within your limits.", "Donner un bureau à un Pok sur ton serveur, ou le laisser utiliser ton PC dans tes limites."],
  } },
  { id: "reach", pok: "chirp", name: ["Reach them anywhere", "Les joindre partout"], what: ["In the chat you already have open.", "Dans la messagerie que tu as déjà ouverte."], guides: {
    discord: ["One bot per Pok, with its name and face. It answers when mentioned and debates with the others.", "Un bot par Pok, avec son nom et sa tête. Il répond quand on le mentionne et débat avec les autres."],
    telegram: ["Talk to your Pok from your phone with text, photos, documents and voice messages.", "Parler à ton Pok depuis ton téléphone : texte, photos, documents et messages vocaux."],
    slack: ["A direct message with your Pok, with no public address and no port to open.", "Un message direct avec ton Pok, sans adresse publique ni port à ouvrir."],
    teams: ["A private chat with your Pok in Microsoft Teams, through an Azure bot.", "Une conversation privée avec ton Pok dans Microsoft Teams, par un bot Azure."],
    team: ["Share your Poks with other accounts, and have them ask your friends on Discord.", "Partager tes Poks avec d’autres comptes, et leur faire interroger tes amis sur Discord."],
  } },
  { id: "extend", pok: "tora", name: ["Extend", "Les équiper"], what: ["More tools, and more Poks.", "Plus d’outils, et plus de Poks."], guides: {
    connectors: ["Services, servers, triggers and MCP: what links your Poks to the rest of the world.", "Services, serveurs, déclencheurs et MCP : ce qui relie tes Poks au reste du monde."],
    shop: ["Poks made by others, installed in one click, and what is checked before they move in.", "Des Poks faits par d’autres, à installer en un clic, et ce qui est vérifié avant leur arrivée."],
  } },
  { id: "hood", pok: "green", name: ["Under the hood", "Sous le capot"], what: ["For the curious, and for contributors.", "Pour les curieux, et pour qui veut contribuer."], guides: {
    architecture: ["How the code is organised, how an answer is made, the API and the database.", "L’organisation du code, le trajet d’une réponse, l’API et la base de données."],
  } },
];
const MORE = { id: "more", pok: "mochi" as Name, name: ["More", "Encore"] as Two, what: ["Fresh from the repository.", "Tout juste arrivés du dépôt."] as Two, guides: {} };

const pick = (two: Two, lang: Lang) => two[lang === "fr" ? 1 : 0];
export const home = (lang: Lang) => `${BASE}docs/${lang === "fr" ? "fr/" : ""}`;
const plain = (md: string) => md.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");

function read(lang: Lang) {
  const folder = path.join(FOLDER, lang === "fr" ? "fr" : "");
  const files = existsSync(folder) ? readdirSync(folder).filter((f) => /^[\w-]+\.md$/.test(f) && f !== "README.md") : [];
  if (!files.length) throw new Error(`No guides in ${folder}. The documentation pages are made from the docs folder of open-pokko: clone https://github.com/open-pokko/open-pokko next to this repository, or give the path of its docs folder in POKKO_DOCS.`);
  const left = new Set(files.map((f) => f.slice(0, -3)));
  const group = (g: (typeof GROUPS)[number], slugs: string[]) => {
    const it: Group = { id: g.id, pok: g.pok, name: pick(g.name, lang), what: pick(g.what, lang) };
    const guides = slugs.filter((s) => left.delete(s) || console.warn(`[docs] ${lang}/${s}.md is listed in src/lib/guides.ts but is not in ${folder}`)).map((slug): Guide => {
      const md = readFileSync(path.join(folder, `${slug}.md`), "utf8"), said = g.guides[slug];
      const first = md.split(/\n{2,}/).find((p) => /^[\p{L}“«"*]/u.test(p)) ?? "";
      return { slug, lang, md, group: it, href: `${home(lang)}${slug}/`, title: plain(md.match(/^# (.+)$/m)?.[1] ?? slug), what: said ? pick(said, lang) : plain(first.replace(/\s+/g, " ")).match(/^.+?[.!?](?=\s|$)/)?.[0] ?? "" };
    });
    return { ...it, guides };
  };
  const groups = GROUPS.map((g) => group(g, Object.keys(g.guides)));
  if (left.size) groups.push(group(MORE, [...left].sort()));
  return groups.filter((g) => g.guides.length);
}

// En ligne, une seule lecture ; en travaillant, on relit pour voir ses changements.
const kept = new Map<Lang, ReturnType<typeof read>>();
export function shelf(lang: Lang) {
  if (import.meta.env.DEV) return read(lang);
  if (!kept.has(lang)) kept.set(lang, read(lang));
  return kept.get(lang)!;
}
export const guides = (lang: Lang) => shelf(lang).flatMap((g) => g.guides);
export const source = (lang: Lang, slug: string) => `${lang === "fr" ? "fr/" : ""}${slug}.md`;
export const github = (g: Guide) => `${BLOB}${source(g.lang, g.slug)}`;
/** Pour proposer un changement : les contributions vont sur dev, main ne prend que dev. */
export const edit = (g: Guide) => `${REPO}/edit/dev/docs/${source(g.lang, g.slug)}`;

const anchors = new Map<string, Set<string>>();
const has = (md: string, id: string) => { if (!anchors.has(md)) anchors.set(md, ids(md)); return anchors.get(md)!.has(id); };

const clear = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

/** Un lien vers un guide mène à sa page ici ; vers un autre fichier du dépôt, à GitHub. Une ancre disparue aussi : là-bas, l'ancienne version la garde. */
export function route(href: string, from = BLOB) {
  if (href.startsWith("#")) return { href, out: false };
  if (!URL.canParse(href, from)) return { href, out: true }; // une adresse d'exemple (http://localhost:PORT) n'arrête pas la construction
  const url = new URL(href, from), to = url.href.match(/^https:\/\/github\.com\/open-pokko\/open-pokko\/blob\/[^/]+\/docs\/(fr\/)?([\w-]+)\.md(?:#(.*))?$/);
  if (to) {
    const guide = guides(to[1] ? "fr" : "en").find((g) => g.slug === to[2]), id = clear(to[3] ?? "");
    if (guide && (!id || has(guide.md, id))) return { href: guide.href + (id ? `#${id}` : ""), out: false };
    if (from !== BLOB) console.warn(`[docs] ${from} links to ${href}, which does not exist`);
  }
  return { href: url.href, out: true };
}

const pages = new Map<string, Promise<Page>>();
export function open(g: Guide): Promise<Page> {
  const key = g.lang + g.md;
  if (!pages.has(key)) pages.set(key, render(g.md, {
    link: (href) => route(href, github(g)),
    image: (src) => new URL(src, `${RAW}${source(g.lang, g.slug)}`).href,
    anchor: g.lang === "fr" ? "Lien vers" : "Link to", french: g.lang === "fr",
  }));
  return pages.get(key)!;
}

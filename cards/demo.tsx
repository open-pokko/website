// La démo du haut de la page : l'app entière, dans son cadre, avec un faux serveur (server.ts).
import { createRoot } from "react-dom/client";
import { loadLanguage } from "@/lib/i18n";
import { trip } from "./data";
import { idle, install, reset, waiting, warm } from "./server";

// Dans un cadre, prendre le focus ou faire défiler bougerait toute la page du site : on reste chez nous.
const focus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function () { if (document.hasFocus()) focus.call(this, { preventScroll: true }); };
Element.prototype.scrollIntoView = function (how) {
  let box = this.parentElement;
  while (box && box.scrollHeight <= box.clientHeight + 1) box = box.parentElement;
  if (!box || box === document.documentElement || box === document.body) return;
  const mine = this.getBoundingClientRect(), its = box.getBoundingClientRect();
  if (typeof how === "object" && how.block === "nearest") { if (mine.top < its.top) box.scrollTop += mine.top - its.top; else if (mine.bottom > its.bottom) box.scrollTop += mine.bottom - its.bottom; }
  else box.scrollTop += mine.top - its.top - (typeof how === "object" && how.block === "center" ? (its.height - mine.height) / 2 : 0);
};
// L'icône de l'onglet et les notifications restent celles du site.
Object.defineProperty(navigator, "setAppBadge", { value: async () => {} });
// Pas de service worker non plus : la démo ne s'installe pas chez le visiteur.
Object.defineProperty(navigator, "serviceWorker", { value: { register: () => new Promise(() => {}), ready: new Promise(() => {}), controller: null, addEventListener() {}, removeEventListener() {}, getRegistration: async () => undefined, getRegistrations: async () => [] } });

install();
// Un fichier à télécharger viendrait d'un vrai serveur ; un lien vers dehors s'ouvre dehors, jamais dans ce cadre.
addEventListener("click", (e) => {
  const link = e.composedPath().find((x): x is HTMLAnchorElement => x instanceof HTMLAnchorElement && !!x.getAttribute("href"));
  if (!link || link.getAttribute("href")!.startsWith("#") || /^(blob|data):/.test(link.href)) return;
  if (/^\/api\//.test(link.getAttribute("href")!)) { e.preventDefault(); (globalThis as any).pokkoOnly?.(); }
  else if (!link.target) { link.target = "_blank"; link.rel = "noreferrer"; }
}, { capture: true });
try { localStorage.setItem("pokko-inspector", "null"); sessionStorage.removeItem("pokko-drafts"); } catch {}
await loadLanguage("en");
const { default: App } = await import("@/components/app/pokko-app");
if (!location.hash) location.replace("#/agent/pip");
createRoot(document.getElementById("app")!).render(<App />);

// ── Les trois scènes, jouées dans la vraie app ──
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STOP = Symbol("stop");
let run = 0;
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
const button = (words: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent!.trim() === words || b.getAttribute("aria-label") === words);

async function pause(id: number, ms: number) { await new Promise((r) => setTimeout(r, ms)); if (id !== run) throw STOP; }
async function until(id: number, ready: () => unknown, limit = 8000) { for (let t = 0; t < limit && !ready(); t += 50) await pause(id, 50); return ready(); }

async function type(id: number, text: string) {
  const box = (await until(id, () => $<HTMLTextAreaElement>("textarea"))) as HTMLTextAreaElement;
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  for (let n = reduced ? text.length : 1; n <= text.length; n++) { set.call(box, text.slice(0, n)); box.dispatchEvent(new Event("input", { bubbles: true })); await pause(id, 22); }
  await pause(id, 350);
  // Le bouton de cette zone de saisie : la page en compte parfois deux.
  let around: HTMLElement | null = box;
  while (around && !around.querySelector('[aria-label="Send"]')) around = around.parentElement;
  around?.querySelector<HTMLElement>('[aria-label="Send"]')?.click();
}

const SCENES: { view: string; ask: string; screen?: boolean }[] = [
  { view: "agent/pip", ask: `Find a cheap weekend in Lisbon in ${trip.month}, and ask @Mochi about the weather.` },
  { view: "group/offsite", ask: "Lisbon or Porto for the offsite? Talk it over, then vote." },
  { view: "agent/pip", ask: "Get my March invoice from my energy account.", screen: true },
];

async function play(n: number) {
  const id = ++run, scene = SCENES[n];
  reset();
  location.replace("#/band");
  document.dispatchEvent(new Event("visibilitychange")); // l'app relit son état
  try {
    await pause(id, 120);
    const close = button("Close panel");
    close?.click();
    location.replace(`#/${scene.view}`);
    if (scene.screen) { warm(); if (innerWidth >= 1024) { await until(id, () => button("See its screen")); button("See its screen")?.click(); } }
    await pause(id, 700);
    await type(id, scene.ask);
    await pause(id, 400);
    // Sans visiteur, la scène dit oui à sa place.
    while (!idle()) {
      if (waiting() && button("Allow")) { await pause(id, 2300); button("Allow")?.click(); await pause(id, 500); }
      await pause(id, 120);
    }
    await pause(id, 4200);
    parent.postMessage({ pokko: "next" }, location.origin);
  } catch (e) { if (e !== STOP) throw e; }
}

// Le visiteur prend la main : la scène s'arrête là où elle en est, l'app est à lui.
for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, (e) => { if (e.isTrusted && run >= 0) { run++; parent.postMessage({ pokko: "yours" }, location.origin); } }, { capture: true });
// La page du site choisit la scène. Par message : appelée en direct, nos adresses se liraient depuis sa page à elle.
addEventListener("message", (e) => { if (e.origin === location.origin && e.source === parent && typeof e.data?.play === "number") void play(e.data.play); });
await new Promise<void>((r) => { const look = () => ($("textarea") ? r() : setTimeout(look, 50)); look(); });
parent.postMessage({ pokko: "ready" }, location.origin);

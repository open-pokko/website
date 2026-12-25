// Ce qui anime la page. Rien ici n'est nécessaire pour la lire : tout arrive en plus, au fur et à mesure.
import { demo } from "./app-window";
import { day } from "./day";
import { glaze, settle } from "./glass";
import { shine } from "./light";
import { minis } from "./minis";
import { nest } from "./nest";
import { terminal } from "./terminal";

const BASE = import.meta.env.BASE_URL;
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Apparition au défilement. L'ouverture n'en a pas : elle est là tout de suite.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
document.querySelectorAll(".reveal").forEach((node) => seen.observe(node));
root.classList.add("js");

// Le menu du téléphone se referme quand on a choisi.
const menu = document.querySelector<HTMLElement>("#menu");
menu?.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) menu.hidePopover(); });

// La page où l'on est, dans la barre.
const links = new Map([...document.querySelectorAll<HTMLAnchorElement>(".nav [data-spot]")].map((a) => [a.dataset.spot!, a]));
const spots = new Set<string>(); // une section peut en contenir une autre : la plus précise l'emporte
const here = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) spots.add(e.target.id); else spots.delete(e.target.id);
  const last = [...links.keys()].filter((id) => spots.has(id)).at(-1);
  for (const [id, a] of links) if (id === last) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
}, { rootMargin: "-45% 0px -55% 0px" });
for (const id of links.keys()) { const node = document.getElementById(id); if (node) here.observe(node); }

shine();
const later = (what: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(what, { timeout: 1500 }) : setTimeout(what, 200));
later(glaze);
// La machine peine (crew/stage.ts) : le verre se simplifie, puis ne floute plus rien.
addEventListener("pokko:slow", (e) => { settle(); if ((e as CustomEvent<number>).detail > 2) root.classList.add("slow"); });
demo(BASE);
minis(BASE);
terminal();
nest();

// Les cartes du chat : les composants de l'app (demo/cards.js), chargés à l'approche.
const cards = new Set(document.querySelectorAll("[data-card]"));
const bring = async (card: Element) => {
  if (!cards.delete(card)) return;
  near.unobserve(card);
  const { mount } = await import(/* @vite-ignore */ `${BASE}demo/cards.js`);
  await mount(card);
  card.classList.add("on");
};
const near = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) bring(e.target); }, { rootMargin: "300px" });
cards.forEach((n) => near.observe(n));
// Au clavier, on irait d'un lien au suivant sans jamais voir les cartes : à la première tabulation, elles arrivent toutes.
addEventListener("keydown", function tab(e) { if (e.key === "Tab") { removeEventListener("keydown", tab); cards.forEach(bring); } });

// Un lien vers une section passe devant des cartes qui grandissent en arrivant : une fois arrêté, on vérifie qu'on est au bon endroit.
let watch = 0;
function aim(hash: string) {
  const el = document.getElementById(hash.slice(1));
  clearInterval(watch);
  if (!el) return;
  let last = NaN, calm = 0, left = 50;
  watch = window.setInterval(() => {
    if (!--left || calm > 3) return clearInterval(watch);
    if (scrollY !== last) { last = scrollY; calm = 0; return; } // ça défile encore
    if (Math.abs(el.getBoundingClientRect().top - 96) > 6) el.scrollIntoView({ behavior: "instant" });
    calm = scrollY === last ? calm + 1 : 0;
  }, 140);
}
for (const gesture of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(gesture, () => clearInterval(watch), { passive: true });
addEventListener("click", (e) => { const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href*='#']"); if (a && a.pathname === location.pathname) aim(a.hash); });
if (location.hash) aim(location.hash);

// La bande en 3D, une fois la page servie. Jusque-là, et partout où elle ne peut pas tourner, sa photo tient la place.
const saving = (navigator as any).connection?.saveData;
addEventListener("pokko:stuck", () => flat(), { once: true });
const flat = () => { root.classList.add("flat"); document.querySelectorAll("source[data-doze]").forEach((s) => s.remove()); };
if (reduced || saving) flat();
else {
  day();
  const go = () => import("./crew").then(({ start }) => start(BASE)).catch((e) => { flat(); if (import.meta.env.DEV) console.error(e); });
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 400));
  if (document.readyState === "complete") idle(); else addEventListener("load", idle, { once: true });
}

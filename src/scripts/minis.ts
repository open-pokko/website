// Les mini-apps : celles du catalogue, ouvertes dans leur cage, avec des données inventées.
// Le catalogue est publié à côté du site, sous la même adresse : la cage ne répond qu'à une page de chez elle.
import { CREW, type Name } from "../data/crew";
import { draw } from "../data/draw";

const DAY = 864e5;
type Cage = { openCage: (frame: HTMLIFrameElement, options: object) => () => void };
type Entry = { id: string; name: string; file: string; shots: { lang: string; file: string }[] };

export function minis(base: string) {
  const CATALOGUE = new URL("../mini-apps/", new URL(base, location.href)).href;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mini = document.querySelector<HTMLElement>("#mini")!, phone = mini.querySelector<HTMLElement>(".phone .glass-screen")!;
  const choices = [...document.querySelectorAll<HTMLButtonElement>("[data-app]")];
  const kept: Record<string, Record<string, string>> = {}; // ce qu'on y écrit, jusqu'à ce qu'on quitte la page
  let shelf: Promise<{ openCage: Cage["openCage"]; apps: Entry[] }> | undefined, quit: (() => void) | undefined, pick = 0;

  async function getShelf() {
    const [{ openCage }, { DATA, MADE }, { apps }] = await Promise.all([
      import(/* @vite-ignore */ `${CATALOGUE}cage.js`) as Promise<Cage>,
      import("../data/app-data"),
      fetch(`${CATALOGUE}catalog.json`).then((r) => r.json()).then((c) => JSON.parse(c.signed) as { apps: Entry[] }),
    ]);
    // Les dates inventées avancent d'un nombre entier de jours, sans jamais dépasser maintenant.
    const late = Math.max(0, Math.floor((Date.now() - MADE) / DAY)) * DAY;
    const today = (_: string, v: unknown) => (typeof v === "number" && v > 1.7e12 ? v + late : v);
    for (const [id, data] of Object.entries(DATA)) kept[id] = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v, today)]));
    return { openCage, apps };
  }

  async function open(button: HTMLButtonElement) {
    const mine = ++pick, { app: id, ask, by, color } = button.dataset as Record<string, string>;
    choices.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    mini.style.setProperty("--tint", color);
    mini.querySelector("figcaption")!.textContent = ask;
    const pok = mini.querySelector<HTMLElement>(".pok")!;
    if (pok.dataset.pok !== by) {
      pok.dataset.pok = by;
      pok.innerHTML = draw(CREW[by as Name], "mini-pok");
      if (!reduced) pok.animate([{ transform: "translateY(100%)" }, { transform: "translateY(-8%) scale(.96, 1.05)", offset: 0.6 }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
    quit?.(); quit = undefined;
    phone.replaceChildren();
    const sorry = () => {
      const p = document.createElement("p");
      p.innerHTML = `This app can't open here right now. <a class="link" href="https://open-pokko.github.io/mini-apps/">Try it in the catalogue</a>`;
      phone.replaceChildren(p);
    };
    try {
      const { openCage, apps } = await (shelf ??= getShelf());
      const app = apps.find((a) => a.id === id)!;
      // Trop ancien pour bien enfermer une app : on montre sa photo.
      if (!(window as any).trustedTypes) {
        const shot = app.shots.filter((s) => s.lang === "en")[1].file;
        if (mine === pick) phone.replaceChildren(Object.assign(document.createElement("img"), { src: CATALOGUE + shot, alt: `${app.name} on a phone` }));
        return;
      }
      const file = await fetch(CATALOGUE + app.file);
      const { html } = await new Response(file.body!.pipeThrough(new DecompressionStream("gzip"))).json();
      if (mine !== pick) return;
      const frame = Object.assign(document.createElement("iframe"), { title: app.name });
      phone.replaceChildren(frame);
      const values = (kept[id] ??= {});
      quit = openCage(frame, {
        html, dark: true, lang: "en", src: `${CATALOGUE}cage.html`,
        values: () => values,
        save: (changes: Record<string, string | null>) => { for (const [k, v] of Object.entries(changes)) if (v === null) delete values[k]; else values[k] = v; },
        stop: sorry,
      });
      setTimeout(() => frame.classList.add("on"), 250);
    } catch {
      shelf = undefined;
      if (mine === pick) sorry();
    }
  }
  for (const button of choices) button.addEventListener("click", () => {
    void open(button);
    // Sur une colonne, l'app est plus bas que la liste.
    if (mini.getBoundingClientRect().top > button.getBoundingClientRect().bottom) mini.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  });
  const near = new IntersectionObserver((e) => {
    if (!e.at(-1)!.isIntersecting) return;
    near.disconnect();
    // Au doigt, le plateau du jeu retiendrait la page qui défile : on commence par la liste de courses.
    if (!pick) void open(matchMedia("(hover: hover)").matches ? choices[0] : choices[1]);
  }, { rootMargin: "300px" });
  near.observe(mini);
}

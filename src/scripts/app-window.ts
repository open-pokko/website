// La démo : l'app entière, dans un cadre (demo.html). Trois scènes s'y jouent d'elles-mêmes, jusqu'à ce qu'on y touche.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const LASTS = [17, 17, 20]; // secondes, pour la barre de chaque scène

export function demo(base: string) {
  const stage = document.querySelector<HTMLElement>("#stage")!;
  const tabs = [...stage.querySelectorAll<HTMLButtonElement>(".scenes button")];
  let frame: HTMLIFrameElement | null = null, ready = false, visible = false, auto = true, scene = -1, queued: number | null = 0;

  function play(index: number) {
    queued = index;
    if (!ready || !visible) return;
    queued = null; scene = index;
    tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === index)); t.tabIndex = i === index ? 0 : -1; });
    const bar = tabs[index].querySelector("i")!; // relancer la barre de progression
    bar.replaceWith(bar.cloneNode());
    tabs[index].style.setProperty("--dur", `${LASTS[index]}s`);
    stage.classList.remove("yours");
    frame!.contentWindow!.postMessage({ play: index }, location.origin);
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { auto = !reduced; load(); play(i); });
    t.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = (i + step + tabs.length) % tabs.length;
      tabs[next].focus(); tabs[next].click();
    });
  });
  addEventListener("message", (e) => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
    if (e.data.pokko === "ready") { ready = true; stage.classList.add("on"); if (queued !== null) play(queued); }
    if (e.data.pokko === "yours") { auto = false; stage.classList.add("yours"); }
    if (e.data.pokko === "next" && auto && !reduced) play((scene + 1) % tabs.length);
  });
  new IntersectionObserver((e) => { visible = e.at(-1)!.isIntersecting; if (visible && queued !== null) play(queued); }, { threshold: 0.25 }).observe(stage);

  // Une vraie app pèse lourd : sa photo attend à sa place, et elle n'arrive que si on descend vers elle.
  function load() {
    if (frame) return;
    near.disconnect();
    frame = Object.assign(document.createElement("iframe"), { title: "Open-Pokko, live demo", src: `${base}demo.html` });
    stage.querySelector(".app")!.append(frame);
  }
  const near = new IntersectionObserver((e) => { if (e.at(-1)!.isIntersecting) load(); }, { rootMargin: "0px 0px -22% 0px" });
  near.observe(stage);
  // Hors de vue, l'app ne se dessine plus : sa pluie et ses cartes ralentiraient le reste de la page.
  new IntersectionObserver((e) => { stage.querySelector<HTMLElement>(".app")!.style.contentVisibility = e.at(-1)!.isIntersecting ? "" : "hidden"; }, { rootMargin: "150px" }).observe(stage);
}

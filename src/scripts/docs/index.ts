// Les guides se lisent sans script. Ici : la lumière, le sommaire qui suit, les boutons copier, et l'ouverture de la recherche.
import { glaze } from "../glass";
import { shine } from "../light";

document.documentElement.classList.add("js");
const $ = <T extends Element>(s: string, from: ParentNode = document) => from.querySelector<T>(s);
const later = (what: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(what, { timeout: 1500 }) : setTimeout(what, 200));
shine();
later(glaze);
addEventListener("load", () => setTimeout(() => document.documentElement.classList.add("glide"), 100));

// ── Le sommaire : la lumière couvre les parties qu'on a sous les yeux. ──
const toc = $<HTMLElement>("#toc"), links = [...(toc?.querySelectorAll<HTMLAnchorElement>("li a") ?? [])];
const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))!);
if (toc && heads.every(Boolean) && heads.length) {
  const list = $<HTMLElement>("ul", toc)!, text = $<HTMLElement>(".prose")!;
  let tops: number[] = [], frame = 0, was = "";
  const measure = () => { tops = [...heads.map((h) => h.getBoundingClientRect().top + scrollY), text.getBoundingClientRect().bottom + scrollY]; follow(); };
  const follow = () => {
    frame = 0;
    const from = scrollY + 110, to = scrollY + innerHeight - 90;
    let a = tops.findIndex((_, i) => i < heads.length && tops[i + 1] > from), b = a;
    if (a < 0) a = b = heads.length - 1;
    while (b + 1 < heads.length && tops[b + 1] < to) b++;
    if (was === `${a}-${b}`) return;
    was = `${a}-${b}`;
    links.forEach((l, i) => { l.classList.toggle("seen", i >= a && i <= b); if (i === a) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current"); });
    if (!list.offsetHeight) return; // sommaire rangé : rien à placer
    const top = links[a].offsetTop, end = links[b].offsetTop + links[b].offsetHeight;
    list.style.setProperty("--from", `${top}px`); list.style.setProperty("--to", `${end}px`);
    // Un long sommaire suit la lecture.
    const y = list.offsetTop + top;
    if (y < toc.scrollTop + 60 || y > toc.scrollTop + toc.clientHeight - 130) toc.scrollTo({ top: y - toc.clientHeight / 3, behavior: "smooth" });
  };
  new ResizeObserver(() => { was = ""; measure(); }).observe(text);
  addEventListener("scroll", () => { frame ||= requestAnimationFrame(follow); }, { passive: true });
  toc.addEventListener("toggle", () => { was = ""; follow(); });
}
// La barre du bas laisse la place au pied de page.
const dock = $(".dock"), foot = $("footer.footer");
if (dock && foot) new IntersectionObserver(([e]) => dock.classList.toggle("away", e.isIntersecting), { rootMargin: "0px 0px -80px" }).observe(foot);
// Une feuille se referme quand on a choisi.
for (const sheet of document.querySelectorAll<HTMLElement>(".sheet")) sheet.addEventListener("click", (e) => { if ((e.target as Element).closest("a, [data-search]") && sheet.matches(":popover-open")) sheet.hidePopover(); });
// La liste s'ouvre sur la page où l'on est.
const side = $<HTMLElement>("#guides"), current = $<HTMLElement>("[aria-current]", side ?? document);
const reach = () => { if (side && current && current.offsetTop > side.clientHeight - 90) side.scrollTop = current.offsetTop - side.clientHeight / 2; };
reach();
side?.addEventListener("toggle", reach);

// ── Le code : un bouton pour copier. Ce qui dépasse doit pouvoir défiler au clavier. ──
const french = $(".docs")?.getAttribute("lang") === "fr", [COPY, COPIED] = french ? ["Copier", "Copié"] : ["Copy", "Copied"];
const icon = (d: string) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SHEETS = icon('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'), TICK = icon('<path d="M20 6 9 17l-5-5"/>');
for (const box of document.querySelectorAll<HTMLElement>(".code")) {
  const button = Object.assign(document.createElement("button"), { type: "button", className: "copy-it", innerHTML: SHEETS, title: COPY, ariaLabel: COPY });
  let back = 0;
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText($("pre", box)!.textContent!);
    button.classList.add("done"); button.innerHTML = TICK; button.ariaLabel = COPIED;
    clearTimeout(back);
    back = window.setTimeout(() => { button.classList.remove("done"); button.innerHTML = SHEETS; button.ariaLabel = COPY; }, 1600);
  });
  box.append(button);
}
const wide = new ResizeObserver((all) => { for (const { target } of all) { if (target.scrollWidth > target.clientWidth + 1) (target as HTMLElement).tabIndex = 0; else target.removeAttribute("tabindex"); } });
document.querySelectorAll(".code pre, .table").forEach((n) => wide.observe(n));

// ── Les nouveautés : « il y a 4 jours », et un tri qu'on peut partager (?only=nest, lu dans changelog.astro). ──
const ago = (date: Date) => {
  const days = Math.round((new Date(date.toDateString()).getTime() - new Date(new Date().toDateString()).getTime()) / 864e5), say = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return days > -14 ? say.format(days, "day") : days > -60 ? say.format(Math.round(days / 7), "week") : say.format(Math.round(days / 30.4), "month");
};
for (const time of document.querySelectorAll<HTMLTimeElement>("time[data-ago]")) time.append(`, ${ago(new Date(time.dateTime))}`);
const only = [...document.querySelectorAll<HTMLInputElement>("[name=only]")];
for (const choice of only) choice.addEventListener("change", () => { history.replaceState(null, "", choice.value === "all" ? location.pathname : `?only=${choice.value}`); const line = $(".line")!; if (line.getBoundingClientRect().top < 0) line.scrollIntoView(); });
// Un lien vers une version que le tri cache : tout revient.
const unveil = () => { const goal = document.getElementById(location.hash.slice(1)); if (goal && !goal.offsetHeight) { only[0].checked = true; history.replaceState(null, "", location.pathname + location.hash); goal.scrollIntoView(); } };
if (only.length) { addEventListener("hashchange", unveil); unveil(); }

// ── La recherche : tout son code et son index attendent qu'on l'ouvre. ──
if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelectorAll("[data-keys]").forEach((k) => { k.textContent = "⌘K"; });
const box = $<HTMLDialogElement>("#search");
const find = () => { if (box && !box.open) { box.showModal(); $<HTMLInputElement>("input", box)!.select(); import("./search").then(({ search }) => search(box)); } };
document.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-search]")) find(); });
document.addEventListener("keydown", (e) => {
  const typing = (e.target as Element).closest?.("input, textarea, select, [contenteditable]");
  if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey)) { e.preventDefault(); if (box?.open) box.close(); else find(); }
});

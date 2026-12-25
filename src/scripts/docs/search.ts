// La recherche des guides, tout entière dans la page : pas de service, rien ne part.
import type { Index } from "../../lib/shelfmark";

interface Part { id: string; title: string; text: string; low: string; lowTitle: string }
interface Doc { href: string; title: string; low: string; group: string; pok: string; parts: Part[] }

// Sans accents ni majuscules, à longueur égale : une position trouvée ici vaut dans le texte d'origine.
const fold = (s: string) => [...s].map((c) => { const f = c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace("’", "'"); return f.length === c.length ? f : c; }).join("");
const LETTER = /[\p{L}\p{N}]/u;
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Où est ce mot, et vaut-il mieux qu'un bout de mot ? */
function spot(low: string, term: string): [at: number, start: boolean] {
  let loose = -1;
  for (let i = low.indexOf(term); i >= 0; i = low.indexOf(term, i + 1)) {
    if (!i || !LETTER.test(low[i - 1]) || !LETTER.test(term[0])) return [i, true];
    if (loose < 0) loose = i;
  }
  return [loose, false];
}
function paint(s: string, low: string, terms: string[]) {
  const on = new Uint8Array(s.length);
  for (const t of terms) for (let i = low.indexOf(t); i >= 0; i = low.indexOf(t, i + 1)) if (t.length > 2 || !i || !LETTER.test(low[i - 1])) on.fill(1, i, i + t.length);
  let out = "", at = 0;
  while (at < s.length) { let end = at; while (end < s.length && on[end] === on[at]) end++; const bit = escape(s.slice(at, end)); out += on[at] ? `<mark>${bit}</mark>` : bit; at = end; }
  return out;
}
/** L'extrait : autour du premier mot trouvé, sans couper un mot. */
function extract({ text, low }: Part, terms: string[]) {
  const spots = terms.map((t) => spot(low, t)[0]).filter((i) => i >= 0), hit = spots.length ? Math.min(...spots) : 0;
  let from = Math.max(0, hit - 46); if (from) from = text.indexOf(" ", from) + 1;
  const cut = text.slice(from, from + 170), to = from + 170 < text.length ? cut.lastIndexOf(" ") : cut.length;
  return `${from ? "…" : ""}${paint(cut.slice(0, to), low.slice(from, from + to), terms)}${from + to < text.length ? "…" : ""}`;
}
// Une lettre de travers, oubliée ou en trop.
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

let docs: Doc[] = [], poks: Index["poks"] = {}, book: Set<string> | undefined;
function look(terms: string[], whole: string) {
  const found = docs.flatMap((d) => {
    const named = terms.map((t) => spot(d.low, t));
    const parts = d.parts.flatMap((p, n) => {
      let score = 0, own = 0;
      for (const [i, t] of terms.entries()) {
        const [head, headStart] = p.lowTitle ? spot(p.lowTitle, t) : [-1, false], [body, bodyStart] = spot(p.low, t), [page, pageStart] = named[i];
        if (head < 0 && body < 0 && page < 0) return [];
        if (head >= 0) score += headStart ? (head ? 34 : 42) : 12;
        if (body >= 0) score += (bodyStart ? 9 : 3) + Math.max(0, 4 - body / 120);
        if (page >= 0) score += pageStart ? 16 : 4;
        if (head >= 0 || body >= 0) own++;
      }
      // Le titre d'une page ne ramène que son début, pas toutes ses parties.
      if (!own && n) return [];
      if (!n && named.every(([i]) => i >= 0)) score += 60;
      if (whole.includes(" ")) score += p.lowTitle.includes(whole) ? 40 : p.low.includes(whole) ? 18 : 0;
      return [{ part: p, score: score * (own ? 1 : 0.8) }];
    }).sort((a, b) => b.score - a.score).slice(0, 4);
    return parts.length ? [{ doc: d, parts, best: parts[0].score + parts.length }] : [];
  });
  return found.sort((a, b) => b.best - a.best).slice(0, 7);
}

let loading: Promise<void> | undefined, lost = false;
/** L'index, une seule fois. S'il n'arrive pas, la frappe suivante le redemande. */
const load = (from: string) => (loading ??= fetch(from).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((data: Index) => {
  poks = data.poks;
  docs = data.pages.map(([href, title, group, pok, what, parts]) => ({ href, title, group, pok, low: fold(title), parts: [{ id: "", title: "", text: what }, ...parts.map(([id, title, text]) => ({ id, title, text }))].map((p) => ({ ...p, low: fold(p.text), lowTitle: fold(p.title) })) }));
}).then(() => { lost = false; }, () => { lost = true; loading = undefined; }));

function prepare(box: HTMLDialogElement) {
  const input = box.querySelector("input")!, list = box.querySelector<HTMLElement>(".search-list")!, none = box.querySelector<HTMLElement>(".search-none")!, reply = none.querySelector("p")!;
  const say = box.querySelector(".search-say")!, count = box.querySelector("output")!, words = JSON.parse(box.dataset.words!), start = list.innerHTML, nothing = reply.innerHTML;
  let picked = 0;
  const options = () => [...list.querySelectorAll<HTMLAnchorElement>("[role=option]")];
  const pick = (to: number, move = true) => {
    const all = options(); if (!all.length) { input.removeAttribute("aria-activedescendant"); return; }
    picked = (to + all.length) % all.length;
    all.forEach((o, i) => o.setAttribute("aria-selected", String(i === picked)));
    input.setAttribute("aria-activedescendant", all[picked].id);
    if (move) { if (picked) all[picked].scrollIntoView({ block: "nearest" }); else list.scrollTop = 0; }
  };
  // Des pages et leur nombre ; sinon une phrase, dite par un Pok.
  const put = (pages: string, note: string) => {
    list.innerHTML = pages; list.hidden = !pages; none.hidden = Boolean(pages);
    input.setAttribute("aria-expanded", String(Boolean(pages)));
    if (!pages) reply.innerHTML = note;
    count.textContent = pages && note; say.textContent = pages ? note : reply.innerText;
    pick(0);
  };
  const show = () => {
    const whole = fold(input.value).replace(/\s+/g, " ").trim();
    let terms = [...new Set(whole.split(" ").filter(Boolean))];
    if (!terms.length) return put(start, "");
    if (!docs.length) return put("", lost ? words.broken : words.wait);
    let found = look(terms, whole);
    if (!found.length) {
      // Rien ? Peut-être une faute de frappe : le mot des guides le plus proche.
      book ??= new Set(docs.flatMap((d) => [d.low, ...d.parts.flatMap((p) => [p.lowTitle, p.low])].join(" ").match(/[\p{L}\p{N}]{4,}/gu) ?? []));
      terms = terms.map((t) => (t.length < 4 || docs.some((d) => d.parts.some((p) => p.low.includes(t) || p.lowTitle.includes(t))) ? t : [...book!].find((w) => near(t, w) || near(t, w.slice(0, t.length))) ?? t));
      found = look(terms, terms.join(" "));
    }
    if (!found.length) return put("", nothing.replace("<q></q>", `<q>${escape(input.value.trim())}</q>`));
    let n = 0;
    const hit = (doc: Doc, part: Part) => `<a role="option" id="hit-${n++}" aria-selected="false" tabindex="-1" href="${escape(doc.href + (part.id && `#${part.id}`))}"><span><b>${part.title ? paint(part.title, part.lowTitle, terms) : paint(doc.title, doc.low, terms)}</b><small>${extract(part, terms)}</small></span></a>`;
    const pages = found.map(({ doc, parts }, g) => `<div role="group" aria-labelledby="page-${g}"><p class="search-page" id="page-${g}"><span class="pok">${poks[doc.pok] ?? ""}</span>${paint(doc.title, doc.low, terms)}<small>${escape(doc.group)}</small></p>${parts.map(({ part }) => hit(doc, part)).join("")}</div>`).join("");
    put(pages, n === 1 ? words.one : words.many.replace("2", n));
  };
  const fetched = () => { if (!docs.length) load(box.dataset.index!).then(() => { if (input.value) show(); }); };
  input.addEventListener("input", () => { show(); fetched(); });
  box.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); pick(picked + step); }
    else if (e.key === "Enter" && e.target === input) { e.preventDefault(); const to = options()[picked]; if (!to) return; if (e.metaKey || e.ctrlKey) window.open(to.href); else to.click(); }
  });
  list.addEventListener("pointermove", (e) => { const at = options().indexOf((e.target as Element).closest<HTMLAnchorElement>("[role=option]")!); if (at >= 0 && at !== picked) pick(at, false); });
  // Un clic à côté, ou un lien vers la page où l'on est : la recherche s'efface.
  box.addEventListener("click", (e) => { if (e.target === box || (e.target as Element).closest("a")) box.close(); });
  addEventListener("pagehide", () => box.close());
  pick(0);
  return fetched;
}

let again: (() => void) | undefined;
/** À chaque ouverture. La première met tout en place. */
export const search = (box: HTMLDialogElement) => (again ??= prepare(box))();

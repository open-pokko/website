// Du Markdown au HTML du site. Sätteri (le moteur d'Astro) lit, on retouche l'arbre, il réécrit.
// Sert aux guides et aux notes de version : tout ce qui n'est pas dans KEEP est retiré, HTML compris.
import GithubSlugger from "github-slugger";
import type { Element, ElementContent, Root, RootContent } from "hast";
import { hastToHtml, markdownToHast } from "satteri";
import { paint } from "./highlight";

export interface Heading { depth: number; id: string; text: string }
export interface Section { id: string; title: string; text: string }
export interface Page { title: string; lede: string; html: string; toc: Heading[]; sections: Section[] }
export interface Options {
  /** Où mène un lien, et s'il sort du site. */
  link: (href: string) => { href: string; out: boolean };
  image: (src: string) => string;
  /** Un lien discret près de chaque titre. `prefix` évite deux fois le même id sur une page. */
  anchor?: string; prefix?: string;
  french?: boolean;
  /** Des notes de version : les titres descendent d'un cran, et les @noms de GitHub deviennent des liens, seulement là où GitHub les écrit (« by @someone »). */
  notes?: boolean;
}
type Node = Root | RootContent | ElementContent;

const KEEP: Record<string, string[]> = {
  a: ["href", "title"], img: ["src", "alt", "title", "width", "height"], ol: ["start"], code: ["className"], pre: [], input: ["type", "checked", "disabled"],
  td: ["align"], th: ["align"], details: ["open"],
  ...Object.fromEntries("p strong em b i del s kbd sub sup br hr ul li blockquote h1 h2 h3 h4 h5 h6 table thead tbody tr summary".split(" ").map((t) => [t, []])),
};
const DROP = new Set(["script", "style", "iframe", "object", "embed", "template", "noscript", "svg", "math", "form"]);

const el = (tagName: string, properties: Element["properties"], children: ElementContent[] = []): Element => ({ type: "element", tagName, properties, children });
const text = (value: string): ElementContent => ({ type: "text", value });
const is = (n: Node | undefined, ...tags: string[]): n is Element => n?.type === "element" && tags.includes(n.tagName);
const solid = (n: Node) => n.type !== "text" || Boolean(n.value.trim());
export const words = (n: Node): string => (n.type === "text" ? n.value : is(n, "br") ? " " : "children" in n ? n.children.map(words).join(is(n, "tr", "ul", "ol", "table", "tbody", "thead", "blockquote", "li") ? " " : "") : "");
const flat = (s: string) => s.replace(/[\s\u2500-\u257f►◄▲▼]+/g, " ").trim(); // sans les traits des schémas

const parse = (md: string) => markdownToHast(md, { features: { gfm: { footnotes: false }, smartPunctuation: true, rawHtml: true } }) as Root;

/** Ne garde que ce qu'on connaît. Une balise inconnue laisse la place à ce qu'elle contient. */
function clean(nodes: Node[]): ElementContent[] {
  return nodes.flatMap((n): ElementContent[] => {
    if (n.type === "text") return [n];
    if (n.type !== "element" || DROP.has(n.tagName)) return [];
    const children = clean(n.children), keep = KEEP[n.tagName];
    if (!keep) return children;
    return [{ ...n, properties: Object.fromEntries(Object.entries(n.properties).filter(([k]) => keep.includes(k))), children }];
  });
}
const safe = (url: string) => /^(https?:|mailto:|#|\/|\.|[\w-]+(\.\w+)?([/#]|$))/i.test(url) && !/^(javascript|data|vbscript):/i.test(url);

/** Les ids des titres, comme GitHub les fait : les liens d'un guide à l'autre visent ces noms-là. */
export function ids(md: string): Set<string> {
  const slugger = new GithubSlugger(), found = new Set<string>();
  for (const n of clean(parse(md).children)) if (is(n, "h1", "h2", "h3", "h4", "h5", "h6")) found.add(slugger.slug(words(n)));
  return found;
}

// Un tableau devient une pile de fiches au téléphone : chaque case y porte le nom de sa colonne.
// Les rôles sont redits, car un affichage en blocs les ferait oublier aux lecteurs d'écran.
function table(n: Element): Element {
  const rows = (tag: string) => n.children.filter((c): c is Element => is(c, tag)).flatMap((c) => c.children.filter((r): r is Element => is(r, "tr")));
  const cells = (r: Element) => r.children.filter((c): c is Element => is(c, "td", "th"));
  const head = rows("thead")[0], names = head ? cells(head).map((c) => flat(words(c))) : [], bare = names.every((s) => !s);
  const row = (r: Element) => el("tr", { role: "row" }, cells(r).map((c, i) => i || bare && cells(r).length < 2
    ? el("td", { ...c.properties, role: "cell", ...(names[i] ? { "data-label": names[i] } : {}) }, [el("div", {}, c.children)])
    : el("th", { scope: "row", role: "rowheader" }, c.children)));
  return el("div", { className: ["table", `cols-${names.length}`], tabIndex: 0 }, [el("table", { role: "table" }, [
    ...(bare || !head ? [] : [el("thead", { role: "rowgroup" }, [el("tr", { role: "row" }, cells(head).map((c) => (solid(c) && names[cells(head).indexOf(c)] ? el("th", { scope: "col", role: "columnheader" }, c.children) : el("td", { role: "cell" }))))])]),
    el("tbody", { role: "rowgroup" }, rows("tbody").map(row)),
  ])]);
}

async function code(n: Element): Promise<Element> {
  const inside = n.children.find((c) => is(c, "code")) as Element | undefined;
  const lang = String([inside?.properties.className].flat()[0] ?? "").replace("language-", "").toLowerCase() || undefined, lines = await paint(words(inside ?? n).replace(/\n$/, ""), lang);
  // Geist Mono n'a pas les flèches pleines des schémas : on leur donne la largeur d'une lettre, sinon les cadres se décalent.
  const even = (s: string) => s.split(/([►◄▲▼])/).filter(Boolean).map((bit) => (/^[►◄▲▼]$/.test(bit) ? el("span", { className: ["w"] }, [text(bit)]) : text(bit)));
  const body = lines.flatMap((line, i): ElementContent[] => [...(i ? [text("\n")] : []), ...line.flatMap(([l, s]) => (l ? [el("span", { className: [l] }, [text(s)])] : even(s)))]);
  return el("div", { className: ["code", ...(lines.length < 2 ? ["one"] : [])], "data-lang": lang }, [el("pre", { tabIndex: 0 }, [el("code", {}, body)])]);
}

// Une citation qui commence par @ est un message à un Pok : elle prend la bulle du chat. Les autres sont des notes.
const ALERT = /^\[!(note|tip|important|warning|caution)\]\s*/i;
function quote(n: Element): Element {
  const first = n.children.find((c): c is Element => is(c, "p")), start = first?.children[0];
  const kind = start?.type === "text" ? start.value.match(ALERT)?.[1].toLowerCase() : undefined;
  if (kind && start?.type === "text") start.value = start.value.replace(ALERT, "");
  const said = !kind && start?.type === "text" && start.value.trimStart().startsWith("@");
  return el(said ? "blockquote" : "aside", { className: [said ? "said" : "aside", ...(kind ? [kind] : [])] }, n.children);
}

// Dans les notes : un @nom, ou un emoji (en gris, seuls les Poks sont en couleur).
const SPOTS = /(?<=\b(?:by|thanks to) )@([a-z\d][a-z\d-]{0,38})\b|\p{Extended_Pictographic}[\p{Emoji_Modifier}\u200d\ufe0f\p{Extended_Pictographic}]*/giu;
// GitHub raccourcit ses propres adresses : #12, v0.1.0...v0.2.0. Nous aussi.
const brief = (s: string) => s.replace(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(?:pull|issues)\/(\d+)$/, "#$1").replace(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/compare\/(\S+)$/, "$1");
const spaced = (s: string) => s.replace(/ (?=[:;!?»])/g, "\u00a0").replace(/« /g, "«\u00a0");

export async function render(md: string, o: Options): Promise<Page> {
  const slugger = new GithubSlugger(), toc: Heading[] = [], prefix = o.prefix ?? "";
  let nodes = clean(parse(md).children).filter(solid), title = "";
  if (is(nodes[0], "h1")) title = flat(words(nodes.shift()!)), slugger.slug(title);
  // « [Français](fr/x.md) » : la page a déjà son propre bouton de langue.
  if (is(nodes[0], "p") && /^(Français|English)$/.test(flat(words(nodes[0]))) && nodes[0].children.some((c) => is(c, "a"))) nodes.shift();

  const sections: Section[] = [{ id: "", title: "", text: "" }];
  for (const n of nodes) {
    if (is(n, "h2", "h3", "h4", "h5", "h6")) {
      const id = prefix + slugger.slug(words(n)), said = flat(words(n));
      n.properties.id = id;
      if (is(n, "h2", "h3")) toc.push({ depth: Number(n.tagName[1]), id, text: o.french ? spaced(said) : said });
      sections.push({ id, title: said, text: "" });
    } else sections.at(-1)!.text = flat(`${sections.at(-1)!.text} ${words(n)}`);
  }

  const dress = async (list: ElementContent[], inCode = false): Promise<ElementContent[]> => (await Promise.all(list.map(async (n): Promise<ElementContent[]> => {
    if (n.type === "text") {
      if (inCode) return [n];
      const value = o.french ? spaced(n.value) : o.notes ? brief(n.value) : n.value;
      if (!o.notes) return [text(value)];
      const out: ElementContent[] = []; let at = 0;
      for (const m of value.matchAll(SPOTS)) { out.push(text(value.slice(at, m.index)), m[1] ? el("a", { href: `https://github.com/${m[1]}`, rel: ["noopener"] }, [text(m[0])]) : el("span", { className: ["emoji"], ariaHidden: "true" }, [text(m[0])])); at = m.index + m[0].length; }
      return [...out, text(value.slice(at))];
    }
    if (n.type !== "element") return [];
    if (n.tagName === "pre") return [await code(n)];
    const children = await dress(n.children, inCode || n.tagName === "code");
    // Un code court ne se coupe pas en bout de ligne.
    if (n.tagName === "code") return [el("code", words(n).length < 27 ? { className: ["whole"] } : {}, children)];
    if (n.tagName === "a") {
      const href = String(n.properties.href ?? "");
      if (!safe(href)) return children;
      const to = o.link(href);
      return [el("a", { ...n.properties, href: to.href, ...(to.out ? { className: ["out"], rel: ["noopener"] } : {}) }, children)];
    }
    if (n.tagName === "img") {
      const src = String(n.properties.src ?? "");
      return safe(src) ? [el("img", { ...n.properties, src: o.image(src), alt: n.properties.alt ?? "", loading: "lazy", decoding: "async" })] : [];
    }
    if (n.tagName === "table") return [table({ ...n, children })];
    // Safari oublie qu'une liste sans puces du navigateur est une liste.
    if (n.tagName === "ol") return [{ ...n, properties: { ...n.properties, role: "list" }, children }];
    if (n.tagName === "blockquote") return [quote({ ...n, children })];
    if (o.notes && /^h[1-5]$/.test(n.tagName)) return [{ ...n, tagName: `h${Number(n.tagName[1]) + 1}`, children }];
    if (n.properties.id && o.anchor) return [{ ...n, children: [...children, el("a", { className: ["anchor"], href: `#${n.properties.id}`, ariaLabel: `${o.anchor} ${flat(words(n))}` })] }];
    return [{ ...n, children }];
  }))).flat();

  const done = await dress(nodes);
  // Le premier paragraphe ouvre la page, sauf s'il annonce une liste.
  const lede = is(done[0], "p") && !/:$/.test(flat(words(done[0]))) ? hastToHtml((done.shift() as Element).children) : "";
  return { title, lede, html: hastToHtml(done), toc, sections: sections.filter((s) => s.title || s.text) };
}

// Les nouveautés d'Open-Pokko et de Nest. En ligne, elles viennent de GitHub à chaque construction ;
// sans réseau, et pendant qu'on travaille (GitHub compte les demandes), de la copie src/data/releases.json.
import snapshot from "../data/releases.json";
import { fetchReleases, type Product, type Release } from "./github";
import { route } from "./guides";
import { render } from "./markdown";

export interface News { product: Product; version: string; id: string; title: string; date: Date; url: string; early: boolean; html: string; how: string }

const copy = snapshot as Release[];
async function gather() {
  if (import.meta.env.DEV) return copy;
  try {
    const live = await fetchReleases(process.env.GITHUB_TOKEN);
    if (live.length) return live;
    throw new Error("GitHub gave no release");
  } catch (e) {
    console.warn(`[changelog] ${(e as Error).message}. Using the copy in src/data/releases.json (${copy.length} releases, last one ${copy[0]?.date.slice(0, 10)}).`);
    return copy;
  }
}

const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Le titre d'une version : celui de son nom, sinon ce que ses notes mettent en avant (et qu'on ne répète pas dessous). */
function headline({ name, body }: Release): [title: string, body: string] {
  const text = body.replace(/^# .+\n+/, ""), named = name.match(/^[^:]+:\s*(.+)$/)?.[1];
  if (named) return [up(named), text];
  const first = text.match(/^## (.+)\n+/);
  if (first && !/^fix/i.test(first[1])) return [first[1], text.slice(first[0].length)];
  if (first) return [text.match(/^[-*] \*\*(.+?)[.:]?\*\*/m)?.[1] ?? first[1], text];
  const said = text.match(/^\*\*(.+?)[.:]?\*\*\s*/) ?? text.match(/^([^\n.]{8,64})\.\s+/);
  return said ? [said[1], text.slice(said[0].length)] : ["", text];
}

// Comment installer ou mettre à jour revient dans chaque note : replié, il ne coupe plus la lecture.
const HOW = /^## (?:update|updating|install|installation|already using it\?)\s*$/i;
let kept: Promise<News[]> | undefined;
export const news = () => (kept ??= gather().then((all) => {
  const id = (product: string, tag: string) => `${product}-${tag.replace(/^v/, "")}`, known = new Set(all.map((r) => id(r.product, r.tag)));
  // Une version citée dans les notes d'une autre : elle est sur cette page.
  const link = (href: string) => {
    const to = href.match(/^https:\/\/github\.com\/open-pokko\/([\w-]+)\/releases\/tag\/([^/#]+)$/);
    return to && known.has(id(to[1], to[2])) ? { href: `#${id(to[1], to[2])}`, out: false } : route(href);
  };
  return Promise.all(all.map(async (r): Promise<News> => {
    const [title, text] = headline(r), parts = text.split(/^(?=## )/m), prefix = `${id(r.product, r.tag)}-`;
    const write = async (md: string[]) => { const { lede, html } = await render(md.join("\n"), { link, image: (src) => src, notes: true, prefix }); return (lede ? `<p>${lede}</p>` : "") + html; };
    return {
      product: r.product, version: r.tag.replace(/^v/, ""), id: id(r.product, r.tag), title, date: new Date(r.date), url: r.url, early: r.early,
      html: await write(parts.filter((p) => !HOW.test(p.split("\n")[0]))), how: await write(parts.filter((p) => HOW.test(p.split("\n")[0]))),
    };
  }));
}));

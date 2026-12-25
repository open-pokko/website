// L'index de la recherche : un fichier par langue, écrit à la construction, chargé quand on ouvre la recherche.
import { CREW } from "../data/crew";
import { draw } from "../data/draw";
import { guides, open, shelf, type Lang } from "./guides";

export interface Index {
  /** Les Poks des groupes, dessinés. */
  poks: Record<string, string>;
  /** Par guide : adresse, titre, groupe, Pok, phrase, puis ses parties [id, titre, texte]. */
  pages: [href: string, title: string, group: string, pok: string, what: string, parts: [id: string, title: string, text: string][]][];
}
export async function index(lang: Lang) {
  const tidy = (s: string) => s.normalize("NFC");
  const body: Index = {
    poks: Object.fromEntries(shelf(lang).map((g) => [g.pok, draw(CREW[g.pok], `s-${g.pok}`)])),
    pages: await Promise.all(guides(lang).map(async (g): Promise<Index["pages"][number]> => [g.href, tidy(g.title), g.group.name, g.group.pok, tidy(g.what), (await open(g)).sections.map((s) => [s.id, tidy(s.title), tidy(s.text)])])),
  };
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
}

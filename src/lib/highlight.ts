// Le code des guides, colorié à la construction avec les couleurs sombres de l'app (web/app/globals.css, --code-*).
// Shiki découpe ; chaque morceau reçoit une lettre, et docs.css sa couleur : la page reste légère.
import { bundledLanguages, createHighlighter, type BundledLanguage, type Highlighter } from "shiki";

// Des couleurs repères, une par famille : elles ne servent qu'à retrouver la lettre.
const SCOPES: Record<string, string[]> = {
  c: ["comment", "punctuation.definition.comment"],
  k: ["keyword", "storage", "constant.language", "variable.language"],
  s: ["string.quoted", "string.template", "string.regexp", "punctuation.definition.string", "constant.character.escape"],
  n: ["constant.numeric", "constant.other.color"],
  f: ["entity.name.function", "entity.name.command", "support.function", "support.type.property-name", "meta.object-literal.key", "entity.name.label", "entity.other.attribute-name"],
  t: ["entity.name.type", "support.type", "support.class", "support.function.builtin", "variable.other.assignment.shell", "variable.other.normal.shell", "punctuation.definition.variable.shell"],
  g: ["entity.name.tag", "meta.preprocessor"],
  "": ["keyword.operator", "string.unquoted", "punctuation.separator", "variable.other"],
};
const letters = Object.keys(SCOPES), mark = (i: number) => `#0000${(i + 16).toString(16)}`.toUpperCase();
const theme = {
  name: "pokko", type: "dark" as const, fg: mark(letters.length - 1), bg: "#000000",
  settings: letters.map((l, i) => ({ scope: SCOPES[l], settings: { foreground: mark(i) } })),
};
const PAINT = new Map(letters.map((l, i) => [mark(i), l]));

let shiki: Promise<Highlighter> | undefined;
/** Des lignes de [lettre, texte]. Une langue inconnue reste en texte simple. */
export async function paint(code: string, lang = ""): Promise<[string, string][][]> {
  if (!(lang in bundledLanguages)) return code.split("\n").map((line) => [["", line]]);
  const hl = await (shiki ??= createHighlighter({ themes: [theme], langs: [] }));
  await hl.loadLanguage(lang as BundledLanguage);
  return hl.codeToTokensBase(code, { lang: lang as BundledLanguage, theme }).map((line) => {
    const out: [string, string][] = [];
    for (const { content, color } of line) {
      const letter = PAINT.get((color ?? "").toUpperCase()) ?? "", last = out.at(-1);
      if (last && (last[0] === letter || !content.trim())) last[1] += content; else out.push([letter, content]);
    }
    return out;
  });
}

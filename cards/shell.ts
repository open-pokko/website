// Le bac isolé où vit chaque carte : ni son style ni celui du site ne débordent. Dedans, la racine est `.pokko`.
import styles from "virtual:styles";

// Les @property ne comptent que dans la page elle-même : on les y pose.
const PROPERTY = /@property\s+--[\w-]+\s*\{[^}]*\}/g;
const css = `${styles.replace(PROPERTY, "")}\n.pokko mark{color:var(--foreground)}`; // un mot surligné se lit, même dans un passage gris
const make = (text: string) => { const sheet = new CSSStyleSheet(); sheet.replaceSync(text); return sheet; };
const sheet = make(css);
document.adoptedStyleSheets = [...document.adoptedStyleSheets, make((styles.match(PROPERTY) ?? []).join("\n"))];

export function box(host: HTMLElement, sheets = [sheet]) {
  const root = host.attachShadow({ mode: "open" });
  root.adoptedStyleSheets = sheets;
  const inner = Object.assign(document.createElement("div"), { className: "pokko dark" });
  // Le troisième gris, un cran plus clair que dans l'app : ici les cartes sont posées sur des gris.
  inner.style.cssText = "--ink-3:#92929C;--font-geist:Geist;--font-geist-mono:'Geist Mono';background:none;text-align:left;container:card/inline-size";
  root.append(inner);
  return inner;
}

// Infobulles, menus et fenêtres des cartes : un bac à part, au bout de la page, qui suit la largeur de la fenêtre.
export function portal() {
  if ((globalThis as any).pokkoPortal) return;
  const outside = document.createElement("div");
  document.body.append(outside);
  const inner = box(outside, [make(css.replace(/@container card not (\([^)]+\))/g, "@media not all and $1").replaceAll("@container card ", "@media "))]);
  inner.style.removeProperty("container");
  (globalThis as any).pokkoPortal = inner;
}

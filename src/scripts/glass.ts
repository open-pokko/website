// Le verre liquide : ce qui passe derrière se déforme près des bords, comme dans une lentille.
// Seul Chromium sait tordre l'arrière-plan avec un filtre SVG. Ailleurs, le CSS garde un verre dépoli.
const NS = "http://www.w3.org/2000/svg";
const chromium = Boolean((navigator as any).userAgentData?.brands?.some((b: { brand: string }) => b.brand === "Chromium"));
const ROOM = 170_000; // pixels
let ids = 0, calm = false;
const plain = (el: HTMLElement) => { el.style.removeProperty("backdrop-filter"); el.classList.remove("liquid"); };

// La carte des déplacements d'un rectangle arrondi : plat au centre, courbe sur `bezel` pixels. Rouge : horizontal ; vert : vertical.
// Dessinée deux fois plus petite : le filtre l'étire, et ça ne se voit pas.
function lens(...full: [w: number, h: number, radius: number, bezel: number]) {
  const [w, h, radius, bezel] = full.map((n) => Math.max(1, Math.round(n / 2)));
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = canvas.getContext("2d", { willReadFrequently: true })!;
  const image = g.createImageData(w, h), px = image.data, r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = x + 0.5 - w / 2, cy = y + 0.5 - h / 2;
    const qx = Math.abs(cx) - w / 2 + r, qy = Math.abs(cy) - h / 2 + r;
    let nx = 0, ny = 0, depth: number;
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l; ny = qy / l; depth = r - l; }
    else if (qx > qy) { nx = 1; depth = r - qx; } else { ny = 1; depth = r - qy; }
    const t = Math.min(1, Math.max(0, depth / bezel));
    // Un bord en dôme : la pente est forte au bord et s'annule doucement.
    const bend = t >= 1 ? 0 : Math.pow(1 - t, 2.4);
    const i = (y * w + x) * 4;
    px[i] = 128 - Math.sign(cx) * nx * bend * 127; px[i + 1] = 128 - Math.sign(cy) * ny * bend * 127; px[i + 2] = 128; px[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function dress(el: HTMLElement) {
  const id = `glass-${++ids}`, power = Number(el.dataset.glass) || 46;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true"); svg.style.cssText = "position:absolute;width:0;height:0";
  document.body.append(svg);
  let size = "", later = 0;
  const fit = () => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h || size === `${w}x${h}`) return;
    size = `${w}x${h}`;
    // Tordre coûte selon la surface : un grand panneau reste en verre dépoli.
    if (w * h > ROOM || calm) return plain(el);
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const bezel = Math.min(Math.max(14, Math.min(w, h) * 0.5), 34);
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${lens(w, h, radius, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${power}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    // Le flou passe par le CSS : le navigateur le fait bien plus vite que dans le filtre.
    el.style.setProperty("backdrop-filter", `blur(${el.dataset.frost ?? 2.2}px) url(#${id}) saturate(1.35)`);
    el.classList.add("liquid");
  };
  new ResizeObserver(() => { clearTimeout(later); later = window.setTimeout(fit, size ? 120 : 0); }).observe(el);
}

export function glaze() {
  if (!chromium || matchMedia("(prefers-reduced-transparency: reduce)").matches) return;
  const near = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) { near.unobserve(e.target); dress(e.target as HTMLElement); } }, { rootMargin: "400px" });
  document.querySelectorAll<HTMLElement>("[data-glass]").forEach((el) => near.observe(el));
}

// La machine peine (scripts/crew) : le verre redevient dépoli.
export function settle() { calm = true; document.querySelectorAll<HTMLElement>(".liquid").forEach(plain); }

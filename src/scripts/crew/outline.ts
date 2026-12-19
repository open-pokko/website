// Mesure les silhouettes de src/data/poks.ts pour le volume (body.ts). Lancé par scripts/posters.mjs, jamais livré.
import { BODIES } from "../../data/poks";
import { AROUND, type Polar } from "./body";

// Le contour, en rayon pour chaque angle autour de son centre.
function polar(d: string): Polar {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const n = 720, total = path.getTotalLength();
  const pts = Array.from({ length: n }, (_, i) => path.getPointAtLength((i / n) * total));
  let area = 0, cx = 0, cy = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n], k = p.x * q.y - q.x * p.y;
    area += k; cx += (p.x + q.x) * k; cy += (p.y + q.y) * k;
  });
  cx /= 3 * area; cy /= 3 * area;
  const r = new Float32Array(AROUND);
  for (let a = 0; a < AROUND; a++) {
    // Le point le plus loin que rencontre le rayon.
    const dx = Math.cos((a / AROUND) * 2 * Math.PI), dy = Math.sin((a / AROUND) * 2 * Math.PI);
    let far = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const ax = p.x - cx, ay = p.y - cy, ex = q.x - p.x, ey = q.y - p.y;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den;
      if (u >= -1e-6 && u <= 1 + 1e-6 && t > far) far = t;
    }
    r[a] = far;
  }
  return { cx, cy, r };
}

export function outlines() {
  const round = ({ cx, cy, r }: Polar) => ({ c: [+cx.toFixed(2), +cy.toFixed(2)], r: [...r].map((v) => +v.toFixed(2)) });
  return Object.fromEntries(Object.entries(BODIES).flatMap(([name, { d }]) => {
    const [main, leaf] = d.split(/(?<=z)(?=M)/i);
    return leaf ? [[name, round(polar(main))], ["sprout", round(polar(leaf))]] : [[name, round(polar(main))]];
  }));
}

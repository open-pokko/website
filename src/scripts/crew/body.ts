// Du dessin au volume : la silhouette d'un Pok (src/data/poks.ts, 40×40) gonflée comme une peluche.
// La silhouette vue de face reste exactement celle de l'app.
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { BODIES } from "../../data/poks";

export const UNIT = 1 / 40; // un Pok de taille 1 tient dans un carré de 1
const AROUND = 120, ACROSS = 44;

type Polar = { cx: number; cy: number; r: Float32Array };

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

// Adoucit un contour autour de lui-même : au centre du ventre, plus aucune arête.
function soften(r: Float32Array, width: number) {
  const reach = Math.ceil(width * 2);
  return r.map((_, i) => {
    let sum = 0, weight = 0;
    for (let k = -reach; k <= reach; k++) {
      const w = Math.exp(-(k * k) / (width * width));
      sum += r[(i + k + r.length * 2) % r.length] * w; weight += w;
    }
    return sum / weight;
  });
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function inflate({ cx, cy, r }: Polar, ox: number, oy: number, depth: number, puff: number, centre = 0) {
  const round = soften(r, 16), edge = soften(r, 1.2);
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const D = mean * depth;
  const pos = new Float32Array((AROUND + 1) * (ACROSS + 1) * 3);
  let n = 0;
  for (let j = 0; j <= ACROSS; j++) {
    const phi = (j / ACROSS) * Math.PI;
    const s = Math.pow(Math.sin(phi), puff), c = Math.sign(Math.cos(phi)) * Math.pow(Math.abs(Math.cos(phi)), puff);
    for (let i = 0; i <= AROUND; i++) {
      const a = i % AROUND, t = (a / AROUND) * 2 * Math.PI;
      const radius = (round[a] + (edge[a] - round[a]) * smooth(0.25, 1, s)) * s;
      pos[n++] = (cx + Math.cos(t) * radius - ox) * UNIT;
      pos[n++] = (oy - (cy + Math.sin(t) * radius)) * UNIT;
      pos[n++] = (c * D + centre) * UNIT;
    }
  }
  const index: number[] = [];
  for (let j = 0; j < ACROSS; j++) for (let i = 0; i < AROUND; i++) {
    const p = j * (AROUND + 1) + i, q = p + AROUND + 1;
    index.push(p, p + 1, q, p + 1, q + 1, q);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  // La couture et les deux pôles partagent leur normale.
  const normal = geometry.getAttribute("normal") as BufferAttribute, v = new Vector3(), w = new Vector3();
  for (let j = 0; j <= ACROSS; j++) {
    const a = j * (AROUND + 1), b = a + AROUND;
    v.fromBufferAttribute(normal, a).add(w.fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, v.x, v.y, v.z); normal.setXYZ(b, v.x, v.y, v.z);
    if (j === 0 || j === ACROSS) for (let i = 0; i <= AROUND; i++) normal.setXYZ(a + i, 0, 0, j === 0 ? 1 : -1);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

export type Body = {
  geometry: BufferGeometry;
  sprout?: BufferGeometry; // la feuille de Pip, accrochée en `stem`
  stem: Vector3;
  eye: [number, number]; // centre du regard, dans le dessin
  origin: [number, number]; // le point du dessin posé en (0, 0) : le milieu des pieds
  centre: number; // hauteur du centre, pour une taille de 1
};

const made = new Map<string, Body>();
export function bodyOf(shape: string): Body {
  const known = made.get(shape);
  if (known) return known;
  const { d, eye } = BODIES[shape] ?? BODIES.pebble;
  const [main, leaf] = d.split(/(?<=z)(?=M)/i);
  const outline = polar(main);
  let foot = -Infinity;
  outline.r.forEach((r, i) => { foot = Math.max(foot, outline.cy + Math.sin((i / AROUND) * 2 * Math.PI) * r); });
  const ox = 20;
  const round = shape === "circle" ? [0.94, 1] : [0.8, 0.9];
  const body: Body = {
    geometry: inflate(outline, ox, foot, round[0], round[1]), stem: new Vector3(), eye: eye as [number, number], origin: [ox, foot],
    centre: (foot - outline.cy) * UNIT,
  };
  if (leaf) {
    body.sprout = inflate(polar(leaf), 20.6, 9.6, 0.42, 0.95);
    body.stem.set((20.6 - ox) * UNIT, (foot - 9.6) * UNIT, 0);
  }
  made.set(shape, body);
  return body;
}

// Du dessin au volume : la silhouette d'un Pok (src/data/poks.ts, 40×40) gonflée comme un ballon.
// La silhouette vue de face reste exactement celle de l'app : ses points sont pris sur le tracé lui-même.
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { BODIES } from "../../data/poks";

export const UNIT = 1 / 40; // un Pok de taille 1 tient dans un carré de 1
export const AROUND = 120; // pour outline.ts
export type Polar = { cx: number; cy: number; r: Float32Array };

type Point = [x: number, y: number];
// Le tracé en points, serrés dans les virages. On le lit nous-mêmes : demander sa longueur au navigateur prend une demi-seconde.
function trace(d: string): Point[] {
  const words = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)/gi)!, out: Point[] = [];
  let i = 0, op = "", x = 0, y = 0, bx = 0, by = 0; // le crayon, et la dernière poignée (pour « s »)
  const next = () => Number(words[i++]);
  const along = (at: (t: number) => Point) => {
    // Assez de points pour la longueur, et pour l'angle dont le trait tourne.
    let long = 0, turn = 0, p = at(0), way = NaN;
    for (let k = 1; k <= 16; k++) { const q = at(k / 16), a = Math.atan2(q[1] - p[1], q[0] - p[0]); long += Math.hypot(q[0] - p[0], q[1] - p[1]); if (k > 1) turn += Math.abs(Math.atan2(Math.sin(a - way), Math.cos(a - way))); way = a; p = q; }
    if (long < 1e-3) return;
    const n = Math.max(2, Math.round(Math.hypot(long / 0.95, turn / 0.16)));
    for (let k = 1; k <= n; k++) out.push(at(k / n));
  };
  while (i < words.length) {
    if (/[a-z]/i.test(words[i])) op = words[i++];
    const low = op.toLowerCase(), X = op === low ? x : 0, Y = op === low ? y : 0, sx = x, sy = y;
    let hx = 0, hy = 0, handle = false;
    if (low === "z") continue;
    if (low === "m") { x = X + next(); y = Y + next(); op = op === "m" ? "l" : "L"; continue; }
    if (low === "l" || low === "h" || low === "v") {
      if (low !== "v") x = X + next();
      if (low !== "h") y = Y + next();
      const ex = x, ey = y; along((t) => [sx + (ex - sx) * t, sy + (ey - sy) * t]);
    } else if (low === "c" || low === "s") {
      const ax = low === "c" ? X + next() : 2 * x - bx, ay = low === "c" ? Y + next() : 2 * y - by; hx = X + next(); hy = Y + next(); x = X + next(); y = Y + next();
      const ex = x, ey = y, cx = hx, cy = hy; handle = true;
      along((t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t; return [a * sx + b * ax + c * cx + e * ex, a * sy + b * ay + c * cy + e * ey]; });
    } else if (low === "q") {
      const ax = X + next(), ay = Y + next(); x = X + next(); y = Y + next();
      const ex = x, ey = y; along((t) => { const u = 1 - t; return [u * u * sx + 2 * u * t * ax + t * t * ex, u * u * sy + 2 * u * t * ay + t * t * ey]; });
    } else if (low === "a") {
      // Des arcs de cercle seulement : l'app n'en dessine pas d'autres.
      const r0 = next(); next(); next(); const large = next(), sweep = next(); x = X + next(); y = Y + next();
      const dx = x - sx, dy = y - sy, L = Math.hypot(dx, dy), r = Math.max(r0, L / 2), h = Math.sqrt(Math.max(0, r * r - (L * L) / 4)) * (large === sweep ? -1 : 1);
      const cx = (sx + x) / 2 - (dy / L) * h, cy = (sy + y) / 2 + (dx / L) * h, a0 = Math.atan2(sy - cy, sx - cx);
      let a1 = Math.atan2(y - cy, x - cx) - a0; if (sweep && a1 < 0) a1 += 2 * Math.PI; if (!sweep && a1 > 0) a1 -= 2 * Math.PI;
      along((t) => [cx + Math.cos(a0 + a1 * t) * r, cy + Math.sin(a0 + a1 * t) * r]);
    }
    [bx, by] = handle ? [hx, hy] : [x, y];
  }
  // Fermé : le premier point est le dernier. Un multiple de 8, pour alléger le centre du ventre (rings).
  const [fx, fy] = out[out.length - 1], [gx, gy] = out[0]; if (Math.hypot(fx - gx, fy - gy) < 1e-3) out.pop();
  while (out.length % 8) {
    let long = 0, at = 0;
    out.forEach((p, k) => { const q = out[(k + 1) % out.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > long) { long = l; at = k; } });
    const p = out[at], q = out[(at + 1) % out.length]; out.splice(at + 1, 0, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  }
  return out;
}

function middle(edge: Point[]): Point {
  let area = 0, cx = 0, cy = 0;
  edge.forEach((p, i) => { const q = edge[(i + 1) % edge.length], k = p[0] * q[1] - q[0] * p[1]; area += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k; });
  return [cx / (3 * area), cy / (3 * area)];
}

// Gonfler : la hauteur au carré suit une distance au bord, moyennée dans toutes les directions (∫ dθ / ρ² sur chaque segment du contour).
// Un cercle donne une boule exacte, un cœur deux joues qui se fondent, et tous les bords ont le même arrondi : une pièce moulée.
// `out` reçoit cette distance et sa pente, calculée et non mesurée entre deux points : aucun pli, aucune facette dans les reflets.
function swell(edge: Point[]) {
  const M = edge.length, turn = Math.sign(edge.reduce((k, p, i) => { const q = edge[(i + 1) % M]; return k + p[0] * q[1] - q[0] * p[1]; }, 0));
  const sides = new Float64Array(M * 5);
  edge.forEach((p, i) => { const q = edge[(i + 1) % M], l = Math.hypot(q[0] - p[0], q[1] - p[1]); sides.set([p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l], i * 5); });
  const field = (x: number, y: number, out: Float64Array) => {
    let sum = 0, gx = 0, gy = 0;
    for (let i = 0; i < M * 5; i += 5) {
      const ax = sides[i] - x, ay = sides[i + 1] - y, dx = sides[i + 2], dy = sides[i + 3], l = sides[i + 4];
      const h = (ax * dy - ay * dx) * turn, hh = h * h, t0 = ax * dx + ay * dy, tm = t0 + l / 2;
      let f = 0, across = 0, along = 0;
      if (hh + tm * tm > 16 * l * l) {
        // De loin, deux points du segment suffisent (Gauss) : dix fois plus rapide, au millième près.
        const ta = tm - l * 0.288675, tb = tm + l * 0.288675, ra = hh + ta * ta, rb = hh + tb * tb, wa = l / 2 / (ra * ra), wb = l / 2 / (rb * rb);
        f = h * (wa + wb); across = wa * (1 - (4 * hh) / ra) + wb * (1 - (4 * hh) / rb); along = -4 * h * ((wa * ta) / ra + (wb * tb) / rb);
      } else if (hh > 1e-10) {
        const t1 = t0 + l, r0 = hh + t0 * t0, r1 = hh + t1 * t1;
        f = (t1 / r1 - t0 / r0) / (2 * h) + Math.atan2(h * l, hh + t0 * t1) / (2 * hh);
        across = (-2 * f) / h - t1 / (r1 * r1) + t0 / (r0 * r0); along = h / (r1 * r1) - h / (r0 * r0);
      }
      sum += f; gx -= across * dy * turn + along * dx; gy += across * dx * turn - along * dy;
    }
    out[0] = 1 / Math.sqrt(sum); out[1] = (-gx * out[0]) / sum / 2; out[2] = (-gy * out[0]) / sum / 2;
  };
  // Sur le bord lui-même : droit vers l'extérieur, entre ses deux segments.
  const outward = (i: number) => { const a = ((i + M - 1) % M) * 5, b = i * 5, x = (sides[a + 3] + sides[b + 3]) * turn, y = -(sides[a + 2] + sides[b + 2]) * turn, l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  // Les plis (le cœur, le nuage) : là où le tracé rentre, la lumière entre moins.
  const folds = edge.flatMap(([x, y], i) => { const a = ((i + M - 1) % M) * 5, b = i * 5, bend = -Math.asin(Math.max(-1, Math.min(1, sides[a + 2] * sides[b + 3] - sides[a + 3] * sides[b + 2]))) * turn; return bend > 0.3 ? [[x, y, bend]] : []; });
  const hollow = (x: number, y: number) => folds.length && 1 - Math.exp(-folds.reduce((k, [fx, fy, bend]) => k + bend * Math.exp(-((x - fx) ** 2 + (y - fy) ** 2) / 8), 0));
  return { field, outward, hollow };
}

const FRONT = 20, BACK = 10; // anneaux du ventre, et du dos qu'on ne voit presque pas
function inflate(edge: Point[], ox: number, oy: number, plump: number) {
  const [cx, cy] = middle(edge), M = edge.length, { field, outward, hollow } = swell(edge);
  const rings = [...Array.from({ length: FRONT + 1 }, (_, j) => (j / FRONT) * 0.5 * Math.PI), ...Array.from({ length: BACK }, (_, j) => (0.5 + (0.5 * (j + 1)) / BACK) * Math.PI)], R = rings.length;
  // Près des pôles, un point sur deux, sur quatre, sur huit : pas d'aiguilles minuscules au milieu du ventre.
  const sparse = rings.map((phi) => { const s = Math.sin(phi); return s < 0.16 ? 8 : s < 0.32 ? 4 : s < 0.6 ? 2 : 1; });
  const deep = plump * (edge.reduce((k, [x, y]) => k + Math.hypot(x - cx, y - cy), 0) / M), high = new Float64Array(M * FRONT * 3), one = new Float64Array(3);
  let most = 0;
  for (let j = 0; j < FRONT; j++) for (let i = 0; i < M; i += sparse[j]) { const s = Math.sin(rings[j]); field(cx + (edge[i][0] - cx) * s, cy + (edge[i][1] - cy) * s, one); high.set(one, (j * M + i) * 3); most = Math.max(most, one[0]); }
  const pos = new Float32Array(R * M * 3), nor = new Float32Array(R * M * 3), dark = new Float32Array(R * M), slope = new Vector3();
  for (let j = 0; j < R; j++) for (let i = 0; i < M; i += sparse[j]) {
    // Le dos est le reflet du ventre, un anneau sur deux.
    const back = j > FRONT ? -1 : 1, front = back > 0 ? j : FRONT - 2 * (j - FRONT), s = front === FRONT ? 1 : Math.sin(rings[front]), k = (j * M + i) * 3, f = (front * M + i) * 3;
    if (front === FRONT) { const [nx, ny] = outward(i); slope.set(nx, -ny, 0); }
    else slope.set(-high[f + 1], high[f + 2], (2 * back * Math.sqrt(high[f] * most)) / deep).normalize();
    pos[k] = (cx + (edge[i][0] - cx) * s - ox) * UNIT; pos[k + 1] = (oy - cy - (edge[i][1] - cy) * s) * UNIT; pos[k + 2] = front === FRONT ? 0 : deep * Math.sqrt(high[f] / most) * back * UNIT;
    slope.toArray(nor, k); dark[j * M + i] = hollow(cx + (edge[i][0] - cx) * s, cy + (edge[i][1] - cy) * s);
  }
  const weave = (list: number[], least: number) => {
    const index: number[] = [];
    for (let k = 0; k < list.length - 1; k++) {
      const p = list[k] * M, q = list[k + 1] * M, a = Math.max(least, sparse[list[k]]), b = Math.max(least, sparse[list[k + 1]]), wide = Math.max(a, b);
      for (let i = 0; i < M; i += wide) {
        const j = (i + wide) % M, m = (i + wide / 2) % M;
        // Le dessin tourne dans le sens des aiguilles, l'axe vertical est retourné : cet ordre met la face dehors.
        if (a === b) index.push(p + i, q + j, q + i, p + i, p + j, q + j);
        else if (a > b) index.push(p + i, q + m, q + i, p + i, p + j, q + m, p + j, q + j, q + m);
        else index.push(p + i, p + m, q + i, p + m, q + j, q + i, p + m, p + j, q + j);
      }
    }
    return index;
  };
  const all = rings.map((_, j) => j), geometry = new BufferGeometry(), small = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3)); geometry.setAttribute("normal", new BufferAttribute(nor, 3)); geometry.setAttribute("hollow", new BufferAttribute(dark, 1));
  geometry.setIndex(weave(all, 1));
  // La même en quatre fois plus léger, pour le reflet au sol.
  for (const name of ["position", "normal"]) small.setAttribute(name, geometry.getAttribute(name));
  small.setIndex(weave(all.filter((j) => j % 2 === 0), 2));
  // Où il touche le sol : le milieu de l'appui, et sa demi-largeur.
  const low = edge.filter(([, y]) => y > oy - 1.3).map(([x]) => x), left = Math.min(...low), right = Math.max(...low);
  geometry.userData = { small, foot: [((left + right) / 2 - ox) * UNIT, ((right - left) / 2) * UNIT] };
  geometry.computeBoundingSphere(); small.boundingSphere = geometry.boundingSphere;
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
export function bodyOf(name: string): Body {
  const shape = name in BODIES ? name : "pebble", known = made.get(shape);
  if (known) return known;
  const { d, eye } = BODIES[shape], [main, leaf] = d.split(/(?<=z)(?=M)/i), edge = trace(main), foot = Math.max(...edge.map((p) => p[1])), ox = 20;
  const body: Body = {
    geometry: inflate(edge, ox, foot, shape === "circle" ? 0.95 : 0.87), stem: new Vector3(), eye: eye as [number, number], origin: [ox, foot],
    centre: (foot - middle(edge)[1]) * UNIT,
  };
  if (leaf) {
    body.sprout = inflate(trace(leaf), 20.6, 9.6, 0.46);
    body.stem.set((20.6 - ox) * UNIT, (foot - 9.6) * UNIT, 0);
  }
  made.set(shape, body);
  return body;
}

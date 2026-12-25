// Une journée dans la page : à chaque heure, où est la lumière (en proportion de l'écran), sa couleur, et celle du ciel.
// Lu par le ciel et l'horloge (day.ts) et par le plateau 3D (crew/stage.ts). Après minuit, on continue de compter : 27 = 3 h du matin.
type RGB = [number, number, number];
export type Moment = { sun: [x: number, y: number, z: number]; power: number; light: RGB; day: number; sky: RGB; haze: number; from: number; stars: number };

const HOURS: [hour: number, Moment][] = [
  [7, { sun: [0.02, 0.66, 0.6], power: 0.9, light: [255, 178, 128], day: 0.55, sky: [255, 122, 84], haze: 0.34, from: 0.06, stars: 0.12 }],
  [9, { sun: [0.13, 0.32, 1.9], power: 1, light: [255, 214, 172], day: 0.9, sky: [255, 150, 104], haze: 0.24, from: 0.12, stars: 0 }],
  [12.5, { sun: [0.47, 0.17, 2.4], power: 1, light: [255, 251, 244], day: 1, sky: [214, 224, 246], haze: 0.13, from: 0.5, stars: 0 }],
  [15, { sun: [0.7, 0.2, 1.7], power: 0.8, light: [255, 243, 222], day: 0.62, sky: [230, 218, 206], haze: 0.12, from: 0.66, stars: 0 }],
  [18.75, { sun: [0.94, 0.42, 1.2], power: 1.1, light: [255, 164, 96], day: 0.78, sky: [255, 118, 62], haze: 0.36, from: 0.92, stars: 0 }],
  [20.2, { sun: [1.04, 0.86, 0.2], power: 0, light: [255, 128, 92], day: 0.42, sky: [214, 84, 116], haze: 0.32, from: 0.96, stars: 0.25 }],
  [21.5, { sun: [1.04, 0.9, 0.2], power: 0, light: [150, 164, 255], day: 0.46, sky: [84, 92, 214], haze: 0.24, from: 0.6, stars: 0.6 }],
  [24, { sun: [0.4, -0.1, 1.2], power: 0, light: [176, 194, 255], day: 0.16, sky: [58, 72, 168], haze: 0.16, from: 0.5, stars: 0.9 }],
  [27, { sun: [0.56, 0.17, 1.6], power: 0.72, light: [186, 202, 255], day: 0.09, sky: [58, 78, 176], haze: 0.17, from: 0.56, stars: 1 }],
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => mix(v, b[i], t)) as T;

export function moment(hour: number): Moment {
  const i = Math.max(1, HOURS.findIndex(([h]) => h >= hour)), [h1, b] = HOURS[i] ?? HOURS.at(-1)!, [h0, a] = HOURS[i - 1];
  const t = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0 || 1)));
  return {
    sun: blend(a.sun, b.sun, t), light: blend(a.light, b.light, t), sky: blend(a.sky, b.sky, t),
    power: mix(a.power, b.power, t), day: mix(a.day, b.day, t), haze: mix(a.haze, b.haze, t), from: mix(a.from, b.from, t), stars: mix(a.stars, b.stars, t),
  };
}
// L'heure du moment, partagée : le défilement l'écrit, le ciel et le plateau la lisent.
export const now = { hour: 9 };

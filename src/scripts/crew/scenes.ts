// Ce que joue la bande : une scène par moment de la page.
import { CREW, type Name } from "../../data/crew";
import { bodyOf } from "./body";
import type { Place } from "./pok";

export type Scene = {
  box: [width: number, height: number, y: number]; // ce que le cadre doit montrer : largeur, hauteur, hauteur de son centre
  frame?: "wide" | "left" | "right";
  cast: Partial<Record<Name | "mine", Place>>;
  look: "spark" | "panel" | "camera";
  spark: "pointer" | "behind" | "sun" | "above" | "pok"; // où va la lumière ; `sun` : celle de l'heure qu'il est (hours.ts)
  tied?: boolean; // la souris ne la prend pas
  day: number; // 1 : plein jour ; 0 : la nuit (sans effet avec `sun`)
};

// La pile de l'ouverture : les mesures du dessin d'origine (640 × 500), posées dans l'espace, et deux voisins au pied.
const PILE: [Name, left: number, top: number, width: number, roll: number, z: number][] = [
  ["pip", -1.6, 58, 35.9, 0, 0.35], ["tora", 29.4, 71, 26.6, -3, 0.5], ["heart", 51.6, 64, 31.2, 0, 0.1], ["red", 76.6, 73, 23.4, 0, 0.45],
  ["white", 17.2, 39.8, 29.7, 0, -0.05], ["green", 42.2, 38.2, 29.7, -7, 0.1], ["mochi", 67.2, 41, 26.6, 8, -0.05], ["violet", 54.4, 15.6, 28.1, 14, 0], ["cyan", 25.4, 31.6, 12.5, 0, 0.1],
];
const pile = (): Scene["cast"] => Object.fromEntries(PILE.map(([name, left, top, width, roll, z]) => {
  const size = width * 0.064, { origin } = bodyOf(CREW[name].shape);
  return [name, { x: left * 0.064 + size / 2 - 3.2, y: Math.max(0, 5 - top * 0.05 - (size * origin[1]) / 40 - 0.17), z, size, roll: (-roll * Math.PI) / 180 }];
}));

const line = (names: Name[], size: number, gap: number, bend = 0.12): Scene["cast"] =>
  Object.fromEntries(names.map((name, i) => { const x = (i - (names.length - 1) / 2) * gap; return [name, { x, z: -Math.abs(x) * bend, size, delay: i * 0.06 }]; }));

export const scenes = {
  hero: (): Scene => ({ box: [9.4, 5.1, 2.42], cast: { ...pile(), kumo: { x: -4.15, z: 0.15, size: 1.75, roll: 0.08 }, chirp: { x: 4.05, z: 0.2, size: 1.45, roll: -0.06 } }, look: "spark", spark: "pointer", day: 1 }),
  hero_small: (): Scene => ({ box: [6.5, 5.1, 2.42], cast: pile(), look: "spark", spark: "pointer", day: 1 }),
  team: (): Scene => ({ box: [10.6, 3.2, 1.05], frame: "wide", cast: line(["white", "mochi", "kumo", "pip", "tora", "nori", "green"], 1.75, 1.5), look: "spark", spark: "pointer", day: 1 }),
  talk: (): Scene => ({ box: [5.2, 4, 1.5], frame: "left", cast: { pip: { x: -1.35, z: 0.5, size: 2.3, yaw: 0.35 }, mochi: { x: 1.4, z: 0.45, size: 2, yaw: -0.35, delay: 0.08 }, tora: { x: 0.1, z: -1.2, size: 2.1, delay: 0.16 } }, look: "spark", spark: "sun", tied: true, day: 0.9 }),
  ask: (): Scene => ({ box: [5.2, 4, 1.6], frame: "right", cast: { pip: { x: 0, z: 0.4, size: 3.7 } }, look: "panel", spark: "sun", tied: true, day: 1 }),
  computer: (): Scene => ({ box: [5.2, 4, 1.6], frame: "left", cast: { nori: { x: -1.4, z: 0.2, size: 2.6, yaw: 0.3 } }, look: "spark", spark: "sun", tied: true, day: 0.42 }),
  remember: (): Scene => ({ box: [5.2, 4, 1.6], frame: "right", cast: { kumo: { x: 0, z: 0.2, size: 3.2 } }, look: "spark", spark: "sun", tied: true, day: 0.75 }),
  model: (): Scene => ({ box: [5.2, 4, 1.8], frame: "left", cast: { green: { x: 0, z: 0.2, size: 2.9 } }, look: "spark", spark: "above", tied: true, day: 0.5 }),
  night: (): Scene => ({ box: [5.6, 4, 1.4], frame: "right", cast: {
    white: { x: 0.15, z: 0.7, size: 1.9 }, mochi: { x: -1.75, z: -0.3, size: 2, roll: 0.16, mood: "asleep", delay: 0.05 }, tora: { x: 1.9, z: -0.1, size: 2.1, roll: -0.04, mood: "asleep", delay: 0.1 },
    pip: { x: -0.75, z: -1.5, size: 2.3, roll: 0.1, mood: "asleep", delay: 0.16 }, kumo: { x: 1, z: -1.6, size: 2.1, roll: -0.16, mood: "asleep", delay: 0.2 },
  }, look: "spark", spark: "sun", tied: true, day: 0.08 }),
  hatch: (): Scene => ({ box: [4.8, 4.4, 1.75], frame: "left", cast: { mine: { x: 0, z: 0.2, size: 3.7 } }, look: "spark", spark: "pointer", day: 1 }),
  outro: (): Scene => ({ box: [11.6, 3.1, 1], frame: "wide", cast: line(["red", "mochi", "kumo", "pip", "tora", "nori", "heart"], 1.95, 1.62, 0.1), look: "spark", spark: "behind", tied: true, day: 0.8 }),
  // Au doigt, l'écran est étroit : moins de monde, plus près.
  team_small: (): Scene => ({ ...scenes.team(), box: [5.6, 4, 1.1], cast: line(["mochi", "kumo", "pip", "tora", "nori"], 1.5, 1.12, 0.14) }),
  outro_small: (): Scene => ({ ...scenes.outro(), box: [5.6, 3, 0.85], cast: line(["mochi", "kumo", "pip", "tora", "heart"], 1.5, 1.12, 0.1) }),
} satisfies Record<string, () => Scene>;
export type SceneName = keyof typeof scenes;

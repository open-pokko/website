// La bande : forme, couleur, yeux, bouche. Les mêmes visages que dans l'app (cards/data.ts).
export type Look = { shape: string; color: string; eyes: string; mouth: string };
const look = (shape: string, color: string, eyes: string, mouth: string): Look => ({ shape, color, eyes, mouth });

export const CREW = {
  pip: look("pebble", "#FF6B4A", "capsules", "smile"),
  mochi: look("hexagon", "#3B82F6", "capsules", "none"),
  tora: look("cloud", "#F59E0B", "round", "none"),
  kumo: look("leaf", "#10B981", "capsules", "smile"),
  nori: look("squircle", "#8B5CF6", "sleepy", "none"),
  white: look("circle", "#F4F4F5", "sleepy", "none"),
  green: look("squircle", "#10B981", "capsules", "grin"),
  violet: look("squircle", "#8B5CF6", "wink", "none"),
  heart: look("heart", "#EC4899", "round", "smile"),
  red: look("circle", "#EF4444", "cyclops", "none"),
  cyan: look("circle", "#06B6D4", "dots", "none"),
  chirp: look("drop", "#06B6D4", "capsules", "o"),
};
export type Name = keyof typeof CREW;

// L'équipe, dans l'ordre de la scène `team` (scripts/crew/scenes.ts). Les métiers sont ceux de l'app (docs/agents.md).
export const TEAM: { pok: Name; name: string; job: string }[] = [
  { pok: "white", name: "Luna", job: "Just a Pok" },
  { pok: "mochi", name: "Mochi", job: "Researcher" },
  { pok: "kumo", name: "Kumo", job: "Teacher" },
  { pok: "pip", name: "Pip", job: "Assistant" },
  { pok: "tora", name: "Tora", job: "Organizer" },
  { pok: "nori", name: "Nori", job: "Devil's advocate" },
  { pok: "green", name: "Basil", job: "Leader" },
];

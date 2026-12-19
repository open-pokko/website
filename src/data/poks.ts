// Generated from Open-Pokko's avatar code (web/lib/avatar.ts). Do not edit by hand.
// A Pok is one flat shape with its eyes and mouth cut out of it.
export const BODIES: Record<string, { d: string; eye: number[] }> = {
  pebble: {"d":"M20 9c10 0 17 6.2 17 14.3S29.6 36.5 20 36.5 3 31.3 3 23.3 10 9 20 9zM20.6 9.4c-.5-3.3 1.4-5.8 5-6.3.2 3.4-1.7 5.8-5 6.3z","eye":[24.2,20.2]},
  circle: {"d":"M20 6a15 15 0 1 1 0 30 15 15 0 1 1 0-30z","eye":[24.4,18.6]},
  squircle: {"d":"M20 5.5c12 0 15 3 15 15s-3 15-15 15-15-3-15-15 3-15 15-15z","eye":[24.6,18]},
  bean: {"d":"M13.5 7.5c4.5 0 6.4 2.8 10 2.8 7 0 12.5 4.8 12.5 12.7 0 8-7.3 13.5-16 13.5S4 31 4 21.5C4 13.4 8 7.5 13.5 7.5z","eye":[24.4,19.6]},
  drop: {"d":"M20 3.5c5 7 15 13 15 21.5a15 15 0 0 1-30 0C5 16.5 15 10.5 20 3.5z","eye":[23.6,23.4]},
  cloud: {"d":"M10.5 34a7.2 7.2 0 0 1-2-14.1A9.6 9.6 0 0 1 20 10.2a9.4 9.4 0 0 1 12.4 8.8A7.6 7.6 0 0 1 30 34z","eye":[23.4,24]},
  capsule: {"d":"M4 21.5C4 15.1 9.1 10 15.5 10h9C30.9 10 36 15.1 36 21.5S30.9 33 24.5 33h-9C9.1 33 4 27.9 4 21.5z","eye":[25.4,19.8]},
  dome: {"d":"M5 33V21a15 15 0 0 1 30 0v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z","eye":[24.6,18.6]},
  hexagon: {"d":"M16.54 6.5Q20 4.5 23.46 6.5L30.83 10.75Q34.29 12.75 34.29 16.75L34.29 25.25Q34.29 29.25 30.83 31.25L23.46 35.5Q20 37.5 16.54 35.5L9.17 31.25Q5.71 29.25 5.71 25.25L5.71 16.75Q5.71 12.75 9.17 10.75Z","eye":[24.2,19]},
  star: {"d":"M18.76 6.29Q20 4 21.24 6.29L24.35 12.03Q25.58 14.31 28.14 14.79L34.56 15.97Q37.12 16.44 35.33 18.32L30.83 23.05Q29.04 24.94 29.38 27.51L30.24 33.98Q30.58 36.56 28.23 35.44L22.35 32.62Q20 31.5 17.65 32.62L11.77 35.44Q9.42 36.56 9.76 33.98L10.62 27.51Q10.96 24.94 9.17 23.05L4.67 18.32Q2.88 16.44 5.44 15.97L11.86 14.79Q14.42 14.31 15.65 12.03Z","eye":[21.6,22]},
  heart: {"d":"M20 36C9.5 29 3.5 23 3.5 15.5c0-5.2 3.9-9 8.7-9 3.4 0 6 1.9 7.8 4.8 1.8-2.9 4.4-4.8 7.8-4.8 4.8 0 8.7 3.8 8.7 9C36.5 23 30.5 29 20 36z","eye":[23.6,17.6]},
  onigiri: {"d":"M16.55 10.59Q20 4.5 23.45 10.59L33.55 28.41Q37 34.5 30 34.5L10 34.5Q3 34.5 6.45 28.41Z","eye":[22.6,25]},
  square: {"d":"M12 6h16a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7z","eye":[24.8,17.6]},
  leaf: {"d":"M5.5 35C5 19.5 14.5 6.5 35 5c.9 20-11.2 30.6-29.5 30z","eye":[20.2,22.6]},
};
export const EYES: Record<string, string> = {
  capsules: "<ellipse class=\"pok-eye\" cx=\"-3.6\" cy=\"0\" rx=\"1.8\" ry=\"2.7\"/><ellipse class=\"pok-eye\" cx=\"3.6\" cy=\"0\" rx=\"1.8\" ry=\"2.7\"/>",
  dots: "<ellipse class=\"pok-eye\" cx=\"-3.6\" cy=\"0\" rx=\"1.75\" ry=\"1.75\"/><ellipse class=\"pok-eye\" cx=\"3.6\" cy=\"0\" rx=\"1.75\" ry=\"1.75\"/>",
  round: "<ellipse class=\"pok-eye\" cx=\"-4\" cy=\"0\" rx=\"2.4\" ry=\"2.4\"/><ellipse class=\"pok-eye\" cx=\"4\" cy=\"0\" rx=\"2.4\" ry=\"2.4\"/>",
  sleepy: "<ellipse class=\"pok-eye\" cx=\"-3.6\" cy=\"0\" rx=\"1.9\" ry=\"1.05\"/><ellipse class=\"pok-eye\" cx=\"3.6\" cy=\"0\" rx=\"1.9\" ry=\"1.05\"/>",
  visor: "<rect class=\"pok-eye\" x=\"-5.6\" y=\"-1.3\" width=\"11.2\" height=\"2.6\" rx=\"1.3\"/>",
  pixel: "<rect class=\"pok-eye\" x=\"-5\" y=\"-1.6\" width=\"2.8\" height=\"3.2\" rx=\".5\"/><rect class=\"pok-eye\" x=\"2.2\" y=\"-1.6\" width=\"2.8\" height=\"3.2\" rx=\".5\"/>",
  cyclops: "<ellipse class=\"pok-eye\" cx=\"0\" cy=\"0\" rx=\"2.6\" ry=\"2.8\"/>",
  wink: "<ellipse class=\"pok-eye\" cx=\"-3.6\" cy=\"0\" rx=\"1.8\" ry=\"2.7\"/><path d=\"M1.9000000000000001 0h3.4\" fill=\"none\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>",
};
export const MOUTHS: Record<string, string> = {
  none: "",
  smile: "<path d=\"M-1.6 4.4q1.6 1.5 3.2 0\" fill=\"none\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  grin: "<path d=\"M-2 4h4q-.4 2.4-2 2.4T-2 4z\"/>",
  flat: "<path d=\"M-1.2 5h2.4\" fill=\"none\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  o: "<ellipse cx=\"0\" cy=\"5.2\" rx=\"1\" ry=\"1.2\"/>",
  cat: "<path d=\"M-2 4.4q1 1 2 0q1 1 2 0\" fill=\"none\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  smirk: "<path d=\"M-1.4 5.2q1.8.4 3-1.2\" fill=\"none\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
};
export const COLORS = ["#FF6B4A","#3B82F6","#10B981","#8B5CF6","#F59E0B","#EC4899","#06B6D4","#EF4444","#F97316","#EAB308","#84CC16","#14B8A6","#6366F1","#D946EF","#64748B","#52525B"];

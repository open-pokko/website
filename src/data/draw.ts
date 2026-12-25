// Un Pok en dessin : une forme pleine, le visage découpé dedans. Le même balisage sert à la construction de la page et au script.
import type { Look } from "./crew";
import { BODIES, EYES, MOUTHS } from "./poks";

// `ink` : un fond pour les yeux, là où le Pok est posé sur du clair.
export function draw({ shape, color, eyes, mouth }: Look, id: string, ink?: string) {
  const { d, eye } = BODIES[shape];
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="60" height="60"><path fill="#fff" d="M-10-10h60v60h-60z"/><g class="gaze" data-eye="${eye}" transform="translate(${eye.join(" ")}) rotate(-8)" fill="#000" stroke="#000">${EYES[eyes]}${MOUTHS[mouth]}</g></mask>${ink ? `<path d="${d}" fill="${ink}" transform="translate(1.2 1.2) scale(.94)"/>` : ""}<path d="${d}" fill="${color}" mask="url(#${id})"/></svg>`;
}

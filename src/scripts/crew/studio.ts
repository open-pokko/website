// La photo des scènes, pour les pages sans WebGL, sans script ou sans mouvement (scripts/posters.mjs). Jamais livré aux visiteurs.
import type { SceneName } from "./scenes";
import { Stage } from "./stage";

let stage: Stage | null = null;
// `w × h` : la taille du cadre ; `margin` : ce qu'on garde autour, en proportion du cadre ; `pause` : le temps de jouer la scène ;
// `doze` : dans le noir, tout le monde dort (le début de l'ouverture).
export async function shoot(scene: SceneName, w: number, h: number, margin: number, { pause = 0, ratio = 1.5, still = true, doze = false } = {}) {
  const box = document.createElement("div"), frame = document.createElement("div");
  box.style.cssText = `position:fixed;left:0;top:0;width:${w * (1 + 2 * margin)}px;height:${h * (1 + 2 * margin)}px;background:#0B0B0D`;
  frame.style.cssText = `position:absolute;left:${w * margin}px;top:${h * margin}px;width:${w}px;height:${h}px`;
  box.append(frame); document.body.replaceChildren(box);
  stage ??= await Stage.build(import.meta.env.BASE_URL, false, true);
  stage.still = still; stage.dozing = doze; stage.host = null;
  Object.assign(stage, { ratio });
  stage.attach({ el: box, box, frames: { wide: frame, left: frame, right: frame }, scene });
  await stage.warm();
  stage.tick(1 / 60);
  while (stage["screens"].some((t) => !t.image)) await new Promise(requestAnimationFrame); // les pages de l'écran de Nori
  for (let t = 0; t < pause + 1.5; t += 1 / 60) stage.tick(1 / 60);
  return { calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles };
}

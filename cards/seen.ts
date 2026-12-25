// Ce qu'on ne voit pas ne bouge pas : chaque carte sait si elle est à l'écran.
import { useEffect, useState } from "react";

const seen = new Map<Element, boolean>();
const listeners = new Map<Element, Set<(on: boolean) => void>>();
const eye = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    seen.set(target, isIntersecting);
    for (const tell of listeners.get(target) ?? []) tell(isIntersecting);
  }
}, { rootMargin: "0px 0px -8% 0px" });

export const watch = (host: Element) => { seen.set(host, false); eye.observe(host); };
const hostOf = (node: Node) => (node.getRootNode() as ShadowRoot).host;
// Pour l'horloge des Poks (lib/gaze.ts) : un Pok sans carte connue vit normalement.
export const awake = (node: Node) => seen.get(hostOf(node)) ?? true;

export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// La carte est à l'écran, et l'onglet aussi.
export function useSeen(host: HTMLElement) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let near = seen.get(host) ?? false;
    const tell = (is = near) => { near = is; setOn(near && document.visibilityState === "visible"); };
    const mine = listeners.get(host) ?? new Set();
    listeners.set(host, mine.add(tell));
    const tab = () => tell();
    document.addEventListener("visibilitychange", tab);
    tell();
    return () => { mine.delete(tell); document.removeEventListener("visibilitychange", tab); };
  }, [host]);
  return on;
}

// Une histoire en étapes : `next` part après `ms`, seulement tant qu'on regarde. Hors de l'écran, aucun minuteur.
export function useStep(on: boolean, ms: number | null, next: () => void, key: unknown) {
  useEffect(() => {
    if (!on || ms === null) return;
    const timer = setTimeout(next, ms);
    return () => clearTimeout(timer);
  }, [on, key]);
}

// La page peut suivre ce qui se passe dans une carte (la bande en 3D, par exemple).
export const tell = (card: string, state: string, more: object = {}) => void dispatchEvent(new CustomEvent("pokko:card", { detail: { card, state, ...more } }));
export const decided = (yes: boolean) => void dispatchEvent(new CustomEvent("pokko:answer", { detail: yes }));

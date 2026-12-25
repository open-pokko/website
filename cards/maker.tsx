// L'atelier : les vrais réglages d'un Pok, et le grand portrait qui les suit.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AgentAvatar } from "@/components/agents/agent-avatar";
import { IdentityFields } from "@/components/agents/agent-form";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_CONFIG } from "@/lib/agents";
import { box } from "./shell";
import { still } from "./seen";

export default function Maker() {
  const [config, setConfig] = useState({ ...DEFAULT_CONFIG, name: "Pip", mouth: "smile" });
  const portrait = document.getElementById("hatched");
  useState(() => portrait?.replaceChildren()); // le dessin d'attente laisse la place
  useEffect(() => {
    const name = document.getElementById("hatched-name");
    if (name) name.textContent = config.name || "…";
    // Le Pok en 3D de la page suit les mêmes réglages (src/scripts/crew). Il peut arriver après nous : on lui laisse le dernier.
    const { shape, color, eyes, mouth } = config as any, look = { shape, color, eyes, mouth };
    (globalThis as any).pokkoHatched = look;
    dispatchEvent(new CustomEvent("pokko:hatch", { detail: look }));
    if (still) return;
    portrait?.animate([{ transform: "none" }, { transform: "translateY(-5%) scale(1.02, .99)" }, { transform: "scale(1.02, .97)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)" });
  }, [config]);
  return (
    <TooltipProvider>
      {/* La bannière et le rôle se choisissent dans l'app : ici, son visage suffit. */}
      <style>{".maker-fields > div > fieldset:nth-last-child(-n + 2) { display: none }"}</style>
      <div className="maker-fields"><IdentityFields config={config} onChange={setConfig} /></div>
      {portrait && createPortal(<AgentAvatar agent={{ ...config, id: "mine" }} size={Math.round(Math.min(340, innerWidth * 0.78))} />, (portrait.shadowRoot ? portrait.shadowRoot.querySelector(".pokko") : box(portrait)) as HTMLElement)}
    </TooltipProvider>
  );
}

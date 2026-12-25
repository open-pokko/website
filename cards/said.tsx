// Un message de Pok, dessiné comme dans l'app. `ask` : ce qu'on lui avait demandé ; `time` : l'heure, au-dessus.
import { lazy, Suspense, useEffect, useState } from "react";
import { AgentMessage, Separator } from "@/components/agents/agent-workspace";
import { TooltipProvider } from "@/components/ui/tooltip";
import { clock, dayLabel } from "@/lib/format";
import { answer } from "./client";
import { crew, lease } from "./data";

export const Question = ({ children }: { children: React.ReactNode }) => <p className="mb-4 ml-auto w-fit max-w-[84%] rounded-[20px] rounded-br-[6px] bg-foreground px-4 py-2 text-body text-background">{children}</p>;

// Un passage cité s'ouvre à sa page, comme dans l'app.
const Viewer = lazy(() => import("@/components/app/document-viewer").then((m) => ({ default: m.DocumentViewer })));
function Library() {
  const [wanted, setWanted] = useState<CustomEvent | null>(null);
  useEffect(() => {
    const open = (e: Event) => setWanted((was) => was ?? (e as CustomEvent));
    addEventListener("pokko-document", open);
    const forget = answer("documents/lease", (_, query) => { const page = Number(query.get("page")); return { ...lease.doc, page, text: lease.pages[page - 1] }; });
    return () => { removeEventListener("pokko-document", open); forget(); };
  }, []);
  // Le premier clic arrive avant la fenêtre : on le lui répète.
  return wanted && <Suspense fallback={null}><Viewer /><Again event={wanted} /></Suspense>;
}
function Again({ event }: { event: CustomEvent }) {
  useEffect(() => void dispatchEvent(new CustomEvent(event.type, { detail: event.detail })), []);
  return null;
}

export function Said({ host, agent, ask, time, text = "", tools = [], waiting = [], approvals = waiting.map((a: any) => a.id), onPick, onDecide, className = "", ...more }: any) {
  return (
    <TooltipProvider>
      {ask && host.dataset.ask !== "off" && <Question>{ask}</Question>}
      {time && <div className="flex flex-col"><Separator className="mt-0 tabular-nums">{dayLabel(time)} {clock(time)}</Separator></div>}
      <div className={`said -mt-3 ${className}`}><style>{CSS}</style><AgentMessage agent={agent} agents={crew} message={{ id: 1, text, tools, approvals, ...more }} approvals={waiting} onDecide={onDecide} onPick={onPick} onAsk={onPick} /></div>
      {tools.some((t: any) => t.passages) && <Library />}
    </TooltipProvider>
  );
}

// Copier et écouter n'ont rien à faire dans une vitrine : leur ligne, vide tant qu'on ne survole pas, ne laisse pas de trou.
// Trois chiffres tiennent sur une ligne, même sur un téléphone.
const CSS = `.said [class*="hover:hover"] { display: none; }
.trio [style*="auto-fit"] { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }`;

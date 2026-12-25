// Un duel à l'aveugle dans l'Arène : la même question à deux modèles, le visiteur vote, et les noms se découvrent.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { DuelView } from "@/components/app/arena";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import type { Props } from "./entry";
import { crew, duels, models } from "./data";
import { still, tell, useSeen } from "./seen";

const TICK = 60;
const SIDES = ["a", "b"] as const;
const words = (text: string) => text.split(/(?<=\s)/);
// Un mot vaut à peu près un token et demi.
const lasts = (text: string, m: any) => m.first + (words(text).length * 1500) / m.speed;

// Ce qu'un modèle a écrit au bout de `ms`.
function sideAt(text: string, m: any, ms: number) {
  const all = words(text), total = lasts(text, m), n = Math.floor(((ms - m.first) * m.speed) / 1500);
  const base = { reasoning: "", stats: undefined as any };
  if (ms >= total) return { ...base, text, state: "done", stats: { ms: total, first: m.first, speed: m.speed, tokens: Math.round(all.length * 1.5) } };
  return n > 0 ? { ...base, text: all.slice(0, n).join(""), state: "writing" } : { ...base, text: "", state: "waiting" };
}
// Le même calcul que lib/server/arena.ts : ce que l'un gagne, l'autre le perd.
const eloAfter = (a: number, b: number, score: number) => Math.round(32 * (score - 1 / (1 + 10 ** ((b - a) / 400))));

const sidesOf = (n: number) => { const { a, b } = duels[n % duels.length]; return { a: { ...a, ...models[a.by] }, b: { ...b, ...models[b.by] } }; };
const FULL = 1e6; // assez tard pour que tout soit écrit

export default function Arena({ host }: Props) {
  const seen = useSeen(host);
  const [turn, setTurn] = useState(0);
  const [ms, setMs] = useState(still ? FULL : 0);
  const [voted, setVoted] = useState<any>(null);
  const [agents, setAgents] = useState<any[]>(crew);
  const elo = useRef(Object.fromEntries(Object.values(models).map((m) => [m.model, m.elo])));
  const sides = sidesOf(turn);
  const over = SIDES.every((s) => ms >= lasts(sides[s].text, sides[s]));

  // Les deux écrivent en même temps, seulement tant qu'on regarde.
  useEffect(() => {
    if (!seen || over) return;
    const timer = setInterval(() => setMs((t) => t + TICK), TICK);
    return () => clearInterval(timer);
  }, [seen, over, turn]);
  useEffect(() => tell("arena", voted ? "voted" : over ? "asking" : "writing", voted ? { winner: voted.voted } : {}), [voted, over, turn]);

  function cast(winner: "a" | "b" | "tie" | "skip") {
    if (winner === "skip") return setVoted({ voted: "skip" });
    const [x, y] = [sides.a.model, sides.b.model];
    const delta = eloAfter(elo.current[x], elo.current[y], winner === "a" ? 1 : winner === "b" ? 0 : 0.5);
    elo.current = { ...elo.current, [x]: elo.current[x] + delta, [y]: elo.current[y] - delta };
    setVoted({ voted: winner, deltas: { a: delta, b: -delta } });
  }
  const again = () => { setVoted(null); setMs(still ? FULL : 0); setTurn((n) => n + 1); };
  const give = (agent: any, c: any) => setAgents((all) => all.map((x) => (x.id === agent.id ? { ...x, provider: c.provider, model: c.model } : x)));

  const view = (n: number, duel: any, at: number, live = false) => {
    const two = sidesOf(n);
    return (
      <>
        <p className="mb-4 ml-auto w-fit max-w-[88%] rounded-[20px] rounded-br-[6px] bg-foreground px-4 py-2 text-body text-background">{duels[n % duels.length].ask}</p>
        <DuelView duel={{ ...two, ...duel }} sides={{ a: sideAt(two.a.text, two.a, at), b: sideAt(two.b.text, two.b, at) }} canVote={live && over && !voted} blind revealed={!!duel} agents={agents} cast={cast} onAssign={give} />
        <div className="mt-3 flex min-h-9 justify-center">
          {live && voted && <Button variant="ghost" size="sm" onClick={again} style={{ animation: "fade-up 300ms var(--ease-out) both" }}>Another question <ArrowRight size={14} /></Button>}
        </div>
      </>
    );
  };
  // Les trois duels finis, invisibles, tiennent la place du plus grand : la carte ne bouge ni pendant l'écriture, ni d'une question à l'autre.
  const ghosts = useMemo(() => duels.map((_, n) => <div key={n} aria-hidden inert className="invisible [grid-area:1/1]">{view(n, { voted: "a", deltas: { a: 16, b: -16 } }, FULL)}</div>), []);
  return (
    <TooltipProvider>
      <style>{CSS}</style>
      <div className="duel grid" aria-busy={!over}>{/* un lecteur d'écran attend la fin, au lieu de lire chaque mot */}
        {ghosts}
        <div key={turn} className="[grid-area:1/1]">{view(turn, voted, ms, true)}</div>
      </div>
    </TooltipProvider>
  );
}

// Côte à côte dès que la carte le permet, l'un sous l'autre sinon.
const CSS = `
.duel section > .grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 236px), 1fr)); gap: 12px; }
.duel article > :last-child { min-height: 0; }
`;

// Tora veut ranger les téléchargements : la carte dit ce que la commande changerait, et ce qui est fait se défait.
import { useEffect, useMemo, useState } from "react";
import { DeedsContext, type Deed } from "@/components/agents/deeds";
import type { Props } from "./entry";
import { answer } from "./client";
import { crew, tidy } from "./data";
import { decided, tell, useSeen, useStep } from "./seen";
import { Said } from "./said";

type Moment = "asking" | "done" | "undone" | "declined";
const LASTS: Record<Moment, number | null> = { asking: null, done: 14_000, undone: 4500, declined: 4500 };
const approval = (status: string, result?: string) => [{ ...tidy.approval, status, result }];
const ASKING = { text: tidy.before, waiting: approval("pending") };
const DONE = { text: tidy.after, waiting: approval("approved", tidy.did), tools: [{ name: "computer_run", label: "Command", ok: true, chip: tidy.short, lines: [tidy.did], ms: 640, approvalId: "tidy", deed: 1 }] };
const SAYS = { asking: ASKING, done: DONE, undone: DONE, declined: { ...ASKING, waiting: approval("rejected", "Nothing was changed") } };

export default function Undo({ host, onPick }: Props) {
  const [moment, setMoment] = useState<Moment>("asking");
  const seen = useSeen(host);
  useStep(seen, LASTS[moment], () => setMoment("asking"), moment);
  useEffect(() => tell("undo", moment), [moment]);

  const deeds = useMemo(() => {
    const deed: Deed = { id: 1, agentId: "tora", label: "Command", text: tidy.did, approvalId: "tidy", time: Date.now(), undoable: moment === "done", undone: moment === "undone", note: null, files: true };
    return { deeds: moment === "done" || moment === "undone" ? [deed] : [], changed: async () => {} };
  }, [moment]);
  useEffect(() => answer("deeds/1", () => (setMoment("undone"), { note: null })), []);

  const decide = async (_: string, yes: boolean) => { await new Promise((r) => setTimeout(r, yes ? 700 : 0)); decided(yes); setMoment(yes ? "done" : "declined"); };
  const settled = moment !== "asking";
  return (
    <div className="grid items-center">
      {/* La demande, invisible, tient la place une fois tranchée : la page ne bouge pas. */}
      {settled && <div aria-hidden inert className="invisible [grid-area:1/1]"><Said host={host} agent={crew[2]} {...ASKING} /></div>}
      <div key={settled ? "settled" : "asking"} className="[grid-area:1/1]" style={settled ? { animation: "fade-up 300ms var(--ease-out) both" } : undefined}>
        <DeedsContext value={deeds}><Said host={host} agent={crew[2]} {...SAYS[moment]} onPick={onPick} onDecide={decide} /></DeedsContext>
      </div>
    </div>
  );
}

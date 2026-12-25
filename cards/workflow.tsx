// Un workflow qui se déroule tout seul : le vrai schéma de l'app, avec une exécution inventée. Il s'arrête à
// l'approbation et attend le visiteur ; sans réponse il continue, comme une approbation réglée pour ne pas attendre.
import { useEffect, useMemo, useState } from "react";
import { Flow } from "@/components/app/workflows";
import type { Props } from "./entry";
import { crew, report } from "./data";
import { decided, still, tell, useSeen, useStep } from "./seen";

type By = "you" | "auto" | "no";
const MOMENTS = ["idle", "reading", "listing", "writing", "waiting", "filing", "done", "stopped"] as const;
type Moment = (typeof MOMENTS)[number];
const LASTS: Record<Moment, number> = { idle: 1300, reading: 2300, listing: 1300, writing: 3000, waiting: 9000, filing: 1500, done: 5600, stopped: 5600 };
const NEXT: Record<Moment, Moment> = { idle: "reading", reading: "listing", listing: "writing", writing: "waiting", waiting: "filing", filing: "done", done: "idle", stopped: "idle" };

// Où en est chaque étape à ce moment-là, comme le serveur le dirait (lib/server/workflows.ts).
function stateAt(moment: Moment, by: By) {
  const at = MOMENTS.indexOf(moment), state: Record<string, any> = {};
  const set = (id: string, from: number, until: number) => (state[id] = { status: at < from ? "pending" : at < until ? "running" : "done" });
  set("past", 1, 2); set("next", 1, 3); set("write", 3, 4);
  state.ok = moment === "waiting" ? { status: "waiting" } : at < 4 ? { status: "pending" } : { status: by === "no" ? "failed" : "done", by, output: { you: "Approved by you.", auto: "Approved automatically: no answer in time.", no: "Declined by you. Nothing was filed." }[by] };
  if (moment === "stopped") state.file = { status: "skipped" }; else set("file", 5, 6);
  return state;
}

export default function Workflow({ host }: Props) {
  const [moment, setMoment] = useState<Moment>(still ? "waiting" : "idle");
  const [by, setBy] = useState<By>("auto");
  const [open, setOpen] = useState<string | null>(null);
  const seen = useSeen(host);
  const go = (next: Moment, who: By = by) => { setBy(who); setMoment(next); if (next === "idle") setOpen(null); };

  // Sans mouvement : arrêté à l'approbation, et la réponse du visiteur mène droit à la fin.
  useStep(seen && !still, LASTS[moment], () => go(NEXT[moment], moment === "waiting" ? "auto" : by), moment);
  useEffect(() => tell("workflow", moment, moment === "filing" || moment === "stopped" ? { by } : {}), [moment]);

  const run = useMemo(() => (moment === "idle" ? undefined : { state: stateAt(moment, by) }), [moment, by]);
  // Un clic sur une étape finie montre ce qu'elle a donné, à la place de sa consigne.
  const draft = useMemo(() => ({ ...report, steps: report.steps.map((s) => (s.id === open && s.said && run?.state[s.id].status === "done" ? { ...s, task: s.said } : s)) }), [open, run]);
  const decide = (_: string, yes: boolean) => { decided(yes); go(yes ? (still ? "done" : "filing") : "stopped", yes ? "you" : "no"); };

  return (
    <div className="wf" role="group" aria-label={`Workflow: ${report.name}`}>
      <style>{CSS}</style>
      <Flow draft={draft as any} agents={crew} run={run} selected={open} onSelect={(id) => setOpen(id === open || !report.steps.some((s) => s.id === id && s.said) ? null : id)} onDecide={decide} />
    </div>
  );
}

// Les étapes n'arrivent pas en glissant : l'app mesure ses traits pendant ce temps, et les poserait 8 px trop bas.
// Plus serré que dans l'app, qui a toute la page. Les deux étapes côte à côte se partagent la largeur, et l'étape qui
// demande garde la place de ses boutons : rien ne bouge autour quand ils arrivent.
const CSS = `
.wf [style*="fade-up"] { animation: none !important; }
.wf > div { width: 100%; padding: 2px 0; gap: 34px; }
.wf > div > .gap-6 { gap: clamp(8px, 4cqi, 24px); width: 100%; }
.wf > div > .gap-6 > div { width: min(220px, 48cqi); }
.wf > div > :nth-child(3) > div { min-height: 5.6rem; }
.wf > div > :nth-child(5) > div { width: 232px; min-height: 7.9rem; }
@container card (max-width: 460px) { .wf > div > :nth-child(3) > div { min-height: 6.8rem; } }
`;

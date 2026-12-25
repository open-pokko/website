// Demander à des amis par Discord : les réponses arrivent une à une, puis Pip fait son compte rendu.
import { useEffect, useState } from "react";
import { Talks } from "@/components/team/talks";
import { FeedbackProvider } from "@/components/ui/feedback";
import type { Props } from "./entry";
import { answer } from "./client";
import { crew, dinner } from "./data";
import { still, tell, useSeen, useStep } from "./seen";
import { Question, Said } from "./said";

const LASTS = [1500, 1700, 1500, 1700, 1400];
const END = LASTS.length;

export default function Friends({ host, onPick }: Props) {
  const [at, setAt] = useState(still ? END : 0);
  const [gone, setGone] = useState(false);
  const seen = useSeen(host);
  useStep(seen, at < END ? LASTS[at] : null, () => setAt(at + 1), at);
  useEffect(() => answer("friends", () => ({ ok: true })), []);
  useEffect(() => tell("friends", at === END ? "reported" : "asking", { answers: Math.min(2, Math.floor(at / 2)) }), [at]);

  const view = (n: number) => (
    <>
      {!gone && <Talks talks={[dinner.talk(n)] as any} onChange={async () => setGone(true)} />}
      {n === END && <div className="mt-4"><Said host={host} agent={crew[0]} text={dinner.report} tools={[{ name: "suggest_replies", label: "", ok: true, choices: dinner.choices }]} onPick={onPick} /></div>}
    </>
  );
  return (
    <FeedbackProvider>
      {host.dataset.ask !== "off" && <Question>{dinner.ask}</Question>}
      <div className="grid">
        {/* La fin de l'histoire, invisible : elle tient la place, la page ne bouge pas quand les réponses arrivent. */}
        {!gone && at < END && <div aria-hidden inert className="invisible [grid-area:1/1]">{view(END)}</div>}
        <div className="[grid-area:1/1]">{view(at)}</div>
      </div>
    </FeedbackProvider>
  );
}

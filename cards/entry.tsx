// Les composants de l'app, montés dans la page du site avec des données inventées.
// Ici, seulement ce que toutes les cartes partagent : chacune arrive avec son propre morceau, quand on la monte.
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { IconDefaults } from "@/components/ui/icon-provider";
import { agenda, brief, chart, crew, lease, mails, night, search, visit, weather } from "./data";
import { watch } from "./seen";
import { box, portal } from "./shell";

export type Props = { host: HTMLElement; onPick: (text: string) => void };
type Card = (props: Props) => ReactNode;

const [pip, , tora, kumo, nori] = crew;
const step = (name: string, more: object) => ({ name, label: name, ok: true, chip: "", lines: [], ms: 400, ...more });
const said = async (message: any, who: any = pip): Promise<Card> => { const { Said } = await import("./said"); return (props) => <Said agent={who} {...message} {...props} />; };
const whole = async (file: Promise<{ default: Card }>) => (await file).default;

const CARDS: Record<string, () => Promise<Card>> = {
  weather: async () => { const { WeatherCard } = await import("@/components/agents/weather-card"); return () => <WeatherCard weather={weather} />; },
  inbox: async () => { const { MailCard } = await import("./results"); return ({ onPick }) => <MailCard mails={mails as any} onPick={onPick} />; },
  agenda: async () => { const { AgendaCard } = await import("./results"); return ({ onPick }) => <AgendaCard agenda={agenda as any} onPick={onPick} />; },
  chart: async () => { const { ChartCard, TooltipProvider } = await import("./chart"); return () => <TooltipProvider><ChartCard chart={chart as any} /></TooltipProvider>; },
  web: async () => { const { SearchCard } = await import("@/components/agents/web-cards"); return () => <SearchCard search={search} read={new Set([search.results[1].url])} />; },
  talk: () => said({ tools: [step("group_discussion", { discussion: { topic: "When do we fly?", messages: [{ agentId: "mochi", name: "Mochi", text: "Prices drop 30% in late March." }, { agentId: "tora", name: "Tora", text: "Then book for the 24th?" }, { agentId: "mochi", name: "Mochi", text: "The 24th it is." }] } })] }),
  ask: () => whole(import("./ask")),
  remember: () => said({ text: "Booked by train, and I told the restaurant about the nuts.", tools: [step("remember", { lines: ["Remembered: Léa is allergic to nuts"] }), step("remember", { lines: ["Remembered: Prefers trains to planes"] }), step("set_reminder", { lines: ["Reminder Friday at 9:00"], chip: "Friday at 9:00" })] }, kumo),
  computer: async () => { const { BrowserView } = await import("@/components/agents/browser-view"); return () => <BrowserView agent={nori} steps={visit} />; },
  model: () => said({ text: "Saturday: market at nine, then the lake if the sky holds. I left Sunday empty on purpose.", relay: { from: "Cloud model", to: "Home server", why: "limit" } }, tora),
  night: async () => { const { TaskRows } = await import("@/components/beautiful-ui/task-rows"); return () => <TaskRows rows={night} />; },
  maker: () => whole(import("./maker")),
  workflow: () => whole(import("./workflow")),
  arena: () => whole(import("./arena")),
  undo: () => whole(import("./undo")),
  library: () => said({ ask: lease.ask, text: lease.text, sources: lease.sources, tools: [step("search_documents", { passages: lease.passages })] }, kumo),
  friends: () => whole(import("./friends")),
  brief: () => said({ className: "trio", time: brief.time(), text: brief.text, tools: [step("show_kpi", { kpis: brief.kpis }), step("suggest_replies", { choices: brief.choices })] }),
};
// Les cartes de résultat ont une marge à elles, faite pour une conversation : ici, c'est la page qui place.
const LOOSE = ["weather", "inbox", "agenda", "chart", "web"];

// Une demande lancée depuis une carte : dans l'app elle part au Pok, ici il explique comment l'adopter.
function Frame({ name, card: Card, host, onShown }: { name: string; card: Card; host: HTMLElement; onShown: () => void }) {
  const [asked, setAsked] = useState("");
  useEffect(onShown, []);
  return (
    <IconDefaults>
      <div className={LOOSE.includes(name) ? "-my-1.5" : ""}><Card host={host} onPick={setAsked} /></div>
      {asked && (
        <div key={asked} className="mt-5 flex flex-col gap-2.5 text-body" style={{ animation: "fade-up 300ms var(--ease-out) both" }} role="status">
          <p className="max-w-[88%] self-end rounded-[20px] rounded-br-[6px] bg-foreground px-4 py-2 text-background">{asked}</p>
          <p className="max-w-[88%] self-start rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-2">I'm only a demo here. <a href="#start" className="font-medium underline underline-offset-4">Install Open-Pokko</a> and I'll do it for real.</p>
        </div>
      )}
    </IconDefaults>
  );
}

// Monte la carte nommée par `data-card`. La promesse est tenue une fois la carte dessinée : la page peut la faire apparaître.
const mounted = new WeakMap<HTMLElement, Promise<void>>();
export function mount(host: HTMLElement): Promise<void> {
  if (!mounted.has(host)) mounted.set(host, show(host));
  return mounted.get(host)!;
}
async function show(host: HTMLElement) {
  const name = host.dataset.card!, load = CARDS[name];
  if (!load) throw new Error(`Unknown card: ${name}`);
  const card = await load();
  portal();
  watch(host);
  await new Promise<void>((shown) => createRoot(box(host)).render(<Frame name={name} card={card} host={host} onShown={shown} />));
}
export const cards = Object.keys(CARDS);

// Les composants de l'app, montés dans la page du site avec des données inventées.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { loadLanguage } from "@/lib/i18n";
import { agenda, ago, chart, crew, mails, search, weather } from "./data";

// Chaque carte vit dans un bac isolé : ni son style ni celui du site ne débordent.
// Les @property ne comptent que dans la page elle-même : on les y pose.
// Dans ce bac, la racine est notre conteneur.
const css = (await (await fetch("demo/app.css")).text()).replace(/(?<![\w.\-#])(:root|:host|html|body)(?=[\s,{:.])/g, ".pokko");
const PROPERTY = /@property\s+--[\w-]+\s*\{[^}]*\}/g;
const sheet = new CSSStyleSheet();
sheet.replaceSync(css.replace(PROPERTY, ""));
const registered = new CSSStyleSheet();
registered.replaceSync((css.match(PROPERTY) ?? []).join("\n"));
document.adoptedStyleSheets = [...document.adoptedStyleSheets, registered];

function box(host: HTMLElement) {
  const root = host.attachShadow({ mode: "open" });
  root.adoptedStyleSheets = [sheet];
  const inner = Object.assign(document.createElement("div"), { className: "pokko dark" });
  inner.style.cssText = "--font-geist:Geist;--font-geist-mono:'Geist Mono';background:none;text-align:left";
  root.append(inner);
  return inner;
}

await loadLanguage("en");
const [{ WeatherCard }, { MailCard, AgendaCard }, { ChartCard }, { SearchCard }, { FeedbackProvider }, { TooltipProvider }, { AgentMessage }, { ApprovalCard }, { BrowserView }, { TaskRows }, { IdentityFields }, { AgentAvatar }, { DEFAULT_CONFIG }] = await Promise.all([
  import("@/components/agents/weather-card"), import("@/components/agents/result-cards"), import("@/components/agents/chart-card"),
  import("@/components/agents/web-cards"), import("@/components/ui/feedback"), import("@/components/ui/tooltip"),
  import("@/components/agents/agent-workspace"), import("@/components/beautiful-ui/approval-card"), import("@/components/agents/browser-view"),
  import("@/components/beautiful-ui/task-rows"), import("@/components/agents/agent-form"), import("@/components/agents/agent-avatar"), import("@/lib/agents"),
]);

const [pip, mochi, tora, kumo, nori] = crew;
const Said = ({ agent, text = "", tools = [], ...more }: any) => <div className="-mt-3"><AgentMessage agent={agent} agents={crew} message={{ id: 1, text, tools, approvals: [], ...more }} approvals={[]} /></div>;
const step = (name: string, more: object) => ({ name, label: name, ok: true, chip: "", lines: [], ms: 400, ...more });

// Une demande d'accord qu'on peut vraiment trancher. Elle revient ensuite, pour le visiteur suivant.
function Ask() {
  const [status, setStatus] = useState("pending");
  useEffect(() => {
    if (status === "pending") return;
    const back = setTimeout(() => setStatus("pending"), 4500);
    return () => clearTimeout(back);
  }, [status]);
  const [input, setInput] = useState({ to: "landlord@example.com", subject: "The boiler is cold again", body: "No hot water since this morning. Could you send someone this week?" });
  return <ApprovalCard agent={pip} approval={{ id: "a", tool: "mail__send", title: "Send this email", details: Object.entries(input), input, status, result: status === "approved" ? `Email sent to ${input.to}` : "Nothing was sent" }} onDecide={async (_: string, yes: boolean, edits?: any) => { if (edits) setInput(edits); setStatus(yes ? "approved" : "rejected"); dispatchEvent(new CustomEvent("pokko:answer", { detail: yes })); }} />;
}

const NIGHT = [
  { key: 1, label: "Backups checked", amount: "18 s", status: "done", details: ["4 servers, all backed up at 3:00 am"] },
  { key: 2, label: "Price watch", amount: "42 s", status: "done", details: ["Lisbon dropped to €112. I kept the link for you."] },
  { key: 3, label: "Morning brief", amount: "31 s", status: "done", details: ["Sunny, two meetings, three emails to answer"] },
];

// L'atelier : les vrais réglages d'un Pok, et le grand portrait qui les suit.
function Maker() {
  const [config, setConfig] = useState({ ...DEFAULT_CONFIG, name: "Pip", mouth: "smile" });
  const portrait = document.getElementById("hatched")!;
  useState(() => portrait.replaceChildren()); // le dessin d'attente laisse la place
  useEffect(() => {
    document.getElementById("hatched-name")!.textContent = config.name || "…";
    // Le Pok en 3D de la page suit les mêmes réglages (src/scripts/crew). Il peut arriver après nous : on lui laisse le dernier.
    const { shape, color, eyes, mouth } = config as any, look = { shape, color, eyes, mouth };
    (globalThis as any).pokkoHatched = look;
    dispatchEvent(new CustomEvent("pokko:hatch", { detail: look }));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    portrait.animate([{ transform: "none" }, { transform: "translateY(-5%) scale(1.02, .99)" }, { transform: "scale(1.02, .97)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)" });
  }, [config]);
  return (
    <>
      {/* La bannière et le rôle se choisissent dans l'app : ici, son visage suffit. */}
      <style>{".maker-fields > div > fieldset:nth-last-child(-n + 2) { display: none }"}</style>
      <div className="maker-fields"><IdentityFields config={config} onChange={setConfig} /></div>
      {createPortal(<AgentAvatar agent={{ ...config, id: "mine" }} size={Math.round(Math.min(340, innerWidth * 0.78))} />, (portrait.shadowRoot ? portrait.shadowRoot.querySelector(".pokko") : box(portrait)) as HTMLElement)}
    </>
  );
}

const CARDS: Record<string, (props: { onPick: (text: string) => void }) => React.ReactNode> = {
  weather: () => <WeatherCard weather={weather} />,
  inbox: ({ onPick }) => <MailCard mails={mails as any} onPick={onPick} />,
  agenda: ({ onPick }) => <AgendaCard agenda={agenda as any} onPick={onPick} />,
  chart: () => <ChartCard chart={chart as any} />,
  web: () => <SearchCard search={search} read={new Set([search.results[1].url])} />,
  talk: () => <Said agent={pip} tools={[step("group_discussion", { discussion: { topic: "When do we fly?", messages: [{ agentId: "mochi", name: "Mochi", text: "Prices drop 30% in late March." }, { agentId: "tora", name: "Tora", text: "Then book for the 24th?" }, { agentId: "mochi", name: "Mochi", text: "The 24th it is." }] } })]} />,
  ask: () => <Ask />,
  remember: () => <Said agent={kumo} text="Booked by train, and I told the restaurant about the nuts." tools={[step("remember", { lines: ["Remembered: Léa is allergic to nuts"] }), step("remember", { lines: ["Remembered: Prefers trains to planes"] }), step("set_reminder", { lines: ["Reminder Friday at 9:00"], chip: "Friday at 9:00" })]} />,
  computer: () => <BrowserView agent={nori} steps={[{ shot: "page-signin", url: "https://energy.example/login", title: "Sign in" }, { shot: "page-filled", url: "https://energy.example/login", title: "Sign in" }, { shot: "page-invoices", url: "https://energy.example/invoices", title: "Your invoices" }]} />,
  model: () => <Said agent={tora} text="Saturday: market at nine, then the lake if the sky holds. I left Sunday empty on purpose." relay={{ from: "Cloud model", to: "Home server", why: "limit" }} />,
  night: () => <TaskRows rows={NIGHT} />,
  maker: () => <Maker />,
};
const TILES = ["talk", "ask", "remember", "computer", "model", "night", "maker"];

// Une demande lancée depuis une carte : dans l'app elle part au Pok, ici il explique comment l'adopter.
function Answer({ name }: { name: string }) {
  const [asked, setAsked] = useState("");
  const Card = CARDS[name];
  return (
    <TooltipProvider>
      <FeedbackProvider>
        <div className={TILES.includes(name) ? "" : "-my-1.5"}><Card onPick={setAsked} /></div>
        {asked && (
          <div key={asked} className="mt-5 flex flex-col gap-2.5 text-body" style={{ animation: "fade-up 300ms var(--ease-out) both" }} role="status">
            <p className="max-w-[88%] self-end rounded-[20px] rounded-br-[6px] bg-foreground px-4 py-2 text-background">{asked}</p>
            <p className="max-w-[88%] self-start rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-2">I'm only a demo here. <a href="#start" className="font-medium underline underline-offset-4">Install Open-Pokko</a> and I'll do it for real.</p>
          </div>
        )}
      </FeedbackProvider>
    </TooltipProvider>
  );
}

let portal: HTMLElement;
export function mount(host: HTMLElement) {
  if (!portal) {
    const outside = document.createElement("div");
    document.body.append(outside);
    portal = box(outside);
    (globalThis as any).pokkoPortal = portal;
  }
  createRoot(box(host)).render(<Answer name={host.dataset.card!} />);
}

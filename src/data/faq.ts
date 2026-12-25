// Les questions qu'on se pose avant d'installer. Réponses tirées de docs/ de l'app ; un peu de HTML est permis.
import { REPO } from "./links";
const guide = (name: string, text: string) => `<a class="link" href="docs/${name}/">${text}</a>`;
export const QUESTIONS: [string, string][] = [
  ["Is it free?", `Yes. The code is source-available under the <a class="link" href="${REPO}/blob/main/LICENSE">MITNC-1.0 license</a>: MIT-style terms for everyone except Anthropic, PBC. It isn't an OSI-approved open source license. If you pick a paid AI provider, you pay them directly.`],
  ["Which models work?", `Any OpenAI-compatible service: OpenAI, Groq, OpenRouter, Mistral, or a local server such as Ollama, LM Studio and vLLM. Claude works with a key from Anthropic's console, and you can sign in with a ChatGPT plan instead of using a key. ${guide("agents", "How providers work")}`],
  ["What do I need to run it?", `A machine with Docker, or Node.js 24 or later. It is one app with its database inside: no database server to look after. The models run at the provider you choose, or on your own hardware. ${guide("installation", "Installation guide")}`],
  ["Can a Pok do something behind my back?", `On your PC and in your accounts, not unless you let it: before it sends, changes or runs anything, it shows you a card and waits. On a desktop of its own, it works without asking. What it reads on a page or in a mail counts as information, not as an order, but a model can still be fooled. You choose the limits, and you can change them. ${guide("computer", "Modes and approvals")}`],
  ["Can my family or my team use it?", `Yes. Invite them: they talk with your Poks in their own conversations, without seeing yours, your memory or your reminders. ${guide("team", "Sharing your crew")}`],
  ["Does it work on my phone?", `Yes, it installs like an app, with notifications even when it is closed. With Tailscale, it stays on a private address. ${guide("phone", "On your phone")}`],
  ["Which languages does it speak?", "The interface comes in English and French. A Pok answers in the language you write in."],
  ["Is it ready?", `It is early days. New versions come often, and you may meet a rough edge. <a class="link" href="changelog/">See what changed lately</a>.`],
];

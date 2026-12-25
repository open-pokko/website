// Construit dans public/demo/, à partir du code d'Open-Pokko, ce que le site montre de l'app :
//   app.js     l'app entière, avec un faux serveur, dans le cadre du haut de la page (demo.tsx), et app.css
//   cards.js   les vraies cartes et les vrais réglages, posés dans la page (entry.tsx) ; leur style est dedans
// Deux paquets séparés : la page n'attend pas l'app entière pour montrer une carte, et chaque carte n'arrive que
// si on la monte. Il faut à côté de celui-ci le dépôt open-pokko (ou POKKO_WEB=/chemin/vers/open-pokko/web), avec ses
// dépendances installées, et le dépôt mini-apps (ou POKKO_APPS), dont la démo montre le catalogue.
// POKKO_OUT=/un/dossier construit ailleurs, pour essayer sans toucher au site.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { build } from "esbuild";

const HERE = import.meta.dirname;
const SITE = path.join(HERE, "../public");
const OUT = path.resolve(process.env.POKKO_OUT ?? path.join(SITE, "demo"));
const APP = path.resolve(process.env.POKKO_WEB ?? path.join(HERE, "../../open-pokko/web"));
const APPS = path.resolve(process.env.POKKO_APPS ?? path.join(HERE, "../../mini-apps"), "apps");
const read = (file) => fs.readFileSync(file, "utf8");
const VERSION = JSON.parse(read(path.join(APP, "package.json"))).version;
const size = (n) => `${(n / 1024).toFixed(0)} Ko`;

// ── Ce qu'on change dans le code de l'app, le temps de la construction ──
// Un repère introuvable arrête tout : l'app a changé, ces quelques lignes doivent suivre.
const must = (text, part) => { if (!text.includes(part)) throw new Error(`L'app a changé, ce repère n'y est plus : ${part.slice(0, 90)}`); return text; };
const swap = (...pairs) => (text) => pairs.reduce((all, [from, to]) => must(all, from).replaceAll(from, to), text);
// Ce qui va de `from` (compris) à `to` (non compris, ou jusqu'à la fin).
const between = (text, from, to) => { const a = must(text, from).indexOf(from), b = to ? text.indexOf(to, a) : text.length; if (b < 0) must("", to); return [a, b]; };
const drop = (from, to) => (text) => { const [a, b] = between(text, from, to); return text.slice(0, a) + text.slice(b); };
const chain = (...steps) => (text) => steps.reduce((all, step) => step(all), text);

// Les adresses servies par l'app : ici, des fichiers du site, depuis l'endroit où est ce code (demo/).
const ROOT = "${new URL('../', import.meta.url).href}";
const SHARED = [
  [/agents\/weather-card\.tsx$/, swap(["`/weather/${", `\`${ROOT}assets/weather/\${`])],
  [/agents\/web-cards\.tsx$/, swap(["`/api/favicon?host=${encodeURIComponent(host)}`", `\`${ROOT}assets/sites/\${host}.png\``])],
  [/agents\/browser-view\.tsx$/, swap(["`/api/agents/${agent.id}/shots/${step.shot}`", `\`${ROOT}demo/screens/\${step.shot}.jpg\``])],
  [/agents\/file-(card|viewer)\.tsx$/, swap(["`/api/files/${file.id}`", `\`${ROOT}demo/files/\${file.id}\``])],
  // Les menus des cartes s'ouvrent dans leur bac isolé plutôt que dans la page (shell.ts).
  [/(ui\/menu|agents\/mention)\.tsx$/, swap(["document.body,", "((globalThis as any).pokkoPortal ?? document.body),"])],
];

// Les rares phrases que l'app n'a pas encore traduites : la démo, elle, parle anglais partout.
const FORGOTTEN = { "Rappel annulé": "Reminder canceled", Outils: "Tools", Reprendre: "Resume", jour: "day", jours: "days", "Ce .pokapp est trop gros : je ne l’ouvre pas.": "This .pokapp is too big: I won’t open it." };
const HOST = "https://pokko.example.com"; // l'adresse inventée de cette installation
const DEMO = [
  // Ses pages ne s'ajoutent pas à l'historique du visiteur.
  [/lib\/routes\.ts$/, swap(["window.location.hash = routeHash(next)", "window.location.replace(routeHash(next))"])],
  // Ce qu'il faudrait télécharger d'un vrai serveur : un mot, au lieu de quitter la page (demo.tsx).
  [/app\/pokko-app\.tsx$/, swap(["  const [restartSetup, setRestartSetup] = useState(false);\n  const toast = useToast();\n", "  const [restartSetup, setRestartSetup] = useState(false);\n  const toast = useToast();\n  (globalThis as any).pokkoOnly = () => toast(\"This is only a demo\", { tone: \"info\", detail: \"Install Open-Pokko to do this for real.\" });\n"])],
  [/agents\/agent-workspace\.tsx$/, swap(["window.location.assign(`/api/agents/${agent.id}/transcript`)", "(globalThis as any).pokkoOnly()"])],
  [/settings\/storage-panel\.tsx$/, swap(["window.location.assign(`/api/backups/${b.name}`)", "(globalThis as any).pokkoOnly()"])],
  // Les adresses à donner à d'autres : celle d'une installation, pas celle du site.
  [/settings\/phone-panel\.tsx$/, swap(['location.protocol === "https:" && location.hostname !== "localhost" ? location.origin : phone.address', "phone.address"])],
  [/app\/(hooks|workflows)\.tsx$/, swap(["${location.origin}/api/hook/", `${HOST}/api/hook/`])],
  [/settings\/account-panel\.tsx$/, (text) => text.replaceAll('"fr-FR"', '"en"')],
  // Les mini-apps : leurs captures et leur cage, à côté de la démo.
  [/app\/mini-app-shop\.tsx$/, swap(["`/api/mini-apps/shop/${app.id}/shot/${app.shots[n]}`", `\`${ROOT}demo/apps/\${app.id}-\${app.shots[n]}.webp\``])],
  [/agents\/cage\.tsx$/, swap(['"/mini-app.html"', `\`${ROOT}demo/mini-app.html\``])],
];

// Les cartes : seulement la partie utile de chaque grand fichier de l'app. Ce que plus rien n'utilise ne se charge pas.
const CARDS = [
  // Le dictionnaire anglais est déjà là quand la première carte se dessine.
  [/lib\/i18n\.ts$/, (text) => `import EN from "./i18n/en";\n${swap(["let dictionary = NONE", "let dictionary: Book = { texts: EN, server: {} }"], ['let current = "fr"', 'let current = "en"'])(text)}`],
  // Hors de l'écran, un Pok posé dans la page ne respire plus.
  [/lib\/gaze\.ts$/, (text) => `import { awake } from "@cards/seen";\n${swap(["for (const { svg, eyes, seed, breathe } of faces) {", "for (const { svg, eyes, seed, breathe } of faces) {\n    if (!awake(svg)) continue;"])(text)}`],
  // Un message de Pok, sans la conversation autour.
  [/agents\/agent-workspace\.tsx$/, chain(drop("function EmptyChat("), drop("// Les autres Poks disponibles, qu'on peut taguer", "export const EMPTY"), drop("// Applique un événement du serveur", "const meta = (m)"))],
  [/team\/friends\.tsx$/, chain(drop("function AddFriend("), drop("const friends = (action", "export function Problem"))],
  // Le schéma d'un workflow, sans son éditeur.
  [/app\/workflows\.tsx$/, (text) => `${drop("function ListRow(")(text)}\nexport { Flow };`],
  // Un duel de l'Arène, sans le choix des modèles ni le classement. Les flèches du clavier restent à la page.
  [/app\/arena\.tsx$/, (text) => {
    const [a, b] = between(text, "{duel && (\n", "\n              <section>\n                <div className=\"mb-3 flex items-baseline");
    const duel = drop("                  {canVote && <p className=", "                  {(duel.voted")(text.slice(a, b)).trim().slice("{duel && (".length, -2);
    return `${chain(drop("// `stamp` change quand", "function Panel("), drop("// Des questions pour démarrer", "// Les Poks qui répondent déjà"), drop("// Ce que fait l'Arène", "// Le gagnant devient"))(text)}
export function DuelView({ duel, sides, canVote, blind, revealed, agents, cast, onAssign }: any) { return (${duel}); }`;
  }],
];

// Le catalogue du Shop livré avec l'app, en anglais, fichiers ouverts.
function shopCatalog() {
  const { index, files } = JSON.parse(read(path.join(APP, "lib/server/shop-snapshot.json")));
  const DAYS = { semaine: [1, 2, 3, 4, 5], tous: [1, 2, 3, 4, 5, 6, 7], lundi: [1], mardi: [2], mercredi: [3], jeudi: [4], vendredi: [5], samedi: [6], dimanche: [7] };
  return index.poks.map(({ en, ...pok }) => {
    const entry = { ...pok, ...en };
    const { config, missions } = JSON.parse(gunzipSync(Buffer.from(files[entry.file], "base64")));
    const look = Object.fromEntries(["color", "shape", "eyes", "mouth", "pattern", "accessory", "banner"].map((k) => [k, config[k]]));
    return { entry, look, type: config.type, prompt: config.prompt, findings: [], blocked: false, missions: missions.map((m) => ({ title: m.title, task: m.task, schedule: { time: m.time, days: DAYS[m.days] ?? [1] } })) };
  });
}

// Les mini-apps du catalogue public : leur fiche ici, leur code et leurs données d'exemple dans un morceau à part.
const miniApps = fs.readdirSync(APPS).map((id) => {
  const file = (name) => read(path.join(APPS, id, name));
  const { version, author, category, en } = JSON.parse(file("app.json")), html = file("app.html"), { at, data } = JSON.parse(file("demo.json"));
  const [, color, shape] = /fill="(#\w{6})"\/><path[^>]* d="([^"]+)"/.exec(file("icon.svg"));
  return { card: { id, ...en, author, category, release: version, icon: `${color} ${shape}`, reviewed: false, shots: [0, 1], bytes: gzipSync(html).length }, code: { id, html, at: Date.parse(`${at}:00+01:00`), data } };
});
// Les dates des données d'exemple suivent le calendrier : l'heure reste, le jour avance.
const APPS_CODE = `const move = (v, by) => typeof v === "number" ? (v > 16e11 && v < 22e11 ? v + by : v) : Array.isArray(v) ? v.map((x) => move(x, by)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, move(x, by)])) : v;
export default ${JSON.stringify(miniApps.map((a) => a.code))}.map(({ at, data, ...app }) => ({ ...app, data: (now) => Object.fromEntries(Object.entries(move(data, Math.floor((now - at) / 864e5) * 864e5)).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)])) }));`;

// ── Une construction, en deux passes : la première dit quels fichiers servent, la seconde n'embarque que leurs mots et leurs styles ──
async function bundle(entry, { patches = [], alias = {}, finish = (css) => css }) {
  const used = new Map(); // les fichiers de l'app et d'ici, tels qu'ils partent
  let words = "", styles = "";
  const adapt = {
    name: "adapt",
    setup(b) {
      b.onResolve({ filter: /^virtual:/ }, ({ path: p }) => ({ path: p, namespace: "virtual" }));
      b.onLoad({ filter: /shop$/, namespace: "virtual" }, () => ({ contents: `import { scheduleOf } from "./when";\nexport default ${JSON.stringify(shopCatalog())}.map((p) => ({ ...p, missions: p.missions.map((m) => ({ ...m, when: scheduleOf(m.schedule) })) }));`, loader: "js", resolveDir: HERE }));
      b.onLoad({ filter: /apps$/, namespace: "virtual" }, () => ({ contents: `export const shelf = ${JSON.stringify(miniApps.map((a) => a.card))};`, loader: "js" }));
      b.onLoad({ filter: /apps-code$/, namespace: "virtual" }, () => ({ contents: APPS_CODE, loader: "js" }));
      b.onLoad({ filter: /styles$/, namespace: "virtual" }, () => ({ contents: `export default ${JSON.stringify(styles)}`, loader: "js" }));
      // Les images importées : celles que le site a déjà, sinon une copie à côté de la démo.
      b.onLoad({ filter: /\.(png|svg|jpe?g|webp)$/ }, ({ path: p }) => {
        const name = path.basename(p), ours = path.join(SITE, "assets/logos", name);
        const known = fs.existsSync(ours) && fs.readFileSync(ours).equals(fs.readFileSync(p));
        if (!known) logos.set(name, p);
        return { contents: `export default { src: new URL("../${known ? "assets/logos" : "demo/logos"}/${name}", import.meta.url).href }`, loader: "js" };
      });
      // Les cartes posent leurs infobulles et leurs menus dans leur bac isolé plutôt que dans la page.
      b.onLoad({ filter: /react-portal\/dist\/index\.mjs$/ }, ({ path: p }) => ({ loader: "js", contents: swap(["globalThis?.document?.body", "(globalThis.pokkoPortal ?? globalThis.document?.body)"])(read(p)) }));
      // Du dictionnaire, seulement les phrases utiles ; celles du serveur n'arrivent jamais ici.
      b.onLoad({ filter: /lib\/i18n\/en(-server)?\.ts$/ }, async ({ path: p }) => {
        if (p.endsWith("en-server.ts")) return { contents: "export default {}" };
        const all = { ...FORGOTTEN, ...(await import(pathToFileURL(p).href)).default };
        // Une phrase sur les abonnements d'un fournisseur, qui ferait croire à une autre licence que la nôtre.
        for (const k in all) all[k] = all[k].replace("OpenAI’s official sign-in for open source apps", "OpenAI’s own sign-in");
        return { contents: `export default ${JSON.stringify(Object.fromEntries(Object.entries(all).filter(([k]) => words.includes(JSON.stringify(k).slice(1, -1)) || words.includes(k))))}` };
      });
      b.onLoad({ filter: /\.tsx?$/ }, ({ path: p }) => {
        if (p.includes("node_modules")) return;
        const contents = [...SHARED, ...patches].reduce((text, [which, change]) => (which.test(p) ? change(text) : text), read(p));
        used.set(p, contents);
        return { contents, loader: p.endsWith("x") ? "tsx" : "ts" };
      });
    },
  };
  const make = (more) => build({
    ...entry, outdir: OUT, chunkNames: "chunk-[hash]", splitting: true, bundle: true, format: "esm", target: "es2022", jsx: "automatic", minify: true, metafile: true, write: false,
    absWorkingDir: HERE, alias: { "@cards": HERE, ...alias, "@": APP }, nodePaths: [path.join(APP, "node_modules")], plugins: [adapt],
    define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_COMMIT": JSON.stringify(VERSION) }, legalComments: "eof", logLevel: "warning", ...more,
  });
  await make({});
  const sources = [...used];
  words = sources.map(([, text]) => text).join("\n");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pokko-cards-"));
  try {
    sources.forEach(([, text], i) => fs.writeFileSync(path.join(tmp, `${i}.tsx`), text));
    const globals = read(path.join(APP, "app/globals.css"))
      .replace('@import "tailwindcss";', `@import "${APP}/node_modules/tailwindcss/index.css" source(none);\n`)
      .replace('@import "tw-animate-css";', `@import "${APP}/node_modules/tw-animate-css/dist/tw-animate.css";\n@source "${tmp}/*.tsx";\n`);
    fs.writeFileSync(path.join(tmp, "in.css"), globals);
    execFileSync(process.execPath, [path.join(HERE, "node_modules/@tailwindcss/cli/dist/index.mjs"), "--minify", "-i", path.join(tmp, "in.css"), "-o", path.join(tmp, "out.css")], { stdio: ["ignore", "ignore", "pipe"] });
    styles = finish(read(path.join(tmp, "out.css")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const { outputFiles, metafile } = await make({});
  return { files: outputFiles, styles, metafile, count: sources.length };
}

// Les cartes vivent dans un bac isolé (shell.ts) : la racine y est `.pokko`, et la place qu'a la carte compte, pas la
// largeur de la fenêtre. Une carte de 320 px prend donc son allure de téléphone même au milieu d'un grand écran.
const inBox = (css) => css.replace(/(?<![\w.\-#])(:root|:host|html|body)(?=[\s,{:.\[])/g, ".pokko")
  .replace(/@media not all and (\((?:min|max)-width:[^)]+\))/g, "@container card not $1").replace(/@media (\((?:min|max)-width:[^)]+\))(?=\{)/g, "@container card $1");

const logos = new Map();
const cards = await bundle({ entryPoints: { cards: path.join(HERE, "entry.tsx") } }, { patches: CARDS, alias: { "@/lib/client": path.join(HERE, "client.ts") }, finish: inBox });
const app = await bundle({ entryPoints: { app: path.join(HERE, "demo.tsx") } }, { patches: DEMO });

const BANNER = "Generated by cards/build.mjs from Open-Pokko's own code. Do not edit by hand.";
fs.mkdirSync(path.join(OUT, "logos"), { recursive: true });
const keep = new Set(["app.css"]);
for (const f of [...app.files, ...cards.files]) { keep.add(path.basename(f.path)); fs.writeFileSync(f.path, `// ${BANNER}\n${f.text}`); }
fs.writeFileSync(path.join(OUT, "app.css"), `/* ${BANNER} */\n${app.styles}`);
for (const [name, from] of logos) fs.copyFileSync(from, path.join(OUT, "logos", name));
// La cage des mini-apps, sans son essai des murs : il laisse une erreur dans la console du visiteur. Ici les murs sont dans la
// page elle-même (sa balise Content-Security-Policy), et elle n'ouvre que les apps du catalogue.
fs.writeFileSync(path.join(OUT, "mini-app.html"), drop("  // Les murs sont-ils là", "  const { apply, ownKeys")(read(path.join(APP, "public/mini-app.html"))));
const sharp = createRequire(path.join(APP, "package.json"))("sharp"), shots = new Set();
fs.mkdirSync(path.join(OUT, "apps"), { recursive: true });
await Promise.all(miniApps.flatMap(({ card: { id } }) => ["light", "dark"].map((look, n) => {
  shots.add(`${id}-${n}.webp`);
  return sharp(path.join(APPS, id, `${look}.png`)).resize(480).webp({ quality: 78 }).toFile(path.join(OUT, "apps", `${id}-${n}.webp`));
})));
// L'ancien ne part qu'une fois le nouveau en place : la page ne se retrouve jamais sans.
for (const old of fs.readdirSync(OUT)) if (/\.(js|css)$/.test(old) && !keep.has(old)) fs.rmSync(path.join(OUT, old));
for (const [dir, kept] of [["logos", logos], ["apps", shots]]) for (const old of fs.readdirSync(path.join(OUT, dir))) if (!kept.has(old)) fs.rmSync(path.join(OUT, dir, old));

// ── Le poids, compressé, de ce que chaque carte ajoute à la page ──
const weigh = ({ files, metafile }) => {
  const kb = Object.fromEntries(files.map((f) => [path.basename(f.path), gzipSync(f.contents, { level: 9 }).length]));
  const outs = Object.fromEntries(Object.entries(metafile.outputs).map(([o, info]) => [path.basename(o), info]));
  const all = (o, seen = new Set()) => { if (!seen.has(o)) { seen.add(o); for (const i of outs[o].imports) if (i.kind === "import-statement" && !i.external) all(path.basename(i.path), seen); } return seen; };
  return { outs, all, sum: (set) => [...set].reduce((n, o) => n + (kb[o] ?? 0), 0) };
};
const c = weigh(cards), shell = c.all("cards.js");
console.log(`Cartes : ${size(c.sum(shell))} pour commencer (gzip), ${cards.count} fichiers de l'app, ${size(c.sum(Object.keys(c.outs)))} si tout est monté`);
if (process.argv.includes("--weigh")) {
  for (const { path: part, kind } of c.outs["cards.js"].imports.filter((i) => i.kind === "dynamic-import")) {
    const mine = c.all(path.basename(part));
    console.log(`  ${(c.outs[path.basename(part)].entryPoint ?? kind).replace(/^.*?(components|cards)\//, "").padEnd(40)} seule ${size(c.sum(new Set([...shell, ...mine]))).padStart(7)}, en plus ${size(c.sum([...mine].filter((o) => !shell.has(o)))).padStart(7)}`);
  }
}
const a = weigh(app);
console.log(`Démo : ${size(a.sum(a.all("app.js")))} pour commencer (gzip), ${size(a.sum(Object.keys(a.outs)))} avec toutes ses pages, CSS ${size(gzipSync(app.styles).length)}, ${app.count} fichiers de l'app`);
if (process.env.POKKO_META) fs.writeFileSync(process.env.POKKO_META, JSON.stringify({ cards: cards.metafile, app: app.metafile }));

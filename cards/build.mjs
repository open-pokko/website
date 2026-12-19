// Construit dans public/demo/, à partir du code d'Open-Pokko, ce que le site montre de l'app :
//   app.js     l'app entière, avec un faux serveur, dans le cadre du haut de la page (demo.tsx)
//   cards.js   les vraies cartes et les vrais réglages, posés dans la page (entry.tsx)
//   app.css    le style de l'app, pour les deux. Les morceaux communs (chunk-*) ne se chargent qu'une fois.
// Il faut le dépôt open-pokko à côté de celui-ci (ou POKKO_WEB=/chemin/vers/open-pokko/web), avec ses dépendances installées.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";

const HERE = import.meta.dirname;
const SITE = path.join(HERE, "../public");
const APP = path.resolve(process.env.POKKO_WEB ?? path.join(HERE, "../../open-pokko/web"));
const read = (file) => fs.readFileSync(file, "utf8");
const size = (n) => `${(n / 1024).toFixed(0)} Ko`;

// Les adresses servies par l'app : ici, des fichiers du site.
const FILES = [
  ["`/weather/${", "`assets/weather/${"],
  ["`/api/favicon?host=${encodeURIComponent(host)}`", "`assets/sites/${host}.png`"],
  ["`/api/agents/${agent.id}/shots/${step.shot}`", "`demo/screens/${step.shot}.jpg`"],
  ["`/api/files/${file.id}`", "`demo/files/${file.id}`"],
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

let sources = [];
const adapt = {
    name: "adapt",
    setup(b) {
      b.onResolve({ filter: /^virtual:/ }, ({ path: p }) => ({ path: p, namespace: "virtual" }));
      b.onLoad({ filter: /shop$/, namespace: "virtual" }, () => ({ contents: `import { scheduleOf } from "./when";\nexport default ${JSON.stringify(shopCatalog())}.map((p) => ({ ...p, missions: p.missions.map((m) => ({ ...m, when: scheduleOf(m.schedule) })) }));`, loader: "js", resolveDir: HERE }));
      // Les images importées : celles que le site a déjà, sinon une copie à côté de la démo.
      b.onLoad({ filter: /\.(png|svg|jpe?g|webp)$/ }, ({ path: p }) => {
        const name = path.basename(p), ours = path.join(SITE, "assets/logos", name);
        const known = fs.existsSync(ours) && fs.readFileSync(ours).equals(fs.readFileSync(p));
        if (!known) { fs.mkdirSync(path.join(SITE, "demo/logos"), { recursive: true }); fs.copyFileSync(p, path.join(SITE, "demo/logos", name)); }
        return { contents: `export default { src: "${known ? "assets/logos" : "demo/logos"}/${name}" }`, loader: "js" };
      });
      b.onLoad({ filter: /components\/agents\/[\w-]+\.tsx$/ }, ({ path: p }) => ({ loader: "tsx", contents: FILES.reduce((text, [from, to]) => text.replaceAll(from, to), read(p)) }));
      // Les pages de la démo ne s'ajoutent pas à l'historique du visiteur.
      b.onLoad({ filter: /lib\/routes\.ts$/ }, ({ path: p }) => ({ loader: "ts", contents: read(p).replace("window.location.hash = routeHash(next)", "window.location.replace(routeHash(next))") }));
      // Les cartes posent leurs infobulles et leurs menus dans leur bac isolé plutôt que dans la page.
      b.onLoad({ filter: /react-portal\/dist\/index\.mjs$/ }, ({ path: p }) => ({ loader: "js", contents: read(p).replace("globalThis?.document?.body", "(globalThis.pokkoPortal ?? globalThis.document?.body)") }));
      b.onLoad({ filter: /components\/ui\/(menu|modal)\.tsx$/ }, ({ path: p }) => ({ loader: "tsx", contents: read(p).replace("document.body,", "((globalThis as any).pokkoPortal ?? document.body),") }));
      // Du dictionnaire, seulement les phrases utiles ; celles du serveur n'arrivent jamais ici.
      b.onLoad({ filter: /lib\/i18n\/en(-server)?\.ts$/ }, async ({ path: p }) => {
        if (p.endsWith("en-server.ts")) return { contents: "export default {}" };
        const all = (await import(pathToFileURL(p).href)).default;
        const text = sources.map(read).join("\n");
        return { contents: `export default ${JSON.stringify(Object.fromEntries(Object.entries(all).filter(([k]) => text.includes(JSON.stringify(k).slice(1, -1)) || text.includes(k))))}` };
      });
    },
  };
const DEMO = path.join(SITE, "demo");
const options = {
  entryPoints: { app: path.join(HERE, "demo.tsx"), cards: path.join(HERE, "entry.tsx") }, outdir: DEMO, chunkNames: "chunk-[hash]", splitting: true,
  bundle: true, format: "esm", target: "es2022", jsx: "automatic", minify: true, metafile: true, write: false,
  absWorkingDir: HERE, alias: { "@": APP }, nodePaths: [path.join(APP, "node_modules")], plugins: [adapt],
  define: { "process.env.NODE_ENV": '"production"' }, legalComments: "eof", logLevel: "warning",
};
fs.rmSync(path.join(DEMO, "logos"), { recursive: true, force: true });

// Les fichiers de l'app vraiment utilisés : Tailwind et le dictionnaire s'y limitent.
const first = await build(options);
sources = Object.keys(first.metafile.inputs).map((f) => path.resolve(HERE, f.replace(/^\w+:/, ""))).filter((f) => /\.tsx?$/.test(f) && !f.includes("node_modules") && !f.includes("/i18n/") && fs.existsSync(f));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pokko-cards-"));
let styles;
try {
  const globals = read(path.join(APP, "app/globals.css"))
    .replace('@import "tailwindcss";', `@import "${APP}/node_modules/tailwindcss/index.css" source(none);\n`)
    .replace('@import "tw-animate-css";', `@import "${APP}/node_modules/tw-animate-css/dist/tw-animate.css";\n${sources.map((s) => `@source "${s}";`).join("\n")}\n`);
  fs.writeFileSync(path.join(tmp, "in.css"), globals);
  execFileSync(process.execPath, [path.join(HERE, "node_modules/@tailwindcss/cli/dist/index.mjs"), "--minify", "-i", path.join(tmp, "in.css"), "-o", path.join(tmp, "out.css")], { stdio: ["ignore", "ignore", "pipe"] });
  styles = read(path.join(tmp, "out.css"));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

const { outputFiles } = await build(options);
const BANNER = "Generated by cards/build.mjs from Open-Pokko's own code. Do not edit by hand.";
for (const old of fs.readdirSync(DEMO)) if (/\.(js|css)$/.test(old)) fs.rmSync(path.join(DEMO, old));
for (const f of outputFiles) fs.writeFileSync(f.path, `// ${BANNER}\n${f.text}`);
fs.writeFileSync(path.join(DEMO, "app.css"), `/* ${BANNER} */\n${styles}`);
console.log(`${size(outputFiles.reduce((n, f) => n + f.contents.length, 0))} en ${outputFiles.length} fichiers, CSS ${size(styles.length)}, ${sources.length} fichiers de l'app`);

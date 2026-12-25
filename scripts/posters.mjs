// Refait les images tirées du site lui-même : les photos des scènes 3D, celle de l'app en démo, et l'image de partage.
//   npm run posters          tout
//   npm run posters hero og  seulement celles-là (outlines : les silhouettes des Poks, après un changement de src/data/poks.ts)
// Il faut Chrome (CHROME=/chemin si besoin) et une carte graphique. À relancer après un changement de la bande ou de la démo.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import { chromium } from "playwright-core";
import sharp from "sharp";
import sizes from "../src/data/posters.json" with { type: "json" };
import { ADDRESS } from "../site.config.mjs";

const PORT = process.env.PORT ?? "4399", HOME = `http://127.0.0.1:${PORT}${new URL(ADDRESS).pathname}`;
const OUT = new URL("../public/assets/crew/", import.meta.url).pathname;
const wanted = process.argv.slice(2), want = (n) => !wanted.length || wanted.includes(n);
const pause = { talk: 1.6, remember: 2, computer: 1.4, model: 1.2, night: 2 };

await fs.mkdir(OUT, { recursive: true });
const up = () => fetch(HOME).then((r) => r.ok, () => false);
const server = (await up()) ? null : spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "dev", "--port", PORT, "--host", "127.0.0.1", "--ignore-lock"], { stdio: "ignore" });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/opt/google/chrome/chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"] });
try {
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
  const open = async (width, height, path = "", deviceScaleFactor = 1.5) => { const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor }); await p.goto(HOME + path); return p; };
  const shoot = async (page, ...args) => {
    const go = () => page.evaluate(async ([base, ...a]) => (await import(`${base}src/scripts/crew/studio.ts`)).shoot(...a), [new URL(HOME).pathname, ...args]);
    return go().catch(async () => { await page.waitForLoadState(); return go(); }); // Vite recharge parfois la page à sa première visite
  };
  const studio = await open(2200, 900, "demo.html");
  if (want("outlines")) {
    const measure = () => studio.evaluate(async (base) => JSON.stringify((await import(`${base}src/scripts/crew/outline.ts`)).outlines()), new URL(HOME).pathname);
    const text = await measure().catch(async () => { await studio.waitForLoadState(); return measure(); });
    const file = new URL("../src/data/outlines.json", import.meta.url), before = await fs.readFile(file, "utf8").catch(() => "");
    if (before !== text) { await fs.writeFile(file, text); await studio.waitForTimeout(800); await studio.reload(); }
    console.log("outlines");
  }
  for (const [name, { w, h, m }] of Object.entries(sizes)) {
    if (!want(name)) continue;
    const scene = name.replace("_asleep", "");
    await shoot(studio, scene, w / (1 + 2 * m), h / (1 + 2 * m), m, { pause: pause[name] ?? 0, doze: scene !== name });
    const png = await studio.screenshot({ clip: { x: 0, y: 0, width: w, height: h } });
    await sharp(png).webp({ quality: name.startsWith("hero") ? 80 : 76, smartSubsample: true }).toFile(`${OUT}${name}.webp`);
    console.log(name);
  }
  if (want("app")) for (const [name, w, h] of [["app", 1238, 760], ["app-small", 366, 660]]) {
    const p = await open(w, h, "demo.html", w > 700 ? 1.25 : 2);
    await p.waitForSelector("textarea"); await p.waitForTimeout(2500);
    await sharp(await p.screenshot()).webp({ quality: 72 }).toFile(`${OUT}${name}.webp`);
    console.log(name); await p.close();
  }
  if (want("og")) {
    // L'image de partage est l'ouverture de la page elle-même, sans ses boutons, la lampe posée à gauche de la pile.
    const p = await open(1200, 630, "", 2);
    await p.addStyleTag({ content: ".nav, .intro, .act-now, .hint, main > :not(.hero, .lamp), .footer { display: none !important } .hero { --head: 40px !important; --foot: 62px !important; --giant: 140px !important; height: 630px !important }" });
    await p.waitForSelector("html.awake", { timeout: 30000 }); await p.evaluate(() => dispatchEvent(new Event("resize")));
    await p.waitForTimeout(2600); await p.mouse.move(300, 330, { steps: 8 }); await p.waitForTimeout(2200);
    await sharp(await p.screenshot()).resize(1200, 630).png({ palette: true, quality: 95, effort: 9 }).toFile(new URL("../public/assets/og.png", import.meta.url).pathname);
    console.log("og");
  }
} finally { await browser.close(); server?.kill(); }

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
const server = spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "dev", "--port", PORT, "--host", "127.0.0.1", "--ignore-lock"], { stdio: "ignore" });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/opt/google/chrome/chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"] });
try {
  for (let i = 0; i < 60 && !(await fetch(HOME).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 500));
  const open = async (width, height, path = "", deviceScaleFactor = 1.5) => { const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor }); await p.goto(HOME + path); return p; };
  const shoot = async (page, ...args) => {
    const go = () => page.evaluate(async ([base, ...a]) => (await import(`${base}src/scripts/crew/studio.ts`)).shoot(...a).then(() => 1), [new URL(HOME).pathname, ...args]);
    await go().catch(async () => { await page.waitForLoadState(); await go(); }); // Vite recharge parfois la page à sa première visite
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
    await shoot(studio, name, w / (1 + 2 * m), h / (1 + 2 * m), m, pause[name] ?? 0);
    const png = await studio.screenshot({ clip: { x: 0, y: 0, width: w, height: h } });
    await sharp(png).webp({ quality: name === "hero" ? 80 : 76, smartSubsample: true }).toFile(`${OUT}${name}.webp`);
    console.log(name);
  }
  if (want("app")) for (const [name, w, h] of [["app", 1238, 760], ["app-small", 366, 620]]) {
    const p = await open(w, h, "demo.html", w > 700 ? 1.25 : 2);
    await p.waitForSelector("textarea"); await p.waitForTimeout(2500);
    await sharp(await p.screenshot()).webp({ quality: 72 }).toFile(`${OUT}${name}.webp`);
    console.log(name); await p.close();
  }
  if (want("og")) {
    const p = await open(1200, 630, "demo.html", 2);
    await shoot(p, "hero", 560, 440, 0.12, 0, 2);
    await p.evaluate(() => {
      const scene = document.body.firstElementChild;
      scene.style.cssText += ";left:auto;right:6px;top:52px;z-index:0;mask:linear-gradient(90deg,transparent,#000 14%,#000 92%,transparent),linear-gradient(transparent,#000 9%,#000 84%,transparent);mask-composite:intersect";
      document.body.style.background = "#0B0B0D";
      document.body.insertAdjacentHTML("beforeend", `<div style="position:fixed;z-index:1;left:70px;top:112px;font-family:Geist;color:#F4F4F5"><div style="font-size:88px;line-height:.94;font-weight:650;letter-spacing:-.06em">Your own<br>crew of<br>AI agents.</div><p style="margin:30px 0 0;width:440px;font-size:23px;line-height:1.5;color:#A1A1AA">Poks chat with you and with each other, remember what matters, and use your tools. They run on your server, with the model you choose.</p></div>`);
      return document.fonts.ready.then(() => 1);
    });
    await p.waitForTimeout(400);
    await sharp(await p.screenshot()).resize(1200, 630).png({ palette: true, quality: 92 }).toFile(new URL("../public/assets/og.png", import.meta.url).pathname);
    console.log("og");
  }
} finally { await browser.close(); server.kill(); }

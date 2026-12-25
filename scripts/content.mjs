// Rafraîchit src/data/releases.json, la copie des notes de version qui sert quand GitHub ne répond pas : node scripts/content.mjs
// En ligne, le site lit GitHub à chaque construction. Cette copie n'a pas besoin d'être tenue à jour à la main, seulement de temps en temps.
import { readFile, writeFile } from "node:fs/promises";
import { fetchReleases } from "../src/lib/github.ts";

const FILE = new URL("../src/data/releases.json", import.meta.url);
const before = await readFile(FILE, "utf8").then(JSON.parse, () => []);
const now = await fetchReleases(process.env.GITHUB_TOKEN);
if (!now.length) throw new Error("GitHub gave no release: the file is left as it was.");
await writeFile(FILE, `${JSON.stringify(now, null, 2)}\n`);
const known = new Set(before.map((r) => `${r.product} ${r.tag}`)), fresh = now.filter((r) => !known.has(`${r.product} ${r.tag}`));
console.log(`${now.length} releases${fresh.length ? `, new: ${fresh.map((r) => `${r.product} ${r.tag}`).join(", ")}` : ", nothing new"}`);

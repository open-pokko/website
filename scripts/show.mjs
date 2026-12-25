// Montre le site construit (dist/) comme en ligne, sous la même adresse de base : npm run show
// Les mini-apps viennent du vrai catalogue public, relayé ici : leur cage ne répond qu'à une page de la même origine.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { ADDRESS } from "../site.config.mjs";

const PORT = Number(process.env.PORT ?? 4321), DIST = path.resolve(import.meta.dirname, "..", process.env.DIST ?? "dist");
const { pathname: BASE } = new URL(ADDRESS), SHELF = new URL("../mini-apps/", ADDRESS);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain", ".pdf": "application/pdf" };

const send = async (res, file, status = 200) => {
  res.writeHead(status, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  createReadStream(file).on("error", () => res.destroy()).pipe(res); // un fichier effacé par une nouvelle construction n'arrête rien
};
http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  try {
    if (pathname.startsWith(SHELF.pathname) && SHELF.pathname !== BASE) {
      const there = await fetch(new URL(pathname.slice(SHELF.pathname.length), SHELF));
      res.writeHead(there.status, { "content-type": there.headers.get("content-type") ?? "application/octet-stream" });
      return res.end(Buffer.from(await there.arrayBuffer()));
    }
    if (!pathname.startsWith(BASE)) { res.writeHead(302, { location: BASE }); return res.end(); }
    let file = path.resolve(DIST, decodeURIComponent(pathname.slice(BASE.length)) || ".");
    if (file !== DIST && !file.startsWith(DIST + path.sep)) throw new Error("outside");
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    await stat(file);
    await send(res, file);
  } catch { await send(res, path.join(DIST, "404.html"), 404); }
}).listen(PORT, "127.0.0.1", () => console.log(`http://127.0.0.1:${PORT}${BASE}`));

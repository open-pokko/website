// Les versions publiées, lues sur l'API publique de GitHub. Sert à la construction du site et à scripts/content.mjs :
// rien de propre à Astro ici, Node doit pouvoir lire ce fichier tel quel.
const PRODUCTS = ["open-pokko", "nest"] as const;
export type Product = (typeof PRODUCTS)[number];
export interface Release { product: Product; tag: string; name: string; date: string; url: string; early: boolean; body: string }

type Raw = { tag_name: string; name: string | null; published_at: string; html_url: string; draft: boolean; prerelease: boolean; body: string | null };

/** Toutes les versions, la plus récente d'abord. Échoue si GitHub ne répond pas. */
export async function fetchReleases(token = ""): Promise<Release[]> {
  const all = await Promise.all(PRODUCTS.map(async (product) => {
    const found: Release[] = [];
    for (let page = 1; ; page++) {
      const answer = await fetch(`https://api.github.com/repos/open-pokko/${product}/releases?per_page=100&page=${page}`, {
        headers: { accept: "application/vnd.github+json", "user-agent": "open-pokko-website", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        signal: AbortSignal.timeout(15_000),
      });
      if (!answer.ok) throw new Error(`GitHub answered ${answer.status} for the releases of ${product}`);
      const list = (await answer.json()) as Raw[];
      for (const r of list) if (!r.draft) found.push({ product, tag: r.tag_name, name: r.name || r.tag_name, date: r.published_at, url: r.html_url, early: r.prerelease, body: (r.body ?? "").replace(/\r\n/g, "\n").trim() });
      if (list.length < 100) return found;
    }
  }));
  return all.flat().sort((a, b) => b.date.localeCompare(a.date));
}

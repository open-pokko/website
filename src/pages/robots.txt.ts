import type { APIRoute } from "astro";
// Lu seulement à la racine d'un domaine : utile le jour où le site en aura un.
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\nDisallow: ${import.meta.env.BASE_URL}demo.html\n\nSitemap: ${new URL(`${import.meta.env.BASE_URL}sitemap-index.xml`, site)}\n`);

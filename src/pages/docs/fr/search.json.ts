import type { APIRoute } from "astro";
import { index } from "../../../lib/shelfmark";
export const GET: APIRoute = () => index("fr");

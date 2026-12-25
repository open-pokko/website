// Ce que les cartes demandent à « leur serveur » : ici, une réponse écrite par la carte elle-même. Rien ne sort de la page.
type Answer = (body: any, query: URLSearchParams) => unknown;
const answers = new Map<string, Answer>();

// La carte dit ce qu'elle répond à une adresse. Rend de quoi l'oublier.
export function answer(path: string, how: Answer) {
  answers.set(path, how);
  return () => void answers.delete(path);
}

export async function api(address: string, _method = "GET", body?: any): Promise<any> {
  const [path, query] = address.split("?"), how = answers.get(path);
  if (!how) throw new Error("This is only a demo. Install Open-Pokko to do this for real.");
  // Le temps d'une vraie réponse, pour qu'on voie le bouton travailler.
  await new Promise((r) => setTimeout(r, 420));
  return how(body, new URLSearchParams(query));
}

// Langue : l'anglais est dans la page, le français ici. Choix gardé, sinon celui du navigateur.
const FR = {
  skip: "Aller au contenu",
  "nav.features": "Ce qu’ils font",
  "nav.family": "La famille",
  "nav.start": "Commencer",
  "nav.docs": "Docs",
  "hero.title": "Une petite bande d’agents IA,<br>sur ton propre serveur.",
  "hero.lede": "Les Poks discutent, se souviennent, utilisent tes outils et demandent avant d’agir. Chacun a un nom, une tête et un métier. Libre et gratuit.",
  "hero.start": "Commencer",
  "hero.github": "Voir sur GitHub",
  "hero.meta": "MIT · Auto-hébergé · Tout modèle compatible OpenAI · Français et anglais",
  "app.aria": "Aperçu d’Open-Pokko : la bande à gauche, une discussion au centre",
  "app.search": "Rechercher",
  "app.pip": "3 vols à moins de 120 € trouvés",
  "app.mochi": "Recherche en cours…",
  "app.zuzu": "Rappel prévu à 9 h",
  "app.bip": "Le serveur va bien",
  "app.crew": "La bande",
  "app.vote": "Vote : Lisbonne gagne 3–1",
  "app.role": "Assistant",
  "app.ask": "Trouve-moi un week-end pas cher à Lisbonne en mars, et demande à Mochi quel temps il fera.",
  "app.t1": "Recherche web",
  "app.t1r": "12 résultats",
  "app.t2": "Demander à un Pok",
  "app.t3": "Ouvrir une page",
  "app.answer": "Trois vols à moins de 120 € du 14 au 16 mars. <span class=\"mention\"><img src=\"assets/pok/mochi.svg\" alt=\"\">Mochi</span> annonce 18 °C et du soleil. Je te mets un rappel pour réserver vendredi ?",
  "app.approve": "Créer un rappel",
  "app.approvewhen": "Vendredi · 9 h · « Réserver les vols pour Lisbonne »",
  "app.allow": "Autoriser",
  "app.deny": "Refuser",
  "app.write": "Écrire à Pip…",
  "features.kicker": "Ce qu’un Pok sait faire",
  "features.title": "Des coéquipiers, pas des fenêtres de chat.",
  "f1.t": "Un seul champ pour tous",
  "f1.p": "Écris ce qu’il te faut. Le Pok que tu nommes répond, sinon celui dont c’est le métier.",
  "f2.t": "Ils se parlent",
  "f2.p": "Ils se consultent, débattent, votent, se réunissent chaque jour, ou partagent un groupe avec toi.",
  "f3.t": "Ils se souviennent",
  "f3.p": "Notes, rappels et documents d’une conversation à l’autre. Les réponses citent la page.",
  "f4.t": "Un ordinateur à eux",
  "f4.p": "Un bureau virtuel sur ton serveur : un vrai navigateur, un terminal, Thunderbird. Regarde-les en direct, reprends la main quand tu veux.",
  "f5.t": "Branchés sur tes outils",
  "f5.p": "60 services, la plupart avec un simple « Se connecter » : Notion, GitHub, Google Agenda, Home Assistant… ou n’importe quel serveur MCP.",
  "f6.t": "Ils demandent d’abord",
  "f6.p": "Envoyer, acheter, se connecter ou lancer une commande attend ton accord. Les mots de passe n’arrivent jamais au modèle.",
  "f7.t": "Ils travaillent à heure fixe",
  "f7.p": "Brief du matin, veille, surveillance de pages, bilan de la semaine. Une notification sur ton téléphone quand ça compte.",
  "f8.t": "N’importe quel modèle, jamais bloqués",
  "f8.p": "Tout fournisseur compatible OpenAI, local ou en ligne. Ajoutes-en un second : il finit la réponse si le premier tombe.",
  "f9.t": "Tes données restent chez toi",
  "f9.p": "Tout tient dans un fichier SQLite sur ta machine, avec une sauvegarde quotidienne. Les clés d’API sont chiffrées.",
  "shots.kicker": "À l’intérieur",
  "shots.title": "Calme autour, vivant au centre.",
  "shots.chat": "Une discussion où les Poks échangent, à côté du carnet de ce que ce Pok sait",
  "shots.hatch": "Faire éclore un Pok : choisir un rôle, lui donner un nom",
  "shots.agenda": "L’agenda, avec les rappels et la réunion quotidienne de la bande",
  "shots.hatchc": "Fais-en éclore un nouveau : un rôle, un nom, une tête.",
  "shots.agendac": "Un seul agenda : rappels et réunions quotidiennes, il suffit de le dire à un Pok.",
  "family.kicker": "La famille",
  "family.title": "Des petites briques, chacune son métier.",
  r1: "L’app : ta bande, sa mémoire, ses outils.",
  r2: "Un ordinateur à eux, dans un conteneur.",
  r3: "L’app de bureau qui les laisse travailler sur ton ordinateur, dans tes limites.",
  r4: "Une voix et des oreilles, sur ta propre machine.",
  r5: "Une mémoire partagée, en notes Markdown reliées.",
  r6: "Des Poks faits par la communauté, vérifiés avant d’emménager.",
  "start.kicker": "Commencer",
  "start.title": "Prêt en une minute.",
  "start.p": "Avec Docker, sur n’importe quelle machine. Ouvre http://localhost:3000 : le premier compte devient administrateur, puis une courte configuration te guide pour le fournisseur IA et ton premier Pok.",
  "start.copy": "Copier",
  "start.copied": "Copié",
  "start.more": "Autres façons d’installer →",
  "footer.mit": "Licence MIT · fait par ses contributeurs",
  "footer.discuss": "Discussions",
  "footer.contrib": "Contribuer",
};

const EN = {};
const nodes = [...document.querySelectorAll("[data-i18n]")];
for (const node of nodes) EN[node.dataset.i18n] = node.innerHTML;
for (const node of document.querySelectorAll("[data-i18n-alt]")) EN[node.dataset.i18nAlt] = node.alt;
for (const node of document.querySelectorAll("[data-i18n-aria]")) EN[node.dataset.i18nAria] = node.getAttribute("aria-label");
EN["start.copied"] = "Copied";

let lang = "en";
function apply(next) {
  lang = next;
  const words = next === "fr" ? FR : EN;
  document.documentElement.lang = next;
  for (const node of nodes) if (words[node.dataset.i18n]) node.innerHTML = words[node.dataset.i18n];
  for (const node of document.querySelectorAll("[data-i18n-alt]")) node.alt = words[node.dataset.i18nAlt] ?? node.alt;
  for (const node of document.querySelectorAll("[data-i18n-aria]")) node.setAttribute("aria-label", words[node.dataset.i18nAria]);
}

const saved = localStorage.getItem("lang");
apply(saved ?? (navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en"));
document.querySelector(".lang").addEventListener("click", () => {
  apply(lang === "fr" ? "en" : "fr");
  localStorage.setItem("lang", lang);
});

const copy = document.querySelector(".copy");
copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText(document.querySelector(".code code").textContent);
  copy.textContent = (lang === "fr" ? FR : EN)["start.copied"];
  setTimeout(() => (copy.textContent = (lang === "fr" ? FR : EN)["start.copy"]), 1600);
});

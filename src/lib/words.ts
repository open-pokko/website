// Les mots de l'interface des guides, dans les deux langues.
import type { Lang } from "./guides";

const en = {
  suffix: "Open-Pokko docs", all: "All guides", guides: "Guides", toc: "On this page", search: "Search", searchLong: "Search the guides", skip: "Skip to content",
  other: "Français", otherLong: "Lire en français", edit: "Edit this page on GitHub", report: "Report a problem", top: "Back to top", prev: "Previous", next: "Next", pager: "Other guides", close: "Close",
  home: { title: "The Pok handbook", lede: (n: number) => `Install Open-Pokko, hatch your first Pok, then give it your tools. ${n} guides, from the first start to the inner workings.`, first: "Read these first", rest: "Every guide", description: "The guides of Open-Pokko: install it on your server, make your first Pok, and give it tools, a computer and a way to reach you." },
  steps: [
    { slug: "installation", pok: "pip", title: "Install it", text: "With Docker. The first start takes a few minutes, then the first account becomes the admin." },
    { slug: "agents", pok: "nori", title: "Shape your first Pok", text: "Pick its soul and its look, plug in an AI provider, and see what it can do on its own." },
    { slug: "phone", pok: "kumo", title: "Take it with you", text: "Scan a code to put it on your phone. It notifies you even when the app is closed." },
  ],
  help: { title: "Still stuck?", text: "Ask in the discussions or on Discord, in English or in French.", ask: "Ask a question", chat: "Join the Discord", news: "See what’s new" },
  find: { placeholder: "What are you looking for?", label: "Search the guides", start: "Good places to start", none: "Nothing about", hint: "Try another word, or a shorter one.", wait: "Fetching the guides…", broken: "The guides didn’t load. Check your connection and try again.", count: (n: number) => (n === 1 ? "1 result" : `${n} results`), move: "to move", open: "to open", results: "Results" },
};
const fr: typeof en = {
  suffix: "Documentation d’Open-Pokko", all: "Tous les guides", guides: "Guides", toc: "Sur cette page", search: "Chercher", searchLong: "Chercher dans les guides", skip: "Aller au contenu",
  other: "English", otherLong: "Read in English", edit: "Modifier cette page sur GitHub", report: "Signaler un problème", top: "Haut de page", prev: "Précédent", next: "Suivant", pager: "Autres guides", close: "Fermer",
  home: { title: "Le manuel des Poks", lede: (n: number) => `Installe Open-Pokko, fais éclore ton premier Pok, puis donne-lui tes outils. ${n} guides, du premier lancement au fonctionnement interne.`, first: "À lire en premier", rest: "Tous les guides", description: "Les guides d’Open-Pokko : l’installer sur ton serveur, créer ton premier Pok, lui donner des outils, un ordinateur et de quoi te joindre." },
  steps: [
    { slug: "installation", pok: "pip", title: "L’installer", text: "Avec Docker. Le premier lancement prend quelques minutes, puis le premier compte devient admin." },
    { slug: "agents", pok: "nori", title: "Façonner ton premier Pok", text: "Choisis son âme et son allure, branche un fournisseur IA, et vois ce qu’il sait faire tout seul." },
    { slug: "phone", pok: "kumo", title: "L’emmener avec toi", text: "Scanne un code pour le mettre sur ton téléphone. Il te prévient même quand l’app est fermée." },
  ],
  help: { title: "Toujours coincé ?", text: "Demande dans les discussions ou sur Discord, en français ou en anglais.", ask: "Poser une question", chat: "Rejoindre le Discord", news: "Voir les nouveautés" },
  find: { placeholder: "Qu’est-ce que tu cherches ?", label: "Chercher dans les guides", start: "Pour commencer", none: "Rien sur", hint: "Essaie un autre mot, ou un plus court.", wait: "Les guides arrivent…", broken: "Les guides n’ont pas chargé. Vérifie ta connexion et réessaie.", count: (n: number) => (n < 2 ? `${n} résultat` : `${n} résultats`), move: "pour bouger", open: "pour ouvrir", results: "Résultats" },
};
export const WORDS: Record<Lang, typeof en> = { en, fr };

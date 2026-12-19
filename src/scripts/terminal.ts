// Le terminal : les commandes sont déjà écrites dans la page. Le script les retape, pour le plaisir.
const COMMANDS = ["git clone https://github.com/open-pokko/open-pokko.git", "cd open-pokko", "docker compose up -d"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function terminal() {
  const box = document.querySelector<HTMLElement>("#terminal")!, pre = box.querySelector<HTMLElement>("pre")!;
  const copy = box.querySelector<HTMLButtonElement>(".copy")!;
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(COMMANDS.join("\n")); copy.textContent = "Copied"; } catch { copy.textContent = "Select it"; }
    setTimeout(() => (copy.textContent = "Copy"), 1600);
  });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Une copie joue la scène ; l'original reste lisible par les lecteurs d'écran et la recherche.
  async function type() {
    const show = pre.cloneNode(true) as HTMLElement;
    show.setAttribute("aria-hidden", "true"); show.removeAttribute("tabindex");
    const lines = [...show.querySelectorAll<HTMLElement>("[data-line]")], caret = show.querySelector<HTMLElement>(".caret")!;
    const typed = lines.map((l) => l.querySelector<HTMLElement>("[data-type]")), words = typed.map((t) => t?.textContent ?? "");
    lines.forEach((l) => (l.style.visibility = "hidden"));
    typed.forEach((t) => t && (t.textContent = ""));
    pre.classList.add("under"); pre.after(show);
    for (let i = 0; i < lines.length; i++) {
      lines[i].style.visibility = ""; lines[i].append(caret);
      const t = typed[i];
      if (t) { await sleep(260); for (const c of words[i]) { t.textContent += c; await sleep(24); } await sleep(320); } else await sleep(340);
    }
  }
  const watch = new IntersectionObserver((e) => { if (e.at(-1)!.isIntersecting) { watch.disconnect(); void type(); } }, { threshold: 0.5 });
  watch.observe(box);
}

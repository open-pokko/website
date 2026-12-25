// L'app de bureau : le bouton de votre système passe devant les autres. Sur un téléphone, rien ne change.
export function nest() {
  const row = document.querySelector<HTMLElement>("#nest .ctas"), agent = navigator.userAgent;
  if (!row || /Android|iPhone|iPad/.test(agent)) return;
  const mine = /Windows/.test(agent) ? "win" : /Linux|X11/.test(agent) ? "linux" : "mac";
  for (const a of row.querySelectorAll<HTMLElement>("[data-os]")) {
    const here = a.dataset.os === mine;
    a.classList.toggle("pill-solid", here); a.classList.toggle("pill-ghost", !here);
    if (here) row.prepend(a);
  }
}

// « A day with your crew » : le défilement fait passer les heures. L'horloge tourne, le ciel change, le soleil traverse l'écran.
import { moment, now } from "./hours";

export function day() {
  const theatre = document.querySelector<HTMLElement>("#day")!, set = theatre.querySelector<HTMLElement>(".rail .set")!;
  const clock = set.querySelector<HTMLElement>(".clock")!, digits = [...clock.querySelectorAll<HTMLElement>("b")];
  const acts = [...theatre.querySelectorAll<HTMLElement>("[data-hour]")];
  let stops: { y: number; hour: number }[] = [], frame = 0, shown = "", bounds = { top: 0, bottom: 0 };

  const measure = () => {
    const top = theatre.getBoundingClientRect().top + scrollY;
    stops = acts.map((a) => ({ y: top + a.offsetTop + (a.offsetParent === theatre ? 0 : (a.offsetParent as HTMLElement).offsetTop) + a.offsetHeight / 2, hour: Number(a.dataset.hour) }));
    bounds = { top, bottom: top + theatre.offsetHeight };
    ask();
  };
  // Devant chaque panneau, l'heure s'arrête ; entre deux, elle file.
  const hourAt = (mid: number) => {
    const i = stops.findIndex((s) => s.y > mid);
    if (i === 0) return stops[0].hour; if (i < 0) return stops.at(-1)!.hour;
    const a = stops[i - 1], b = stops[i], t = Math.min(1, Math.max(0, ((mid - a.y) / (b.y - a.y) - 0.26) / 0.48));
    return a.hour + (b.hour - a.hour) * t * t * (3 - 2 * t);
  };
  const css = ([r, g, b]: number[]) => `${r.toFixed(0)} ${g.toFixed(0)} ${b.toFixed(0)}`;
  const draw = () => {
    frame = 0;
    const mid = scrollY + innerHeight / 2;
    if (mid < bounds.top - innerHeight || mid > bounds.bottom + innerHeight || !stops.length) return;
    const hour = hourAt(mid), m = moment(hour), minutes = Math.round((hour % 24) * 60), text = `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}${String(minutes % 60).padStart(2, "0")}`;
    now.hour = hour;
    set.style.setProperty("--sky", css(m.sky)); set.style.setProperty("--haze", m.haze.toFixed(3));
    set.style.setProperty("--from", `${(m.from * 100).toFixed(1)}%`); set.style.setProperty("--stars", m.stars.toFixed(3));
    // Le ciel et l'horloge arrivent avec la première heure, et s'en vont après la dernière.
    const first = stops[0].y - innerHeight * 0.95, last = stops.at(-1)!.y + innerHeight * 0.5, rise = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
    set.style.setProperty("--on", (rise((mid - first) / (innerHeight * 0.4)) * (1 - rise((mid - last) / (innerHeight * 0.45)))).toFixed(3));
    if (text !== shown) { shown = text; digits.forEach((d, i) => d.style.setProperty("--n", text[i])); }
  };
  const ask = () => { frame ||= requestAnimationFrame(draw); };
  new ResizeObserver(measure).observe(document.body);
  addEventListener("scroll", ask, { passive: true });
}

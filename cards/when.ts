// L'horaire d'une mission, en clair, sa prochaine date et la dernière.
type Schedule = { time?: string; days?: number[] };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export function scheduleOf({ time, days = [] }: Schedule) {
  const which = days.length === 7 ? "Every day" : days.join() === "1,2,3,4,5" ? "On weekdays" : `Every ${days.map((d) => DAYS[d - 1]).join(", ")}`;
  return `${which} at ${time}`;
}
function near({ time = "08:00", days = [] }: Schedule, step: 1 | -1) {
  const [h, m] = time.split(":").map(Number);
  for (let i = 0; ; i += step) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    d.setHours(h, m, 0, 0);
    if ((d.getTime() - Date.now()) * step > 0 && (!days.length || days.includes(d.getDay() || 7))) return d.getTime();
  }
}
export const nextTime = (s: Schedule) => near(s, 1);
export const lastTime = (s: Schedule) => near(s, -1);

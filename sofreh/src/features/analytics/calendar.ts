/**
 * Calendar months as sortable keys ("2026-10", or "1405-07" in the Jalali calendar), so monthly groupings
 * follow the calendar the viewer reads in.
 */
import { dateKey } from "@/lib/time";

export type CalendarId = "gregorian" | "jalali";

const pad = (n: number) => String(n).padStart(2, "0");

export function monthKeyFn(calendar: CalendarId): (t: number) => string {
  if (calendar === "gregorian") return (t) => dateKey(t).slice(0, 7);
  const fmt = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric" });
  const byDay = new Map<string, string>();
  return (t) => {
    const day = dateKey(t);
    let k = byDay.get(day);
    if (!k) {
      const parts = fmt.formatToParts(new Date(t));
      const y = Number(parts.find((p) => p.type === "year")?.value.replace(/\D/g, "") ?? 0);
      const m = Number(parts.find((p) => p.type === "month")?.value ?? 0);
      k = `${y}-${pad(m)}`;
      byDay.set(day, k);
    }
    return k;
  };
}

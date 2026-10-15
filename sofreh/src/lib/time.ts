/** Local-time helpers shared by the seed, the simulation and the UI. All dates are in the runtime's zone. */

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

/** "YYYY-MM-DD" for a date in local time. */
export function dateKey(d: Date | number): string {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${x.getFullYear()}-${m}-${day}`;
}

/** Local midnight of a "YYYY-MM-DD" key, shifted by `offsetDays`. */
export function dayStart(key: string, offsetDays = 0): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d + offsetDays, 0, 0, 0, 0);
}

/** Local time on a day: `minutes` after midnight (may exceed 24 h for after-midnight service). */
export function atMinutes(key: string, offsetDays: number, minutes: number): Date {
  const base = dayStart(key, offsetDays);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, Math.round(minutes), 0, 0);
}

export const hhmmToMinutes = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};

export function minutesOfDay(d: Date | number): number {
  const x = new Date(d);
  return x.getHours() * 60 + x.getMinutes() + x.getSeconds() / 60;
}

export function hhmm(d: Date | number): string {
  const x = new Date(d);
  return `${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;
}

const p2 = (n: number) => (n < 10 ? "0" : "") + n;
const p3 = (n: number) => (n < 10 ? "00" : n < 100 ? "0" : "") + n;

/** ISO-8601 in UTC, like Date#toISOString but several times faster (the seed formats ~150k timestamps). */
export function iso(d: Date | number): string {
  const ms = typeof d === "number" ? d : d.getTime();
  const days = Math.floor(ms / DAY);
  let rest = ms - days * DAY;
  // Civil date from days since 1970-01-01 (H. Hinnant's algorithm).
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  const h = Math.floor(rest / HOUR);
  rest -= h * HOUR;
  const mi = Math.floor(rest / MIN);
  rest -= mi * MIN;
  const s = Math.floor(rest / 1000);
  return `${year}-${p2(month)}-${p2(day)}T${p2(h)}:${p2(mi)}:${p2(s)}.${p3(Math.round(rest - s * 1000))}Z`;
}
export const addMin = (d: Date | number | string, minutes: number) => new Date(new Date(d).getTime() + minutes * MIN);

/** Whole days between two local dates (b − a). */
export function daysBetween(a: Date | number, b: Date | number): number {
  const da = new Date(a);
  const db = new Date(b);
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((ub - ua) / DAY);
}

export const minutesBetween = (a: string | number | Date, b: string | number | Date) =>
  (new Date(b).getTime() - new Date(a).getTime()) / MIN;

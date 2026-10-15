/** Team maths shared by the staff, schedule and timeclock pages: weeks, hours, punches, conflicts and the forecast. */
import { factsIn, type OrderIndex } from "@/features/analytics/facts";
import { HOUR, MIN } from "@/lib/time";
import type { ScheduledShift, StaffMember, TimeclockEntry } from "@/mock/types";

/** A shift is flagged when someone is booked for more than this in one week. */
export const MAX_WEEK_HOURS = 48;
/** Labour as a share of forecast sales; above it the day turns amber. */
export const LABOUR_TARGET = 0.3;
/** Minutes after the shift start before a punch counts as late. */
export const LATE_GRACE_MIN = 5;
/** The schedule grid's day: 08:00 to 24:00. */
export const DAY_FROM = 8;
export const DAY_TO = 24;

const t0 = (at: string) => Date.parse(at);

/** Local midnight of the first day of the week containing `now`. */
export function weekStartMs(now: number, weekStart: number): number {
  const d = new Date(now);
  const back = (d.getDay() - weekStart + 7) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime();
}

/** Local midnight `i` days after `from` (DST-safe). */
export function addDays(from: number, i: number): number {
  const d = new Date(from);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime();
}

export const dayOf = (at: string | number) => {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const shiftHours = (s: Pick<ScheduledShift, "start" | "end">) => (t0(s.end) - t0(s.start)) / HOUR;

export const inWeek = (at: string, from: number) => {
  const t = t0(at);
  return t >= from && t < addDays(from, 7);
};

/** Time worked: clock-in to clock-out (or now), less the breaks. */
export function workedMs(e: TimeclockEntry, now: number): number {
  const end = e.clockOut ? t0(e.clockOut) : now;
  const breaks = e.breaks.reduce((a, b) => a + Math.max(0, (b.end ? t0(b.end) : Math.min(now, end)) - t0(b.start)), 0);
  return Math.max(0, end - t0(e.clockIn) - breaks);
}

export type PunchState = "upcoming" | "missing" | "working" | "on_break" | "done" | "absent" | "unscheduled";

export type DayRow = { staff: StaffMember; shift?: ScheduledShift; entry?: TimeclockEntry; state: PunchState; lateMin: number; workedMs: number };

/** Everyone scheduled on `day` or with a punch that day, with where they stand at `now`. */
export function dayRows(staff: Record<string, StaffMember>, schedule: Record<string, ScheduledShift>, timeclock: Record<string, TimeclockEntry>, day: number, now: number): DayRow[] {
  const end = addDays(day, 1);
  const shifts = new Map<string, ScheduledShift>();
  for (const s of Object.values(schedule)) if (t0(s.start) >= day && t0(s.start) < end && s.published) shifts.set(s.staffId, s);
  const entries = new Map<string, TimeclockEntry>();
  for (const e of Object.values(timeclock)) {
    const t = t0(e.clockIn);
    if (t < day || t >= end) continue;
    const prev = entries.get(e.staffId);
    if (!prev || t0(prev.clockIn) < t) entries.set(e.staffId, e);
  }
  const ids = new Set([...shifts.keys(), ...entries.keys()]);
  const rows: DayRow[] = [];
  for (const id of ids) {
    const s = staff[id];
    if (!s) continue;
    const shift = shifts.get(id);
    const entry = entries.get(id);
    let state: PunchState;
    if (entry) state = entry.clockOut ? "done" : entry.breaks.some((b) => !b.end) ? "on_break" : "working";
    else if (!shift) state = "unscheduled";
    else if (s.status !== "active") state = "absent";
    else if (now < t0(shift.start) + LATE_GRACE_MIN * MIN) state = "upcoming";
    else if (now < t0(shift.end)) state = "missing";
    else state = "absent";
    const lateMin = entry && shift ? Math.max(0, Math.round((t0(entry.clockIn) - t0(shift.start)) / MIN)) : state === "missing" && shift ? Math.round((now - t0(shift.start)) / MIN) : 0;
    rows.push({ staff: s, shift, entry, state, lateMin: lateMin > LATE_GRACE_MIN ? lateMin : 0, workedMs: entry ? workedMs(entry, now) : 0 });
  }
  const order: PunchState[] = ["missing", "working", "on_break", "upcoming", "done", "absent", "unscheduled"];
  return rows.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || (a.shift ? t0(a.shift.start) : 0) - (b.shift ? t0(b.shift.start) : 0) || a.staff.name.localeCompare(b.staff.name));
}

export type Conflict = "overlap" | "leave";

/**
 * Problems with a week's shifts: double bookings and shifts for people who aren't working (per shift), and people
 * booked for more than MAX_WEEK_HOURS (per person).
 */
export function conflictsOf(shifts: ScheduledShift[], staff: Record<string, StaffMember>): { shifts: Map<string, Conflict[]>; overHours: Set<string> } {
  const out = new Map<string, Conflict[]>();
  const overHours = new Set<string>();
  const add = (id: string, c: Conflict) => out.set(id, [...new Set([...(out.get(id) ?? []), c])]);
  const byStaff = new Map<string, ScheduledShift[]>();
  for (const s of shifts) byStaff.set(s.staffId, [...(byStaff.get(s.staffId) ?? []), s]);
  for (const [id, list] of byStaff) {
    const sorted = [...list].sort((a, b) => t0(a.start) - t0(b.start));
    for (let i = 1; i < sorted.length; i++) {
      if (t0(sorted[i].start) >= t0(sorted[i - 1].end)) continue;
      add(sorted[i].id, "overlap");
      add(sorted[i - 1].id, "overlap");
    }
    if (sorted.reduce((a, s) => a + shiftHours(s), 0) > MAX_WEEK_HOURS) overHours.add(id);
    if (staff[id] && staff[id].status !== "active") for (const s of sorted) add(s.id, "leave");
  }
  return { shifts: out, overHours };
}

export type DayForecast = { day: number; forecast: number; actual: number | null; hourly: number[]; labour: number; hours: number };

/**
 * Expected sales for each day of the week: the average of the same weekday over the previous four weeks, with an
 * hourly curve for the overlay. Days already over (and today so far) also carry the actual figure.
 */
export function forecastWeek(idx: OrderIndex, weekFrom: number, now: number, shifts: ScheduledShift[], staff: Record<string, StaffMember>): DayForecast[] {
  const today = dayOf(now);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(weekFrom, i);
    const hourly = new Array(DAY_TO - DAY_FROM).fill(0);
    let total = 0;
    let n = 0;
    for (let k = 1; k <= 8 && n < 4; k++) {
      const past = addDays(day, -7 * k);
      if (past >= today) continue;
      const facts = factsIn(idx, { from: past, to: addDays(past, 1) }).filter((f) => f.kind !== "cancelled");
      if (!facts.length) continue;
      n++;
      for (const f of facts) {
        total += f.net;
        const h = f.hour - DAY_FROM;
        if (h >= 0 && h < hourly.length) hourly[h] += f.net;
      }
    }
    const actual = day <= today ? factsIn(idx, { from: day, to: Math.min(addDays(day, 1), now) }).reduce((a, f) => a + (f.kind === "cancelled" ? 0 : f.net), 0) : null;
    const mine = shifts.filter((s) => dayOf(s.start) === day);
    return {
      day,
      forecast: n ? Math.round(total / n) : 0,
      actual,
      hourly: hourly.map((v) => (n ? v / n : 0)),
      hours: mine.reduce((a, s) => a + shiftHours(s), 0),
      labour: Math.round(mine.reduce((a, s) => a + shiftHours(s) * (staff[s.staffId]?.hourlyRate ?? 0), 0)),
    };
  });
}

/** A random 4-digit PIN nobody else on the team has. */
export function freshPin(taken: Set<string>): string {
  for (;;) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    if (!taken.has(pin) && !/^(\d)\1{3}$/.test(pin)) return pin;
  }
}

/** Splits a CSV line, honouring quotes. */
export function csvCells(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      out.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  out.push(cur.trim());
  return out;
}

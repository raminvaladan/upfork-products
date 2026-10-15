/**
 * Time series over order facts: equal buckets (sparklines), the service-day profile in half hours (the
 * sales pulse), hours / days / weeks / months (reports), the weekday × hour grid (busy hours), peak windows
 * ("Dinner rush 19:30–21:00"), the end-of-day projection and table occupancy at a moment.
 */
import type { Range } from "@/lib/ranges";
import { DAY, dateKey, dayStart } from "@/lib/time";
import type { OrderFact } from "./facts";

export type FactValue = (f: OrderFact) => number;

/** Booked value: what was ordered, open checks included (cancelled orders excluded). */
export const booked: FactValue = (f) => (f.kind === "cancelled" ? 0 : f.net);
export const orderCount: FactValue = (f) => (f.kind === "cancelled" ? 0 : 1);
export const coverCount: FactValue = (f) => f.covers;
/** Net sales: completed orders only. */
export const netSales: FactValue = (f) => (f.kind === "done" ? f.net : 0);

/** `n` equal time buckets over the range (or up to `until`, dropping buckets that haven't started). */
export function buckets(facts: readonly OrderFact[], range: Range, n: number, value: FactValue, until?: number): number[] {
  const size = (range.to - range.from) / n;
  const end = until !== undefined ? Math.min(range.to, until) : range.to;
  const count = Math.max(1, Math.min(n, Math.ceil((end - range.from) / size)));
  const out = new Array<number>(count).fill(0);
  for (const f of facts) {
    const i = Math.floor((f.t - range.from) / size);
    if (i >= 0 && i < count) out[i] += value(f);
  }
  return out;
}

/** Service day in slots: 10:00 → 01:00 by default. Orders after midnight belong to the evening before. */
export const SERVICE = { start: 10 * 60, end: 25 * 60, slot: 30 } as const;
export const slotCount = (s = SERVICE) => (s.end - s.start) / s.slot;
export const serviceMinute = (minute: number) => (minute < 5 * 60 ? minute + 24 * 60 : minute);

/** Sum per slot of the service day, divided by `days` (an average day when the range spans several). */
export function slotProfile(facts: readonly OrderFact[], value: FactValue, days = 1, s = SERVICE): number[] {
  const out = new Array<number>(slotCount(s)).fill(0);
  for (const f of facts) {
    const i = Math.floor((serviceMinute(f.minute) - s.start) / s.slot);
    if (i >= 0 && i < out.length) out[i] += value(f);
  }
  return days > 1 ? out.map((v) => v / days) : out;
}

export type PeakWindow = { meal: "lunch" | "dinner"; from: number; to: number; peak: number };

/**
 * The lunch and dinner rush in a slot profile: the busiest slot of each half of the day, widened while the
 * neighbours stay above 70 % of it. A half whose peak is under a third of the day's peak is not a rush.
 */
export function peakWindows(series: readonly number[], s = SERVICE): PeakWindow[] {
  const max = Math.max(0, ...series);
  if (!max) return [];
  const split = Math.floor((16 * 60 - s.start) / s.slot);
  const out: PeakWindow[] = [];
  for (const [meal, a, b] of [
    ["lunch", 0, split],
    ["dinner", split, series.length],
  ] as const) {
    let best = -1;
    for (let i = a; i < b; i++) if (best < 0 || series[i] > series[best]) best = i;
    if (best < 0 || series[best] < max / 3) continue;
    const floor = series[best] * 0.7;
    let lo = best;
    let hi = best;
    while (lo - 1 >= a && series[lo - 1] >= floor) lo--;
    while (hi + 1 < b && series[hi + 1] >= floor) hi++;
    out.push({ meal, from: s.start + lo * s.slot, to: s.start + (hi + 1) * s.slot, peak: best });
  }
  return out;
}

/**
 * The rest of today, shaped like the comparison day and scaled by how today is running so far
 * (complete slots only). Returns values from `fromSlot` on; empty when there is nothing to go by.
 */
export function projectRest(today: readonly number[], reference: readonly number[], fromSlot: number): number[] {
  let a = 0;
  let b = 0;
  for (let i = 0; i < fromSlot; i++) {
    a += today[i] ?? 0;
    b += reference[i] ?? 0;
  }
  if (!b) return [];
  const ratio = Math.min(2.5, Math.max(0.4, a / b));
  return reference.slice(fromSlot).map((v) => v * ratio);
}

/** Share of a reference day's total that is usually done by `slot` (0–1), for "pace" against a goal. */
export function shareDoneBy(reference: readonly number[], slot: number, fraction = 0): number {
  const total = reference.reduce((x, y) => x + y, 0);
  if (!total) return 0;
  let done = 0;
  for (let i = 0; i < slot && i < reference.length; i++) done += reference[i];
  done += (reference[slot] ?? 0) * fraction;
  return done / total;
}

/* ───────────── Periods ───────────── */

export type Period = "hour" | "day" | "week" | "month";
export type PeriodRow = { key: string; t: number; orders: number; net: number; covers: number; avgTicket: number; completed: number };

const row = (key: string, t: number): PeriodRow => ({ key, t, orders: 0, net: 0, covers: 0, avgTicket: 0, completed: 0 });

/** Every day of a range, as local midnights. */
export function daysOf(range: Range): number[] {
  const out: number[] = [];
  for (let t = dayStart(dateKey(range.from)).getTime(); t < range.to; t = dayStart(dateKey(t), 1).getTime()) out.push(t);
  return out;
}

/**
 * Orders, net sales and covers per hour of day, day, week (starting `weekStart`) or month (`monthKey`
 * gives the calendar month of a time — Jalali in Persian). Days with no orders are kept as zero rows.
 */
export function byPeriod(facts: readonly OrderFact[], range: Range, period: Period, opts: { weekStart: number; monthKey: (t: number) => string }): PeriodRow[] {
  const map = new Map<string, PeriodRow>();
  const keyOf = (t: number): [string, number] => {
    if (period === "day") return [dateKey(t), dayStart(dateKey(t)).getTime()];
    if (period === "week") {
      const d = dayStart(dateKey(t));
      const back = (d.getDay() - opts.weekStart + 7) % 7;
      const start = dayStart(dateKey(d), -back).getTime();
      return [dateKey(start), start];
    }
    const k = opts.monthKey(t);
    return [k, t];
  };
  if (period === "hour") for (let h = 0; h < 24; h++) map.set(String(h), row(String(h), h));
  else
    for (const d of daysOf(range)) {
      const [k, t] = keyOf(d);
      if (!map.has(k)) map.set(k, row(k, t));
    }
  for (const f of facts) {
    if (f.kind === "cancelled") continue;
    const k = period === "hour" ? String(f.hour) : keyOf(f.t)[0];
    const r = map.get(k);
    if (!r) continue;
    r.orders++;
    r.covers += f.covers;
    if (f.kind === "done") {
      r.net += f.net;
      r.completed++;
    }
  }
  const rows = [...map.values()];
  for (const r of rows) r.avgTicket = r.completed ? r.net / r.completed : 0;
  return rows;
}

/* ───────────── Weekday × hour ───────────── */

export type GridCell = { weekday: number; hour: number; orders: number; net: number };

/** Average orders and net sales per weekday and hour (per occurrence of that weekday in the range). */
export function weekdayHourGrid(facts: readonly OrderFact[], range: Range, hours: readonly number[]): { cells: GridCell[]; max: number } {
  const occurrences = new Array<number>(7).fill(0);
  for (const d of daysOf(range)) occurrences[new Date(d).getDay()]++;
  const cells: GridCell[] = [];
  const at = new Map<string, GridCell>();
  for (let w = 0; w < 7; w++)
    for (const h of hours) {
      const c = { weekday: w, hour: h, orders: 0, net: 0 };
      cells.push(c);
      at.set(`${w}:${h}`, c);
    }
  for (const f of facts) {
    if (f.kind === "cancelled") continue;
    const c = at.get(`${f.weekday}:${f.hour}`);
    if (!c) continue;
    c.orders++;
    if (f.kind === "done") c.net += f.net;
  }
  let max = 0;
  for (const c of cells) {
    const n = occurrences[c.weekday] || 1;
    c.orders /= n;
    c.net /= n;
    max = Math.max(max, c.orders);
  }
  return { cells, max };
}

/* ───────────── Occupancy ───────────── */

/** Tables occupied at `t`: dine-in and QR orders placed before it and not closed yet. */
export function occupiedAt(facts: readonly OrderFact[], t: number): number {
  const tables = new Set<string>();
  for (const f of facts) {
    if (f.t > t || f.kind === "cancelled" || !f.o.tableIds?.length) continue;
    const closed = f.o.closedAt ? new Date(f.o.closedAt).getTime() : Infinity;
    if (closed > t) for (const id of f.o.tableIds) tables.add(id);
  }
  return tables.size;
}

export const hoursBefore = (t: number, h: number): Range => ({ from: t - h * 3_600_000, to: t + 1 });
export const DAY_MS = DAY;

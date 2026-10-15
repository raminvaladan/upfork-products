/**
 * Reservation rules shared by the store (which refuses a conflicting booking) and the screens (which warn before
 * it happens): what blocks a table, service hours and slots, remaining capacity per slot and the smart table
 * suggestion. Pure functions over plain data.
 */
import { dateKey, dayStart, hhmmToMinutes, MIN } from "@/lib/time";
import type { DiningTable, Reservation, ReservationStatus, Settings } from "@/mock/types";

/** Statuses that hold a table. Completed, no-show and cancelled bookings free it. */
export const HOLDING: ReservationStatus[] = ["pending", "confirmed", "arrived", "seated"];
export const holds = (r: Pick<Reservation, "status">) => HOLDING.includes(r.status);

export const startMs = (r: Pick<Reservation, "startAt">) => new Date(r.startAt).getTime();
export const endMs = (r: Pick<Reservation, "startAt" | "durationMin">) => startMs(r) + r.durationMin * MIN;

export class ConflictError extends Error {
  constructor(public readonly clashes: Reservation[]) {
    super("conflict");
    this.name = "ConflictError";
  }
}

export type Slot = { tableIds: string[]; start: number; durationMin: number; excludeId?: string };

/** Bookings that overlap `slot` on any of its tables, counting the buffer between seatings. */
export function conflictsFor(reservations: Record<string, Reservation>, slot: Slot, bufferMin: number): Reservation[] {
  const s = slot.start;
  const e = slot.start + slot.durationMin * MIN;
  const buf = bufferMin * MIN;
  const out: Reservation[] = [];
  for (const r of Object.values(reservations)) {
    if (r.id === slot.excludeId || !holds(r) || !r.tableIds.some((t) => slot.tableIds.includes(t))) continue;
    const a = startMs(r);
    const b = endMs(r);
    if (s < b + buf && e + buf > a) out.push(r);
  }
  return out;
}

export function defaultDuration(settings: Pick<Settings, "reservations">, party: number): number {
  return settings.reservations.durations.find((d) => party <= d.maxParty)?.minutes ?? 150;
}

/** Opening hours of a day as [open, close) in ms; a close after midnight belongs to the same service day. */
export function serviceWindow(settings: Pick<Settings, "hours">, key: string): { open: number; close: number } | null {
  const day = dayStart(key);
  const h = settings.hours.find((x) => x.day === day.getDay());
  if (!h?.ranges.length) return null;
  const open = Math.min(...h.ranges.map((r) => hhmmToMinutes(r.from)));
  const close = Math.max(...h.ranges.map((r) => {
    const to = hhmmToMinutes(r.to);
    return to <= hhmmToMinutes(r.from) ? to + 24 * 60 : to;
  }));
  return { open: day.getTime() + open * MIN, close: day.getTime() + close * MIN };
}

/** Bookable start times of a day (the last one leaves room for the shortest sitting). */
export function slotsOf(settings: Pick<Settings, "hours" | "reservations">, key: string): number[] {
  const w = serviceWindow(settings, key);
  if (!w) return [];
  const step = settings.reservations.slotMin * MIN;
  const shortest = Math.min(...settings.reservations.durations.map((d) => d.minutes)) * MIN;
  const out: number[] = [];
  for (let t = w.open; t + shortest <= w.close; t += step) out.push(t);
  return out;
}

export type Suggestion = { tableIds: string[]; seats: number; zoneId: string; merged: boolean; waste: number };

/**
 * Tables that fit `party` at `start` for `durationMin`, best first: a single table with the fewest spare seats,
 * then two mergeable neighbours. `onlineOnly` keeps to tables open for online booking.
 */
export function suggestTables(
  tables: Record<string, DiningTable>,
  reservations: Record<string, Reservation>,
  q: { party: number; start: number; durationMin: number; excludeId?: string; bufferMin: number; zoneId?: string; onlineOnly?: boolean },
): Suggestion[] {
  const pool = Object.values(tables).filter((t) => t.shape !== "bar" && (!q.onlineOnly || t.onlineReservable) && (!q.zoneId || t.zoneId === q.zoneId));
  const free = (ids: string[]) => !conflictsFor(reservations, { tableIds: ids, start: q.start, durationMin: q.durationMin, excludeId: q.excludeId }, q.bufferMin).length;
  const out: Suggestion[] = [];
  for (const t of pool) {
    if (t.maxParty >= q.party && t.minParty <= q.party && free([t.id])) out.push({ tableIds: [t.id], seats: t.seats, zoneId: t.zoneId, merged: false, waste: t.seats - q.party });
  }
  const seen = new Set<string>();
  for (const t of pool) {
    for (const mid of t.mergeableWith) {
      const m = tables[mid];
      if (!m || !pool.includes(m)) continue;
      const key = [t.id, m.id].sort().join("+");
      if (seen.has(key)) continue;
      seen.add(key);
      const seats = t.seats + m.seats;
      if (seats < q.party || Math.max(t.maxParty, m.maxParty) >= q.party) continue;
      if (free([t.id, m.id])) out.push({ tableIds: [t.id, m.id].sort((a, b) => tables[a].code.localeCompare(tables[b].code, undefined, { numeric: true })), seats, zoneId: t.zoneId, merged: true, waste: seats - q.party });
    }
  }
  return out.sort((a, b) => Number(a.merged) - Number(b.merged) || a.waste - b.waste || tables[a.tableIds[0]].code.localeCompare(tables[b.tableIds[0]].code, undefined, { numeric: true }));
}

/** How many more parties of `party` the restaurant can still seat at `start` (0 = the slot is full). */
export function slotCapacity(tables: Record<string, DiningTable>, reservations: Record<string, Reservation>, settings: Pick<Settings, "reservations">, start: number, party: number, excludeId?: string): number {
  const durationMin = defaultDuration(settings, party);
  const fits = suggestTables(tables, reservations, { party, start, durationMin, excludeId, bufferMin: settings.reservations.bufferMin });
  // Count distinct tables: two suggestions sharing a table can't both be booked.
  const used = new Set<string>();
  let n = 0;
  for (const s of fits) {
    if (s.tableIds.some((id) => used.has(id))) continue;
    s.tableIds.forEach((id) => used.add(id));
    n++;
  }
  return n;
}

/** Bookings that start on the service day `key` (a 00:30 close counts toward the evening before). */
export function reservationsOn(reservations: Record<string, Reservation>, key: string): Reservation[] {
  const from = dayStart(key).getTime() + 6 * 60 * MIN;
  const to = from + 24 * 60 * MIN;
  return Object.values(reservations)
    .filter((r) => {
      const s = startMs(r);
      return s >= from && s < to;
    })
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export const serviceDayOf = (ms: number) => dateKey(ms - 6 * 60 * MIN);

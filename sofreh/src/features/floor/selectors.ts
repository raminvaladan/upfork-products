/**
 * Pure reads for the floor plan: occupancy, quick stats, upcoming reservations, what a table will look like
 * later tonight (the time scrubber), which tables suit a party, and course states. Everything on the floor
 * page is computed here from the db, never hard-coded.
 */
import { MIN } from "@/lib/time";
import type { Course, Db, DiningTable, Order, Reservation, TableStatus, Zone } from "@/mock/types";

export const OCCUPIED: TableStatus[] = ["seated", "ordered", "served", "dessert", "bill_requested"];
export const isOccupied = (t: Pick<DiningTable, "status">) => OCCUPIED.includes(t.status);
/** Reservations that still hold a table (not yet seated, finished or dropped). */
export const HOLDING: Reservation["status"][] = ["pending", "confirmed", "arrived"];

/** A reservation counts as "reserved soon" on its table this many minutes before it starts. */
export const SOON_MIN = 45;

const ms = (iso: string) => new Date(iso).getTime();

export function sortedZones(zones: Db["zones"]): Zone[] {
  return Object.values(zones);
}

export type ZoneCount = { occupied: number; total: number };

/** Occupied / total tables per zone id, plus "all". Tables pushed into another count with it. */
export function zoneCounts(tables: Db["tables"]): Record<string, ZoneCount> {
  const out: Record<string, ZoneCount> = { all: { occupied: 0, total: 0 } };
  for (const t of Object.values(tables)) {
    const z = (out[t.zoneId] ??= { occupied: 0, total: 0 });
    if (t.status === "out_of_service") continue;
    const busy = isOccupied(t) || !!t.mergedInto;
    z.total++;
    out.all.total++;
    if (busy) {
      z.occupied++;
      out.all.occupied++;
    }
  }
  return out;
}

/** Size class of a table for "free 2-tops / 4-tops / 6+". Bar seats are their own thing. */
export function sizeClass(t: Pick<DiningTable, "seats" | "shape">): "two" | "four" | "six" | "bar" {
  if (t.shape === "bar") return "bar";
  if (t.seats <= 2) return "two";
  if (t.seats <= 5) return "four";
  return "six";
}

export type QuickStats = {
  occupancy: number;
  occupiedTables: number;
  usableTables: number;
  covers: number;
  seats: number;
  free: { two: number; four: number; six: number; bar: number };
  avgDiningMin: number | null;
  next: Reservation | null;
};

/** The header's quick stats, for the tables of one zone (or all). */
export function quickStats(db: Pick<Db, "tables" | "orders" | "reservations">, now: number, zoneId?: string): QuickStats {
  const tables = Object.values(db.tables).filter((t) => !zoneId || t.zoneId === zoneId);
  const usable = tables.filter((t) => t.status !== "out_of_service");
  const busy = usable.filter((t) => isOccupied(t) || t.mergedInto);
  const free = { two: 0, four: 0, six: 0, bar: 0 };
  for (const t of usable) if (t.status === "available" && !t.mergedInto) free[sizeClass(t)]++;
  const ids = new Set(tables.map((t) => t.id));
  // Average dining time: dine-in checks closed today, seated → paid.
  let sum = 0;
  let n = 0;
  const dayAgo = now - 16 * 60 * MIN;
  for (const o of Object.values(db.orders)) {
    if ((o.channel !== "dine_in" && o.channel !== "qr") || o.status !== "completed" || !o.closedAt) continue;
    const end = ms(o.closedAt);
    if (end < dayAgo || end > now) continue;
    if (zoneId && !(o.tableIds ?? []).some((id) => ids.has(id))) continue;
    const mins = (end - ms(o.createdAt)) / MIN;
    if (mins > 5 && mins < 240) {
      sum += mins;
      n++;
    }
  }
  const next = upcomingReservations(db, now, 24 * 60).find((r) => !zoneId || r.tableIds.some((id) => ids.has(id))) ?? null;
  return {
    occupancy: usable.length ? busy.length / usable.length : 0,
    occupiedTables: busy.length,
    usableTables: usable.length,
    covers: usable.reduce((s, t) => s + (isOccupied(t) && !t.mergedInto ? (t.guests ?? 0) : 0), 0),
    seats: usable.reduce((s, t) => s + t.seats, 0),
    free,
    avgDiningMin: n ? sum / n : null,
    next: next && ms(next.startAt) > now ? next : null,
  };
}

/** Reservations still to arrive, from 30 min late up to `aheadMin` minutes from now, soonest first. */
export function upcomingReservations(db: Pick<Db, "reservations">, now: number, aheadMin = 180, lateMin = 30): Reservation[] {
  const out: Reservation[] = [];
  for (const r of Object.values(db.reservations)) {
    if (!HOLDING.includes(r.status)) continue;
    const s = ms(r.startAt);
    if (s >= now - lateMin * MIN && s <= now + aheadMin * MIN) out.push(r);
  }
  return out.sort((a, b) => a.startAt.localeCompare(b.startAt));
}

/** Today's reservations for one table (any status but cancelled), in start order. */
export function tableReservations(db: Pick<Db, "reservations">, tableId: string, now: number): Reservation[] {
  const day = new Date(now).toDateString();
  return Object.values(db.reservations)
    .filter((r) => r.status !== "cancelled" && r.tableIds.includes(tableId) && new Date(r.startAt).toDateString() === day)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

/** For every table, the next reservation that still holds it and starts within `withinMin` (or has just started). */
export function nextReservationByTable(db: Pick<Db, "reservations">, now: number, withinMin = SOON_MIN): Map<string, Reservation> {
  const map = new Map<string, Reservation>();
  for (const r of upcomingReservations(db, now, withinMin, 20)) for (const id of r.tableIds) if (!map.has(id)) map.set(id, r);
  return map;
}

export type Preview = { status: TableStatus; rsv?: Reservation; projected?: boolean };

/**
 * What a table looks like at `at` (the time scrubber): reserved if a booking covers that moment or starts
 * within SOON_MIN of it; still taken if tonight's party is projected to be there; otherwise free.
 */
export function previewTable(t: DiningTable, rsvs: Reservation[], at: number, now: number, avgDiningMin: number): Preview {
  if (at <= now + MIN) return { status: t.status };
  const covering = rsvs.find((r) => r.tableIds.includes(t.id) && ms(r.startAt) - SOON_MIN * MIN <= at && ms(r.startAt) + r.durationMin * MIN > at);
  if (covering) return { status: "reserved", rsv: covering };
  if (t.status === "out_of_service") return { status: t.status };
  if (isOccupied(t) && t.seatedAt && ms(t.seatedAt) + avgDiningMin * MIN > at) return { status: t.status, projected: true };
  return { status: "available" };
}

/** Free tables a party of `party` fits at, best fit first (fewest spare seats). */
export function suitableTables(tables: Db["tables"], party: number): DiningTable[] {
  return Object.values(tables)
    .filter((t) => (t.status === "available" || t.status === "reserved") && !t.mergedInto && t.maxParty >= party && (t.shape !== "bar" || party === 1) && (party > 1 || t.seats <= 4))
    .sort((a, b) => (a.status === "reserved" ? 1 : 0) - (b.status === "reserved" ? 1 : 0) || a.seats - b.seats || a.code.localeCompare(b.code));
}

/** Tables that can be pushed together with `id` right now. */
export function mergeCandidates(tables: Db["tables"], id: string): DiningTable[] {
  const t = tables[id];
  if (!t) return [];
  return t.mergeableWith.map((m) => tables[m]).filter((m): m is DiningTable => !!m && !m.mergedInto && (m.status === "available" || m.status === "reserved"));
}

/* ───────────── Courses ───────────── */

export const COURSE_ORDER: Course[] = ["starter", "main", "dessert", "drink"];
export type CourseState = "held" | "queued" | "cooking" | "ready" | "served";

export function courseStates(o: Order): { course: Course; state: CourseState; count: number }[] {
  const out: { course: Course; state: CourseState; count: number }[] = [];
  for (const course of COURSE_ORDER) {
    const lines = o.lines.filter((l) => l.course === course && !l.voided);
    if (!lines.length) continue;
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const sent = lines.filter((l) => l.sentAt);
    let state: CourseState;
    if (!sent.length) state = "held";
    else if (sent.length === lines.length && sent.every((l) => l.kdsState === "done")) state = o.status === "served" || o.status === "completed" ? "served" : "ready";
    else if (sent.some((l) => l.kdsState === "cooking" || l.kdsState === "done")) state = "cooking";
    else state = "queued";
    out.push({ course, state, count });
  }
  return out;
}

/** The next course still on hold (drinks fire whenever), or null when everything is in. */
export function nextCourse(o: Order): Course | null {
  return COURSE_ORDER.find((c) => o.lines.some((l) => l.course === c && !l.voided && !l.sentAt)) ?? null;
}

/* ───────────── Staff ───────────── */

/** Waiters on the floor now (from the schedule), else every active waiter. */
export function waitersOnShift(db: Pick<Db, "staff" | "schedule">, now: number): string[] {
  const waiters = Object.values(db.staff).filter((s) => s.roleId === "role-waiter" && s.status === "active");
  const on = new Set(Object.values(db.schedule).filter((s) => s.roleId === "role-waiter" && ms(s.start) <= now && ms(s.end) >= now).map((s) => s.staffId));
  const list = waiters.filter((w) => on.has(w.id));
  return (list.length ? list : waiters).map((w) => w.id);
}

/** The on-shift waiter with the fewest open tables (for a walk-in). */
export function lightestWaiter(db: Pick<Db, "staff" | "schedule" | "tables">, now: number): string | undefined {
  const ids = waitersOnShift(db, now);
  const load = new Map(ids.map((id) => [id, 0]));
  for (const t of Object.values(db.tables)) if (t.serverId && load.has(t.serverId) && isOccupied(t)) load.set(t.serverId, load.get(t.serverId)! + 1);
  return [...load.entries()].sort((a, b) => a[1] - b[1])[0]?.[0];
}

/**
 * The kitchen screen's pure model: which orders are tickets, which lines a ticket shows at a station,
 * which lane it sits in, its SLA, the all-day counts and the expo progress. No React, no store: unit-testable.
 *
 * Rounds: lines fired together share a `sentAt`. A ticket shows the rounds that still have work (so a
 * dessert fired after the mains were served is a new ticket), or the last round once everything is done.
 *
 * Combos: a combo line belongs to the station of its first item (that is where it is struck and bumped);
 * it also appears at every station one of its chosen items is cooked at, showing only that station's items.
 */
import type { Course, Db, Localized, MenuItem, Order, OrderLine, OrderStatus } from "@/mock/types";

export type Lane = "new" | "cooking" | "ready";
export const lanes: Lane[] = ["new", "cooking", "ready"];
export type KdsView = "lanes" | "grid" | "expo";
export const views: KdsView[] = ["lanes", "grid", "expo"];

export const ALL = "all";
export const EXPO = "expo";
/** "All" and the expo station see every line. */
export const seesAll = (station: string) => station === ALL || station === EXPO;

/** Orders the kitchen is working on (approved, cooking, or done and waiting at the pass). */
export const KITCHEN_STATUSES: OrderStatus[] = ["accepted", "preparing", "ready"];

type Items = Record<string, MenuItem>;
export type Sla = { warn: number; late: number };
export type SlaTable = Record<string, Sla>;

export function slaTable(stations: Db["stations"], kitchenSla: Db["settings"]["kitchenSla"]): SlaTable {
  const out: SlaTable = {};
  for (const st of Object.values(stations)) {
    const s = kitchenSla[st.id] ?? kitchenSla.default;
    out[st.id] = { warn: st.slaWarnMin ?? s.warn, late: st.slaLateMin ?? s.late };
  }
  out[ALL] = kitchenSla.default ?? { warn: 8, late: 15 };
  return out;
}

export const stationOfItem = (items: Items, itemId: string, fallback: string) => items[itemId]?.stationId ?? fallback;

/** Every station a line is cooked at (a combo can span several). */
export function lineStations(l: OrderLine, items: Items): string[] {
  if (!l.comboChoices?.length) return [l.stationId];
  return [...new Set(l.comboChoices.map((c) => stationOfItem(items, c.itemId, l.stationId)))];
}

export function lineAt(l: OrderLine, station: string, items: Items): boolean {
  if (seesAll(station) || l.stationId === station) return true;
  return !!l.comboChoices?.some((c) => stationOfItem(items, c.itemId, l.stationId) === station);
}

/** The lines a ticket shows at a station. */
export function ticketLines(o: Order, station: string, items: Items): OrderLine[] {
  const sent = o.lines.filter((l) => l.sentAt && !l.voided && lineAt(l, station, items));
  if (!sent.length) return sent;
  const open = new Set<string>();
  for (const l of sent) if (l.kdsState !== "done") open.add(l.sentAt!);
  if (open.size) return sent.filter((l) => open.has(l.sentAt!));
  let last = "";
  for (const l of sent) if (l.sentAt! > last) last = l.sentAt!;
  return sent.filter((l) => l.sentAt === last);
}

export function laneOf(lines: OrderLine[]): Lane {
  let done = 0;
  let cooking = 0;
  for (const l of lines) {
    if (l.kdsState === "done") done++;
    else if (l.kdsState === "cooking") cooking++;
  }
  if (done === lines.length) return "ready";
  return cooking || done ? "cooking" : "new";
}

/** The worst (tightest) thresholds among the stations a ticket's open lines are cooked at. */
export function ticketSla(lines: OrderLine[], station: string, sla: SlaTable, items: Items): Sla {
  if (!seesAll(station)) return sla[station] ?? sla[ALL];
  const open = lines.filter((l) => l.kdsState !== "done");
  let warn = Infinity;
  let late = Infinity;
  for (const l of open.length ? open : lines)
    for (const s of lineStations(l, items)) {
      const x = sla[s] ?? sla[ALL];
      warn = Math.min(warn, x.warn);
      late = Math.min(late, x.late);
    }
  return Number.isFinite(warn) ? { warn, late } : sla[ALL];
}

/** The course a ticket is about now: the most recently fired one, with when it was fired. */
export function firedCourse(lines: OrderLine[]): { course: Course; at: string } | null {
  let best: OrderLine | null = null;
  for (const l of lines) if (!best || l.sentAt! > best.sentAt! || (l.sentAt === best.sentAt && courseRank[l.course] > courseRank[best.course])) best = l;
  return best ? { course: best.course, at: best.sentAt! } : null;
}
const courseRank: Record<Course, number> = { drink: 0, starter: 1, main: 2, dessert: 3 };

export interface Ticket {
  id: string;
  order: Order;
  lane: Lane;
  /** When the ticket's round was fired (its clock starts here). */
  since: string;
  warn: number;
  late: number;
  /** Rough height, for balancing the masonry columns. */
  weight: number;
  /** Lines still to cook. */
  open: number;
  /** Key under which a ready ticket is cleared from this screen. */
  clearKey: string;
}

export const clearKey = (station: string, orderId: string, since: string) => `${station}|${orderId}|${since}`;

export function kitchenOrders(orders: Db["orders"]): Order[] {
  const out: Order[] = [];
  for (const o of Object.values(orders)) if (KITCHEN_STATUSES.includes(o.status)) out.push(o);
  return out;
}

function weightOf(lines: OrderLine[], station: string, items: Items): number {
  let w = 5;
  for (const l of lines) {
    w += 1.4 + l.modifiers.length * 0.8 + (l.note ? 0.8 : 0);
    if (l.comboChoices) w += l.comboChoices.filter((c) => seesAll(station) || stationOfItem(items, c.itemId, l.stationId) === station).length * 0.9;
  }
  return w;
}

export function buildTickets(orders: Order[], items: Items, station: string, sla: SlaTable, cleared: ReadonlySet<string>): Ticket[] {
  const out: Ticket[] = [];
  for (const o of orders) {
    const lines = ticketLines(o, station, items);
    if (!lines.length) continue;
    const lane = laneOf(lines);
    let since = lines[0].sentAt!;
    let open = 0;
    for (const l of lines) {
      if (l.sentAt! < since) since = l.sentAt!;
      if (l.kdsState !== "done") open++;
    }
    const key = clearKey(station, o.id, since);
    if (lane === "ready" && cleared.has(key)) continue;
    const s = ticketSla(lines, station, sla, items);
    out.push({ id: o.id, order: o, lane, since, warn: s.warn, late: s.late, weight: weightOf(lines, station, items), open, clearKey: key });
  }
  return out.sort((a, b) => a.since.localeCompare(b.since) || a.order.number - b.order.number);
}

export const ageMin = (since: string, now: number) => (now - new Date(since).getTime()) / 60_000;
export const isLateTicket = (t: Ticket, now: number) => t.lane !== "ready" && ageMin(t.since, now) >= t.late;

/** Valid lane moves for drag and drop. */
export function canMove(from: Lane, to: Lane): boolean {
  return from !== to && !(from === "new" && to === "new");
}

/** Average ticket time today at a station, in minutes (fired → last line done, per round). */
export function averageTicketMinutes(orders: Db["orders"], items: Items, station: string, sinceIso: string): number | null {
  let sum = 0;
  let n = 0;
  for (const o of Object.values(orders)) {
    if (o.createdAt < sinceIso || o.status === "cancelled") continue;
    // Per round (lines fired together): when its last line was done. Lines from the opening seed carry no
    // doneAt; the order's ready time stands in for them.
    const rounds = new Map<string, { done: string; open: boolean }>();
    for (const l of o.lines) {
      if (!l.sentAt || l.voided || !lineAt(l, station, items)) continue;
      const r = rounds.get(l.sentAt) ?? { done: "", open: false };
      const at = l.kdsState === "done" ? (l.doneAt ?? o.readyAt ?? "") : "";
      if (!at) r.open = true;
      else if (at > r.done) r.done = at;
      rounds.set(l.sentAt, r);
    }
    for (const [sent, r] of rounds) {
      if (r.open || !r.done) continue;
      const m = (new Date(r.done).getTime() - new Date(sent).getTime()) / 60_000;
      if (m > 0 && m < 120) {
        sum += m;
        n++;
      }
    }
  }
  return n ? sum / n : null;
}

export type AllDayRow = { key: string; itemId?: string; name: Localized; qty: number };

/** Pending item counts at a station ("7 × Koobideh"), most first. Combos count their items. */
export function allDayCounts(tickets: Ticket[], items: Items, station: string): AllDayRow[] {
  const rows = new Map<string, AllDayRow>();
  const add = (itemId: string | undefined, name: Localized, qty: number) => {
    const key = itemId ?? name.en;
    const r = rows.get(key);
    if (r) r.qty += qty;
    else rows.set(key, { key, itemId, name, qty });
  };
  for (const t of tickets) {
    if (t.lane === "ready") continue;
    for (const l of ticketLines(t.order, station, items)) {
      if (l.kdsState === "done") continue;
      if (l.comboChoices?.length) {
        for (const c of l.comboChoices) if (seesAll(station) || stationOfItem(items, c.itemId, l.stationId) === station) add(c.itemId, items[c.itemId]?.name ?? c.nameSnapshot, l.qty);
      } else add(l.itemId, l.nameSnapshot, l.qty);
    }
  }
  return [...rows.values()].sort((a, b) => b.qty - a.qty || a.name.en.localeCompare(b.name.en));
}

export const lineHasItem = (l: OrderLine, itemKey: string) => l.itemId === itemKey || l.nameSnapshot.en === itemKey || !!l.comboChoices?.some((c) => c.itemId === itemKey);

/** True when a ticket has the item (directly or inside a combo) among its lines at the station. */
export function ticketHasItem(o: Order, station: string, items: Items, itemKey: string): boolean {
  return ticketLines(o, station, items).some((l) => lineHasItem(l, itemKey));
}

export type StationState = "queued" | "cooking" | "done";

/** Each station's progress on an order's current round, in station order (for the expo view). */
export function stationProgress(o: Order, items: Items, stationOrder: string[]): { stationId: string; state: StationState }[] {
  const by = new Map<string, StationState[]>();
  for (const l of ticketLines(o, ALL, items)) {
    for (const s of lineStations(l, items)) {
      const list = by.get(s) ?? [];
      list.push(l.kdsState);
      by.set(s, list);
    }
  }
  const out: { stationId: string; state: StationState }[] = [];
  for (const s of stationOrder) {
    const states = by.get(s);
    if (!states) continue;
    out.push({ stationId: s, state: states.every((x) => x === "done") ? "done" : states.some((x) => x !== "queued") ? "cooking" : "queued" });
  }
  return out;
}

/** "+" for additions and choices, "–" for less of something, "no" for removals. */
export function modPrefix(name: Localized): "+" | "–" | "no" {
  if (/^(no|without|hold)\b/i.test(name.en) || name.fa.startsWith("بدون")) return "no";
  if (/^(less|light|half|easy)\b/i.test(name.en) || name.fa.startsWith("کم")) return "–";
  return "+";
}

/** Splits tickets into `cols` columns, each next ticket going to the shortest column (reading order is kept). */
export function distribute<T extends { weight: number }>(list: T[], cols: number): T[][] {
  const n = Math.max(1, cols);
  const out: T[][] = Array.from({ length: n }, () => []);
  const h = new Array<number>(n).fill(0);
  for (const t of list) {
    let k = 0;
    for (let i = 1; i < n; i++) if (h[i] < h[k] - 0.5) k = i;
    out[k].push(t);
    h[k] += t.weight;
  }
  return out;
}

/** Shares `total` card columns between lanes by how many tickets each holds (each lane gets at least one). */
export function allocateColumns(counts: number[], total: number): number[] {
  const cols = counts.map(() => 1);
  let left = Math.max(0, total - counts.length);
  while (left > 0) {
    let best = -1;
    let bestLoad = 1;
    counts.forEach((c, i) => {
      const load = c / cols[i];
      if (cols[i] < c && load > bestLoad) {
        best = i;
        bestLoad = load;
      }
    });
    if (best < 0) break;
    cols[best]++;
    left--;
  }
  return cols;
}

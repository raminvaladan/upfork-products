/**
 * Order facts: one flat, precomputed record per order, sorted by the time the order was placed, so any
 * date range is a binary search away. Everything is memoized on object identity:
 *
 * - facts per Order object (Immer keeps unchanged orders identical, so a live update re-reads one order),
 * - the sorted index per `db.orders` collection reference,
 * - range slices and aggregates per index (cleared when the collection changes).
 *
 * Money is integer minor units. "Net sales" is the order's value after discounts, before tax, service
 * charge and tips — the same formula in tax-inclusive and tax-exclusive stores:
 *   total = net + tax + service + tip + rounding.
 */
import type { Channel, Order, Totals } from "@/mock/types";
import type { Range } from "@/lib/ranges";
import { dateKey } from "@/lib/time";

export type FactKind = "done" | "refunded" | "cancelled" | "open";

export type OrderFact = {
  o: Order;
  /** When the order was placed (ms). Every range filter uses this. */
  t: number;
  hour: number;
  /** Minutes after local midnight. */
  minute: number;
  weekday: number;
  day: string;
  kind: FactKind;
  channel: Channel;
  net: number;
  discounts: number;
  tax: number;
  service: number;
  tip: number;
  rounding: number;
  total: number;
  /** Guests seated (dine-in and QR orders), 0 otherwise. */
  covers: number;
  /** Kitchen time: accepted → ready, in minutes. */
  prep?: number;
  /** Table time: placed → closed, in minutes (dine-in and QR, completed). */
  turn?: number;
};

export const netOf = (t: Totals) => t.total - t.tax - t.serviceCharge - t.tip - t.rounding;
export const discountsOf = (t: Totals) => t.lineDiscounts + t.orderDiscounts;

const kindOf = (o: Order): FactKind | null => {
  switch (o.status) {
    case "completed":
      return "done";
    case "refunded":
      return "refunded";
    case "cancelled":
      return "cancelled";
    case "draft":
    case "held":
      return null;
    default:
      return "open";
  }
};

const factCache = new WeakMap<Order, OrderFact | null>();

export function factOf(o: Order): OrderFact | null {
  const hit = factCache.get(o);
  if (hit !== undefined) return hit;
  const kind = kindOf(o);
  if (!kind) {
    factCache.set(o, null);
    return null;
  }
  const d = new Date(o.createdAt);
  const t = d.getTime();
  const seated = o.channel === "dine_in" || o.channel === "qr";
  const accepted = o.acceptedAt ? new Date(o.acceptedAt).getTime() : 0;
  const ready = o.readyAt ? new Date(o.readyAt).getTime() : 0;
  const closed = o.closedAt ? new Date(o.closedAt).getTime() : 0;
  const f: OrderFact = {
    o,
    t,
    hour: d.getHours(),
    minute: d.getHours() * 60 + d.getMinutes(),
    weekday: d.getDay(),
    day: dateKey(d),
    kind,
    channel: o.channel,
    net: netOf(o.totals),
    discounts: discountsOf(o.totals),
    tax: o.totals.tax,
    service: o.totals.serviceCharge,
    tip: o.totals.tip,
    rounding: o.totals.rounding,
    total: o.totals.total,
    covers: seated && kind !== "cancelled" ? (o.guests ?? 0) : 0,
    prep: accepted && ready && ready > accepted ? (ready - accepted) / 60_000 : undefined,
    turn: seated && kind === "done" && closed > t ? (closed - t) / 60_000 : undefined,
  };
  factCache.set(o, f);
  return f;
}

export type OrderIndex = {
  list: OrderFact[];
  /** Per-index memo of slices and aggregates; dropped with the index when the orders change. */
  memo: Map<string, unknown>;
};

const indexCache = new WeakMap<object, OrderIndex>();

/** The sorted fact list for an orders collection (memoized on the collection reference). */
export function indexOrders(orders: Record<string, Order>): OrderIndex {
  const hit = indexCache.get(orders);
  if (hit) return hit;
  const list: OrderFact[] = [];
  for (const id in orders) {
    const f = factOf(orders[id]);
    if (f) list.push(f);
  }
  list.sort((a, b) => a.t - b.t);
  const idx: OrderIndex = { list, memo: new Map() };
  indexCache.set(orders, idx);
  return idx;
}

/** Memoizes `fn` on an index under `key`. The memo is small and bounded (ranges move with the clock). */
export function memo<T>(idx: { memo: Map<string, unknown> }, key: string, fn: () => T): T {
  if (idx.memo.has(key)) return idx.memo.get(key) as T;
  if (idx.memo.size > 160) idx.memo.clear();
  const v = fn();
  idx.memo.set(key, v);
  return v;
}

const lowerBound = (list: OrderFact[], t: number) => {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

export const rangeKey = (r: Range) => `${r.from}-${r.to}`;

/** Orders placed in [from, to). */
export function factsIn(idx: OrderIndex, r: Range): OrderFact[] {
  return memo(idx, `in:${rangeKey(r)}`, () => idx.list.slice(lowerBound(idx.list, r.from), lowerBound(idx.list, r.to)));
}

export type FactFilter = { channel?: Channel | null; branch?: string | null };

export const filterKey = (f: FactFilter) => `${f.channel ?? "*"}|${f.branch ?? "*"}`;

/** Orders placed in the range that match the channel / branch filter. */
export function filteredFacts(idx: OrderIndex, r: Range, f: FactFilter = {}): OrderFact[] {
  const all = factsIn(idx, r);
  if (!f.channel && !f.branch) return all;
  return memo(idx, `f:${rangeKey(r)}:${filterKey(f)}`, () => all.filter((x) => (!f.channel || x.channel === f.channel) && (!f.branch || x.o.branchId === f.branch)));
}

/** The earliest order time in the index (where the data starts). */
export const firstOrderTime = (idx: OrderIndex) => idx.list[0]?.t ?? 0;

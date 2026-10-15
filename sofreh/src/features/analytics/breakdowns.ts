/**
 * Breakdowns of a range of orders: by dish, category, channel, source, staff member, table and zone;
 * discounts and taxes. Pure functions over order facts (and the menu / floor for names and costs).
 */
import { lineTotal } from "@/lib/order-math";
import type { Channel, DiningTable, MenuItem, OrderSource, Zone } from "@/mock/types";
import type { OrderFact } from "./facts";

const sold = (f: OrderFact) => f.kind === "done";

/* ───────────── Dishes and categories ───────────── */

export type ItemStat = { itemId: string; qty: number; revenue: number; cost: number; margin: number; orders: number };

/**
 * Quantity, revenue (line value before order discounts), food cost and margin per dish, over completed
 * orders. A combo line counts once for every dish in it, its price shared in proportion to list prices.
 */
export function byItem(facts: readonly OrderFact[], items: Record<string, MenuItem>): ItemStat[] {
  const map = new Map<string, ItemStat>();
  const seen = new Set<string>();
  const add = (itemId: string, qty: number, revenue: number, orderId: string) => {
    const item = items[itemId];
    if (!item) return;
    let s = map.get(itemId);
    if (!s) map.set(itemId, (s = { itemId, qty: 0, revenue: 0, cost: 0, margin: 0, orders: 0 }));
    s.qty += qty;
    s.revenue += revenue;
    s.cost += (item.cost?.amount ?? 0) * qty;
    const k = `${orderId}:${itemId}`;
    if (!seen.has(k)) {
      seen.add(k);
      s.orders++;
    }
  };
  for (const f of facts) {
    if (!sold(f)) continue;
    for (const l of f.o.lines) {
      if (l.voided) continue;
      const value = lineTotal(l);
      if (l.comboChoices?.length) {
        const list = l.comboChoices.map((c) => items[c.itemId]?.price.amount ?? 0);
        const sum = list.reduce((a, b) => a + b, 0) || 1;
        let left = value;
        l.comboChoices.forEach((c, i) => {
          const share = i === l.comboChoices!.length - 1 ? left : Math.round((value * list[i]) / sum);
          left -= share;
          add(c.itemId, l.qty, share, f.o.id);
        });
      } else if (l.itemId) add(l.itemId, l.qty, value, f.o.id);
    }
  }
  const out = [...map.values()];
  for (const s of out) s.margin = s.revenue - s.cost;
  return out;
}

export type CategoryStat = { categoryId: string; qty: number; revenue: number; cost: number; margin: number };

export function byCategory(stats: readonly ItemStat[], items: Record<string, MenuItem>): CategoryStat[] {
  const map = new Map<string, CategoryStat>();
  for (const s of stats) {
    const cat = items[s.itemId]?.categoryId;
    if (!cat) continue;
    let c = map.get(cat);
    if (!c) map.set(cat, (c = { categoryId: cat, qty: 0, revenue: 0, cost: 0, margin: 0 }));
    c.qty += s.qty;
    c.revenue += s.revenue;
    c.cost += s.cost;
    c.margin += s.margin;
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

/** Running share for a Pareto chart: rows sorted by value with their cumulative share (0–1). */
export function pareto<T>(rows: readonly T[], value: (r: T) => number): { row: T; value: number; share: number; cumulative: number }[] {
  const sorted = [...rows].sort((a, b) => value(b) - value(a));
  const total = sorted.reduce((s, r) => s + value(r), 0) || 1;
  let run = 0;
  return sorted.map((row) => {
    const v = value(row);
    run += v;
    return { row, value: v, share: v / total, cumulative: run / total };
  });
}

/* ───────────── Channels and sources ───────────── */

export type GroupStat<K extends string> = { key: K; orders: number; completed: number; net: number; covers: number; avgTicket: number; share: number };

function groupBy<K extends string>(facts: readonly OrderFact[], keyOf: (f: OrderFact) => K | undefined, keys: readonly K[] = []): GroupStat<K>[] {
  const map = new Map<K, GroupStat<K>>();
  const mk = (key: K) => ({ key, orders: 0, completed: 0, net: 0, covers: 0, avgTicket: 0, share: 0 });
  for (const k of keys) map.set(k, mk(k));
  let total = 0;
  for (const f of facts) {
    if (f.kind === "cancelled") continue;
    const k = keyOf(f);
    if (k === undefined) continue;
    let g = map.get(k);
    if (!g) map.set(k, (g = mk(k)));
    g.orders++;
    g.covers += f.covers;
    if (f.kind === "done") {
      g.completed++;
      g.net += f.net;
      total += f.net;
    }
  }
  const out = [...map.values()];
  for (const g of out) {
    g.avgTicket = g.completed ? g.net / g.completed : 0;
    g.share = total ? g.net / total : 0;
  }
  return out;
}

export const CHANNELS: Channel[] = ["dine_in", "takeaway", "delivery", "qr"];
export const SOURCES: OrderSource[] = ["pos", "qr", "phone", "platform"];

export const byChannel = (facts: readonly OrderFact[]) => groupBy(facts, (f) => f.channel, CHANNELS);
export const bySource = (facts: readonly OrderFact[]) => groupBy(facts, (f) => f.o.source, SOURCES);
/** Delivery platforms ("Delivery platform A"…) as written on the orders. */
export const byPlatform = (facts: readonly OrderFact[]) => groupBy(facts, (f) => f.o.delivery?.platform);

/* ───────────── Staff ───────────── */

export type StaffStat = { staffId: string; orders: number; net: number; covers: number; tips: number; voids: number; voidValue: number; avgTicket: number; completed: number };

export function byStaff(facts: readonly OrderFact[]): StaffStat[] {
  const map = new Map<string, StaffStat>();
  for (const f of facts) {
    if (f.kind === "cancelled") continue;
    const id = f.o.serverId;
    let s = map.get(id);
    if (!s) map.set(id, (s = { staffId: id, orders: 0, net: 0, covers: 0, tips: 0, voids: 0, voidValue: 0, avgTicket: 0, completed: 0 }));
    s.orders++;
    s.covers += f.covers;
    for (const l of f.o.lines)
      if (l.voided) {
        s.voids += l.qty;
        s.voidValue += (l.unitPrice + l.modifiers.reduce((a, m) => a + m.priceDelta * (m.qty ?? 1), 0)) * l.qty;
      }
    if (f.kind === "done") {
      s.completed++;
      s.net += f.net;
      s.tips += f.tip;
    }
  }
  const out = [...map.values()];
  for (const s of out) s.avgTicket = s.completed ? s.net / s.completed : 0;
  return out.sort((a, b) => b.net - a.net);
}

/* ───────────── Tables and zones ───────────── */

export type TableStat = { tableId: string; orders: number; net: number; covers: number; turns: number; turnAvg: number };

export function byTable(facts: readonly OrderFact[]): TableStat[] {
  const map = new Map<string, TableStat & { turnSum: number }>();
  for (const f of facts) {
    if (f.kind !== "done" || !f.o.tableIds?.length) continue;
    const id = f.o.tableIds[0];
    let s = map.get(id);
    if (!s) map.set(id, (s = { tableId: id, orders: 0, net: 0, covers: 0, turns: 0, turnAvg: 0, turnSum: 0 }));
    s.orders++;
    s.net += f.net;
    s.covers += f.covers;
    if (f.turn !== undefined) {
      s.turns++;
      s.turnSum += f.turn;
    }
  }
  return [...map.values()].map(({ turnSum, ...s }) => ({ ...s, turnAvg: s.turns ? turnSum / s.turns : 0 }));
}

export type ZoneStat = { zoneId: string; tables: number; seats: number; orders: number; net: number; covers: number; turnAvg: number; seatHours: number; perSeatHour: number };

/** Turn time and revenue per seat-hour by zone. `openHours` = hours the room was open in the range. */
export function byZone(tableStats: readonly TableStat[], tables: Record<string, DiningTable>, zones: Record<string, Zone>, openHours: number): ZoneStat[] {
  const out = new Map<string, ZoneStat & { turnSum: number; turns: number }>();
  for (const z of Object.values(zones)) out.set(z.id, { zoneId: z.id, tables: 0, seats: 0, orders: 0, net: 0, covers: 0, turnAvg: 0, seatHours: 0, perSeatHour: 0, turnSum: 0, turns: 0 });
  for (const t of Object.values(tables)) {
    const z = out.get(t.zoneId);
    if (!z || t.status === "out_of_service") continue;
    z.tables++;
    z.seats += t.seats;
  }
  for (const s of tableStats) {
    const z = out.get(tables[s.tableId]?.zoneId ?? "");
    if (!z) continue;
    z.orders += s.orders;
    z.net += s.net;
    z.covers += s.covers;
    z.turns += s.turns;
    z.turnSum += s.turnAvg * s.turns;
  }
  return [...out.values()].map(({ turnSum, turns, ...z }) => {
    const seatHours = z.seats * openHours;
    return { ...z, turnAvg: turns ? turnSum / turns : 0, seatHours, perSeatHour: seatHours ? z.net / seatHours : 0 };
  });
}

/* ───────────── Discounts and taxes ───────────── */

export type DiscountStat = { key: string; source: string; promotionId?: string; code?: string; label: { en: string; fa: string }; uses: number; amount: number; orderValue: number };

/** Every discount given on completed and refunded orders, by promotion / coupon / manual comp. */
export function byDiscount(facts: readonly OrderFact[]): DiscountStat[] {
  const map = new Map<string, DiscountStat>();
  const add = (key: string, d: { source: string; promotionId?: string; code?: string; label: { en: string; fa: string } }, amount: number, orderValue: number) => {
    let s = map.get(key);
    if (!s) map.set(key, (s = { key, source: d.source, promotionId: d.promotionId, code: d.code, label: d.label, uses: 0, amount: 0, orderValue: 0 }));
    s.uses++;
    s.amount += amount;
    s.orderValue += orderValue;
  };
  for (const f of facts) {
    if (f.kind !== "done" && f.kind !== "refunded") continue;
    for (const d of f.o.discounts) if (d.amount > 0) add(d.promotionId ?? `${d.source}:${d.label.en}`, d, d.amount, f.net);
    for (const l of f.o.lines) {
      const d = l.discount;
      if (!d || l.voided) continue;
      const gross = lineTotal(l);
      const amount = d.kind === "percent" ? Math.min(d.cap ?? Infinity, Math.round((gross * d.value) / 100)) : Math.min(gross, d.value);
      if (amount > 0) add(d.promotionId ?? `${d.source}:${d.label.en}`, d, amount, f.net);
    }
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

export type TaxStat = { taxClassId: string; name: { en: string; fa: string }; rate: number; base: number; amount: number; orders: number };

export function byTax(facts: readonly OrderFact[]): TaxStat[] {
  const map = new Map<string, TaxStat>();
  for (const f of facts) {
    if (f.kind !== "done") continue;
    for (const t of f.o.totals.taxes) {
      const key = `${t.taxClassId}:${t.rate}`;
      let s = map.get(key);
      if (!s) map.set(key, (s = { taxClassId: t.taxClassId, name: t.name, rate: t.rate, base: 0, amount: 0, orders: 0 }));
      s.base += t.base;
      s.amount += t.amount;
      s.orders++;
    }
  }
  return [...map.values()].sort((a, b) => b.rate - a.rate);
}

/** What sells with a dish: of the completed orders that have it, the share that also have each other dish. */
export function pairsWith(facts: readonly OrderFact[], itemId: string, limit = 2): { itemId: string; share: number; orders: number }[] {
  let base = 0;
  const counts = new Map<string, number>();
  for (const f of facts) {
    if (f.kind !== "done") continue;
    const ids = new Set(f.o.lines.filter((l) => !l.voided).flatMap((l) => (l.comboChoices?.length ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : [])));
    if (!ids.has(itemId)) continue;
    base++;
    for (const id of ids) if (id !== itemId) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, n]) => ({ itemId: id, orders: n, share: base ? n / base : 0 }));
}

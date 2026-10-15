/**
 * What we know about each guest, worked out from their orders and bookings: visits, spend, last visit,
 * no-shows; segments; tier progress. The summary covers every guest; the detail one guest's favourites and habits.
 */
import { DAY } from "@/lib/time";
import type { Customer, Db, LoyaltyProgram, Tier } from "@/mock/types";

export type Summary = { visits: number; spent: number; avg: number; last?: string; first?: string; noShows: number };
const empty = (): Summary => ({ visits: 0, spent: 0, avg: 0, noShows: 0 });

export function summaries(orders: Db["orders"], reservations: Db["reservations"]): Map<string, Summary> {
  const m = new Map<string, Summary>();
  const get = (id: string) => m.get(id) ?? (m.set(id, empty()), m.get(id)!);
  for (const o of Object.values(orders)) {
    if (!o.customerId || o.status === "cancelled" || o.status === "draft") continue;
    const s = get(o.customerId);
    s.visits++;
    s.spent += o.totals.total;
    if (!s.last || o.createdAt > s.last) s.last = o.createdAt;
    if (!s.first || o.createdAt < s.first) s.first = o.createdAt;
  }
  for (const r of Object.values(reservations)) if (r.customerId && r.status === "no_show") get(r.customerId).noShows++;
  for (const s of m.values()) s.avg = s.visits ? Math.round(s.spent / s.visits) : 0;
  return m;
}

export const SEGMENTS = ["all", "vip", "regulars", "new", "atRisk"] as const;
export type Segment = (typeof SEGMENTS)[number];

export function inSegment(c: Customer, s: Summary | undefined, seg: Segment, now: number): boolean {
  switch (seg) {
    case "all":
      return true;
    case "vip":
      return c.tags.includes("VIP") || c.tier === "saffron";
    case "regulars":
      return (s?.visits ?? 0) >= 8 && !!s?.last && now - new Date(s.last).getTime() <= 45 * DAY;
    case "new":
      return now - new Date(s?.first ?? c.createdAt).getTime() <= 30 * DAY;
    case "atRisk":
      return (s?.visits ?? 0) >= 2 && !!s?.last && now - new Date(s.last).getTime() > 45 * DAY;
  }
}

const ORDER: Tier[] = ["bronze", "silver", "gold", "saffron"];

/** The next tier and how far along the guest is, by lifetime spend. */
export function tierProgress(program: LoyaltyProgram, tier: Tier, spent: number) {
  const i = ORDER.indexOf(tier);
  const next = program.tiers.find((t) => t.tier === ORDER[i + 1]);
  const here = program.tiers.find((t) => t.tier === tier);
  if (!next) return { next: null, pct: 1, left: 0 };
  const from = here?.threshold ?? 0;
  return { next: next.tier, pct: Math.max(0, Math.min(1, (spent - from) / Math.max(1, next.threshold - from))), left: Math.max(0, next.threshold - spent) };
}

export type Detail = { dishes: { itemId: string; count: number }[]; tables: { tableId: string; count: number }[]; hours: number[]; weekdays: number[]; months: { key: string; visits: number }[] };

export function detailOf(orders: Db["orders"], id: string, now: number): Detail {
  const dishes = new Map<string, number>();
  const tables = new Map<string, number>();
  const hours = Array(24).fill(0) as number[];
  const weekdays = Array(7).fill(0) as number[];
  const months = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    months.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, 0);
  }
  for (const o of Object.values(orders)) {
    if (o.customerId !== id || o.status === "cancelled" || o.status === "draft") continue;
    for (const l of o.lines) if (l.itemId && !l.voided) dishes.set(l.itemId, (dishes.get(l.itemId) ?? 0) + l.qty);
    for (const t of o.tableIds ?? []) tables.set(t, (tables.get(t) ?? 0) + 1);
    const at = new Date(o.createdAt);
    hours[at.getHours()]++;
    weekdays[at.getDay()]++;
    const k = o.createdAt.slice(0, 7);
    if (months.has(k)) months.set(k, months.get(k)! + 1);
  }
  return {
    dishes: [...dishes].map(([itemId, count]) => ({ itemId, count })).sort((a, b) => b.count - a.count),
    tables: [...tables].map(([tableId, count]) => ({ tableId, count })).sort((a, b) => b.count - a.count),
    hours,
    weekdays,
    months: [...months].map(([key, visits]) => ({ key, visits })),
  };
}

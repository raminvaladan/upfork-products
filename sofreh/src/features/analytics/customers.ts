/**
 * Guests: new vs returning in a range, monthly retention cohorts and the top guests by spend.
 * "New" means the guest's first order on record falls in the range.
 */
import type { Range } from "@/lib/ranges";
import { memo, type OrderFact, type OrderIndex } from "./facts";

/** First order time per known guest, over everything on record. */
export function firstVisits(idx: OrderIndex): Map<string, number> {
  return memo(idx, "firstVisits", () => {
    const out = new Map<string, number>();
    for (const f of idx.list) {
      const id = f.o.customerId;
      if (!id || f.kind === "cancelled") continue;
      if (!out.has(id)) out.set(id, f.t);
    }
    return out;
  });
}

export type GuestMix = { newGuests: number; returning: number; newOrders: number; returningOrders: number; anonymousOrders: number; newNet: number; returningNet: number; anonymousNet: number };

export function guestMix(facts: readonly OrderFact[], first: Map<string, number>, range: Range): GuestMix {
  const m: GuestMix = { newGuests: 0, returning: 0, newOrders: 0, returningOrders: 0, anonymousOrders: 0, newNet: 0, returningNet: 0, anonymousNet: 0 };
  const seen = new Set<string>();
  for (const f of facts) {
    if (f.kind === "cancelled") continue;
    const net = f.kind === "done" ? f.net : 0;
    const id = f.o.customerId;
    if (!id) {
      m.anonymousOrders++;
      m.anonymousNet += net;
      continue;
    }
    const isNew = (first.get(id) ?? 0) >= range.from;
    if (isNew) {
      m.newOrders++;
      m.newNet += net;
    } else {
      m.returningOrders++;
      m.returningNet += net;
    }
    if (!seen.has(id)) {
      seen.add(id);
      if (isNew) m.newGuests++;
      else m.returning++;
    }
  }
  return m;
}

export type Cohort = { key: string; t: number; size: number; /** share of the cohort that ordered in month +k (k = 0…) */ retention: number[] };

/**
 * Guests grouped by the calendar month of their first order (`monthKey` returns a sortable key such as
 * "1405-07" in the Jalali calendar); for each later month, the share of the cohort that came back.
 */
export function cohorts(idx: OrderIndex, monthKey: (t: number) => string, calendar = "gregorian"): Cohort[] {
  return memo(idx, `cohorts:${calendar}`, () => {
    const months: string[] = [];
    const monthStart = new Map<string, number>();
    const visits = new Map<string, Set<string>>();
    for (const f of idx.list) {
      const k = monthKey(f.t);
      if (!monthStart.has(k)) {
        monthStart.set(k, f.t);
        months.push(k);
      }
      const id = f.o.customerId;
      if (!id || f.kind === "cancelled") continue;
      (visits.get(id) ?? visits.set(id, new Set()).get(id)!).add(k);
    }
    months.sort();
    const pos = new Map(months.map((k, i) => [k, i]));
    const groups = new Map<string, Set<string>[]>();
    for (const [id, set] of visits) {
      const list = [...set].sort();
      const first = list[0];
      let g = groups.get(first);
      if (!g) groups.set(first, (g = months.slice(pos.get(first)!).map(() => new Set<string>())));
      for (const k of list) g[pos.get(k)! - pos.get(first)!].add(id);
    }
    return months
      .filter((k) => groups.has(k))
      .map((k) => {
        const g = groups.get(k)!;
        const size = g[0].size;
        return { key: k, t: monthStart.get(k)!, size, retention: g.map((s) => (size ? s.size / size : 0)) };
      });
  });
}

export type GuestStat = { customerId: string; orders: number; net: number; lastT: number; avgTicket: number };

export function topGuests(facts: readonly OrderFact[], limit = 10): GuestStat[] {
  const map = new Map<string, GuestStat>();
  for (const f of facts) {
    const id = f.o.customerId;
    if (!id || f.kind !== "done") continue;
    let g = map.get(id);
    if (!g) map.set(id, (g = { customerId: id, orders: 0, net: 0, lastT: 0, avgTicket: 0 }));
    g.orders++;
    g.net += f.net;
    g.lastT = Math.max(g.lastT, f.t);
  }
  const out = [...map.values()];
  for (const g of out) g.avgTicket = g.orders ? g.net / g.orders : 0;
  return out.sort((a, b) => b.net - a.net).slice(0, limit);
}

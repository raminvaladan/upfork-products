/**
 * Range totals. The sales waterfall reconciles exactly:
 *   gross − discounts − refunds = net
 *   net + tax + service + tips + rounding = collected (Σ completed orders' totals)
 */
import type { OrderFact } from "./facts";

export type Summary = {
  /** Orders placed (open, completed and refunded; cancelled ones are counted apart). */
  orders: number;
  completed: number;
  open: number;
  cancelled: number;
  refundedCount: number;
  gross: number;
  discounts: number;
  refunds: number;
  net: number;
  tax: number;
  service: number;
  tips: number;
  rounding: number;
  collected: number;
  covers: number;
  /** Net sales per completed order. */
  avgTicket: number;
  /** Average kitchen time (minutes) over orders with one. */
  avgPrep: number;
  prepCount: number;
  /** Value of the open checks (not yet paid), net. */
  openValue: number;
};

export const emptySummary = (): Summary => ({
  orders: 0,
  completed: 0,
  open: 0,
  cancelled: 0,
  refundedCount: 0,
  gross: 0,
  discounts: 0,
  refunds: 0,
  net: 0,
  tax: 0,
  service: 0,
  tips: 0,
  rounding: 0,
  collected: 0,
  covers: 0,
  avgTicket: 0,
  avgPrep: 0,
  prepCount: 0,
  openValue: 0,
});

export function summarize(facts: readonly OrderFact[]): Summary {
  const s = emptySummary();
  let prepSum = 0;
  for (const f of facts) {
    if (f.kind === "cancelled") {
      s.cancelled++;
      continue;
    }
    s.orders++;
    s.covers += f.covers;
    if (f.prep !== undefined) {
      prepSum += f.prep;
      s.prepCount++;
    }
    if (f.kind === "open") {
      s.open++;
      s.openValue += f.net;
      continue;
    }
    s.gross += f.net + f.discounts;
    s.discounts += f.discounts;
    if (f.kind === "refunded") {
      s.refundedCount++;
      s.refunds += f.net;
      continue;
    }
    s.completed++;
    s.net += f.net;
    s.tax += f.tax;
    s.service += f.service;
    s.tips += f.tip;
    s.rounding += f.rounding;
    s.collected += f.total;
  }
  s.avgTicket = s.completed ? s.net / s.completed : 0;
  s.avgPrep = s.prepCount ? prepSum / s.prepCount : 0;
  return s;
}

/** Relative change a → b (0.12 = +12 %); undefined when there is nothing to compare with. */
export function change(current: number, previous: number | undefined): number | undefined {
  if (previous === undefined || !Number.isFinite(previous) || previous === 0) return undefined;
  return (current - previous) / Math.abs(previous);
}

/** A full summary for every day of the range (days with no orders included). */
export function dailySummaries(facts: readonly OrderFact[], days: readonly number[], dayKey: (t: number) => string): { t: number; key: string; s: Summary }[] {
  const groups = new Map<string, OrderFact[]>();
  for (const f of facts) (groups.get(f.day) ?? groups.set(f.day, []).get(f.day)!).push(f);
  return days.map((t) => {
    const key = dayKey(t);
    return { t, key, s: summarize(groups.get(key) ?? []) };
  });
}

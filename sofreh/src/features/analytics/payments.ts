/**
 * Payments by method over a range (by payment time), memoized on the payments collection reference.
 */
import type { Range } from "@/lib/ranges";
import type { Payment, PaymentMethod } from "@/mock/types";
import { memo, rangeKey } from "./facts";

export type PaymentFact = { p: Payment; t: number; refunded: number };
type PaymentIndex = { list: PaymentFact[]; memo: Map<string, unknown> };

const cache = new WeakMap<object, PaymentIndex>();

export function indexPayments(payments: Record<string, Payment>): PaymentIndex {
  const hit = cache.get(payments);
  if (hit) return hit;
  const list: PaymentFact[] = [];
  for (const id in payments) {
    const p = payments[id];
    list.push({ p, t: new Date(p.at).getTime(), refunded: p.refunds.reduce((s, r) => s + r.amount, 0) });
  }
  list.sort((a, b) => a.t - b.t);
  const idx = { list, memo: new Map() };
  cache.set(payments, idx);
  return idx;
}

export const PAYMENT_METHODS: PaymentMethod[] = ["card", "cash", "wallet", "qr", "gift_card", "points", "bank_transfer"];

export type MethodStat = { method: PaymentMethod; count: number; amount: number; tips: number; refunds: number; net: number; share: number; failed: number };

/** Amount taken per method (refunds subtracted; failed and pending payments counted apart). */
/** `filterId` names the `branchOrders` filter for the memo (e.g. the branch id). */
export function byMethod(payments: Record<string, Payment>, range: Range, branchOrders?: (orderId: string | undefined) => boolean, filterId = "*"): MethodStat[] {
  const idx = indexPayments(payments);
  return memo(idx, `m:${rangeKey(range)}:${branchOrders ? filterId : "*"}`, () => {
    const map = new Map<PaymentMethod, MethodStat>(PAYMENT_METHODS.map((m) => [m, { method: m, count: 0, amount: 0, tips: 0, refunds: 0, net: 0, share: 0, failed: 0 }]));
    let total = 0;
    for (const x of idx.list) {
      if (x.t < range.from || x.t >= range.to) continue;
      if (branchOrders && !branchOrders(x.p.orderId)) continue;
      const s = map.get(x.p.method)!;
      if (x.p.status === "failed" || x.p.status === "pending") {
        s.failed++;
        continue;
      }
      s.count++;
      s.amount += x.p.amount;
      s.tips += x.p.tip;
      s.refunds += x.refunded;
      s.net += x.p.amount - x.refunded;
      total += x.p.amount - x.refunded;
    }
    const out = [...map.values()];
    for (const s of out) s.share = total ? s.net / total : 0;
    return out.sort((a, b) => b.net - a.net);
  });
}

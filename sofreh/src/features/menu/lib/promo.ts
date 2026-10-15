/**
 * Promotions: their state (Active / Scheduled / Expired / Paused) at a moment, and what they did, read from
 * the orders whose discounts name them.
 */
import type { Order, Promotion } from "@/mock/types";
import { dateKey } from "@/lib/time";

export type PromoState = "active" | "scheduled" | "expired" | "paused";

export function promoState(p: Promotion, now: number, used = 0): PromoState {
  const iso = new Date(now).toISOString();
  if (p.endsAt && iso > p.endsAt) return "expired";
  if (p.usageLimit !== undefined && used >= p.usageLimit) return "expired";
  if (!p.active) return "paused";
  if (p.startsAt && iso < p.startsAt) return "scheduled";
  return "active";
}

export const promoTone = { active: "success", scheduled: "info", expired: "neutral", paused: "warning" } as const;

export const isAutomatic = (p: Promotion) => p.kind !== "coupon";

export type PromoStats = {
  /** Orders that used it. */
  uses: number;
  /** Total discount given (minor units, positive). */
  discount: number;
  /** Net sales of the orders that used it. */
  sales: number;
  /** Uses per day key ("YYYY-MM-DD"). */
  byDay: Map<string, { uses: number; discount: number }>;
};

const counted = (o: Order) => o.status !== "cancelled" && o.status !== "draft" && o.status !== "held";

/** One pass over the orders: every promotion's uses, discount and sales. */
export function promoStats(orders: Record<string, Order>): Map<string, PromoStats> {
  const out = new Map<string, PromoStats>();
  for (const o of Object.values(orders)) {
    if (!counted(o) || !o.discounts.length) continue;
    for (const disc of o.discounts) {
      if (!disc.promotionId) continue;
      let s = out.get(disc.promotionId);
      if (!s) out.set(disc.promotionId, (s = { uses: 0, discount: 0, sales: 0, byDay: new Map() }));
      s.uses += 1;
      s.discount += disc.amount;
      s.sales += o.totals.subtotal - o.totals.lineDiscounts - o.totals.orderDiscounts;
      const day = dateKey(new Date(o.createdAt));
      const b = s.byDay.get(day) ?? { uses: 0, discount: 0 };
      b.uses += 1;
      b.discount += disc.amount;
      s.byDay.set(day, b);
    }
  }
  return out;
}

/** Average subtotal of orders with and without a promotion, over the promotion's live days. */
export function ticketWithWithout(orders: Record<string, Order>, promotionId: string): { with: number; without: number; withCount: number; withoutCount: number } {
  let wSum = 0;
  let wN = 0;
  let oSum = 0;
  let oN = 0;
  const days = new Set<string>();
  for (const o of Object.values(orders)) if (counted(o) && o.discounts.some((d) => d.promotionId === promotionId)) days.add(dateKey(new Date(o.createdAt)));
  for (const o of Object.values(orders)) {
    if (!counted(o) || !days.has(dateKey(new Date(o.createdAt)))) continue;
    if (o.discounts.some((d) => d.promotionId === promotionId)) {
      wSum += o.totals.subtotal;
      wN += 1;
    } else {
      oSum += o.totals.subtotal;
      oN += 1;
    }
  }
  return { with: wN ? Math.round(wSum / wN) : 0, without: oN ? Math.round(oSum / oN) : 0, withCount: wN, withoutCount: oN };
}

/** A tidy, readable coupon code from a name ("Family 15 %" → "FAMILY15"). */
export function codeFrom(name: string): string {
  return name
    .toUpperCase()
    .normalize("NFD")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
}

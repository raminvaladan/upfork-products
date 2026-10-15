/**
 * The "example order" in the promotion editor: a small cart run through the real pricing engine, step by
 * step, so a manager sees exactly what the guest will pay.
 */
import { computeTotals, discountAmount, inSchedule, promotionValue, validatePromotion, type CouponCheck, type PricedLine, type PromoLike } from "@/lib/pricing";
import { hhmm } from "@/lib/time";
import type { Channel, MenuItem, Promotion, Settings } from "@/mock/types";

export type ExampleLine = { itemId: string; qty: number };

const inScope = (p: Pick<Promotion, "scope">, item: MenuItem) => {
  const s = p.scope;
  if (!s || (!s.categoryIds?.length && !s.itemIds?.length)) return true;
  return !!s.categoryIds?.includes(item.categoryId) || !!s.itemIds?.includes(item.id);
};

/** A believable cart for a promotion: two dishes it applies to (two of the first for BOGO) and one it doesn't. */
export function sampleCart(p: Pick<Promotion, "scope" | "kind" | "minOrder">, items: Record<string, MenuItem>): ExampleLine[] {
  const live = Object.values(items)
    .filter((i) => i.active)
    .sort((a, b) => Number(b.badges.includes("bestseller")) - Number(a.badges.includes("bestseller")) || a.sortOrder - b.sortOrder);
  const scoped = live.filter((i) => inScope(p, i));
  const other = live.find((i) => !inScope(p, i));
  const lines: ExampleLine[] = [];
  if (scoped[0]) lines.push({ itemId: scoped[0].id, qty: p.kind === "bogo" ? 2 : 1 });
  if (scoped[1] && p.kind !== "bogo") lines.push({ itemId: scoped[1].id, qty: 1 });
  if (other) lines.push({ itemId: other.id, qty: 1 });
  // Make sure a minimum order is reachable in the example.
  const subtotal = lines.reduce((s, l) => s + (items[l.itemId]?.price.amount ?? 0) * l.qty, 0);
  if (p.minOrder && subtotal < p.minOrder && lines[0]) lines[0] = { ...lines[0], qty: lines[0].qty + Math.ceil((p.minOrder - subtotal) / Math.max(1, items[lines[0].itemId].price.amount)) };
  return lines;
}

/** The first moment, from `from`, that falls inside the promotion's schedule (for an example that applies). */
export function nextInSchedule(p: Pick<Promotion, "schedule">, from: number): number {
  if (!p.schedule?.length) return from;
  for (let m = 0; m < 7 * 24 * 60; m += 15) {
    const at = from + m * 60_000;
    const d = new Date(at);
    if (inSchedule(p.schedule, d.getDay(), hhmm(d))) return at;
  }
  return from;
}

export type ExampleResult = {
  at: number;
  lines: (PricedLine & { item: MenuItem; inScope: boolean })[];
  subtotal: number;
  check: CouponCheck;
  /** The part of the cart the discount is worked out on. */
  base: number;
  /** Before the cap (percent) or the free units (BOGO). */
  raw: number;
  discount: number;
  capped: boolean;
  totals: ReturnType<typeof computeTotals>;
};

export function runExample(p: Promotion, cart: ExampleLine[], items: Record<string, MenuItem>, settings: Pick<Settings, "taxClasses" | "taxInclusive">, channel: Channel, at: number): ExampleResult {
  const lines = cart
    .filter((l) => items[l.itemId] && l.qty > 0)
    .map((l, i) => {
      const item = items[l.itemId];
      return { id: `x${i}`, item, unitPrice: item.channelPrices?.[channel]?.amount ?? item.price.amount, qty: l.qty, modifiers: [], taxClassId: item.taxClassId, categoryId: item.categoryId, itemId: item.id, inScope: inScope(p, item) };
    });
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const d = new Date(at);
  const like = p as PromoLike;
  const check = validatePromotion({ ...like, used: 0 }, { channel, at: new Date(at).toISOString(), weekday: d.getDay(), time: hhmm(d), subtotal });
  const base = p.kind === "coupon" ? subtotal : lines.filter((l) => l.inScope).reduce((s, l) => s + l.unitPrice * l.qty, 0);
  let raw: number;
  let discount: number;
  if (p.kind === "combo_price") {
    raw = 0;
    discount = 0;
  } else if (p.kind === "bogo") {
    raw = promotionValue(like, lines);
    discount = raw;
  } else {
    raw = p.discount.type === "percent" ? Math.round((base * p.discount.value) / 100) : p.discount.value;
    discount = p.kind === "coupon" ? discountAmount({ kind: p.discount.type, value: p.discount.value, cap: p.discount.cap }, base) : promotionValue(like, lines);
  }
  if (!check.ok) discount = 0;
  const totals = computeTotals({
    lines,
    orderDiscounts: discount ? [{ kind: "amount", value: discount }] : [],
    taxRates: settings.taxClasses.map((t) => ({ id: t.id, rate: t.rate })),
    taxInclusive: settings.taxInclusive,
  });
  return { at, lines, subtotal, check, base, raw, discount, capped: p.discount.type === "percent" && p.discount.cap !== undefined && raw > p.discount.cap && check.ok, totals };
}

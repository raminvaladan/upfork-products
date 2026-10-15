/**
 * Pure helpers for the POS ticket: automatic promotions, coupons, service charge and the ticket's totals.
 * Every total the POS shows comes from `priceDraft`, which goes through `priceOrder` (the pricing engine).
 */
import { lineTotal, priceOrder, toPricedLine, type PricingCtx } from "@/lib/order-math";
import { bestPromotions, validatePromotion, type CouponCheck, type PromoContext } from "@/lib/pricing";
import { hhmm, iso } from "@/lib/time";
import type { AppliedDiscount, Channel, Db, OrderLine, PosDraft, Promotion, Settings, Totals } from "@/mock/types";

export type DraftCtx = Pick<Db, "items" | "promotions" | "settings">;

export const pricingCtx = (db: DraftCtx): PricingCtx => ({
  items: db.items,
  taxClasses: db.settings.taxClasses,
  taxInclusive: db.settings.taxInclusive,
  currency: db.settings.currency,
});

/** A charge line (delivery fee): no dish, no kitchen work. */
export const isChargeLine = (l: Pick<OrderLine, "itemId" | "comboId">) => !l.itemId && !l.comboId;

export function promoContext(now: number, channel: Channel, subtotal: number, customerUses = 0): PromoContext {
  return { channel, at: iso(now), weekday: new Date(now).getDay(), time: hhmm(now), subtotal, customerUses };
}

export const grossOf = (lines: OrderLine[]) => lines.reduce((s, l) => s + lineTotal(l), 0);

/** The automatic promotions (happy hour, BOGO, item discounts) for these lines, as amount discounts. */
export function autoDiscounts(db: DraftCtx, lines: OrderLine[], channel: Channel, now: number): AppliedDiscount[] {
  const live = lines.filter((l) => !l.voided && !isChargeLine(l));
  if (!live.length) return [];
  const priced = live.map((l) => toPricedLine(l, db.items));
  const promos = Object.values(db.promotions);
  return bestPromotions(promos, priced, promoContext(now, channel, grossOf(live))).map(({ promotion, amount }) => ({
    id: `auto-${promotion.id}`,
    kind: "amount" as const,
    value: amount,
    source: "promotion" as const,
    promotionId: promotion.id,
    label: (promotion as Promotion).name,
    amount,
  }));
}

export function serviceChargePct(settings: Settings, channel: Channel, guests: number): number {
  const sc = settings.serviceCharge;
  return channel === "dine_in" && sc.enabled && guests >= sc.minParty ? sc.pct : 0;
}

/** Automatic promotions first, then the coupon and manual discounts kept on the ticket. */
export function effectiveDiscounts(db: DraftCtx, draft: Pick<PosDraft, "lines" | "channel" | "discounts">, now: number): AppliedDiscount[] {
  return [...autoDiscounts(db, draft.lines, draft.channel, now), ...draft.discounts.filter((d) => d.source !== "promotion")];
}

export type DraftPrice = { totals: Totals; discounts: AppliedDiscount[] };

/** The ticket's totals, exactly as the order will be priced. `paid` = what the linked order has collected. */
export function priceDraft(db: DraftCtx, draft: PosDraft, now: number, paid = 0): DraftPrice {
  return priceOrder(
    {
      lines: draft.lines,
      discounts: effectiveDiscounts(db, draft, now),
      serviceChargePct: serviceChargePct(db.settings, draft.channel, draft.guests),
      tipAmount: draft.tipAmount,
    },
    pricingCtx(db),
    paid,
  );
}

export type CouponResult = { ok: true; promotion: Promotion } | { ok: false; reason: Exclude<CouponCheck, { ok: true }>["reason"] | "unknown" | "already" };

/** Checks a coupon code for this ticket (channel, schedule, minimum order, usage limits). */
export function checkCoupon(db: Pick<Db, "promotions" | "orders"> & DraftCtx, code: string, draft: PosDraft, now: number): CouponResult {
  const wanted = code.trim().toUpperCase();
  const promotion = Object.values(db.promotions).find((p) => p.kind === "coupon" && p.code?.toUpperCase() === wanted);
  if (!promotion) return { ok: false, reason: "unknown" };
  if (draft.discounts.some((d) => d.promotionId === promotion.id)) return { ok: false, reason: "already" };
  const uses = draft.customerId ? Object.values(db.orders).filter((o) => o.customerId === draft.customerId && o.couponCode?.toUpperCase() === wanted && o.status !== "cancelled").length : 0;
  const check = validatePromotion(promotion, promoContext(now, draft.channel, grossOf(draft.lines.filter((l) => !l.voided && !isChargeLine(l))), uses));
  return check.ok ? { ok: true, promotion } : { ok: false, reason: check.reason };
}

export function couponDiscount(p: Promotion): AppliedDiscount {
  return { id: `coupon-${p.id}`, kind: p.discount.type, value: p.discount.value, cap: p.discount.cap, source: "coupon", promotionId: p.id, code: p.code, label: p.name, amount: 0 };
}

/** Units of each dish on the ticket that are not in the kitchen yet (for "Only N left"). */
export function unsentQty(lines: OrderLine[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lines) {
    if (l.sentAt || l.voided) continue;
    const ids = l.comboChoices ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : [];
    for (const id of ids) out.set(id, (out.get(id) ?? 0) + l.qty);
  }
  return out;
}

/** Units of each dish on the ticket (any state) — the badge on the dish card. */
export function ticketQty(lines: OrderLine[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lines) if (!l.voided && l.itemId) out.set(l.itemId, (out.get(l.itemId) ?? 0) + l.qty);
  return out;
}

export const itemCount = (lines: OrderLine[]) => lines.reduce((s, l) => s + (l.voided || isChargeLine(l) ? 0 : l.qty), 0);

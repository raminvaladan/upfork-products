/**
 * Glue between the domain model and the pure pricing engine: every order, draft and invoice is priced here.
 */
import { currencies } from "@/config/currency";
import type { AppliedDiscount, CurrencyCode, MenuItem, OrderLine, TaxClass, Totals } from "@/mock/types";
import { computeTotals, unitTotal, type PricedLine } from "@/lib/pricing";

export type PricingCtx = {
  items: Record<string, MenuItem>;
  taxClasses: TaxClass[];
  taxInclusive: boolean;
  currency: CurrencyCode;
};

export type Priceable = {
  lines: OrderLine[];
  discounts: AppliedDiscount[];
  serviceChargePct: number;
  tipAmount: number;
};

export function toPricedLine(l: OrderLine, items: Record<string, MenuItem>): PricedLine {
  const item = l.itemId ? items[l.itemId] : undefined;
  return {
    id: l.id,
    unitPrice: l.unitPrice,
    qty: l.qty,
    modifiers: l.modifiers.map((m) => ({ priceDelta: m.priceDelta, qty: m.qty })),
    taxClassId: item?.taxClassId ?? "standard",
    discount: l.discount ? { kind: l.discount.kind, value: l.discount.value, cap: l.discount.cap } : undefined,
    voided: !!l.voided,
    categoryId: item?.categoryId,
    itemId: l.itemId,
    seat: l.seat,
  };
}

export const lineUnitTotal = (l: Pick<OrderLine, "unitPrice" | "modifiers">) =>
  unitTotal({ unitPrice: l.unitPrice, modifiers: l.modifiers.map((m) => ({ priceDelta: m.priceDelta, qty: m.qty })) });

export const lineTotal = (l: Pick<OrderLine, "unitPrice" | "modifiers" | "qty" | "voided">) => (l.voided ? 0 : lineUnitTotal(l) * l.qty);

/** Prices an order or a draft; returns the totals and the discounts with their computed amounts. */
export function priceOrder(o: Priceable, ctx: PricingCtx, paid = 0): { totals: Totals; discounts: AppliedDiscount[] } {
  const lines = o.lines.map((l) => toPricedLine(l, ctx.items));
  const c = computeTotals({
    lines,
    orderDiscounts: o.discounts.map((d) => ({ kind: d.kind, value: d.value, cap: d.cap })),
    serviceChargePct: o.serviceChargePct,
    taxRates: ctx.taxClasses.map((t) => ({ id: t.id, rate: t.rate })),
    taxInclusive: ctx.taxInclusive,
    tip: o.tipAmount ? { kind: "amount", value: o.tipAmount } : undefined,
    roundTo: currencies[ctx.currency].roundTo,
    paid,
  });
  const discounts = o.discounts.map((d, i) => ({ ...d, amount: c.orderDiscountAmounts[i] ?? 0 }));
  return {
    discounts,
    totals: {
      subtotal: c.subtotal,
      lineDiscounts: c.lineDiscounts,
      orderDiscounts: c.orderDiscounts,
      serviceCharge: c.serviceCharge,
      tax: c.tax,
      taxes: c.taxes.map((t) => ({
        taxClassId: t.taxClassId,
        rate: t.rate,
        base: t.base,
        amount: t.amount,
        name: ctx.taxClasses.find((x) => x.id === t.taxClassId)?.name ?? { en: t.taxClassId, fa: t.taxClassId },
      })),
      tip: c.tip,
      rounding: c.rounding,
      total: c.total,
      paid: c.paid,
      balance: c.balance,
    },
  };
}

/** Each line's share of the net after discounts — for split by seat and split by item. */
export function lineNets(o: Priceable, ctx: PricingCtx): Record<string, number> {
  return computeTotals({
    lines: o.lines.map((l) => toPricedLine(l, ctx.items)),
    orderDiscounts: o.discounts.map((d) => ({ kind: d.kind, value: d.value, cap: d.cap })),
    taxRates: ctx.taxClasses.map((t) => ({ id: t.id, rate: t.rate })),
    taxInclusive: ctx.taxInclusive,
  }).lineNets;
}

/** Invoice arithmetic, shared by the store and the seed. */
import { currencies } from "@/config/currency";
import { computeTotals } from "@/lib/pricing";
import type { InvoiceLine, Settings, Totals } from "@/mock/types";

/** Invoice totals through the same pricing engine as orders (tax classes, inclusive or exclusive tax, rounding). */
export function invoiceTotals(lines: Pick<InvoiceLine, "id" | "qty" | "unitPrice" | "taxClassId" | "discount">[], settings: Pick<Settings, "taxClasses" | "taxInclusive" | "currency">, paid = 0): Totals {
  const c = computeTotals({
    lines: lines.map((l) => ({ id: l.id, unitPrice: l.unitPrice, qty: l.qty, modifiers: [], taxClassId: l.taxClassId, discount: l.discount ? { kind: "amount", value: l.discount } : undefined })),
    taxRates: settings.taxClasses.map((t) => ({ id: t.id, rate: t.rate })),
    taxInclusive: settings.taxInclusive,
    roundTo: currencies[settings.currency].roundTo,
    paid,
  });
  return {
    subtotal: c.subtotal,
    lineDiscounts: c.lineDiscounts,
    orderDiscounts: c.orderDiscounts,
    serviceCharge: c.serviceCharge,
    tax: c.tax,
    taxes: c.taxes.map((t) => ({ ...t, name: settings.taxClasses.find((x) => x.id === t.taxClassId)?.name ?? { en: t.taxClassId, fa: t.taxClassId } })),
    tip: c.tip,
    rounding: c.rounding,
    total: c.total,
    paid: c.paid,
    balance: c.balance,
  };
}


/** What the seed and the POS write on an invoice for a guest without a profile; shown translated. */
export const WALK_IN_NAME = "Walk-in guest";
export const partyName = (name: string | undefined, walkIn: string) => (!name || name === WALK_IN_NAME ? walkIn : name);

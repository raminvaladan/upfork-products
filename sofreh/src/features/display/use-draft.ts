"use client";

import { useMemo } from "react";
import { fromUsdCents } from "@/config/currency";
import { priceOrder } from "@/lib/order-math";
import type { PosDraft, Totals } from "@/mock/types";
import { commit } from "@/store/db";
import { nowIso } from "@/store/actions/util";
import { useDb } from "@/store/hooks";

/** The ticket the register is building, mirrored live (the POS keeps it in `drafts["draft-<registerId>"]`). */
export function useRegisterDraft(registerId: string): PosDraft | undefined {
  return useDb((d) => d.drafts[`draft-${registerId}`]);
}

/** The draft priced exactly as the order will be (same engine, same service-charge rule as placing it). */
export function useDraftTotals(draft: PosDraft | undefined): Totals | null {
  const items = useDb((d) => d.items);
  const settings = useDb((d) => d.settings);
  return useMemo(() => {
    if (!draft) return null;
    const sc = settings.serviceCharge;
    const serviceChargePct = draft.channel === "dine_in" && sc.enabled && draft.guests >= sc.minParty ? sc.pct : 0;
    return priceOrder(
      { lines: draft.lines, discounts: draft.discounts, serviceChargePct, tipAmount: draft.tipAmount },
      { items, taxClasses: settings.taxClasses, taxInclusive: settings.taxInclusive, currency: settings.currency },
    ).totals;
  }, [draft, items, settings]);
}

/** What a tip percentage is worth: on the pre-tax amount or the bill, as the store's tipping setting says. */
export function tipBase(t: Totals, base: "pre_tax" | "post_tax"): number {
  return base === "pre_tax" ? Math.max(0, t.subtotal - t.lineDiscounts - t.orderDiscounts) : Math.max(0, t.total - t.tip);
}

/** Points the guest earns for a bill (the same rule as payment: one per whole currency unit). */
export function pointsFor(total: number, currency: Parameters<typeof fromUsdCents>[1]): number {
  return Math.floor(total / Math.max(1, fromUsdCents(100, currency)));
}

/** The guest taps a tip on the display: written to the draft, so the register sees it at once. */
export function setDraftTip(draftId: string, amount: number) {
  commit(
    (d) => {
      const dr = d.drafts[draftId];
      if (!dr) return;
      dr.tipAmount = Math.max(0, Math.round(amount));
      dr.updatedAt = nowIso(d);
    },
    { label: "display.tip" },
  );
}

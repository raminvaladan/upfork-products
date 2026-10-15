"use client";

/**
 * The payment screen's state: the split (whole, equal, by seat, by item, custom), which guest is paying,
 * the method, and the success. Every amount comes from the pricing engine (split strategies, line nets).
 */
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { create } from "zustand";
import { currencies } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";
import { lineNets } from "@/lib/order-math";
import { roundToStep, splitByItem, splitBySeat, splitCustom, splitEqual } from "@/lib/pricing";
import type { Order, PaymentMethod, PosDraft } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { isChargeLine, pricingCtx } from "../lib/draft-math";

export type SplitMode = "full" | "equal" | "seat" | "item" | "custom";

type PayState = {
  mode: SplitMode;
  /** What the split shares out (the balance when the split was chosen). */
  base: number;
  ways: number;
  /** By item: line id → the guests sharing it. */
  assign: Record<string, number[]>;
  /** Custom: every guest's amount but the last (who pays what is left). */
  custom: number[];
  paid: number[];
  current: number;
  method: PaymentMethod;
  success: { changeDue: number; pointsEarned: number; method: PaymentMethod } | null;
  set: (patch: Partial<Omit<PayState, "set" | "reset">>) => void;
  reset: () => void;
};

const initial = { mode: "full" as SplitMode, base: 0, ways: 2, assign: {}, custom: [], paid: [], current: 0, method: "cash" as PaymentMethod, success: null };

export const usePay = create<PayState>((set) => ({ ...initial, set: (patch) => set(patch), reset: () => set(initial) }));

export type Payer = { index: number; label: { kind: "guest" | "seat" | "shared"; n: number }; amount: number; paid: boolean };

/** The guests and their shares for the current split. */
export function usePayers(order: Order | undefined): { payers: Payer[]; seats: number[]; nets: Record<string, number> } {
  const items = useDb((d) => d.items);
  const settings = useDb((d) => d.settings);
  const { mode, base, ways, assign, custom, paid } = usePay();
  return useMemo(() => {
    if (!order) return { payers: [], seats: [], nets: {} };
    const ctx = pricingCtx({ items, promotions: {}, settings });
    const nets = lineNets(order, ctx);
    const food = order.lines.filter((l) => !l.voided && !isChargeLine(l));
    const seats = [...new Set(food.map((l) => l.seat).filter((s): s is number => !!s))].sort((a, b) => a - b);
    const balance = order.totals.balance;
    const mk = (amounts: number[], label: (i: number) => Payer["label"]): Payer[] => amounts.map((amount, index) => ({ index, amount, paid: paid.includes(index), label: label(index) }));
    let payers: Payer[];
    if (mode === "equal") payers = mk(splitEqual(base, ways), (i) => ({ kind: "guest", n: i + 1 }));
    else if (mode === "seat" && seats.length) {
      const bySeat = splitBySeat(base, nets, food, seats);
      payers = mk(seats.map((s) => bySeat[s]), (i) => ({ kind: "seat", n: seats[i] }));
    } else if (mode === "item") payers = mk(splitByItem(base, nets, assign, ways), (i) => ({ kind: "guest", n: i + 1 }));
    else if (mode === "custom") {
      const amounts = Array.from({ length: ways - 1 }, (_, i) => custom[i] ?? 0);
      payers = mk(splitCustom(base, amounts).parts, (i) => ({ kind: "guest", n: i + 1 }));
    } else payers = [{ index: 0, amount: balance, paid: balance <= 0, label: { kind: "guest", n: 1 } }];
    return { payers, seats, nets };
  }, [order, items, settings, mode, base, ways, assign, custom, paid]);
}

/** What the current guest owes now: their share, never more than the order's balance; the last guest takes the rest. */
export function dueFor(order: Order, payers: Payer[], current: number): number {
  const balance = Math.max(0, order.totals.balance);
  const open = payers.filter((p) => !p.paid);
  if (open.length <= 1) return balance;
  const p = payers[current];
  return p && !p.paid ? Math.min(Math.max(0, p.amount), balance) : balance;
}

/** The tip a percentage adds to an amount, on the pre-tax (or post-tax) share, rounded the currency's way. */
export function tipFor(order: Order, amount: number, pct: number, base: "pre_tax" | "post_tax", taxInclusive: boolean): number {
  const t = order.totals;
  const before = t.total - t.tip;
  if (!before || !pct) return 0;
  const net = t.subtotal - t.lineDiscounts - t.orderDiscounts;
  const preTax = taxInclusive ? net - t.tax : net;
  const ratio = (base === "pre_tax" ? preTax : before) / before;
  return roundToStep((amount * ratio * pct) / 100, currencies[order.currency].roundTo);
}

/** The tip waiting on the ticket (set here or tapped by the guest on the customer display). */
export const pendingTip = (draft: PosDraft, order: Order | undefined) => Math.max(0, draft.tipAmount - (order?.tipAmount ?? 0));

/** "Guest 2" / "Seat 3". */
export function usePayerName() {
  const t = useTranslations("pos.payment");
  const fmt = useFormat();
  return (p: Payer) => (p.label.kind === "seat" ? t("split.seat", { n: fmt.integer(p.label.n) }) : t("split.guest", { n: fmt.integer(p.label.n) }));
}

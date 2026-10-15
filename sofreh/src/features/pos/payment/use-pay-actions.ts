"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { toast } from "sonner";
import { fromUsdCents } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";
import { api } from "@/mock/api";
import type { PaymentMethod } from "@/mock/types";
import { draftIdFor, resetDraft, setStage } from "@/store/actions/pos";
import { commit, getDb } from "@/store/db";
import { usePosUi } from "../state";
import { useRegisterId } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";
import { usePay } from "./use-payment";

/** Records a payment on the order, moves the split along, and finishes the ticket when nothing is left. */
export function usePayActions() {
  const t = useTranslations("pos.payment");
  const fmt = useFormat();
  const registerId = useRegisterId();
  const { failed } = useTicketActions();
  const setUi = usePosUi((s) => s.set);

  /** Sets the pending tip on the ticket (the customer display shows it, and may set it too). */
  const setTip = useCallback(
    (tip: number) => {
      const dr = getDb().drafts[draftIdFor(registerId)];
      const order = dr?.orderId ? getDb().orders[dr.orderId] : undefined;
      commit((d) => setStage(d, registerId, "payment", { tipAmount: (order?.tipAmount ?? 0) + Math.max(0, tip) }), { label: "pos.draft" });
    },
    [registerId],
  );

  const pay = useCallback(
    async (method: PaymentMethod, amount: number, opts: { tip?: number; tendered?: number; reference?: string; payerDue: number }) => {
      const dr = getDb().drafts[draftIdFor(registerId)];
      const orderId = dr?.orderId;
      if (!orderId || amount <= 0) return false;
      const covers = amount >= opts.payerDue;
      const tip = covers ? (opts.tip ?? 0) : 0;
      try {
        await api.orders.pay(orderId, [{ method, amount, tip, tendered: opts.tendered, reference: opts.reference }]);
      } catch (e) {
        failed(e);
        return false;
      }
      const o = getDb().orders[orderId];
      const { current, paid, set } = usePay.getState();
      if (covers && !paid.includes(current)) set({ paid: [...paid, current] });
      const changeDue = opts.tendered !== undefined ? Math.max(0, opts.tendered - amount - tip) : 0;
      if (o && o.totals.balance <= 0) {
        const customer = o.customerId ? getDb().customers[o.customerId] : undefined;
        const pointsEarned = customer ? Math.floor(o.totals.total / Math.max(1, fromUsdCents(100, o.currency))) : 0;
        commit((d) => setStage(d, registerId, "done", { paidAmount: o.totals.paid, changeDue, pointsEarned, tipAmount: o.tipAmount }), { label: "pos.draft" });
        set({ success: { changeDue, pointsEarned, method } });
      } else if (o) {
        // The next guest chooses their own way to pay.
        if (method === "wallet" || method === "qr" || method === "card") set({ method: "cash" });
        commit((d) => setStage(d, registerId, "payment", { tipAmount: o.tipAmount, paidAmount: o.totals.paid }), { label: "pos.draft" });
        toast.success(t("partial", { amount: fmt.money(o.totals.balance) }), changeDue ? { description: `${t("cash.change")}: ${fmt.money(changeDue)}` } : undefined);
      }
      return true;
    },
    [registerId, failed, t, fmt],
  );

  /** Back to the ticket without paying (the pending tip is dropped). */
  const cancel = useCallback(() => {
    const dr = getDb().drafts[draftIdFor(registerId)];
    const order = dr?.orderId ? getDb().orders[dr.orderId] : undefined;
    commit((d) => setStage(d, registerId, "ordering", { tipAmount: order?.tipAmount ?? 0 }), { label: "pos.draft" });
    usePay.getState().reset();
    setUi({ payment: false });
  }, [registerId, setUi]);

  /** "New order": the paid ticket clears and the customer display goes back to its welcome screen. */
  const finish = useCallback(() => {
    commit((d) => resetDraft(d, registerId), { label: "pos.draft" });
    usePay.getState().reset();
    setUi({ payment: false, selectedLine: null, query: "" });
  }, [registerId, setUi]);

  return { pay, setTip, cancel, finish };
}

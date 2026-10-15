"use client";

import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { usePosUi } from "../state";
import { useDraft } from "../use-pos";
import { PaymentSuccess } from "./payment-success";
import { SplitPanel } from "./split-panel";
import { TenderPanel } from "./tender-panel";
import { usePay, usePayers } from "./use-payment";
import { usePayActions } from "./use-pay-actions";

/** Full-screen payment: the order and the split on the start side, the amount due and the tender on the end side. */
export function PaymentOverlay() {
  const open = usePosUi((s) => s.payment);
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="pay"
          role="dialog"
          aria-modal
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-background"
          data-print-hide
        >
          <PaymentBody />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function PaymentBody() {
  const t = useTranslations("pos.payment");
  const tt = useTranslations("pos.ticket");
  const fmt = useFormat();
  const draft = useDraft();
  const order = useDb((d) => (draft.orderId ? d.orders[draft.orderId] : undefined));
  const tables = useDb((d) => d.tables);
  const success = usePay((s) => s.success);
  const current = usePay((s) => s.current);
  const setPay = usePay((s) => s.set);
  const { payers } = usePayers(order);
  const { cancel } = usePayActions();

  // Keep the selected guest on someone who still owes.
  useEffect(() => {
    if (payers.length && payers[current]?.paid) {
      const next = payers.find((p) => !p.paid);
      if (next) setPay({ current: next.index });
    }
  }, [payers, current, setPay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !success && !document.querySelector("[role=dialog][data-state=open], [role=alertdialog]")) cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancel, success]);

  if (!order) return null;
  if (success) return <PaymentSuccess order={order} />;
  const where = order.tableIds?.length ? order.tableIds.map((id) => tables[id]?.code ?? id).join(" + ") : null;
  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-3 border-b px-3 md:px-5">
        <Button variant="ghost" className="h-12 gap-2 rounded-full px-4" onClick={cancel}>
          <ArrowLeft className="rtl:-scale-x-100" />
          <span className="hidden sm:inline">{t("back")}</span>
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl font-semibold">{fmt.digits(t("title", { number: order.number }))}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {where ? `${fmt.digits(where)} · ` : ""}
            {tt("items", { count: order.lines.filter((l) => !l.voided).reduce((s, l) => s + l.qty, 0) })}
          </p>
        </div>
        <p className="text-end text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {t("remaining", { amount: fmt.money(Math.max(0, order.totals.balance)), total: fmt.money(order.totals.total) })}
        </p>
      </header>
      <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] overflow-y-auto lg:grid-cols-[minmax(340px,0.85fr)_1.15fr] lg:grid-rows-1 lg:overflow-hidden">
        <div className="border-b bg-card/40 lg:overflow-y-auto lg:border-e lg:border-b-0">
          <SplitPanel order={order} />
        </div>
        <div className="lg:overflow-y-auto">
          <TenderPanel order={order} draft={draft} />
        </div>
      </div>
    </>
  );
}

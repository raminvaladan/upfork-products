"use client";

import { useTranslations } from "next-intl";
import { OrderKot } from "@/components/print/kot";
import { PrintPreview } from "@/components/print/print-preview";
import { OrderReceipt, receiptPaper } from "@/components/print/receipt";
import { useDb } from "@/store/hooks";
import { usePosUi } from "./state";

/** Receipts and kitchen tickets always open as a preview first (PrintPreview), then print. */
export function PrintHost() {
  const t = useTranslations("pos.print");
  const job = usePosUi((s) => s.print);
  const set = usePosUi((s) => s.set);
  const order = useDb((d) => (job ? d.orders[job.orderId] : undefined));
  const settings = useDb((d) => d.settings);
  if (!job || !order) return null;
  const kot = job.kind === "kot";
  return (
    <PrintPreview
      open
      onOpenChange={(o) => !o && set({ print: null })}
      title={kot ? t("kot", { number: order.number }) : t("receipt", { number: order.number })}
      description={kot ? t("kotHint") : undefined}
      paper={kot ? "80mm" : receiptPaper(settings)}
    >
      {kot ? <OrderKot orderId={order.id} reprint={job.reprint} scope={job.reprint ? "all" : "latest"} /> : <OrderReceipt orderId={order.id} reprint={job.reprint} />}
    </PrintPreview>
  );
}

"use client";

import { Check, QrCode, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/domain/confirm";
import { EmptyState } from "@/components/domain/empty-state";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { api } from "@/mock/api";
import type { Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { qrPending } from "../selectors";
import { useTicketActions } from "../use-ticket-actions";
import { SidePanel } from "./side-panel";

/** Orders placed from the guest QR menu, waiting for staff: accept (sends them to the kitchen) or decline. */
export function QrInbox() {
  const t = useTranslations("pos.qr");
  const orders = useDb((d) => d.orders);
  const list = useMemo(() => qrPending(orders), [orders]);
  return (
    <SidePanel id="qr" title={t("title")} description={t("description")} icon={<QrCode className="size-5 text-info-ink" />}>
      {list.length ? (
        <ul className="space-y-3 p-4" aria-live="polite">
          {list.map((o) => (
            <QrOrder key={o.id} order={o} />
          ))}
        </ul>
      ) : (
        <EmptyState illustration="clipboard" title={t("empty")} description={t("emptyHint")} />
      )}
    </SidePanel>
  );
}

function QrOrder({ order }: { order: Order }) {
  const t = useTranslations("pos.qr");
  const l = useL();
  const fmt = useFormat();
  const now = useNow(30_000);
  const tables = useDb((d) => d.tables);
  const { failed } = useTicketActions();
  const [busy, setBusy] = useState(false);
  const code = (order.tableIds ?? []).map((id) => tables[id]?.code ?? id).join(" + ");

  const accept = async () => {
    setBusy(true);
    try {
      await api.orders.accept(order.id);
      toast.success(t("accepted", { number: order.number }));
    } catch (e) {
      failed(e);
    }
    setBusy(false);
  };
  const decline = async () => {
    if (!(await confirmDialog({ title: t("declineTitle", { number: order.number }), description: t("declineDescription"), destructive: true, confirmLabel: t("decline") }))) return;
    try {
      await api.orders.cancel(order.id, t("declineReason"));
      toast(t("declined", { number: order.number }));
    } catch (e) {
      failed(e);
    }
  };

  return (
    <li className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="flex items-center gap-3 border-b bg-chip-info/60 px-3 py-2.5">
        <span className="font-mono text-lg font-semibold tabular-nums">{fmt.digits(`#${order.number}`)}</span>
        <span className="text-sm font-medium">{code ? t("table", { table: fmt.digits(code) }) : null}</span>
        <span className="ms-auto text-xs text-muted-foreground">{t("placed", { time: fmt.relative(order.createdAt, now) })}</span>
      </div>
      <ul className="divide-y">
        {order.lines.map((x) => (
          <li key={x.id} className="flex items-center gap-2.5 px-3 py-2">
            {x.itemId ? <DishImage itemId={x.itemId} size={36} /> : <span className="size-9" />}
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-medium">
                {fmt.integer(x.qty)}× {l.t(x.nameSnapshot)}
              </span>
              {x.modifiers.length ? <span className="block truncate text-xs text-muted-foreground">{x.modifiers.map((m) => l.t(m.nameSnapshot)).join(l.fa ? "، " : ", ")}</span> : null}
              {x.note ? <span className="block text-xs text-primary-ink italic">“{x.note}”</span> : null}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 border-t px-3 py-3">
        <span className="me-auto font-semibold tabular-nums">{fmt.money(order.totals.total)}</span>
        <Button variant="outline" size="xl" onClick={() => void decline()}>
          <X />
          {t("decline")}
        </Button>
        <Button size="xl" disabled={busy} onClick={() => void accept()}>
          <Check />
          {t("accept")}
        </Button>
      </div>
    </li>
  );
}

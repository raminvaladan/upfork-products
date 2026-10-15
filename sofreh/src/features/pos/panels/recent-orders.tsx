"use client";

import { ChefHat, ListOrdered, MonitorUp, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/domain/empty-state";
import { OrderStatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import type { Order } from "@/mock/types";
import { draftIdFor, loadOrderIntoDraft } from "@/store/actions/pos";
import { commit, getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { isActive } from "@/store/selectors";
import { registerOrders } from "../selectors";
import { usePosUi } from "../state";
import { useRegisterId } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";
import { SidePanel } from "./side-panel";

/** Today's orders from this register: reprint the receipt or the kitchen ticket, or reopen an open check. */
export function RecentOrders() {
  const t = useTranslations("pos.recent");
  const orders = useDb((d) => d.orders);
  const registerId = useRegisterId();
  const now = useNow(60_000);
  const day = Math.floor(now / 3_600_000);
  const list = useMemo(() => registerOrders(orders, registerId, day * 3_600_000 + 1), [orders, registerId, day]);
  return (
    <SidePanel id="recent" title={t("title")} description={t("description")} icon={<ListOrdered className="size-5 text-primary-ink" />}>
      {list.length ? (
        <ul className="divide-y">
          {list.map((o) => (
            <RecentRow key={o.id} order={o} />
          ))}
        </ul>
      ) : (
        <EmptyState illustration="receipt-heart" title={t("empty")} />
      )}
    </SidePanel>
  );
}

function RecentRow({ order }: { order: Order }) {
  const t = useTranslations("pos.recent");
  const tp = useTranslations("pos");
  const td = useTranslations("data.channel");
  const fmt = useFormat();
  const tables = useDb((d) => d.tables);
  const registerId = useRegisterId();
  const set = usePosUi((s) => s.set);
  const { autoName } = useTicketActions();
  const who = order.tableIds?.length ? fmt.digits(order.tableIds.map((id) => tables[id]?.code ?? id).join(" + ")) : (order.guestName ?? t("guest"));
  const open = () => {
    const active = getDb().drafts[draftIdFor(registerId)];
    commit((d) => loadOrderIntoDraft(d, registerId, order.id, active ? autoName(active) : ""), { label: "pos.draft" });
    set({ panel: null });
    toast.success(tp("tables.opened", { number: order.number }));
  };
  const act = (label: string, icon: React.ReactNode, onClick: () => void) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon-xl" onClick={onClick} aria-label={label}>
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold tabular-nums">{fmt.digits(`#${order.number}`)}</span>
          <OrderStatusChip status={order.status} size="sm" />
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {fmt.time(order.createdAt)} · {td(order.channel)} · {who}
        </p>
      </div>
      <span className="font-semibold tabular-nums">{fmt.money(order.totals.total)}</span>
      <div className="flex gap-1.5">
        {act(t("receipt"), <ReceiptText />, () => set({ print: { kind: "receipt", orderId: order.id, reprint: true } }))}
        {act(t("kot"), <ChefHat />, () => set({ print: { kind: "kot", orderId: order.id, reprint: true } }))}
        {isActive(order) && order.totals.balance > 0 ? act(t("load"), <MonitorUp />, open) : null}
      </div>
    </li>
  );
}

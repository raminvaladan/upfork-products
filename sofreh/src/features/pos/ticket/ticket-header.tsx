"use client";

import { Bike, Eraser, FilePlus2, MoreHorizontal, ShoppingBag, TriangleAlert, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { OrderStatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import type { Order, PosDraft } from "@/mock/types";
import { resetDraft } from "@/store/actions/pos";
import { commit } from "@/store/db";
import { useDb } from "@/store/hooks";
import { itemCount } from "../lib/draft-math";
import { useGroupParam, usePosUi } from "../state";
import { TableChip } from "../top-bar/chips";
import { CustomerChip } from "../top-bar/customer-chip";
import { editTicket, useRegisterId } from "../use-pos";

const icons = { dine_in: UtensilsCrossed, takeaway: ShoppingBag, delivery: Bike, qr: UtensilsCrossed } as const;

/** Ticket number (or Draft), order type, table and guests, guest; grouping; clear / new ticket. */
export function TicketHeader({ draft, order }: { draft: PosDraft; order?: Order }) {
  const t = useTranslations("pos.ticket");
  const tc = useTranslations("common");
  const td = useTranslations("data");
  const l = useL();
  const fmt = useFormat();
  const registerId = useRegisterId();
  const [group, setGroup] = useGroupParam();
  const set = usePosUi((s) => s.set);
  const customer = useDb((d) => (draft.customerId ? d.customers[draft.customerId] : undefined));
  const Ico = icons[draft.channel];

  const clear = () => {
    const before = draft;
    commit((d) => resetDraft(d, registerId), { label: "pos.draft" });
    set({ selectedLine: null });
    if (!before.orderId)
      toast(t("cleared"), {
        action: { label: tc("actions.undo"), onClick: () => editTicket(registerId, (dr) => void Object.assign(dr, { ...before, updatedAt: dr.updatedAt })) },
      });
  };

  return (
    <div className="shrink-0 border-b">
      <div className="flex items-center gap-2 px-3 pt-3 pb-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">{t("label")}</h2>
            {draft.number ? (
              <span className="font-mono text-lg font-semibold tabular-nums">{fmt.digits(t("number", { number: draft.number }))}</span>
            ) : (
              <span className="rounded-full bg-chip-neutral px-2 py-0.5 text-[11px] font-semibold text-chip-neutral-foreground">{t("draft")}</span>
            )}
            {order ? <OrderStatusChip status={order.status} size="sm" /> : null}
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Ico className="size-3.5" />
            {td(`channel.${draft.channel}`)}
            <span className="tabular-nums">· {t("items", { count: itemCount(draft.lines) })}</span>
          </p>
        </div>
        <Segmented label={t("groupBy")} size="sm" value={group} onChange={(v) => void setGroup(v)} options={[{ value: "course", label: t("byCourse") }, { value: "seat", label: t("bySeat") }]} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-lg" aria-label={tc("actions.more")}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {draft.orderId ? (
              <DropdownMenuItem className="min-h-11" onSelect={clear}>
                <FilePlus2 />
                {t("newTicket")}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem className="min-h-11" variant="destructive" disabled={!draft.lines.length} onSelect={clear}>
                <Eraser />
                {t("clear")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex gap-2 overflow-x-auto px-3 pb-2.5 no-scrollbar md:hidden">
        <TableChip className="h-11" />
        <CustomerChip className="h-11" />
      </div>
      {customer?.allergies.length ? (
        <p className="mx-3 mb-2.5 flex items-start gap-1.5 rounded-md bg-chip-danger px-2.5 py-1.5 text-xs font-medium text-chip-danger-foreground">
          <TriangleAlert className="mt-px size-3.5 shrink-0" />
          {t("allergyWarning", { name: l.name(customer), allergens: customer.allergies.map((a) => td(`allergen.${a.allergen}`)).join(l.fa ? "، " : ", ") })}
        </p>
      ) : null}
    </div>
  );
}

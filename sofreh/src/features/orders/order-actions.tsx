"use client";

import { ArrowRightLeft, Ban, ChefHat, ExternalLink, Eye, MoreHorizontal, Printer, RotateCcw, StepForward } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { create } from "zustand";
import { useCan } from "@/components/domain/can";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFormat } from "@/hooks/use-format";
import { api, ApiError } from "@/mock/api";
import type { Order } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { isOpen, nextStatuses, paidState } from "./selectors";

/** Overlays the orders pages share: print previews, the refund flow, the cancel dialog. */
export const useOrdersUi = create<{
  print: { kind: "kot" | "receipt"; orderId: string } | null;
  refund: string | null;
  cancel: string | null;
  set: (p: Partial<{ print: { kind: "kot" | "receipt"; orderId: string } | null; refund: string | null; cancel: string | null }>) => void;
}>((set) => ({ print: null, refund: null, cancel: null, set: (p) => set(p) }));

export function useAdvance() {
  const t = useTranslations("orders.actions");
  const fmt = useFormat();
  const ts = useTranslations("data.orderStatus");
  return async (o: Order, status = nextStatuses(o)[0]) => {
    if (!status) return;
    try {
      await api.orders.setStatus(o.id, status);
      toast.success(t("advanced", { number: fmt.digits(`#${o.number}`), status: ts(status) }));
    } catch (e) {
      if (e instanceof ApiError) toast.error(t("failed"));
      else throw e;
    }
  };
}

export function OrderActionsMenu({ order, onView, align = "end" }: { order: Order; onView?: () => void; align?: "start" | "end" }) {
  const t = useTranslations("orders.actions");
  const ts = useTranslations("data.orderStatus");
  const locale = useLocale();
  const set = useOrdersUi((s) => s.set);
  const advance = useAdvance();
  const { can, special } = useCan();
  const tables = useDb((d) => d.tables);
  const payments = useDb((d) => d.payments);
  const next = nextStatuses(order)[0];
  const open = isOpen(order);
  const paid = paidState(order, payments);
  const free = Object.values(tables).filter((x) => x.status === "available" && !x.mergedInto && x.maxParty >= (order.guests ?? 1));
  const from = order.tableIds?.[0];
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={stop}>
        <Button size="icon-sm" variant="ghost" aria-label={t("label")}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-56" onClick={stop}>
        {onView ? (
          <DropdownMenuItem onSelect={onView}>
            <Eye />
            {t("view")}
          </DropdownMenuItem>
        ) : null}
        {next && can("orders", "edit") ? (
          <DropdownMenuItem onSelect={() => void advance(order, next)}>
            <StepForward className="rtl:-scale-x-100" />
            {t("advance", { status: ts(next) })}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => set({ print: { kind: "kot", orderId: order.id } })}>
          <ChefHat />
          {t("printKot")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => set({ print: { kind: "receipt", orderId: order.id } })}>
          <Printer />
          {t("printReceipt")}
        </DropdownMenuItem>
        {open && can("pos", "edit") ? (
          <DropdownMenuItem onSelect={() => window.open(`/${locale}/pos${from ? `?table=${from}` : ""}`, "_blank")}>
            <ExternalLink />
            {t("editInPos")}
          </DropdownMenuItem>
        ) : null}
        {open && from && can("floor", "edit") ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <ArrowRightLeft />
              {t("moveTable")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-72 w-44 overflow-y-auto">
              {free.map((x) => (
                <DropdownMenuItem
                  key={x.id}
                  onSelect={async () => {
                    try {
                      await api.tables.move(from, x.id);
                      toast.success(t("moved", { table: x.code }));
                    } catch {
                      toast.error(t("failed"));
                    }
                  }}
                >
                  <span className="font-mono" dir="ltr">
                    {x.code}
                  </span>
                  <span className="ms-auto text-xs text-muted-foreground">{x.seats}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        {(paid === "paid" || paid === "partial") && special("issue_refunds") ? (
          <DropdownMenuItem onSelect={() => set({ refund: order.id })}>
            <RotateCcw />
            {t("refund")}
          </DropdownMenuItem>
        ) : null}
        {open && can("orders", "approve") ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => set({ cancel: order.id })}>
              <Ban />
              {t("cancel")}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

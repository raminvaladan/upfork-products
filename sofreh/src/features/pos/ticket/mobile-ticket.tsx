"use client";

import { ChevronUp, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { AnimatedNumber } from "@/components/domain/animated-number";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useFormat } from "@/hooks/use-format";
import { itemCount } from "../lib/draft-math";
import { usePosUi } from "../state";
import { useDraft, useTicketPrice } from "../use-pos";
import { TicketPanel } from "./ticket-panel";

/** < 1024 px: a sticky summary bar ("Ticket · 4 items · $38.50") that opens the ticket as a bottom sheet. */
export function MobileTicket() {
  const t = useTranslations("pos.ticket");
  const fmt = useFormat();
  const draft = useDraft();
  const { totals } = useTicketPrice(draft);
  const open = usePosUi((s) => s.ticketOpen);
  const set = usePosUi((s) => s.set);
  const count = itemCount(draft.lines);
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <button
          type="button"
          onClick={() => set({ ticketOpen: true })}
          data-fly-target
          className="pointer-events-auto flex h-16 w-full items-center gap-3 rounded-2xl bg-foreground ps-4 pe-3 text-background shadow-lg transition-transform active:scale-[0.99]"
          aria-label={t("open")}
        >
          <span className="relative grid size-10 place-items-center rounded-xl bg-background/12">
            <ReceiptText className="size-5" />
            {count ? <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums">{fmt.integer(count)}</span> : null}
          </span>
          <span className="min-w-0 flex-1 text-start">
            <span className="block text-sm font-semibold">{t("label")}</span>
            <span className="block truncate text-xs opacity-70">{t("items", { count })}</span>
          </span>
          <AnimatedNumber value={totals.total} duration={0.45} format={(n) => fmt.money(Math.round(n))} className="font-display text-xl font-semibold tabular-nums" />
          <ChevronUp className="size-5 opacity-70" />
        </button>
      </div>
      <Drawer open={open} onOpenChange={(o) => set({ ticketOpen: o })}>
        <DrawerContent className="h-[92svh] max-h-[92svh] lg:hidden">
          <DrawerTitle className="sr-only">{t("label")}</DrawerTitle>
          <DrawerDescription className="sr-only">{t("summary", { items: t("items", { count }), total: fmt.money(totals.total) })}</DrawerDescription>
          <div className="min-h-0 flex-1">
            <TicketPanel />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

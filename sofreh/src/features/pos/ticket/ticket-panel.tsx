"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { resetDraft } from "@/store/actions/pos";
import { commit } from "@/store/db";
import { isChargeLine } from "../lib/draft-math";
import { useDraft, useRegisterId, useTicketPrice } from "../use-pos";
import { EmptyTicket } from "./empty-ticket";
import { Fulfilment } from "./fulfilment";
import { TicketActions } from "./ticket-actions";
import { TicketHeader } from "./ticket-header";
import { TicketLines } from "./ticket-lines";
import { TicketTotals } from "./ticket-totals";

/** The persistent ticket: header, guest details, lines, totals and Hold · Send · Charge. */
export function TicketPanel() {
  const t = useTranslations("pos.ticket");
  const draft = useDraft();
  const registerId = useRegisterId();
  const { totals, discounts, order } = useTicketPrice(draft);
  const closed = !!order && (order.status === "completed" || order.status === "cancelled" || order.status === "refunded") && draft.stage !== "done" && draft.stage !== "payment";
  const hasLines = draft.lines.some((l) => !isChargeLine(l));
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-card/50">
      <TicketHeader draft={draft} order={order} />
      {closed ? (
        <div className="flex items-center gap-2 border-b bg-chip-info px-3 py-2 text-sm text-chip-info-foreground" role="status">
          <Info className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">{t("closedElsewhere")}</span>
          <Button size="sm" variant="outline" onClick={() => commit((d) => resetDraft(d, registerId), { label: "pos.draft" })}>
            {t("startNew")}
          </Button>
        </div>
      ) : null}
      <Fulfilment draft={draft} />
      <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain" data-fly-target>
        {hasLines ? <TicketLines lines={draft.lines} guests={draft.channel === "dine_in" ? draft.guests : 0} locked={closed} /> : <EmptyTicket />}
      </div>
      <div className="shrink-0 space-y-3 border-t bg-background px-3 pt-3 pb-3">
        {hasLines ? <TicketTotals draft={draft} totals={totals} discounts={discounts} locked={closed} /> : null}
        <TicketActions draft={draft} due={totals.balance} />
      </div>
    </div>
  );
}

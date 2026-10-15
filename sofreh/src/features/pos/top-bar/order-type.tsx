"use client";

import { Bike, QrCode, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Segmented } from "@/components/ui/segmented";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Channel } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { isChargeLine } from "../lib/draft-math";
import { priceFor } from "../lib/lines";
import { qrPending } from "../selectors";
import { usePosUi } from "../state";
import { editTicket, useDraft, useRegisterId } from "../use-pos";

type TicketChannel = Exclude<Channel, "qr">;
const icons = { dine_in: UtensilsCrossed, takeaway: ShoppingBag, delivery: Bike } as const;

/** Dine-in / Takeaway / Delivery for the ticket, and the QR inbox with its waiting count. */
export function OrderTypeControl({ compact }: { compact?: boolean }) {
  const t = useTranslations("pos.topbar");
  const td = useTranslations("data.channel");
  const fmt = useFormat();
  const draft = useDraft();
  const registerId = useRegisterId();
  const orders = useDb((d) => d.orders);
  const items = useDb((d) => d.items);
  const waiting = useMemo(() => qrPending(orders).length, [orders]);
  const set = usePosUi((s) => s.set);
  const value: TicketChannel = draft.channel === "qr" ? "dine_in" : draft.channel;
  const locked = !!draft.orderId;

  const change = (channel: TicketChannel) => {
    if (channel === value) return;
    editTicket(registerId, (dr) => {
      dr.channel = channel;
      if (channel !== "dine_in") dr.tableIds = [];
      if (channel !== "delivery") {
        dr.lines = dr.lines.filter((l) => !isChargeLine(l));
        dr.deliveryZoneId = undefined;
      }
      // Channel prices: unsent dishes take this channel's price.
      for (const l of dr.lines) if (!l.sentAt && l.itemId && items[l.itemId]) l.unitPrice = priceFor(items[l.itemId], channel);
    });
  };

  return (
    <div className="flex items-center gap-1.5">
      <Segmented<TicketChannel>
        label={t("orderType")}
        size="lg"
        value={value}
        onChange={change}
        className="h-12"
        options={(["dine_in", "takeaway", "delivery"] as const).map((c) => {
          const Ico = icons[c];
          return { value: c, disabled: locked && c !== value, icon: <Ico className="size-4" />, label: compact ? <span className="sr-only">{td(c)}</span> : td(c) };
        })}
      />
      <button
        type="button"
        onClick={() => set({ panel: "qr" })}
        className={cn(
          "relative inline-flex h-12 items-center gap-2 rounded-lg border px-3 text-[0.8125rem] font-medium transition-colors hover:bg-muted",
          waiting ? "border-info/40 bg-chip-info text-chip-info-foreground" : "bg-muted/60 text-muted-foreground",
        )}
        aria-label={`${t("qrInbox")} (${fmt.integer(waiting)})`}
      >
        <QrCode className="size-4" />
        <span className={cn(compact && "sr-only")}>{t("qrInbox")}</span>
        <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums", waiting ? "bg-info text-info-foreground" : "bg-card text-muted-foreground")}>{fmt.integer(waiting)}</span>
      </button>
    </div>
  );
}

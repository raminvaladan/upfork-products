"use client";

import { Bike, QrCode, ShoppingBag, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusChip } from "@/components/domain/status-chip";
import { DishImage } from "@/components/media/dish-image";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Channel, Db, Order } from "@/mock/types";
import type { PaidState } from "./selectors";

export const channelIcon: Record<Channel, LucideIcon> = { dine_in: UtensilsCrossed, takeaway: ShoppingBag, delivery: Bike, qr: QrCode };

export function ChannelLabel({ channel, className, iconOnly }: { channel: Channel; className?: string; iconOnly?: boolean }) {
  const t = useTranslations("data.channel");
  const Ico = channelIcon[channel];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[0.8125rem] whitespace-nowrap", className)} title={t(channel)}>
      <Ico className="size-4 text-muted-foreground" />
      {iconOnly ? <span className="sr-only">{t(channel)}</span> : t(channel)}
    </span>
  );
}

const paidTone = { paid: "success", unpaid: "neutral", partial: "warning", refunded: "plum" } as const;

export function PaidChip({ state }: { state: PaidState }) {
  const t = useTranslations("orders.paid");
  return (
    <StatusChip tone={paidTone[state]} size="sm">
      {t(state)}
    </StatusChip>
  );
}

/** Who the order is for: the table(s) and covers, or the guest's name and phone. */
export function OrderFor({ order, db, compact }: { order: Order; db: Pick<Db, "tables" | "customers">; compact?: boolean }) {
  const t = useTranslations("orders.for");
  const l = useL();
  const fmt = useFormat();
  const tables = (order.tableIds ?? []).map((id) => db.tables[id]?.code).filter(Boolean);
  const customer = order.customerId ? db.customers[order.customerId] : undefined;
  if (tables.length)
    return (
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="font-mono text-[0.8125rem] font-semibold" dir="ltr">
            {tables.join(" + ")}
          </span>
          {!compact && order.guests ? <span className="text-xs text-muted-foreground">· {t("guests", { count: order.guests })}</span> : null}
        </span>
        {customer && !compact ? <span className="truncate text-[11px] text-muted-foreground">{l.name(customer)}</span> : null}
      </span>
    );
  const name = customer ? l.name(customer) : order.guestName ?? (order.channel === "takeaway" ? t("counter") : t("walkIn"));
  const phone = customer?.phone ?? order.guestPhone;
  return (
    <span className="flex min-w-0 flex-col leading-tight">
      <span className="truncate text-[0.8125rem] font-medium">{name}</span>
      {phone && !compact ? (
        <span className="truncate text-[11px] text-muted-foreground" dir="ltr">
          {fmt.digits(phone)}
        </span>
      ) : null}
    </span>
  );
}

/** Item count and up to three dish thumbnails. */
export function OrderThumbs({ order, max = 3 }: { order: Order; max?: number }) {
  const t = useTranslations("orders");
  const ids = [...new Set(order.lines.filter((l) => !l.voided).flatMap((l) => (l.comboChoices ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : [])))];
  const count = order.lines.filter((l) => !l.voided).reduce((s, l) => s + l.qty, 0);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex -space-x-2 rtl:space-x-reverse">
        {ids.slice(0, max).map((id) => (
          <span key={id} className="grid size-7 place-items-center rounded-full bg-muted ring-2 ring-card">
            <DishImage itemId={id} size={26} plate={false} />
          </span>
        ))}
      </span>
      <span className="text-xs whitespace-nowrap text-muted-foreground">{t("itemsCount", { count })}</span>
    </span>
  );
}

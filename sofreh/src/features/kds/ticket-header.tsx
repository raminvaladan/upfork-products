"use client";

import {
  Bike,
  CheckCircle2,
  Crown,
  QrCode,
  ShoppingBag,
  TriangleAlert,
  Users,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { ElapsedTimer, slaLevel } from "@/components/domain/elapsed";
import { initials } from "@/components/domain/person-avatar";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Channel, Course, Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { ageMin, type Lane } from "./model";

export const channelIcon: Record<Channel, LucideIcon> = {
  dine_in: Utensils,
  takeaway: ShoppingBag,
  delivery: Bike,
  qr: QrCode,
};

const band = {
  ok: "bg-success text-success-foreground",
  warn: "bg-primary text-primary-foreground",
  late: "bg-destructive text-destructive-foreground",
  ready: "bg-chip-success text-chip-success-foreground",
} as const;

/** Where the food goes: the table code, or the guest's name. */
export function useWhere(order: Order): string {
  const l = useL();
  const table = useDb((d) => (order.tableIds?.[0] ? d.tables[order.tableIds[0]] : undefined));
  const customer = useDb((d) => (order.customerId ? d.customers[order.customerId] : undefined));
  if (table) return table.code;
  return customer ? l.name(customer) : (order.guestName ?? "");
}

/**
 * The coloured band: basil while on time, saffron past the warning, pomegranate when late (the card's border
 * pulses too). Re-renders on its own every second, so the rest of the card stays still.
 */
export function TicketHeader({
  order,
  since,
  warn,
  late,
  lane,
  index,
  doneAt,
}: {
  order: Order;
  since: string;
  warn: number;
  late: number;
  lane: Lane;
  index?: number;
  doneAt?: string;
}) {
  const t = useTranslations("kds.ticket");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(1000);
  const where = useWhere(order);
  const server = useDb((d) => d.staff[order.serverId]);
  const level = lane === "ready" ? "ready" : now ? slaLevel(ageMin(since, now), warn, late) : "ok";
  const Icon = channelIcon[order.channel];
  const cookSecs = doneAt ? Math.max(0, (new Date(doneAt).getTime() - new Date(since).getTime()) / 1000) : 0;
  return (
    <header
      data-sla={level}
      className={cn("flex items-center gap-[0.6em] px-[0.9em] py-[0.55em] transition-colors duration-300", band[level])}
    >
      {index ? (
        <span
          className="grid size-[1.55em] shrink-0 place-items-center rounded-md bg-black/15 text-[0.85em] font-bold tabular-nums"
          aria-label={t("key", { n: index })}
        >
          {fmt.digits(index)}
        </span>
      ) : null}
      <span className="font-mono text-[1.7em] leading-none font-bold tabular-nums">
        {fmt.digits(`#${order.number}`)}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-[0.35em] text-[1.05em] font-semibold">
        <Icon className="size-[1.1em] shrink-0" aria-label={t(`channel.${order.channel}`)} />
        <bdi className="truncate">{where}</bdi>
      </span>
      {server ? (
        <span
          className="hidden size-[1.9em] shrink-0 place-items-center rounded-full bg-black/12 text-[0.8em] font-bold ring-1 ring-current/25 @[22em]:grid"
          title={l.name(server)}
        >
          {initials(l.name(server))}
        </span>
      ) : null}
      {lane === "ready" ? (
        <span className="flex shrink-0 items-center gap-1 text-[1.25em] font-bold tabular-nums">
          <CheckCircle2 className="size-[1em]" aria-label={t("done")} />
          {cookSecs ? fmt.clock(cookSecs) : null}
        </span>
      ) : (
        <ElapsedTimer
          since={since}
          warn={warn}
          late={late}
          plain
          className="shrink-0 text-[1.55em] leading-none font-bold"
        />
      )}
    </header>
  );
}

/** "Mains — fired 19:42" and the RUSH / VIP / ALLERGY flags. */
export function TicketMeta({ order, course, firedAt }: { order: Order; course?: Course; firedAt?: string }) {
  const t = useTranslations("kds.ticket");
  const tc = useTranslations("data.course");
  const fmt = useFormat();
  return (
    <div className="flex flex-wrap items-center gap-[0.4em] px-[0.9em] pt-[0.6em]">
      {order.guests && (order.channel === "dine_in" || order.channel === "qr") ? (
        <span
          className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-full px-[0.6em] py-[0.15em] text-[0.82em] font-medium tabular-nums"
          title={t("guests", { count: order.guests })}
        >
          <Users className="size-[1em]" aria-hidden />
          {fmt.integer(order.guests)}
        </span>
      ) : null}
      {course && firedAt ? (
        <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-[0.7em] py-[0.15em] text-[0.82em] font-medium">
          {t("fired", { course: tc(course), time: fmt.time(firedAt) })}
        </span>
      ) : null}
      {order.flags.includes("rush") ? (
        <span className="bg-destructive text-destructive-foreground inline-flex items-center gap-1 rounded-full px-[0.6em] py-[0.15em] text-[0.78em] font-bold tracking-wide">
          <Zap className="size-[1em]" aria-hidden />
          {t("rush")}
        </span>
      ) : null}
      {order.flags.includes("vip") ? (
        <span className="bg-chip-plum text-chip-plum-foreground inline-flex items-center gap-1 rounded-full px-[0.6em] py-[0.15em] text-[0.78em] font-bold tracking-wide">
          <Crown className="size-[1em]" aria-hidden />
          {t("vip")}
        </span>
      ) : null}
      {order.flags.includes("allergy") ? (
        <span className="border-destructive-ink text-destructive-ink inline-flex items-center gap-1 rounded-full border px-[0.6em] py-[0.1em] text-[0.78em] font-bold tracking-wide">
          <TriangleAlert className="size-[1em]" aria-hidden />
          {t("allergy")}
        </span>
      ) : null}
    </div>
  );
}

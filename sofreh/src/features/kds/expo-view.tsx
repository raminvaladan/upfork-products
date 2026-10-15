"use client";

import { Bike, Check, CircleDashed, Hourglass, PackageCheck, PersonStanding } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { memo, useMemo } from "react";
import { ElapsedTimer, slaLevel } from "@/components/domain/elapsed";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { ageMin, stationProgress, type StationState, type Ticket } from "./model";
import { useTicketActions } from "./ticket-actions";
import type { CardCommon } from "./ticket-slot";
import { channelIcon, useWhere } from "./ticket-header";

const stateLook: Record<StationState, { cls: string; icon: typeof Check }> = {
  done: { cls: "bg-chip-success text-chip-success-foreground", icon: Check },
  cooking: { cls: "bg-chip-warning text-chip-warning-foreground", icon: Hourglass },
  queued: { cls: "bg-chip-neutral text-chip-neutral-foreground", icon: CircleDashed },
};

/** Ready orders first (longest waiting at the pass first), then the rest by age. */
export function expoOrder(tickets: Ticket[]): Ticket[] {
  return [...tickets].sort(
    (a, b) =>
      Number(b.lane === "ready") - Number(a.lane === "ready") ||
      (a.lane === "ready"
        ? (a.order.readyAt ?? "").localeCompare(b.order.readyAt ?? "")
        : a.since.localeCompare(b.since)),
  );
}

/** The pass: one row per order with every station's progress, and the hand-off when it is all done. */
export function ExpoView({ tickets, common }: { tickets: Ticket[]; common: CardCommon }) {
  const t = useTranslations("kds");
  const reduce = useReducedMotion();
  const rtl = useLocale() === "fa";
  const rows = useMemo(() => expoOrder(tickets), [tickets]);
  return (
    <ul className="no-scrollbar flex h-full min-h-0 flex-col gap-2.5 overflow-y-auto p-1.5 pb-3" aria-label={t("views.expo")}>
      <AnimatePresence initial={false} mode="popLayout">
        {rows.map((tk) => (
          <motion.li
            key={tk.id}
            layout="position"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: rtl ? "-40%" : "40%", transition: { duration: 0.28 } }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            <ExpoRow
              order={tk.order}
              since={tk.since}
              warn={tk.warn}
              late={tk.late}
              ready={tk.lane === "ready"}
              editable={common.editable}
              index={common.indexOf.get(tk.id)}
              selected={common.selectedId === tk.id}
            />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

const ExpoRow = memo(function ExpoRow({
  order,
  since,
  warn,
  late,
  ready,
  editable,
  index,
  selected,
}: {
  order: Order;
  since: string;
  warn: number;
  late: number;
  ready: boolean;
  editable: boolean;
  index?: number;
  selected: boolean;
}) {
  const t = useTranslations("kds");
  const fmt = useFormat();
  const l = useL();
  const act = useTicketActions();
  const items = useDb((d) => d.items);
  const stations = useDb((d) => d.stations);
  const stationOrder = useMemo(() => Object.keys(stations), [stations]);
  const progress = useMemo(() => stationProgress(order, items, stationOrder), [order, items, stationOrder]);
  const where = useWhere(order);
  const Icon = channelIcon[order.channel];
  const done = progress.filter((p) => p.state === "done").length;
  const handLabel =
    order.channel === "takeaway"
      ? t("expo.pickedUp")
      : order.channel === "delivery"
        ? t("expo.toRider")
        : t("expo.callRunner");
  const HandIcon = order.channel === "takeaway" ? PackageCheck : order.channel === "delivery" ? Bike : PersonStanding;
  return (
    <div
      className={cn(
        "bg-card relative flex flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden rounded-lg border py-3 ps-6 pe-3",
        ready && "border-success/60",
        selected && "outline-primary outline-3 outline-offset-2",
      )}
      onPointerDown={() => act.select(order.id)}
    >
      <SlaEdge since={since} warn={warn} late={late} ready={ready} />
      <div className="flex min-w-[13em] items-center gap-3">
        {index ? (
          <span
            className="bg-muted grid size-[1.55em] shrink-0 place-items-center rounded-md text-[0.85em] font-bold tabular-nums"
            aria-label={t("ticket.key", { n: index })}
          >
            {fmt.digits(index)}
          </span>
        ) : null}
        <span className="font-mono text-[1.7em] leading-none font-bold tabular-nums">
          {fmt.digits(`#${order.number}`)}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-[1.05em] font-semibold">
          <Icon
            className="text-muted-foreground size-[1.1em] shrink-0"
            aria-label={t(`ticket.channel.${order.channel}`)}
          />
          <bdi className="truncate">{where}</bdi>
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {progress.map((p) => {
          const look = stateLook[p.state];
          return (
            <span
              key={p.stationId}
              className={cn(
                "inline-flex h-[2.2em] items-center gap-1.5 rounded-full px-3 text-[0.95em] font-semibold",
                look.cls,
              )}
            >
              <look.icon className="size-[1em]" strokeWidth={2.5} aria-hidden />
              {l.t(stations[p.stationId]?.name)}
              <span className="sr-only">{t(`expo.state.${p.state}`)}</span>
            </span>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground text-[0.9em] tabular-nums">
          {t("expo.progress", { done: fmt.integer(done), total: fmt.integer(progress.length) })}
        </span>
        <ElapsedTimer since={since} warn={warn} late={late} className="w-[4.2em] text-end text-[1.35em] font-bold" />
        <Button
          className="h-[3.5em] min-w-[11em] text-[1em] font-semibold"
          variant={ready ? "default" : "outline"}
          disabled={!ready || !editable}
          onClick={() => act.handOff(order)}
        >
          <HandIcon className="size-[1.15em]" />
          {handLabel}
        </Button>
      </div>
    </div>
  );
});

function SlaEdge({ since, warn, late, ready }: { since: string; warn: number; late: number; ready: boolean }) {
  const now = useNow(1000);
  const level = ready ? "ready" : now ? slaLevel(ageMin(since, now), warn, late) : "ok";
  return (
    <span
      data-sla={level}
      aria-hidden
      className={cn(
        "absolute inset-y-0 start-0 w-1.5",
        level === "ready" || level === "ok"
          ? "bg-success"
          : level === "warn"
            ? "bg-primary"
            : "bg-destructive animate-pulse",
      )}
    />
  );
}

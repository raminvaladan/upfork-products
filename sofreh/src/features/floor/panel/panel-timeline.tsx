"use client";

/** Today's bookings for one table as a mini timeline (blocks by status, a now-line), with the list below. */
import { CalendarX2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { ReservationStatusChip } from "@/components/domain/status-chip";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { HOUR, MIN } from "@/lib/time";
import type { Reservation } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { tableReservations } from "../selectors";

const blockTone: Record<Reservation["status"], string> = {
  pending: "border border-dashed border-muted-foreground/60 bg-card",
  confirmed: "bg-info/80",
  arrived: "bg-warning",
  seated: "bg-warning",
  completed: "bg-muted-foreground/35",
  no_show: "bg-destructive/70",
  cancelled: "bg-muted",
};

export function PanelTimeline({ tableId }: { tableId: string }) {
  const t = useTranslations("floor.panel");
  const fmt = useFormat();
  const l = useL();
  const reservations = useDb((d) => d.reservations);
  const now = useNow(30_000);
  const list = useMemo(() => (now ? tableReservations({ reservations }, tableId, now) : []), [reservations, tableId, now]);
  if (!now) return null;
  // The window: from the earlier of 17:00-ish (first booking, or 3 h ago) to the later of the last end or 3 h ahead.
  const starts = list.map((r) => new Date(r.startAt).getTime());
  const ends = list.map((r, i) => starts[i] + r.durationMin * MIN);
  const from = Math.floor(Math.min(now - 3 * HOUR, ...starts) / HOUR) * HOUR;
  const to = Math.ceil(Math.max(now + 3 * HOUR, ...ends) / HOUR) * HOUR;
  const span = to - from;
  const pct = (ms: number) => `${((ms - from) / span) * 100}%`;
  const hours = Array.from({ length: Math.round(span / HOUR) + 1 }, (_, i) => from + i * HOUR);

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{t("today")}</h3>
      <div className="relative pt-1" aria-hidden>
        <div className="relative h-7 overflow-hidden rounded-md bg-muted/60">
          {list.map((r, i) => (
            <span key={r.id} className={cn("absolute inset-y-1 rounded-sm", blockTone[r.status])} style={{ insetInlineStart: pct(starts[i]), width: `${(r.durationMin * MIN * 100) / span}%` }} title={r.guestName} />
          ))}
          <span className="absolute inset-y-0 w-0.5 bg-destructive" style={{ insetInlineStart: pct(now) }} />
        </div>
        <div className="relative mt-1 h-4 text-[10px] text-muted-foreground tabular-nums">
          {hours.map((h, i) =>
            i % (hours.length > 9 ? 2 : 1) === 0 ? (
              <span
                key={h}
                className={cn("absolute", i === 0 ? "" : i === hours.length - 1 ? "-translate-x-full rtl:translate-x-full" : "-translate-x-1/2 rtl:translate-x-1/2")}
                style={{ insetInlineStart: pct(h) }}
              >
                {fmt.time(h)}
              </span>
            ) : null,
          )}
        </div>
      </div>
      {list.length ? (
        <ul className="divide-y rounded-md border text-sm">
          {list.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="font-semibold tabular-nums">{fmt.time(r.startAt)}</span>
                <span className="truncate">{l.fa ? r.guestNameFa ?? r.guestName : r.guestName}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{t("party", { n: r.partySize })}</span>
              </span>
              <ReservationStatusChip status={r.status} size="sm" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 rounded-md border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
          <CalendarX2 className="size-4" />
          {t("noBookings")}
        </p>
      )}
    </section>
  );
}

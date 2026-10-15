"use client";

/** Cards for the rail: an arriving reservation (countdown, Seat) and a waitlist party (waited vs quoted, Seat, Notify). */
import { BellRing, Crown, MapPin, StickyNote, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReservationStatusChip, StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { MIN } from "@/lib/time";
import type { Reservation, WaitlistEntry } from "@/mock/types";
import { useDb } from "@/store/hooks";

const tagKey = (x: string) => x.toLowerCase().replace(/\s+/g, "_");

export function ReservationCard({ r, now, canAct, onSeat }: { r: Reservation; now: number; canAct: boolean; onSeat: (r: Reservation, free: boolean) => void }) {
  const t = useTranslations("floor.rail");
  const fmt = useFormat();
  const l = useL();
  const tables = useDb((d) => d.tables);
  const mins = Math.round((new Date(r.startAt).getTime() - now) / MIN);
  const free = r.tableIds.length > 0 && r.tableIds.every((id) => tables[id] && !tables[id].mergedInto && (tables[id].status === "available" || tables[id].status === "reserved"));
  const late = mins < 0;
  return (
    <li className={cn("rounded-lg border bg-card p-3 shadow-xs", late && "border-warning/60")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tabular-nums">{fmt.time(r.startAt)}</span>
            <span className={cn("text-xs font-medium tabular-nums", late ? "text-warning-ink" : mins <= 15 ? "text-info-ink" : "text-muted-foreground")}>
              {late ? t("late", { time: fmt.duration(-mins) }) : mins === 0 ? t("dueNow") : t("in", { time: fmt.duration(mins) })}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-medium">
            {r.tags.includes("VIP") ? <Crown className="size-3.5 shrink-0 text-plum-ink" aria-label="VIP" /> : null}
            <span className="truncate">{l.fa ? r.guestNameFa ?? r.guestName : r.guestName}</span>
          </p>
        </div>
        <ReservationStatusChip status={r.status} size="sm" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Users className="size-3.5" />
          {fmt.integer(r.partySize)}
        </span>
        <span className="flex items-center gap-1 tabular-nums">
          <MapPin className="size-3.5" />
          {r.tableIds.length ? r.tableIds.map((id) => fmt.digits(tables[id]?.code ?? id)).join(" + ") : t("noTable")}
        </span>
        {r.tags.filter((x) => x !== "VIP").slice(0, 2).map((x) => (
          <span key={x} className="rounded-full bg-muted px-1.5 py-px text-[11px]">
            {t.has(`tag.${tagKey(x)}`) ? t(`tag.${tagKey(x)}`) : x}
          </span>
        ))}
      </div>
      {canAct ? (
        <Button size="sm" variant={free ? "default" : "outline"} className="mt-2.5 w-full" onClick={() => onSeat(r, free)}>
          {free ? t("seatAt", { tables: r.tableIds.map((id) => fmt.digits(tables[id]?.code ?? "")).join(" + ") }) : t("chooseTable")}
        </Button>
      ) : null}
    </li>
  );
}

export function WaitlistCard({ w, now, canAct, onSeat, onNotify }: { w: WaitlistEntry; now: number; canAct: boolean; onSeat: (w: WaitlistEntry) => void; onNotify: (w: WaitlistEntry) => void }) {
  const t = useTranslations("floor.rail");
  const tw = useTranslations("data.waitlistStatus");
  const fmt = useFormat();
  const l = useL();
  const waited = Math.max(0, (now - new Date(w.joinedAt).getTime()) / MIN);
  const over = waited > w.quotedMin;
  return (
    <li className="rounded-lg border bg-card p-3 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{l.fa ? w.guestNameFa ?? w.guestName : w.guestName}</p>
          <p className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="size-3.5" />
              {fmt.integer(w.partySize)}
            </span>
            <span className={cn("tabular-nums", over ? "font-semibold text-warning-ink" : "")}>{t("waited", { waited: fmt.integer(Math.floor(waited)), quoted: fmt.integer(w.quotedMin) })}</span>
          </p>
        </div>
        <StatusChip tone={w.status === "notified" ? "info" : "neutral"} icon={w.status === "notified" ? BellRing : undefined} size="sm">
          {tw(w.status)}
        </StatusChip>
      </div>
      {w.notes ? (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
          <StickyNote className="mt-px size-3.5 shrink-0" />
          <span className="line-clamp-2">{w.notes}</span>
        </p>
      ) : null}
      {canAct ? (
        <div className="mt-2.5 flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => onSeat(w)}>
            {t("seat")}
          </Button>
          {w.status === "waiting" ? (
            <Button size="sm" variant="outline" onClick={() => onNotify(w)}>
              <BellRing />
              {t("notify")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

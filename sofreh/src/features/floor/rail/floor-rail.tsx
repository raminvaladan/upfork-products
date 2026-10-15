"use client";

/**
 * The end-side rail: bookings arriving in the next three hours (with countdowns and Seat) and the waitlist
 * (Seat makes suitable free tables pulse on the map; click one to seat). Collapses to a slim strip.
 */
import { CalendarClock, ChevronsLeft, ChevronsRight, Hourglass } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useCan } from "@/components/domain/can";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Reservation, WaitlistEntry } from "@/mock/types";
import { simNow, getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { lightestWaiter, upcomingReservations } from "../selectors";
import { useFloorActions } from "../use-floor-actions";
import { ReservationCard, WaitlistCard } from "./rail-cards";

export function useRailData() {
  const reservations = useDb((d) => d.reservations);
  const waitlist = useDb((d) => d.waitlist);
  const now = useNow(15_000);
  const arriving = useMemo(() => (now ? upcomingReservations({ reservations }, now, 180) : []), [reservations, now]);
  const waiting = useMemo(() => Object.values(waitlist).filter((w) => w.status === "waiting" || w.status === "notified").sort((a, b) => a.joinedAt.localeCompare(b.joinedAt)), [waitlist]);
  return { arriving, waiting, now };
}

export function RailContent({ onPick, className }: { onPick: () => void; className?: string }) {
  const t = useTranslations("floor.rail");
  const fmt = useFormat();
  const l = useL();
  const { can } = useCan();
  const canAct = can("floor", "edit");
  const set = useFloorUi((s) => s.set);
  const actions = useFloorActions();
  const { arriving, waiting, now } = useRailData();
  const name = (x: { guestName: string; guestNameFa?: string }) => (l.fa ? x.guestNameFa ?? x.guestName : x.guestName);

  const seatRsv = (r: Reservation, free: boolean) => {
    if (free) return void actions.seatReservation(r.id, name(r), undefined, lightestWaiter(getDb(), simNow()));
    set({ pick: { kind: "seat", party: r.partySize, rsvId: r.id, name: name(r) } });
    onPick();
  };
  const seatWait = (w: WaitlistEntry) => {
    set({ pick: { kind: "seat", party: w.partySize, entryId: w.id, name: name(w) } });
    onPick();
  };

  return (
    <div className={cn("space-y-5", className)}>
      <section aria-labelledby="rail-arriving">
        <h3 id="rail-arriving" className="mb-2 flex items-center justify-between text-xs font-semibold tracking-wide text-muted-foreground uppercase rtl:tracking-normal rtl:normal-case">
          {t("arriving")}
          <span className="rounded-full bg-chip-info px-1.5 py-px text-chip-info-foreground tabular-nums">{fmt.integer(arriving.length)}</span>
        </h3>
        {arriving.length ? (
          <ul className="space-y-2">
            {arriving.map((r) => (
              <ReservationCard key={r.id} r={r} now={now} canAct={canAct} onSeat={seatRsv} />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">{t("noArrivals")}</p>
        )}
      </section>
      <section aria-labelledby="rail-waitlist">
        <h3 id="rail-waitlist" className="mb-2 flex items-center justify-between text-xs font-semibold tracking-wide text-muted-foreground uppercase rtl:tracking-normal rtl:normal-case">
          {t("waitlist")}
          <span className="rounded-full bg-chip-warning px-1.5 py-px text-chip-warning-foreground tabular-nums">{fmt.integer(waiting.length)}</span>
        </h3>
        {waiting.length ? (
          <ul className="space-y-2">
            {waiting.map((w) => (
              <WaitlistCard key={w.id} w={w} now={now} canAct={canAct} onSeat={seatWait} onNotify={(x) => void actions.notifyWaitlist(x.id, name(x))} />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">{t("noWaitlist")}</p>
        )}
      </section>
      <Button asChild variant="link" size="sm" className="px-0">
        <Link href="/reservations">{t("openReservations")}</Link>
      </Button>
    </div>
  );
}

export function FloorRail({ open, onToggle, onPick }: { open: boolean; onToggle: () => void; onPick: () => void }) {
  const t = useTranslations("floor.rail");
  const fmt = useFormat();
  const { arriving, waiting } = useRailData();
  if (!open) {
    return (
      <aside className="flex w-12 shrink-0 flex-col items-center gap-3 rounded-lg border bg-card py-3 shadow-xs" aria-label={t("title")}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={onToggle} aria-label={t("expand")} aria-expanded={false}>
              <ChevronsLeft className="rtl:-scale-x-100" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">{t("expand")}</TooltipContent>
        </Tooltip>
        <button type="button" onClick={onToggle} className="flex flex-col items-center gap-1 text-info-ink" aria-label={t("arrivingCount", { n: arriving.length })}>
          <CalendarClock className="size-4" />
          <span className="text-xs font-semibold tabular-nums">{fmt.integer(arriving.length)}</span>
        </button>
        <button type="button" onClick={onToggle} className="flex flex-col items-center gap-1 text-warning-ink" aria-label={t("waitingCount", { n: waiting.length })}>
          <Hourglass className="size-4" />
          <span className="text-xs font-semibold tabular-nums">{fmt.integer(waiting.length)}</span>
        </button>
      </aside>
    );
  }
  return (
    <aside className="flex w-[300px] shrink-0 flex-col overflow-hidden rounded-lg border bg-card shadow-xs" aria-label={t("title")}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{t("title")}</h2>
        <Button variant="ghost" size="icon-xs" onClick={onToggle} aria-label={t("collapse")} aria-expanded>
          <ChevronsRight className="rtl:-scale-x-100" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto bg-muted/30 p-3">
        <RailContent onPick={onPick} />
      </div>
    </aside>
  );
}

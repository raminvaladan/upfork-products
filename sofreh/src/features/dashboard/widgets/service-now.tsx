"use client";

import { CalendarClock, Hourglass, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, type ReactNode } from "react";
import { Gauge } from "@/components/charts/sparkline";
import { MiniFloorMap } from "@/features/floor/mini-floor-map";
import { zoneCounts } from "@/features/floor/selectors";
import { useFigures } from "@/features/reports/ui/use-figures";
import { Link, useRouter } from "@/i18n/navigation";
import { useL } from "@/hooks/use-format";
import { useDb, useNow } from "@/store/hooks";
import { activeOrders, KITCHEN, lateTickets, ticketAge } from "@/store/selectors";
import { WidgetCard } from "../widget-card";

/** Tickets the kitchen can hold before it is "in the weeds" (the gauge's full scale). */
export const KITCHEN_CAPACITY = 18;

/** Row B: the room right now — live floor, kitchen load, open checks, the waitlist and the next booking. */
export function ServiceNow() {
  const t = useTranslations("dashboard.service");
  const f = useFigures();
  const l = useL();
  const router = useRouter();
  const now = useNow(15_000);
  const db = useDb((d) => d);
  const { tables, waitlist, reservations } = db;

  const s = useMemo(() => {
    const active = activeOrders(db);
    const kitchen = active.filter((o) => KITCHEN.includes(o.status) && o.lines.some((x) => x.sentAt && !x.voided && x.kdsState !== "done"));
    const late = lateTickets(db, now).length;
    const wait = kitchen.length ? kitchen.reduce((a, o) => a + ticketAge(o, now), 0) / kitchen.length : 0;
    const open = active.filter((o) => o.totals.balance > 0);
    const queue = Object.values(waitlist).filter((w) => w.status === "waiting" || w.status === "notified");
    const longest = queue.reduce((m, w) => Math.max(m, (now - new Date(w.joinedAt).getTime()) / 60_000), 0);
    const next = Object.values(reservations)
      .filter((r) => (r.status === "confirmed" || r.status === "pending") && new Date(r.startAt).getTime() > now)
      .sort((a, b) => a.startAt.localeCompare(b.startAt))[0];
    return { kitchen: kitchen.length, late, wait, openValue: open.reduce((a, o) => a + o.totals.balance, 0), openCount: open.length, queue: queue.length, longest, next };
  }, [db, waitlist, reservations, now]);
  const occ = useMemo(() => zoneCounts(tables).all, [tables]);

  return (
    <WidgetCard title={t("title")} description={t("description", { busy: f.count(occ.occupied), total: f.count(occ.total) })} footer={t("openFloor")} footerHref="/floor" bodyClassName="gap-4">
      <MiniFloorMap className="rounded-md bg-muted/40" onTableClick={(id) => router.push(`/floor?table=${id}`)} label={t("mapLabel")} />
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4">
        <Link href="/kds" className="flex flex-col items-center rounded-md border-e pe-4 outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          <Gauge value={s.kitchen} max={KITCHEN_CAPACITY} size={108} />
          <p className="-mt-1 font-display text-xl leading-none font-semibold tabular-nums">{f.count(s.kitchen)}</p>
          <p className="mt-1 text-center text-xs font-medium">{t("kitchenLoad")}</p>
          <p className="text-center text-[11px] text-muted-foreground tabular-nums">
            {t("avgWait", { time: f.minutes(s.wait) })}
            {s.late ? (
              <>
                {" · "}
                <span className="font-semibold text-destructive-ink">{t("late", { count: s.late })}</span>
              </>
            ) : null}
          </p>
        </Link>
        <div className="flex min-w-0 flex-col gap-2.5">
          <Stat icon={<ReceiptText />} label={t("openChecks", { count: s.openCount })} href="/orders" value={f.money(s.openValue)} />
          <Stat icon={<Hourglass />} label={t("waitlist")} href="/reservations?view=waitlist" value={s.queue ? t("parties", { count: s.queue }) : t("noQueue")} sub={s.queue ? t("longest", { time: f.minutes(s.longest) }) : undefined} />
          <Stat
            icon={<CalendarClock />}
            label={t("nextBooking")}
            href="/reservations"
            value={s.next ? f.fmt.relative(s.next.startAt, now) : t("noBookings")}
            sub={s.next ? `${l.fa ? s.next.guestNameFa || s.next.guestName : s.next.guestName} · ${t("party", { count: s.next.partySize })}` : undefined}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function Stat({ icon, label, href, value, sub }: { icon: ReactNode; label: ReactNode; href: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <Link href={href} className="group -m-1 flex min-w-0 items-center gap-2.5 rounded-md p-1 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40">
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground [&_svg]:size-4">{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[11px] text-muted-foreground">{label}</span>
        <span className="block truncate text-sm font-semibold tabular-nums">{value}</span>
        {sub ? <span className="block truncate text-[11px] text-muted-foreground">{sub}</span> : null}
      </span>
    </Link>
  );
}

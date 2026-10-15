"use client";

import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Crown, GanttChart, Hourglass, List, Plus, TriangleAlert, Users, UsersRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { DayPicker as PersianDayPicker } from "react-day-picker/persian";
import { useCan } from "@/components/domain/can";
import { Guard } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { reservationsOn, serviceDayOf, serviceWindow } from "@/lib/reservations";
import { dateKey, dayStart, DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Reservation } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { CalendarView } from "./calendar-view";
import { ListView, type ListScope } from "./list-view";
import { RsvDetail } from "./rsv-detail";
import { RsvForm, type FormSeed } from "./rsv-form";
import { Timeline } from "./timeline";
import { useRsvUrl, type RsvView } from "./use-rsv-url";
import { WaitlistView } from "./waitlist-view";

export function ReservationsView() {
  return (
    <Ready fallback={<Skeletons />}>
      <Guard resource="reservations">
        <Body />
      </Guard>
    </Ready>
  );
}

function Skeletons() {
  return (
    <div className="space-y-5" aria-busy>
      <div className="space-y-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-[30rem] max-w-full" />
      </div>
      <Skeleton className="h-9 w-full max-w-3xl" />
      <Skeleton className="h-[28rem] w-full" />
    </div>
  );
}

function Body() {
  const t = useTranslations("reservations");
  const fmt = useFormat();
  const { can } = useCan();
  const { q, set } = useRsvUrl();
  const now = useNow(30_000);
  const today = serviceDayOf(now);
  const day = q.date ?? today;
  const settings = useDb((d) => d.settings);
  const reservations = useDb((d) => d.reservations);
  const waitlist = useDb((d) => d.waitlist);
  const adding = !!q.add;
  const setAdding = (v: boolean) => void set({ add: v ? "1" : null });

  // Quick-create link /reservations?new=1 opens the booking sheet.
  useEffect(() => {
    if (q.new) void set({ new: null, edit: "new" });
  }, [q.new, set]);

  const list = useMemo(() => reservationsOn(reservations, day), [reservations, day]);
  const win = useMemo(() => serviceWindow(settings, day), [settings, day]);
  const live = list.filter((r) => r.status !== "cancelled");
  const summary = {
    bookings: live.length,
    covers: live.filter((r) => r.status !== "no_show").reduce((s, r) => s + r.partySize, 0),
    vip: live.filter((r) => r.tags.includes("VIP")).length,
    large: live.filter((r) => r.partySize >= 6).length,
    allergies: live.filter((r) => r.tags.includes("Allergy")).length,
    waiting: Object.values(waitlist).filter((w) => w.status === "waiting" || w.status === "notified").length,
  };

  const selected = q.rsv ? reservations[q.rsv] : undefined;
  const editing = q.edit && q.edit !== "new" ? reservations[q.edit] : undefined;
  const formOpen = q.edit === "new" || !!editing;
  const seed: FormSeed = { at: q.t ? Number(q.t) : undefined, tableId: q.table ?? undefined, date: day, customerId: q.customer ?? undefined };

  const open = (r: Reservation) => void set({ rsv: r.id });
  const edit = (r: Reservation) => void set({ edit: r.id, rsv: null });
  const go = (key: string) => void set({ date: key === today ? null : key });
  const shift = (n: number) => go(dateKey(dayStart(day).getTime() + n * DAY + 3 * 3_600_000));

  const views: { value: RsvView; label: string; icon: React.ReactNode }[] = [
    { value: "timeline", label: t("views.timeline"), icon: <GanttChart className="size-3.5" /> },
    { value: "list", label: t("views.list"), icon: <List className="size-3.5" /> },
    { value: "calendar", label: t("views.calendar"), icon: <CalendarRange className="size-3.5" /> },
    { value: "waitlist", label: t("views.waitlist"), icon: <Hourglass className="size-3.5" /> },
  ];

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            {can("reservations", "create") ? (
              <Button
                variant="outline"
                onClick={() => void set({ view: "waitlist", add: "1" })}
              >
                <Hourglass />
                {t("addWaitlist")}
              </Button>
            ) : null}
            {can("reservations", "create") ? (
              <Button onClick={() => void set({ edit: "new", t: null, table: null })}>
                <Plus />
                {t("newReservation")}
              </Button>
            ) : null}
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {q.view !== "calendar" && q.view !== "waitlist" ? (
              <div className="flex items-center gap-1 rounded-lg border bg-card p-0.5">
                <Button variant="ghost" size="icon-sm" onClick={() => shift(-1)} aria-label={t("nav.prev")}>
                  <ChevronLeft className="rtl:-scale-x-100" />
                </Button>
                <Button variant={day === today ? "secondary" : "ghost"} size="sm" onClick={() => go(today)}>
                  {t("nav.today")}
                </Button>
                <DayPick day={day} onPick={go} />
                <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} aria-label={t("nav.next")}>
                  <ChevronRight className="rtl:-scale-x-100" />
                </Button>
              </div>
            ) : null}
            {q.view !== "calendar" ? (
              <ul className="flex flex-wrap items-center gap-1.5" aria-label={t("title")}>
                <Stat icon={<CalendarDays />} label={t("summary.bookings")} value={fmt.integer(summary.bookings)} />
                <Stat icon={<UsersRound />} label={t("summary.covers")} value={fmt.integer(summary.covers)} />
                {summary.vip ? <Stat icon={<Crown />} label={t("summary.vip")} value={fmt.integer(summary.vip)} tone="plum" /> : null}
                {summary.large ? <Stat icon={<Users />} label={t("summary.large")} value={fmt.integer(summary.large)} /> : null}
                {summary.allergies ? <Stat icon={<TriangleAlert />} label={t("summary.allergies")} value={fmt.integer(summary.allergies)} tone="warning" /> : null}
                {summary.waiting ? <Stat icon={<Hourglass />} label={t("summary.waiting")} value={fmt.integer(summary.waiting)} tone="info" /> : null}
              </ul>
            ) : null}
          </div>
          <Segmented label={t("views.label")} size="sm" value={q.view} onChange={(v) => void set({ view: v })} options={views} />
        </div>
      </PageHeader>

      {q.view === "timeline" ? (
        win ? (
          <Timeline list={list} window={{ open: win.open, close: win.close }} now={now} onOpen={open} onNew={(at, tableId) => void set({ edit: "new", t: String(at), table: tableId })} />
        ) : (
          <EmptyState illustration="closed-sign" title={t("timeline.closed")} />
        )
      ) : q.view === "list" ? (
        <ListView day={day} scope={q.scope as ListScope} onScope={(s) => void set({ scope: s })} onOpen={open} onEdit={edit} />
      ) : q.view === "calendar" ? (
        <CalendarView day={day} mode={q.cal} onMode={(m) => void set({ cal: m })} onDay={go} onPickDay={(k) => void set({ date: k === today ? null : k, view: "timeline" })} />
      ) : (
        <WaitlistView adding={adding} onAdding={setAdding} />
      )}

      <Sheet open={!!selected} onOpenChange={(o) => !o && void set({ rsv: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-md">{selected ? <RsvDetail r={selected} onEdit={() => edit(selected)} /> : null}</SheetContent>
      </Sheet>
      <Sheet open={formOpen} onOpenChange={(o) => !o && void set({ edit: null, t: null, table: null, customer: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-3xl">
          {formOpen ? (
            <RsvForm
              key={editing?.id ?? `new-${q.t ?? ""}-${q.table ?? ""}`}
              existing={editing}
              seed={seed}
              onDone={(id) => {
                const r = id ? reservations[id] : undefined;
                void set({ edit: null, t: null, table: null, customer: null, rsv: null, date: r ? (serviceDayOf(new Date(r.startAt).getTime()) === today ? null : serviceDayOf(new Date(r.startAt).getTime())) : q.date });
              }}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: "plum" | "warning" | "info" }) {
  return (
    <li
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[0.8125rem] [&_svg]:size-3.5 [&_svg]:text-muted-foreground",
        tone === "plum" && "[&_svg]:text-plum",
        tone === "warning" && "[&_svg]:text-warning",
        tone === "info" && "[&_svg]:text-info",
      )}
    >
      {icon}
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </li>
  );
}

function DayPick({ day, onPick }: { day: string; onPick: (key: string) => void }) {
  const t = useTranslations("reservations.nav");
  const fmt = useFormat();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const selected = dayStart(day);
  const pick = (d: Date | undefined) => {
    if (!d) return;
    onPick(dateKey(d));
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 font-medium" aria-label={t("pick")}>
          <CalendarDays className="text-muted-foreground" />
          {fmt.date(selected, "weekdayShort")} · {fmt.date(selected, "medium")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        {locale === "fa" ? <PersianDayPicker mode="single" selected={selected} onSelect={pick} defaultMonth={selected} className="text-sm" /> : <Calendar mode="single" selected={selected} onSelect={pick} defaultMonth={selected} />}
      </PopoverContent>
    </Popover>
  );
}

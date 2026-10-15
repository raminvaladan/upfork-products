"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useFormat } from "@/hooks/use-format";
import { serviceDayOf, startMs } from "@/lib/reservations";
import { dateKey, dayStart, DAY, MIN } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Reservation } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { blockStyle, useRsvName } from "./rsv-bits";

/** Year, month and day of a date in the Persian or Gregorian calendar (local time). */
function parts(d: Date, jalali: boolean) {
  if (!jalali) return { y: d.getFullYear(), m: d.getMonth(), day: d.getDate() };
  const p = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const n = (type: string) => Number(p.find((x) => x.type === type)?.value);
  return { y: n("year"), m: n("month") - 1, day: n("day") };
}

/** The days of the month that contains `key`, in the chosen calendar. */
function monthOf(key: string, jalali: boolean): string[] {
  const d = dayStart(key);
  const { y, m, day } = parts(d, jalali);
  const first = new Date(d.getTime() - (day - 1) * DAY + 3 * 3_600_000);
  const out: string[] = [];
  for (let t = first.getTime(); ; t += DAY) {
    const p = parts(new Date(t), jalali);
    if (p.m !== m || p.y !== y) break;
    out.push(dateKey(t));
  }
  return out;
}

export function CalendarView({ day, mode, onMode, onDay, onPickDay }: { day: string; mode: "month" | "week"; onMode: (m: "month" | "week") => void; onDay: (key: string) => void; onPickDay: (key: string) => void }) {
  const t = useTranslations("reservations");
  const fmt = useFormat();
  const locale = useLocale() as "en" | "fa";
  const jalali = useDb((d) => d.settings.calendar[locale]) === "jalali";
  const reservations = useDb((d) => d.reservations);
  // The week starts on Saturday in Persian, Monday in English.
  const weekStart = locale === "fa" ? 6 : 1;

  const byDay = useMemo(() => {
    const m = new Map<string, Reservation[]>();
    for (const r of Object.values(reservations)) {
      if (r.status === "cancelled") continue;
      const k = serviceDayOf(startMs(r));
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    for (const list of m.values()) list.sort((a, b) => a.startAt.localeCompare(b.startAt));
    return m;
  }, [reservations]);

  const shift = (dir: number) => {
    if (mode === "week") return onDay(dateKey(dayStart(day).getTime() + dir * 7 * DAY + 3 * 3_600_000));
    const days = monthOf(day, jalali);
    const edge = dir > 0 ? dayStart(days[days.length - 1]).getTime() + DAY : dayStart(days[0]).getTime() - DAY;
    onDay(dateKey(edge + 3 * 3_600_000));
  };
  const title = mode === "month" ? fmt.date(dayStart(day), "monthYear") : (() => {
    const s = weekDays(day, weekStart);
    return `${fmt.date(dayStart(s[0]), "monthDay")} – ${fmt.date(dayStart(s[6]), "monthDay")}`;
  })();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => shift(-1)} aria-label={t("nav.prev")}>
            <ChevronLeft className="rtl:-scale-x-100" />
          </Button>
          <h2 className="min-w-44 text-center font-display text-lg font-semibold rtl:font-bold">{title}</h2>
          <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} aria-label={t("nav.next")}>
            <ChevronRight className="rtl:-scale-x-100" />
          </Button>
        </div>
        <Segmented
          label={t("views.calendar")}
          size="sm"
          value={mode}
          onChange={onMode}
          options={[
            { value: "month", label: t("calendar.month") },
            { value: "week", label: t("calendar.week") },
          ]}
        />
      </div>
      {mode === "month" ? <Month day={day} jalali={jalali} weekStart={weekStart} byDay={byDay} onPickDay={onPickDay} /> : <Week day={day} weekStart={weekStart} byDay={byDay} onPickDay={onPickDay} />}
    </div>
  );
}

function weekDays(key: string, weekStart: number): string[] {
  const d = dayStart(key);
  const back = (d.getDay() - weekStart + 7) % 7;
  const first = d.getTime() - back * DAY + 3 * 3_600_000;
  return Array.from({ length: 7 }, (_, i) => dateKey(first + i * DAY));
}

function Month({ day, jalali, weekStart, byDay, onPickDay }: { day: string; jalali: boolean; weekStart: number; byDay: Map<string, Reservation[]>; onPickDay: (key: string) => void }) {
  const t = useTranslations("reservations");
  const fmt = useFormat();
  const name = useRsvName();
  const now = useNow(60_000);
  const today = now ? dateKey(now) : "";
  const days = useMemo(() => monthOf(day, jalali), [day, jalali]);
  const lead = (dayStart(days[0]).getDay() - weekStart + 7) % 7;
  const cells: (string | null)[] = [...Array(lead).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const covers = (k: string) => (byDay.get(k) ?? []).filter((r) => r.status !== "no_show").reduce((s, r) => s + r.partySize, 0);
  const max = Math.max(1, ...days.map(covers));
  const heads = weekDays(days[0], weekStart);

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
        {heads.map((k) => (
          <div key={k} className="py-2">
            {fmt.date(dayStart(k), "weekdayShort")}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((k, i) => {
          if (!k) return <div key={`e${i}`} className="min-h-24 border-e border-b bg-muted/20 last:border-e-0 sm:min-h-28" />;
          const list = byDay.get(k) ?? [];
          const c = covers(k);
          const heat = c / max;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onPickDay(k)}
              className={cn("relative flex min-h-24 flex-col gap-1 border-e border-b p-1.5 text-start transition-colors outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-28 sm:p-2 [&:nth-child(7n)]:border-e-0", k === day && "ring-2 ring-primary ring-inset")}
              style={{ background: c ? `color-mix(in oklch, var(--primary) ${Math.round(6 + heat * 26)}%, transparent)` : undefined }}
            >
              <span className={cn("flex items-center justify-between gap-1 text-xs", k === today ? "font-bold text-primary-ink" : "font-medium")}>
                <span className={cn("grid size-6 place-items-center rounded-full tabular-nums", k === today && "bg-primary text-primary-foreground")}>{fmt.date(dayStart(k), "dayNum")}</span>
                {list.length ? <span className="hidden text-[10px] text-muted-foreground tabular-nums sm:inline">{t("calendar.covers", { count: c })}</span> : null}
              </span>
              {list.length ? (
                <>
                  <span className="text-[11px] font-semibold tabular-nums sm:hidden">{fmt.integer(list.length)}</span>
                  <span className="hidden space-y-0.5 sm:block">
                    {list.slice(0, 2).map((r) => (
                      <span key={r.id} className={cn("block truncate rounded px-1 py-px text-[10px]", blockStyle[r.status])}>
                        {fmt.time(r.startAt)} {name(r)}
                      </span>
                    ))}
                    {list.length > 2 ? <span className="block text-[10px] text-muted-foreground">{t("calendar.more", { count: fmt.integer(list.length - 2) })}</span> : null}
                  </span>
                </>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const W_FROM = 11;
const W_TO = 24;

/** The week as an hourly load grid: bookings and covers starting in each hour, shaded by how busy it is. */
function Week({ day, weekStart, byDay, onPickDay }: { day: string; weekStart: number; byDay: Map<string, Reservation[]>; onPickDay: (key: string) => void }) {
  const t = useTranslations("reservations");
  const fmt = useFormat();
  const name = useRsvName();
  const days = weekDays(day, weekStart);
  const now = useNow(60_000);
  const today = now ? dateKey(now) : "";
  const hours = Array.from({ length: W_TO - W_FROM }, (_, i) => W_FROM + i);
  const grid = useMemo(() => {
    const m = new Map<string, Reservation[]>();
    for (const k of days)
      for (const r of byDay.get(k) ?? []) {
        if (r.status === "no_show") continue;
        let h = new Date(r.startAt).getHours();
        if (h < W_FROM) h += 24;
        m.set(`${k}|${Math.min(h, W_TO - 1)}`, [...(m.get(`${k}|${Math.min(h, W_TO - 1)}`) ?? []), r]);
      }
    return m;
  }, [days, byDay]);
  const max = Math.max(1, ...[...grid.values()].map((l) => l.reduce((s, r) => s + r.partySize, 0)));

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <div className="grid min-w-[760px] grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]">
        <div className="border-e border-b" />
        {days.map((k) => (
          <button key={k} type="button" onClick={() => onPickDay(k)} className={cn("border-e border-b px-2 py-2 text-center text-xs outline-none last:border-e-0 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", k === today && "bg-accent/50")}>
            <div className="text-muted-foreground">{fmt.date(dayStart(k), "weekdayShort")}</div>
            <div className="font-semibold tabular-nums">{fmt.date(dayStart(k), "monthDay")}</div>
          </button>
        ))}
        {hours.map((h) => (
          <div key={h} className="contents">
            <div className="flex items-start justify-end border-e border-b px-1.5 pt-1 text-[10px] text-muted-foreground tabular-nums">{fmt.time(dayStart(day).getTime() + h * 60 * MIN)}</div>
            {days.map((k) => {
              const list = grid.get(`${k}|${h}`) ?? [];
              const covers = list.reduce((s, r) => s + r.partySize, 0);
              return (
                <button
                  key={k}
                  type="button"
                  disabled={!list.length}
                  onClick={() => onPickDay(k)}
                  title={list.map((r) => `${fmt.time(r.startAt)} ${name(r)} (${r.partySize})`).join("\n")}
                  className="flex h-12 flex-col items-start justify-center gap-0.5 border-e border-b px-2 text-start outline-none last:border-e-0 hover:brightness-95 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default"
                  style={{ background: covers ? `color-mix(in oklch, var(--primary) ${Math.round(8 + (covers / max) * 52)}%, transparent)` : undefined }}
                >
                  {list.length ? (
                    <>
                      <span className="text-xs font-semibold tabular-nums">{t("calendar.bookings", { count: list.length })}</span>
                      <span className="text-[10px] text-foreground/70 tabular-nums">{t("calendar.covers", { count: covers })}</span>
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

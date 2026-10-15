"use client";

import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Schedule, Weekday } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { dateOfWeekday, presetSchedules, summarize, validRange, weekOrder } from "../lib/schedule";

export function useWeekOrder(): Weekday[] {
  const locale = useLocale() as "en" | "fa";
  const start = useDb((d) => d.settings?.weekStart?.[locale]) ?? (locale === "fa" ? 6 : 1);
  return weekOrder(start as Weekday);
}

/** "Mon–Fri 11:30–15:00", "Every day 15:00–17:00", or "All day" — localised, digits included. */
export function useScheduleText() {
  const t = useTranslations("menu.schedule");
  const fmt = useFormat();
  const order = useWeekOrder();
  const day = (d: Weekday) => fmt.date(dateOfWeekday(d), "weekdayShort");
  return (schedule: Schedule | undefined) => {
    const s = summarize(schedule, order);
    if (s.kind === "always") return t("always");
    return s.parts
      .map((p) => {
        const days = p.every ? t("everyDay") : p.days.map((run) => (run.length > 2 ? `${day(run[0])}–${day(run[run.length - 1])}` : run.map(day).join(fmt.locale === "fa" ? "، " : ", "))).join(fmt.locale === "fa" ? "، " : ", ");
        return `${days} ${fmt.digits(p.from)}–${fmt.digits(p.to)}`;
      })
      .join(" · ");
  };
}

/** A small chip with the schedule summary. */
export function ScheduleChip({ schedule, className }: { schedule: Schedule | undefined; className?: string }) {
  const text = useScheduleText();
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1 rounded-full bg-chip-info px-2 py-0.5 text-[11px] font-medium text-chip-info-foreground", className)}>
      <CalendarClock className="size-3 shrink-0" />
      <span className="truncate">{text(schedule)}</span>
    </span>
  );
}

/** Days × time ranges. Empty = always on. Presets fill one range in a click. */
export function ScheduleEditor({ value, onChange, className }: { value: Schedule; onChange: (v: Schedule) => void; className?: string }) {
  const t = useTranslations("menu.schedule");
  const fmt = useFormat();
  const order = useWeekOrder();
  const all: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
  const set = (i: number, patch: Partial<Schedule[number]>) => onChange(value.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <div className={cn("space-y-3", className)}>
      {value.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">{t("alwaysHint")}</p>
      ) : null}
      {value.map((r, i) => {
        const ok = validRange(r);
        return (
          <div key={i} className={cn("rounded-lg border bg-card p-3 shadow-xs", !ok && "border-destructive/50")}>
            <div className="flex flex-wrap items-center gap-1.5">
              {order.map((d) => {
                const on = r.days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set(i, { days: on ? r.days.filter((x) => x !== d) : [...r.days, d].sort() })}
                    className={cn("h-8 min-w-11 rounded-md border px-2 text-xs font-medium transition-colors", on ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted")}
                  >
                    {fmt.date(dateOfWeekday(d), "weekdayShort")}
                  </button>
                );
              })}
              <Button type="button" variant="ghost" size="xs" onClick={() => set(i, { days: r.days.length === 7 ? [] : all })}>
                {r.days.length === 7 ? t("clearDays") : t("everyDay")}
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                {t("from")}
                <Input type="time" value={r.from} onChange={(e) => set(i, { from: e.target.value })} className="h-8 w-[7.5rem] tabular-nums" dir="ltr" />
              </label>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                {t("to")}
                <Input type="time" value={r.to} onChange={(e) => set(i, { to: e.target.value })} className="h-8 w-[7.5rem] tabular-nums" dir="ltr" />
              </label>
              {r.to < r.from ? <span className="rounded-full bg-chip-plum px-2 py-0.5 text-[11px] text-chip-plum-foreground">{t("overnight")}</span> : null}
              <Button type="button" variant="ghost" size="icon-sm" className="ms-auto text-muted-foreground" aria-label={t("remove")} onClick={() => onChange(value.filter((_, k) => k !== i))}>
                <Trash2 />
              </Button>
            </div>
            {!ok ? <p className="mt-2 text-xs text-destructive-ink">{t("invalid")}</p> : null}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { days: all, from: "11:30", to: "15:00" }])}>
          <Plus />
          {t("add")}
        </Button>
        <span className="text-xs text-muted-foreground">{t("presets")}</span>
        {presetSchedules.map((p) => (
          <Button key={p.key} type="button" variant="ghost" size="xs" onClick={() => onChange([...value, { days: all, from: p.from, to: p.to }])}>
            {t(`preset.${p.key}`)} <span className="text-muted-foreground tabular-nums">{fmt.digits(p.from)}–{fmt.digits(p.to)}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

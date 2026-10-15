"use client";

import { CalendarDays, ChevronDown, GitCompareArrows } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { DayPicker as PersianDayPicker } from "react-day-picker/persian";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat } from "@/hooks/use-format";
import { dateKey } from "@/lib/time";
import type { ComparePreset, RangePreset } from "@/lib/ranges";
import { cn } from "@/lib/utils";

const presets: RangePreset[] = ["today", "yesterday", "last7", "last30", "thisMonth", "custom"];
const compares: ComparePreset[] = ["previousPeriod", "sameDayLastWeek", "lastYear", "none"];

export type RangeValue = { preset: RangePreset; custom?: { from: string; to: string }; compare: ComparePreset };

/** Date range with presets (Jalali calendar in Persian) and an optional comparison. */
export function DateRangePicker({ value, onChange, showCompare = true, className }: { value: RangeValue; onChange: (v: RangeValue) => void; showCompare?: boolean; className?: string }) {
  const t = useTranslations("common.ranges");
  const fmt = useFormat();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>(value.custom ? { from: new Date(value.custom.from), to: new Date(value.custom.to) } : undefined);
  const label =
    value.preset === "custom" && value.custom ? `${fmt.date(value.custom.from, "monthDay")} – ${fmt.date(value.custom.to, "monthDay")}` : t(value.preset);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <CalendarDays className="text-muted-foreground" />
            {label}
            <ChevronDown className="opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-auto flex-col gap-0 p-0 sm:flex-row">
          <div className="flex flex-row flex-wrap gap-1 border-b p-2 sm:w-40 sm:flex-col sm:border-e sm:border-b-0">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  if (p !== "custom") {
                    onChange({ ...value, preset: p, custom: undefined });
                    setOpen(false);
                  } else onChange({ ...value, preset: "custom", custom: value.custom ?? { from: dateKey(Date.now() - 6 * 864e5), to: dateKey(Date.now()) } });
                }}
                className={cn("rounded-md px-2.5 py-1.5 text-start text-sm hover:bg-muted", value.preset === p && "bg-accent font-medium text-accent-foreground")}
              >
                {t(p)}
              </button>
            ))}
          </div>
          {value.preset === "custom" ? (
            <div className="p-2">
              {locale === "fa" ? (
                <PersianDayPicker
                  mode="range"
                  numberOfMonths={1}
                  selected={draft}
                  onSelect={(r) => {
                    setDraft(r);
                    if (r?.from && r.to) onChange({ ...value, preset: "custom", custom: { from: dateKey(r.from), to: dateKey(r.to) } });
                  }}
                  className="text-sm"
                />
              ) : (
                <Calendar
                  mode="range"
                  numberOfMonths={2}
                  selected={draft}
                  onSelect={(r) => {
                    setDraft(r);
                    if (r?.from && r.to) onChange({ ...value, preset: "custom", custom: { from: dateKey(r.from), to: dateKey(r.to) } });
                  }}
                />
              )}
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {showCompare ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground">
              <GitCompareArrows />
              {value.compare === "none" ? t("none") : t("vs", { what: t(value.compare) })}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56 p-1.5">
            <p className="px-2 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">{t("compareTo")}</p>
            {compares.map((c) => (
              <button key={c} type="button" onClick={() => onChange({ ...value, compare: c })} className={cn("w-full rounded-md px-2.5 py-1.5 text-start text-sm hover:bg-muted", value.compare === c && "bg-accent font-medium text-accent-foreground")}>
                {t(c)}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}

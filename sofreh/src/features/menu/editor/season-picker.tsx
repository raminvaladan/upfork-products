"use client";

import { CalendarRange } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { DayPicker as PersianDayPicker } from "react-day-picker/persian";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat } from "@/hooks/use-format";

const md = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** "MM-DD" as a date in `year` (for showing and for the calendar). */
export const mdDate = (s: string, year: number) => new Date(year, Number(s.slice(0, 2)) - 1, Number(s.slice(3, 5)), 12);

/** A yearly window ("MM-DD" → "MM-DD") picked on a calendar (Jalali in Persian). */
export function SeasonPicker({ from, to, year, onChange }: { from: string; to: string; year: number; onChange: (from: string, to: string) => void }) {
  const t = useTranslations("menu.editor.availability.season");
  const fmt = useFormat();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const selected: DateRange | undefined = from && to ? { from: mdDate(from, year), to: mdDate(to, to < from ? year + 1 : year) } : undefined;
  const label = from && to ? `${fmt.date(mdDate(from, year), "monthDay")} – ${fmt.date(mdDate(to, year), "monthDay")}` : t("pick");
  const onSelect = (r: DateRange | undefined) => {
    if (r?.from && r.to) {
      onChange(md(r.from), md(r.to));
      setOpen(false);
    } else if (r?.from) onChange(md(r.from), "");
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-2">
          <CalendarRange className="text-muted-foreground" />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        {locale === "fa" ? (
          <PersianDayPicker mode="range" numberOfMonths={1} selected={selected} onSelect={onSelect} defaultMonth={selected?.from} className="text-sm" />
        ) : (
          <Calendar mode="range" numberOfMonths={2} selected={selected} onSelect={onSelect} defaultMonth={selected?.from} />
        )}
      </PopoverContent>
    </Popover>
  );
}

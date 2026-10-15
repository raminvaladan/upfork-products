"use client";

import { CalendarDays, X } from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";
import { DayPicker as PersianDayPicker } from "react-day-picker/persian";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat } from "@/hooks/use-format";
import { iso } from "@/lib/time";

/** A single date (Jalali calendar in Persian), stored as an ISO string at local midnight (or end of day). */
export function DateField({ value, onChange, placeholder, endOfDay, clearLabel }: { value?: string; onChange: (v: string | undefined) => void; placeholder: string; endOfDay?: boolean; clearLabel: string }) {
  const fmt = useFormat();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(value) : undefined;
  const pick = (d: Date | undefined) => {
    if (!d) return;
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0);
    onChange(iso(at));
    setOpen(false);
  };
  return (
    <div className="flex items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="min-w-36 justify-start gap-2 font-normal">
            <CalendarDays className="text-muted-foreground" />
            {selected ? fmt.date(selected, "medium") : <span className="text-muted-foreground">{placeholder}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          {locale === "fa" ? <PersianDayPicker mode="single" selected={selected} onSelect={pick} defaultMonth={selected} className="text-sm" /> : <Calendar mode="single" selected={selected} onSelect={pick} defaultMonth={selected} />}
        </PopoverContent>
      </Popover>
      {value ? (
        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onChange(undefined)} aria-label={clearLabel}>
          <X />
        </Button>
      ) : null}
    </div>
  );
}

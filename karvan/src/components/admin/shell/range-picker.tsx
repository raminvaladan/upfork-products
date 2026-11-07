"use client"

import { CalendarRange, ChevronDown } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useState } from "react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useToday } from "@/lib/clock-react"
import { formatDayRange } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { periodOf, RANGE_PRESETS, useConsoleStore, type ConsoleRange } from "@/stores/console"

const CustomRange = dynamic(() => import("./range-calendar").then((module) => module.RangeCalendar), { ssr: false, loading: () => <Skeleton className="h-72 w-full rounded-control" /> })

/** The words for the range: "Last 30 days", or the custom days in the reader's calendar. */
export function useRangeLabel(range: ConsoleRange) {
  const t = useTranslations("admin.range")
  const locale = useLocale() as Locale
  const today = useToday()
  if (range.preset !== "custom") return t(`presets.${range.preset}`)
  const period = periodOf(range, today)
  return formatDayRange(locale, period.from, period.to, "medium")
}

/**
 * The console's date-range context (§10.1, §10.3): 7, 30 or 90 days, 12 months or days picked on the calendar, and the comparison with the
 * period before. One state for the whole console (`stores/console.ts`), so this in the top bar and the dashboard's own move together.
 */
export function RangePicker({ compact = false, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations("admin.range")
  const range = useConsoleStore((state) => state.range)
  const setRange = useConsoleStore((state) => state.setRange)
  const compare = useConsoleStore((state) => state.compare)
  const setCompare = useConsoleStore((state) => state.setCompare)
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState(range.preset === "custom")
  const label = useRangeLabel(range)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn("console-range", compact && "is-compact", className)} aria-label={t("trigger", { range: label, compare: compare ? t("comparing") : t("notComparing") })} data-console-range="">
        <CalendarRange aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{label}</span>
        {compare && !compact ? <span className="console-range-chip">{t("vsPrevious")}</span> : null}
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] gap-3 p-3" data-console-range-panel="">
        <div role="radiogroup" aria-label={t("title")} className="grid grid-cols-2 gap-1.5">
          {RANGE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              role="radio"
              aria-checked={range.preset === preset}
              className="console-range-option"
              onClick={() => {
                setCustom(false)
                setRange({ preset })
                setOpen(false)
              }}
              data-range-preset={preset}
            >
              {t(`presets.${preset}`)}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={range.preset === "custom"} className="console-range-option col-span-2" onClick={() => setCustom(true)} data-range-preset="custom">
            {t("custom")}
          </button>
        </div>
        {custom ? (
          <CustomRange
            value={range.preset === "custom" ? range : null}
            onPick={(from, to) => {
              setRange({ preset: "custom", from, to })
              setOpen(false)
            }}
          />
        ) : null}
        <label className="flex min-h-11 items-center justify-between gap-3 border-t pt-2 text-sm">
          <span>
            <span className="block font-medium">{t("compare")}</span>
            <span className="block text-xs text-muted-foreground">{t("compareBody")}</span>
          </span>
          <Switch checked={compare} onCheckedChange={setCompare} data-range-compare="" />
        </label>
      </PopoverContent>
    </Popover>
  )
}

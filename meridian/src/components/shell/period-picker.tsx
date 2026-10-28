"use client"

import { startOfMonth, subMonths } from "date-fns"
import { ArrowLeft, CalendarRange, Check, ChevronDown } from "lucide-react"
import * as React from "react"
import type { DateRange as DayPickerRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useMediaQuery } from "@/hooks/use-mobile"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { formatRange, periodLabels, periodShortLabels, periods, type Period } from "@/lib/period"
import { cn } from "@/lib/utils"

const presets = periods.filter((period): period is Exclude<Period, "custom"> => period !== "custom")

/**
 * The global period (§10.2): This month · Last month · QTD · YTD · Last 12 months · Custom… Stored in `?period=`
 * (custom adds `?from=&to=`); period-aware pages read `useWorkspace().range`. `showRange` labels the button with the
 * dates instead (a table toolbar's date range that inherits the global period, §12.4).
 */
export function PeriodPicker({ compact = false, showRange = false, align = "end" }: { compact?: boolean; showRange?: boolean; align?: "start" | "end" }) {
  const { period, range, setPeriod, setCustomRange } = useWorkspace()
  const [open, setOpen] = React.useState(false)
  const [view, setView] = React.useState<"list" | "custom">("list")
  const [draft, setDraft] = React.useState<DayPickerRange | undefined>()
  const twoMonths = useMediaQuery("(min-width: 640px)")

  const label = period === "custom" || showRange ? formatRange(range) : periodShortLabels[period]

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setView("list")
      setDraft(period === "custom" ? { from: range.from, to: range.to } : undefined)
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size={compact ? "icon-sm" : "sm"}
          aria-label={compact ? `Period: ${label}` : undefined}
          className={cn("gap-1.5 bg-card text-foreground dark:bg-card dark:hover:bg-accent", showRange && "h-8")}
        >
          <CalendarRange strokeWidth={1.75} className="text-muted-foreground" aria-hidden />
          {!compact && (
            <>
              <span className={cn("truncate", !showRange && "max-w-48")}>
                <span className="sr-only">{showRange ? "Date range: " : "Period: "}</span>
                {label}
              </span>
              <ChevronDown strokeWidth={1.75} className="text-muted-foreground" aria-hidden />
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} sideOffset={8} className={cn("p-1.5", view === "list" ? "w-60" : "w-auto")}>
        {view === "list" ? (
          <div role="radiogroup" aria-label="Period" className="flex flex-col gap-0.5">
            <p className="px-2 pt-1 pb-1.5 text-caption text-muted-foreground">{formatRange(range)}</p>
            {presets.map((option) => (
              <PeriodOption
                key={option}
                selected={period === option}
                onSelect={() => {
                  setPeriod(option)
                  setOpen(false)
                }}
              >
                {periodLabels[option]}
              </PeriodOption>
            ))}
            <div className="my-1 h-px bg-border" />
            <PeriodOption selected={period === "custom"} onSelect={() => setView("custom")}>
              {periodLabels.custom}
            </PeriodOption>
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="flex items-center gap-1 px-1 pt-0.5">
              <Button variant="ghost" size="icon-xs" aria-label="Back to periods" onClick={() => setView("list")}>
                <ArrowLeft strokeWidth={1.75} />
              </Button>
              <p className="text-body-strong">Custom range</p>
            </div>
            <Calendar
              mode="range"
              numberOfMonths={twoMonths ? 2 : 1}
              selected={draft}
              onSelect={setDraft}
              // The months that end with the chosen range (or today); nothing after today can be picked or shown.
              defaultMonth={subMonths(startOfMonth(draft?.to ?? range.to), twoMonths ? 1 : 0)}
              endMonth={today()}
              disabled={{ after: today() }}
            />
            <div className="flex items-center justify-between gap-3 border-t px-2 pt-2 pb-1">
              <p className="text-caption text-muted-foreground" aria-live="polite">
                {draft?.from && draft.to ? formatRange({ from: draft.from, to: draft.to }) : "Pick a start and end day"}
              </p>
              <Button
                size="sm"
                disabled={!draft?.from || !draft.to}
                onClick={() => {
                  if (draft?.from && draft.to) setCustomRange({ from: draft.from, to: draft.to })
                  setOpen(false)
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

function PeriodOption({
  selected,
  onSelect,
  children,
}: {
  selected: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex h-8 items-center gap-2 rounded-md px-2 text-left text-body outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        selected && "font-medium text-foreground",
      )}
    >
      <span className="flex-1">{children}</span>
      {selected && <Check aria-hidden strokeWidth={1.75} className="size-4 text-primary" />}
    </button>
  )
}

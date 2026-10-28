"use client"

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { addMonths, lastMonths, monthKey, type ISODay } from "@/lib/data/dates"
import { cn } from "@/lib/utils"

const monthYear = (month: ISODay) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`))
const monthShort = (month: ISODay) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`))

/**
 * A month picker (§12.5, §12.6 header action): previous / next arrows around the month, which opens a grid of the
 * months it can show (the latest `count`, ending with the current one). Months are their first day ("2026-10-01").
 */
export function MonthPicker({ value, latest, count = 12, onChange, className }: { value: ISODay; latest: ISODay; count?: number; onChange: (month: ISODay) => void; className?: string }) {
  const [open, setOpen] = React.useState(false)
  const months = lastMonths(latest, count)
  const index = months.findIndex((month) => monthKey(month) === monthKey(value))
  const first = months[0]
  const go = (offset: number) => onChange(addMonths(months[Math.max(0, index)], offset))
  const years = [...new Set(months.map((month) => month.slice(0, 4)))]

  return (
    <div className={cn("inline-flex h-9 items-center rounded-[10px] border bg-card shadow-xs", className)} role="group" aria-label="Month">
      <Button variant="ghost" size="icon-sm" className="h-full rounded-r-none" aria-label="Previous month" disabled={index <= 0 || monthKey(value) <= monthKey(first)} onClick={() => go(-1)}>
        <ChevronLeft strokeWidth={1.75} />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" className="h-full min-w-36 gap-1.5 rounded-none border-x px-3 text-body-strong tabular-nums">
            <span className="sr-only">Month: </span>
            {monthYear(value)}
            <ChevronDown aria-hidden strokeWidth={1.75} className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="center" sideOffset={8} className="w-64 p-2">
          {years.map((year) => (
            <div key={year} className="flex flex-col gap-1 not-first:mt-2">
              <p className="px-1 text-caption text-muted-foreground">{year}</p>
              <div className="grid grid-cols-4 gap-1">
                {months
                  .filter((month) => month.startsWith(year))
                  .map((month) => {
                    const selected = monthKey(month) === monthKey(value)
                    return (
                      <button
                        key={month}
                        type="button"
                        aria-pressed={selected}
                        aria-label={monthYear(month)}
                        onClick={() => {
                          onChange(month)
                          setOpen(false)
                        }}
                        className={cn(
                          "h-8 rounded-md text-body transition-colors duration-(--dur-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                          selected && "bg-primary-soft font-medium text-primary-soft-foreground hover:bg-primary-soft",
                        )}
                      >
                        {monthShort(month)}
                      </button>
                    )
                  })}
              </div>
            </div>
          ))}
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon-sm" className="h-full rounded-l-none" aria-label="Next month" disabled={monthKey(value) >= monthKey(latest)} onClick={() => go(1)}>
        <ChevronRight strokeWidth={1.75} />
      </Button>
    </div>
  )
}

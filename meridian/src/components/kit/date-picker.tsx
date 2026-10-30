"use client"

import { CalendarDays } from "lucide-react"
import * as React from "react"

import { fieldTriggerClass } from "@/components/kit/combobox"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { today } from "@/lib/data/clock"
import { addDays, isoFromLocal, localFromIso, workspaceDay, type ISODay } from "@/lib/data/dates"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

export type DatePreset = { label: string; days: number }

/** Presets as days from today: "Net 15 / Net 30 / Net 60" on invoices, "Today / Tomorrow / In a week" elsewhere. */
export const datePresets: Record<"near" | "terms", DatePreset[]> = {
  near: [
    { label: "Today", days: 0 },
    { label: "Tomorrow", days: 1 },
    { label: "In a week", days: 7 },
  ],
  terms: [
    { label: "Net 15", days: 15 },
    { label: "Net 30", days: 30 },
    { label: "Net 60", days: 60 },
  ],
}

/**
 * A calendar day field (§11.5): the medium date in the trigger, a calendar with presets in a popover. Values are ISO
 * days ("2026-10-28"), so no time zone ever moves them.
 */
export function DatePicker({
  id,
  value,
  onChange,
  presets = datePresets.near,
  placeholder = "Pick a date",
  min,
  max,
  base: presetBase,
  invalid,
  className,
  "aria-describedby": describedBy,
}: {
  id?: string
  value: ISODay | null
  onChange: (value: ISODay) => void
  presets?: DatePreset[]
  placeholder?: string
  min?: ISODay
  max?: ISODay
  /** The day presets count from (an invoice's issue date for Net 15 / 30 / 60); today when not set. */
  base?: ISODay
  invalid?: boolean
  className?: string
  "aria-describedby"?: string
}) {
  const [open, setOpen] = React.useState(false)
  const base = presetBase ?? workspaceDay(today())
  const disabled = [
    ...(min ? [{ before: localFromIso(min) }] : []),
    ...(max ? [{ after: localFromIso(max) }] : []),
  ]

  function choose(day: ISODay) {
    onChange(day)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-describedby={describedBy}
          data-placeholder={!value}
          className={cn(fieldTriggerClass, invalid && "border-negative", className)}
        >
          <span className="truncate">{value ? formatDate(value, "medium") : placeholder}</span>
          <CalendarDays aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        {presets.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b px-1 pt-1 pb-2" role="group" aria-label="Quick picks">
            {presets.map((preset) => {
              const day = addDays(base, preset.days)
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => choose(day)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-caption transition-colors duration-(--dur-fast) hover:bg-accent",
                    value === day ? "border-primary/40 bg-primary-soft text-primary-soft-foreground" : "bg-card text-foreground",
                  )}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        )}
        <Calendar
          mode="single"
          selected={value ? localFromIso(value) : undefined}
          onSelect={(date) => date && choose(isoFromLocal(date))}
          defaultMonth={localFromIso(value ?? base)}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  )
}

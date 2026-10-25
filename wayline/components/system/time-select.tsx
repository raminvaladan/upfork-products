"use client"

import { useMemo } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

const pad = (n: number) => String(n).padStart(2, "0")

/** "HH:MM" the way the organisation's clock shows it (Settings › Units). */
export function clockLabel(hhmm: string, hour12: boolean) {
  if (!hour12) return hhmm
  const [h, m] = hhmm.split(":").map(Number)
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`
}

/**
 * A themed time picker in fixed steps, used instead of the browser's time input. Values are "HH:MM"; `from` and `to`
 * bound the list in minutes after midnight. A value off the grid (from older data) still shows.
 */
export function TimeSelect({
  id,
  value,
  onChange,
  step = 15,
  from = 0,
  to = 24 * 60,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  step?: number
  from?: number
  to?: number
  disabled?: boolean
  className?: string
  "aria-label"?: string
}) {
  const hour12 = useSettings((s) => s.hour12)
  const slots = useMemo(() => {
    const out: string[] = []
    for (let m = from; m < to; m += step) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`)
    if (value && !out.includes(value)) out.push(value)
    return out.sort()
  }, [from, to, step, value])
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={ariaLabel} className={cn("num w-full", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {slots.map((s) => (
          <SelectItem key={s} value={s} className="num">
            {clockLabel(s, hour12)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

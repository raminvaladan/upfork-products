"use client"

import { Star } from "lucide-react"
import { StatusBadge } from "@/components/system/status-badge"
import { Meter } from "@/components/system/charts"
import { useFormat } from "@/lib/format"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import type { DriverRow } from "@/lib/data/selectors/fleet"
import { HOS } from "@/lib/domain/thresholds"
import { DAY } from "@/lib/data/time"
import { cn } from "@/lib/utils"

export function DriverDocBadge({ row, now }: { row: DriverRow; now: number }) {
  const d = row.keyDoc
  if (!d || row.compliance === "valid") return <StatusBadge vocab="doc" status="valid" label="All valid" />
  const days = Math.ceil((d.expiresAt - now) / DAY)
  return <StatusBadge vocab="doc" status={row.compliance} label={`${DOC_LABEL[d.kind]} · ${row.compliance === "expired" ? "expired" : `${Math.max(0, days)} d`}`} />
}

export function Rating({ value, className }: { value: number; className?: string }) {
  const f = useFormat()
  if (value <= 0) return <span className={cn("text-[12.5px] text-muted-foreground", className)}>No ratings yet</span>
  return (
    <span className={cn("inline-flex items-center gap-1", className)} aria-label={`Rating ${value.toFixed(2)} out of 5`}>
      <Star className="size-3.5 fill-warning-line text-warning-line" aria-hidden />
      <span className="num">{f.number1(Math.round(value * 10) / 10)}</span>
    </span>
  )
}

export function HoursCell({ hours }: { hours: number }) {
  const f = useFormat()
  const r = hours / HOS.dayHours
  return (
    <div className="flex items-center justify-end gap-2">
      <span className={cn("num whitespace-nowrap text-[12.5px]", r >= 0.9 ? "text-critical-fg" : r >= 0.75 ? "text-warning-fg" : "")}>{hours > 0 ? f.duration(hours * 60) : "—"}</span>
      <Meter value={hours} max={HOS.dayHours} thresholds={[0.75, 0.9]} size="sm" className="w-12" label={`${f.duration(hours * 60)} of ${HOS.dayHours} h`} />
    </div>
  )
}

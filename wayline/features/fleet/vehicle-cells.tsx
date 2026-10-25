"use client"

import Link from "next/link"
import { CalendarClock, Wrench } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Meter } from "@/components/system/charts"
import { VehicleGlyph, VEHICLE_TYPE_LABEL } from "@/components/system/vehicle-glyph"
import { UserAvatar } from "@/components/shell/user-menu"
import { useFormat } from "@/lib/format"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import { VEHICLE_STATUS } from "@/lib/domain/status"
import { DAY } from "@/lib/data/time"
import type { MaintenancePlan, VehicleRow } from "@/lib/data/selectors/fleet"
import type { VehicleType } from "@/lib/domain/types"
import { cn } from "@/lib/utils"

/** Glyph tile tinted by the vehicle's live status family. */
export function StatusGlyph({ row, size = "md" }: { row: VehicleRow; size?: "sm" | "md" | "lg" }) {
  const fam = VEHICLE_STATUS[row.live.status].family
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border",
        size === "sm" ? "size-8 rounded-[10px]" : size === "md" ? "size-10 rounded-[11px]" : "size-12 rounded-[13px]",
        fam === "neutral" ? "bg-surface-sunken text-foreground" : cn(FAMILY_CLASS[fam].bg, FAMILY_CLASS[fam].text, "border-transparent"),
      )}
    >
      <VehicleGlyph type={row.v.type} className={size === "sm" ? "size-[18px]" : size === "md" ? "size-5" : "size-6"} />
    </span>
  )
}

/** "In 12 days" / "Overdue 4 days" / "Tomorrow 9:00 AM" with the service title in a tooltip. */
export function NextService({ plan, now, compact }: { plan: MaintenancePlan; now: number; compact?: boolean }) {
  const f = useFormat()
  const n = plan.next
  const days = Math.ceil((n.at - now) / DAY)
  const tone = n.overdue ? "text-critical-fg" : days <= 7 ? "text-warning-fg" : "text-foreground"
  const text = plan.active ? "In the workshop" : n.overdue ? `Overdue ${Math.max(1, -days)} d` : days <= 1 ? f.when(n.at, now) : days <= 60 ? `In ${days} days` : f.date(n.at)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", compact ? "text-[12.5px]" : "text-[13px]", plan.active ? "text-warning-fg" : tone)}>
          {plan.active ? <Wrench className="size-3.5" /> : <CalendarClock className="size-3.5 opacity-70" />}
          <span className={cn(!plan.active && "num")}>{text}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        {plan.active
          ? `${plan.active.title} at ${plan.active.vendor}, back ${f.when(plan.active.endAt, now)}`
          : n.record
            ? `${n.record.title} · ${n.record.vendor} · ${f.dateTime(n.at)}`
            : `${n.overdue ? "Was due" : "Due"} ${f.date(n.at)} — ${plan.lastService ? `last service ${f.date(plan.lastService.endAt)}` : "no service on record"}. Not booked yet.`}
      </TooltipContent>
    </Tooltip>
  )
}

/** Worst compliance state with the document that sets it. */
export function ComplianceBadge({ row, now }: { row: VehicleRow; now: number }) {
  const d = row.keyDoc
  if (!d) return <StatusBadge vocab="doc" status="valid" />
  const days = Math.ceil((d.expiresAt - now) / DAY)
  if (row.compliance === "valid") return <StatusBadge vocab="doc" status="valid" label="All valid" />
  return <StatusBadge vocab="doc" status={row.compliance} label={`${DOC_LABEL[d.kind]} · ${row.compliance === "expired" ? "expired" : `${Math.max(0, days)} d`}`} />
}

export function UtilisationCell({ value }: { value: number }) {
  const f = useFormat()
  return (
    <div className="flex items-center gap-2">
      <Meter value={value} thresholds={[1.01, 1.02]} size="sm" className="w-16" label={`Utilisation ${f.percent0(value)}`} />
      <span className="num w-9 text-end text-[12.5px]">{f.percent0(value)}</span>
    </div>
  )
}

export function DriverCell({ row }: { row: VehicleRow }) {
  if (!row.driver) return <span className="text-faint-foreground">—</span>
  return (
    <span className="flex min-w-0 items-center gap-2">
      <UserAvatar name={row.driver.name} hue={row.driver.hue} size={22} />
      <EntityLink type="driver" id={row.driver.id} className="truncate font-normal text-foreground">
        {row.driver.name}
      </EntityLink>
    </span>
  )
}

/** Grid card: glyph, ID, plate, status, driver, utilisation, next service, compliance. Whole card is a link. */
export function VehicleCard({ row, now }: { row: VehicleRow; now: number }) {
  const f = useFormat()
  const { v, live } = row
  const fam = VEHICLE_STATUS[live.status].family
  return (
    <article className={cn("group relative flex flex-col rounded-[var(--radius)] border bg-surface shadow-card transition-[border-color,box-shadow] duration-150 hover:border-border-strong hover:shadow-float", fam === "critical" && "border-critical-line/30")}>
      <div className="flex items-start gap-3 p-4 pb-3">
        <StatusGlyph row={row} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <Link href={`/fleet/${v.id}`} className="num text-[15px] font-semibold after:absolute after:inset-0 after:rounded-[var(--radius)] hover:underline">
              {v.id}
            </Link>
            <StatusBadge vocab="vehicle" status={live.status} />
          </div>
          <p className="truncate text-[12.5px] text-muted-foreground">{v.model}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-faint-foreground">
            <span className="num rounded border px-1 text-muted-foreground">{v.plate}</span>
            <span>{VEHICLE_TYPE_LABEL[v.type]}</span>
          </p>
        </div>
      </div>
      <p className="mx-4 line-clamp-1 text-[12.5px] text-muted-foreground" title={live.reason}>
        {live.reason}
      </p>
      <dl className="mt-3 grid gap-2.5 border-t border-dashed px-4 py-3 text-[12.5px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Driver</dt>
          <dd className="relative z-[1] min-w-0">
            {row.driver ? (
              <span className="flex min-w-0 items-center gap-1.5">
                <UserAvatar name={row.driver.name} hue={row.driver.hue} size={18} />
                <EntityLink type="driver" id={row.driver.id} className="truncate font-normal text-foreground">
                  {row.driver.name}
                </EntityLink>
              </span>
            ) : (
              <span className="text-faint-foreground">Unassigned today</span>
            )}
          </dd>
        </div>
        {row.route && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Route</dt>
            <dd className="flex items-center gap-1.5">
              <EntityLink type="route" id={row.route.route.id} className="text-[12.5px]" />
              <span className="num text-muted-foreground">
                {row.route.done}/{row.route.total}
              </span>
            </dd>
          </div>
        )}
        <div>
          <div className="mb-1 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Utilisation · 30 d</dt>
            <dd className="num font-medium">{f.percent0(row.utilisation)}</dd>
          </div>
          <Meter value={row.utilisation} thresholds={[1.01, 1.02]} size="sm" label={`Utilisation ${f.percent0(row.utilisation)}`} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Next service</dt>
          <dd className="relative z-[1]">
            <NextService plan={row.maintenance} now={now} compact />
          </dd>
        </div>
      </dl>
      <div className="mt-auto flex items-center justify-between gap-2 border-t px-4 py-2.5">
        <span className="relative z-[1]">
          <ComplianceBadge row={row} now={now} />
        </span>
        <EntityLink type="warehouse" id={v.home} className="text-[12px] font-normal text-muted-foreground">
          {v.home}
        </EntityLink>
      </div>
    </article>
  )
}

/** Phone list card (DataTable mobile rows). */
export function VehicleMobileCard({ row, now }: { row: VehicleRow; now: number }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <StatusGlyph row={row} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="num font-semibold">{row.v.id}</span>
          <StatusBadge vocab="vehicle" status={row.live.status} />
        </div>
        <p className="truncate text-[12.5px] text-muted-foreground">
          {row.v.model} · <span className="num">{row.v.plate}</span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
          <span>{row.driver?.name ?? "Unassigned"}</span>
          <NextService plan={row.maintenance} now={now} compact />
        </div>
      </div>
    </div>
  )
}

export const TYPE_PLURAL: Record<VehicleType, string> = { truck: "box trucks", van: "vans", reefer: "reefers", bike: "cargo bikes" }

"use client"

import { useMemo, useState } from "react"
import { Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field } from "@/components/system/form-page"
import { InlineAlert } from "@/components/system/states"
import { EntityLink } from "@/components/system/entity"
import { useDb } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useSettings } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { scheduleService } from "@/lib/api-fleet"
import { DAY, HOUR, atLocal, dayStart } from "@/lib/data/time"
import type { MaintenanceRecord, Vehicle } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { DateField, hhmm } from "./shared"

type Kind = MaintenanceRecord["kind"]

const KINDS: Array<{ id: Kind; label: string; title: (v: Vehicle) => string; hours: number; cost: number }> = [
  { id: "service", label: "Service", title: (v) => (v.type === "bike" ? "Drivetrain and brake service" : v.fuel === "Electric" ? "Battery health check and service" : "Oil, filters and brake check"), hours: 5, cost: 480 },
  { id: "repair", label: "Repair", title: () => "Repair", hours: 8, cost: 950 },
  { id: "tires", label: "Tires", title: () => "Tire rotation and alignment", hours: 3, cost: 360 },
  { id: "inspection", label: "Inspection", title: () => "Annual safety inspection", hours: 2, cost: 0 },
]

const DURATIONS = [2, 3, 5, 8, 24, 48]
const STARTS = Array.from({ length: 25 }, (_, i) => 6 * 60 + i * 30)

/** Books a workshop slot. Creates a maintenance record; route assignment is blocked while it runs. */
export function ScheduleServiceDialog({ open, onOpenChange, vehicle, now, defaultAt }: { open: boolean; onOpenChange: (o: boolean) => void; vehicle: Vehicle; now: number; defaultAt?: number }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <ScheduleBody vehicle={vehicle} now={now} defaultAt={defaultAt} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

/** Mounted fresh on every open, so the form starts from the defaults. */
function ScheduleBody({ vehicle, now, defaultAt, onClose }: { vehicle: Vehicle; now: number; defaultAt?: number; onClose: () => void }) {
  const db = useDb()
  const f = useFormat()
  const tz = useSettings((s) => s.timeZone)
  const vendors = useMemo(() => [...new Set(db.maintenance.map((m) => m.vendor))].sort(), [db])
  const [kind, setKind] = useState<Kind>("service")
  const [title, setTitle] = useState(() => KINDS[0].title(vehicle))
  const [day, setDay] = useState<number | null>(() => dayStart(defaultAt && defaultAt > now ? defaultAt : now + DAY, tz))
  const [start, setStart] = useState(8 * 60)
  const [hours, setHours] = useState(KINDS[0].hours)
  const [vendor, setVendor] = useState(() => (vendors.includes("Wayline in-house shop") ? "Wayline in-house shop" : vendors[0] ?? "Wayline in-house shop"))
  const [cost, setCost] = useState(String(KINDS[0].cost))
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)

  const startAt = day !== null ? atLocal(day, start, tz) : null
  const endAt = startAt !== null ? startAt + hours * HOUR : null
  const ix = ix_(db, now)
  const conflicts = useMemo(() => {
    if (startAt === null || endAt === null) return []
    return (ix.routesByVehicle.get(vehicle.id) ?? []).filter((r) => r.status !== "cancelled" && r.status !== "draft" && r.departAt < endAt && r.endAt > startAt)
  }, [ix, vehicle.id, startAt, endAt])
  const clashes = (ix.maintenanceByVehicle.get(vehicle.id) ?? []).filter((m) => startAt !== null && endAt !== null && m.startAt < endAt && m.endAt > startAt)

  const errors = {
    title: title.trim().length < 3 ? "Describe the work, e.g. “Brake pads front axle”." : undefined,
    day: startAt === null ? "Pick a date." : startAt < now ? "The slot must start in the future." : undefined,
    cost: Number.isNaN(Number(cost)) || Number(cost) < 0 ? "Enter an estimate (0 or more)." : kind !== "inspection" && Number(cost) <= 0 ? "Add an estimate so the slot blocks route assignment." : undefined,
  }
  const ok = !errors.title && !errors.day && !errors.cost
  const k = KINDS.find((x) => x.id === kind)!

  return (
    <>
        <DialogHeader>
          <DialogTitle>Schedule service for {vehicle.id}</DialogTitle>
          <DialogDescription>
            {vehicle.model} · <span className="num">{vehicle.plate}</span> · <span className="num">{f.distance(vehicle.odometerKm * 1000, 0)}</span> on the odometer
          </DialogDescription>
        </DialogHeader>
        <form
          id="schedule-service"
          className="space-y-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            setTried(true)
            if (!ok || startAt === null || endAt === null) return
            setBusy(true)
            try {
              await scheduleService(vehicle, { kind, title: title.trim(), startAt, endAt, odometerKm: vehicle.odometerKm, cost: Math.round(Number(cost)), vendor })
              onClose()
            } catch {
              // Error toast already shown by the write path.
            } finally {
              setBusy(false)
            }
          }}
        >
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Type of work</legend>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="radiogroup" aria-label="Type of work">
              {KINDS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={kind === x.id}
                  onClick={() => {
                    setKind(x.id)
                    setTitle(x.title(vehicle))
                    setHours(x.hours)
                    setCost(String(x.cost))
                  }}
                  className={cn("h-10 rounded-[10px] border text-[13px] font-medium transition-colors hover:bg-accent sm:h-9", kind === x.id && "border-signal-ink bg-signal text-on-signal hover:bg-signal")}
                >
                  {x.label}
                </button>
              ))}
            </div>
          </fieldset>
          <Field id="svc-title" label="Work" required error={tried ? errors.title : undefined}>
            <Input id="svc-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={tried && !!errors.title} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="svc-day" label="Date" required error={tried ? errors.day : undefined} className="sm:col-span-1">
              <DateField id="svc-day" value={day} onChange={(ms) => setDay(dayStart(ms, tz))} minutes={0} min={now} invalid={tried && !!errors.day} />
            </Field>
            <Field id="svc-start" label="Drop-off">
              <Select value={String(start)} onValueChange={(v) => setStart(Number(v))}>
                <SelectTrigger id="svc-start" className="num w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STARTS.map((m) => (
                    <SelectItem key={m} value={String(m)} className="num">
                      {startAt !== null ? f.time(atLocal(day!, m, tz)) : hhmm(m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="svc-hours" label="Duration">
              <Select value={String(hours)} onValueChange={(v) => setHours(Number(v))}>
                <SelectTrigger id="svc-hours" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {h >= 24 ? `${h / 24} day${h > 24 ? "s" : ""}` : f.duration(h * 60)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
            <Field id="svc-vendor" label="Workshop">
              <Select value={vendor} onValueChange={setVendor}>
                <SelectTrigger id="svc-vendor" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="svc-cost" label={`Estimate (${f.settings.currency})`} error={tried ? errors.cost : undefined}>
              <Input id="svc-cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d.]/g, ""))} className="num text-end" aria-invalid={tried && !!errors.cost} />
            </Field>
          </div>
          {startAt !== null && endAt !== null && (
            <p className="rounded-[10px] bg-surface-sunken px-3 py-2 text-[12.5px] text-muted-foreground">
              <span className="font-medium text-foreground">{f.when(startAt, now)}</span> → <span className="num">{f.when(endAt, now)}</span>
              {kind === "inspection" ? " · inspections run between routes and don't block assignment." : " · the vehicle can't be assigned to a route in this window."}
              {k.cost > 0 && Number(cost) > 0 ? ` Estimate ${f.money0(Number(cost))}.` : ""}
            </p>
          )}
          {conflicts.length > 0 && (
            <InlineAlert tone="warning" title={`Overlaps ${conflicts.length === 1 ? "a planned route" : `${conflicts.length} planned routes`}`}>
              {conflicts.map((r, i) => (
                <span key={r.id}>
                  {i > 0 && ", "}
                  <EntityLink type="route" id={r.id} /> <span className="num">({f.window(r.departAt, r.endAt)})</span>
                </span>
              ))}
              . Move {conflicts.length === 1 ? "it" : "them"} to another vehicle in the planner, or pick another slot.
            </InlineAlert>
          )}
          {clashes.length > 0 && (
            <InlineAlert tone="info" title="Another booking overlaps this slot">
              {clashes.map((m) => `${m.title} (${f.when(m.startAt, now)})`).join(", ")}.
            </InlineAlert>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="schedule-service" disabled={busy}>
            <Wrench /> Book slot
          </Button>
        </DialogFooter>
    </>
  )
}

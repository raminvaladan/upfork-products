"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ArrowDown, ArrowUp, Check, GripVertical, Loader2, MousePointerClick, Send, Sparkles, Trash2, Wand2, X } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { Readiness } from "@/components/system/form-page"
import { TimeSelect } from "@/components/system/time-select"
import { Meter } from "@/components/system/charts"
import { StatusBadge } from "@/components/system/status-badge"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { EmptyState } from "@/components/system/states"
import { PlannerMap, type Candidate } from "@/components/map/planner-map"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { docsState, driverLive, ix_, orderWeight, vehicleLive } from "@/lib/data/selectors/ops"
import { SITE_BY_ID, WAREHOUSE_BY_CODE, WAREHOUSE_SITES, type WarehouseCode } from "@/lib/data/network"
import { schedule, type OptInput, type OptResult } from "@/lib/optimize/optimize"
import { runOptimize } from "@/lib/optimize/run"
import { useGeometry, pairPath } from "@/lib/map/use-geometry"
import { canonical } from "@/lib/domain/ids"
import { nextId, saveRoute } from "@/lib/api"
import { useSettings, useCan } from "@/lib/settings"
import { atLocal, dayStart, localMinutes, zoned, DAY, MINUTE } from "@/lib/data/time"
import { cn } from "@/lib/utils"
import type { Order, Route, ServiceLevel } from "@/lib/domain/types"
import { SERVICE_LABEL } from "@/features/orders/orders-view"
import { toast } from "sonner"

const SERVICE_HEX: Record<ServiceLevel, string> = { same_day: "#ea3d38", scheduled: "#876fe4", next_day: "#0093eb", standard: "#86909b" }

export function Planner({ routeId: editId }: { routeId?: string }) {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const router = useRouter()
  const params = useSearchParams()
  const geo = useGeometry()
  const prefixes = useSettings((s) => s.numbering)
  const canCreate = useCan("Routes", "create")
  const ix = ix_(db, now)
  const existing = editId ? ix.route.get(canonical(editId)) : undefined
  useCrumbs([{ label: "Route planner", href: "/routes" }, { label: existing ? existing.id : "New route", copy: existing?.id }])

  const today = dayStart(now, db.tz)
  const lateDay = localMinutes(now, db.tz) > 14 * 60
  const prefill = (params.get("orders") ?? "").split(",").filter(Boolean)
  const prefillOrders = prefill.map((id) => ix.order.get(id)).filter(Boolean) as Order[]
  const [wh, setWh] = useState<WarehouseCode>(existing?.warehouse ?? (prefillOrders[0]?.warehouse as WarehouseCode) ?? (params.get("wh") as WarehouseCode) ?? "WH-NY-K")
  const [day, setDay] = useState<"today" | "tomorrow">(existing ? (existing.date > today ? "tomorrow" : "today") : lateDay ? "tomorrow" : "today")
  const [depart, setDepart] = useState(() => {
    if (existing) {
      const z = zoned(existing.departAt, db.tz)
      return `${String(z.hour).padStart(2, "0")}:${String(z.minute).padStart(2, "0")}`
    }
    if (lateDay) return "07:30"
    const m = Math.ceil((localMinutes(now, db.tz) + 30) / 15) * 15
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
  })
  const [vehicle, setVehicle] = useState<string>(existing?.vehicle ?? params.get("vehicle") ?? "")
  const [driver, setDriver] = useState<string>(existing?.driver ?? "")
  const [returnToBase, setReturn] = useState(existing?.returnToBase ?? true)
  const [stops, setStops] = useState<string[]>(existing?.stops.map((s) => s.order) ?? prefillOrders.map((o) => o.id))
  const [service, setService] = useState<"all" | ServiceLevel>("all")
  const [allWh, setAllWh] = useState(false)
  const [opt, setOpt] = useState<OptResult | null>(null)
  const [optimizing, setOptimizing] = useState(false)
  const [saving, setSaving] = useState(false)
  const locked = existing && (existing.status === "dispatched" || existing.status === "completed")

  const dayStartMs = day === "today" ? today : dayStart(today + DAY + 12 * 3600_000, db.tz)
  const [hh, mm] = depart.split(":").map(Number)
  const departAt = atLocal(dayStartMs, hh * 60 + mm, db.tz)

  // Orders waiting for a route: ready or confirmed, no shipment on a route yet.
  const candidates = useMemo(() => {
    const onRoute = new Set<string>()
    for (const r of db.routes) if (r.date >= today && r.id !== existing?.id && r.status !== "cancelled") for (const s of r.stops) onRoute.add(s.order)
    return db.orders.filter((o) => (o.status === "ready" || o.status === "confirmed") && !onRoute.has(o.id) && o.windowTo > now)
  }, [db, today, existing, now])
  // Only orders due on the route's day (their window overlaps it); stops already picked stay listed.
  const onDay = (o: Order) => o.windowFrom < dayStartMs + DAY && o.windowTo > dayStartMs
  const visible = candidates.filter((o) => stops.includes(o.id) || ((allWh || o.warehouse === wh) && onDay(o) && (service === "all" || o.service === service)))
  const chosen = stops.map((id) => ix.order.get(id)).filter(Boolean) as Order[]
  const v = vehicle ? ix.vehicle.get(vehicle) : undefined
  const d = driver ? ix.driver.get(driver) : undefined
  const vLive = v ? vehicleLive(db, v, now) : null
  const dLive = d ? driverLive(db, d, now) : null
  const load = chosen.reduce((a, o) => a + orderWeight(o), 0)
  const depot = WAREHOUSE_BY_CODE.get(wh)!.lngLat

  const optInput: OptInput = {
    depot,
    departAt,
    capacityKg: v?.capacityKg ?? 4500,
    returnToBase,
    stops: chosen.map((o) => ({ id: o.id, lngLat: SITE_BY_ID.get(o.site)!.lngLat, windowFrom: o.windowFrom, windowTo: o.windowTo, serviceMin: 15, kg: orderWeight(o) })),
  }
  const sched = schedule(optInput, stops)
  const firstLeg = chosen[0] && geo ? pairPath(geo, wh, chosen[0].site) : null

  // Vehicles and drivers for this warehouse; blocked ones are disabled with the reason.
  const vehicles = db.vehicles.filter((x) => x.home === wh || x.id === vehicle)
  const drivers = db.drivers.filter((x) => x.home === wh || x.id === driver)
  const vehicleProblem = (id: string) => {
    const x = ix.vehicle.get(id)!
    const l = vehicleLive(db, x, now)
    if (l.status === "blocked" || docsState(x.docs, departAt).expired.length) return `Blocked — ${l.reason || "document expired"}`
    if (l.status === "out_of_service") return "Out of service"
    if (l.status === "maintenance") return "In maintenance"
    if (day === "today" && l.route && l.route.route.id !== existing?.id && l.route.status !== "completed" && l.route.route.endAt > departAt) return `On ${l.route.route.id} until ${f.time(l.route.route.endAt)}`
    return null
  }
  const driverProblem = (id: string) => {
    const x = ix.driver.get(id)!
    const l = driverLive(db, x, now)
    if (l.status === "blocked") return `Blocked — ${l.reason}`
    if (l.status === "on_leave") return `On leave — ${l.reason}`
    if (day === "today" && l.route && l.route.route.id !== existing?.id && l.route.status !== "completed") return `Driving ${l.route.route.vehicle}`
    return null
  }
  useEffect(() => {
    if (!vehicle) {
      const free = vehicles.find((x) => !vehicleProblem(x.id) && x.type !== "bike")
      if (free) setVehicle(free.id)
    }
    if (!driver) {
      const free = drivers.find((x) => !driverProblem(x.id))
      if (free) setDriver(free.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wh])

  const toggle = (id: string) => setStops((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    setStops((s) => arrayMove(s, s.indexOf(String(e.active.id)), s.indexOf(String(e.over!.id))))
  }

  const checks = [
    { ok: chosen.length > 0, label: "At least one stop", hint: chosen.length ? `${chosen.length} stops` : "Pick orders on the left or on the map" },
    { ok: !!v && !vehicleProblem(v.id), label: "Vehicle available", hint: v ? vehicleProblem(v.id) ?? `${v.id} · ${v.model}` : "Choose a vehicle" },
    { ok: !!d && !driverProblem(d.id), label: "Driver available", hint: d ? driverProblem(d.id) ?? `${d.name} · ${d.licenseClass}` : "Choose a driver" },
    { ok: !!v && load <= v.capacityKg, label: "Within capacity", hint: v ? `${f.weight(load)} of ${f.weight(v.capacityKg)}` : "" },
    { ok: sched.lateStops === 0, label: "Every window met", hint: sched.lateStops ? `${sched.lateStops} stop${sched.lateStops > 1 ? "s" : ""} late — try Optimize` : "All arrivals inside their windows" },
    { ok: departAt > now - 5 * MINUTE, label: "Departs in the future", hint: f.when(departAt, now) },
  ]
  const blocking = checks.filter((c, i) => !c.ok && i !== 4)

  const optimizeNow = async () => {
    if (chosen.length < 2) return toast.info("Add at least two stops to optimise.")
    setOptimizing(true)
    const res = await runOptimize(optInput, stops)
    setOptimizing(false)
    setOpt(res)
  }

  const save = async (dispatch: boolean) => {
    if (blocking.length) return toast.error("Not ready yet", { description: blocking.map((b) => b.label).join(" · ") })
    setSaving(true)
    const y = zoned(dayStartMs, db.tz).year
    const id = existing?.id ?? nextId(`${prefixes.route}-${y}-`, db.routes.map((r) => r.id), 9001)
    const finalId = existing?.id ?? id
    const dispatchAt = dispatch && day === "today" ? Math.max(departAt, now + 10 * MINUTE) : departAt
    const s2 = schedule({ ...optInput, departAt: dispatchAt }, stops)
    const route: Route = {
      id: finalId,
      date: dayStartMs,
      warehouse: wh,
      vehicle: v!.id,
      driver: d!.id,
      status: dispatch ? "dispatched" : "ready",
      stops: chosen.map((o, i) => ({ shipment: "", order: o.id, site: o.site, windowFrom: o.windowFrom, windowTo: o.windowTo, serviceMin: 15, plannedAt: Math.round(s2.arrivals[i]), outcome: null, doneAt: null })),
      departAt: dispatchAt,
      endAt: Math.round(s2.endAt),
      returnToBase,
      geometry: null,
      distanceM: Math.round(s2.meters),
      createdBy: useSettings.getState().userId,
      createdAt: existing?.createdAt ?? now,
      breakAfterMin: null,
      delays: [],
      notes: "",
    }
    await saveRoute(route, !existing, dispatch)
    setSaving(false)
    router.push(`/routes/${finalId}`)
  }

  if (locked)
    return (
      <Page>
        <EmptyState icon={Send} title={`${existing!.id} is ${existing!.status}`} description="Dispatched and completed routes can't be edited. Re-sequence remaining stops from the Live map instead." action={<Button asChild><Link href={`/routes/${existing!.id}`}>Open route</Link></Button>} />
      </Page>
    )

  return (
    <Page>
      <PageHeader
        title={existing ? `Edit ${existing.id}` : "Plan a route"}
        description="Pick orders on the left or Shift-drag on the map, then order the stops and optimise."
        actions={
          <>
            <Button variant="outline" onClick={optimizeNow} disabled={optimizing || chosen.length < 2}>
              {optimizing ? <Loader2 className="animate-spin" /> : <Wand2 />} Optimize
            </Button>
            <Button variant="outline" onClick={() => save(false)} disabled={saving || !canCreate}>
              <Check /> Save as ready
            </Button>
            <Button onClick={() => save(true)} disabled={saving || !canCreate}>
              {saving ? <Loader2 className="animate-spin" /> : <Send />} Dispatch
            </Button>
          </>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_340px]">
        {/* Unassigned orders */}
        <section className="flex max-h-[calc(100dvh-220px)] min-h-[420px] flex-col rounded-[var(--radius)] border bg-surface shadow-card" aria-label="Unassigned orders">
          <div className="space-y-2 border-b p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Unassigned orders</h2>
              <span className="num text-[12px] text-muted-foreground">{visible.length}</span>
            </div>
            <Select value={service} onValueChange={(x) => setService(x as typeof service)}>
              <SelectTrigger className="h-8 w-full text-[12.5px]" aria-label="Service level">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All service levels</SelectItem>
                {(Object.keys(SERVICE_LABEL) as ServiceLevel[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {SERVICE_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="flex items-center justify-between text-[12.5px] text-muted-foreground">
              Show other warehouses <Switch checked={allWh} onCheckedChange={setAllWh} />
            </label>
          </div>
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
            {visible.length === 0 && <li className="p-6 text-center text-[13px] text-muted-foreground">Nothing waiting at {WAREHOUSE_BY_CODE.get(wh)!.short}. Turn on other warehouses or pick another day.</li>}
            {visible.map((o) => {
              const on = stops.includes(o.id)
              return (
                <li key={o.id}>
                  <label className={cn("flex cursor-pointer items-start gap-2.5 px-3 py-2.5 hover:bg-accent", on && "bg-[color-mix(in_oklch,var(--signal)_8%,transparent)]")}>
                    <Checkbox checked={on} onCheckedChange={() => toggle(o.id)} className="mt-0.5" aria-label={`Add ${o.id}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="num text-[12.5px] font-semibold">{o.id}</span>
                        <span className="size-1.5 rounded-full" style={{ background: SERVICE_HEX[o.service] }} />
                        <span className="text-[11.5px] text-muted-foreground">{SERVICE_LABEL[o.service]}</span>
                      </span>
                      <span className="block truncate text-[12px] text-muted-foreground">
                        {ix.client.get(o.client)?.name} · {SITE_BY_ID.get(o.site)?.area}
                      </span>
                      <span className="num block text-[11.5px] text-faint-foreground">
                        {f.day(o.windowFrom, now)} {f.window(o.windowFrom, o.windowTo)} · {f.weight(orderWeight(o))}
                      </span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Map + sequence */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="relative">
            <PlannerMap
              className="h-[min(56dvh,520px)] rounded-[var(--radius)] border shadow-card"
              depot={depot}
              depotLabel={WAREHOUSE_BY_CODE.get(wh)!.short}
              candidates={visible.map((o): Candidate => ({ id: o.id, lngLat: SITE_BY_ID.get(o.site)!.lngLat, color: SERVICE_HEX[o.service], kg: orderWeight(o), selected: stops.includes(o.id), label: o.id }))}
              sequence={chosen.map((o, i) => ({ id: o.id, lngLat: SITE_BY_ID.get(o.site)!.lngLat, late: sched.arrivals[i] > o.windowTo }))}
              firstLeg={firstLeg && !firstLeg.estimated ? firstLeg.coords : null}
              onToggle={toggle}
              onLasso={(ids) => setStops((s) => [...s, ...ids.filter((x) => !s.includes(x))])}
            />
            <div className="glass pointer-events-none absolute start-3 bottom-3 flex flex-wrap items-center gap-3 rounded-[10px] border px-2.5 py-1.5 text-[11.5px] text-muted-foreground shadow-float">
              {(Object.keys(SERVICE_HEX) as ServiceLevel[]).map((s) => (
                <span key={s} className="flex items-center gap-1">
                  <span className="size-2 rounded-full" style={{ background: SERVICE_HEX[s] }} /> {SERVICE_LABEL[s]}
                </span>
              ))}
              <span className="flex items-center gap-1">
                <MousePointerClick className="size-3.5" /> Shift-drag to select
              </span>
            </div>
          </div>
          <section className="rounded-[var(--radius)] border bg-surface shadow-card" aria-label="Stop sequence">
            <header className="flex items-center justify-between border-b px-4 py-3">
              <div>
                <h2 className="text-[14px] font-semibold">Stop sequence</h2>
                <p className="text-[12px] text-muted-foreground">Drag to reorder, or use the arrows. Paths are estimated until dispatch.</p>
              </div>
              {chosen.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setStops([])}>
                  <Trash2 /> Clear
                </Button>
              )}
            </header>
            {chosen.length === 0 ? (
              <EmptyState icon={Sparkles} title="No stops yet" description="Tick orders on the left or click pins on the map. Shift-drag draws a box to add many at once." />
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={stops} strategy={verticalListSortingStrategy}>
                  <ol className="divide-y">
                    <AnimatePresence initial={false}>
                      {chosen.map((o, i) => {
                        const cumulative = chosen.slice(0, i + 1).reduce((a, x) => a + orderWeight(x), 0)
                        return (
                          <SortableStop
                            key={o.id}
                            o={o}
                            index={i}
                            eta={sched.arrivals[i]}
                            cumulative={cumulative}
                            capacity={v?.capacityKg ?? 4500}
                            onUp={() => setStops((s) => (i > 0 ? arrayMove(s, i, i - 1) : s))}
                            onDown={() => setStops((s) => (i < s.length - 1 ? arrayMove(s, i, i + 1) : s))}
                            onRemove={() => toggle(o.id)}
                          />
                        )
                      })}
                    </AnimatePresence>
                  </ol>
                </SortableContext>
              </DndContext>
            )}
          </section>
        </div>

        {/* Resources + summary */}
        <aside className="flex flex-col gap-4">
          <section className="space-y-3 rounded-[var(--radius)] border bg-surface p-4 shadow-card">
            <h2 className="text-[14px] font-semibold">Resources</h2>
            <div className="space-y-1.5">
              <Label className="text-[12.5px]">Warehouse</Label>
              <Select value={wh} onValueChange={(x) => (setWh(x as WarehouseCode), setVehicle(""), setDriver(""))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WAREHOUSE_SITES.map((w) => (
                    <SelectItem key={w.code} value={w.code}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-[12.5px]">Day</Label>
                <Select value={day} onValueChange={(x) => setDay(x as typeof day)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="tomorrow">Tomorrow</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="depart" className="text-[12.5px]">
                  Departs
                </Label>
                <TimeSelect id="depart" value={depart} onChange={setDepart} from={4 * 60} to={20 * 60} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12.5px]">Vehicle</Label>
              <Select value={vehicle} onValueChange={setVehicle}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a vehicle" />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((x) => {
                    const p = vehicleProblem(x.id)
                    return (
                      <SelectItem key={x.id} value={x.id} disabled={!!p && p.startsWith("Blocked")}>
                        <VehicleGlyph type={x.type} /> <span className="num">{x.id}</span> <span className="text-muted-foreground">{p ?? `${x.capacityKg.toLocaleString()} kg`}</span>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
              {v && vLive && <StatusBadge vocab="vehicle" status={vLive.status} />}
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12.5px]">Driver</Label>
              <Select value={driver} onValueChange={setDriver}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a driver" />
                </SelectTrigger>
                <SelectContent>
                  {drivers.map((x) => {
                    const p = driverProblem(x.id)
                    return (
                      <SelectItem key={x.id} value={x.id} disabled={!!p && (p.startsWith("Blocked") || p.startsWith("On leave"))}>
                        {x.name} <span className="text-muted-foreground">{p ?? x.licenseClass}</span>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
              {d && dLive && <StatusBadge vocab="driver" status={dLive.status} />}
            </div>
            <label className="flex items-center justify-between text-[13px]">
              Return to warehouse <Switch checked={returnToBase} onCheckedChange={setReturn} />
            </label>
          </section>
          <section className="rounded-[var(--radius)] border bg-surface p-4 shadow-card">
            <h2 className="mb-3 text-[14px] font-semibold">Summary</h2>
            <dl className="grid grid-cols-2 gap-3">
              {[
                ["Stops", f.number(chosen.length)],
                ["Distance", f.distance(sched.meters)],
                ["Duration", f.duration((sched.endAt - departAt) / MINUTE)],
                ["Back by", chosen.length ? f.time(sched.endAt) : "—"],
              ].map(([k, val]) => (
                <div key={k}>
                  <dt className="text-[12px] text-muted-foreground">{k}</dt>
                  <dd className="num text-[16px] font-semibold">{val}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[12px] text-muted-foreground">
                <span>Load</span>
                <span className="num">
                  {f.weight(load)} / {f.weight(v?.capacityKg ?? 0)}
                </span>
              </div>
              <Meter value={load} max={v?.capacityKg ?? 1} label="Load against vehicle capacity" />
            </div>
            <p className="mt-3 text-[11.5px] text-faint-foreground">Drive times are estimates (straight line × 1.3 road factor, NYC speeds). Road paths are drawn after dispatch.</p>
          </section>
          <Readiness items={checks} />
        </aside>
      </div>

      <Dialog open={!!opt} onOpenChange={(o) => !o && setOpt(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Optimised sequence</DialogTitle>
            <DialogDescription>Nearest-neighbour start, improved with 2-opt, respecting windows and capacity. {opt?.iterations} swaps tried.</DialogDescription>
          </DialogHeader>
          {opt && (
            <div className="grid grid-cols-3 gap-3">
              <Diff label="Distance" before={opt.before.meters} after={opt.after.meters} format={(x) => f.distance(x)} />
              <Diff label="Duration" before={(opt.before.endAt - departAt) / MINUTE} after={(opt.after.endAt - departAt) / MINUTE} format={(x) => f.duration(x)} />
              <Diff label="Late stops" before={opt.before.lateStops} after={opt.after.lateStops} format={(x) => f.number(Math.round(x))} />
              {opt.dropped.length > 0 && <p className="col-span-3 rounded-md bg-warning-bg p-2 text-[12.5px] text-warning-fg">{opt.dropped.length} order(s) don&apos;t fit the vehicle&apos;s capacity and were left out: {opt.dropped.join(", ")}.</p>}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpt(null)}>
              <X /> Discard
            </Button>
            <Button
              onClick={() => {
                setStops(opt!.after.order)
                setOpt(null)
                toast.success("Sequence applied")
              }}
            >
              <Check /> Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  )
}

function Diff({ label, before, after, format }: { label: string; before: number; after: number; format: (v: number) => string }) {
  const pct = before ? (after - before) / before : 0
  const better = after < before
  return (
    <div className="rounded-[12px] border p-3">
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <p className="num text-[18px] font-semibold">{format(after)}</p>
      <p className="num text-[11.5px] text-faint-foreground line-through">{format(before)}</p>
      <p className={cn("num mt-1 text-[12px] font-medium", better ? "text-success-fg" : after > before ? "text-critical-fg" : "text-muted-foreground")}>{after === before ? "no change" : `${better ? "−" : "+"}${Math.abs(Math.round(pct * 100))}%`}</p>
    </div>
  )
}

function SortableStop({ o, index, eta, cumulative, capacity, onUp, onDown, onRemove }: { o: Order; index: number; eta: number; cumulative: number; capacity: number; onUp: () => void; onDown: () => void; onRemove: () => void }) {
  const f = useFormat()
  const db = useDb()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: o.id })
  const late = eta > o.windowTo
  const slack = Math.round((o.windowTo - eta) / MINUTE)
  return (
    <motion.li
      ref={setNodeRef}
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-center gap-3 bg-surface px-3 py-2.5", isDragging && "relative z-10 rounded-[12px] shadow-float ring-1 ring-signal-ink/40")}
    >
      <button type="button" {...attributes} {...listeners} className="cursor-grab touch-none rounded p-1 text-faint-foreground hover:text-foreground active:cursor-grabbing" aria-label={`Drag to reorder ${o.id}`}>
        <GripVertical className="size-4" />
      </button>
      <span className={cn("num flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", late ? "bg-critical-line text-white" : "bg-signal text-on-signal")}>{index + 1}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="num text-[13px] font-semibold">{o.id}</span>
          <span className="truncate text-[12.5px] text-muted-foreground">{db.clients.find((c) => c.id === o.client)?.name}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[12px]">
          <span className="num text-muted-foreground">{f.window(o.windowFrom, o.windowTo)}</span>
          <span className="num font-medium">ETA {f.time(eta)}</span>
          <span className={cn("num rounded-full px-1.5 text-[11px] font-medium", late ? "bg-critical-bg text-critical-fg" : "bg-success-bg text-success-fg")}>{late ? `${-slack} min late` : `${slack} min slack`}</span>
        </div>
        <div className="mt-1.5 h-1 w-full max-w-[220px] overflow-hidden rounded-full bg-surface-sunken" aria-label={`Load after this stop: ${f.weight(cumulative)}`}>
          <div className="h-full rounded-full bg-info-line" style={{ width: `${Math.min(100, (cumulative / capacity) * 100)}%` }} />
        </div>
      </div>
      <div className="flex items-center">
        <Button variant="ghost" size="icon-sm" onClick={onUp} aria-label="Move up">
          <ArrowUp />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onDown} aria-label="Move down">
          <ArrowDown />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remove ${o.id}`}>
          <X />
        </Button>
      </div>
    </motion.li>
  )
}


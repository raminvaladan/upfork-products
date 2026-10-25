"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Check,
  CircleAlert,
  CircleDot,
  Circle,
  Gauge,
  History,
  MessageSquare,
  MoreHorizontal,
  Navigation2,
  Pencil,
  PhoneCall,
  Radar,
  Route as RouteIcon,
  Search,
  Thermometer,
  Timer,
  TruckIcon,
  Wrench,
  X,
  Zap,
  Fuel as FuelIcon,
  ShieldCheck,
  CalendarClock,
} from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, Timeline, ActivityCard, neighbours, type TimelineItem } from "@/components/system/detail"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { InlineAlert, EmptyState, Shimmer } from "@/components/system/states"
import { VehicleGlyph, VEHICLE_TYPE_LABEL } from "@/components/system/vehicle-glyph"
import { RouteMap, type MapLine, type MapPoint } from "@/components/map/route-map"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan, useSettings } from "@/lib/settings"
import { DOC_LABEL, docsState, driverHours, ix_, vehicleLive, type RouteLive } from "@/lib/data/selectors/ops"
import { FUEL_LABEL, OPERATING_HOURS, trips, vehicleEnergy, vehicleHealth, vehicleMaintenance, vehicleTemps, vehicleUtilisation, type Health, type TripRow } from "@/lib/data/selectors/fleet"
import { VEHICLE_STATUS, type Family } from "@/lib/domain/status"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { useGeometry } from "@/lib/map/use-geometry"
import { routeLegs, splitRoute } from "@/lib/map/paths"
import { vehiclePositions } from "@/lib/map/position"
import { replaceVehicleDoc } from "@/lib/api-fleet"
import { canonical } from "@/lib/domain/ids"
import { DAY, MINUTE, zoned } from "@/lib/data/time"
import type { ComplianceDocument, MaintenanceRecord, Vehicle } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { DocItem, FUEL_NAME, ReplaceDocDialog, expiryText, healthFactorText } from "./shared"
import { ScheduleServiceDialog } from "./schedule-service"
import { EnergyChart, Legend, TemperatureChart, UtilisationChart } from "./charts"

/** MapLibre paint colours (hex) per status family. */
const HEX: Record<Family, string> = { info: "#0093eb", warning: "#f09c17", critical: "#ea3d38", success: "#43b966", planned: "#876fe4", neutral: "#86909b" }

export function VehicleDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(5_000)
  const minute = Math.floor(now / 60_000) * 60_000
  const f = useFormat()
  const router = useRouter()
  const ix = ix_(db, now)
  const v = ix.vehicle.get(id)
  const canWrite = useCan("Vehicles", "write")
  const canPlan = useCan("Routes", "create")
  const [serviceOpen, setServiceOpen] = useState(false)
  const [replace, setReplace] = useState<ComplianceDocument | null>(null)
  useCrumbs([{ label: "Vehicles", href: "/fleet" }, { label: id, copy: id }])
  const ids = useMemo(() => db.vehicles.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)

  if (!v)
    return (
      <Page>
        <EmptyState
          icon={TruckIcon}
          title={`Vehicle ${id} doesn't exist`}
          description="It may have been added in another browser, or the link has a typo. Search the fleet by ID or plate."
          action={
            <Button asChild>
              <Link href={`/fleet?mode=table&fleet_q=${encodeURIComponent(raw)}`}>
                <Search /> Search vehicles
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const live = vehicleLive(db, v, now)
  const docs = docsState(v.docs, now)
  const plan = vehicleMaintenance(db, v, now)
  const health = vehicleHealth(db, v, minute)
  const temps = v.tempRange ? vehicleTemps(db, v, now) : null
  const unavailable = live.status === "blocked" || live.status === "out_of_service" || live.status === "maintenance"
  const assignBlocked = unavailable ? (live.status === "blocked" ? `Blocked: ${live.reason.toLowerCase()}. Replace the document first.` : live.status === "maintenance" ? `In the workshop until ${f.when(plan.active?.endAt ?? now, now)}.` : "Out of service.") : !canPlan ? "Your role can't plan routes." : null
  const tempNowOut = temps ? temps.current > temps.range[1] || temps.current < temps.range[0] : false

  return (
    <Page>
      <PageHeader
        id={v.id}
        title={
          <span className="flex items-center gap-3">
            <span className={cn("hidden size-10 items-center justify-center rounded-[12px] border sm:flex", VEHICLE_STATUS[live.status].family === "neutral" ? "bg-surface-sunken" : cn(FAMILY_CLASS[VEHICLE_STATUS[live.status].family].bg, FAMILY_CLASS[VEHICLE_STATUS[live.status].family].text, "border-transparent"))}>
              <VehicleGlyph type={v.type} className="size-6" />
            </span>
            {v.model}
          </span>
        }
        badge={<StatusBadge vocab="vehicle" status={live.status} size="md" />}
        meta={
          <>
            <span className="num rounded border px-1.5 text-foreground">{v.plate}</span>
            <MetaSep />
            <span>{VEHICLE_TYPE_LABEL[v.type]}</span>
            <MetaSep />
            <span>
              Home <EntityLink type="warehouse" id={v.home}>{WAREHOUSE_BY_CODE.get(v.home)?.name ?? v.home}</EntityLink>
            </span>
            <MetaSep />
            <span>{live.reason}</span>
          </>
        }
        actions={
          <RecordActions type="vehicle" id={v.id} label={v.id} prev={prev} next={next}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button asChild={!assignBlocked} disabled={!!assignBlocked}>
                    {assignBlocked ? (
                      <>
                        <RouteIcon /> Assign route
                      </>
                    ) : (
                      <Link href={`/routes/new?vehicle=${v.id}`}>
                        <RouteIcon /> Assign route
                      </Link>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              {assignBlocked && <TooltipContent className="max-w-64">{assignBlocked}</TooltipContent>}
            </Tooltip>
            <Button variant="outline" className="hidden sm:inline-flex" onClick={() => setServiceOpen(true)} disabled={!canWrite || !!v.outOfService} title={!canWrite ? "Your role can't edit vehicles" : undefined}>
              <Wrench /> Schedule service
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem className="sm:hidden" disabled={!canWrite || !!v.outOfService} onSelect={() => setServiceOpen(true)}>
                  <Wrench /> Schedule service
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!canWrite} onSelect={() => router.push(`/fleet/${v.id}/edit`)}>
                  <Pencil /> Edit vehicle
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/live-map?v=${v.id}`)}>
                  <Radar /> Show on live map
                </DropdownMenuItem>
                {live.route && (
                  <DropdownMenuItem onSelect={() => router.push(`/routes/${live.route!.route.id}`)}>
                    <RouteIcon /> Open today&apos;s route
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </RecordActions>
        }
      />

      {live.status === "blocked" && (
        <InlineAlert
          tone="critical"
          title={`${v.id} is blocked — ${docs.expired.map((d) => DOC_LABEL[d.kind].toLowerCase()).join(" and ")} expired`}
          action={
            canWrite && docs.expired[0] ? (
              <Button size="sm" variant="outline" onClick={() => setReplace(docs.expired[0])}>
                Replace document
              </Button>
            ) : undefined
          }
        >
          {docs.expired.map((d) => expiryText(f, d.expiresAt, now)).join(" · ")}. It can&apos;t be assigned to a route in the planner or on the dispatch board until a valid document is on file.
        </InlineAlert>
      )}
      {live.status === "out_of_service" && v.outOfService && (
        <InlineAlert tone="critical" title={`Out of service since ${f.date(v.outOfService.since)}`}>
          {v.outOfService.reason}.{plan.active ? ` ${plan.active.title} at ${plan.active.vendor}, expected back ${f.when(plan.active.endAt, now)}.` : ""}
        </InlineAlert>
      )}
      {live.status === "maintenance" && plan.active && (
        <InlineAlert tone="warning" title={`In the workshop — ${plan.active.title.toLowerCase()}`}>
          At {plan.active.vendor} since {f.when(plan.active.startAt, now)}, back {f.when(plan.active.endAt, now)}. Route assignment is blocked until then.
        </InlineAlert>
      )}
      {live.status !== "blocked" && docs.expiring.length > 0 && (
        <InlineAlert
          tone="warning"
          title={`${docs.expiring.map((d) => DOC_LABEL[d.kind]).join(" and ")} ${docs.expiring.length === 1 ? "expires" : "expire"} soon`}
          action={
            canWrite ? (
              <Button size="sm" variant="outline" onClick={() => setReplace(docs.expiring[0])}>
                Replace document
              </Button>
            ) : undefined
          }
        >
          {docs.expiring.map((d) => `${DOC_LABEL[d.kind]}: ${expiryText(f, d.expiresAt, now).toLowerCase()}`).join(" · ")}. After that the vehicle is blocked from dispatch.
        </InlineAlert>
      )}
      {tempNowOut && temps && (
        <InlineAlert tone="critical" title={`Cargo at ${f.temp(temps.current)} — outside ${temps.range[0]} to ${temps.range[1]} °C`}>
          {temps.excursions.length ? `Out of range for ${f.duration(temps.excursions[temps.excursions.length - 1].minutes)}. ` : ""}Call {live.driver?.name ?? "the driver"} to check the door seal and the reefer unit.
        </InlineAlert>
      )}

      <Hero v={v} health={health} now={now} />

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <LiveCard v={v} />
          <StopsCard v={v} />
          <UtilisationCard v={v} minute={minute} />
          <EnergyCard v={v} minute={minute} />
          {temps && <TemperatureCard v={v} />}
          <MaintenanceCard v={v} now={now} onSchedule={() => setServiceOpen(true)} canWrite={canWrite} />
          <HistoryCard v={v} minute={minute} />
        </div>
        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          <Card title="Compliance documents" description={docs.worst === "valid" ? "Everything on file is valid" : docs.worst === "expired" ? "An expired document blocks this vehicle" : "Renew before expiry to avoid a block"}>
            <ul className="space-y-2">
              {v.docs
                .slice()
                .sort((a, b) => a.expiresAt - b.expiresAt)
                .map((d) => (
                  <DocItem key={d.id} doc={d} now={now} onReplace={() => setReplace(d)} disabled={!canWrite} disabledReason="Your role can't edit vehicles" />
                ))}
            </ul>
          </Card>
          <DriverCard v={v} />
          <Card title="Specifications">
            <Facts
              rows={[
                ["Type", VEHICLE_TYPE_LABEL[v.type]],
                ["Model", v.model],
                ["Year", <span key="y" className="num">{v.year}</span>],
                ["Fuel", FUEL_NAME[v.fuel]],
                ["Plate", <span key="p" className="num">{v.plate}</span>],
                ["Payload", <span key="c" className="num">{f.weight(v.capacityKg)}</span>],
                ["Volume", <span key="m" className="num">{f.number1(v.capacityM3)} m³</span>],
                ["Pallets", <span key="pl" className="num">{v.pallets || "—"}</span>],
                v.tempRange ? ["Temperature range", <span key="t" className="num">{f.temp(v.tempRange[0])} to {f.temp(v.tempRange[1])}</span>] : null,
                ["Home", <EntityLink key="h" type="warehouse" id={v.home}>{WAREHOUSE_BY_CODE.get(v.home)?.name}</EntityLink>],
                v.notes ? ["Notes", <span key="n" className="text-start">{v.notes}</span>] : null,
              ]}
            />
          </Card>
          <HealthCard health={health} />
        </aside>
      </div>

      <ActivityCard type="vehicle" id={v.id} />

      <ScheduleServiceDialog open={serviceOpen} onOpenChange={setServiceOpen} vehicle={v} now={now} defaultAt={plan.next.estimated ? Math.max(plan.next.at, now + DAY) : undefined} />
      <ReplaceDocDialog open={!!replace} onOpenChange={(o) => !o && setReplace(null)} doc={replace} owner={`${v.id} · ${v.model}`} now={now} onConfirm={(doc) => replaceVehicleDoc(v, doc)} />
    </Page>
  )
}

// ── Hero ───────────────────────────────────────────────────────────────────────────────────────────────────
function Hero({ v, health, now }: { v: Vehicle; health: Health; now: number }) {
  const f = useFormat()
  const db = useDb()
  const live = vehicleLive(db, v, now)
  const wh = WAREHOUSE_BY_CODE.get(v.home)!
  const age = Math.max(0, zoned(now, db.tz).year - v.year)
  const cells: Array<{ label: string; value: React.ReactNode; sub?: React.ReactNode; icon: React.ComponentType<{ className?: string }> }> = [
    { label: "Odometer", value: f.distance(v.odometerKm * 1000, 0), sub: `${f.distance((v.odometerKm * 1000) / Math.max(1, age || 1), 0)} a year`, icon: Gauge },
    { label: "Year", value: String(v.year), sub: age ? `${age} year${age === 1 ? "" : "s"} in service` : "New this year", icon: CalendarClock },
    { label: "Fuel", value: FUEL_NAME[v.fuel], sub: v.fuel === "Electric" ? "Zero tailpipe emissions" : FUEL_LABEL[v.fuel], icon: v.fuel === "Electric" ? Zap : FuelIcon },
    { label: "Capacity", value: f.weight(v.capacityKg), sub: `${f.number1(v.capacityM3)} m³ · ${v.pallets ? `${v.pallets} pallets` : "parcels only"}`, icon: TruckIcon },
    { label: "Home warehouse", value: wh.short, sub: <EntityLink type="warehouse" id={wh.code} className="font-normal">{wh.code}</EntityLink>, icon: ShieldCheck },
  ]
  return (
    <section className="overflow-hidden rounded-[var(--radius)] border bg-surface shadow-card" aria-label="Vehicle summary">
      <div className="grid lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="relative flex min-h-[180px] flex-col items-center justify-center gap-3 border-b bg-surface-sunken p-6 dot-grid lg:border-e lg:border-b-0">
          <StatusBadge vocab="vehicle" status={live.status} className="absolute start-3 top-3" />
          <span className="num absolute end-3 top-3 text-[11px] text-faint-foreground">{v.id}</span>
          <VehicleGlyph type={v.type} className="size-28 stroke-[1.1] text-foreground/85" title={`${VEHICLE_TYPE_LABEL[v.type]} illustration`} />
          <span className="num rounded-[6px] border-2 border-foreground/70 bg-surface px-2.5 py-0.5 text-[15px] font-semibold tracking-[0.06em]">{v.plate}</span>
        </div>
        <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3">
          {cells.map((c) => (
            <div key={c.label} className="flex min-w-0 flex-col gap-1 bg-surface p-4">
              <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <c.icon className="size-3.5" /> {c.label}
              </p>
              <p className="num truncate text-[18px] leading-6 font-semibold">{c.value}</p>
              {c.sub && <p className="truncate text-[12px] text-muted-foreground">{c.sub}</p>}
            </div>
          ))}
          <div className="flex min-w-0 items-center gap-3 bg-surface p-4">
            <HealthRing score={health.score} family={health.family} />
            <div className="min-w-0">
              <p className="text-[12px] text-muted-foreground">Health score</p>
              <p className={cn("text-[13px] font-semibold", FAMILY_CLASS[health.family].text)}>{health.family === "success" ? "Good" : health.family === "warning" ? "Watch" : "Poor"}</p>
              <p className="truncate text-[12px] text-muted-foreground">{health.factors.length ? `${health.factors.length} factor${health.factors.length === 1 ? "" : "s"}` : "No issues"}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function HealthRing({ score, family, size = 52 }: { score: number; family: Family; size?: number }) {
  const stroke = 5
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Health score ${score} of 100`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={FAMILY_CLASS[family].line} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} className="transition-[stroke-dasharray] duration-700 ease-[var(--ease)]" />
      </svg>
      <span className="num absolute inset-0 flex items-center justify-center text-[15px] font-semibold">{score}</span>
    </span>
  )
}

function HealthCard({ health }: { health: Health }) {
  const f = useFormat()
  return (
    <Card title="Health score" description="100 minus documents, service, workshop time, age and mileage">
      <div className="flex items-center gap-3">
        <HealthRing score={health.score} family={health.family} size={60} />
        <p className="text-[13px] text-muted-foreground">{health.family === "success" ? "Fit for daily routes." : health.family === "warning" ? "Usable, with items to plan for." : "Needs attention before it's relied on."}</p>
      </div>
      {health.factors.length > 0 ? (
        <ul className="mt-3 divide-y divide-dashed text-[13px]">
          {health.factors.map((x, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">{healthFactorText(f, x)}</span>
              <span className={cn("num shrink-0 font-medium", x.impact <= -15 ? "text-critical-fg" : "text-warning-fg")}>{x.impact}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[13px] text-muted-foreground">No deductions — documents valid, service on time.</p>
      )}
    </Card>
  )
}

// ── Live position & today's route ──────────────────────────────────────────────────────────────────────────
function LiveCard({ v }: { v: Vehicle }) {
  const db = useDb()
  const now = useNow(3_000)
  const f = useFormat()
  const geo = useGeometry()
  const live = vehicleLive(db, v, now)
  const rl = live.route
  const ix = ix_(db, now)
  const pos = useMemo(() => (geo ? vehiclePositions(db, now).get(v.id) : undefined), [db, now, geo, v.id])
  const wh = WAREHOUSE_BY_CODE.get(rl?.route.warehouse ?? v.home)!
  const family: Family = !rl ? "neutral" : rl.status === "completed" ? "success" : !rl.departed ? "planned" : live.status === "delayed" ? "warning" : "info"
  const color = HEX[family]
  const map = useMemo(() => {
    const lines: MapLine[] = []
    const points: MapPoint[] = [{ id: "wh", lngLat: wh.lngLat, kind: "warehouse", label: wh.short }]
    if (geo && rl) {
      const legs = routeLegs(db, rl.route)
      const all = legs.flatMap((l) => l.pts)
      const split = rl.status === "completed" ? { done: all, ahead: [] } : !rl.departed ? { done: [], ahead: all } : splitRoute(legs, pos?.leg ?? 0, pos?.at ?? null)
      lines.push({ id: "done", coords: split.done, color, width: 4 }, { id: "ahead", coords: split.ahead, color, dashed: true, width: 3.5 })
      rl.stops.forEach((s) => points.push({ id: `s${s.index}`, lngLat: SITE_BY_ID.get(s.site)!.lngLat, kind: s.state === "done" ? "done" : s.state === "failed" ? "failed" : s.state === "next" || s.state === "serving" ? "next" : "stop", label: String(s.index + 1) }))
    }
    return { lines, points }
  }, [geo, rl, db, pos, color, wh])
  const vehicle = pos ? { id: v.id, type: v.type, lngLat: pos.lngLat, heading: pos.heading, color } : null
  const next = rl?.next
  const nextSite = next ? SITE_BY_ID.get(next.site) : undefined

  return (
    <Card
      title="Live position & today's route"
      description={rl ? `${rl.route.id} · ${rl.done} of ${rl.total} stops done` : "No route today"}
      flush
      actions={
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/live-map?v=${v.id}`}>
            <Radar /> Live map
          </Link>
        </Button>
      }
    >
      {geo ? (
        <RouteMap className="h-[320px] border-y sm:h-[360px]" lines={map.lines} points={map.points} vehicle={vehicle} label={rl ? `${v.id} on ${rl.route.id}` : `${v.id} parked at ${wh.name}`} padding={56} />
      ) : (
        <Shimmer className="h-[320px] rounded-none border-y sm:h-[360px]" />
      )}
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        <Strip icon={Gauge} label="Speed" value={pos?.moving ? f.speed(pos.speedKmh) : "Stopped"} />
        <Strip icon={Navigation2} label="On" value={pos?.moving && pos.road ? pos.road : rl && !rl.departed ? `Departs ${f.time(rl.route.departAt)}` : pos?.moving ? "Local streets" : live.status === "idle" && !rl ? `At ${wh.short}` : "—"} />
        <Strip icon={Timer} label="Delay" value={rl && rl.departed && rl.status === "dispatched" ? (rl.delayMin >= 1 ? `+${f.duration(rl.delayMin)}` : "On plan") : "—"} tone={rl && rl.delayMin >= 15 ? "warning" : undefined} />
        <Strip icon={RouteIcon} label="Finish" value={rl ? (rl.status === "completed" ? `Done ${f.time(rl.stops[rl.stops.length - 1]?.leaveAt ?? rl.route.endAt)}` : f.time(rl.endEta)) : "—"} />
      </div>
      {next && nextSite && rl?.status === "dispatched" && (
        <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-[var(--card-p)] py-3 text-[13px]", next.atRisk && "bg-critical-bg")}>
          <span className="micro text-faint-foreground">
            Next stop · {next.index + 1} of {rl.total}
          </span>
          <span className="min-w-0 flex-1 truncate">
            <span className="font-medium">{ix.client.get(ix.order.get(next.order)?.client ?? "")?.name ?? nextSite.area}</span>
            <span className="text-muted-foreground"> · {nextSite.street}, {nextSite.area}</span>
          </span>
          <span className="num">
            ETA <span className={cn("font-semibold", next.atRisk && "text-critical-fg")}>{f.time(next.arriveAt)}</span>
            <span className="text-muted-foreground"> · window {f.window(next.windowFrom, next.windowTo)}</span>
          </span>
        </div>
      )}
    </Card>
  )
}

function Strip({ icon: Icon, label, value, tone }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone?: "warning" }) {
  return (
    <div className="min-w-0 bg-surface px-[var(--card-p)] py-3">
      <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className={cn("num mt-0.5 truncate text-[14px] font-semibold", tone === "warning" && "text-warning-fg")} title={value}>
        {value}
      </p>
    </div>
  )
}

function StopsCard({ v }: { v: Vehicle }) {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const live = vehicleLive(db, v, now)
  const rl = live.route
  const ix = ix_(db, now)
  if (!rl)
    return (
      <Card title="Today's stops">
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <RouteIcon className="size-5 text-faint-foreground" />
          <p className="font-medium">No route today</p>
          <p className="max-w-[46ch] text-[13px] text-muted-foreground">{live.status === "idle" ? "The vehicle is free. Plan a route in the planner to put it to work." : live.reason + "."}</p>
        </div>
      </Card>
    )
  return (
    <Card title="Today's stops" description={`${rl.done} of ${rl.total} done${rl.atRisk ? ` · ${rl.atRisk} at risk` : ""}`} actions={<EntityLink type="route" id={rl.route.id} className="text-[13px]" />}>
      <ol className="relative">
        {rl.stops.map((s, i) => (
          <StopRow key={i} s={s} last={i === rl.stops.length - 1} client={ix.client.get(ix.order.get(s.order)?.client ?? "")} f={f} />
        ))}
      </ol>
    </Card>
  )
}

function StopRow({ s, last, client, f }: { s: RouteLive["stops"][number]; last: boolean; client: { id: string; name: string } | undefined; f: ReturnType<typeof useFormat> }) {
  const site = SITE_BY_ID.get(s.site)!
  const Icon = s.state === "done" ? Check : s.state === "failed" ? X : s.atRisk ? CircleAlert : s.state === "next" || s.state === "serving" ? CircleDot : Circle
  const visited = s.state === "done" || s.state === "failed"
  return (
    <li className="relative flex gap-3 pb-3 last:pb-0">
      {!last && <span aria-hidden className={cn("absolute start-[11px] top-7 bottom-0 w-0", visited ? "border-s-2 border-success-line/50" : "border-s-2 border-dashed border-border-strong")} />}
      <span
        className={cn(
          "relative z-[1] mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
          s.state === "done" ? "bg-success-line text-white" : s.state === "failed" ? "bg-critical-line text-white" : s.atRisk ? "bg-warning-line text-[oklch(0.25_0.06_60)]" : s.state === "next" || s.state === "serving" ? "bg-signal text-on-signal" : "border bg-surface text-muted-foreground",
        )}
        aria-label={s.state === "done" ? "Delivered" : s.state === "failed" ? "Failed attempt" : s.state === "serving" ? "On site" : s.state === "next" ? "Next stop" : "Pending"}
      >
        {s.state === "pending" && !s.atRisk ? <span className="num text-[10.5px] font-semibold">{s.index + 1}</span> : <Icon className="size-3.5" strokeWidth={2.6} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className={cn("min-w-0 truncate text-[13px] font-medium", s.state === "done" && "text-muted-foreground")}>
            {client ? <EntityLink type="client" id={client.id} className="font-medium text-foreground">{client.name}</EntityLink> : site.area}
          </p>
          <span className={cn("num shrink-0 text-[12.5px]", s.atRisk && "font-semibold text-critical-fg", s.late && "text-warning-fg")}>
            {visited ? `${s.state === "failed" ? "Failed" : "Done"} ${f.time(s.leaveAt)}` : s.state === "serving" ? "On site" : `ETA ${f.time(s.arriveAt)}`}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
          <span className="truncate">
            {site.street}, {site.area}
          </span>
          <span className="flex items-center gap-2">
            <EntityLink type="shipment" id={s.shipment} className="text-[12px]" preview={false} />
            <span className="num">{f.window(s.windowFrom, s.windowTo)}</span>
          </span>
        </div>
        {s.atRisk && <StatusBadge vocab="vehicle" status="delayed" label={`At risk · ${f.duration(Math.max(1, s.slackMin))} past window`} live={false} className="mt-1" />}
        {s.late && visited && s.state === "done" && <p className="mt-0.5 text-[12px] text-warning-fg">Delivered {f.duration(Math.max(1, Math.round((s.leaveAt - s.windowTo) / MINUTE)))} after the window</p>}
      </div>
    </li>
  )
}

// ── Charts ─────────────────────────────────────────────────────────────────────────────────────────────────
function UtilisationCard({ v, minute }: { v: Vehicle; minute: number }) {
  const db = useDb()
  const f = useFormat()
  const u = useMemo(() => vehicleUtilisation(db, minute, v, 30), [db, minute, v])
  const shop = u.days.reduce((a, d) => a + d.workshop, 0)
  return (
    <Card
      title="Utilisation"
      description="Hours on route, in the workshop and idle per day · last 30 days"
      actions={
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="num rounded-full bg-info-bg px-2 py-0.5 text-[12.5px] font-semibold text-info-fg">
              {f.percent0(u.share)}
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">Days with a dispatched route ÷ days in service, last 30 days. Bars show hours against a {OPERATING_HOURS} h operating day (06:00–18:00).</TooltipContent>
        </Tooltip>
      }
    >
      <div className="h-[220px]">
        <UtilisationChart data={u.days} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Legend
          items={[
            { color: "var(--info-line)", label: "On route" },
            { color: "var(--warning-line)", label: "Workshop" },
            { color: "var(--neutral-line)", label: "Idle", muted: true },
          ]}
        />
        <span className="num min-w-0 text-[12px] text-muted-foreground">
          {u.usedDays} of {u.serviceDays} days on the road · {f.duration(u.routeHours * 60)} on route{shop > 0 ? ` · ${f.duration(shop * 60)} in the workshop` : ""}
        </span>
      </div>
    </Card>
  )
}

function EnergyCard({ v, minute }: { v: Vehicle; minute: number }) {
  const db = useDb()
  const f = useFormat()
  const du = useSettings((s) => s.distanceUnit)
  const e = useMemo(() => vehicleEnergy(db, minute, v, 30), [db, minute, v])
  const dist = f.distanceValue(e.meters)
  const per100 = dist > 0 ? (e.total / dist) * 100 : 0
  const title = v.fuel === "Electric" ? "Energy use" : v.fuel === "CNG" ? "Gas use" : "Fuel use"
  return (
    <Card title={title} description={`${FUEL_LABEL[v.fuel]} per day from distance driven · last 30 days`}>
      <div className="mb-3 grid grid-cols-3 gap-3">
        <Mini label="Total" value={`${f.number(Math.round(e.total))} ${e.unit}`} />
        <Mini label="Distance" value={f.distance(e.meters, 0)} />
        <Mini label="Average" value={per100 ? `${f.number1(per100)} ${e.unit}/100 ${du}` : "—"} />
      </div>
      <div className="h-[200px]">
        {e.meters > 0 ? (
          <EnergyChart data={e.days} unit={e.unit} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed text-center text-[13px] text-muted-foreground">
            <FuelIcon className="size-5 text-faint-foreground" />
            No distance driven in the last 30 days.
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Legend
          items={[
            { color: "var(--info-line)", label: `${e.unit} per day`, muted: true },
            { color: "var(--signal-ink)", label: `${e.unit}/100 ${du}` },
            { color: "var(--foreground)", label: "30-day average", dashed: true },
          ]}
        />
        <span className="text-[12px] text-faint-foreground">Estimated from route distance and the vehicle&apos;s rated use</span>
      </div>
    </Card>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-[10px] bg-surface-sunken px-3 py-2">
      <p className="text-[11.5px] text-muted-foreground">{label}</p>
      <p className="num truncate text-[14px] font-semibold" title={value}>
        {value}
      </p>
    </div>
  )
}

function TemperatureCard({ v }: { v: Vehicle }) {
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const log = vehicleTemps(db, v, now)
  if (!log) return null
  const out = log.current > log.range[1] || log.current < log.range[0]
  return (
    <Card
      title="Cargo temperature"
      description={`Today · logged every 5 min · allowed ${f.temp(log.range[0])} to ${f.temp(log.range[1])}`}
      className={cn(out && "border-critical-line/35")}
      actions={
        <span className={cn("num inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[13px] font-semibold", out ? "bg-critical-bg text-critical-fg" : "bg-success-bg text-success-fg")}>
          <Thermometer className="size-3.5" /> {f.temp(log.current)}
        </span>
      }
    >
      <div className="mb-3 grid grid-cols-3 gap-3">
        <Mini label="Lowest" value={f.temp(log.min)} />
        <Mini label="Highest" value={f.temp(log.max)} />
        <Mini label="Out of range" value={log.minutesOut ? f.duration(log.minutesOut) : "None"} />
      </div>
      <div className="h-[220px]">
        <TemperatureChart log={log} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Legend
          items={[
            { color: "var(--info-line)", label: "Reading" },
            { color: "var(--success-line)", label: "Allowed range", muted: true },
            { color: "var(--critical-line)", label: "Excursion" },
          ]}
        />
        <span className="text-[12px] text-muted-foreground">
          {log.excursions.length ? `${log.excursions.length} excursion${log.excursions.length === 1 ? "" : "s"} today · peak ${f.temp(log.excursions.reduce((a, x) => (Math.abs(x.peak) > Math.abs(a) ? x.peak : a), log.excursions[0].peak))}` : "No excursions today"}
        </span>
      </div>
    </Card>
  )
}

// ── Maintenance, history, driver ───────────────────────────────────────────────────────────────────────────
const KIND_LABEL: Record<MaintenanceRecord["kind"], string> = { service: "Service", repair: "Repair", tires: "Tires", inspection: "Inspection" }

function MaintenanceCard({ v, now, onSchedule, canWrite }: { v: Vehicle; now: number; onSchedule: () => void; canWrite: boolean }) {
  const db = useDb()
  const f = useFormat()
  const [all, setAll] = useState(false)
  const plan = vehicleMaintenance(db, v, now)
  const items: TimelineItem[] = []
  if (plan.next.estimated && !v.outOfService)
    items.push({
      id: "due",
      at: plan.next.at,
      title: `${plan.next.overdue ? "Service overdue" : "Service due"} · ${f.day(plan.next.at, now)}`,
      detail: `${plan.next.overdue ? "Past" : "By"} the ${v.type === "bike" ? 60 : 90}-day interval${plan.lastService ? ` since ${f.date(plan.lastService.endAt)}` : ""}. Not booked yet.`,
      family: plan.next.overdue ? "critical" : "planned",
      icon: CalendarClock,
    })
  const past = all ? plan.past : plan.past.slice(0, 5)
  for (const m of [...plan.upcoming.slice().reverse(), ...(plan.active ? [plan.active] : []), ...past]) {
    const future = m.startAt > now
    const active = m === plan.active
    items.push({
      id: m.id,
      at: future ? m.startAt : active ? m.startAt : m.endAt,
      title: (
        <span>
          {m.title}
          {future ? ` · ${f.day(m.startAt, now)}` : ""}
          {active && <span className="ms-2 inline-flex rounded-full bg-warning-bg px-1.5 text-[11.5px] font-medium text-warning-fg">In progress</span>}
        </span>
      ),
      detail: (
        <span>
          {KIND_LABEL[m.kind]} · {m.vendor} · {future || active ? f.window(m.startAt, m.endAt) : f.duration((m.endAt - m.startAt) / MINUTE)}
          {m.cost > 0 && <> · <span className="num">{f.money0(m.cost)}</span></>}
          {!future && <> · <span className="num">{f.distance(m.odometerKm * 1000, 0)}</span></>}
          {active && <> · back {f.when(m.endAt, now)}</>}
        </span>
      ),
      family: active ? "warning" : future ? "planned" : m.kind === "repair" ? "warning" : "success",
      icon: Wrench,
      future,
    })
  }
  const spend = plan.past.filter((m) => m.endAt > now - 365 * DAY).reduce((a, m) => a + m.cost, 0)
  return (
    <Card
      id="maintenance"
      title="Maintenance"
      description={`${plan.upcoming.length} booked · ${f.money0(spend)} spent in the last 12 months`}
      actions={
        <Button size="sm" variant="outline" onClick={onSchedule} disabled={!canWrite || !!v.outOfService}>
          <Wrench /> Schedule
        </Button>
      }
    >
      <Timeline items={items} empty="No maintenance on record yet." />
      {plan.past.length > 5 && (
        <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setAll(!all)}>
          <History /> {all ? "Show fewer" : `Show all ${plan.past.length} past records`}
        </Button>
      )}
    </Card>
  )
}

function HistoryCard({ v, minute }: { v: Vehicle; minute: number }) {
  const db = useDb()
  const f = useFormat()
  const rows = useMemo(() => trips(db, minute, "vehicle", v.id, 14), [db, minute, v.id])
  return (
    <Card title="Assignment history" description="The last 14 routes on this vehicle" flush>
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 pb-8 pt-2 text-center">
          <History className="size-5 text-faint-foreground" />
          <p className="font-medium">No routes yet</p>
          <p className="max-w-[44ch] text-[13px] text-muted-foreground">Routes planned on this vehicle appear here with driver, stops and on-time performance.</p>
        </div>
      ) : (
        <TripTable rows={rows} who="driver" now={minute} f={f} />
      )}
    </Card>
  )
}

/** Route history table shared by vehicle and driver pages. */
export function TripTable({ rows, who, now, f }: { rows: TripRow[]; who: "driver" | "vehicle"; now: number; f: ReturnType<typeof useFormat> }) {
  const db = useDb()
  const ix = ix_(db, now)
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-[13px]">
        <thead>
          <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
            <th className="px-[var(--card-p)] py-2 text-start font-medium">Date</th>
            <th className="px-3 py-2 text-start font-medium">Route</th>
            <th className="px-3 py-2 text-start font-medium">{who === "driver" ? "Driver" : "Vehicle"}</th>
            <th className="px-3 py-2 text-end font-medium">Stops</th>
            <th className="px-3 py-2 text-end font-medium">On-time</th>
            <th className="px-3 py-2 text-end font-medium">Distance</th>
            <th className="px-[var(--card-p)] py-2 text-end font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const d = ix.driver.get(t.route.driver)
            return (
              <tr key={t.route.id} className="border-b last:border-0 hover:bg-accent/60" style={{ height: "calc(var(--row-h) - 6px)" }}>
                <td className="px-[var(--card-p)] whitespace-nowrap">
                  <span className="num">{f.day(t.route.date, now).replace(/, \d{4}$/, "")}</span>
                  <span className="num block text-[11.5px] text-faint-foreground">{f.window(t.route.departAt, t.route.endAt)}</span>
                </td>
                <td className="px-3">
                  <EntityLink type="route" id={t.route.id} />
                </td>
                <td className="max-w-44 truncate px-3">
                  {who === "driver" ? (
                    d ? (
                      <EntityLink type="driver" id={d.id} className="font-normal text-foreground">
                        {d.name}
                      </EntityLink>
                    ) : (
                      "—"
                    )
                  ) : (
                    <EntityLink type="vehicle" id={t.route.vehicle} />
                  )}
                </td>
                <td className="num px-3 text-end">
                  {t.delivered + t.failed}/{t.total}
                  {t.failed > 0 && <span className="block text-[11.5px] text-critical-fg">{t.failed} failed</span>}
                </td>
                <td className={cn("num px-3 text-end", t.onTime !== null && t.onTime < 0.9 && "text-warning-fg")}>{t.onTime === null ? "—" : f.percent0(t.onTime)}</td>
                <td className="num px-3 text-end">{f.distance(t.meters, 0)}</td>
                <td className="px-[var(--card-p)] text-end">
                  <StatusBadge vocab="route" status={t.rl.status} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function DriverCard({ v }: { v: Vehicle }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const live = vehicleLive(db, v, now)
  const d = live.driver
  if (!d) return null
  const h = driverHours(db, d, now)
  return (
    <Card title="Driver today">
      <div className="flex items-center gap-3">
        <UserAvatar name={d.name} hue={d.hue} size={40} />
        <div className="min-w-0 flex-1">
          <EntityLink type="driver" id={d.id} className="block truncate text-[14px] font-semibold text-foreground">
            {d.name}
          </EntityLink>
          <p className="num truncate text-[12px] text-muted-foreground">
            {f.duration(h.today * 60)} today · {d.phone}
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon-sm" aria-label={`Call ${d.name}`} onClick={() => toast(`Calling ${d.name}…`, { description: `${d.phone} (demo — no call is placed)` })}>
              <PhoneCall />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Call</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon-sm" aria-label={`Message ${d.name}`} asChild>
              <Link href={`/drivers/${d.id}?tab=messages`}>
                <MessageSquare />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Message</TooltipContent>
        </Tooltip>
      </div>
    </Card>
  )
}

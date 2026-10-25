"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Check, Crosshair, Gauge, MessageSquare, Navigation2, Package, PhoneCall, Route as RouteIcon, Send, Shuffle, Thermometer, X, CircleAlert, CircleDot, Circle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { EntityLink } from "@/components/system/entity"
import { Meter } from "@/components/system/charts"
import { UserAvatar } from "@/components/shell/user-menu"
import type { DB } from "@/lib/data/db-types"
import { DOC_LABEL, docsState, driverHours, ix_, vehicleLive } from "@/lib/data/selectors/ops"
import { VEHICLE_STATUS, DOC_STATUS } from "@/lib/domain/status"
import { docStatus } from "@/lib/domain/thresholds"
import { useFormat } from "@/lib/format"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import type { VehiclePos } from "@/lib/map/position"
import { notifyCustomers, resequence } from "@/lib/api"
import { distance } from "@/lib/geo/geo"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { MINUTE } from "@/lib/data/time"

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]

export function Inspector({ db, id, now, pos, follow, setFollow, onClose, replay }: { db: DB; id: string; now: number; pos: VehiclePos | undefined; follow: boolean; setFollow: (v: boolean) => void; onClose: () => void; replay: boolean }) {
  const f = useFormat()
  const ix = ix_(db, now)
  const v = ix.vehicle.get(id)
  const live = v ? vehicleLive(db, v, now) : null
  const rl = live?.route ?? null
  const driver = live?.driver ?? null
  const temp = v ? ix.tempByVehicle.get(v.id) : undefined
  const docs = v ? docsState(v.docs, now) : null
  const load = useMemo(() => {
    if (!rl) return { kg: 0, pkgs: 0 }
    let kg = 0
    let pkgs = 0
    for (const s of rl.stops) {
      if (s.state === "done" || s.state === "failed") continue
      const o = ix.order.get(s.order)
      if (!o) continue
      kg += o.packages.reduce((a, p) => a + p.weightKg, 0)
      pkgs += o.packages.reduce((a, p) => a + p.count, 0)
    }
    return { kg, pkgs }
  }, [rl, ix])
  if (!v || !live) return null
  const def = VEHICLE_STATUS[live.status]
  const remainingKm = rl && pos?.legs ? pos.legs.slice(pos.leg).reduce((a, l, i) => a + (i === 0 && pos.at ? l.d[l.d.length - 1] - l.d[pos.at.i] : l.d[l.d.length - 1]), 0) : 0
  const band = Math.max(3, Math.round(remainingKm / 1000 / 2.2))
  const hours = driver ? driverHours(db, driver, now) : null

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-start gap-3 border-b p-4">
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-[12px] border bg-surface-sunken")}>
          <VehicleGlyph type={v.type} className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link href={`/fleet/${v.id}`} className="num text-[17px] font-semibold hover:underline">
              {v.id}
            </Link>
            <StatusBadge vocab="vehicle" status={live.status} />
          </div>
          <p className="truncate text-[12.5px] text-muted-foreground">
            {v.model} · <span className="num">{v.plate}</span>
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close inspector">
          <X />
        </Button>
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {/* Live strip */}
        <div className="grid grid-cols-3 gap-2">
          <Stat icon={Gauge} label="Speed" value={pos?.moving ? f.speed(pos.speedKmh) : "Stopped"} />
          <Stat icon={Navigation2} label="Heading" value={pos?.moving ? `${COMPASS[Math.round(pos.heading / 45) % 8]} ${Math.round(pos.heading)}°` : "—"} rotate={pos?.moving ? pos.heading : undefined} />
          <Stat icon={RouteIcon} label="Left" value={rl && rl.status === "dispatched" ? f.distance(remainingKm) : "—"} />
        </div>
        {pos?.road && pos.moving && (
          <p className="flex items-center gap-2 rounded-[10px] bg-surface-sunken px-3 py-2 text-[12.5px]">
            <span className="micro text-faint-foreground">On</span>
            <span className="truncate font-medium">{pos.road.replace(/^I-(\d+)/, "I-$1")}</span>
            {rl && rl.delayMin >= 5 && <span className="num ms-auto shrink-0 rounded-full bg-warning-bg px-1.5 text-[11px] font-semibold text-warning-fg">+{rl.delayMin} min</span>}
          </p>
        )}
        {live.status !== "on_route" && live.status !== "delayed" && <p className="text-[13px] text-muted-foreground">{live.reason}</p>}

        {/* Next stop */}
        {rl?.next && rl.status === "dispatched" && (
          <section className={cn("rounded-[12px] border p-3", rl.next.atRisk ? "border-critical-line/35 bg-critical-bg" : "bg-surface")}>
            <p className="micro text-faint-foreground">Next stop · {rl.next.index + 1} of {rl.total}</p>
            <p className="mt-1 text-[14px] font-semibold">{ix.client.get(ix.order.get(rl.next.order)?.client ?? "")?.name}</p>
            <p className="text-[12.5px] text-muted-foreground">
              {SITE_BY_ID.get(rl.next.site)?.street}, {SITE_BY_ID.get(rl.next.site)?.area}
            </p>
            <div className="mt-2.5 flex items-end justify-between gap-3">
              <div>
                <p className="num text-[22px] leading-7 font-semibold">{f.time(rl.next.arriveAt)}</p>
                <p className="num text-[11.5px] text-muted-foreground">
                  ±{band} min · {f.eta(rl.next.arriveAt, now)}
                </p>
              </div>
              <div className="text-end text-[12px]">
                <p className="text-muted-foreground">Promised</p>
                <p className={cn("num font-medium", rl.next.atRisk && "text-critical-fg")}>{f.window(rl.next.windowFrom, rl.next.windowTo)}</p>
              </div>
            </div>
            {/* ETA confidence band against the window */}
            <EtaBand eta={rl.next.arriveAt} band={band} from={rl.next.windowFrom} to={rl.next.windowTo} />
          </section>
        )}

        {/* Stops */}
        {rl && rl.total > 0 && (
          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold">Stops</h3>
              <EntityLink type="route" id={rl.route.id} className="text-[12px]" />
            </div>
            <ol className="relative space-y-0.5">
              {rl.stops.map((s, i) => {
                const site = SITE_BY_ID.get(s.site)!
                const o = ix.order.get(s.order)
                const Icon = s.state === "done" ? Check : s.state === "failed" ? X : s.atRisk ? CircleAlert : s.state === "next" || s.state === "serving" ? CircleDot : Circle
                return (
                  <li key={i} className="relative flex gap-2.5 rounded-[8px] px-1.5 py-1.5 hover:bg-accent">
                    {i < rl.stops.length - 1 && <span aria-hidden className={cn("absolute start-[17px] top-7 bottom-[-6px] w-px", s.state === "done" || s.state === "failed" ? "bg-success-line/60" : "border-s border-dashed border-border-strong")} />}
                    <span
                      className={cn(
                        "relative z-[1] mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                        s.state === "done" ? "bg-success-line text-white" : s.state === "failed" ? "bg-critical-line text-white" : s.atRisk ? "bg-warning-line text-[oklch(0.25_0.06_60)]" : s.state === "next" || s.state === "serving" ? "bg-signal text-on-signal" : "border bg-surface text-muted-foreground",
                      )}
                    >
                      <Icon className="size-3" strokeWidth={2.6} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[12.5px] font-medium", s.state === "done" && "text-muted-foreground")}>{ix.client.get(o?.client ?? "")?.name ?? site.area}</span>
                        <span className={cn("num shrink-0 text-[12px]", s.atRisk && "font-semibold text-critical-fg", s.late && "text-warning-fg")}>{s.state === "done" || s.state === "failed" ? f.time(s.leaveAt) : f.time(s.arriveAt)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                        <span className="truncate">{site.area}</span>
                        <span className="num shrink-0">{f.window(s.windowFrom, s.windowTo)}</span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {/* Cargo */}
        {rl && rl.status === "dispatched" && (
          <section className="rounded-[12px] border p-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="flex items-center gap-1.5 font-semibold">
                <Package className="size-4 text-muted-foreground" /> Cargo
              </span>
              <span className="num text-muted-foreground">
                {load.pkgs} pkgs · {f.weight(load.kg)}
              </span>
            </div>
            <Meter value={load.kg} max={v.capacityKg} className="mt-2" label="Load against capacity" />
            <p className="num mt-1 text-[11.5px] text-muted-foreground">
              {f.percent0(load.kg / v.capacityKg)} of {f.weight(v.capacityKg)} capacity
            </p>
          </section>
        )}

        {temp && v.tempRange && <TempChart readings={temp.readings} start={temp.start} now={now} range={v.tempRange} />}

        {/* Driver */}
        {driver && (
          <section className="flex items-center gap-3 rounded-[12px] border p-3">
            <UserAvatar name={driver.name} hue={driver.hue} size={36} />
            <div className="min-w-0 flex-1">
              <Link href={`/drivers/${driver.id}`} className="block truncate text-[13px] font-semibold hover:underline">
                {driver.name}
              </Link>
              <p className="num text-[11.5px] text-muted-foreground">
                {hours ? `${hours.today.toFixed(1)} h today · ${hours.week.toFixed(0)} h this week` : driver.phone}
              </p>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon-sm" aria-label={`Call ${driver.name}`} onClick={() => toast(`Calling ${driver.name}…`, { description: `${driver.phone} (demo — no call is placed)` })}>
                  <PhoneCall />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Call</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon-sm" aria-label={`Message ${driver.name}`} asChild>
                  <Link href={`/drivers/${driver.id}?tab=messages`}>
                    <MessageSquare />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Message</TooltipContent>
            </Tooltip>
          </section>
        )}

        {/* Compliance */}
        {docs && (
          <section className="flex flex-wrap gap-1.5">
            {v.docs.map((d) => (
              <StatusBadge key={d.id} vocab="doc" status={docStatus(d.expiresAt, now)} label={`${DOC_LABEL[d.kind]}${docStatus(d.expiresAt, now) !== "valid" ? ` · ${f.relative(d.expiresAt, now)}` : ""}`} />
            ))}
          </section>
        )}
      </div>
      {!replay && (
        <footer className="grid grid-cols-2 gap-2 border-t p-3">
          <Button variant={follow ? "default" : "outline"} size="sm" onClick={() => setFollow(!follow)}>
            <Crosshair /> {follow ? "Following" : "Follow"}
          </Button>
          {rl && rl.status === "dispatched" && rl.delayMin >= 5 ? (
            <Button variant="outline" size="sm" onClick={() => notifyCustomers(v.id, rl.total - rl.done)}>
              <Send /> Notify delay
            </Button>
          ) : (
            <Button variant="outline" size="sm" asChild>
              <Link href={rl ? `/routes/${rl.route.id}` : `/fleet/${v.id}`}>
                <RouteIcon /> {rl ? "Open route" : "Open vehicle"}
              </Link>
            </Button>
          )}
          {rl && rl.status === "dispatched" && rl.total - rl.done > 2 && (
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => {
                // Nearest-neighbour from where the vehicle is, over the stops not yet done.
                const doneIdx = rl.stops.filter((s) => s.state === "done" || s.state === "failed").map((s) => s.index)
                const left = rl.stops.filter((s) => !doneIdx.includes(s.index)).map((s) => s.index)
                let at = pos?.lngLat ?? WAREHOUSE_BY_CODE.get(rl.route.warehouse)!.lngLat
                const order = [...doneIdx]
                while (left.length) {
                  left.sort((a, b) => distance(at, SITE_BY_ID.get(rl.route.stops[a].site)!.lngLat) - distance(at, SITE_BY_ID.get(rl.route.stops[b].site)!.lngLat))
                  const n = left.shift()!
                  order.push(n)
                  at = SITE_BY_ID.get(rl.route.stops[n].site)!.lngLat
                }
                if (order.every((x, i) => x === i)) toast.info("The remaining stops are already in the best order.")
                else resequence(rl.route, order)
              }}
            >
              <Shuffle /> Re-sequence remaining stops
            </Button>
          )}
          {rl?.next && (
            <Button variant="ghost" size="sm" className="col-span-2" asChild>
              <Link href={`/shipments/${rl.next.shipment}`}>Open next shipment · {rl.next.shipment}</Link>
            </Button>
          )}
        </footer>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value, rotate }: { icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; label: string; value: string; rotate?: number }) {
  return (
    <div className="rounded-[10px] border bg-surface p-2.5">
      <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <Icon className="size-3.5" style={rotate !== undefined ? { transform: `rotate(${rotate}deg)` } : undefined} /> {label}
      </p>
      <p className="num mt-0.5 truncate text-[13.5px] font-semibold">{value}</p>
    </div>
  )
}

function EtaBand({ eta, band, from, to }: { eta: number; band: number; from: number; to: number }) {
  const lo = Math.min(from, eta - band * MINUTE) - 15 * MINUTE
  const hi = Math.max(to, eta + band * MINUTE) + 15 * MINUTE
  const p = (t: number) => `${((t - lo) / (hi - lo)) * 100}%`
  const late = eta > to
  return (
    <div className="relative mt-3 h-5" role="img" aria-label={`Arrival window against the promised window${late ? ", running late" : ""}`}>
      <div className="absolute inset-x-0 top-2 h-1 rounded-full bg-surface-sunken" />
      <div className="absolute top-1.5 h-2 rounded-full bg-success-line/40" style={{ insetInlineStart: p(from), width: `calc(${p(to)} - ${p(from)})` }} />
      <div className={cn("absolute top-1 h-3 rounded-full", late ? "bg-critical-line/50" : "bg-info-line/50")} style={{ insetInlineStart: p(eta - band * MINUTE), width: `calc(${p(eta + band * MINUTE)} - ${p(eta - band * MINUTE)})` }} />
      <div className={cn("absolute top-0 h-5 w-0.5 rounded-full", late ? "bg-critical-line" : "bg-foreground")} style={{ insetInlineStart: p(eta) }} />
    </div>
  )
}

function TempChart({ readings, start, now, range }: { readings: number[]; start: number; now: number; range: [number, number] }) {
  const f = useFormat()
  const n = Math.max(2, Math.min(readings.length, Math.floor((now - start) / (5 * MINUTE)) + 1))
  const data = readings.slice(Math.max(0, n - 36), n)
  const cur = data[data.length - 1]
  const lo = Math.min(range[0] - 1, ...data)
  const hi = Math.max(range[1] + 1.5, ...data)
  const W = 300
  const H = 70
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * W
  const out = cur > range[1] || cur < range[0]
  return (
    <section className={cn("rounded-[12px] border p-3", out && "border-critical-line/35")}>
      <div className="flex items-center justify-between text-[13px]">
        <span className="flex items-center gap-1.5 font-semibold">
          <Thermometer className="size-4 text-muted-foreground" /> Cargo temperature
        </span>
        <span className={cn("num font-semibold", out ? "text-critical-fg" : "text-success-fg")}>{f.temp(cur)}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-[70px] w-full" preserveAspectRatio="none" role="img" aria-label={`Temperature over the last 3 hours, now ${cur} °C, range ${range[0]} to ${range[1]} °C`}>
        <rect x={0} y={y(range[1])} width={W} height={y(range[0]) - y(range[1])} fill="var(--success-line)" opacity={0.12} />
        <line x1={0} x2={W} y1={y(range[1])} y2={y(range[1])} stroke="var(--success-line)" strokeDasharray="3 3" opacity={0.7} vectorEffect="non-scaling-stroke" />
        <path d={data.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("")} fill="none" stroke={out ? "var(--critical-line)" : "var(--info-line)"} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <p className="mt-1 text-[11.5px] text-muted-foreground">
        Range {range[0]}–{range[1]} °C · last 3 hours · {DOC_STATUS.valid ? "logged every 5 min" : ""}
      </p>
    </section>
  )
}

export { FAMILY_CLASS }

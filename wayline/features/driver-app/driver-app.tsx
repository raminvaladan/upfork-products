"use client"

import Link from "next/link"
import { useMemo, useState, useSyncExternalStore } from "react"
import { useQueryState } from "nuqs"
import {
  ArrowUpRight,
  BatteryFull,
  Check,
  ChevronDown,
  CircleAlert,
  Coffee,
  Flag,
  MapPin,
  Navigation,
  Package,
  PhoneCall,
  Radar,
  ShieldAlert,
  SignalHigh,
  Timer,
  TriangleAlert,
  WifiOff,
  Wifi,
  X,
  PackageCheck,
  CircleDot,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge } from "@/components/system/status-badge"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { UserAvatar } from "@/components/shell/user-menu"
import { Wordmark } from "@/components/brand/logo"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { driverLive, ix_, routeLive, type StopLive } from "@/lib/data/selectors/ops"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { logArrival, logBreak } from "@/lib/api-fleet"
import { MINUTE, localMinutes } from "@/lib/data/time"
import type { Driver } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { DeliverSheet, FailSheet } from "./sheets"

const DEFAULT_DRIVER = "DRV-001"

function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb)
      window.addEventListener("offline", cb)
      return () => {
        window.removeEventListener("online", cb)
        window.removeEventListener("offline", cb)
      }
    },
    () => navigator.onLine,
    () => true,
  )
}

/** The driver companion app: today's route as a stop list with arrive / deliver / fail flows. Phone frame on desktop. */
export function DriverApp() {
  const db = useDb()
  const now = useNow(5_000)
  const [param, setParam] = useQueryState("d", { defaultValue: DEFAULT_DRIVER, history: "replace" })
  const ix = ix_(db, now)
  const driver = ix.driver.get(param.toUpperCase()) ?? ix.driver.get(DEFAULT_DRIVER) ?? db.drivers[0]

  // Drivers on duty with a route today (the switcher), Ethan first.
  const onDuty = useMemo(
    () =>
      db.drivers
        .filter((d) => ix.todayRouteByDriver.has(d.id))
        .map((d) => ({ d, l: driverLive(db, d, now) }))
        .filter((x) => x.l.status === "on_duty" || x.l.status === "on_break" || x.d.id === DEFAULT_DRIVER)
        .sort((a, b) => (a.d.id === DEFAULT_DRIVER ? -1 : b.d.id === DEFAULT_DRIVER ? 1 : a.d.name.localeCompare(b.d.name))),
    [db, now, ix],
  )
  const first = driver.name.split(" ")[0]
  const pick = (id: string) => setParam(id === DEFAULT_DRIVER ? null : id)

  const switcher = (compact: boolean) => (
    <Select value={driver.id} onValueChange={pick}>
      <SelectTrigger aria-label="Show the app for driver" className={cn("w-full", compact ? "h-9 rounded-full border-transparent bg-surface-sunken text-[13px]" : "h-11 bg-surface")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(onDuty.some((x) => x.d.id === driver.id) ? onDuty : [{ d: driver, l: driverLive(db, driver, now) }, ...onDuty]).map(({ d, l }) => (
          <SelectItem key={d.id} value={d.id}>
            <span className="flex items-center gap-2">
              <UserAvatar name={d.name} hue={d.hue} size={20} />
              <span>{d.name}</span>
              <span className="num text-[12px] text-muted-foreground">{ix.todayRouteByDriver.get(d.id)?.vehicle ?? l.reason}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  return (
    <div className="relative md:flex md:min-h-dvh md:items-center md:justify-center md:gap-14 md:p-8 md:dot-grid">
      <h1 className="sr-only lg:hidden">Driver app — what {first} sees on the phone</h1>
      <aside className="hidden max-w-[360px] lg:block">
        <Wordmark className="mb-6" />
        <p className="micro text-faint-foreground">Driver app</p>
        <h1 className="mt-2 text-[28px] leading-[34px] font-semibold tracking-[-0.02em]">What {first} sees on the phone</h1>
        <p className="mt-3 text-[14px] text-muted-foreground">
          Every tap goes through the same API as the control room. Mark a stop arrived, deliver with a photo and signature, or record a failed attempt — the shipment timeline, the live map and Exceptions update at once.
        </p>
        <ol className="mt-5 space-y-2.5 text-[13.5px]">
          {["Pick a driver who is on the road today.", "Tap Arrived at the next stop.", "Deliver with a signature, or record a failed attempt."].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-signal text-[12px] font-semibold text-on-signal">{i + 1}</span>
              <span className="pt-0.5">{t}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 space-y-1.5">
          <p className="text-[12px] font-medium text-muted-foreground">Driver</p>
          {switcher(false)}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <a href={`/live-map${ix.todayRouteByDriver.get(driver.id) ? `?v=${ix.todayRouteByDriver.get(driver.id)!.vehicle}` : ""}`} target="_blank" rel="noopener noreferrer">
              <Radar /> Watch on the live map <ArrowUpRight className="rtl:-scale-x-100" />
            </a>
          </Button>
          <Button variant="ghost" asChild>
            <Link href={`/drivers/${driver.id}`}>Driver profile</Link>
          </Button>
        </div>
      </aside>

      {/* Device: full screen on phones, a framed handset from md up. */}
      <div className="relative">
        <span aria-hidden className="absolute -start-[15px] top-[140px] hidden h-14 w-[3px] rounded-s-full bg-foreground md:block dark:bg-border-strong" />
        <span aria-hidden className="absolute -start-[15px] top-[210px] hidden h-14 w-[3px] rounded-s-full bg-foreground md:block dark:bg-border-strong" />
        <span aria-hidden className="absolute -end-[15px] top-[180px] hidden h-20 w-[3px] rounded-e-full bg-foreground md:block dark:bg-border-strong" />
        <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-background md:h-[min(844px,calc(100dvh-64px))] md:w-[390px] md:rounded-[54px] md:border-[12px] md:border-foreground md:shadow-float dark:md:border-border-strong">
          <StatusBar />
          <Screen driver={driver} switcher={switcher(true)} />
        </div>
      </div>
    </div>
  )
}

function StatusBar() {
  const now = useNow(30_000)
  const f = useFormat()
  const online = useOnline()
  return (
    <div className="hidden h-9 shrink-0 items-center justify-between px-7 pt-1 text-[12.5px] font-semibold md:flex" aria-hidden>
      <span className="num">{f.timeShort(now).replace(/[ap]$/, "")}</span>
      <span className="flex items-center gap-1">
        <SignalHigh className="size-4" />
        {online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
        <BatteryFull className="size-5" />
      </span>
    </div>
  )
}

function Screen({ driver: d, switcher }: { driver: Driver; switcher: React.ReactNode }) {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const online = useOnline()
  const ix = ix_(db, now)
  const live = driverLive(db, d, now)
  const rt = ix.todayRouteByDriver.get(d.id) ?? null
  const rl = rt ? routeLive(db, rt, now) : null
  const vehicle = rt ? ix.vehicle.get(rt.vehicle) ?? null : null
  const [breakAt, setBreakAt] = useState<number | null>(null)
  const [sheet, setSheet] = useState<{ kind: "deliver" | "fail"; stop: StopLive } | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const first = d.name.split(" ")[0]
  const hour = Math.floor(localMinutes(now, db.tz) / 60)
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const blocked = live.status === "blocked"
  const onBreak = breakAt !== null || live.status === "on_break"

  const current = rl ? rl.stops.find((s) => s.state === "serving") ?? rl.next : null
  const arrivedAt = (s: StopLive) => {
    const sh = ix.shipment.get(s.shipment)
    return sh?.events.filter((e) => e.type === "arrived" && rt && e.at >= rt.departAt).at(-1)?.at ?? null
  }
  const canAct = !!rl && rl.departed && rl.status === "dispatched" && !blocked
  const sheetShipment = sheet ? ix.shipment.get(sheet.stop.shipment) ?? null : null
  const sheetSite = sheet ? SITE_BY_ID.get(sheet.stop.site) : undefined
  const sheetOrder = sheet ? ix.order.get(sheet.stop.order) : undefined
  const sheetClient = sheetOrder ? ix.client.get(sheetOrder.client) : undefined

  const toggleBreak = () => {
    const on = !onBreak
    setBreakAt(on ? now : null)
    logBreak(d, rt?.vehicle ?? null, on).catch(() => setBreakAt(on ? null : now))
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {!online && (
        <div role="status" className="flex shrink-0 items-center gap-2 bg-warning-bg px-4 py-2 text-[12.5px] font-medium text-warning-fg">
          <WifiOff className="size-4 shrink-0" /> You&apos;re offline. Actions are kept and sent when you reconnect.
        </div>
      )}

      {/* Header */}
      <header className="shrink-0 space-y-3 border-b bg-surface px-4 pt-3 pb-3">
        <div className="flex items-center gap-3">
          <UserAvatar name={d.name} hue={d.hue} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">
              {greeting}, {first}
            </p>
            <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
              {vehicle ? (
                <>
                  <VehicleGlyph type={vehicle.type} className="size-3.5" />
                  <span className="num">{vehicle.id}</span>
                  <span aria-hidden>·</span>
                  <span className="num">{vehicle.plate}</span>
                </>
              ) : (
                <span>No vehicle today</span>
              )}
            </p>
          </div>
          <StatusBadge vocab="driver" status={breakAt !== null ? "on_break" : live.status} />
        </div>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 lg:hidden">{switcher}</div>
          <Button variant={onBreak ? "default" : "outline"} size="sm" className="h-9 shrink-0 rounded-full lg:ms-auto" onClick={toggleBreak} disabled={!canAct || live.status === "on_break"} aria-pressed={onBreak}>
            <Coffee /> {onBreak ? "End break" : "Take a break"}
          </Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="space-y-3 p-4 pb-6">
          {blocked && (
            <div className="rounded-[18px] border border-critical-line/35 bg-critical-bg p-4">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-critical-fg">
                <ShieldAlert className="size-5" /> You can&apos;t be dispatched
              </p>
              <p className="mt-1 text-[13.5px]">{live.reason}. Send a photo of the renewed document to dispatch and the block lifts as soon as it&apos;s on file.</p>
            </div>
          )}

          {!rl && !blocked && (
            <div className="flex flex-col items-center gap-2 rounded-[18px] border border-dashed px-6 py-10 text-center">
              <Flag className="size-6 text-faint-foreground" />
              <p className="text-[15px] font-semibold">No route today</p>
              <p className="text-[13.5px] text-muted-foreground">{live.status === "on_leave" ? `${live.reason}. Enjoy the time off.` : "Dispatch hasn't assigned you a route. You'll get a notification when they do."}</p>
            </div>
          )}

          {rl && (
            <section className="rounded-[18px] border bg-surface p-4" aria-label="Route progress">
              <div className="flex items-center justify-between gap-2">
                <p className="num text-[12.5px] text-muted-foreground">{rl.route.id}</p>
                <StatusBadge vocab="route" status={rl.status} />
              </div>
              <div className="mt-2 flex items-end justify-between gap-3">
                <p className="num text-[30px] leading-8 font-semibold">
                  {rl.done}
                  <span className="text-[17px] text-muted-foreground"> / {rl.total} stops</span>
                </p>
                <div className="text-end text-[12.5px] text-muted-foreground">
                  {rl.departed && rl.status === "dispatched" && rl.delayMin >= 5 && (
                    <p className="num inline-flex items-center gap-1 rounded-full bg-warning-bg px-2 py-0.5 font-semibold text-warning-fg">
                      <Timer className="size-3.5" /> +{rl.delayMin} min
                    </p>
                  )}
                  <p className="num mt-0.5">{rl.status === "completed" ? "Finished" : rl.departed ? `Done by ${f.time(rl.endEta)}` : `Departs ${f.time(rl.route.departAt)}`}</p>
                </div>
              </div>
              <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`${rl.done} of ${rl.total} stops done`}>
                {rl.stops.map((s) => (
                  <span key={s.index} className={cn("h-full flex-1", s.state === "done" ? "bg-success-line" : s.state === "failed" ? "bg-critical-line" : s.state === "next" || s.state === "serving" ? "bg-signal" : s.atRisk ? "bg-warning-line/60" : "bg-surface-sunken")} />
                ))}
              </div>
            </section>
          )}

          {onBreak && canAct && (
            <div className="flex items-center gap-3 rounded-[18px] bg-info-bg p-4 text-info-fg">
              <Coffee className="size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">On a break</p>
                <p className="num text-[12.5px]">{breakAt !== null ? `Since ${f.time(breakAt)} · ${f.duration((now - breakAt) / MINUTE)}` : "Scheduled 30 min break"}</p>
              </div>
              {breakAt !== null && (
                <Button size="sm" variant="outline" className="h-9 rounded-full bg-surface" onClick={toggleBreak}>
                  End break
                </Button>
              )}
            </div>
          )}

          {rl && !rl.departed && !blocked && (
            <div className="rounded-[18px] border bg-surface p-4">
              <p className="micro text-faint-foreground">Before you leave</p>
              <p className="mt-1 text-[15px] font-semibold">Load at {WAREHOUSE_BY_CODE.get(rl.route.warehouse)?.name}</p>
              <p className="text-[13.5px] text-muted-foreground">
                {rl.total} stops · departs <span className="num">{f.time(rl.route.departAt)}</span> ({f.eta(rl.route.departAt, now)}). Stop actions unlock once the route is dispatched.
              </p>
            </div>
          )}

          {rl && rl.status === "completed" && (
            <div className="flex flex-col items-center gap-2 rounded-[18px] border bg-success-bg px-6 py-8 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-success-line text-white">
                <Check className="size-6" strokeWidth={2.6} />
              </span>
              <p className="text-[16px] font-semibold">Route complete</p>
              <p className="text-[13.5px] text-muted-foreground">
                {rl.stops.filter((s) => s.state === "done").length} delivered · {rl.stops.filter((s) => s.state === "failed").length} failed. {rl.route.returnToBase ? "Head back to base and hand in any returns." : "You're done for the day."}
              </p>
            </div>
          )}

          {current && canAct && <NextStopCard stop={current} total={rl!.total} arrivedAt={arrivedAt(current)} now={now} onDeliver={() => setSheet({ kind: "deliver", stop: current })} onFail={() => setSheet({ kind: "fail", stop: current })} driver={d} />}

          {rl && rl.total > 0 && (
            <section aria-label="All stops">
              <h2 className="mb-2 mt-1 px-1 text-[13px] font-semibold text-muted-foreground">All stops</h2>
              <ol className="space-y-2">
                {rl.stops.map((s) => (
                  <StopItem key={s.index} s={s} open={open === s.index} onToggle={() => setOpen(open === s.index ? null : s.index)} now={now} isCurrent={current?.index === s.index} />
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>

      <DeliverSheet
        open={sheet?.kind === "deliver"}
        onClose={() => setSheet(null)}
        shipment={sheetShipment}
        lngLat={sheetSite?.lngLat ?? [0, 0]}
        place={sheetClient?.name ?? sheetSite?.area ?? ""}
        packages={sheetOrder ? `${sheetOrder.packages.reduce((a, p) => a + p.count, 0)} packages · ${f.weight(sheetOrder.packages.reduce((a, p) => a + p.weightKg, 0))}` : ""}
      />
      <FailSheet open={sheet?.kind === "fail"} onClose={() => setSheet(null)} shipment={sheetShipment} place={`${sheetClient?.name ?? ""} · ${sheetSite?.street ?? ""}`} />
    </div>
  )
}

function NextStopCard({ stop, total, arrivedAt, now, onDeliver, onFail, driver }: { stop: StopLive; total: number; arrivedAt: number | null; now: number; onDeliver: () => void; onFail: () => void; driver: Driver }) {
  const db = useDb()
  const f = useFormat()
  const ix = ix_(db, now)
  const site = SITE_BY_ID.get(stop.site)!
  const order = ix.order.get(stop.order)
  const client = order ? ix.client.get(order.client) : undefined
  const shipment = ix.shipment.get(stop.shipment)
  const onSite = stop.state === "serving" || arrivedAt !== null
  const [busy, setBusy] = useState(false)
  const pkgs = order ? order.packages.reduce((a, p) => a + p.count, 0) : 0
  const nav = `https://www.google.com/maps/dir/?api=1&destination=${site.lngLat[1]},${site.lngLat[0]}`
  return (
    <section className={cn("overflow-hidden rounded-[22px] border bg-surface shadow-card", stop.atRisk && !onSite && "border-critical-line/40")} aria-label="Next stop">
      <div className={cn("px-4 pt-4 pb-3", stop.atRisk && !onSite ? "bg-critical-bg" : onSite ? "bg-[color-mix(in_oklch,var(--signal)_14%,var(--surface))]" : "")}>
        <div className="flex items-center justify-between gap-2">
          <p className="micro text-faint-foreground">
            {onSite ? "At stop" : "Next stop"} · {stop.index + 1} of {total}
          </p>
          {stop.atRisk && !onSite && <StatusBadge vocab="vehicle" status="delayed" label="At risk" live={false} />}
          {onSite && arrivedAt && <span className="num text-[12px] text-muted-foreground">Arrived {f.time(arrivedAt)}</span>}
        </div>
        <p className="mt-1.5 text-[19px] leading-6 font-semibold">{client?.name ?? site.area}</p>
        <p className="mt-0.5 flex items-start gap-1.5 text-[14px] text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0" />
          <span>
            {site.street}, {site.area}
            <span className="block text-[12.5px]">
              {site.city}, {site.state} {site.zip}
            </span>
          </span>
        </p>
        <div className="mt-3 grid grid-cols-[1fr_1.35fr_0.8fr] gap-2">
          <div className="rounded-[12px] bg-surface/70 p-2.5">
            <p className="text-[11.5px] text-muted-foreground">{onSite ? "Arrived" : "ETA"}</p>
            <p className={cn("num text-[17px] leading-6 font-semibold", stop.atRisk && !onSite && "text-critical-fg")}>{onSite ? f.time(arrivedAt ?? stop.arriveAt) : f.time(stop.arriveAt)}</p>
          </div>
          <div className="rounded-[12px] bg-surface/70 p-2.5">
            <p className="text-[11.5px] text-muted-foreground">Window</p>
            <p className="num text-[13px] leading-6 font-semibold whitespace-nowrap">{f.window(stop.windowFrom, stop.windowTo)}</p>
          </div>
          <div className="rounded-[12px] bg-surface/70 p-2.5">
            <p className="text-[11.5px] text-muted-foreground">Packages</p>
            <p className="num text-[17px] leading-6 font-semibold">{pkgs}</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t p-3">
        <Button variant="outline" className="h-12 rounded-[14px] text-[14px]" asChild>
          <a href={nav} target="_blank" rel="noopener noreferrer">
            <Navigation /> Navigate
          </a>
        </Button>
        <Button variant="outline" className="h-12 rounded-[14px] text-[14px]" onClick={() => toast(`Calling ${client?.contacts[0]?.name ?? "the customer"}…`, { description: `${client?.contacts[0]?.phone ?? ""} (demo — no call is placed)` })}>
          <PhoneCall /> Call
        </Button>
        {!onSite ? (
          <Button
            className="col-span-2 h-14 rounded-[16px] text-[16px]"
            disabled={busy || !shipment}
            onClick={async () => {
              if (!shipment) return
              setBusy(true)
              try {
                await logArrival(shipment, driver, site.lngLat)
              } catch {
                // Failure toast already shown.
              } finally {
                setBusy(false)
              }
            }}
          >
            <CircleDot /> Arrived
          </Button>
        ) : (
          <>
            <Button variant="outline" className="h-14 rounded-[16px] border-critical-line/40 text-[15px] text-critical-fg hover:bg-critical-bg hover:text-critical-fg" onClick={onFail}>
              <TriangleAlert /> Failed
            </Button>
            <Button className="h-14 rounded-[16px] text-[16px]" onClick={onDeliver}>
              <PackageCheck /> Delivered
            </Button>
          </>
        )}
      </div>
    </section>
  )
}

function StopItem({ s, open, onToggle, now, isCurrent }: { s: StopLive; open: boolean; onToggle: () => void; now: number; isCurrent: boolean }) {
  const db = useDb()
  const f = useFormat()
  const ix = ix_(db, now)
  const site = SITE_BY_ID.get(s.site)!
  const order = ix.order.get(s.order)
  const client = order ? ix.client.get(order.client) : undefined
  const visited = s.state === "done" || s.state === "failed"
  const Icon = s.state === "done" ? Check : s.state === "failed" ? X : s.atRisk ? CircleAlert : s.state === "next" || s.state === "serving" ? CircleDot : null
  const pkgs = order ? order.packages.reduce((a, p) => a + p.count, 0) : 0
  const id = `stop-${s.index}`
  return (
    <li className={cn("overflow-hidden rounded-[16px] border bg-surface", isCurrent && "border-signal-ink ring-1 ring-signal-ink", visited && "bg-surface/60")}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id} className="flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2.5 text-start active:bg-accent">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full",
            s.state === "done" ? "bg-success-line text-white" : s.state === "failed" ? "bg-critical-line text-white" : s.atRisk ? "bg-warning-line text-[oklch(0.25_0.06_60)]" : s.state === "next" || s.state === "serving" ? "bg-signal text-on-signal" : "border bg-surface text-muted-foreground",
          )}
          aria-label={s.state === "done" ? "Delivered" : s.state === "failed" ? "Failed attempt" : s.state === "serving" ? "On site" : s.state === "next" ? "Next stop" : s.atRisk ? "At risk" : "Pending"}
        >
          {Icon ? <Icon className="size-4" strokeWidth={2.6} /> : <span className="num text-[12.5px] font-semibold">{s.index + 1}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[14.5px] font-medium", visited && "text-muted-foreground")}>{client?.name ?? site.area}</span>
          <span className="block truncate text-[12.5px] text-muted-foreground">
            {site.street} · {site.area}
          </span>
        </span>
        <span className="shrink-0 text-end">
          <span className={cn("num block text-[13.5px] font-semibold", s.atRisk && "text-critical-fg", visited && "font-normal text-muted-foreground")}>{visited ? f.time(s.leaveAt) : f.time(s.arriveAt)}</span>
          <span className="num block text-[11.5px] text-faint-foreground">{s.state === "done" ? "Delivered" : s.state === "failed" ? "Failed" : f.window(s.windowFrom, s.windowTo)}</span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-faint-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <div id={id} className="space-y-2 border-t border-dashed px-3.5 py-3 text-[13px]">
          <p className="flex items-center gap-2 text-muted-foreground">
            <Package className="size-4" /> {pkgs} package{pkgs === 1 ? "" : "s"}
            {order && <span className="num">· {f.weight(order.packages.reduce((a, p) => a + p.weightKg, 0))}</span>}
            <span className="num ms-auto text-[12px]">{s.shipment}</span>
          </p>
          <p className="text-muted-foreground">
            {site.street}, {site.area}, {site.city} {site.zip}
          </p>
          {s.atRisk && <p className="font-medium text-critical-fg">ETA is {f.duration(Math.max(1, s.slackMin))} past the window — dispatch has told the customer.</p>}
          {!visited && (
            <Button variant="outline" size="sm" className="h-11 w-full rounded-[12px]" asChild>
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${site.lngLat[1]},${site.lngLat[0]}`} target="_blank" rel="noopener noreferrer">
                <Navigation /> Navigate to this stop
              </a>
            </Button>
          )}
        </div>
      )}
    </li>
  )
}

"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { ArrowRight, CircleCheck, Siren, Truck, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, Card, useCrumbs, MetaSep } from "@/components/system/page"
import { KpiTile } from "@/components/system/kpi"
import { Bullet, Flow, Heatmap, Meter, RingGauge, StackedBar } from "@/components/system/charts"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { VolumeOnTimeChart } from "@/components/charts/trend-charts"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useOpenExceptions } from "@/lib/data/hooks"
import { useFormat } from "@/lib/format"
import { fleetKpis, ix_, routeLive, shipmentLive, todayProgress, vehicleLive, docsState } from "@/lib/data/selectors/ops"
import { dailyStats, deliveryHeatmap, periodStats, warehouseLoad } from "@/lib/data/selectors/metrics"
import { ON_TIME_TARGET } from "@/lib/domain/thresholds"
import { SEVERITY, VEHICLE_STATUS, type VehicleStatus } from "@/lib/domain/status"
import { SITE_BY_ID } from "@/lib/data/network"
import { UserAvatar } from "@/components/shell/user-menu"
import { USERS } from "@/lib/data/seed/catalog"
import { acknowledgeException } from "@/lib/api"
import { cn } from "@/lib/utils"
import { DAY } from "@/lib/data/time"
import { EXCEPTION_TYPE_LABEL } from "@/lib/data/selectors/exceptions"

type Period = "today" | "7d" | "30d"

export function OperationsView() {
  useCrumbs([{ label: "Command" }, { label: "Operations" }])
  const db = useDb()
  const now = useNow(10_000)
  const f = useFormat()
  const router = useRouter()
  const [period, setPeriod] = useState<Period>("today")
  const kpis = useMemo(() => fleetKpis(db, now), [db, now])
  const progress = useMemo(() => todayProgress(db, now), [db, now])
  const exceptions = useOpenExceptions()
  const days = period === "today" ? 1 : period === "7d" ? 7 : 30
  const cur = useMemo(() => periodStats(db, now, days), [db, now, days])
  const prev = useMemo(() => periodStats(db, now, days, days), [db, now, days])

  return (
    <Page>
      <PageHeader
        title="Operations"
        description="Are we on track today, and what's in the way?"
        meta={
          <>
            <span>
              {f.weekday(now)}, {f.date(now)}
            </span>
            <MetaSep />
            <span className="num">{kpis.onRoute} vehicles moving</span>
            <MetaSep />
            <span className="num">{progress.done + progress.failed} of {progress.planned} stops done</span>
          </>
        }
        actions={
          <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <TabsList>
              <TabsTrigger value="today">Today</TabsTrigger>
              <TabsTrigger value="7d">7D</TabsTrigger>
              <TabsTrigger value="30d">30D</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      <NeedsAttention />

      <section className="grid gap-4 xl:grid-cols-[1.25fr_1fr]" aria-label="Network pulse">
        <Card title="Network pulse" description={period === "today" ? "Today's deliveries against plan" : `Last ${days} days`}>
          {period === "today" ? <TodayPulse /> : <PeriodPulse cur={cur} prev={prev} />}
        </Card>
        <div className="grid grid-cols-2 gap-4">
          <KpiTile
            label="On-time rate"
            value={cur.onTimeRate}
            format={(v) => f.percent(v)}
            tone={cur.onTimeRate >= ON_TIME_TARGET ? "success" : "warning"}
            delta={{ value: cur.onTimeRate - prev.onTimeRate, format: (v) => `${(v * 100).toFixed(1)} pt`, title: "vs previous period" }}
            definition="Shipments delivered within the promised window ÷ shipments delivered."
          />
          <KpiTile
            label="Active vehicles"
            value={kpis.active}
            format={(v) => f.number(Math.round(v))}
            footnote={<span className="num">{f.percent0(kpis.utilisation)} utilisation</span>}
            definition="Vehicles not out of service or blocked that have a route today. Utilisation = vehicles with a dispatched route today ÷ vehicles not out of service."
            onClick={() => router.push("/fleet")}
          />
          <KpiTile
            label="Deliveries"
            value={cur.deliveries}
            format={(v) => f.number(Math.round(v))}
            delta={{ value: (cur.deliveries - prev.deliveries) / Math.max(1, prev.deliveries), format: (v) => f.percent0(v) }}
            spark={dailyStats(db, now).slice(-14).map((d) => d.deliveries)}
            definition="Stops completed with proof of delivery in the period."
          />
          <KpiTile
            label="Open exceptions"
            value={exceptions.filter((x) => x.severity !== "info").length}
            format={(v) => f.number(Math.round(v))}
            tone={exceptions.some((x) => x.severity === "critical") ? "critical" : "default"}
            footnote={<span className="num">{exceptions.filter((x) => x.severity === "critical").length} critical</span>}
            definition="Open or acknowledged exceptions from the rules engine (delays, SLA risk, compliance, temperature, stock-outs, docks, capacity)."
            onClick={() => router.push("/exceptions")}
          />
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <PipelineCard days={days} />
        <FleetStatusCard />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.35fr]">
        <Card title="Deliveries by hour" description="Last 4 weeks, network time">
          <Heatmap grid={deliveryHeatmap(db, now, 28)} rowLabels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} colLabel={(c) => `${String(c).padStart(2, "0")}h`} />
        </Card>
        <Card title="Volume vs on-time" description="30 days · bars are deliveries, the line is on-time rate">
          <div className="h-[260px]">
            <VolumeOnTimeChart
              data={dailyStats(db, now)
                .slice(-30)
                .map((d) => ({ day: d.day, deliveries: d.deliveries, onTime: d.deliveries ? d.onTime / d.deliveries : 1, note: d.deliveries && d.onTime / d.deliveries < 0.85 ? "Storm delays" : undefined }))}
            />
          </div>
        </Card>
      </div>

      <WarehouseLoad />
      <ActiveShipments />
    </Page>
  )

  function TodayPulse() {
    const total = Math.max(1, progress.planned)
    const doneP = (progress.done / total) * 100
    const failP = (progress.failed / total) * 100
    const riskP = (progress.atRisk / total) * 100
    return (
      <div className="flex h-full flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="num text-[40px] leading-[44px] font-semibold tracking-[-0.03em]">
              {f.number(progress.done)}
              <span className="text-[20px] text-muted-foreground"> / {f.number(progress.planned)}</span>
            </p>
            <p className="text-[13px] text-muted-foreground">stops delivered today</p>
          </div>
          <div className="text-end text-[13px] text-muted-foreground">
            <p>
              Projected finish <span className="num font-medium text-foreground">{progress.projectedEnd ? f.time(progress.projectedEnd) : "—"}</span>
            </p>
            <p>
              <span className="num font-medium text-critical-fg">{progress.atRisk}</span> at risk · <span className="num font-medium text-warning-fg">{progress.failed}</span> failed
            </p>
          </div>
        </div>
        <div>
          <div className="relative h-4 overflow-hidden rounded-full bg-surface-sunken" role="img" aria-label={`${progress.done} delivered, ${progress.failed} failed, ${progress.atRisk} at risk of ${progress.planned} planned`}>
            <div className="absolute inset-y-0 start-0 rounded-s-full bg-success-line transition-[width] duration-700" style={{ width: `${doneP}%` }} />
            <div className="absolute inset-y-0 bg-critical-line transition-[width,inset] duration-700" style={{ insetInlineStart: `${doneP}%`, width: `${failP}%` }} />
            <div
              className="absolute inset-y-0 transition-[width,inset] duration-700"
              style={{ insetInlineStart: `${doneP + failP}%`, width: `${riskP}%`, background: "repeating-linear-gradient(135deg, var(--warning-line) 0 4px, transparent 4px 8px)" }}
            />
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success-line" /> Delivered <span className="num text-foreground">{progress.done}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-critical-line" /> Failed <span className="num text-foreground">{progress.failed}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm" style={{ background: "repeating-linear-gradient(135deg, var(--warning-line) 0 2px, transparent 2px 4px)" }} /> At risk <span className="num text-foreground">{progress.atRisk}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-surface-sunken ring-1 ring-border" /> Remaining <span className="num text-foreground">{progress.planned - progress.done - progress.failed}</span>
            </li>
          </ul>
        </div>
        <Bullet value={progress.onTime} target={ON_TIME_TARGET} format={(v) => f.percent(v)} label="On-time today" />
      </div>
    )
  }

  function PeriodPulse({ cur: c, prev: p }: { cur: ReturnType<typeof periodStats>; prev: ReturnType<typeof periodStats> }) {
    return (
      <div className="flex h-full flex-col gap-5">
        <div className="grid grid-cols-3 gap-4">
          {[
            ["Deliveries", f.number(c.deliveries), f.percent0((c.deliveries - p.deliveries) / Math.max(1, p.deliveries))],
            ["Revenue", f.moneyCompact(c.revenue), f.percent0((c.revenue - p.revenue) / Math.max(1, p.revenue))],
            ["Failed rate", f.percent(c.failedRate), `${((c.failedRate - p.failedRate) * 100).toFixed(1)} pt`],
          ].map(([k, v, d]) => (
            <div key={k}>
              <p className="text-[12.5px] text-muted-foreground">{k}</p>
              <p className="num text-[24px] leading-8 font-semibold">{v}</p>
              <p className="num text-[12px] text-faint-foreground">{d} vs prior</p>
            </div>
          ))}
        </div>
        <Bullet value={c.onTimeRate} target={ON_TIME_TARGET} format={(v) => f.percent(v)} label="On-time rate" />
      </div>
    )
  }
}

function NeedsAttention() {
  const list = useOpenExceptions()
  const now = useNow(15_000)
  const f = useFormat()
  const nav = useRouter()
  const top = list.filter((x) => x.severity !== "info").slice(0, 10)
  return (
    <section aria-label="Needs attention">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">
          <Siren className="size-4 text-critical-fg" /> Needs attention
          <span className="num rounded-full bg-critical-bg px-2 text-[12px] text-critical-fg">{top.length}</span>
        </h2>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/exceptions">
            All exceptions <ArrowRight className="rtl:-scale-x-100" />
          </Link>
        </Button>
      </div>
      {top.length === 0 ? (
        <div className="flex items-center gap-3 rounded-[var(--radius)] border bg-surface p-4 text-[13px]">
          <CircleCheck className="size-5 text-success-fg" /> Nothing needs you right now. The network is running to plan.
        </div>
      ) : (
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
          {top.map((x) => {
            const fam = SEVERITY[x.severity].family
            const owner = USERS.find((u) => u[0] === x.owner)
            return (
              <article key={x.id} className={cn("relative flex w-[300px] shrink-0 snap-start flex-col gap-2 rounded-[var(--radius)] border bg-surface p-4 shadow-card", x.severity === "critical" && "border-critical-line/35")}>
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("micro flex items-center gap-1.5", FAMILY_CLASS[fam].text)}>
                    <span className={cn("size-1.5 rounded-full", FAMILY_CLASS[fam].dot)} /> {EXCEPTION_TYPE_LABEL[x.type]}
                  </span>
                  <span className="num text-[12px] text-faint-foreground">{f.relative(x.at, now)}</span>
                </div>
                <Link href={`/exceptions?x=${encodeURIComponent(x.id)}`} className="line-clamp-2 text-[14px] leading-snug font-semibold after:absolute after:inset-0">
                  {x.title}
                </Link>
                <p className="line-clamp-2 text-[12.5px] text-muted-foreground">{x.detail}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
                    {owner && <UserAvatar name={owner[1]} hue={[...owner[1]].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360} size={20} />}
                    <span className="truncate">{owner?.[1]}</span>
                    {x.state === "acknowledged" && <span className="text-info-fg">· on it</span>}
                  </span>
                  {x.suggestion && (
                    <Button
                      size="xs"
                      variant={x.severity === "critical" ? "default" : "outline"}
                      className="relative z-10"
                      onClick={() => {
                        if (x.state === "open") acknowledgeException(x.id)
                        nav.push(`/exceptions?x=${encodeURIComponent(x.id)}`)
                      }}
                    >
                      {x.suggestion.label}
                    </Button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

function PipelineCard({ days }: { days: number }) {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const data = useMemo(() => {
    const from = now - days * DAY
    const ix = ix_(db, now)
    let orders = 0
    let shipped = 0
    let notShipped = 0
    let delivered = 0
    let failed = 0
    let moving = 0
    for (const o of db.orders) {
      if (o.createdAt < from || o.createdAt > now || o.status === "draft") continue
      orders++
      const ships = ix.shipmentsByOrder.get(o.id) ?? []
      if (!ships.length || o.status === "cancelled") {
        notShipped++
        continue
      }
      shipped++
      const st = shipmentLive(db, ships[0], now).status
      if (st === "delivered") delivered++
      else if (st === "failed" || st === "returned") failed++
      else moving++
    }
    return { orders, shipped, notShipped, delivered, failed, moving }
  }, [db, now, days])
  return (
    <Card title="Pipeline" description={`Orders created in the last ${days === 1 ? "day" : `${days} days`} and where they are now`}>
      <Flow
        format={(v) => f.number(v)}
        stages={[
          { label: "Orders", items: [{ key: "o", label: "orders", value: data.orders, family: "neutral", href: "/orders" }] },
          {
            label: "Shipments",
            items: [
              { key: "s", label: "shipped", value: data.shipped, family: "info", href: "/shipments" },
              { key: "n", label: "not shipped yet", value: data.notShipped, family: "planned", href: "/orders?view=ready" },
            ],
          },
          {
            label: "Outcome",
            items: [
              { key: "d", label: "delivered", value: data.delivered, family: "success" },
              { key: "m", label: "out for delivery", value: data.moving, family: "info" },
              { key: "f", label: "failed", value: data.failed, family: "critical", href: "/exceptions" },
              { key: "w", label: "awaiting dispatch", value: data.notShipped, family: "planned" },
            ],
          },
        ]}
        links={[
          { from: "o", to: "s", value: data.shipped },
          { from: "o", to: "n", value: data.notShipped },
          { from: "s", to: "d", value: data.delivered },
          { from: "s", to: "m", value: data.moving },
          { from: "s", to: "f", value: data.failed },
          { from: "n", to: "w", value: data.notShipped },
        ]}
      />
      <p className="mt-3 text-[12.5px] text-muted-foreground">
        Conversion <span className="num font-medium text-foreground">{f.percent0(data.orders ? data.delivered / data.orders : 0)}</span> delivered ·{" "}
        <span className="num font-medium text-foreground">{f.percent(data.shipped ? data.failed / data.shipped : 0)}</span> failed after shipping
      </p>
    </Card>
  )
}

function FleetStatusCard() {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const nav = useRouter()
  const counts = useMemo(() => {
    const c: Record<VehicleStatus, number> = { on_route: 0, delayed: 0, loading: 0, idle: 0, maintenance: 0, out_of_service: 0, blocked: 0 }
    for (const v of db.vehicles) c[vehicleLive(db, v, now).status]++
    return c
  }, [db, now])
  const cond = useMemo(() => {
    const total = db.vehicles.length
    const valid = db.vehicles.filter((v) => docsState(v.docs, now).worst === "valid").length
    const available = db.vehicles.filter((v) => !v.outOfService && docsState(v.docs, now).worst !== "expired").length
    const due = db.maintenance.filter((m) => m.startAt > now && m.startAt < now + 7 * DAY).length
    const onSchedule = db.vehicles.filter((v) => (ix_(db, now).maintenanceByVehicle.get(v.id) ?? []).some((m) => m.endAt < now && m.endAt > now - 120 * DAY)).length
    const ev = db.vehicles.filter((v) => v.fuel === "Electric").length
    return { total, valid, available, due, onSchedule, ev }
  }, [db, now])
  const order: VehicleStatus[] = ["on_route", "delayed", "loading", "idle", "maintenance", "blocked", "out_of_service"]
  return (
    <Card title="Fleet" description={`${db.vehicles.length} vehicles across 4 warehouses`} actions={<Button variant="ghost" size="sm" asChild><Link href="/fleet">Vehicles <ArrowRight className="rtl:-scale-x-100" /></Link></Button>}>
      <StackedBar
        format={(v) => f.number(v)}
        segments={order.map((s) => ({ key: s, label: VEHICLE_STATUS[s].label, value: counts[s], family: VEHICLE_STATUS[s].family, onClick: () => nav.push(`/fleet?status=${s}`) }))}
      />
      <div className="mt-5 grid grid-cols-4 gap-2 border-t pt-4">
        <RingGauge value={cond.available / cond.total} family="success" label="Available" sub={`${cond.available}/${cond.total}`} />
        <RingGauge value={cond.valid / cond.total} family={cond.valid / cond.total > 0.9 ? "success" : "warning"} label="Docs valid" sub={`${cond.total - cond.valid} need action`} />
        <RingGauge value={cond.onSchedule / cond.total} family="info" label="Serviced" sub="last 120 days" />
        <RingGauge value={cond.ev / cond.total} family="planned" label="Electric" sub={`${cond.ev} vehicles`} />
      </div>
      <p className="mt-4 flex items-center gap-2 rounded-[10px] bg-surface-sunken px-3 py-2 text-[12.5px] text-muted-foreground">
        <Truck className="size-4" /> Next 7 days: <span className="num font-medium text-foreground">{cond.due}</span> services due
      </p>
    </Card>
  )
}

function WarehouseLoad() {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  return (
    <section aria-label="Warehouse load" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {db.warehouses.map((w) => {
        const load = warehouseLoad(db, w)
        const appts = db.docks.filter((a) => a.warehouse === w.code)
        const busy = appts.filter((a) => a.at <= now && a.at + a.minutes * 60_000 > now).length
        const inbound = appts.filter((a) => a.kind === "inbound").length
        const outbound = appts.filter((a) => a.kind === "outbound").length
        return (
          <Link key={w.code} href={`/warehouses/${w.code}`} className="group rounded-[var(--radius)] border bg-surface p-[var(--card-p)] shadow-card transition-colors hover:border-border-strong">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-[14px] font-semibold">
                  <WarehouseIcon className="size-4 text-muted-foreground" /> {w.name}
                </p>
                <p className="num text-[12px] text-muted-foreground">{w.code}</p>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className={cn("num text-[22px] font-semibold", load.utilisation >= 0.9 ? "text-critical-fg" : load.utilisation >= 0.8 ? "text-warning-fg" : "")}>{f.percent0(load.utilisation)}</span>
                </TooltipTrigger>
                <TooltipContent>
                  {f.number(load.occupied)} of {f.number(load.positions)} pallet positions
                </TooltipContent>
              </Tooltip>
            </div>
            <Meter value={load.utilisation} className="mt-3" label={`${w.name} utilisation`} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
              <div>
                <p className="text-muted-foreground">Docks busy</p>
                <p className="num font-medium">
                  {busy}/{w.docks}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Inbound</p>
                <p className="num font-medium">{inbound}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Outbound</p>
                <p className="num font-medium">{outbound}</p>
              </div>
            </div>
          </Link>
        )
      })}
    </section>
  )
}

function ActiveShipments() {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const rows = useMemo(() => {
    const ix = ix_(db, now)
    const out: Array<{ id: string; order: string; client: string; area: string; vehicle: string; eta: number; risk: boolean; windowTo: number; status: ReturnType<typeof shipmentLive>["status"] }> = []
    for (const r of ix.todayRoutes) {
      const rl = routeLive(db, r, now)
      if (!rl.departed || rl.status !== "dispatched") continue
      for (const s of rl.stops) {
        if (s.state !== "next" && s.state !== "pending" && s.state !== "serving") continue
        const o = ix.order.get(s.order)
        out.push({ id: s.shipment, order: s.order, client: ix.client.get(o?.client ?? "")?.name ?? "", area: SITE_BY_ID.get(s.site)!.area, vehicle: r.vehicle, eta: s.arriveAt, risk: s.atRisk, windowTo: s.windowTo, status: s.state === "serving" ? "out_for_delivery" : "out_for_delivery" })
      }
    }
    return out.sort((a, b) => Number(b.risk) - Number(a.risk) || a.eta - b.eta).slice(0, 12)
  }, [db, now])
  return (
    <Card title="Active shipments" description="Out for delivery now, at-risk first · ETAs update live" flush actions={<Button variant="ghost" size="sm" asChild><Link href="/shipments">All shipments <ArrowRight className="rtl:-scale-x-100" /></Link></Button>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-y bg-surface-sunken text-start text-[12px] text-muted-foreground">
              <th className="px-[var(--card-p)] py-2 text-start font-medium">Shipment</th>
              <th className="px-3 py-2 text-start font-medium">Client</th>
              <th className="px-3 py-2 text-start font-medium">Destination</th>
              <th className="px-3 py-2 text-start font-medium">Vehicle</th>
              <th className="px-3 py-2 text-start font-medium">Status</th>
              <th className="px-[var(--card-p)] py-2 text-end font-medium">ETA</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b last:border-0 hover:bg-accent/60" style={{ height: "calc(var(--row-h) - 8px)" }}>
                <td className="px-[var(--card-p)]">
                  <EntityLink type="shipment" id={r.id} />
                </td>
                <td className="max-w-48 truncate px-3">{r.client}</td>
                <td className="px-3 text-muted-foreground">{r.area}</td>
                <td className="px-3">
                  <EntityLink type="vehicle" id={r.vehicle} />
                </td>
                <td className="px-3">{r.risk ? <StatusBadge vocab="vehicle" status="delayed" label="At risk" live={false} /> : <StatusBadge vocab="shipment" status="out_for_delivery" />}</td>
                <td className="px-[var(--card-p)] text-end">
                  <span className={cn("num", r.risk && "font-medium text-critical-fg")}>{f.time(r.eta)}</span>
                  <span className="num block text-[11.5px] text-faint-foreground">by {f.time(r.windowTo)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Pencil, Printer, Radar, Route as RouteIcon, Search, Send } from "lucide-react"
import { Page, PageHeader, Card, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, StatusStepper, ActivityCard, neighbours } from "@/components/system/detail"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState } from "@/components/system/states"
import { KpiTile } from "@/components/system/kpi"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { useDb, useNow, simTime } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, routeLive } from "@/lib/data/selectors/ops"
import { ROUTE_FLOW } from "@/lib/domain/status"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { routeLegs, splitRoute } from "@/lib/map/paths"
import { vehiclePositions } from "@/lib/map/position"
import { useGeometry } from "@/lib/map/use-geometry"
import { canonical } from "@/lib/domain/ids"
import { saveRoute } from "@/lib/api"
import { cn } from "@/lib/utils"
import { MINUTE } from "@/lib/data/time"

export function RouteDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(3_000)
  const f = useFormat()
  const geo = useGeometry()
  const ix = ix_(db, now)
  const r = ix.route.get(id)
  useCrumbs([{ label: "Route planner", href: "/routes" }, { label: id, copy: id }])
  const ids = useMemo(() => db.routes.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)
  const map = useMemo(() => {
    if (!r || !geo) return null
    const legs = routeLegs(db, r)
    const rl = routeLive(db, r, now)
    const pos = vehiclePositions(db, simTime()).get(r.vehicle)
    const live = rl.status === "dispatched" && rl.departed && ix.todayRouteByVehicle.get(r.vehicle)?.id === r.id
    const split = live ? splitRoute(legs, pos?.leg ?? 0, pos?.at ?? null) : { done: rl.status === "completed" ? legs.flatMap((l) => l.pts) : [], ahead: rl.status === "completed" ? [] : legs.flatMap((l) => l.pts) }
    const v = ix.vehicle.get(r.vehicle)!
    return {
      lines: [
        { id: "done", coords: split.done, color: rl.status === "completed" ? "#43b966" : "#86909b" },
        { id: "ahead", coords: split.ahead, color: "#0093eb", dashed: true },
      ],
      points: [
        { id: "wh", lngLat: WAREHOUSE_BY_CODE.get(r.warehouse)!.lngLat, kind: "warehouse" as const, label: WAREHOUSE_BY_CODE.get(r.warehouse)!.short },
        ...rl.stops.map((s, i) => ({ id: `s${i}`, lngLat: legs[i]?.pts.at(-1) ?? SITE_BY_ID.get(s.site)!.lngLat, kind: (s.state === "done" ? "done" : s.state === "failed" ? "failed" : s.state === "next" ? "next" : "stop") as "done" | "failed" | "next" | "stop", label: String(i + 1) })),
      ],
      vehicle: live && pos ? { id: v.id, type: v.type, lngLat: pos.lngLat, heading: pos.heading, color: "var(--info-line)" } : null,
    }
  }, [r, geo, db, now, ix])

  if (!r)
    return (
      <Page>
        <EmptyState icon={RouteIcon} title={`Route ${id} doesn't exist`} description="Check the ID, or find it in the route list." action={<Button asChild><Link href="/routes"><Search /> All routes</Link></Button>} />
      </Page>
    )
  const rl = routeLive(db, r, now)
  const v = ix.vehicle.get(r.vehicle)!
  const d = ix.driver.get(r.driver)!
  const plannedMin = (r.endAt - r.departAt) / MINUTE
  const actualMin = rl.status === "completed" ? (rl.endEta - r.departAt) / MINUTE : plannedMin + rl.projectedMin
  const visited = rl.stops.filter((s) => s.state === "done")
  const onTime = visited.length ? visited.filter((s) => !s.late).length / visited.length : null
  const editable = ["draft", "planned", "ready"].includes(rl.status)
  // Plan vs actual chart range.
  const t0 = r.departAt - 10 * MINUTE
  const t1 = Math.max(r.endAt, ...rl.stops.map((s) => s.leaveAt)) + 10 * MINUTE
  const pct = (t: number) => Math.min(100, Math.max(0, ((t - t0) / (t1 - t0)) * 100))
  const span = (a: number, b: number) => ({ insetInlineStart: `${pct(a)}%`, width: `${Math.max(0, pct(b) - pct(a))}%` })

  return (
    <Page>
      <PageHeader
        id={r.id}
        title={`${v.id} · ${d.name}`}
        badge={<StatusBadge vocab="route" status={rl.status} size="md" />}
        meta={
          <>
            <span>{f.day(r.date, now)}</span>
            <MetaSep />
            <EntityLink type="warehouse" id={r.warehouse}>{WAREHOUSE_BY_CODE.get(r.warehouse)!.name}</EntityLink>
            <MetaSep />
            <span className="num">{rl.total} stops · {f.distance(r.distanceM)}</span>
            {rl.delayMin >= 5 && (
              <>
                <MetaSep />
                <span className="num font-medium text-warning-fg">+{rl.delayMin} min</span>
              </>
            )}
          </>
        }
        actions={
          <RecordActions type="route" id={r.id} label={r.id} prev={prev} next={next}>
            {editable && (
              <Button variant="outline" asChild>
                <Link href={`/routes/${r.id}/edit`}>
                  <Pencil /> Edit
                </Link>
              </Button>
            )}
            {editable && (
              <Button onClick={() => saveRoute({ ...r, status: "dispatched", departAt: Math.max(r.departAt, now + 10 * MINUTE) }, false, true)}>
                <Send /> Dispatch
              </Button>
            )}
            {rl.status === "dispatched" && (
              <Button variant="outline" asChild>
                <Link href={`/live-map?v=${r.vehicle}`}>
                  <Radar /> Live map
                </Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href={`/print/manifest/${r.id}`}>
                <Printer /> Manifest
              </Link>
            </Button>
          </RecordActions>
        }
      />
      {rl.status !== "cancelled" && <StatusStepper vocab="route" flow={ROUTE_FLOW} current={rl.status} times={{ planned: r.createdAt, dispatched: rl.departed ? r.departAt - 10 * MINUTE : undefined, completed: rl.status === "completed" ? rl.endEta : undefined }} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Duration" value={actualMin} format={(m) => f.duration(m)} footnote={<span className="num">planned {f.duration(plannedMin)}</span>} tone={actualMin - plannedMin > 15 ? "warning" : "default"} definition="Actual (or projected) time from departure to return vs the plan." />
        <KpiTile label="Distance" value={r.distanceM} format={(m) => f.distance(m)} definition="Planned road distance for the whole route." />
        <KpiTile label="Stops done" value={rl.done} format={(v2) => `${Math.round(v2)} / ${rl.total}`} definition="Delivered or attempted stops." />
        <KpiTile label="On-time stops" value={onTime ?? 0} format={(v2) => (onTime === null ? "—" : f.percent0(v2))} tone={onTime !== null && onTime < 0.95 ? "warning" : "success"} definition="Stops reached inside their promised window ÷ stops reached." />
      </div>
      <div className="grid gap-[var(--gutter)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card title="Map" flush>
          {map ? <RouteMap className="h-[380px] border-t" lines={map.lines} points={map.points} vehicle={map.vehicle} label={`Map of ${r.id}`} /> : <div className="h-[380px] skeleton-shimmer" />}
        </Card>
        <Card title="Plan vs actual" description="Each stop against its delivery window: planned arrival and the actual or projected stop">
          <div className="space-y-2.5">
            {rl.stops.map((s, i) => (
              <div key={i} className="grid grid-cols-[28px_minmax(0,1fr)] items-center gap-2">
                <span className={cn("num flex size-6 items-center justify-center rounded-full text-[11px] font-bold", s.state === "done" ? "bg-success-line text-white" : s.state === "failed" ? "bg-critical-line text-white" : s.atRisk ? "bg-warning-line" : "border bg-surface")}>{i + 1}</span>
                <div className="relative h-6 overflow-hidden rounded-md bg-surface-sunken" role="img" aria-label={`Stop ${i + 1}: window ${f.window(s.windowFrom, s.windowTo)}, planned ${f.time(s.plannedAt)}, ${s.state === "done" ? "arrived" : "ETA"} ${f.time(s.arriveAt)}`}>
                  <span className="absolute inset-y-0 bg-success-line/14" style={span(s.windowFrom, s.windowTo)} />
                  <span className={cn("absolute top-[7px] h-2.5 min-w-1.5 rounded-full", s.state === "failed" ? "bg-critical-line" : s.late || s.atRisk ? "bg-warning-line" : s.state === "done" ? "bg-info-line" : "bg-info-line/55")} style={span(s.arriveAt, s.leaveAt)} />
                  <span className="absolute inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground/60 rtl:translate-x-1/2" style={{ insetInlineStart: `${pct(s.plannedAt)}%` }} />
                  {now > t0 && now < t1 && <span className="absolute inset-y-0 w-px bg-signal-ink" style={{ insetInlineStart: `${pct(now)}%` }} />}
                </div>
              </div>
            ))}
            <div className="flex justify-between ps-9 text-[11px] text-faint-foreground">
              <span className="num">{f.time(t0)}</span>
              <span className="num">{f.time(t1)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 ps-9 text-[11.5px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-success-line/25" />Window</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 rounded-full bg-foreground/60" />Planned</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-full bg-info-line" />Actual</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-full bg-info-line/55" />Projected</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-px bg-signal-ink" />Now</span>
            </div>
          </div>
        </Card>
      </div>
      <Card title="Stops" flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead>
              <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                <th className="px-[var(--card-p)] py-2 text-start font-medium">#</th>
                <th className="px-3 py-2 text-start font-medium">Client</th>
                <th className="px-3 py-2 text-start font-medium">Address</th>
                <th className="px-3 py-2 text-start font-medium">Window</th>
                <th className="px-3 py-2 text-end font-medium">Planned</th>
                <th className="px-3 py-2 text-end font-medium">Actual / ETA</th>
                <th className="px-3 py-2 text-start font-medium">Shipment</th>
                <th className="px-[var(--card-p)] py-2 text-start font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rl.stops.map((s, i) => {
                const o = ix.order.get(s.order)
                const site = SITE_BY_ID.get(s.site)!
                return (
                  <tr key={i} className="border-b last:border-0" style={{ height: "calc(var(--row-h) - 6px)" }}>
                    <td className="num px-[var(--card-p)] font-semibold">{i + 1}</td>
                    <td className="px-3">{o && <EntityLink type="client" id={o.client} className="font-normal text-foreground">{ix.client.get(o.client)?.name}</EntityLink>}</td>
                    <td className="px-3 text-muted-foreground">
                      {site.street}, {site.area}
                    </td>
                    <td className="num px-3">{f.window(s.windowFrom, s.windowTo)}</td>
                    <td className="num px-3 text-end text-muted-foreground">{f.time(s.plannedAt)}</td>
                    <td className={cn("num px-3 text-end", (s.late || s.atRisk) && "font-medium text-warning-fg")}>{f.time(s.state === "done" || s.state === "failed" ? s.leaveAt : s.arriveAt)}</td>
                    <td className="px-3">{s.shipment ? <EntityLink type="shipment" id={s.shipment} /> : <span className="text-faint-foreground">—</span>}</td>
                    <td className="px-[var(--card-p)]">
                      {s.state === "done" ? <StatusBadge vocab="shipment" status="delivered" /> : s.state === "failed" ? <StatusBadge vocab="shipment" status="failed" /> : s.atRisk ? <StatusBadge vocab="vehicle" status="delayed" label="At risk" live={false} /> : rl.departed ? <StatusBadge vocab="shipment" status="out_for_delivery" /> : <StatusBadge vocab="shipment" status="scheduled" />}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <ActivityCard type="route" id={r.id} />
    </Page>
  )
}

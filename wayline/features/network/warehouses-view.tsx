"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useQueryState } from "nuqs"
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, DoorOpen, Gauge, Plus, TriangleAlert, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, Card, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { Meter } from "@/components/system/charts"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { RouteMap, type MapLine } from "@/components/map/route-map"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { warehouseLoad } from "@/lib/data/selectors/metrics"
import { activeLanes, dockSummary } from "@/lib/data/selectors/network"
import { CAPACITY_CRITICAL, CAPACITY_WARNING } from "@/lib/domain/thresholds"
import { useGeometry } from "@/lib/map/use-geometry"
import { decodePolyline, estimatedPath } from "@/lib/geo/geo"
import type { LngLat } from "@/lib/data/network"
import { DockTimeline } from "./dock-timeline"

export function WarehousesView() {
  useCrumbs([{ label: "Network" }, { label: "Warehouses" }])
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const canCreate = useCan("Warehouses", "create")
  const [whParam, setWh] = useQueryState("wh", { history: "replace" })
  const cards = useMemo(() => db.warehouses.map((w) => ({ w, load: warehouseLoad(db, w), docks: dockSummary(db, w.code, now) })), [db, now])
  const totals = useMemo(() => {
    const occupied = cards.reduce((a, c) => a + c.load.occupied, 0)
    const positions = cards.reduce((a, c) => a + c.load.positions, 0)
    return {
      occupied,
      positions,
      util: positions ? occupied / positions : 0,
      busy: cards.reduce((a, c) => a + c.docks.busyDocks, 0),
      docks: db.warehouses.reduce((a, w) => a + w.docks, 0),
      inbound: cards.reduce((a, c) => a + c.docks.inbound, 0),
      outbound: cards.reduce((a, c) => a + c.docks.outbound, 0),
      late: cards.reduce((a, c) => a + c.docks.late + c.docks.noShow, 0),
    }
  }, [cards, db.warehouses])
  const selected = db.warehouses.find((w) => w.code === whParam) ?? db.warehouses[0]

  return (
    <Page>
      <PageHeader
        title="Warehouses"
        description="Capacity, doors and the trucks due at each site today."
        actions={
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button asChild={canCreate} disabled={!canCreate}>
                  {canCreate ? (
                    <Link href="/warehouses/new">
                      <Plus /> Add warehouse
                    </Link>
                  ) : (
                    <>
                      <Plus /> Add warehouse
                    </>
                  )}
                </Button>
              </span>
            </TooltipTrigger>
            {!canCreate && <TooltipContent>Your role can&apos;t add warehouses</TooltipContent>}
          </Tooltip>
        }
      />
      <KpiRow>
        <KpiTile
          label="Network utilisation"
          value={totals.util}
          format={(v) => f.percent0(v)}
          tone={totals.util >= CAPACITY_CRITICAL ? "critical" : totals.util >= CAPACITY_WARNING ? "warning" : "default"}
          footnote={
            <span className="num">
              {f.number(totals.occupied)} of {f.number(totals.positions)} positions
            </span>
          }
          icon={Gauge}
          definition="Occupied pallet positions ÷ total pallet positions, across every warehouse. Occupied = our SKUs' pallets plus client storage."
        />
        <KpiTile
          label="Doors in use"
          value={totals.busy}
          format={(v) => `${Math.round(v)}/${totals.docks}`}
          icon={DoorOpen}
          footnote={totals.late ? <span className="num text-warning-fg">{totals.late} late or no-show</span> : <span>Every truck on time</span>}
          definition="Doors with a truck at the door or loading/unloading right now."
        />
        <KpiTile label="Inbound today" value={totals.inbound} format={(v) => f.number(Math.round(v))} icon={ArrowDownToLine} definition="Dock bookings today for purchase orders arriving from suppliers." />
        <KpiTile label="Outbound today" value={totals.outbound} format={(v) => f.number(Math.round(v))} icon={ArrowUpFromLine} definition="Dock bookings today for route loading and stock transfers leaving the site." />
      </KpiRow>

      <section aria-label="Sites" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ w, load, docks }) => {
          const manager = db.users.find((u) => u.id === w.managerId)
          const crit = load.utilisation >= CAPACITY_CRITICAL
          return (
            <article key={w.code} className={cn("group relative flex flex-col gap-3 rounded-[var(--radius)] border bg-surface p-[var(--card-p)] shadow-card transition-colors hover:border-border-strong", crit && "border-critical-line/35")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/warehouses/${w.code}`} className="flex items-center gap-1.5 text-[14px] font-semibold after:absolute after:inset-0">
                    <WarehouseIcon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{w.name}</span>
                  </Link>
                  <p className="num text-[12px] text-muted-foreground">
                    {w.code} · {w.city}, {w.state}
                  </p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className={cn("num relative z-[1] text-[24px] leading-none font-semibold", crit ? "text-critical-fg" : load.utilisation >= CAPACITY_WARNING ? "text-warning-fg" : "")}>
                      {f.percent0(load.utilisation)}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    {f.number(load.occupied)} of {f.number(load.positions)} pallet positions · {f.number(load.clientPallets)} client pallets
                  </TooltipContent>
                </Tooltip>
              </div>
              <Meter value={load.utilisation} label={`${w.name} utilisation`} />
              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <p className="text-muted-foreground">Doors busy</p>
                  <p className="num font-medium">
                    {docks.busyDocks}/{w.docks}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Inbound</p>
                  <p className="num font-medium">{docks.inbound}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Outbound</p>
                  <p className="num font-medium">{docks.outbound}</p>
                </div>
              </div>
              <div className="mt-auto flex min-h-7 flex-wrap items-center gap-2 border-t border-dashed pt-3 text-[12px]">
                {crit ? (
                  <span className="flex items-center gap-1.5 font-medium text-critical-fg">
                    <TriangleAlert className="size-3.5" /> Above {f.percent0(CAPACITY_CRITICAL)} — move slow movers out
                  </span>
                ) : docks.late + docks.noShow > 0 ? (
                  <StatusBadge vocab="dock" status={docks.noShow ? "no_show" : "late"} label={`${docks.late + docks.noShow} truck${docks.late + docks.noShow === 1 ? "" : "s"} late`} />
                ) : (
                  manager && (
                    <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                      <UserAvatar name={manager.name} hue={manager.hue} size={20} />
                      <span className="truncate">{manager.name}</span>
                    </span>
                  )
                )}
                {docks.next && (
                  <span className="num ms-auto text-muted-foreground">
                    Next {f.time(docks.next.start)}
                  </span>
                )}
              </div>
            </article>
          )
        })}
      </section>

      <div className="grid gap-[var(--gutter)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <NetworkMap />
        <Card
          title="Dock schedule"
          description={`Today at ${selected.name} · doors × hours`}
          actions={
            <div className="flex max-w-full gap-1 overflow-x-auto rounded-[10px] border bg-surface-sunken p-0.5" role="tablist" aria-label="Warehouse">
              {db.warehouses.map((w) => (
                <button
                  key={w.code}
                  type="button"
                  role="tab"
                  aria-selected={selected.code === w.code}
                  onClick={() => setWh(w.code)}
                  className={cn("h-7 shrink-0 rounded-[8px] px-2.5 text-[12.5px] font-medium text-muted-foreground max-md:h-9", selected.code === w.code && "bg-surface text-foreground shadow-card")}
                >
                  {w.short}
                </button>
              ))}
            </div>
          }
          className="min-w-0"
        >
          <DockTimeline warehouse={selected} />
        </Card>
      </div>
    </Page>
  )
}

const NEUTRAL = "#86909b"
const INFO = "#0093eb"

/** The four sites and the lanes between them; lanes carrying a transfer today are drawn solid. */
function NetworkMap() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const geo = useGeometry()
  const lanes = useMemo(() => activeLanes(db, now), [db, now])
  const lines = useMemo<MapLine[]>(() => {
    const out: MapLine[] = []
    const ws = db.warehouses
    for (let i = 0; i < ws.length; i++)
      for (let j = i + 1; j < ws.length; j++) {
        const a = ws[i]
        const b = ws[j]
        const active = lanes.find((l) => (l.from === a.code && l.to === b.code) || (l.from === b.code && l.to === a.code))
        const leg = geo?.lanes[`${a.code}>${b.code}`] ?? geo?.lanes[`${b.code}>${a.code}`]
        const coords: LngLat[] = leg ? (decodePolyline(leg.p) as LngLat[]) : estimatedPath(a.lngLat, b.lngLat)
        out.push({ id: `${a.code}-${b.code}`, coords, color: active ? INFO : NEUTRAL, dashed: !active, width: active ? 4 : 2 })
      }
    return out
  }, [db.warehouses, lanes, geo])
  return (
    <Card title="Network" description="Sites and the transfer lanes between them" flush className="min-w-0">
      <RouteMap className="h-[300px] border-y xl:h-[340px]" lines={lines} points={db.warehouses.map((w) => ({ id: w.code, lngLat: w.lngLat, kind: "warehouse", label: w.short }))} label="Map of the four warehouses and the transfer lanes between them" padding={56} />
      <div className="p-[var(--card-p)]">
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground" aria-label="Map legend">
          <li className="flex items-center gap-1.5">
            <span className="h-1 w-5 rounded-full bg-info-line" /> Transfer moving today
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-0 w-5 border-t-2 border-dashed border-neutral-line" /> Lane, no traffic today
          </li>
        </ul>
        {lanes.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No transfers between sites today. Stock moves between warehouses show up here as soon as one is dispatched.</p>
        ) : (
          <ul className="divide-y divide-dashed">
            {lanes.map((l) => (
              <li key={`${l.from}>${l.to}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 text-[13px] first:pt-0 last:pb-0">
                <EntityLink type="warehouse" id={l.from}>
                  {db.warehouses.find((w) => w.code === l.from)?.short}
                </EntityLink>
                <ArrowRight className="size-3.5 text-faint-foreground rtl:-scale-x-100" aria-label="to" />
                <EntityLink type="warehouse" id={l.to}>
                  {db.warehouses.find((w) => w.code === l.to)?.short}
                </EntityLink>
                <span className="ms-auto flex flex-wrap items-center gap-1.5">
                  {l.transfers.map((t) => (
                    <EntityLink key={t} type="transfer" id={t} />
                  ))}
                  <StatusBadge vocab="transfer" status={l.moving ? "in_transit" : "completed"} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[12px] text-faint-foreground">
          Updated {f.time(now)} · lanes follow the committed road network
        </p>
      </div>
    </Card>
  )
}

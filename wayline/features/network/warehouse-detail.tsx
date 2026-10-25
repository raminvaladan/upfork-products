"use client"

import Link from "next/link"
import { useMemo, useRef } from "react"
import { parseAsString, useQueryState } from "nuqs"
import type { ColumnDef } from "@tanstack/react-table"
import { ArrowRight, Boxes, Clock3, Crosshair, DoorOpen, Gauge, PackageOpen, Pencil, Search, Timer, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, Timeline, neighbours, type TimelineItem } from "@/components/system/detail"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { Meter } from "@/components/system/charts"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { canonical } from "@/lib/domain/ids"
import { ROLES } from "@/lib/data/seed/catalog"
import { allStockRows, warehouseLoad, type StockRow } from "@/lib/data/selectors/metrics"
import { dockDwell, dockSummary, floorPlan, pickRate, staffOnShift } from "@/lib/data/selectors/network"
import { CAPACITY_CRITICAL, CAPACITY_WARNING } from "@/lib/domain/thresholds"
import { STOCK_HEALTH, type Family, type StockHealth } from "@/lib/domain/status"
import { cn } from "@/lib/utils"
import { LinkifyAll } from "@/features/settings/shared"
import { DockTimeline } from "./dock-timeline"
import { FloorPlanView } from "./floor-plan"

export function WarehouseDetail({ id: raw }: { id: string }) {
  const code = canonical(raw)
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const w = db.warehouses.find((x) => x.code === code)
  const canWrite = useCan("Warehouses", "write")
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("inventory").withOptions({ history: "replace" }))
  const [sku, setSku] = useQueryState("sku", { history: "replace" })
  const planRef = useRef<HTMLDivElement>(null)
  useCrumbs([{ label: "Warehouses", href: "/warehouses" }, { label: w?.name ?? code }])
  const ids = useMemo(() => db.warehouses.map((x) => x.code), [db.warehouses])
  const [prev, next] = neighbours(ids, code)

  if (!w)
    return (
      <Page>
        <EmptyState
          icon={WarehouseIcon}
          title={`Warehouse ${code} doesn't exist`}
          description="The code may have a typo, or the site was added in another browser."
          action={
            <Button asChild>
              <Link href="/warehouses">
                <Search /> All warehouses
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const load = warehouseLoad(db, w)
  const docks = dockSummary(db, w.code, now)
  const picks = pickRate(db, w.code, now)
  const dwell = dockDwell(db, w.code, now)
  const manager = db.users.find((u) => u.id === w.managerId)
  const crit = load.utilisation >= CAPACITY_CRITICAL
  const locate = (s: string) => {
    setSku(s)
    planRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <Page>
      <PageHeader
        id={w.code}
        title={w.name}
        meta={
          <>
            <span>
              {w.street}, {w.city}, {w.state} {w.zip}
            </span>
            <MetaSep />
            <span>{w.hours}</span>
            <MetaSep />
            <span className={cn("num font-medium", crit ? "text-critical-fg" : load.utilisation >= CAPACITY_WARNING ? "text-warning-fg" : "text-foreground")}>{f.percent0(load.utilisation)} full</span>
          </>
        }
        actions={
          <RecordActions type="warehouse" id={w.code} label={w.name} prev={prev} next={next}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button variant="outline" asChild={canWrite} disabled={!canWrite}>
                    {canWrite ? (
                      <Link href={`/warehouses/${w.code}/edit`}>
                        <Pencil /> Edit
                      </Link>
                    ) : (
                      <>
                        <Pencil /> Edit
                      </>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              {!canWrite && <TooltipContent>Your role can&apos;t edit warehouses</TooltipContent>}
            </Tooltip>
          </RecordActions>
        }
      />

      {crit && (
        <InlineAlert tone="warning" title={`${w.name} is at ${f.percent0(load.utilisation)} of its pallet positions`}>
          {f.number(load.occupied)} of {f.number(load.positions)} positions are occupied. Above {f.percent0(CAPACITY_CRITICAL)}, putaway slows down and inbound trucks wait — move slow movers to another site.{" "}
          <Link href={`/exceptions?x=${encodeURIComponent(`EX-CAP-${w.code}`)}`} className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-signal-ink hover:underline">
            Open the exception <ArrowRight className="size-3.5 rtl:-scale-x-100" />
          </Link>
        </InlineAlert>
      )}

      <KpiRow>
        <KpiTile
          label="Utilisation"
          value={load.utilisation}
          format={(v) => f.percent0(v)}
          tone={crit ? "critical" : load.utilisation >= CAPACITY_WARNING ? "warning" : "default"}
          icon={Gauge}
          footnote={
            <span className="num">
              {f.number(load.occupied)} / {f.number(load.positions)} positions
            </span>
          }
          definition="Occupied pallet positions ÷ total pallet positions. Occupied = our SKUs' pallets (⌈on hand ÷ units per pallet⌉) plus client storage pallets."
        />
        <KpiTile
          label="Inbound / outbound today"
          value={docks.inbound + docks.outbound}
          format={() => `${docks.inbound} / ${docks.outbound}`}
          icon={DoorOpen}
          footnote={docks.late + docks.noShow ? <span className="num text-warning-fg">{docks.late + docks.noShow} late or no-show</span> : <span className="num">{docks.busyDocks} of {w.docks} doors busy now</span>}
          definition="Dock bookings today: inbound purchase orders / outbound route loads and transfers."
        />
        <KpiTile
          label="Pick rate"
          value={picks.perHour}
          format={(v) => f.number1(v)}
          unit="lines/h"
          icon={PackageOpen}
          footnote={<span className="num">{f.number(picks.lines)} lines since 05:00</span>}
          definition="Order lines picked for routes that left this warehouse today ÷ hours since the 05:00 shift start. Simulated from today's routes."
        />
        <KpiTile
          label="Dock dwell time"
          value={dwell.minutes}
          format={(v) => (dwell.visits ? f.duration(v) : "—")}
          icon={Timer}
          footnote={<span className="num">{dwell.visits} finished visits today</span>}
          definition="Mean minutes from a truck reaching the door to the load or unload finishing, over today's finished visits."
        />
      </KpiRow>

      <div ref={planRef} className="scroll-mt-20">
        <Card title="Floor plan" description={`${w.zones.length} zones · each square is a bay; its shade is the share of levels holding a pallet`}>
          <FloorPlanView warehouse={w} sku={sku} onSku={setSku} />
        </Card>
      </div>

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-3">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="inventory">
              <Boxes /> Inventory
            </TabsTrigger>
            <TabsTrigger value="docks">
              <DoorOpen /> Dock schedule
            </TabsTrigger>
            <TabsTrigger value="activity">
              <Clock3 /> Activity
            </TabsTrigger>
          </TabsList>
          <TabsContent value="inventory" className="min-w-0">
            {tab === "inventory" && <InventoryTab code={w.code} onLocate={locate} />}
          </TabsContent>
          <TabsContent value="docks" className="min-w-0">
            <Card title="Dock schedule" description={`${w.docks} doors · ${Math.ceil(w.docks / 2)} inbound, ${w.docks - Math.ceil(w.docks / 2)} outbound`}>
              <DockTimeline warehouse={w} />
            </Card>
          </TabsContent>
          <TabsContent value="activity" className="min-w-0">
            <WarehouseActivity code={w.code} />
          </TabsContent>
        </Tabs>

        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          <StaffCard code={w.code} />
          <Card title="Site">
            <Facts
              rows={[
                ["Manager", manager ? <EntityLink key="m" type="user" id={manager.id} preview={false}>{manager.name}</EntityLink> : "—"],
                ["Phone", <a key="p" href={`tel:${w.phone.replace(/[^\d+]/g, "")}`} className="num hover:underline">{w.phone}</a>],
                ["Hours", w.hours],
                ["Doors", <span key="d" className="num">{w.docks} · {w.docks - Math.ceil(w.docks / 2)} outbound</span>],
                ["Positions", <span key="pos" className="num">{f.number(load.positions)}</span>],
                ["Client storage", <span key="cs" className="num">{f.number(load.clientPallets)} pallets</span>],
                ["SKUs stocked", <span key="sk" className="num">{f.number(load.skus)}</span>],
                ["Opened", f.date(w.openedAt)],
              ]}
            />
          </Card>
          <ZonesCard code={w.code} />
        </aside>
      </div>
    </Page>
  )
}

function ZonesCard({ code }: { code: string }) {
  const db = useDb()
  const f = useFormat()
  const w = db.warehouses.find((x) => x.code === code)!
  const plan = floorPlan(db, w)
  return (
    <Card title="Zones" description="Occupied ÷ positions per zone">
      <ul className="space-y-3">
        {plan.zones.map((z) => {
          const u = z.positions ? z.occupied / z.positions : 0
          return (
            <li key={z.zone.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-[12.5px]">
                <span className="truncate">
                  <span className="num font-semibold">{z.zone.id}</span> {z.zone.name}
                </span>
                <span className="num shrink-0 text-muted-foreground">
                  {f.number(z.occupied)}/{f.number(z.positions)} · <span className={cn("font-medium", u >= CAPACITY_CRITICAL ? "text-critical-fg" : "text-foreground")}>{f.percent0(u)}</span>
                </span>
              </div>
              <Meter value={u} size="sm" label={`${z.zone.name} utilisation`} />
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function StaffCard({ code }: { code: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const w = db.warehouses.find((x) => x.code === code)!
  const { staff, drivers } = useMemo(() => staffOnShift(db, w, now), [db, w, now])
  return (
    <Card title="On shift" description={`${staff.length} staff · ${drivers.length} drivers working now`}>
      <ul className="space-y-2.5">
        {staff.map((u) => (
          <li key={u.id} className="flex items-center gap-2.5">
            <UserAvatar name={u.name} hue={u.hue} size={28} />
            <div className="min-w-0 flex-1">
              <EntityLink type="user" id={u.id} preview={false} className="block truncate text-[13px] text-foreground">
                {u.name}
              </EntityLink>
              <p className="truncate text-[12px] text-muted-foreground">{u.title}</p>
            </div>
            <span className="micro text-faint-foreground">{ROLES[u.role].label}</span>
          </li>
        ))}
      </ul>
      {drivers.length > 0 && (
        <>
          <p className="micro mt-4 mb-2 text-faint-foreground">Drivers</p>
          <ul className="space-y-2">
            {drivers.slice(0, 8).map(({ driver, status }) => (
              <li key={driver.id} className="flex items-center gap-2.5">
                <UserAvatar name={driver.name} hue={driver.hue} size={24} />
                <EntityLink type="driver" id={driver.id} className="min-w-0 flex-1 truncate text-[13px] font-normal text-foreground">
                  {driver.name}
                </EntityLink>
                {status.vehicle && <EntityLink type="vehicle" id={status.vehicle.id} className="text-[12px]" />}
                <StatusBadge vocab="driver" status={status.status} />
              </li>
            ))}
          </ul>
          {drivers.length > 8 && (
            <Link href={`/drivers?home=${code}`} className="mt-2 inline-block text-[12.5px] font-medium text-signal-ink hover:underline">
              +{drivers.length - 8} more drivers
            </Link>
          )}
        </>
      )}
      {staff.length === 0 && drivers.length === 0 && <p className="text-[13px] text-muted-foreground">Nobody is clocked in here right now.</p>}
    </Card>
  )
}

const HEALTH_ORDER: StockHealth[] = ["out", "low", "watch", "healthy"]

function InventoryTab({ code, onLocate }: { code: string; onLocate: (sku: string) => void }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const rows = useMemo(() => allStockRows(db, now).filter((r) => r.level.warehouse === code), [db, now, code])
  const views: Array<ViewDef<StockRow>> = [
    { id: "all", label: "All" },
    { id: "attention", label: "Low & out", filter: (r) => r.health === "low" || r.health === "out" },
    { id: "inbound", label: "Inbound", filter: (r) => r.inbound > 0 },
    { id: "empty", label: "Not stocked", filter: (r) => r.onHand === 0 },
  ]
  const filters: Array<FilterDef<StockRow>> = [
    { id: "health", label: "Health", options: HEALTH_ORDER.map((h) => ({ value: h, label: STOCK_HEALTH[h].label, count: rows.filter((r) => r.health === h).length })), match: (r, v) => v.includes(r.health) },
    { id: "category", label: "Category", options: [...new Set(rows.map((r) => r.product.category))].sort().map((c) => ({ value: c, label: c })), match: (r, v) => v.includes(r.product.category) },
  ]
  const columns = useMemo<Array<ColumnDef<StockRow, unknown>>>(
    () => [
      {
        id: "product",
        accessorFn: (r) => r.product.name,
        header: "Product",
        meta: { sticky: "start", width: 240, label: "Product", csv: (r) => r.product.name },
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <ProductGlyph icon={row.original.product.icon} category={row.original.product.category} size={30} />
            <div className="min-w-0">
              <Link href={`/products/${row.original.product.sku}`} className="block max-w-[180px] truncate font-medium hover:underline">
                {row.original.product.name}
              </Link>
              <span className="num text-[11.5px] text-muted-foreground">{row.original.product.sku}</span>
            </div>
          </div>
        ),
      },
      { id: "health", accessorFn: (r) => HEALTH_ORDER.indexOf(r.health), header: "Health", meta: { width: 130, label: "Health", csv: (r) => STOCK_HEALTH[r.health].label }, cell: ({ row }) => <StatusBadge vocab="stock" status={row.original.health} /> },
      { id: "onHand", accessorFn: (r) => r.onHand, header: "On hand", meta: { width: 100, align: "end", label: "On hand" }, cell: ({ row }) => <span className="num">{f.number(row.original.onHand)}</span> },
      { id: "reserved", accessorFn: (r) => r.reserved, header: "Reserved", meta: { width: 100, align: "end", label: "Reserved" }, cell: ({ row }) => <span className="num text-muted-foreground">{f.number(row.original.reserved)}</span> },
      {
        id: "available",
        accessorFn: (r) => r.available,
        header: "Available",
        meta: { width: 100, align: "end", label: "Available" },
        cell: ({ row }) => <span className={cn("num font-medium", row.original.available <= 0 && "text-critical-fg")}>{f.number(row.original.available)}</span>,
      },
      {
        id: "bins",
        accessorFn: (r) => r.level.bins[0]?.bin ?? "",
        header: "Bins",
        meta: { width: 150, label: "Bins", csv: (r) => r.level.bins.map((b) => b.bin).join(" ") },
        cell: ({ row }) => {
          const bins = row.original.level.bins.filter((b) => b.qty > 0)
          return bins.length ? (
            <span className="num text-[12.5px]">
              {bins[0].bin}
              {bins.length > 1 && <span className="text-faint-foreground"> +{bins.length - 1}</span>}
            </span>
          ) : (
            <span className="text-faint-foreground">—</span>
          )
        },
      },
      {
        id: "cover",
        accessorFn: (r) => (Number.isFinite(r.daysOfCover) ? r.daysOfCover : 9999),
        header: "Cover",
        meta: { width: 90, align: "end", label: "Days of cover", csv: (r) => (Number.isFinite(r.daysOfCover) ? r.daysOfCover.toFixed(1) : "") },
        cell: ({ row }) => <span className="num text-muted-foreground">{Number.isFinite(row.original.daysOfCover) ? `${f.number1(row.original.daysOfCover)} d` : "—"}</span>,
      },
      {
        id: "inbound",
        accessorFn: (r) => r.inbound,
        header: "Inbound",
        meta: { width: 150, label: "Inbound", csv: (r) => r.inbound },
        cell: ({ row }) =>
          row.original.nextInbound ? (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="num">+{f.number(row.original.inbound)}</span>
              <EntityLink type={row.original.nextInbound.type} id={row.original.nextInbound.ref} className="text-[12px]" />
            </span>
          ) : (
            <span className="text-faint-foreground">—</span>
          ),
      },
      { id: "value", accessorFn: (r) => r.value, header: "Value", meta: { width: 110, align: "end", label: "Value", csv: (r) => r.value.toFixed(2) }, cell: ({ row }) => <span className="num">{f.money0(row.original.value)}</span> },
      {
        id: "locate",
        header: "",
        enableSorting: false,
        meta: { width: 92, align: "end", label: "Actions" },
        cell: ({ row }) =>
          row.original.onHand > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => onLocate(row.original.product.sku)} aria-label={`Locate ${row.original.product.name} on the floor plan`}>
              <Crosshair /> Locate
            </Button>
          ) : null,
      },
    ],
    [f, onLocate],
  )
  return (
    <DataTable
      id="warehouse-stock"
      data={rows}
      columns={columns}
      getRowId={(r) => r.level.sku}
      rowHref={(r) => `/products/${r.product.sku}`}
      searchPlaceholder="Product, SKU or bin"
      search={(r, q) => r.product.name.toLowerCase().includes(q) || r.product.sku.toLowerCase().includes(q) || r.level.bins.some((b) => b.bin.toLowerCase().includes(q))}
      filters={filters}
      views={views}
      initialSort={[{ id: "health", desc: false }]}
      exportName={`stock-${code}`}
      empty={{ icon: Boxes, title: "Nothing stocked here yet", description: "Receive a purchase order or a transfer into this warehouse and its stock shows up here, bin by bin." }}
      mobileCard={(r) => (
        <div className="flex items-center gap-2.5">
          <ProductGlyph icon={r.product.icon} category={r.product.category} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{r.product.name}</p>
            <p className="num text-[12px] text-muted-foreground">
              {r.product.sku} · {f.number(r.available)} available
            </p>
          </div>
          <StatusBadge vocab="stock" status={r.health} />
        </div>
      )}
    />
  )
}

function WarehouseActivity({ code }: { code: string }) {
  const db = useDb()
  const users = useMemo(() => new Map(db.users.map((u) => [u.id, u])), [db.users])
  const items = useMemo<TimelineItem[]>(() => {
    const pos = new Set(db.pos.filter((p) => p.warehouse === code).map((p) => p.id))
    const adj = new Set(db.adjustments.filter((a) => a.warehouse === code).map((a) => a.id))
    return db.activity
      .filter((e) => (e.entity.type === "warehouse" && e.entity.id === code) || e.summary.includes(code) || (e.entity.type === "po" && pos.has(e.entity.id)) || (e.entity.type === "adjustment" && adj.has(e.entity.id)))
      .slice(0, 40)
      .map((e) => ({
        id: e.id,
        at: e.at,
        title: <LinkifyAll text={e.summary} users={users} />,
        detail: e.diff?.length ? (
          <span className="flex flex-wrap gap-x-3">
            {e.diff.map((d) => (
              <span key={d.field}>
                {d.field}: <span className="line-through decoration-critical-line/60">{d.from}</span> → <span className="font-medium text-foreground">{d.to}</span>
              </span>
            ))}
          </span>
        ) : undefined,
        family: (e.action.includes("resched") || e.action.includes("late") ? "warning" : e.action.includes("received") || e.action.includes("checked in") ? "success" : "info") as Family,
        actor: e.actor === "system" ? undefined : e.actor,
      }))
  }, [db, code, users])
  return (
    <Card title="Activity" description="Receipts, transfers, adjustments and dock changes at this site">
      <Timeline items={items} empty="Nothing recorded here yet. Dock moves, receipts and transfers will appear as they happen." />
    </Card>
  )
}

"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ArrowRight, Building, ClipboardList, HeartPulse, Pencil, Plus, Search, Target, Timer, Wallet } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { ActivityCard, RecordActions, neighbours } from "@/components/system/detail"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { Bullet, Meter, StackedBar } from "@/components/system/charts"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { RouteMap, type MapLine, type MapPoint } from "@/components/map/route-map"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { canonical } from "@/lib/domain/ids"
import { clientDelivery, clientStats } from "@/lib/data/selectors/metrics"
import { ix_, orderStatus, orderTotal } from "@/lib/data/selectors/ops"
import { clientDocuments, clientHealth, clientOrders, clientRevenueWeeks, clientServiceMix } from "@/lib/data/selectors/network"
import { DORMANT_DAYS, ON_TIME_TARGET } from "@/lib/domain/thresholds"
import { SITE_BY_ID, type LngLat } from "@/lib/data/network"
import { pairPath, useGeometry } from "@/lib/map/use-geometry"
import type { Client, ServiceLevel } from "@/lib/domain/types"
import type { Family } from "@/lib/domain/status"
import { updateClientSla } from "@/lib/api-network"
import { cn } from "@/lib/utils"
import { DAY } from "@/lib/data/time"
import { WeeklyRevenueChart } from "./charts"
import { ContactsCard, DocumentsCard, HealthBadge, MiniStat, NotesCard, SERVICE_LABEL } from "./shared"

const SERVICE_FAMILY: Record<ServiceLevel, Family> = { same_day: "info", next_day: "planned", standard: "neutral", scheduled: "success" }

export function ClientDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const c = db.clients.find((x) => x.id === id)
  const canWrite = useCan("Clients & suppliers", "write")
  const canOrder = useCan("Orders", "create")
  const [slaOpen, setSlaOpen] = useState(false)
  useCrumbs([{ label: "Clients", href: "/clients" }, { label: c?.name ?? id }])
  const ids = useMemo(() => db.clients.map((x) => x.id), [db.clients])
  const [prev, next] = neighbours(ids, id)

  if (!c)
    return (
      <Page>
        <EmptyState
          icon={Building}
          title={`Client ${id} doesn't exist`}
          description="It may have been added in another browser, or the link has a typo."
          action={
            <Button asChild>
              <Link href={`/clients?clients_q=${encodeURIComponent(raw)}`}>
                <Search /> Search clients
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const stats = clientStats(db, c, now)
  const delivery = clientDelivery(db, c, now, 60)
  const health = clientHealth(db, c, now)
  const orders = clientOrders(db, c, now)
  const manager = db.users.find((u) => u.id === c.accountManager)
  const dormant = stats.state === "dormant"

  return (
    <Page>
      <PageHeader
        id={c.id}
        title={
          <span className="flex items-center gap-3">
            <UserAvatar name={c.name} hue={c.hue} size={36} className="rounded-[11px]" />
            {c.name}
          </span>
        }
        badge={
          <>
            <StatusBadge vocab="client" status={stats.state} size="md" />
            <span className="micro rounded-full border px-2 py-0.5 text-muted-foreground">{c.tier}</span>
          </>
        }
        meta={
          <>
            <span>{c.industry}</span>
            <MetaSep />
            <span>{c.terms}</span>
            <MetaSep />
            <span>Client since {f.date(c.createdAt)}</span>
          </>
        }
        actions={
          <RecordActions type="client" id={c.id} label={c.name} prev={prev} next={next}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button asChild={canOrder} disabled={!canOrder}>
                    {canOrder ? (
                      <Link href={`/orders/new?client=${c.id}`}>
                        <Plus /> New order
                      </Link>
                    ) : (
                      <>
                        <Plus /> New order
                      </>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              {!canOrder && <TooltipContent>Your role can&apos;t create orders</TooltipContent>}
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button variant="outline" size="icon" asChild={canWrite} disabled={!canWrite} aria-label="Edit client">
                    {canWrite ? (
                      <Link href={`/clients/${c.id}/edit`}>
                        <Pencil />
                      </Link>
                    ) : (
                      <Pencil />
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{canWrite ? "Edit client" : "Your role can't edit clients"}</TooltipContent>
            </Tooltip>
          </RecordActions>
        }
      />

      {dormant && (
        <InlineAlert
          tone="warning"
          title={`Dormant — no orders in ${DORMANT_DAYS} days`}
          action={
            canOrder ? (
              <Button size="sm" variant="outline" asChild>
                <Link href={`/orders/new?client=${c.id}`}>
                  <Plus /> Create order
                </Link>
              </Button>
            ) : undefined
          }
        >
          {orders.last ? (
            <>
              Last order <EntityLink type="order" id={orders.last.id} /> on {f.date(orders.last.createdAt)} ({f.relative(orders.last.createdAt, now)}).{" "}
            </>
          ) : (
            "This client has never ordered. "
          )}
          {c.notes || `${manager?.name ?? "The account manager"} should check in before the next quarter.`}
        </InlineAlert>
      )}

      <KpiRow>
        <KpiTile
          label="Account health"
          value={health.score}
          format={(v) => f.number(Math.round(v))}
          unit="/ 100"
          icon={HeartPulse}
          tone={health.band === "healthy" ? "success" : health.band === "watch" ? "warning" : "critical"}
          footnote={<HealthBadge band={health.band} />}
          definition="On-time delivery vs the client's SLA (50 %), order volume over the last 4 weeks vs the 4 before (30 %) and receivables (20 %). Healthy ≥ 80 · Watch 60–79 · At risk < 60."
        />
        <KpiTile label="Lifetime value" value={stats.ltv} format={(v) => f.moneyCompact(v)} exact={f.money(stats.ltv)} icon={Wallet} footnote={<span className="num">{f.number(stats.completed)} completed orders</span>} definition="Σ totals of the client's completed orders." />
        <KpiTile label="Open orders" value={stats.open} format={(v) => f.moneyCompact(v)} exact={f.money(stats.open)} icon={ClipboardList} footnote={<span className="num">{orders.all.filter((o) => { const s = orderStatus(db, o, now); return s !== "completed" && s !== "cancelled" && s !== "draft" }).length} orders in progress</span>} definition="Σ totals of the client's orders not completed, cancelled or draft." />
        <KpiTile
          label="On-time, 60 days"
          value={delivery.onTimeRate}
          format={(v) => (delivery.delivered ? f.percent(v) : "—")}
          icon={Timer}
          tone={!delivery.delivered ? "default" : delivery.onTimeRate >= c.slaTarget ? "success" : "warning"}
          footnote={<span className="num">SLA {f.percent(c.slaTarget)} · {f.number(delivery.delivered)} deliveries</span>}
          definition="The client's shipments delivered within the promised window ÷ shipments delivered, last 60 days."
        />
      </KpiRow>

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <RevenueCard client={c} />
          <SitesCard client={c} />
          <RecentOrders client={c} />
          <NotesCard entity={c.id} seedAuthor={c.accountManager} extraSeed={c.notes || undefined} />
        </div>
        <aside className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <HealthCard client={c} />
          <Card
            title="Service level"
            description="On-time against this client's target"
            actions={
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button variant="ghost" size="sm" onClick={() => setSlaOpen(true)} disabled={!canWrite}>
                      <Target /> Change
                    </Button>
                  </span>
                </TooltipTrigger>
                {!canWrite && <TooltipContent>Your role can&apos;t change SLAs</TooltipContent>}
              </Tooltip>
            }
          >
            {delivery.delivered ? (
              <Bullet value={delivery.onTimeRate} target={c.slaTarget} format={(v) => f.percent(v)} label="On-time, 60 days" />
            ) : (
              <p className="rounded-[10px] bg-surface-sunken px-3 py-2 text-[12.5px] text-muted-foreground">
                No deliveries in the last 60 days. Target <span className="num font-medium text-foreground">{f.percent(c.slaTarget)}</span>.
              </p>
            )}
            <Facts
              className="mt-3"
              rows={[
                ["Default service", SERVICE_LABEL[c.defaultService]],
                ["Network target", <span key="t" className="num">{f.percent0(ON_TIME_TARGET)}</span>],
                ["Account manager", manager ? <EntityLink key="am" type="user" id={manager.id} preview={false}>{manager.name}</EntityLink> : "—"],
              ]}
            />
          </Card>
          <ServiceMixCard client={c} />
          <ContactsCard contacts={c.contacts} />
          <DocumentsCard docs={clientDocuments(c, now)} storageKey={c.id} />
        </aside>
      </div>

      <ActivityCard type="client" id={c.id} />
      <SlaDialog client={c} open={slaOpen} onOpenChange={setSlaOpen} />
    </Page>
  )
}

function RevenueCard({ client }: { client: Client }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const weeks = useMemo(() => clientRevenueWeeks(db, client, now, 12), [db, client, now])
  const total = weeks.reduce((a, w) => a + w.revenue, 0)
  const ordersN = weeks.reduce((a, w) => a + w.orders, 0)
  const last4 = weeks.slice(-4).reduce((a, w) => a + w.revenue, 0)
  const prev4 = weeks.slice(-8, -4).reduce((a, w) => a + w.revenue, 0)
  return (
    <Card title="Revenue" description="Completed orders per week, last 12 weeks (by delivery window)">
      {total === 0 ? (
        <EmptyState icon={Wallet} title="No completed orders in 12 weeks" description="Revenue appears here week by week as this client's orders are delivered." className="py-8" />
      ) : (
        <>
          <div className="h-[230px]">
            <WeeklyRevenueChart data={weeks} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 border-t pt-3">
            <MiniStat label="12 weeks" value={f.moneyCompact(total)} hint={`${f.number(ordersN)} orders`} />
            <MiniStat label="Average week" value={f.moneyCompact(total / 12)} />
            <MiniStat label="Last 4 weeks" value={f.moneyCompact(last4)} hint={prev4 ? `${last4 >= prev4 ? "+" : "−"}${f.percent0(Math.abs(last4 - prev4) / prev4)} vs the 4 before` : undefined} />
          </div>
        </>
      )}
    </Card>
  )
}

function SitesCard({ client }: { client: Client }) {
  const db = useDb()
  const now = useNow(60_000)
  const geo = useGeometry()
  const ix = ix_(db, now)
  const sites = client.sites.map((s) => SITE_BY_ID.get(s)).filter((s): s is NonNullable<typeof s> => !!s)
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const o of ix.ordersByClient.get(client.id) ?? []) if (o.createdAt >= now - DORMANT_DAYS * DAY && o.status !== "cancelled") m.set(o.site, (m.get(o.site) ?? 0) + 1)
    return m
  }, [ix, client.id, now])
  const whs = [...new Set(sites.map((s) => s.wh))].map((code) => db.warehouses.find((w) => w.code === code)).filter((w): w is NonNullable<typeof w> => !!w)
  const lines: MapLine[] = sites.map((s) => {
    const p = pairPath(geo, s.wh, s.id)
    return { id: s.id, coords: p.coords as LngLat[], color: "#0093eb", dashed: p.estimated, width: 2.5 }
  })
  const points: MapPoint[] = [...whs.map((w) => ({ id: w.code, lngLat: w.lngLat, kind: "warehouse" as const, label: w.short })), ...sites.map((s, i) => ({ id: s.id, lngLat: s.lngLat, kind: "stop" as const, label: String(i + 1) }))]
  return (
    <Card title="Delivery locations" description={`${sites.length} site${sites.length === 1 ? "" : "s"} · lines show the road from the warehouse that serves each one`} flush>
      {sites.length === 0 ? (
        <EmptyState icon={Building} title="No delivery sites yet" description="Sites are added from the client's orders — the first order to a new address creates one." className="py-8" />
      ) : (
        <>
          <RouteMap className="h-[280px] border-y" lines={lines} points={points} label={`Map of ${client.name}'s delivery sites`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <thead>
                <tr className="border-b bg-surface-sunken text-[12px] text-muted-foreground">
                  <th className="w-10 px-[var(--card-p)] py-2 text-start font-medium">#</th>
                  <th className="px-3 py-2 text-start font-medium">Address</th>
                  <th className="px-3 py-2 text-start font-medium">Served from</th>
                  <th className="px-[var(--card-p)] py-2 text-end font-medium">Orders, {DORMANT_DAYS} days</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((s, i) => (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="num px-[var(--card-p)] py-2.5 text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{s.street}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {s.area} · {s.city}, {s.state} {s.zip}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <EntityLink type="warehouse" id={s.wh}>
                        {db.warehouses.find((w) => w.code === s.wh)?.name ?? s.wh}
                      </EntityLink>
                    </td>
                    <td className="num px-[var(--card-p)] py-2.5 text-end">{counts.get(s.id) ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  )
}

function RecentOrders({ client }: { client: Client }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { recent, last, all } = clientOrders(db, client, now)
  const shown = recent.slice(0, 10)
  return (
    <Card
      title="Recent orders"
      description={`Last ${DORMANT_DAYS} days · ${recent.length} order${recent.length === 1 ? "" : "s"}`}
      flush
      actions={
        all.length > 0 ? (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/orders?orders_q=${encodeURIComponent(client.name)}`}>
              All orders <ArrowRight className="rtl:-scale-x-100" />
            </Link>
          </Button>
        ) : undefined
      }
    >
      {shown.length === 0 ? (
        <div className="border-t px-[var(--card-p)] py-8 text-center">
          <ClipboardList className="mx-auto size-5 text-faint-foreground" />
          <p className="mt-2 font-medium">No orders in the last {DORMANT_DAYS} days</p>
          <p className="mx-auto mt-1 max-w-[46ch] text-[13px] text-muted-foreground">
            {last ? (
              <>
                The last one was <EntityLink type="order" id={last.id} /> on {f.date(last.createdAt)}. Orders placed through the portal, the API or by hand appear here.
              </>
            ) : (
              "Orders placed through the portal, the API or by hand appear here."
            )}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-[13px]">
            <thead>
              <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                <th className="px-[var(--card-p)] py-2 text-start font-medium">Order</th>
                <th className="px-3 py-2 text-start font-medium">Status</th>
                <th className="px-3 py-2 text-start font-medium">Deliver to</th>
                <th className="px-3 py-2 text-start font-medium">Window</th>
                <th className="px-[var(--card-p)] py-2 text-end font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => {
                const st = orderStatus(db, o, now)
                return (
                  <tr key={o.id} className="border-b last:border-0 hover:bg-accent/60" style={{ height: "calc(var(--row-h) - 6px)" }}>
                    <td className="px-[var(--card-p)]">
                      <EntityLink type="order" id={o.id} className={cn(st === "cancelled" && "line-through")} />
                    </td>
                    <td className="px-3">
                      <StatusBadge vocab="order" status={st} />
                    </td>
                    <td className="px-3 text-muted-foreground">{SITE_BY_ID.get(o.site)?.area}</td>
                    <td className="num px-3 whitespace-nowrap">
                      <span className="text-muted-foreground">{f.day(o.windowFrom, now).replace(/, \d{4}$/, "")}</span> {f.window(o.windowFrom, o.windowTo)}
                    </td>
                    <td className="num px-[var(--card-p)] text-end font-medium">{f.money(orderTotal(o))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function HealthCard({ client }: { client: Client }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const h = clientHealth(db, client, now)
  const rows = [
    { label: "On-time vs SLA", weight: "50 %", value: h.parts.onTime, hint: h.delivered ? `${f.percent(h.onTime)} against ${f.percent(client.slaTarget)}` : "No deliveries in 60 days" },
    { label: "Volume trend", weight: "30 %", value: h.parts.volume, hint: `${h.recentOrders} completed orders in 4 weeks vs ${h.previousOrders} before` },
    { label: "Receivables", weight: "20 %", value: h.parts.payment, hint: h.receivables.overdue ? `${h.receivables.overdue} overdue invoice${h.receivables.overdue === 1 ? "" : "s"} · ${f.money0(h.receivables.overdueValue)} · oldest ${h.receivables.oldestDays} days` : `Nothing overdue · ${h.receivables.terms}` },
  ]
  return (
    <Card title="Account health" description="How the score is made">
      <div className="flex items-center gap-3">
        <p className={cn("num text-[40px] leading-none font-semibold tracking-[-0.03em]", h.band === "healthy" ? "text-success-fg" : h.band === "watch" ? "text-warning-fg" : "text-critical-fg")}>{h.score}</p>
        <div>
          <HealthBadge band={h.band} size="md" />
          <p className="mt-1 text-[12px] text-muted-foreground">out of 100</p>
        </div>
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-[12.5px]">
              <span className="font-medium">
                {r.label} <span className="font-normal text-faint-foreground">· {r.weight}</span>
              </span>
              <span className="num text-muted-foreground">{Math.round(r.value * 100)}</span>
            </div>
            <Meter value={r.value} invert thresholds={[0.8, 0.6]} size="sm" label={r.label} />
            <p className="mt-1 text-[12px] text-muted-foreground">{r.hint}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-[10px] bg-surface-sunken px-3 py-2 text-[11.5px] text-muted-foreground">Receivables are sample data in this demo.</p>
    </Card>
  )
}

function ServiceMixCard({ client }: { client: Client }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const mix = clientServiceMix(db, client, now, 90)
  const total = Object.values(mix).reduce((a, b) => a + b, 0)
  return (
    <Card title="Service mix" description="Orders by service level, last 90 days">
      {total === 0 ? (
        <p className="text-[13px] text-muted-foreground">No orders in 90 days. The default service is {SERVICE_LABEL[client.defaultService].toLowerCase()}.</p>
      ) : (
        <StackedBar format={(v) => f.number(v)} segments={(Object.keys(mix) as ServiceLevel[]).map((s) => ({ key: s, label: SERVICE_LABEL[s], value: mix[s], family: SERVICE_FAMILY[s] }))} />
      )}
    </Card>
  )
}

const SLA_STEPS = [0.9, 0.92, 0.93, 0.94, 0.95, 0.96, 0.97, 0.98, 0.99, 0.995]

function SlaDialog({ client, open, onOpenChange }: { client: Client; open: boolean; onOpenChange: (o: boolean) => void }) {
  const f = useFormat()
  const db = useDb()
  const now = useNow(60_000)
  const start = Math.max(0, SLA_STEPS.findIndex((s) => Math.abs(s - client.slaTarget) < 0.0001))
  const [i, setI] = useState(start)
  const delivery = clientDelivery(db, client, now, 60)
  const target = SLA_STEPS[i]
  return (
    <Dialog open={open} onOpenChange={(o) => (o && setI(start), onOpenChange(o))}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>On-time SLA for {client.name}</DialogTitle>
          <DialogDescription>Share of shipments that must arrive inside the promised window. Exceptions and reports judge this client against it.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="sla-slider">Target</Label>
            <span className="num text-[24px] font-semibold">{f.percent(target)}</span>
          </div>
          <Slider id="sla-slider" min={0} max={SLA_STEPS.length - 1} step={1} value={[i]} onValueChange={([v]) => setI(v)} aria-label="On-time target" aria-valuetext={f.percent(target)} />
          <div className="num flex justify-between text-[11.5px] text-faint-foreground">
            <span>{f.percent0(SLA_STEPS[0])}</span>
            <span>{f.percent(SLA_STEPS[SLA_STEPS.length - 1])}</span>
          </div>
          <Bullet value={delivery.onTimeRate} target={target} format={(v) => f.percent(v)} label="Last 60 days against the new target" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={target === client.slaTarget}
            onClick={() => {
              updateClientSla(client, target)
              onOpenChange(false)
            }}
          >
            <Target /> Save target
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

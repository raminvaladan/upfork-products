"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { Building, CircleCheck, Moon, Plus, Timer, Wallet } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { clientDelivery, clientStats, orderValueOpen } from "@/lib/data/selectors/metrics"
import { clientHealth, type HealthBand } from "@/lib/data/selectors/network"
import { CLIENT_STATE } from "@/lib/domain/status"
import { DORMANT_DAYS, ON_TIME_TARGET } from "@/lib/domain/thresholds"
import type { Client } from "@/lib/domain/types"
import { HEALTH, HealthBadge } from "./shared"

export interface ClientRow {
  c: Client
  stats: ReturnType<typeof clientStats>
  delivery: ReturnType<typeof clientDelivery>
  health: ReturnType<typeof clientHealth>
  manager: string
}

const TIER_ORDER = { Enterprise: 0, Growth: 1, Standard: 2 } as const

export function ClientsView() {
  useCrumbs([{ label: "Network" }, { label: "Clients" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const canCreate = useCan("Clients & suppliers", "create")
  const rows = useMemo<ClientRow[]>(
    () =>
      db.clients.map((c) => ({
        c,
        stats: clientStats(db, c, now),
        delivery: clientDelivery(db, c, now, 60),
        health: clientHealth(db, c, now),
        manager: db.users.find((u) => u.id === c.accountManager)?.name ?? "—",
      })),
    [db, now],
  )
  const active = rows.filter((r) => r.stats.state === "active").length
  const dormant = rows.length - active
  const openValue = useMemo(() => orderValueOpen(db, now), [db, now])
  const delivered = rows.reduce((a, r) => a + r.delivery.delivered, 0)
  const onTime = delivered ? rows.reduce((a, r) => a + r.delivery.onTimeRate * r.delivery.delivered, 0) / delivered : 0

  const views: Array<ViewDef<ClientRow>> = [
    { id: "all", label: "All" },
    { id: "active", label: "Active", filter: (r) => r.stats.state === "active" },
    { id: "dormant", label: "Dormant", filter: (r) => r.stats.state === "dormant" },
    { id: "enterprise", label: "Enterprise", filter: (r) => r.c.tier === "Enterprise" },
  ]
  const filters: Array<FilterDef<ClientRow>> = [
    { id: "tier", label: "Tier", options: (["Enterprise", "Growth", "Standard"] as const).map((t) => ({ value: t, label: t, count: rows.filter((r) => r.c.tier === t).length })), match: (r, v) => v.includes(r.c.tier) },
    { id: "health", label: "Health", options: (Object.keys(HEALTH) as HealthBand[]).map((b) => ({ value: b, label: HEALTH[b].label, count: rows.filter((r) => r.health.band === b).length })), match: (r, v) => v.includes(r.health.band) },
    { id: "industry", label: "Industry", options: [...new Set(rows.map((r) => r.c.industry))].sort().map((i) => ({ value: i, label: i })), match: (r, v) => v.includes(r.c.industry) },
  ]

  const columns = useMemo<Array<ColumnDef<ClientRow, unknown>>>(
    () => [
      {
        id: "name",
        accessorFn: (r) => r.c.name,
        header: "Client",
        meta: { sticky: "start", width: 250, label: "Client", csv: (r) => r.c.name },
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar name={row.original.c.name} hue={row.original.c.hue} size={30} className="rounded-[9px]" />
            <div className="min-w-0">
              <Link href={`/clients/${row.original.c.id}`} className="block max-w-[190px] truncate font-medium hover:underline">
                {row.original.c.name}
              </Link>
              <span className="num text-[11.5px] text-muted-foreground">{row.original.c.id}</span>
            </div>
          </div>
        ),
      },
      { id: "state", accessorFn: (r) => r.stats.state, header: "State", meta: { width: 110, label: "State", csv: (r) => CLIENT_STATE[r.stats.state].label }, cell: ({ row }) => <StatusBadge vocab="client" status={row.original.stats.state} /> },
      { id: "health", accessorFn: (r) => r.health.score, header: "Health", meta: { width: 140, label: "Health score", csv: (r) => r.health.score }, cell: ({ row }) => <HealthBadge band={row.original.health.band} score={row.original.health.score} /> },
      { id: "tier", accessorFn: (r) => TIER_ORDER[r.c.tier], header: "Tier", meta: { width: 110, label: "Tier", csv: (r) => r.c.tier }, cell: ({ row }) => <span className="micro rounded-full border px-2 py-0.5 text-muted-foreground">{row.original.c.tier}</span> },
      { id: "ltv", accessorFn: (r) => r.stats.ltv, header: "Lifetime value", meta: { width: 130, align: "end", label: "Lifetime value", csv: (r) => r.stats.ltv.toFixed(2) }, cell: ({ row }) => <span className="num font-medium">{f.money0(row.original.stats.ltv)}</span> },
      { id: "open", accessorFn: (r) => r.stats.open, header: "Open orders", meta: { width: 120, align: "end", label: "Open order value", csv: (r) => r.stats.open.toFixed(2) }, cell: ({ row }) => <span className={cn("num", !row.original.stats.open && "text-faint-foreground")}>{f.money0(row.original.stats.open)}</span> },
      {
        id: "ontime",
        accessorFn: (r) => (r.delivery.delivered ? r.delivery.onTimeRate : -1),
        header: "On-time",
        meta: { width: 100, align: "end", label: "On-time (60 days)", csv: (r) => (r.delivery.delivered ? (r.delivery.onTimeRate * 100).toFixed(1) : "") },
        cell: ({ row }) => {
          const d = row.original.delivery
          if (!d.delivered) return <span className="text-faint-foreground">—</span>
          const ok = d.onTimeRate >= row.original.c.slaTarget
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className={cn("num font-medium", ok ? "text-success-fg" : "text-warning-fg")}>
                  {f.percent(d.onTimeRate)}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {f.number(d.delivered)} deliveries in 60 days · SLA {f.percent0(row.original.c.slaTarget)}
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        id: "last",
        accessorFn: (r) => r.stats.last,
        header: "Last order",
        meta: { width: 120, label: "Last order", csv: (r) => (r.stats.last ? new Date(r.stats.last).toISOString() : "") },
        cell: ({ row }) =>
          row.original.stats.last ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className={cn("whitespace-nowrap", row.original.stats.state === "dormant" ? "text-warning-fg" : "text-muted-foreground")}>
                  {f.relative(row.original.stats.last, now)}
                </span>
              </TooltipTrigger>
              <TooltipContent>{f.dateTime(row.original.stats.last)}</TooltipContent>
            </Tooltip>
          ) : (
            <span className="text-faint-foreground">Never</span>
          ),
      },
      { id: "industry", accessorFn: (r) => r.c.industry, header: "Industry", meta: { width: 150, label: "Industry", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.c.industry}</span> },
      { id: "manager", accessorFn: (r) => r.manager, header: "Account manager", meta: { width: 150, label: "Account manager", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.manager}</span> },
      { id: "sites", accessorFn: (r) => r.c.sites.length, header: "Sites", meta: { width: 70, align: "end", label: "Sites", hidden: true }, cell: ({ row }) => <span className="num">{row.original.c.sites.length}</span> },
      { id: "orders", accessorFn: (r) => r.stats.orders, header: "Orders", meta: { width: 80, align: "end", label: "Orders (all time)", hidden: true }, cell: ({ row }) => <span className="num">{f.number(row.original.stats.orders)}</span> },
    ],
    [f, now],
  )

  return (
    <Page>
      <PageHeader
        title="Clients"
        description="The accounts we deliver for: health, value and service against their SLA."
        actions={
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button asChild={canCreate} disabled={!canCreate}>
                  {canCreate ? (
                    <Link href="/clients/new">
                      <Plus /> Add client
                    </Link>
                  ) : (
                    <>
                      <Plus /> Add client
                    </>
                  )}
                </Button>
              </span>
            </TooltipTrigger>
            {!canCreate && <TooltipContent>Your role can&apos;t add clients</TooltipContent>}
          </Tooltip>
        }
      />
      <KpiRow>
        <KpiTile label="Active clients" value={active} format={(v) => f.number(Math.round(v))} icon={CircleCheck} footnote={<span className="num">of {rows.length} accounts</span>} definition={`Clients with an order (not cancelled) in the last ${DORMANT_DAYS} days.`} onClick={() => router.push("/clients?view=active")} />
        <KpiTile label="Dormant" value={dormant} format={(v) => f.number(Math.round(v))} icon={Moon} tone={dormant ? "warning" : "default"} footnote={<span>No orders in {DORMANT_DAYS} days</span>} definition={`Clients without an order in the last ${DORMANT_DAYS} days. Worth a call from the account manager.`} onClick={() => router.push("/clients?view=dormant")} />
        <KpiTile label="Open order value" value={openValue} format={(v) => f.moneyCompact(v)} exact={f.money(openValue)} icon={Wallet} definition="Σ totals of orders not completed, cancelled or draft — the same number as on Orders." />
        <KpiTile label="On-time, 60 days" value={onTime} format={(v) => f.percent(v)} icon={Timer} tone={onTime >= ON_TIME_TARGET ? "success" : "warning"} footnote={<span className="num">{f.number(delivered)} deliveries</span>} definition="Shipments delivered within the promised window ÷ shipments delivered, across every client, last 60 days." />
      </KpiRow>
      <DataTable
        id="clients"
        data={rows}
        columns={columns}
        getRowId={(r) => r.c.id}
        rowHref={(r) => `/clients/${r.c.id}`}
        searchPlaceholder="Client, ID, industry or contact"
        search={(r, q) => r.c.name.toLowerCase().includes(q) || r.c.id.toLowerCase().includes(q) || r.c.industry.toLowerCase().includes(q) || r.c.contacts.some((x) => x.name.toLowerCase().includes(q))}
        filters={filters}
        views={views}
        initialSort={[{ id: "ltv", desc: true }]}
        rowClassName={(r) => (r.stats.state === "dormant" ? "opacity-80" : undefined)}
        empty={{ icon: Building, title: "No clients yet", description: "Clients own delivery sites and place orders. Add your first account to start taking orders.", action: canCreate ? <Button asChild><Link href="/clients/new"><Plus /> Add client</Link></Button> : undefined }}
        mobileCard={(r) => (
          <div className="flex items-center gap-2.5">
            <UserAvatar name={r.c.name} hue={r.c.hue} size={34} className="rounded-[10px]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium">{r.c.name}</p>
              <p className="num text-[12px] text-muted-foreground">
                {f.money0(r.stats.ltv)} lifetime · {r.stats.last ? f.relative(r.stats.last, now) : "no orders"}
              </p>
            </div>
            <StatusBadge vocab="client" status={r.stats.state} />
          </div>
        )}
      />
    </Page>
  )
}

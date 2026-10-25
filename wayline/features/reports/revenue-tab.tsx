"use client"

import { useMemo } from "react"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { EntityLink } from "@/components/system/entity"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { orderValueOpen, periodStats } from "@/lib/data/selectors/metrics"
import { breakdown, orderValueStats } from "@/lib/data/selectors/reports"
import type { ServiceLevel } from "@/lib/domain/types"
import { SERVICE_LABEL } from "@/features/orders/orders-view"
import { ChartCard } from "./chart-card"
import { BarList, TrendChart } from "./charts"
import { isoDay } from "./period"
import { ReportGrid, dayLabel, relDelta, withPrevious, type TabProps } from "./shared"

const DEF = {
  revenue: "Revenue = Σ order totals (goods + delivery fee) for stops delivered in the period, booked on the route's day.",
  orders: "Orders created in the period, by creation day in network time.",
  aov: "Average order value = Σ totals of orders created in the period ÷ their count (cancelled and draft orders excluded).",
  open: "Open order value = Σ totals of orders not completed, cancelled or draft, right now.",
  client: "Delivered revenue per client in the period (top 10); share is of the period's total.",
  service: "Delivered revenue per service level in the period.",
}

export function RevenueTab({ rp }: TabProps) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { p, compare } = rp
  const cur = useMemo(() => periodStats(db, now, p.days, p.offsetDays), [db, now, p.days, p.offsetDays])
  const prev = useMemo(() => periodStats(db, now, p.days, p.offsetDays + p.days), [db, now, p.days, p.offsetDays])
  const aov = useMemo(() => orderValueStats(db, now, p.from, p.end), [db, now, p.from, p.end])
  const aovPrev = useMemo(() => orderValueStats(db, now, p.prevFrom, p.prevEnd), [db, now, p.prevFrom, p.prevEnd])
  const open = useMemo(() => orderValueOpen(db, now), [db, now])
  const byClient = useMemo(() => breakdown(db, now, p.from, p.end, "client").filter((g) => g.key).sort((a, b) => b.revenue - a.revenue), [db, now, p.from, p.end])
  const bySvc = useMemo(() => breakdown(db, now, p.from, p.end, "service").sort((a, b) => b.revenue - a.revenue), [db, now, p.from, p.end])
  const x = dayLabel(f)
  const iso = (ms: number) => isoDay(ms, db.tz)
  const pairs = withPrevious(cur.rows, prev.rows, p)
  const revenue = pairs.map(({ cur: c, prev: q }) => ({ x: c.day, y: c.revenue, prev: compare ? q?.revenue ?? null : undefined }))
  const orders = pairs.map(({ cur: c, prev: q }) => ({ x: c.day, y: c.orders, prev: compare ? q?.orders ?? null : undefined }))
  const top = byClient.slice(0, 10)
  const total = cur.revenue || 1
  const clientName = (id: string) => db.clients.find((c) => c.id === id)?.name ?? id

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <KpiRow>
        <KpiTile label="Revenue" value={cur.revenue} format={(v) => f.moneyCompact(v)} exact={f.money(cur.revenue)} delta={relDelta(cur.revenue, prev.revenue, rp, f)} spark={cur.rows.map((d) => d.revenue)} definition={DEF.revenue} />
        <KpiTile label="Orders" value={cur.orders} format={(v) => f.number(Math.round(v))} delta={relDelta(cur.orders, prev.orders, rp, f)} spark={cur.rows.map((d) => d.orders)} definition={DEF.orders} />
        <KpiTile label="Average order value" value={aov.average} format={(v) => f.money0(v)} exact={f.money(aov.average)} delta={relDelta(aov.average, aovPrev.average, rp, f)} definition={DEF.aov} footnote={<span className="num">{f.number(aov.count)} orders</span>} />
        <KpiTile label="Open order value" value={open} format={(v) => f.moneyCompact(v)} exact={f.money(open)} definition={DEF.open} footnote="right now" />
      </KpiRow>

      <ChartCard
        title="Delivered revenue"
        description={`Daily · ${rp.label}${compare ? ` vs ${rp.prevLabel}` : ""}`}
        definition={DEF.revenue}
        columns={[
          { key: "day", label: "Day", cell: (r) => f.date(r.x), csv: (r) => iso(r.x) },
          { key: "rev", label: "Revenue", align: "end", cell: (r) => f.money0(r.y), csv: (r) => r.y.toFixed(2) },
          ...(compare ? [{ key: "prev", label: "Previous period", align: "end" as const, cell: (r: (typeof revenue)[number]) => (r.prev == null ? "—" : f.money0(r.prev)), csv: (r: (typeof revenue)[number]) => (r.prev == null ? "" : r.prev.toFixed(2)) }] : []),
        ]}
        rows={revenue}
        csvName="delivered-revenue"
        height={280}
      >
        <TrendChart data={revenue} kind="area" format={(v) => f.money0(v)} axisFormat={(v) => f.moneyCompact(v)} xFormat={x} label="Revenue" />
      </ChartCard>

      <ReportGrid>
        <ChartCard
          title="Revenue by client"
          description={`Top 10 of ${byClient.length} · ${rp.label}`}
          definition={DEF.client}
          columns={[
            { key: "c", label: "Client", cell: (r) => <EntityLink type="client" id={r.key}>{clientName(r.key)}</EntityLink>, csv: (r) => `${r.key} ${clientName(r.key)}` },
            { key: "rev", label: "Revenue", align: "end", cell: (r) => f.money0(r.revenue), csv: (r) => r.revenue.toFixed(2) },
            { key: "share", label: "Share", align: "end", cell: (r) => f.percent(r.revenue / total), csv: (r) => (r.revenue / total).toFixed(4) },
            { key: "del", label: "Delivered", align: "end", cell: (r) => f.number(r.deliveries), csv: (r) => r.deliveries },
          ]}
          rows={top}
          csvName="revenue-by-client"
          height="auto"
        >
          <BarList items={top.map((g) => ({ key: g.key, label: <EntityLink type="client" id={g.key}>{clientName(g.key)}</EntityLink>, value: g.revenue, display: f.moneyCompact(g.revenue), sub: f.percent0(g.revenue / total) }))} />
        </ChartCard>
        <div className="flex flex-col gap-[var(--gutter)]">
          <ChartCard
            title="Revenue by service level"
            description={rp.label}
            definition={DEF.service}
            columns={[
              { key: "s", label: "Service", cell: (r) => SERVICE_LABEL[r.key as ServiceLevel], csv: (r) => SERVICE_LABEL[r.key as ServiceLevel] },
              { key: "rev", label: "Revenue", align: "end", cell: (r) => f.money0(r.revenue), csv: (r) => r.revenue.toFixed(2) },
              { key: "share", label: "Share", align: "end", cell: (r) => f.percent(r.revenue / total), csv: (r) => (r.revenue / total).toFixed(4) },
              { key: "per", label: "Per delivery", align: "end", cell: (r) => f.money(r.deliveries ? r.revenue / r.deliveries : 0), csv: (r) => (r.deliveries ? r.revenue / r.deliveries : 0).toFixed(2) },
            ]}
            rows={bySvc}
            csvName="revenue-by-service"
            height="auto"
          >
            <BarList items={bySvc.map((g) => ({ key: g.key, label: SERVICE_LABEL[g.key as ServiceLevel], value: g.revenue, display: f.moneyCompact(g.revenue), sub: `${f.money0(g.deliveries ? g.revenue / g.deliveries : 0)} per delivery`, color: "var(--info-line)" }))} />
          </ChartCard>
          <ChartCard
            title="Orders created"
            description={`Daily · ${rp.label}`}
            definition={DEF.orders}
            columns={[
              { key: "day", label: "Day", cell: (r) => f.date(r.x), csv: (r) => iso(r.x) },
              { key: "o", label: "Orders", align: "end", cell: (r) => f.number(r.y), csv: (r) => r.y },
              ...(compare ? [{ key: "prev", label: "Previous period", align: "end" as const, cell: (r: (typeof orders)[number]) => (r.prev == null ? "—" : f.number(r.prev)), csv: (r: (typeof orders)[number]) => r.prev ?? "" }] : []),
            ]}
            rows={orders}
            csvName="orders-created"
            height={200}
          >
            <TrendChart data={orders} kind="bar" color="var(--planned-line)" format={(v) => f.number(Math.round(v))} xFormat={x} label="Orders" />
          </ChartCard>
        </div>
      </ReportGrid>
    </div>
  )
}

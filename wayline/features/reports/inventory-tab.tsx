"use client"

import { useMemo } from "react"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { StackedBar } from "@/components/system/charts"
import { EntityLink } from "@/components/system/entity"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { healthByCategory, inventoryValue, revenueAtRisk, stockHealthCounts, turnover, turnoverByCategory } from "@/lib/data/selectors/metrics"
import { inboundByWarehouse, inventoryValueSeries } from "@/lib/data/selectors/reports"
import { STOCK_HEALTH, type StockHealth } from "@/lib/domain/status"
import { ChartCard, type Column } from "./chart-card"
import { BarList, TrendChart } from "./charts"
import { isoDay } from "./period"
import { Note, ReportGrid, dayLabel, withPrevious, type TabProps } from "./shared"

const DEF = {
  value: "Inventory value = Σ on hand × unit cost, across every warehouse, at the end of each day.",
  turnover: "Turnover = cost of goods sold in the period ÷ average inventory value over the period, scaled to a year (annualised).",
  health: "Stock health = available ÷ reorder point per product × warehouse → Healthy ≥ 1.5 · Watch 1–1.5 · Low 0–1 · Out = 0.",
  risk: "Revenue at risk = Σ open order lines for SKUs whose available stock is below what's ordered, × price.",
  inbound: "Open inbound = units on purchase orders not yet received plus transfers in transit, valued at unit cost.",
}

export function InventoryTab({ rp }: TabProps) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { p, compare } = rp
  const value = useMemo(() => inventoryValue(db), [db])
  const turn = useMemo(() => turnover(db, p.days, now), [db, p.days, now])
  const byCat = useMemo(() => turnoverByCategory(db, p.days, now), [db, p.days, now])
  const counts = useMemo(() => stockHealthCounts(db, now), [db, now])
  const health = useMemo(() => healthByCategory(db, now).sort((a, b) => a.ratio - b.ratio), [db, now])
  const risk = useMemo(() => revenueAtRisk(db, now), [db, now])
  const inbound = useMemo(() => inboundByWarehouse(db), [db])
  const series = useMemo(() => inventoryValueSeries(db, now, p.from, p.end), [db, now, p.from, p.end])
  const prevSeries = useMemo(() => (compare ? inventoryValueSeries(db, now, Math.max(p.prevFrom, p.earliest), p.prevEnd) : []), [db, now, compare, p.prevFrom, p.prevEnd, p.earliest])
  const x = dayLabel(f)
  const iso = (ms: number) => isoDay(ms, db.tz)
  const trend = withPrevious(series, prevSeries, p).map(({ cur, prev }) => ({ x: cur.day, y: cur.value, prev: compare ? prev?.value ?? null : undefined }))
  const start = series[0]?.value ?? value
  const inboundRows = db.warehouses.map((w) => ({ w, ...(inbound.get(w.code) ?? { units: 0, value: 0, skus: 0, next: null }) }))
  const inboundTotal = inboundRows.reduce((a, r) => a + r.value, 0)
  const order: StockHealth[] = ["healthy", "watch", "low", "out"]
  type HealthRow = (typeof health)[number]
  const healthCols: Array<Column<HealthRow>> = [
    { key: "c", label: "Category", cell: (r) => r.category, csv: (r) => r.category },
    { key: "h", label: "Health", cell: (r) => <StatusBadge vocab="stock" status={r.health} />, csv: (r) => STOCK_HEALTH[r.health].label },
    { key: "r", label: "Available ÷ reorder point", align: "end", cell: (r) => `${f.number1(r.ratio)}×`, csv: (r) => r.ratio.toFixed(2) },
    { key: "low", label: "Low", align: "end", cell: (r) => f.number(r.low), csv: (r) => r.low },
    { key: "out", label: "Out", align: "end", cell: (r) => f.number(r.out), csv: (r) => r.out },
  ]

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <KpiRow>
        <KpiTile
          label="Inventory value"
          value={value}
          format={(v) => f.moneyCompact(v)}
          exact={f.money(value)}
          delta={start ? { value: (value - start) / start, format: (v) => f.percent(v), title: `vs the start of the period (${f.date(p.from, false)})` } : undefined}
          spark={series.map((s) => s.value)}
          definition={DEF.value}
        />
        <KpiTile label="Turnover" value={turn.annualised} format={(v) => f.number1(v)} unit="× / yr" definition={DEF.turnover} footnote={<span className="num">annualised · last {p.days} days</span>} />
        <KpiTile label="Low or out of stock" value={counts.low + counts.out} format={(v) => f.number(Math.round(v))} unit="SKU-sites" tone={counts.out > 0 ? "critical" : counts.low > 0 ? "warning" : "default"} definition={DEF.health} footnote={<span className="num">{counts.out} out of stock</span>} />
        <KpiTile label="Revenue at risk" value={risk.total} format={(v) => f.moneyCompact(v)} exact={f.money(risk.total)} tone={risk.total > 0 ? "critical" : "default"} definition={DEF.risk} footnote={<span className="num">{risk.items.length} SKU-sites short</span>} />
      </KpiRow>
      {!p.live && <Note>Inventory figures are measured as of today; turnover covers the last {p.days} days.</Note>}

      <ChartCard
        title="Inventory value"
        description={`End of day · ${rp.label}${compare ? ` vs ${rp.prevLabel}` : ""}`}
        definition={DEF.value}
        columns={[
          { key: "day", label: "Day", cell: (r) => f.date(r.x), csv: (r) => iso(r.x) },
          { key: "v", label: "Value", align: "end", cell: (r) => f.money0(r.y), csv: (r) => r.y.toFixed(2) },
          ...(compare ? [{ key: "prev", label: "Previous period", align: "end" as const, cell: (r: (typeof trend)[number]) => (r.prev == null ? "—" : f.money0(r.prev)), csv: (r: (typeof trend)[number]) => (r.prev == null ? "" : r.prev.toFixed(2)) }] : []),
        ]}
        rows={trend}
        csvName="inventory-value"
        height={260}
      >
        <TrendChart data={trend} kind="area" color="var(--info-line)" format={(v) => f.money0(v)} axisFormat={(v) => f.moneyCompact(v)} xFormat={x} label="Inventory value" />
      </ChartCard>

      <ReportGrid>
        <ChartCard
          title="Turnover by category"
          description={`Annualised · last ${p.days} days`}
          definition={DEF.turnover}
          columns={[
            { key: "c", label: "Category", cell: (r) => r.category, csv: (r) => r.category },
            { key: "t", label: "Turnover (annualised)", align: "end", cell: (r) => `${f.number1(r.annualised)}×`, csv: (r) => r.annualised.toFixed(2) },
          ]}
          rows={byCat}
          csvName="turnover-by-category"
          height="auto"
          footer={
            <>
              Network turnover <span className="num font-medium text-foreground">{f.number1(turn.annualised)}× / yr</span> · COGS <span className="num">{f.moneyCompact(turn.cogs)}</span> on an average <span className="num">{f.moneyCompact(turn.avgValue)}</span> of stock
            </>
          }
        >
          <BarList items={byCat.map((c) => ({ key: c.category, label: c.category, value: c.annualised, display: `${f.number1(c.annualised)}×`, color: "var(--planned-line)" }))} />
        </ChartCard>
        <ChartCard
          title="Stock health"
          description="Product × warehouse, right now"
          definition={DEF.health}
          columns={healthCols}
          rows={health}
          csvName="stock-health-by-category"
          height="auto"
        >
          <StackedBar format={(v) => f.number(v)} segments={order.map((h) => ({ key: h, label: STOCK_HEALTH[h].label, value: counts[h], family: STOCK_HEALTH[h].family }))} />
          <ul className="mt-5 divide-y border-t">
            {health.map((c) => (
              <li key={c.category} className="flex items-center gap-3 py-2 text-[13px]">
                <span className="min-w-0 flex-1 truncate">{c.category}</span>
                <span className="num hidden text-[12px] text-muted-foreground sm:inline">
                  {c.low ? `${c.low} low` : ""}
                  {c.low && c.out ? " · " : ""}
                  {c.out ? <span className="text-critical-fg">{c.out} out</span> : ""}
                </span>
                <span className="num w-12 text-end">{f.number1(c.ratio)}×</span>
                <StatusBadge vocab="stock" status={c.health} />
              </li>
            ))}
          </ul>
        </ChartCard>
      </ReportGrid>

      <ChartCard
        title="Open inbound"
        description="Purchase orders and transfers on their way, by receiving warehouse"
        definition={DEF.inbound}
        columns={[
          { key: "w", label: "Warehouse", cell: (r) => <EntityLink type="warehouse" id={r.w.code}>{r.w.name}</EntityLink>, csv: (r) => r.w.code },
          { key: "u", label: "Units", align: "end", cell: (r) => f.number(r.units), csv: (r) => r.units },
          { key: "s", label: "SKUs", align: "end", cell: (r) => f.number(r.skus), csv: (r) => r.skus },
          { key: "v", label: "Value", align: "end", cell: (r) => f.money0(r.value), csv: (r) => r.value.toFixed(2) },
          { key: "n", label: "Next arrival", align: "end", cell: (r) => (r.next ? f.when(r.next, now) : "—"), csv: (r) => (r.next ? new Date(r.next).toISOString() : "") },
        ]}
        rows={inboundRows}
        csvName="open-inbound"
        height="auto"
        footer={
          <>
            Total <span className="num font-medium text-foreground">{f.money0(inboundTotal)}</span> at cost
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {inboundRows.map((r) => (
            <div key={r.w.code} className="rounded-[12px] border bg-surface-sunken/60 p-3">
              <EntityLink type="warehouse" id={r.w.code} className="text-[13px]">
                {r.w.name}
              </EntityLink>
              <p className="num mt-1 text-[20px] font-semibold">{f.moneyCompact(r.value)}</p>
              <p className="num text-[12px] text-muted-foreground">
                {f.number(r.units)} units · {r.skus} SKUs
              </p>
              <p className={`mt-1 text-[12px] ${r.next && r.next < now ? FAMILY_CLASS.warning.text : "text-muted-foreground"}`}>{r.next ? <>Next <span className="num">{f.when(r.next, now)}</span></> : "Nothing inbound"}</p>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  )
}

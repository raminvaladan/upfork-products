"use client"

import { useMemo, useState } from "react"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { StackedBar } from "@/components/system/charts"
import { EntityLink } from "@/components/system/entity"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { warehouseLoad } from "@/lib/data/selectors/metrics"
import { carrierPerformance, ledgerFlows, networkUtilisation, type FlowDay } from "@/lib/data/selectors/reports"
import { dockSummary } from "@/lib/data/selectors/network"
import { CAPACITY_CRITICAL, CAPACITY_WARNING } from "@/lib/domain/thresholds"
import { DOCK_STATUS, type DockStatus } from "@/lib/domain/status"
import { DAY } from "@/lib/data/time"
import { ChartCard, type Column } from "./chart-card"
import { BarList, StackedChart, type Series } from "./charts"
import { isoDay } from "./period"
import { ReportGrid, dayLabel, relDelta, type TabProps } from "./shared"

const DEF = {
  util: "Warehouse utilisation = occupied pallet positions (our SKUs' pallets + client storage) ÷ total pallet positions, right now.",
  received: "Units received = Σ receipt ledger entries (purchase orders received) in the period.",
  picked: "Units picked = Σ sale ledger entries (order lines picked for shipment) in the period.",
  docks: "Dock appointments booked for today: inbound purchase-order deliveries and outbound route loading and transfers.",
  flows: "Units moved per day from the stock ledger: receipts, picks, transfers in and out, adjustments (units changed) and returns.",
  carriers: "Inbound carrier on-time = purchase orders whose first receipt landed within 2 h of the expected time ÷ purchase orders received, in the period.",
}

const SERIES: Series[] = [
  { key: "receipt", label: "Receipts", color: "var(--success-line)" },
  { key: "sale", label: "Picks", color: "var(--info-line)" },
  { key: "transfer_in", label: "Transfers in", color: "var(--planned-line)" },
  { key: "transfer_out", label: "Transfers out", color: "var(--neutral-line)" },
  { key: "adjustment", label: "Adjustments", color: "var(--warning-line)" },
  { key: "return", label: "Returns", color: "var(--critical-line)" },
]

const DOCK_ORDER: DockStatus[] = ["completed", "working", "at_door", "arriving", "scheduled", "late", "no_show"]

export function WarehouseTab({ rp }: TabProps) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { p } = rp
  const [wh, setWh] = useState("all")
  const net = useMemo(() => networkUtilisation(db), [db])
  const loads = useMemo(() => db.warehouses.map((w) => ({ w, load: warehouseLoad(db, w) })), [db])
  const flows = useMemo(() => ledgerFlows(db, now, p.from, p.end, wh === "all" ? undefined : wh), [db, now, p.from, p.end, wh])
  const allFlows = useMemo(() => ledgerFlows(db, now, p.from, p.end), [db, now, p.from, p.end])
  const prevFlows = useMemo(() => ledgerFlows(db, now, Math.max(p.prevFrom, p.earliest), p.prevEnd), [db, now, p.prevFrom, p.prevEnd, p.earliest])
  const docks = useMemo(() => db.warehouses.map((w) => ({ w, s: dockSummary(db, w.code, now) })), [db, now])
  const carriers = useMemo(() => carrierPerformance(db, p.from, p.end + DAY), [db, p.from, p.end])
  const x = dayLabel(f)
  const iso = (ms: number) => isoDay(ms, db.tz)
  const sum = (rows: FlowDay[], k: keyof FlowDay) => rows.reduce((a, r) => a + r[k], 0)
  const received = sum(allFlows, "receipt")
  const picked = sum(allFlows, "sale")
  const apptTotal = docks.reduce((a, d) => a + d.s.inbound + d.s.outbound, 0)
  const late = docks.reduce((a, d) => a + d.s.late, 0)
  const noShow = docks.reduce((a, d) => a + d.s.noShow, 0)
  const states = DOCK_ORDER.map((s) => ({ key: s, label: DOCK_STATUS[s].label, value: docks.reduce((a, d) => a + d.s.list.filter((x) => x.state === s).length, 0), family: DOCK_STATUS[s].family }))
  const chartData = flows.map((d) => ({ x: d.day, receipt: d.receipt, sale: d.sale, transfer_in: d.transfer_in, transfer_out: d.transfer_out, adjustment: Math.abs(d.adjustment), return: d.return }))
  const flowCols: Array<Column<FlowDay>> = [
    { key: "day", label: "Day", cell: (r) => f.date(r.day), csv: (r) => iso(r.day) },
    ...SERIES.map((s) => ({ key: s.key, label: s.label, align: "end" as const, cell: (r: FlowDay) => f.number(r[s.key as keyof FlowDay]), csv: (r: FlowDay) => r[s.key as keyof FlowDay] })),
    { key: "net", label: "Net change", align: "end", cell: (r) => f.number(r.net), csv: (r) => r.net },
  ]
  const tone = (u: number) => (u >= CAPACITY_CRITICAL ? "var(--critical-line)" : u >= CAPACITY_WARNING ? "var(--warning-line)" : "var(--info-line)")

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <KpiRow>
        <KpiTile label="Network utilisation" value={net.utilisation} format={(v) => f.percent0(v)} definition={DEF.util} footnote={<span className="num">{f.number(net.occupied)} of {f.number(net.positions)} positions</span>} />
        <KpiTile label="Units received" value={received} format={(v) => f.compact(v)} exact={f.number(received)} delta={relDelta(received, sum(prevFlows, "receipt"), rp, f)} spark={allFlows.map((d) => d.receipt)} definition={DEF.received} />
        <KpiTile label="Units picked" value={picked} format={(v) => f.compact(v)} exact={f.number(picked)} delta={relDelta(picked, sum(prevFlows, "sale"), rp, f)} spark={allFlows.map((d) => d.sale)} definition={DEF.picked} />
        <KpiTile label="Dock appointments today" value={apptTotal} format={(v) => f.number(Math.round(v))} tone={noShow ? "critical" : late ? "warning" : "default"} definition={DEF.docks} footnote={<span className="num">{late} late · {noShow} no-show</span>} />
      </KpiRow>

      <ReportGrid>
        <ChartCard
          title="Utilisation by warehouse"
          description="Pallet positions, right now"
          definition={DEF.util}
          columns={[
            { key: "w", label: "Warehouse", cell: (r) => <EntityLink type="warehouse" id={r.w.code}>{r.w.name}</EntityLink>, csv: (r) => r.w.code },
            { key: "o", label: "Occupied", align: "end", cell: (r) => f.number(r.load.occupied), csv: (r) => r.load.occupied },
            { key: "p", label: "Positions", align: "end", cell: (r) => f.number(r.load.positions), csv: (r) => r.load.positions },
            { key: "c", label: "Client pallets", align: "end", cell: (r) => f.number(r.load.clientPallets), csv: (r) => r.load.clientPallets },
            { key: "u", label: "Utilisation", align: "end", cell: (r) => f.percent0(r.load.utilisation), csv: (r) => r.load.utilisation.toFixed(4) },
          ]}
          rows={loads}
          csvName="utilisation-by-warehouse"
          height="auto"
        >
          <BarList
            max={1}
            target={CAPACITY_CRITICAL}
            targetLabel={`${f.percent0(CAPACITY_CRITICAL)} raises a capacity exception`}
            items={loads.map(({ w, load }) => ({
              key: w.code,
              label: <EntityLink type="warehouse" id={w.code}>{w.name}</EntityLink>,
              value: load.utilisation,
              display: f.percent0(load.utilisation),
              sub: `${f.number(load.occupied)} / ${f.number(load.positions)}`,
              color: tone(load.utilisation),
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Dock appointments today"
          description="Live state of every booked slot"
          definition={DEF.docks}
          columns={[
            { key: "w", label: "Warehouse", cell: (r) => <EntityLink type="warehouse" id={r.w.code}>{r.w.name}</EntityLink>, csv: (r) => r.w.code },
            { key: "i", label: "Inbound", align: "end", cell: (r) => f.number(r.s.inbound), csv: (r) => r.s.inbound },
            { key: "o", label: "Outbound", align: "end", cell: (r) => f.number(r.s.outbound), csv: (r) => r.s.outbound },
            { key: "b", label: "Doors busy", align: "end", cell: (r) => `${r.s.busyDocks} / ${r.w.docks}`, csv: (r) => r.s.busyDocks },
            { key: "l", label: "Late", align: "end", cell: (r) => f.number(r.s.late), csv: (r) => r.s.late },
            { key: "n", label: "No-show", align: "end", cell: (r) => f.number(r.s.noShow), csv: (r) => r.s.noShow },
          ]}
          rows={docks}
          csvName="dock-appointments-today"
          height="auto"
        >
          <StackedBar format={(v) => f.number(v)} segments={states} />
          <ul className="mt-5 divide-y border-t">
            {docks.map(({ w, s }) => (
              <li key={w.code} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[13px]">
                <EntityLink type="warehouse" id={w.code} className="min-w-0 flex-1 truncate">
                  {w.name}
                </EntityLink>
                <span className="num text-[12px] text-muted-foreground">
                  {s.inbound} in · {s.outbound} out · {s.busyDocks}/{w.docks} doors busy
                </span>
                {s.late > 0 && <span className="num text-[12px] font-medium text-warning-fg">{s.late} late</span>}
                {s.noShow > 0 && <span className="num text-[12px] font-medium text-critical-fg">{s.noShow} no-show</span>}
              </li>
            ))}
          </ul>
        </ChartCard>
      </ReportGrid>

      <ChartCard
        title="Stock movements"
        description={`Units per day · ${wh === "all" ? "all warehouses" : db.warehouses.find((w) => w.code === wh)?.name} · ${rp.label}`}
        definition={DEF.flows}
        columns={flowCols}
        rows={flows}
        csvName={`stock-movements-${wh}`}
        height={300}
        actions={
          <Select value={wh} onValueChange={setWh}>
            <SelectTrigger size="sm" className="h-8 w-[130px] text-[12.5px] sm:w-[180px]" aria-label="Warehouse">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="all">All warehouses</SelectItem>
              {db.warehouses.map((w) => (
                <SelectItem key={w.code} value={w.code}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      >
        <StackedChart data={chartData} series={SERIES} xFormat={x} format={(v) => f.compact(v)} />
      </ChartCard>

      <ChartCard
        title="Inbound carriers"
        description={`Purchase orders received · ${rp.label}`}
        definition={DEF.carriers}
        columns={[
          { key: "c", label: "Carrier", cell: (r) => r.carrier, csv: (r) => r.carrier },
          { key: "r", label: "Received POs", align: "end", cell: (r) => f.number(r.received), csv: (r) => r.received },
          { key: "o", label: "On time", align: "end", cell: (r) => f.percent0(r.onTimeRate), csv: (r) => r.onTimeRate.toFixed(4) },
          { key: "d", label: "Avg delay", align: "end", cell: (r) => f.duration(r.avgDelayHours * 60), csv: (r) => r.avgDelayHours.toFixed(2) },
          { key: "fr", label: "Fill rate", align: "end", cell: (r) => f.percent(r.fillRate), csv: (r) => r.fillRate.toFixed(4) },
        ]}
        rows={carriers}
        csvName="inbound-carriers"
        height="auto"
        empty="No purchase orders were received in this period."
      >
        <BarList
          max={1}
          items={carriers.map((c) => ({
            key: c.carrier,
            label: c.carrier,
            value: c.onTimeRate,
            display: f.percent0(c.onTimeRate),
            sub: `${c.received} POs · ${f.percent(c.fillRate)} fill`,
            color: c.onTimeRate >= 0.9 ? "var(--success-line)" : c.onTimeRate >= 0.75 ? "var(--warning-line)" : "var(--critical-line)",
          }))}
        />
      </ChartCard>
    </div>
  )
}

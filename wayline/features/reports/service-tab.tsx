"use client"

import { useMemo } from "react"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { StackedBar } from "@/components/system/charts"
import { EntityLink } from "@/components/system/entity"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { periodStats } from "@/lib/data/selectors/metrics"
import { breakdown, failureReasonsFor, reattemptOutcomes } from "@/lib/data/selectors/reports"
import { DAY } from "@/lib/data/time"
import { ChartCard } from "./chart-card"
import { BarList, TrendChart } from "./charts"
import { isoDay } from "./period"
import { ReportGrid, dayLabel, ptDelta, relDelta, withPrevious, type TabProps } from "./shared"

const DEF = {
  failedRate: "Failed delivery rate = failed attempts ÷ delivery attempts, in the period.",
  failed: "Delivery attempts that ended without proof of delivery, in the period.",
  reattempt: "Re-attempt success = shipments with a failed attempt in the period that were delivered afterwards ÷ shipments with a failed attempt in the period.",
  recover: "Mean time from the failed attempt to proof of delivery, for shipments that were delivered on a later attempt.",
  reasons: "Shipments whose failed attempt falls in the period, by the reason the driver recorded.",
  byWarehouse: "Failed attempts ÷ delivery attempts per warehouse, in the period.",
}

export function ServiceTab({ rp }: TabProps) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { p, compare } = rp
  const cur = useMemo(() => periodStats(db, now, p.days, p.offsetDays), [db, now, p.days, p.offsetDays])
  const prev = useMemo(() => periodStats(db, now, p.days, p.offsetDays + p.days), [db, now, p.days, p.offsetDays])
  const reasons = useMemo(() => failureReasonsFor(db, now, p), [db, now, p])
  const re = useMemo(() => reattemptOutcomes(db, now, p.from, p.end + DAY), [db, now, p.from, p.end])
  const rePrev = useMemo(() => reattemptOutcomes(db, now, p.prevFrom, p.prevEnd + DAY), [db, now, p.prevFrom, p.prevEnd])
  const byWh = useMemo(() => breakdown(db, now, p.from, p.end, "warehouse").sort((a, b) => b.failedRate - a.failedRate), [db, now, p.from, p.end])
  const x = dayLabel(f)
  const iso = (ms: number) => isoDay(ms, db.tz)
  const series = withPrevious(cur.rows, prev.rows, p).map(({ cur: c, prev: q }) => ({ x: c.day, y: c.failed, prev: compare ? q?.failed ?? null : undefined, attempts: c.attempts }))
  const totalReasons = reasons.reduce((a, r) => a + r.count, 0) || 1
  const whName = (code: string) => db.warehouses.find((w) => w.code === code)?.name ?? code

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <KpiRow>
        <KpiTile label="Failed delivery rate" value={cur.failedRate} format={(v) => f.percent(v)} tone={cur.failedRate > 0.04 ? "warning" : "default"} delta={ptDelta(cur.failedRate, prev.failedRate, rp, "down", prev.deliveries > 0)} definition={DEF.failedRate} />
        <KpiTile label="Failed attempts" value={cur.failed} format={(v) => f.number(Math.round(v))} delta={relDelta(cur.failed, prev.failed, rp, f, "down")} spark={cur.rows.map((d) => d.failed)} definition={DEF.failed} />
        <KpiTile label="Re-attempt success" value={re.rate} format={(v) => f.percent0(v)} tone={re.rate >= 0.85 ? "success" : "warning"} delta={ptDelta(re.rate, rePrev.rate, rp, "up", rePrev.total > 0)} definition={DEF.reattempt} footnote={<span className="num">{re.delivered} of {re.total}{re.pending ? ` · ${re.pending} pending` : ""}</span>} />
        <KpiTile label="Time to recover" value={re.avgRecoverHours} format={(v) => f.number1(v)} unit="h" delta={rePrev.avgRecoverHours ? { value: re.avgRecoverHours - rePrev.avgRecoverHours, format: (v) => `${f.number1(v)} h`, goodWhen: "down", title: `vs previous period (${rp.prevLabel})` } : undefined} definition={DEF.recover} />
      </KpiRow>

      <ChartCard
        title="Failed attempts"
        description={`Daily · ${rp.label}${compare ? ` vs ${rp.prevLabel}` : ""}`}
        definition={DEF.failed}
        columns={[
          { key: "day", label: "Day", cell: (r) => f.date(r.x), csv: (r) => iso(r.x) },
          { key: "a", label: "Attempts", align: "end", cell: (r) => f.number(r.attempts), csv: (r) => r.attempts },
          { key: "f", label: "Failed", align: "end", cell: (r) => f.number(r.y), csv: (r) => r.y },
          ...(compare ? [{ key: "prev", label: "Previous period", align: "end" as const, cell: (r: (typeof series)[number]) => (r.prev == null ? "—" : f.number(r.prev)), csv: (r: (typeof series)[number]) => r.prev ?? "" }] : []),
        ]}
        rows={series}
        csvName="failed-attempts"
        height={240}
      >
        <TrendChart data={series} kind="bar" color="var(--critical-line)" format={(v) => f.number(Math.round(v))} xFormat={x} label="Failed attempts" />
      </ChartCard>

      <ReportGrid>
        <ChartCard
          title="Failure reasons"
          description={`${f.number(reasons.reduce((a, r) => a + r.count, 0))} shipments · ${rp.label}`}
          definition={DEF.reasons}
          columns={[
            { key: "r", label: "Reason", cell: (r) => r.reason, csv: (r) => r.reason },
            { key: "c", label: "Shipments", align: "end", cell: (r) => f.number(r.count), csv: (r) => r.count },
            { key: "s", label: "Share", align: "end", cell: (r) => f.percent0(r.count / totalReasons), csv: (r) => (r.count / totalReasons).toFixed(4) },
          ]}
          rows={reasons}
          csvName="failure-reasons"
          height="auto"
          empty="No failed attempts in this period."
        >
          <BarList items={reasons.map((r) => ({ key: r.reason, label: r.reason, value: r.count, display: f.number(r.count), sub: f.percent0(r.count / totalReasons), color: "var(--critical-line)" }))} />
        </ChartCard>
        <div className="flex flex-col gap-[var(--gutter)]">
          <ChartCard
            title="Re-attempt outcomes"
            description="Shipments with a failed attempt in the period"
            definition={DEF.reattempt}
            columns={[
              { key: "o", label: "Outcome", cell: (r) => r.label, csv: (r) => r.label },
              { key: "v", label: "Shipments", align: "end", cell: (r) => f.number(r.value), csv: (r) => r.value },
            ]}
            rows={[
              { label: "Delivered on a later attempt", value: re.delivered },
              { label: "Re-attempt pending", value: re.pending },
              { label: "Returned or cancelled", value: re.notDelivered },
            ]}
            csvName="reattempt-outcomes"
            height="auto"
            empty="No failed attempts in this period."
          >
            <StackedBar
              format={(v) => f.number(v)}
              segments={[
                { key: "d", label: "Delivered later", value: re.delivered, family: "success" },
                { key: "p", label: "Pending", value: re.pending, family: "planned" },
                { key: "n", label: "Returned or cancelled", value: re.notDelivered, family: "critical" },
              ]}
            />
            <p className="mt-4 text-[12.5px] text-muted-foreground">
              <span className="num font-medium text-foreground">{f.percent0(re.rate)}</span> recovered · average <span className="num">{f.duration(re.avgRecoverHours * 60)}</span> from the failed attempt to proof of delivery.
            </p>
          </ChartCard>
          <ChartCard
            title="Failed rate by warehouse"
            description={rp.label}
            definition={DEF.byWarehouse}
            columns={[
              { key: "w", label: "Warehouse", cell: (r) => <EntityLink type="warehouse" id={r.key}>{whName(r.key)}</EntityLink>, csv: (r) => r.key },
              { key: "a", label: "Attempts", align: "end", cell: (r) => f.number(r.attempts), csv: (r) => r.attempts },
              { key: "f", label: "Failed", align: "end", cell: (r) => f.number(r.failed), csv: (r) => r.failed },
              { key: "r", label: "Failed rate", align: "end", cell: (r) => f.percent(r.failedRate), csv: (r) => r.failedRate.toFixed(4) },
            ]}
            rows={byWh}
            csvName="failed-rate-by-warehouse"
            height="auto"
          >
            <BarList items={byWh.map((g) => ({ key: g.key, label: <EntityLink type="warehouse" id={g.key}>{whName(g.key)}</EntityLink>, value: g.failedRate, display: f.percent(g.failedRate), sub: `${g.failed} of ${f.number(g.attempts)}`, color: "var(--critical-line)" }))} />
          </ChartCard>
        </div>
      </ReportGrid>
    </div>
  )
}

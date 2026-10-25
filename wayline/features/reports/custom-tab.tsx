"use client"

import { useMemo, useState } from "react"
import { BookmarkPlus, CalendarClock, LayoutGrid, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/system/page"
import { EmptyState } from "@/components/system/states"
import { EntityLink } from "@/components/system/entity"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat, type Formatter } from "@/lib/format"
import { builderSeries, type BuilderDimension, type BuilderMetric } from "@/lib/data/selectors/reports"
import { ON_TIME_TARGET } from "@/lib/domain/thresholds"
import type { ServiceLevel } from "@/lib/domain/types"
import { SERVICE_LABEL } from "@/features/orders/orders-view"
import { ChartCard, DataTableView, type Column } from "./chart-card"
import { BarList, TrendChart } from "./charts"
import { isoDay } from "./period"
import { cadence, nextRun, type ReportSchedule } from "./schedule-dialog"
import { CARDS_KEY, SCHEDULES_KEY, useStoredList } from "./storage"
import { tabLabel } from "./config"
import { cn } from "@/lib/utils"

type ChartKind = "bar" | "line" | "table"

export interface SavedCard {
  id: string
  title: string
  metric: BuilderMetric
  dimension: BuilderDimension
  days: 7 | 30 | 60
  chart: ChartKind
}

export const METRICS: Record<BuilderMetric, { label: string; definition: string; rate?: boolean; money?: boolean }> = {
  deliveries: { label: "Deliveries", definition: "Stops completed with proof of delivery." },
  on_time: { label: "On-time rate", definition: "Shipments delivered within the promised window ÷ shipments delivered.", rate: true },
  failed: { label: "Failed attempts", definition: "Delivery attempts that ended without proof of delivery." },
  failed_rate: { label: "Failed delivery rate", definition: "Failed attempts ÷ delivery attempts.", rate: true },
  revenue: { label: "Delivered revenue", definition: "Σ order totals for delivered stops, booked on the route's day.", money: true },
  orders: { label: "Orders created", definition: "Orders created, by creation day in network time." },
}

export const DIMENSIONS: Record<BuilderDimension, string> = { day: "Day", warehouse: "Warehouse", service: "Service level", client: "Client (top 10)" }

const metricFormat = (m: BuilderMetric, f: Formatter) => (v: number) => (METRICS[m].rate ? f.percent(v) : METRICS[m].money ? f.money0(v) : f.number(Math.round(v)))

/** A builder card's data, rendered as a bar list, a line/bar trend or a table (plus the same rows for export). */
function useBuilderChart(card: Omit<SavedCard, "id">) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const data = useMemo(() => builderSeries(db, now, card.metric, card.dimension, card.days), [db, now, card.metric, card.dimension, card.days])
  const fmt = metricFormat(card.metric, f)
  const m = METRICS[card.metric]
  const label = (k: string): React.ReactNode => {
    if (card.dimension === "day") return f.date(Number(k))
    if (card.dimension === "warehouse") return <EntityLink type="warehouse" id={k}>{db.warehouses.find((w) => w.code === k)?.name ?? k}</EntityLink>
    if (card.dimension === "service") return SERVICE_LABEL[k as ServiceLevel] ?? k
    return <EntityLink type="client" id={k}>{db.clients.find((c) => c.id === k)?.name ?? k}</EntityLink>
  }
  const plain = (k: string) => (card.dimension === "day" ? isoDay(Number(k), db.tz) : card.dimension === "warehouse" ? k : card.dimension === "service" ? SERVICE_LABEL[k as ServiceLevel] ?? k : `${k} ${db.clients.find((c) => c.id === k)?.name ?? ""}`.trim())
  const columns: Array<Column<{ key: string; value: number }>> = [
    { key: "k", label: DIMENSIONS[card.dimension].replace(" (top 10)", ""), cell: (r) => label(r.key), csv: (r) => plain(r.key) },
    { key: "v", label: m.label, align: "end", cell: (r) => fmt(r.value), csv: (r) => (m.rate ? r.value.toFixed(4) : m.money ? r.value.toFixed(2) : r.value) },
  ]
  const chartBody =
    card.chart === "table" ? (
      <DataTableView columns={columns} rows={data} caption={card.title} maxHeight={260} />
    ) : card.dimension === "day" ? (
      <div className="h-[240px]">
        <TrendChart
          data={data.map((d) => ({ x: Number(d.key), y: d.value }))}
          kind={card.chart === "line" ? "line" : "bar"}
          color={m.rate ? "var(--signal-ink)" : m.money ? "var(--info-line)" : "var(--planned-line)"}
          format={fmt}
          axisFormat={m.rate ? (v) => `${Math.round(v * 100)}%` : m.money ? (v) => f.moneyCompact(v) : undefined}
          xFormat={(x) => f.date(x, false)}
          label={m.label}
          percent={m.rate}
          target={card.metric === "on_time" ? ON_TIME_TARGET : undefined}
          targetLabel={card.metric === "on_time" ? `${f.percent0(ON_TIME_TARGET)} target` : undefined}
        />
      </div>
    ) : (
      <BarList items={data.map((d) => ({ key: d.key, label: label(d.key), value: d.value, display: fmt(d.value), color: m.rate ? "var(--signal-ink)" : "var(--info-line)" }))} min={card.metric === "on_time" ? 0.7 : 0} max={card.metric === "on_time" ? 1 : undefined} target={card.metric === "on_time" ? ON_TIME_TARGET : undefined} targetLabel={card.metric === "on_time" ? `${f.percent0(ON_TIME_TARGET)} target · bars start at 70%` : undefined} />
    )
  return { chartBody, columns, data }
}

function SavedReportCard({ card, onRemove }: { card: SavedCard; onRemove: () => void }) {
  const { chartBody, columns, data } = useBuilderChart(card)
  return (
    <ChartCard
      title={card.title}
      description={`${DIMENSIONS[card.dimension]} · last ${card.days} days`}
      definition={METRICS[card.metric].definition}
      columns={columns}
      rows={data}
      csvName={card.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
      height="auto"
      actions={
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Remove ${card.title}`} onClick={onRemove}>
              <X />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Remove card</TooltipContent>
        </Tooltip>
      }
    >
      {chartBody}
    </ChartCard>
  )
}

function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string; disabled?: boolean; hint?: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-[10px] border bg-surface-sunken p-1">
      {options.map((o) => {
        const btn = (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn("h-8 rounded-[7px] px-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50", value === o.value && "bg-surface text-foreground shadow-card hairline")}
          >
            {o.label}
          </button>
        )
        return o.disabled && o.hint ? (
          <Tooltip key={String(o.value)}>
            <TooltipTrigger asChild>
              <span className="grid">{btn}</span>
            </TooltipTrigger>
            <TooltipContent>{o.hint}</TooltipContent>
          </Tooltip>
        ) : (
          btn
        )
      })}
    </div>
  )
}

function Builder({ onSave }: { onSave: (c: SavedCard) => void }) {
  const [metric, setMetric] = useState<BuilderMetric>("on_time")
  const [dimension, setDimension] = useState<BuilderDimension>("warehouse")
  const [days, setDays] = useState<7 | 30 | 60>(30)
  const [chart, setChart] = useState<ChartKind>("bar")
  const [title, setTitle] = useState("")
  const auto = `${METRICS[metric].label} by ${DIMENSIONS[dimension].replace(" (top 10)", "").toLowerCase()}`
  const effective = chart === "line" && dimension !== "day" ? "bar" : chart
  const card = { title: title.trim() || auto, metric, dimension, days, chart: effective as ChartKind }
  const preview = useBuilderChart(card)
  return (
    <Card title="Report builder" description="Pick a metric, how to slice it and a period, then save it as a card on this page.">
      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="b-metric" className="text-[13px]">
              Metric
            </Label>
            <Select value={metric} onValueChange={(v) => setMetric(v as BuilderMetric)}>
              <SelectTrigger id="b-metric" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(METRICS) as BuilderMetric[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {METRICS[k].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[12px] text-muted-foreground">{METRICS[metric].definition}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-dim" className="text-[13px]">
              Slice by
            </Label>
            <Select
              value={dimension}
              onValueChange={(v) => {
                setDimension(v as BuilderDimension)
                if (v !== "day" && chart === "line") setChart("bar")
              }}
            >
              <SelectTrigger id="b-dim" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(DIMENSIONS) as BuilderDimension[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {DIMENSIONS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px]">Period</Label>
            <Segmented label="Period" value={days} onChange={setDays} options={[7, 30, 60].map((d) => ({ value: d as 7 | 30 | 60, label: `${d} days` }))} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px]">Chart</Label>
            <Segmented
              label="Chart type"
              value={effective}
              onChange={setChart}
              options={[
                { value: "bar", label: "Bars" },
                { value: "line", label: "Line", disabled: dimension !== "day", hint: "Lines need a time dimension — slice by day." },
                { value: "table", label: "Table" },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-title" className="text-[13px]">
              Card title
            </Label>
            <Input id="b-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={auto} />
          </div>
          <Button
            className="w-full"
            onClick={() => {
              onSave({ id: `card-${Date.now().toString(36)}`, ...card })
              setTitle("")
              toast.success("Saved to My reports", { description: `${card.title} · stays in this browser.` })
            }}
          >
            <BookmarkPlus /> Save as card
          </Button>
        </div>
        <div className="min-w-0 rounded-[12px] border border-dashed p-[var(--card-p)]">
          <p className="micro mb-1 text-faint-foreground">Preview</p>
          <p className="mb-3 text-[14px] font-semibold">{card.title}</p>
          {preview.data.length ? preview.chartBody : <p className="py-10 text-center text-[13px] text-muted-foreground">No data for this combination.</p>}
        </div>
      </div>
    </Card>
  )
}

export function CustomTab({ onSchedule }: { onSchedule: () => void }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [cards, setCards] = useStoredList<SavedCard>(CARDS_KEY)
  const [schedules, setSchedules] = useStoredList<ReportSchedule>(SCHEDULES_KEY)
  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <Builder onSave={(c) => setCards([...cards, c])} />

      <section aria-labelledby="saved-cards" className="flex flex-col gap-3">
        <h2 id="saved-cards" className="text-[15px] font-semibold">
          Saved cards <span className="num text-[13px] font-normal text-muted-foreground">{cards.length}</span>
        </h2>
        {cards.length === 0 ? (
          <Card>
            <EmptyState icon={LayoutGrid} title="No saved cards yet" description="Cards you build above land here and recalculate every time you open the page, from the same numbers as every other report." />
          </Card>
        ) : (
          <div className="grid gap-[var(--gutter)] lg:grid-cols-2">
            {cards.map((c) => (
              <SavedReportCard
                key={c.id}
                card={c}
                onRemove={() => {
                  const before = cards
                  setCards(cards.filter((x) => x.id !== c.id))
                  toast.success("Card removed", { action: { label: "Undo", onClick: () => setCards(before) } })
                }}
              />
            ))}
          </div>
        )}
      </section>

      <Card
        title="Scheduled reports"
        description="Reports emailed to your team on a cadence. Demo only — nothing is sent."
        actions={
          <Button variant="outline" size="sm" onClick={onSchedule} className="print:hidden">
            <CalendarClock /> Schedule report
          </Button>
        }
        flush={schedules.length > 0}
      >
        {schedules.length === 0 ? (
          <EmptyState icon={CalendarClock} title="Nothing scheduled" description="Send a weekly delivery summary to your managers, or a monthly revenue export to finance." action={<Button onClick={onSchedule}><CalendarClock /> Schedule report</Button>} />
        ) : (
          <ul className="divide-y border-t">
            {schedules.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-[var(--card-p)] py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{s.name}</p>
                  <p className="text-[12.5px] text-muted-foreground">
                    {tabLabel(s.report)} · last {s.days} days · {s.format.toUpperCase()} · {cadence(s, f, now, db.tz)}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-faint-foreground">{s.recipients.join(", ")}</p>
                </div>
                <div className="text-end">
                  <p className="micro text-faint-foreground">Next run</p>
                  <p className="num text-[13px]">{f.when(nextRun(s, now, db.tz), now)}</p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete schedule ${s.name}`}
                      onClick={() => {
                        const before = schedules
                        setSchedules(schedules.filter((x) => x.id !== s.id))
                        toast.success("Schedule deleted", { action: { label: "Undo", onClick: () => setSchedules(before) } })
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Delete schedule</TooltipContent>
                </Tooltip>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

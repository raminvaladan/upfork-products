"use client"

import { CalendarClock, Gauge, Pencil, Plus, Scale, SlidersHorizontal, Target, Wallet } from "lucide-react"
import Link from "@/components/kit/intent-link"
import * as React from "react"
import { toast } from "sonner"

import { GroupedBars, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { useCurrency } from "@/components/kit/currency-context"
import { ExportMenu } from "@/components/kit/export-menu"
import { FormSheet } from "@/components/kit/form-sheet"
import { IconChip } from "@/components/kit/icon-chip"
import { Meter } from "@/components/kit/meter"
import { MonthPicker } from "@/components/kit/month-picker"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { BudgetBills } from "@/features/bills/upcoming-bills"
import { monthName } from "@/features/monthly-analytics/analytics-overview"
import { AddTransactionSheet } from "@/features/transactions/add-transaction-sheet"
import { usePageMonth } from "@/hooks/use-page-month"
import { useWorkspace } from "@/hooks/use-workspace"
import { chartChrome, chartSlots } from "@/lib/colors"
import { endOfMonth, type ISODay } from "@/lib/data/dates"
import type { BudgetHealth } from "@/lib/data/selectors"
import { sumMoney } from "@/lib/data/seed"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"
import type { Status } from "@/lib/status"
import { useBudgets } from "@/lib/queries/spending"
import { cn } from "@/lib/utils"
import type { BudgetCategoryId } from "@/types/finance"

/**
 * Budget (§12.6): this month's limits per team-spend category against what has been spent, today's pace, the history
 * of the last six months and what is still to be charged. Limits change inline (pencil) or all at once (Edit budgets);
 * an earlier month is read-only.
 */

type BudgetData = NonNullable<ReturnType<typeof useBudgets>["data"]>
type Row = BudgetData["rows"][number]

export const healthStatus: Record<BudgetHealth, { status: Status; label: string }> = {
  over: { status: "over-budget", label: "Over budget" },
  "at-risk": { status: "at-risk", label: "At risk" },
  watch: { status: "watch", label: "Watch" },
  ok: { status: "ok", label: "OK" },
}

export function BudgetOverview() {
  const { month, latest, current, setMonth } = usePageMonth()
  const query = useBudgets(month)
  const [adding, setAdding] = React.useState(false)
  const [editing, setEditing] = React.useState(false)
  const data = query.data

  const csv = () => {
    if (!data) return null
    return {
      title: `Budget ${month.slice(0, 7)}`,
      header: ["Category", "Limit", "Spent", "Remaining", "Used %", "Projected", "Health"],
      rows: [
        ...data.rows.map((row) => [row.name, row.limit, row.spent, row.remaining, Math.round(row.usedShare * 10) / 10, Math.round(row.projected * 100) / 100, healthStatus[row.health].label]),
        ["Total", data.limit, data.spent, data.remaining, Math.round(data.usedShare * 10) / 10, Math.round(data.projected * 100) / 100, ""],
        ...data.history.map((entry) => [`History ${entry.key}`, entry.budget, entry.spent, sumMoney([entry.budget, -entry.spent]), "", "", entry.over ? "Over budget" : "Within budget"]),
      ],
    }
  }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Budget"
        description={`Track spending against monthly limits · ${monthName(month)}${current ? "" : " (closed)"}.`}
        meta={<UpdatedMeta />}
        actions={
          <>
            <MonthPicker value={month} latest={latest} count={6} onChange={setMonth} />
            <Button variant="secondary" onClick={() => setEditing(true)} disabled={!current} title={current ? undefined : "Earlier months are closed"} className="max-sm:hidden">
              <SlidersHorizontal strokeWidth={1.75} />
              Edit budgets
            </Button>
            <ExportMenu csv={csv} more={current ? [{ label: "Edit budgets", icon: SlidersHorizontal, onSelect: () => setEditing(true) }] : []} />
            <Button onClick={() => setAdding(true)} disabled={!current}>
              <Plus strokeWidth={1.75} />
              Add spend
            </Button>
          </>
        }
        className="mb-1"
      />
      <BudgetKpis query={query} />
      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <BudgetByCategory query={query} editable={current} className="xl:col-span-7" />
        <BudgetedVsActual query={query} className="xl:col-span-5" />
      </div>
      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <TotalBudgetUsed query={query} className="xl:col-span-5" />
        <AdherenceHistory query={query} className="xl:col-span-7" />
      </div>
      <div className="grid gap-4 xl:grid-cols-12 xl:items-start xl:gap-5">
        <NeedsAttention query={query} className="xl:col-span-7" />
        <BudgetBills month={month} className="xl:col-span-5" />
      </div>
      <AddTransactionSheet open={adding} onOpenChange={setAdding} scope="team" />
      {data && <EditBudgetsSheet open={editing} onOpenChange={setEditing} rows={data.rows} />}
    </div>
  )
}

type QueryProps = { query: ReturnType<typeof useBudgets>; className?: string }

function BudgetKpis({ query }: QueryProps) {
  const data = query.data
  const end = data ? endOfMonth(data.range.from) : null
  return (
    <KpiStrip>
      <StatCard label="Total budgeted" icon={Target} loading={query.isPending} value={data && <Money value={data.limit} size="kpi" />} footnote={data && `${data.rows.length} categories`} />
      <StatCard
        label="Spent so far"
        icon={Wallet}
        loading={query.isPending}
        value={data && <Money value={data.spent} size="kpi" />}
        footnote={data && `${formatPercent(data.usedShare, { decimals: 0 })} of the budget`}
      />
      <StatCard
        className="surface-hero"
        label="Remaining"
        icon={Scale}
        loading={query.isPending}
        value={data && <Money value={data.remaining} size="kpi" tone={data.remaining < 0 ? "negative" : "default"} />}
        footnote={
          data &&
          (data.current ? (
            <>
              <Money value={sumMoney([data.limit, -data.projected])} sign tone={data.limit - data.projected < 0 ? "negative" : "positive"} /> left at today&apos;s pace
            </>
          ) : (
            "Month closed"
          ))
        }
      />
      <StatCard
        label="Days left in month"
        icon={CalendarClock}
        loading={query.isPending}
        value={data && String(data.daysLeft)}
        footnote={data && end && (data.current ? `Until ${formatDate(end, "medium")}` : `Ended ${formatDate(end, "medium")}`)}
      />
    </KpiStrip>
  )
}

function LimitEditor({ row }: { row: Row }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState<number | null>(row.limit)
  const [error, setError] = React.useState<string | null>(null)
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setValue(row.limit)
          setError(null)
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Edit the ${row.name} limit`} className="text-muted-foreground">
          <Pencil strokeWidth={1.75} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <form
          className="flex flex-col gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!value || value <= 0) return setError("Enter a limit above zero")
            const before = row.limit
            dataActions.setBudgetLimit(entityId, row.categoryId, value)
            setOpen(false)
            toast(`${row.name} limit is now ${formatMoney(value, { currency })}`, { action: { label: "Undo", onClick: () => dataActions.setBudgetLimit(entityId, row.categoryId, before) } })
          }}
        >
          <Label htmlFor={`limit-${row.categoryId}`}>{row.name} limit</Label>
          <MoneyInput id={`limit-${row.categoryId}`} value={value} onChange={setValue} invalid={Boolean(error)} placeholder="0.00" autoFocus />
          {error ? <p className="text-caption text-negative-text">{error}</p> : <p className="text-caption text-muted-foreground">Spent so far <Money value={row.spent} /></p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

function BudgetByCategory({ query, editable, className }: QueryProps & { editable: boolean }) {
  const { transactionsHref } = usePageMonth()
  const data = query.data
  return (
    <SectionCard title="Budget by category" description={data?.current ? "Spent of limit · the tick is today's pace" : "Spent of limit"} className={className}>
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <SkeletonLines lines={10} />
      ) : (
        <ul className="flex flex-col gap-1">
          {data.rows.map((row) => (
            <li key={row.categoryId} className="-mx-2 flex items-center gap-1 rounded-lg pr-1 transition-colors duration-(--dur-fast) hover:bg-accent/60">
              <Link
                href={transactionsHref(`view=expenses&category=${row.categoryId}`)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <IconChip icon={row.icon} size="lg" />
                <Meter
                  className="min-w-0 flex-1"
                  value={row.usedShare}
                  ticks={data.current ? [{ at: Math.min(100, row.paceShare), label: "Today's pace" }] : []}
                  label={<span className="text-body-strong text-foreground">{row.name}</span>}
                  valueLabel={
                    <span className="tabular-nums">
                      <Money value={row.spent} className="text-foreground" /> <span className="text-muted-foreground">of</span> <Money value={row.limit} />
                    </span>
                  }
                  ariaLabel={`${row.name}: ${formatPercent(row.usedShare)} of the limit used`}
                />
              </Link>
              {editable && <LimitEditor row={row} />}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

function BudgetedVsActual({ query, className }: QueryProps) {
  const rows = (query.data?.rows ?? []).map((row) => ({ label: row.name, budget: row.limit, actual: row.spent })) as ChartRow[]
  return (
    <ChartCard
      title="Budgeted vs actual"
      description="By category · a red cap marks a category over its limit"
      loading={query.isPending}
      empty={query.data && rows.length === 0}
      emptyTitle="No budgets set"
      error={query.error}
      onRetry={() => void query.refetch()}
      height={300}
      className={className}
      legend={<ChartLegend items={[{ key: "budget", label: "Budget", color: chartChrome.other, dashed: true }, { key: "actual", label: "Actual", color: chartSlots[0] }]} />}
      table={{ columns: [{ key: "label", label: "Category", kind: "text" }, { key: "budget", label: "Budget", kind: "money" }, { key: "actual", label: "Actual", kind: "money" }], rows: rows.map((row) => ({ label: row.label, budget: Number(row.budget), actual: Number(row.actual) })) }}
    >
      <GroupedBars data={rows} series={[{ key: "budget", label: "Budget", color: chartChrome.other }, { key: "actual", label: "Actual", color: chartSlots[0] }]} ghost="budget" layout="horizontal-bars" label="Budgeted vs actual" />
    </ChartCard>
  )
}

function PaceTile({ icon, label, value, children }: { icon: typeof Gauge; label: string; value: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border bg-card p-3">
      <span className="flex items-center gap-2 text-caption text-muted-foreground">
        <IconChip icon={icon} size="sm" />
        {label}
      </span>
      <span className="text-body-strong tabular-nums">{value}</span>
      {children}
    </div>
  )
}

function TotalBudgetUsed({ query, className }: QueryProps) {
  const data = query.data
  const projectedSavings = data ? sumMoney([data.limit, -data.projected]) : 0
  const onTrack = data ? data.actualPace <= data.idealPace : true
  return (
    <SectionCard title="Total budget used" description={data?.current ? "This month so far" : "The whole month"} className={className}>
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <SkeletonLines lines={7} />
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-kpi tabular-nums">{formatPercent(data.usedShare, { decimals: 0 })}</span>
              <span className="text-small text-muted-foreground tabular-nums">
                <Money value={data.spent} className="text-foreground" /> of <Money value={data.limit} />
              </span>
            </div>
            <Meter value={data.usedShare} size="lg" ticks={data.current ? [{ at: Math.min(100, data.rows[0]?.paceShare ?? 0), label: "Today's pace" }] : []} ariaLabel={`${formatPercent(data.usedShare)} of the total budget used`} />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-small text-muted-foreground">
            <span>Categories</span>
            {(["over", "at-risk", "watch", "ok"] as const).map((health) => {
              const count = data.rows.filter((row) => row.health === health).length
              return count ? <StatusBadge key={health} status={healthStatus[health].status} label={`${count} ${healthStatus[health].label}`} className="h-5" /> : null
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <PaceTile icon={Wallet} label={data.current ? "Projected savings" : "Saved"} value={<Money value={projectedSavings} sign tone={projectedSavings < 0 ? "negative" : "positive"} />}>
              <span className="text-caption text-muted-foreground">{data.current ? "Left at month end" : "Under the limit"}</span>
            </PaceTile>
            <PaceTile icon={Target} label="Ideal pace" value={<><Money value={data.idealPace} />/day</>}>
              <span className="text-caption text-muted-foreground">Limit ÷ {Math.round(data.limit / data.idealPace)} days</span>
            </PaceTile>
            <PaceTile icon={Gauge} label="Actual pace" value={<><Money value={data.actualPace} />/day</>}>
              <StatusBadge status={onTrack ? "on-track" : "watch"} label={onTrack ? "On track" : "Over pace"} className="h-5 self-start" />
            </PaceTile>
          </div>
        </div>
      )}
    </SectionCard>
  )
}

const shortMonth = (month: ISODay) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`))

function AdherenceHistory({ query, className }: QueryProps) {
  const history = query.data?.history ?? []
  const rows = history.map((entry) => ({ label: shortMonth(entry.month), spent: entry.spent, budget: entry.budget, over: entry.over ? 1 : 0 })) as ChartRow[]
  const overCount = history.filter((entry) => entry.over).length
  return (
    <ChartCard
      title="Budget adherence history"
      description={`Spend vs budget, the last 6 months · ${overCount === 0 ? "never over" : `${overCount} ${overCount === 1 ? "month" : "months"} over`}`}
      loading={query.isPending}
      empty={query.data && history.every((entry) => !entry.budget && !entry.spent)}
      emptyTitle="No budget history yet"
      error={query.error}
      onRetry={() => void query.refetch()}
      height={196}
      className={className}
      legend={
        <ChartLegend
          items={[
            { key: "spent", label: "Spent", color: chartSlots[0] },
            { key: "budget", label: "Budget", color: chartChrome.other, dashed: true },
            ...(overCount ? [{ key: "over", label: "Over budget", color: "var(--negative)" }] : []),
          ]}
        />
      }
      table={{ columns: [{ key: "label", label: "Month", kind: "text" }, { key: "spent", label: "Spent", kind: "money" }, { key: "budget", label: "Budget", kind: "money" }], rows: rows.map((row) => ({ label: row.label, spent: Number(row.spent), budget: Number(row.budget) })) }}
    >
      <GroupedBars data={rows} series={[{ key: "spent", label: "Spent", color: chartSlots[0] }]} line={{ key: "budget", label: "Budget", color: chartChrome.other, dashed: true }} flag={{ key: "over", label: "Over budget", otherwise: "Within budget" }} label="Budget adherence history" />
    </ChartCard>
  )
}

function NeedsAttention({ query, className }: QueryProps) {
  const { transactionsHref } = usePageMonth()
  const data = query.data
  const ranked = [...(data?.rows ?? [])].sort((a, b) => b.usedShare - a.usedShare)
  return (
    <SectionCard title="Needs attention" description={data?.current ? "Ranked by share used · projected spend at today's pace" : "Ranked by share used"} className={className}>
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <SkeletonLines lines={8} />
      ) : !ranked.length ? (
        <EmptyState compact title="No budgets set" />
      ) : (
        <ul className="flex flex-col">
          {ranked.map((row) => {
            const health = healthStatus[row.health]
            const projectedOver = data.current && row.projected > row.limit
            return (
              <li key={row.categoryId} className="border-b last:border-b-0">
                <Link
                  href={transactionsHref(`view=expenses&category=${row.categoryId}`)}
                  className="-mx-2 flex items-center gap-3 rounded-lg p-2 transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <IconChip icon={row.icon} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body-strong">{row.name}</span>
                    <span className="truncate text-small text-muted-foreground">
                      {formatPercent(row.usedShare, { decimals: 0 })} used · <Money value={row.remaining} /> left
                    </span>
                  </span>
                  {data.current && (
                    <span className="hidden flex-col items-end sm:flex">
                      <span className="text-caption text-muted-foreground">Projected</span>
                      <Money value={row.projected} className={cn("text-small tabular-nums", projectedOver && "text-negative-text")} />
                    </span>
                  )}
                  <StatusBadge status={health.status} label={health.label} className="w-26 justify-center" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </SectionCard>
  )
}

function EditBudgetsSheet({ open, onOpenChange, rows }: { open: boolean; onOpenChange: (open: boolean) => void; rows: Row[] }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const [limits, setLimits] = React.useState<Record<string, number | null>>({})
  const [submitted, setSubmitted] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setLimits(Object.fromEntries(rows.map((row) => [row.categoryId, row.limit])))
      setSubmitted(false)
    }
  }
  const total = sumMoney(rows.map((row) => limits[row.categoryId] ?? 0))
  const invalid = rows.filter((row) => !limits[row.categoryId] || limits[row.categoryId]! <= 0)

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Edit budgets" description="This month's limit for each category." formId="edit-budgets" submitLabel="Save budgets">
      <form
        id="edit-budgets"
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
          if (invalid.length) return
          const undo = dataActions.setBudgetLimits(entityId, Object.fromEntries(rows.map((row) => [row.categoryId, limits[row.categoryId]!])) as Record<BudgetCategoryId, number>)
          onOpenChange(false)
          toast("Budgets saved", { description: `${formatMoney(total, { currency })} a month in all`, action: { label: "Undo", onClick: undo } })
        }}
      >
        {rows.map((row) => {
          const error = submitted && invalid.includes(row)
          return (
            <div key={row.categoryId} className="grid grid-cols-[minmax(0,1fr)_11rem] items-center gap-3">
              <Label htmlFor={`budget-${row.categoryId}`} className="flex items-center gap-3">
                <IconChip icon={row.icon} />
                <span className="flex min-w-0 flex-col">
                  {row.name}
                  <span className="text-caption font-normal text-muted-foreground">
                    Spent <Money value={row.spent} />
                  </span>
                </span>
              </Label>
              <div className="flex flex-col gap-1">
                <MoneyInput id={`budget-${row.categoryId}`} value={limits[row.categoryId] ?? null} onChange={(value) => setLimits((current) => ({ ...current, [row.categoryId]: value }))} invalid={error} placeholder="0.00" />
                {error && <p className="text-caption text-negative-text">Enter a limit above zero</p>}
              </div>
            </div>
          )
        })}
        <div className="flex items-baseline justify-between border-t pt-4">
          <span className="text-small text-muted-foreground">Total a month</span>
          <Money value={total} className="text-h2" />
        </div>
      </form>
    </FormSheet>
  )
}

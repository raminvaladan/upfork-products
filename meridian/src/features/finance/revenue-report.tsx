"use client"

import { ArrowDownLeft, ArrowUpRight, Scale } from "lucide-react"
import * as React from "react"

import { StackedBars, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { useChartColors } from "@/components/charts/chart-utils"
import { Delta } from "@/components/kit/delta"
import { IconChip } from "@/components/kit/icon-chip"
import { RankedBarRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { EmptyState, ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { revenueStreams } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { addDays, addMonths, comparisonLabel, parts, workspaceDay, type DayRange } from "@/lib/data/dates"
import { sumBy } from "@/lib/data/seed"
import { formatPercent } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { useCategoryTotals, useProfitSummary, useRevenueStreams } from "@/lib/queries/cash"
import { cn } from "@/lib/utils"

/**
 * §12.1 row 3: the yearly report (revenue by stream, fixes D4) and the report summary beside it (profit = income −
 * expense, fixes D3). Both follow the card's own YTD | 12M switch; the summary's "Open full report" opens the P&L.
 */

export type ReportSpan = "ytd" | "12m"

function spanRange(span: ReportSpan): DayRange {
  const day = workspaceDay(today())
  return span === "ytd" ? { from: `${parts(day).year}-01-01`, to: day } : { from: addMonths(addDays(day, 1), -12), to: day }
}

const spanText = (span: ReportSpan) => (span === "ytd" ? `${parts(workspaceDay(today())).year} to date` : "the last 12 months")

export function RevenueReport() {
  const [span, setSpan] = React.useState<ReportSpan>("ytd")
  return (
    <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
      <YearlyReport span={span} onSpanChange={setSpan} className="xl:col-span-8" />
      <ReportSummary span={span} className="xl:col-span-4" />
    </div>
  )
}

function YearlyReport({ span, onSpanChange, className }: { span: ReportSpan; onSpanChange: (span: ReportSpan) => void; className?: string }) {
  const query = useRevenueStreams(span)
  const [hidden, setHidden] = React.useState<string[]>([])
  const colors = useChartColors(revenueStreams.map((stream) => stream.id))
  const series = revenueStreams.map((stream) => ({ key: stream.id, label: stream.name, color: colors[stream.id] }))
  const rows = (query.data ?? []) as unknown as ChartRow[]
  return (
    <ChartCard
      title="Revenue by stream"
      description={`Monthly, ${spanText(span)}`}
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      empty={query.data?.every((row) => row.total === 0)}
      height={256}
      actions={<SegmentedControl size="sm" ariaLabel="Report range" value={span} onChange={onSpanChange} options={[{ value: "ytd", label: "YTD" }, { value: "12m", label: "12M" }]} />}
      legend={
        <ChartLegend
          onToggle={(key) => setHidden((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))}
          items={series.map((item) => ({ ...item, hidden: hidden.includes(item.key), value: <Money value={sumBy(query.data ?? [], (row) => row[item.key as "products"])} compact /> }))}
        />
      }
      table={{
        columns: [{ key: "label", label: "Month", kind: "text" }, ...series.map((item) => ({ key: item.key, label: item.label, kind: "money" as const })), { key: "total", label: "Total", kind: "money" }],
        rows: (query.data ?? []).map((row) => ({ label: row.label, products: row.products, services: row.services, interest: row.interest, total: row.total })),
      }}
      className={className}
    >
      <StackedBars data={rows} series={series} hidden={hidden} label={`Revenue by stream, ${spanText(span)}`} />
    </ChartCard>
  )
}

function ReportSummary({ span, className }: { span: ReportSpan; className?: string }) {
  const range = React.useMemo(() => spanRange(span), [span])
  const query = useProfitSummary(range)
  const [open, setOpen] = React.useState(false)
  const data = query.data
  const versus = comparisonLabel(range)
  const rows = data
    ? [
        { key: "income", label: "Total income", icon: ArrowDownLeft, value: data.income, change: data.change.income, intent: intentOf("income"), share: 100 },
        { key: "expense", label: "Total expense", icon: ArrowUpRight, value: data.expense, change: data.change.expense, intent: intentOf("expenses"), share: data.income ? (data.expense / data.income) * 100 : 0 },
        { key: "profit", label: "Total profit", icon: Scale, value: data.profit, change: data.change.net, intent: intentOf("profit"), share: data.income ? Math.max(0, (data.profit / data.income) * 100) : 0 },
      ]
    : []

  return (
    <SectionCard
      title="Report summary"
      description={`${span === "ytd" ? "Year to date" : "Last 12 months"} · ${versus}`}
      className={className}
      footer={<CardFooterLink onClick={() => setOpen(true)}>Open full report</CardFooterLink>}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : !data ? (
        <div className="flex flex-col gap-5" aria-hidden>
          <Skeleton className="h-9 w-40" />
          <SkeletonLines lines={6} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-caption text-muted-foreground">Monthly average income</span>
            <Money value={data.monthlyAverage} compact size="kpi" className="text-kpi" />
          </div>
          <ul className="flex flex-col gap-4">
            {rows.map((row) => (
              <li key={row.key} className="flex items-start gap-3">
                <IconChip icon={row.icon} />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-small text-muted-foreground">{row.label}</span>
                    <Money value={row.value} className={cn("text-body-strong", row.key === "profit" && row.value < 0 && "text-negative-text")} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <Meter value={row.share} tone={row.key === "expense" ? "muted" : "primary"} className="flex-1" ariaLabel={`${row.label}: ${formatPercent(row.share, { decimals: 0 })} of income`} />
                    {row.change != null ? <Delta value={row.change} intent={row.intent} /> : <span className="text-caption text-muted-foreground">—</span>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ProfitAndLossSheet open={open} onOpenChange={setOpen} range={range} title={span === "ytd" ? "Year to date" : "Last 12 months"} />
    </SectionCard>
  )
}

/** The full report: income and expense categories for the span, with totals and the profit line. */
function ProfitAndLossSheet({ open, onOpenChange, range, title }: { open: boolean; onOpenChange: (open: boolean) => void; range: DayRange; title: string }) {
  const income = useCategoryTotals("income", range)
  const expense = useCategoryTotals("expense", range)
  const totalIncome = sumBy(income.data ?? [], (entry) => entry.amount)
  const totalExpense = sumBy(expense.data ?? [], (entry) => entry.amount)
  const loading = income.isPending || expense.isPending
  const section = (label: string, entries: { id: string; name: string; amount: number }[], total: number) => (
    <tbody>
      <tr>
        <th colSpan={2} scope="colgroup" className="bg-muted/60 px-5 py-2 text-left text-overline text-muted-foreground uppercase">
          {label}
        </th>
      </tr>
      {entries.map((entry) => (
        <tr key={entry.id} className="border-b last:border-b-0">
          <th scope="row" className="px-5 py-2.5 text-left font-normal">
            {entry.name}
          </th>
          <td className="px-5 py-2.5 text-right">
            <Money value={entry.amount} />
          </td>
        </tr>
      ))}
      <tr className="border-b">
        <th scope="row" className="px-5 py-2.5 text-left text-body-strong">
          Total {label.toLowerCase()}
        </th>
        <td className="px-5 py-2.5 text-right text-body-strong">
          <Money value={total} />
        </td>
      </tr>
    </tbody>
  )
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-md">
        <SheetHeader className="border-b p-5">
          <SheetTitle className="text-h2">Profit & loss</SheetTitle>
          <SheetDescription>{title} · every income and expense category</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <SkeletonLines lines={10} className="p-5" />
          ) : !income.data?.length && !expense.data?.length ? (
            <EmptyState title="Nothing booked in this range" />
          ) : (
            <table className="w-full text-small tabular-nums">
              <caption className="sr-only">Profit and loss, {title.toLowerCase()}</caption>
              {section("Income", income.data ?? [], totalIncome)}
              {section("Expenses", expense.data ?? [], totalExpense)}
              <tfoot>
                <tr>
                  <th scope="row" className="px-5 py-3 text-left text-body-strong">
                    Net profit
                  </th>
                  <td className="px-5 py-3 text-right text-body-strong">
                    <Money value={totalIncome - totalExpense} sign tone={totalIncome - totalExpense >= 0 ? "positive" : "negative"} />
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** §12.1 "Top revenue sources": income categories for the period, largest first, bar = share of income. */
export function TopRevenueSources({ className }: { className?: string }) {
  const { period, range } = useWorkspace()
  const href = useWorkspaceHref()
  const query = useCategoryTotals("income")
  const total = sumBy(query.data ?? [], (entry) => entry.amount)
  return (
    <SectionCard
      title="Top revenue sources"
      description={`Share of income, ${periodPhrase(period, range)}`}
      className={className}
      footer={<CardFooterLink href={href("/transactions?group=income")}>View all income</CardFooterLink>}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !query.data?.length ? (
        <EmptyState compact title="No income in this period" />
      ) : (
        <div className="flex flex-col gap-1">
          {query.data.slice(0, 5).map((entry) => (
            <RankedBarRow
              key={entry.id}
              href={href(`/transactions?category=${entry.id}`)}
              leading={<IconChip icon={entry.icon} />}
              title={entry.name}
              subtitle={`${entry.count} ${entry.count === 1 ? "payment" : "payments"}`}
              value={<Money value={entry.amount} />}
              secondary={formatPercent((entry.amount / total) * 100)}
              share={(entry.amount / total) * 100}
              meterLabel={`${entry.name}: share of income`}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

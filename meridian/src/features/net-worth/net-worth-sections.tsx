"use client"

import { Flag } from "lucide-react"

import { DivergingBars, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { Donut, type Part } from "@/components/charts/part-to-whole"
import { EntityLogo } from "@/components/kit/entity-logo"
import { ListRow, RankedBarRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { chartChrome, chartSlots, polarityColors } from "@/lib/colors"
import { today } from "@/lib/data/clock"
import { diffDays, workspaceDay, type ISODay } from "@/lib/data/dates"
import { formatPercent } from "@/lib/format"
import { useNetWorth } from "@/lib/queries/obligations"

/**
 * §12.3 rows 2–3: asset allocation (categorical slots in fixed order, fixes D12), top holdings largest first (fixes
 * D10), liabilities with their paid-off share, month-over-month growth around a zero line (fixes D11) and debt payoff.
 */

const monthYear = (day: ISODay) => new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

function monthsUntil(day: ISODay) {
  return Math.max(0, Math.round(diffDays(day, workspaceDay(today())) / 30.44))
}

export function AssetAllocation({ className }: { className?: string }) {
  const query = useNetWorth()
  const parts: Part[] = (query.data?.assets ?? []).map((slice, index) => ({
    key: slice.key,
    label: slice.name,
    value: slice.value,
    // slots follow the class, never the rank (§8.2); hand-added "Other assets" is the neutral slice
    color: slice.key === "other" ? chartChrome.other : chartSlots[index],
  }))
  return (
    <ChartCard
      title="Asset allocation"
      description="Total assets by class · investments at the latest quotes"
      className={className}
      loading={query.isPending}
      empty={query.data && parts.every((part) => part.value <= 0)}
      emptyTitle="No assets yet"
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton="donut"
      height={200}
      table={{ columns: [{ key: "label", label: "Asset class", kind: "text" }, { key: "value", label: "Value", kind: "money" }, { key: "share", label: "Share", kind: "percent" }], rows: (query.data?.assets ?? []).map((slice) => ({ label: slice.name, value: slice.value, share: slice.share })) }}
    >
      <Donut parts={parts} centerLabel="Total assets" legend="below" label="Asset allocation" />
    </ChartCard>
  )
}

export function TopHoldings({ className }: { className?: string }) {
  const href = useWorkspaceHref()
  const query = useNetWorth()
  const holdings = query.data?.topHoldings ?? []
  const total = query.data?.totalAssets ?? 0
  return (
    <SectionCard
      title="Top holdings"
      description="Largest first, share of total assets"
      className={className}
      footer={<CardFooterLink href={href("/investments/equities")}>View investments</CardFooterLink>}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !holdings.length ? (
        <EmptyState compact title="No holdings yet" />
      ) : (
        <div className="flex flex-col gap-1">
          {holdings.map((row) => (
            <ListRow
              key={row.id}
              href={href(row.href)}
              leading={<EntityLogo name={row.name} size="md" />}
              title={row.name}
              subtitle={row.institution}
              value={<Money value={row.amount} />}
              secondary={formatPercent((row.amount / total) * 100)}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

export function Liabilities({ className }: { className?: string }) {
  const href = useWorkspaceHref()
  const query = useNetWorth()
  const all = query.data?.liabilities ?? []
  const shown = all.slice(0, 5)
  return (
    <SectionCard
      title="Liabilities"
      description="Largest first · bar = share paid off"
      className={className}
      footer={
        <>
          <CardFooterLink href={href("/emis")}>Loans & EMIs</CardFooterLink>
          {all.length > shown.length && <span className="text-caption text-muted-foreground">+{all.length - shown.length} more in the register</span>}
        </>
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !shown.length ? (
        <EmptyState compact title="No liabilities" description="Nothing owed in this entity." />
      ) : (
        <div className="flex flex-col gap-1">
          {shown.map((item) => (
            <RankedBarRow
              key={item.id}
              href={href(item.href)}
              title={item.name}
              subtitle={
                item.monthly ? (
                  <>
                    {item.lender} · <Money value={item.monthly} showCents={false} />
                    /mo
                  </>
                ) : (
                  item.lender
                )
              }
              value={<Money value={item.amount} />}
              secondary={`${Math.round(item.paidShare)}% paid off`}
              share={item.paidShare}
              meterTone="goal"
              meterLabel={`${item.name}: ${Math.round(item.paidShare)}% paid off`}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

export function GrowthRate({ className }: { className?: string }) {
  const query = useNetWorth()
  const rows = (query.data?.growth ?? []).map((month) => ({ label: month.partial ? `${month.label}*` : month.label, value: month.value })) as ChartRow[]
  return (
    <ChartCard
      title="Net worth growth rate"
      description="Month over month, last 12 months · * this month so far"
      className={className}
      loading={query.isPending}
      empty={query.data && rows.length === 0}
      emptyTitle="Not enough history yet"
      error={query.error}
      onRetry={() => void query.refetch()}
      height={232}
      legend={
        <ChartLegend
          items={[
            { key: "up", label: "Growth", color: polarityColors.positive },
            { key: "down", label: "Decline", color: polarityColors.negative },
          ]}
        />
      }
      table={{ columns: [{ key: "label", label: "Month", kind: "text" }, { key: "value", label: "Change", kind: "percent" }], rows: (query.data?.growth ?? []).map((month) => ({ label: month.label, value: month.value })) }}
    >
      <DivergingBars data={rows} label="Net worth growth rate, month over month" />
    </ChartCard>
  )
}

export function DebtPayoff({ className }: { className?: string }) {
  const href = useWorkspaceHref()
  const query = useNetWorth()
  const data = query.data
  const next = data?.nextPayoff
  return (
    <SectionCard title="Debt payoff progress" description="Loan principal repaid" className={className} footer={<CardFooterLink href={href("/emis")}>Plan prepayments</CardFooterLink>}>
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : !data ? (
        <div className="flex flex-col gap-4" aria-hidden>
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-2 w-full" />
          <SkeletonLines lines={4} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <p className="text-small text-muted-foreground">
              <span className="text-kpi text-foreground tabular-nums">{formatPercent(data.debtPaidShare, { decimals: 0 })}</span> of total debt paid off
            </p>
            <Meter value={data.debtPaidShare} tone="goal" size="lg" ariaLabel={`${Math.round(data.debtPaidShare)}% of loan principal paid off`} />
          </div>
          <dl className="flex flex-col divide-y text-small">
            <div className="flex items-baseline justify-between gap-3 pb-2.5">
              <dt className="text-muted-foreground">Remaining balance</dt>
              <dd className="text-body-strong">
                <Money value={data.totalLiabilities} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="text-muted-foreground">Monthly payments</dt>
              <dd className="text-body-strong">
                <Money value={data.monthlyDebtPayments} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="text-muted-foreground">Projected debt-free</dt>
              <dd className="text-body-strong">{data.debtFree ? monthYear(data.debtFree) : "Debt-free"}</dd>
            </div>
            {next?.payoffDate && (
              <div className="flex flex-col gap-1 pt-2.5">
                <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
                  <span aria-hidden className="size-2 rounded-full bg-gold" />
                  Next milestone
                </dt>
                <dd className="flex items-start gap-1.5 text-body-strong">
                  <Flag aria-hidden strokeWidth={1.75} className="mt-0.5 size-4 shrink-0 text-gold-foreground" />
                  <span>
                    {next.loan.type} paid off in {monthsUntil(next.payoffDate)} {monthsUntil(next.payoffDate) === 1 ? "month" : "months"}{" "}
                    <span className="font-normal whitespace-nowrap text-muted-foreground">· {monthYear(next.payoffDate)}</span>
                  </span>
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </SectionCard>
  )
}

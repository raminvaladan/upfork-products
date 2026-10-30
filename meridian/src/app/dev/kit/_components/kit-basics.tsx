"use client"

import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Hourglass,
  Landmark,
  Plus,
  RefreshCw,
  Scale,
  Trophy,
  Wallet,
} from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { MiniBars, Sparkline } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { EntityLogo } from "@/components/kit/entity-logo"
import { IconChip } from "@/components/kit/icon-chip"
import { InsightCard, InsightCardSkeleton } from "@/components/kit/insight-card"
import { KeyboardShortcut } from "@/components/kit/keyboard-shortcut"
import { ListRow, RankedBarRow, TimelineRow } from "@/components/kit/list-row"
import { Meter, Ring } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { AlertBanner, PageHeader } from "@/components/kit/page-header"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { chartSlots, flowColors } from "@/lib/colors"
import { formatDate, formatNumber, formatPercent } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { useCards } from "@/lib/queries/accounts"
import { useCashTotals, useCategoryTotals, useInsights, useProfitSummary, useRevenueStreams } from "@/lib/queries/cash"
import { useEquities } from "@/lib/queries/investments"
import { useLoans, useNetWorth } from "@/lib/queries/obligations"
import { useBudgets, useGoals, useUpcomingBills } from "@/lib/queries/spending"

import { KitSection } from "./kit-showcase"

function PageAnatomy() {
  const [tab, setTab] = React.useState<"overview" | "activity" | "settings">("overview")
  const [alerts, setAlerts] = React.useState({ negative: true, warning: true, info: true, positive: true })
  return (
    <KitSection id="page" title="Page anatomy" description="PageHeader (§11.1) with meta, secondary and primary actions and a sub-navigation; AlertBanner in every intent (§7.2).">
      <div className="flex flex-col gap-4 rounded-xl border border-dashed p-4">
        <PageHeader
          level={2}
          title="Finance overview"
          description="Company-wide performance for this month."
          meta={
            <span className="inline-flex items-center gap-1">
              Updated 2 min ago
              <Button variant="ghost" size="icon-xs" aria-label="Refresh" onClick={() => toast("Refreshed")}>
                <RefreshCw strokeWidth={1.75} />
              </Button>
            </span>
          }
          actions={
            <>
              <Button variant="secondary">
                <Download strokeWidth={1.75} />
                Export
              </Button>
              <Button>
                <Plus strokeWidth={1.75} />
                New transaction
              </Button>
            </>
          }
        >
          <SegmentedControl
            ariaLabel="Sections"
            value={tab}
            onChange={setTab}
            options={[
              { value: "overview", label: "Overview" },
              { value: "activity", label: "Activity" },
              { value: "settings", label: "Settings" },
            ]}
            className="mb-3"
          />
        </PageHeader>
        {alerts.negative && (
          <AlertBanner
            tone="negative"
            onDismiss={() => setAlerts((value) => ({ ...value, negative: false }))}
            actions={<Button size="sm" variant="secondary">Pay now</Button>}
          >
            Northgate Auto Finance EMI of <Money value={610} className="font-semibold" /> is 4 days overdue.
          </AlertBanner>
        )}
        {alerts.warning && (
          <AlertBanner tone="warning" onDismiss={() => setAlerts((value) => ({ ...value, warning: false }))}>
            Entertainment budget at 68% with 3 days left.
          </AlertBanner>
        )}
        {alerts.info && <AlertBanner tone="info" onDismiss={() => setAlerts((value) => ({ ...value, info: false }))}>Bank feeds sync every 30 minutes.</AlertBanner>}
        {alerts.positive && <AlertBanner tone="positive" onDismiss={() => setAlerts((value) => ({ ...value, positive: false }))}>Payroll batch approved for the 9th.</AlertBanner>}
        <div className="flex flex-wrap items-center gap-3 text-small text-muted-foreground">
          Shortcuts: <KeyboardShortcut keys={["mod", "K"]} /> palette · <KeyboardShortcut keys={["G", "F"]} sequence /> finance
        </div>
      </div>
    </KitSection>
  )
}

function Kpis() {
  const cash = useCashTotals()
  const profit = useProfitSummary()
  const worth = useNetWorth()
  const loans = useLoans()
  const streams = useRevenueStreams("12m")
  const [incomeOnly, setIncomeOnly] = React.useState(false)
  const loading = cash.isPending
  const overdue = loans.data?.overdue[0]
  const months = streams.data ?? []
  const pairs = months.slice(-6).map((month, index, recent) => [month.total, months[months.length - 12 + index]?.total ?? recent[0].total] as [number, number])

  return (
    <KitSection id="kpis" title="KPIs" description="StatCard (§11.2): default, hero (the page's one signature surface), alert, interactive (applies a filter), loading. KpiStrip lays out 1 · 2 · 4 columns.">
      <KpiStrip>
        <StatCard
          label="Money in this month"
          icon={ArrowDownLeft}
          loading={loading}
          value={cash.data && <Money value={cash.data.current.income} compact size="kpi" />}
          delta={cash.data && <Delta value={cash.data.change.income ?? 0} intent={intentOf("income")} suffix="vs last month" />}
          chart={<MiniBars pairs={pairs} label="This year vs last year, six months" />}
          onClick={() => setIncomeOnly((value) => !value)}
          pressed={incomeOnly}
        />
        <StatCard
          label="Money out this month"
          icon={ArrowUpRight}
          loading={loading}
          value={cash.data && <Money value={cash.data.current.expense} compact size="kpi" />}
          delta={cash.data && <Delta value={cash.data.change.expense ?? 0} intent={intentOf("expenses")} suffix="vs last month" />}
          chart={<Sparkline values={months.map((month) => month.total)} color={flowColors.outflow} label="12-month trend" />}
        />
        <StatCard
          label="Runway"
          icon={Hourglass}
          loading={profit.isPending}
          value={profit.data?.runway.months ? `${formatNumber(profit.data.runway.months, { decimals: 1 })} months` : "—"}
          footnote={profit.data && <>Liquid cash over 6-month average burn</>}
        />
        <StatCard
          variant="alert"
          tone="negative"
          label="Next instalment"
          icon={Hourglass}
          loading={loans.isPending}
          value={overdue ? `${-overdue.dueIn} days overdue` : "On time"}
          footnote={overdue && <>{overdue.loan.lender} · <Money value={overdue.loan.emi} /></>}
        />
      </KpiStrip>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr] xl:gap-5">
        <StatCard
          variant="hero"
          label="Total net worth"
          icon={Landmark}
          loading={worth.isPending}
          value={worth.data && <Money value={worth.data.value} size="display" showCents={false} />}
          delta={worth.data && <Delta value={((worth.data.weeks.at(-1)!.value - worth.data.weeks.at(-5)!.value) / worth.data.weeks.at(-5)!.value) * 100} intent={intentOf("netWorth")} suffix="vs last month" />}
          chart={worth.data && <Sparkline values={worth.data.weeks.map((point) => point.value)} label="12-week net worth" />}
        />
        <StatCard label="Loading" icon={Wallet} value={null} loading />
      </div>
    </KitSection>
  )
}

function Insights() {
  const insights = useInsights("finance")
  return (
    <KitSection id="insights" title="Insights" description="InsightCard (§11.7): one sentence from the data with its number emphasised; “Why?” opens Ask Meridian with the question asked.">
      <div className="grid gap-4 md:grid-cols-3 xl:gap-5">
        {insights.isPending
          ? [0, 1, 2].map((index) => <InsightCardSkeleton key={index} />)
          : insights.data?.map((insight) => <InsightCard key={insight.id} insight={insight} />)}
      </div>
    </KitSection>
  )
}

function Lists() {
  const revenue = useCategoryTotals("income")
  const bills = useUpcomingBills(30)
  const equities = useEquities()
  const total = revenue.data?.reduce((sum, entry) => sum + entry.amount, 0) ?? 0
  const top = [...(equities.data?.positions ?? [])].sort((a, b) => b.value - a.value).slice(0, 5)
  return (
    <KitSection id="lists" title="Lists" description="ListRow, RankedBarRow and TimelineRow (§11.3) inside SectionCards with a footer link. Whole rows are links where they lead somewhere.">
      <div className="grid gap-4 lg:grid-cols-3 xl:gap-5">
        <SectionCard title="Top holdings" description="Equities by value" footer={<CardFooterLink href="/investments/equities">View all holdings</CardFooterLink>}>
          {equities.isPending ? (
            <SkeletonLines lines={5} />
          ) : (
            top.map((position) => (
              <ListRow
                key={position.id}
                href="/investments/equities"
                logoName={position.name}
                title={position.name}
                subtitle={<span className="font-mono">{position.symbol}</span>}
                value={<Money value={position.value} />}
                secondary={<Delta value={position.dayShare} intent={intentOf("holdingsValue")} />}
              />
            ))
          )}
        </SectionCard>
        <SectionCard title="Top revenue sources" description="This month, share of income" footer={<CardFooterLink href="/transactions">View transactions</CardFooterLink>}>
          {revenue.isPending ? (
            <SkeletonLines lines={5} />
          ) : (
            revenue.data?.slice(0, 5).map((entry) => (
              <RankedBarRow
                key={entry.id}
                leading={<IconChip icon={entry.icon} />}
                title={entry.name}
                subtitle={entry.kind}
                value={<Money value={entry.amount} />}
                share={(entry.amount / total) * 100}
              />
            ))
          )}
        </SectionCard>
        <SectionCard
          title="Upcoming bills"
          description="Next 30 days, soonest first"
          footer={
            bills.data && (
              <span className="text-small text-muted-foreground">
                <Money value={bills.data.total} className="font-semibold text-foreground" /> due in 30 days
              </span>
            )
          }
        >
          {bills.isPending ? (
            <SkeletonLines lines={5} />
          ) : (
            bills.data?.bills.map((bill) => (
              <TimelineRow
                key={bill.id}
                date={bill.nextDue}
                title={bill.name}
                subtitle={bill.payee}
                value={<Money value={bill.amount} />}
                action={
                  <Button variant="ghost" size="sm" className="h-7" onClick={() => toast(`${bill.name} scheduled`)}>
                    {bill.autopay ? "Schedule" : "Pay"}
                  </Button>
                }
              />
            ))
          )}
        </SectionCard>
      </div>
    </KitSection>
  )
}

function Meters() {
  const budgets = useBudgets()
  const goals = useGoals()
  const cards = useCards()
  const goal = goals.data?.[0]
  return (
    <KitSection id="meters" title="Meters & rings" description="Meter (§11.4): limit colours at 75% / 90% / over 100% with stripes, today's pace tick, goal meters in positive, segments; Ring for goals only.">
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr] xl:gap-5">
        <SectionCard title="Budget by category" description="This month · tick = today's pace">
          {budgets.isPending ? (
            <SkeletonLines lines={6} />
          ) : (
            <div className="flex flex-col gap-4">
              {budgets.data?.rows.map((row) => (
                <Meter
                  key={row.categoryId}
                  label={row.name}
                  valueLabel={
                    <>
                      <Money value={row.spent} /> of <Money value={row.limit} />
                    </>
                  }
                  value={row.spent}
                  max={row.limit}
                  ticks={[{ at: (row.paceShare / 100) * row.limit, label: "Today's pace" }]}
                />
              ))}
              <Meter label="Over-limit example" valueLabel="112%" value={112} max={100} ariaLabel="Over-limit example" />
              <Meter label="Warning example" valueLabel="81%" value={81} max={100} ariaLabel="Warning example" />
            </div>
          )}
        </SectionCard>
        <div className="flex flex-col gap-4 xl:gap-5">
          <SectionCard title="Emergency fund" actions={<StatusBadge status="on-track" />}>
            {!goal ? (
              <Skeleton className="h-24" />
            ) : (
              <div className="flex items-center gap-5">
                <Ring value={goal.share} ariaLabel={`${goal.goal.name}: ${Math.round(goal.share)}% saved`}>
                  <span className="text-kpi tabular-nums">{Math.round(goal.share)}%</span>
                </Ring>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="text-body">
                    <Money value={goal.saved} className="font-semibold" /> of <Money value={goal.target} />
                  </p>
                  <p className="text-small text-positive-text">
                    <Money value={goal.thisMonth} sign tone="positive" /> this month
                  </p>
                  <p className="text-caption text-muted-foreground">
                    Projected {goal.projectedCompletion ? formatDate(goal.projectedCompletion, "medium") : "—"}
                  </p>
                  <Meter value={goal.share} tone="goal" ticks={goal.milestones.map((item) => ({ at: item.milestone, label: `${item.milestone}%` }))} ariaLabel="Goal milestones" />
                  <div className="flex gap-3 text-caption text-muted-foreground">
                    {goal.milestones.map((item) => (
                      <span key={item.milestone} className="inline-flex items-center gap-1">
                        <span aria-hidden className={item.reached ? "size-1.5 rounded-full bg-gold" : "size-1.5 rounded-full bg-muted-foreground/40"} />
                        {item.milestone}%<span className="sr-only">{item.reached ? " reached" : " not reached"}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </SectionCard>
          <SectionCard title="Credit utilisation" description="Segments per card, target under 30%">
            {cards.data ? (
              <Meter
                value={cards.data.utilization.used}
                max={cards.data.utilization.limit}
                size="lg"
                segments={cards.data.utilization.cards.map((card, index) => ({ value: card.used, color: chartSlots[index], label: card.label }))}
                ticks={[{ at: cards.data.utilization.limit * 0.3, label: "Healthy < 30%" }]}
                label={formatPercent(cards.data.utilization.share)}
                valueLabel={
                  <>
                    <Money value={cards.data.utilization.used} compact /> of <Money value={cards.data.utilization.limit} compact />
                  </>
                }
                ariaLabel="Credit utilisation"
              />
            ) : (
              <Skeleton className="h-10" />
            )}
          </SectionCard>
        </div>
      </div>
    </KitSection>
  )
}

function States() {
  return (
    <KitSection id="states" title="States" description="EmptyState, ErrorState (with digest + copy), skeleton lines and the compact one-line empty state (§11.7).">
      <div className="grid gap-4 md:grid-cols-3 xl:gap-5">
        <SectionCard title="Empty">
          <EmptyState title="No transactions match these filters" description="Try another search, or clear the filters." action={<Button variant="secondary" size="sm">Clear filters</Button>} />
        </SectionCard>
        <SectionCard title="Error">
          <ErrorState onRetry={() => toast("Retrying…")} digest="E-7F3A21" />
        </SectionCard>
        <SectionCard title="Loading and low count">
          <div className="flex flex-col gap-4">
            <SkeletonLines lines={4} />
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-[10px]" />
              <SkeletonLines lines={2} className="flex-1" />
            </div>
            <EmptyState compact title="No other bills due this month" action={<CardFooterLink href="/dashboard/cash-flow">View all bills</CardFooterLink>} />
            <div className="flex items-center gap-2 text-small text-muted-foreground">
              <IconChip icon={Trophy} tone="gold" /> Longest no-spend streak <span className="ml-auto font-medium text-foreground">2 days</span>
            </div>
            <div className="flex items-center gap-2 text-small text-muted-foreground">
              <IconChip icon={Scale} /> Neutral chip <EntityLogo name="Kestrel Robotics" size="xs" />
            </div>
          </div>
        </SectionCard>
      </div>
    </KitSection>
  )
}

export function KitBasics() {
  return (
    <>
      <PageAnatomy />
      <Kpis />
      <Insights />
      <Lists />
      <Meters />
      <States />
    </>
  )
}

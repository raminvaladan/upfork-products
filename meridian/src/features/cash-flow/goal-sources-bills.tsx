"use client"

import { Ellipsis, Plus } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { DivergingList } from "@/components/charts/part-to-whole"
import { ChartCard } from "@/components/charts/chart-card"
import { TimelineRow } from "@/components/kit/list-row"
import { Meter, Ring } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { FormSheet } from "@/components/kit/form-sheet"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { useShell } from "@/components/shell/shell-provider"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { flowColors } from "@/lib/colors"
import { categoryById } from "@/lib/data/categories"
import { sumBy } from "@/lib/data/seed"
import { dataActions } from "@/lib/data/store"
import { daysFromNow, formatDate, formatMoney } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useTopFlowSources } from "@/lib/queries/cash"
import { useGoals, useUpcomingBills } from "@/lib/queries/spending"
import { useCurrency } from "@/components/kit/currency-context"

/**
 * §12.2 row 3: the savings goal as a compact card (fixes D7), the top cash-flow sources around a centre line, and the
 * bills due in 30 days, soonest first (fixes D8), each with Pay or Schedule.
 */

const monthYear = (day: string) => new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

export function SavingsGoal({ className }: { className?: string }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const query = useGoals()
  const entry = query.data?.[0]
  const [sheet, setSheet] = React.useState<"add" | "edit" | null>(null)
  const [amount, setAmount] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  function openSheet(kind: "add" | "edit") {
    setAmount(kind === "edit" && entry ? entry.target : null)
    setError(null)
    setSheet(kind)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!entry) return
    if (!amount || amount <= 0) return setError("Enter an amount above zero")
    if (sheet === "edit" && amount < entry.saved) return setError(`The target can't be below what's saved (${formatMoney(entry.saved, { currency })})`)
    if (sheet === "add") {
      const undo = dataActions.addGoalContribution(entityId, entry.goal.id, amount)
      toast(`${formatMoney(amount, { currency })} added to ${entry.goal.name}`, { action: { label: "Undo", onClick: undo } })
    } else {
      const before = entry.target
      dataActions.setGoalTarget(entityId, entry.goal.id, amount)
      toast(`${entry.goal.name} target is now ${formatMoney(amount, { currency })}`, { action: { label: "Undo", onClick: () => dataActions.setGoalTarget(entityId, entry.goal.id, before) } })
    }
    setSheet(null)
  }

  return (
    <SectionCard
      title="Savings goal"
      description={entry?.goal.name ?? "Emergency fund"}
      className={className}
      actions={
        entry && (
          <>
            <Button variant="secondary" size="sm" className="h-8" onClick={() => openSheet("add")}>
              <Plus strokeWidth={1.75} />
              Add funds
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Goal options">
                  <Ellipsis strokeWidth={1.75} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => openSheet("edit")}>Edit goal</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <div className="flex items-center gap-5" aria-hidden>
          <Skeleton className="size-24 rounded-full" />
          <SkeletonLines lines={4} className="flex-1" />
        </div>
      ) : !entry ? (
        <EmptyState compact title="No savings goal yet" />
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex items-center gap-5">
            <Ring value={entry.share} size={96} ariaLabel={`${entry.goal.name}: ${Math.round(entry.share)}% saved`}>
              <span className="text-kpi tabular-nums">{Math.round(entry.share)}%</span>
            </Ring>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-body">
                <Money value={entry.saved} showCents={false} className="text-body-strong" /> <span className="text-muted-foreground">of</span>{" "}
                <Money value={entry.target} showCents={false} />
              </p>
              <p className="text-small">
                <Money value={entry.thisMonth} sign showCents={false} tone={entry.thisMonth > 0 ? "positive" : "muted"} /> <span className="text-muted-foreground">this month</span>
              </p>
              <p className="text-small text-muted-foreground">
                {entry.share >= 100 ? <StatusBadge status="completed" label="Reached" /> : <>Projected {entry.projectedCompletion ? monthYear(entry.projectedCompletion) : "—"}</>}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Meter value={Math.min(100, entry.share)} tone="goal" ticks={entry.milestones.map((item) => ({ at: item.milestone, label: `${item.milestone}%` }))} ariaLabel="Goal milestones" />
            <div className="grid grid-cols-4 text-caption text-muted-foreground">
              {entry.milestones.map((item) => (
                <span key={item.milestone} className="inline-flex items-center gap-1 justify-self-end">
                  <span aria-hidden className={item.reached ? "size-1.5 rounded-full bg-gold" : "size-1.5 rounded-full bg-muted-foreground/40"} />
                  {item.milestone}%<span className="sr-only">{item.reached ? " reached" : " not reached"}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="mt-auto flex flex-col border-t pt-3">
            <span className="pb-1 text-caption text-muted-foreground">Recent contributions</span>
            <ul className="flex flex-col divide-y text-small">
              {entry.goal.contributions
                .slice(-3)
                .reverse()
                .map((item, index) => (
                  <li key={`${item.date}-${index}`} className="flex items-baseline justify-between gap-3 py-2 last:pb-0">
                    <span className="text-muted-foreground">{formatDate(item.date, "medium")}</span>
                    <Money value={item.amount} sign tone="positive" />
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}
      {entry && (
        <FormSheet
          open={sheet !== null}
          onOpenChange={(open) => !open && setSheet(null)}
          title={sheet === "edit" ? "Edit goal" : "Add funds"}
          description={sheet === "edit" ? `Change the target of ${entry.goal.name}.` : `Move money into ${entry.goal.name}.`}
          formId="goal-form"
          submitLabel={sheet === "edit" ? "Save target" : "Add funds"}
        >
          <form id="goal-form" onSubmit={submit} className="flex flex-col gap-2" noValidate>
            <Label htmlFor="goal-amount">{sheet === "edit" ? "Target" : "Amount"}</Label>
            <MoneyInput id="goal-amount" size="lg" value={amount} onChange={setAmount} invalid={Boolean(error)} placeholder="0.00" aria-describedby={error ? "goal-amount-error" : undefined} />
            {error ? (
              <p id="goal-amount-error" className="text-caption text-negative-text">
                {error}
              </p>
            ) : (
              <p className="text-caption text-muted-foreground">
                Saved so far <Money value={entry.saved} />, target <Money value={entry.target} />.
              </p>
            )}
          </form>
        </FormSheet>
      )}
    </SectionCard>
  )
}

export function TopFlowSources({ className }: { className?: string }) {
  const { period, range } = useWorkspace()
  const href = useWorkspaceHref()
  const query = useTopFlowSources()
  return (
    <ChartCard
      title="Top cash flow sources"
      description={`${periodPhrase(period, range)[0].toUpperCase()}${periodPhrase(period, range).slice(1)} · in right, out left`}
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      empty={query.data?.length === 0}
      skeleton="list"
      png={false}
      height={232}
      className={className}
      table={{ columns: [{ key: "label", label: "Category", kind: "text" }, { key: "value", label: "Amount", kind: "money" }], rows: (query.data ?? []).map((entry) => ({ label: entry.name, value: entry.signed })) }}
      footer={
        query.data?.length ? (
          <span className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-small text-muted-foreground">
            <span>
              In <Money value={sumBy(query.data.filter((entry) => entry.signed > 0), (entry) => entry.amount)} compact className="text-body-strong text-foreground" /> · out{" "}
              <Money value={sumBy(query.data.filter((entry) => entry.signed < 0), (entry) => entry.amount)} compact className="text-body-strong text-foreground" />
            </span>
            <span>
              Net <Money value={sumBy(query.data, (entry) => entry.signed)} compact sign tone={sumBy(query.data, (entry) => entry.signed) >= 0 ? "positive" : "negative"} className="text-body-strong" />
            </span>
          </span>
        ) : undefined
      }
    >
      <DivergingList
        items={(query.data ?? []).map((entry) => ({
          key: entry.id,
          label: entry.name,
          value: entry.amount,
          signed: entry.signed,
          sublabel: categoryById(entry.id).kind,
          color: "",
          href: href(`/transactions?category=${entry.id}`),
        }))}
        positiveColor={flowColors.inflow}
        negativeColor={flowColors.outflow}
      />
    </ChartCard>
  )
}

export function UpcomingBills({ className }: { className?: string }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const href = useWorkspaceHref()
  const shell = useShell()
  const query = useUpcomingBills(30)
  const bills = query.data?.bills ?? []

  function pay(bill: (typeof bills)[number]) {
    const undo = dataActions.payBill(entityId, bill.id)
    toast(`${bill.name} paid`, { description: `${formatMoney(bill.amount, { currency })} to ${bill.payee}`, action: { label: "Undo", onClick: undo } })
  }

  function schedule(bill: (typeof bills)[number]) {
    dataActions.setBillAutopay(entityId, bill.id, true)
    toast(`${bill.name} is scheduled`, {
      description: `It pays itself on ${formatDate(bill.nextDue, "medium")}.`,
      action: { label: "Undo", onClick: () => dataActions.setBillAutopay(entityId, bill.id, false) },
    })
  }

  return (
    <SectionCard
      title="Upcoming bills"
      description="Next 30 days, soonest first"
      className={className}
      footer={
        query.data && (
          <>
            <span className="text-small text-muted-foreground">
              <Money value={query.data.total} className="font-semibold text-foreground" /> due in 30 days
            </span>
            <CardFooterLink href={href("/money-management/budget")}>Budget</CardFooterLink>
          </>
        )
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !bills.length ? (
        <EmptyState compact title="Nothing due in the next 30 days" />
      ) : (
        <div className="flex flex-col gap-1">
          {bills.map((bill) => (
            <TimelineRow
              key={bill.id}
              date={bill.nextDue}
              title={bill.name}
              subtitle={bill.needsApproval ? "Needs approval" : bill.autopay ? `${bill.payee} · Auto-pay` : bill.payee}
              value={<Money value={bill.amount} />}
              action={
                // auto-pay bills need nothing; a payroll batch waits for an approver; the rest are paid now when due
                // within 3 days, or scheduled to pay themselves on the due date
                bill.needsApproval ? (
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => shell.open("notifications")}>
                    Review
                  </Button>
                ) : bill.autopay ? undefined : daysFromNow(bill.nextDue) <= 3 ? (
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => pay(bill)}>
                    Pay
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => schedule(bill)}>
                    Schedule
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

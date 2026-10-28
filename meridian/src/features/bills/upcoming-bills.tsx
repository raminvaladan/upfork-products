"use client"

import { CalendarCheck } from "lucide-react"
import { toast } from "sonner"

import { useCurrency } from "@/components/kit/currency-context"
import { TimelineRow } from "@/components/kit/list-row"
import { Money } from "@/components/kit/money"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { useShell } from "@/components/shell/shell-provider"
import { Button } from "@/components/ui/button"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { categoryById } from "@/lib/data/categories"
import { dataActions } from "@/lib/data/store"
import { daysFromNow, formatDate, formatMoney } from "@/lib/format"
import { useBudgets, useUpcomingBills } from "@/lib/queries/spending"
import type { Bill } from "@/types/finance"

/**
 * Upcoming bills, shared by Cash flow (§12.2, the operating bills of the next 30 days, soonest first — fixes D8 — each
 * with Pay, Schedule or Review) and Budget (§12.6, what the budget is still charged this month — fixes D16: the card
 * is as tall as its rows, and a short list ends in a designed "nothing else" line instead of empty space).
 */

function useBillActions() {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  return {
    pay(bill: Bill) {
      const undo = dataActions.payBill(entityId, bill.id)
      toast(`${bill.name} paid`, { description: `${formatMoney(bill.amount, { currency })} to ${bill.payee}`, action: { label: "Undo", onClick: undo } })
    },
    schedule(bill: Bill) {
      dataActions.setBillAutopay(entityId, bill.id, true)
      toast(`${bill.name} is scheduled`, {
        description: `It pays itself on ${formatDate(bill.nextDue, "medium")}.`,
        action: { label: "Undo", onClick: () => dataActions.setBillAutopay(entityId, bill.id, false) },
      })
    },
  }
}

export function UpcomingBills({ className }: { className?: string }) {
  const href = useWorkspaceHref()
  const shell = useShell()
  const actions = useBillActions()
  const query = useUpcomingBills(30)
  const bills = query.data?.bills ?? []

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
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => actions.pay(bill)}>
                    Pay
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => actions.schedule(bill)}>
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

/**
 * Budget's "Upcoming bills": the team subscriptions that renew before the month ends (they charge a budgeted category
 * on the corporate card by themselves), then one quiet line saying nothing else is due.
 */
export function BudgetBills({ month, className }: { month?: string; className?: string }) {
  const href = useWorkspaceHref()
  const query = useBudgets(month)
  const bills = query.data?.bills
  const finished = query.data && !query.data.current

  return (
    <SectionCard
      title="Upcoming bills"
      description={finished ? "This month is closed" : bills ? `Due by ${formatDate(bills.until, "short")}` : "Due this month"}
      className={className}
      footer={
        <>
          <span className="text-small text-muted-foreground">
            {bills && bills.items.length > 0 ? (
              <>
                <Money value={bills.total} className="font-semibold text-foreground" /> still to come
              </>
            ) : (
              "Bills of every kind"
            )}
          </span>
          <CardFooterLink href={href("/dashboard/cash-flow")}>View all bills</CardFooterLink>
        </>
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={3} />
      ) : (
        <div className="flex flex-col gap-1">
          {bills?.items.map((item) => (
            <TimelineRow
              key={item.id}
              date={item.nextRenewal}
              title={item.name}
              subtitle={`${categoryById(item.categoryId).name} · ${item.cadence}`}
              value={<Money value={item.amount} />}
              href={href("/money-management/monthly-analytics")}
              ariaLabel={`${item.name}, ${formatMoney(item.amount)} due ${formatDate(item.nextRenewal, "medium")}`}
            />
          ))}
          <div className="flex items-center gap-3 py-2 text-small text-muted-foreground">
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-dashed text-muted-foreground">
              <CalendarCheck strokeWidth={1.75} className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-body-strong text-foreground">{bills?.items.length ? "No other bills due this month" : finished ? "Nothing was left to pay" : "No bills due this month"}</span>
              <span>{bills?.items.length ? "Everything else renews next month." : "Subscriptions renew next month."}</span>
            </span>
            {bills?.items.length === 0 && !finished && <StatusBadge status="on-track" label="Clear" className="ml-auto" />}
          </div>
        </div>
      )}
    </SectionCard>
  )
}

"use client"

import { Calculator, CalendarClock, HandCoins, Landmark, Plus, Wallet } from "lucide-react"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { ExportMenu } from "@/components/kit/export-menu"
import { IconChip } from "@/components/kit/icon-chip"
import { ListRow, TimelineRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { AlertBanner, PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { PayDetail, PaySheet } from "@/features/payments/pay-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { simulatePrepayment, type LoanView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useAccounts } from "@/lib/queries/accounts"
import { useComparisonLabel } from "@/lib/queries/client"
import { useLoansPage } from "@/lib/queries/obligations"

import { AddLoanSheet, LoanSheet, SimulatorSheet, loanIcon, monthsText, tenureText } from "./loan-sheets"

const pageParsers = { sheet: parseAsStringLiteral(["new", "simulator"] as const) }

type Paying = { view: LoanView; kind: "emi" | "prepay"; amount: number }

/** Loans & EMIs (§12.16): every loan, what is due, how far each is paid off (D23), what the interest costs, and the simulator. */
/**
 * The upcoming list's foot: what autopay takes care of and what someone has to pay by hand over the next 30 days, then
 * the total. Under a short list it also fills the card's spare height (the row is as tall as Your loans).
 */
function DueSplit({ upcoming }: { upcoming: { loan: { emi: number; autopay?: boolean } }[] }) {
  const total = upcoming.reduce((sum, view) => sum + view.loan.emi, 0)
  const auto = upcoming.filter((view) => view.loan.autopay)
  const autoTotal = auto.reduce((sum, view) => sum + view.loan.emi, 0)
  const byHand = upcoming.length - auto.length
  const count = (n: number) => `${formatNumber(n)} ${n === 1 ? "payment" : "payments"}`
  return (
    <div className="mt-auto flex flex-col gap-3 border-t pt-3 text-small">
      <Meter value={autoTotal} max={total || 1} tone="primary" ariaLabel={`Autopay covers ${formatPercent(total ? (autoTotal / total) * 100 : 0, { decimals: 0 })} of the next 30 days`} />
      <dl className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
            <span aria-hidden className="size-2 rounded-full bg-primary" />
            On autopay
          </dt>
          <dd className="tabular-nums">
            <Money value={autoTotal} className="text-body-strong" /> <span className="text-caption text-muted-foreground">· {count(auto.length)}</span>
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
            <span aria-hidden className="size-2 rounded-full bg-muted ring-1 ring-border" />
            Paid by hand
          </dt>
          <dd className="tabular-nums">
            <Money value={total - autoTotal} className="text-body-strong" /> <span className="text-caption text-muted-foreground">· {count(byHand)}</span>
          </dd>
        </div>
      </dl>
      <p className="flex items-baseline justify-between gap-3 border-t pt-3">
        <span className="text-muted-foreground">Due in the next 30 days</span>
        <Money value={total} className="text-body-strong" />
      </p>
    </div>
  )
}

export function LoansOverview() {
  const { entityId, currency, period, range } = useWorkspace()
  const versus = useComparisonLabel()
  const query = useLoansPage()
  const accounts = useAccounts()
  const [state, setState] = useQueryStates(pageParsers)
  const [open, setOpen] = React.useState<string | null>(null)
  const [simulateFor, setSimulateFor] = React.useState<string | null>(null)
  const [paying, setPaying] = React.useState<Paying | null>(null)
  const [dismissed, setDismissed] = React.useState<string | null>(null)
  const data = query.data
  const accountName = (id: string) => accounts.data?.accounts.find((account) => account.id === id)?.name ?? "—"
  const shown = open ? (data?.loans.find((view) => view.loan.id === open) ?? null) : null
  const payingView = paying ? (data?.loans.find((view) => view.loan.id === paying.view.loan.id) ?? paying.view) : null
  const overdue = data?.overdue[0]
  const next = data?.next
  const money = (value: number) => formatMoney(value, { currency })

  const csv = () =>
    data && {
      title: "Loans",
      header: ["Type", "Lender", "Rate", "EMI", "Months paid", "Term", "Outstanding", "Paid off %", "Next due", "Status"],
      rows: data.loans.map((view) => [view.loan.type, view.loan.lender, view.loan.rate, view.loan.emi, view.loan.paidMonths, view.loan.termMonths, view.outstanding, Number(view.paidShare.toFixed(1)), view.status === "closed" ? "" : view.loan.nextDue, view.status]),
    }

  const openLoans = data?.open ?? []
  const interestRows = [...openLoans].sort((a, b) => b.remainingInterest - a.remainingInterest)
  const prepayPreview = (amount: number) => {
    if (!payingView || paying?.kind !== "prepay") return null
    const result = simulatePrepayment(payingView, { extraMonthly: 0, oneTime: amount })
    return result.interestSaved > 0 ? (
      <>
        saves <Money value={result.interestSaved} /> interest{result.monthsSaved ? ` and ${monthsText(result.monthsSaved)}` : ""}
      </>
    ) : null
  }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Loans & EMIs"
        description="Loans, payoff progress and upcoming instalments."
        meta={<UpdatedMeta />}
        actions={
          <>
            <Button variant="secondary" onClick={() => void setState({ sheet: "simulator" })}>
              <Calculator strokeWidth={1.75} />
              Prepayment simulator
            </Button>
            <ExportMenu csv={() => csv() ?? null} />
            <Button onClick={() => void setState({ sheet: "new" })}>
              <Plus strokeWidth={1.75} />
              Add loan
            </Button>
          </>
        }
        className="mb-1"
      />

      {overdue && dismissed !== overdue.loan.id && (
        <AlertBanner
          tone="negative"
          onDismiss={() => setDismissed(overdue.loan.id)}
          actions={
            <Button size="sm" onClick={() => setPaying({ view: overdue, kind: "emi", amount: overdue.loan.emi })}>
              Pay now
            </Button>
          }
        >
          {overdue.loan.lender} EMI of <Money value={overdue.loan.emi} /> is {formatDate(overdue.loan.nextDue, "relative", { past: "overdue" })}.
        </AlertBanner>
      )}

      <KpiStrip>
        <StatCard label="Total monthly EMI" icon={HandCoins} loading={query.isPending} value={data && <Money value={data.monthlyEmi} compact size="kpi" />} footnote={data && `${formatNumber(data.loans.filter((view) => view.loan.autopay && view.status !== "closed").length)} of ${formatNumber(data.activeCount)} on autopay`} />
        <StatCard
          variant="hero"
          label="Total outstanding balance"
          icon={Landmark}
          loading={query.isPending}
          value={data && <Money value={data.outstanding} compact size="display" />}
          delta={data && <StatusBadge status="on-track" label={`${formatPercent(data.paidShare, { decimals: 0 })} of principal repaid`} className="h-5 self-start" />}
          footnote={
            data && (
              <>
                Repaid <Money value={data.repaid.current} compact /> {periodPhrase(period, range)} · <Money value={data.repaid.previous} compact /> {versus}
              </>
            )
          }
        />
        <StatCard label="Active loans" icon={Wallet} loading={query.isPending} value={data && formatNumber(data.activeCount)} footnote={data && (data.debtFree ? `Debt-free by ${formatDate(data.debtFree, "medium")}` : "No open loans")} />
        <StatCard
          variant={next && next.dueIn < 0 ? "alert" : "default"}
          tone="negative"
          label="Next payment due"
          icon={CalendarClock}
          loading={query.isPending}
          value={next ? (next.dueIn < 0 ? formatDate(next.loan.nextDue, "relative", { past: "overdue" }) : formatDate(next.loan.nextDue, "relative", { within: 60 })) : "—"}
          footnote={next && <>{next.loan.lender} · <Money value={next.loan.emi} /></>}
          onClick={next ? () => setPaying({ view: next, kind: "emi", amount: next.loan.emi }) : undefined}
        />
      </KpiStrip>

      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <SectionCard title="Your loans" description={data ? `${formatNumber(data.loans.length)} loans · select one for its schedule` : "Every loan"} className="xl:col-span-7" data-slot="loans">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={6} />
          ) : !data.loans.length ? (
            <EmptyState title="No loans" action={<Button size="sm" variant="secondary" onClick={() => void setState({ sheet: "new" })}>Add loan</Button>} />
          ) : (
            <ul className="flex flex-col">
              {data.loans.map((view) => (
                <li key={view.loan.id}>
                  <ListRow
                    onClick={() => setOpen(view.loan.id)}
                    leading={<IconChip icon={loanIcon[view.loan.type]} size="lg" />}
                    title={
                      <>
                        {view.loan.type} · {view.loan.lender}
                      </>
                    }
                    subtitle={`${tenureText(view)} · ${formatPercent(view.loan.rate, { decimals: 2 })} APR`}
                    value={
                      <>
                        <Money value={view.loan.emi} />
                        <span className="text-small font-normal text-muted-foreground">/month</span>
                      </>
                    }
                    secondary={<StatusBadge status={view.status} className="h-5" />}
                    below={<Meter value={view.tenureShare} tone="muted" size="sm" className="mt-1.5" ariaLabel={`${view.loan.lender} tenure, ${tenureText(view)}`} />}
                  />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Upcoming EMI payments" description="Select one to pay it now" className="xl:col-span-5" data-slot="upcoming-emis">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={5} />
          ) : !data.upcoming.length ? (
            <EmptyState title="Nothing due — every loan is paid off" />
          ) : (
            <>
              <ul className="flex flex-col">
                {data.upcoming.map((view) => (
                  <li key={view.loan.id}>
                    <TimelineRow
                      date={view.loan.nextDue}
                      onClick={() => setPaying({ view, kind: "emi", amount: view.loan.emi })}
                      title={view.loan.lender}
                      subtitle={`${view.loan.type} · ${view.loan.autopay ? "autopay" : "paid by hand"}`}
                      value={<Money value={view.loan.emi} />}
                      soonDays={3}
                    />
                  </li>
                ))}
              </ul>
              <DueSplit upcoming={data.upcoming.filter((view) => view.dueIn <= 30)} />
            </>
          )}
        </SectionCard>

        <SectionCard title="Payoff progress" description="Principal repaid, with 25 / 50 / 75% marks" className="xl:col-span-6" data-slot="payoff">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={5} />
          ) : (
            <ul className="flex flex-col gap-4">
              {[...openLoans]
                .sort((a, b) => a.paidShare - b.paidShare)
                .map((view) => (
                  <li key={view.loan.id}>
                    <button type="button" onClick={() => setOpen(view.loan.id)} className="-mx-2 flex w-[calc(100%+1rem)] flex-col rounded-lg p-2 text-left transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                      <Meter
                        value={view.paidShare}
                        tone="goal"
                        label={view.loan.lender}
                        valueLabel={
                          <>
                            {formatPercent(view.paidShare, { decimals: 0 })} · <Money value={view.outstanding} compact /> left
                          </>
                        }
                        ticks={[25, 50, 75].map((at) => ({ at, label: `${at}%` }))}
                        ariaLabel={`${view.loan.lender}, principal repaid`}
                      />
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Interest cost" description="Interest as a share of each loan's total cost" className="xl:col-span-6" data-slot="interest">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={5} />
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-small text-muted-foreground">
                <Money value={data.totalInterest} className="text-h2 text-foreground" /> interest still payable across all loans
              </p>
              <ul className="flex flex-col gap-3">
                {interestRows.map((view) => (
                  <li key={view.loan.id}>
                    <Meter
                      value={view.interestShare}
                      tone="sequential"
                      label={view.loan.lender}
                      valueLabel={
                        <>
                          <Money value={view.remainingInterest} compact /> left · {formatPercent(view.interestShare, { decimals: 0 })} of cost
                        </>
                      }
                      ariaLabel={`${view.loan.lender}, interest share of total cost`}
                    />
                  </li>
                ))}
              </ul>
              <p className="mt-auto border-t pt-3 text-caption text-muted-foreground">
                The bar is interest as a share of everything paid over the loan&apos;s life; the amount is the interest still to come. Prepaying the highest-rate loan saves the most.
              </p>
            </div>
          )}
        </SectionCard>
      </div>

      <LoanSheet
        view={shown}
        accountName={accountName}
        onOpenChange={(nextOpen) => !nextOpen && setOpen(null)}
        onPay={(view) => setPaying({ view, kind: "emi", amount: view.loan.emi })}
        onPrepay={(view) => setPaying({ view, kind: "prepay", amount: Math.min(1000, view.outstanding) })}
        onSimulate={(view) => {
          setSimulateFor(view.loan.id)
          setOpen(null)
          void setState({ sheet: "simulator" })
        }}
      />
      <SimulatorSheet
        open={state.sheet === "simulator"}
        onOpenChange={(nextOpen) => {
          void setState({ sheet: nextOpen ? "simulator" : null })
          if (!nextOpen) setSimulateFor(null)
        }}
        loans={openLoans}
        initialLoanId={simulateFor}
        onPrepay={(view, amount) => {
          void setState({ sheet: null })
          setPaying({ view, kind: "prepay", amount })
        }}
      />
      <AddLoanSheet open={state.sheet === "new"} onOpenChange={(nextOpen) => void setState({ sheet: nextOpen ? "new" : null })} />
      <PaySheet
        open={Boolean(paying)}
        onOpenChange={(nextOpen) => !nextOpen && setPaying(null)}
        title={paying ? `${paying.kind === "emi" ? "Pay EMI" : "Prepay"} · ${paying.view.loan.lender}` : "Pay EMI"}
        description={paying?.kind === "prepay" ? "Extra principal, paid now: the balance falls and the payoff comes earlier. The EMI stays the same." : "The instalment leaves the account now and the next one moves a month on."}
        amount={paying?.amount ?? 0}
        amountLabel={paying?.kind === "prepay" ? "Prepayment" : "Instalment"}
        amountHint={paying?.kind === "emi" && payingView ? `Instalment ${formatNumber(payingView.loan.paidMonths + 1)} of ${formatNumber(payingView.loan.termMonths)}` : undefined}
        editableAmount={paying?.kind === "prepay"}
        maxAmount={paying?.kind === "prepay" ? payingView?.outstanding : undefined}
        maxMessage={payingView ? `The balance is ${money(payingView.outstanding)}` : undefined}
        defaultAccountId={payingView?.loan.accountId}
        formId="pay-loan"
        details={
          payingView && (
            <>
              <PayDetail label="Outstanding">
                <Money value={payingView.outstanding} />
              </PayDetail>
              <PayDetail label={paying?.kind === "emi" ? "Due" : "Payoff now"}>
                {paying?.kind === "emi" ? (
                  <>
                    {formatDate(payingView.loan.nextDue, "medium")} · <span className={payingView.dueIn < 0 ? "text-negative-text" : "text-muted-foreground"}>{formatDate(payingView.loan.nextDue, "relative", { past: "overdue", within: 400 })}</span>
                  </>
                ) : payingView.payoffDate ? (
                  formatDate(payingView.payoffDate, "medium")
                ) : (
                  "—"
                )}
              </PayDetail>
            </>
          )
        }
        note={paying?.kind === "prepay" ? prepayPreview : undefined}
        submitLabel={(amount) => `${paying?.kind === "prepay" ? "Prepay" : "Pay"} ${money(amount)}`}
        onSubmit={(values) => {
          if (!payingView || !paying) return
          const undo = paying.kind === "emi" ? dataActions.payEmi(entityId, payingView.loan.id, values.accountId) : dataActions.prepayLoan(entityId, payingView.loan.id, values.amount, values.accountId)
          toast(paying.kind === "emi" ? `${payingView.loan.lender} EMI paid` : `${money(values.amount)} prepaid to ${payingView.loan.lender}`, {
            description: `${money(values.amount)} from ${accountName(values.accountId)}`,
            action: { label: "Undo", onClick: undo },
          })
        }}
      />
    </div>
  )
}

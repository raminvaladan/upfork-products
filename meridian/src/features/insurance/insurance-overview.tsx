"use client"

import { CalendarClock, Plus, ShieldCheck, Umbrella, Zap } from "lucide-react"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { ChartCard } from "@/components/charts/chart-card"
import { Donut } from "@/components/charts/part-to-whole"
import { Delta } from "@/components/kit/delta"
import { ExportMenu } from "@/components/kit/export-menu"
import { IconChip } from "@/components/kit/icon-chip"
import { ListRow, TimelineRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { useFormatMoney } from "@/components/kit/currency-context"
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
import { chartSlots } from "@/lib/colors"
import type { PolicyView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatNumber } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useAccounts } from "@/lib/queries/accounts"
import { useComparisonLabel } from "@/lib/queries/client"
import { useInsurancePage } from "@/lib/queries/obligations"

import { AddPolicySheet, AutopayDialog, PolicySheet, frequencyWord, policyIcon, policyStatusOf, policyTypes } from "./policy-sheets"

const pageParsers = { sheet: parseAsStringLiteral(["new"] as const) }

/** Insurance premiums (§12.15): what is covered, what it costs, what is due, and which premiums pay themselves. */
export function InsuranceOverview() {
  const money = useFormatMoney()
  const { entityId, period, range } = useWorkspace()
  const versus = useComparisonLabel()
  const query = useInsurancePage()
  const accounts = useAccounts()
  const [state, setState] = useQueryStates(pageParsers)
  const [open, setOpen] = React.useState<string | null>(null)
  const [paying, setPaying] = React.useState<PolicyView | null>(null)
  const [autopay, setAutopay] = React.useState<PolicyView | null>(null)
  const [dismissed, setDismissed] = React.useState<string | null>(null)
  const data = query.data
  const accountName = (id: string) => accounts.data?.accounts.find((account) => account.id === id)?.name ?? "—"
  // sheets show the policy as it is now (paying moves its due date while the sheet is open)
  const shown = open ? (data?.policies.find((view) => view.policy.id === open) ?? null) : null
  const overdue = data?.overdue[0]
  const next = data?.next

  const csv = () =>
    data && {
      title: "Insurance policies",
      header: ["Type", "Insurer", "Policy number", "Premium", "Frequency", "Annual premium", "Coverage", "Next due", "Status", "Autopay"],
      rows: data.policies.map((view) => [view.policy.type, view.policy.insurer, view.policy.policyNumber, view.policy.premium, view.policy.frequency, view.annualPremium, view.policy.coverage, view.policy.nextDue, view.status, view.policy.autopay ? "Yes" : "No"]),
    }

  const typeParts = policyTypes
    .map((type, index) => ({ key: type, label: type, value: data?.byType.find((entry) => entry.type === type)?.amount ?? 0, color: chartSlots[index] }))
    .filter((part) => part.value > 0)
    .sort((a, b) => b.value - a.value)

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Insurance premiums"
        description="Policies, coverage and upcoming payments."
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={() => csv() ?? null} />
            <Button onClick={() => void setState({ sheet: "new" })}>
              <Plus strokeWidth={1.75} />
              Add policy
            </Button>
          </>
        }
        className="mb-1"
      />

      {overdue && dismissed !== overdue.policy.id && (
        <AlertBanner
          tone="negative"
          onDismiss={() => setDismissed(overdue.policy.id)}
          actions={
            <>
              <Button size="sm" onClick={() => setPaying(overdue)}>
                Pay now
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setAutopay(overdue)}>
                Set up autopay
              </Button>
            </>
          }
        >
          {overdue.policy.insurer} {overdue.policy.type.toLowerCase()} premium of <Money value={overdue.policy.premium} /> is {formatDate(overdue.policy.nextDue, "relative", { past: "overdue" })}.
        </AlertBanner>
      )}

      <KpiStrip>
        <StatCard
          variant="hero"
          label="Total annual premium"
          icon={ShieldCheck}
          loading={query.isPending}
          value={data && <Money value={data.annualPremium} compact size="display" />}
          delta={data && <Delta value={data.paid.current - data.paid.previous} format="money" intent="neutral" suffix={versus} />}
          footnote={data && (data.paid.current > 0 ? <>Paid <Money value={data.paid.current} compact /> {periodPhrase(period, range)}</> : `No premiums paid ${periodPhrase(period, range)}`)}
        />
        <StatCard label="Total coverage" icon={Umbrella} loading={query.isPending} value={data && <Money value={data.coverage} compact size="kpi" />} footnote={data && `Across ${formatNumber(data.activeCount)} live policies`} />
        <StatCard label="Active policies" icon={ShieldCheck} loading={query.isPending} value={data && formatNumber(data.activeCount)} footnote={data && `${formatNumber(data.policies.length - data.activeCount)} lapsed · ${formatNumber(data.autopay.covered)} on autopay`} />
        <StatCard
          variant={next && next.dueIn < 0 ? "alert" : "default"}
          tone="negative"
          label="Next payment due"
          icon={CalendarClock}
          loading={query.isPending}
          value={next ? (next.dueIn < 0 ? formatDate(next.policy.nextDue, "relative", { past: "overdue" }) : formatDate(next.policy.nextDue, "relative", { within: 60 })) : "—"}
          footnote={next && <>{next.policy.insurer} · <Money value={next.policy.premium} /></>}
          onClick={next ? () => setPaying(next) : undefined}
        />
      </KpiStrip>

      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <SectionCard title="Your policies" description={data ? `${formatNumber(data.policies.length)} policies · select one for its details` : "Every policy"} className="xl:col-span-7" data-slot="policies">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={6} />
          ) : !data.policies.length ? (
            <EmptyState title="No policies yet" action={<Button size="sm" variant="secondary" onClick={() => void setState({ sheet: "new" })}>Add policy</Button>} />
          ) : (
            <ul className="flex flex-col">
              {data.policies.map((view) => (
                <li key={view.policy.id}>
                  <ListRow
                    onClick={() => setOpen(view.policy.id)}
                    leading={<IconChip icon={policyIcon[view.policy.type]} size="lg" />}
                    title={
                      <>
                        {view.policy.type} · {view.policy.insurer}
                      </>
                    }
                    subtitle={
                      <>
                        <span className="font-mono">{view.policy.policyNumber}</span> · cover <Money value={view.policy.coverage} compact /> · {view.status === "lapsed" ? "lapsed" : `renews ${formatDate(view.policy.nextDue, "short")}`}
                      </>
                    }
                    value={
                      <>
                        <Money value={view.policy.premium} />
                        <span className="text-small font-normal text-muted-foreground"> / {frequencyWord[view.policy.frequency]}</span>
                      </>
                    }
                    secondary={<StatusBadge status={policyStatusOf(view)} className="h-5" />}
                  />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Upcoming renewals" description="Next premium of each live policy, soonest first" className="xl:col-span-5" data-slot="renewals">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={5} />
          ) : !data.upcoming.length ? (
            <EmptyState title="Nothing due" />
          ) : (
            <>
            <ul className="flex flex-col">
              {data.upcoming.map((view) => (
                <li key={view.policy.id}>
                  <TimelineRow
                    date={view.policy.nextDue}
                    onClick={() => setOpen(view.policy.id)}
                    title={view.policy.insurer}
                    subtitle={`${view.policy.type} · ${view.policy.autopay ? "autopay" : "paid by hand"}`}
                    value={<Money value={view.policy.premium} />}
                    soonDays={7}
                  />
                </li>
              ))}
            </ul>
            <p className="mt-auto flex items-baseline justify-between gap-3 border-t pt-3 text-small">
              <span className="text-muted-foreground">Due in the next 30 days, overdue included</span>
              <Money value={data.upcoming.filter((view) => view.dueIn <= 30).reduce((sum, view) => sum + view.policy.premium, 0)} className="text-body-strong" />
            </p>
            </>
          )}
        </SectionCard>

        <ChartCard
          title="Premium by policy type"
          description="Share of the annual premium of live policies"
          className="xl:col-span-7"
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
          empty={Boolean(data) && !typeParts.length}
          skeleton="donut"
          png={false}
          table={{
            columns: [
              { key: "type", label: "Type", kind: "text" },
              { key: "amount", label: "Annual premium", kind: "money" },
              { key: "share", label: "Share", kind: "percent" },
            ],
            rows: (data?.byType ?? []).map((entry) => ({ type: entry.type, amount: entry.amount, share: entry.share })),
          }}
        >
          <Donut parts={typeParts} centerLabel="per year" label="Annual premium by policy type" />
        </ChartCard>

        <SectionCard title="Autopay coverage" description="Premiums that pay themselves on their due date" className="xl:col-span-5" data-slot="autopay">
          {query.error ? (
            <ErrorState onRetry={() => void query.refetch()} className="py-0" />
          ) : !data ? (
            <SkeletonLines lines={4} />
          ) : (
            <div className="flex flex-col gap-4">
              <Meter
                value={data.autopay.covered}
                max={Math.max(1, data.autopay.total)}
                tone="positive"
                size="lg"
                label={
                  <span className="text-body-strong">
                    {formatNumber(data.autopay.covered)} of {formatNumber(data.autopay.total)} on autopay
                  </span>
                }
                valueLabel={`${Math.round((data.autopay.covered / Math.max(1, data.autopay.total)) * 100)}%`}
                ariaLabel="Policies on autopay"
              />
              <div className="flex flex-col gap-1">
                <h3 className="text-caption text-muted-foreground">Paid manually</h3>
                {data.manual.length ? (
                  <ul className="flex flex-col">
                    {data.manual.map((view) => (
                      <li key={view.policy.id} className="flex items-center gap-3 border-b py-2.5 last:border-b-0">
                        <IconChip icon={policyIcon[view.policy.type]} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-body-strong">
                            {view.policy.type} · {view.policy.insurer}
                          </span>
                          <span className="truncate text-small text-muted-foreground">
                            <Money value={view.policy.premium} /> {frequencyWord[view.policy.frequency]} · next {formatDate(view.policy.nextDue, "short")}
                          </span>
                        </span>
                        <Button size="sm" variant="secondary" onClick={() => setAutopay(view)}>
                          <Zap strokeWidth={1.75} />
                          Set autopay
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-2 text-small text-muted-foreground">Every live policy is on autopay.</p>
                )}
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      <PolicySheet view={shown} accountName={accountName} onOpenChange={(next) => !next && setOpen(null)} onPay={setPaying} onAutopay={setAutopay} />
      <AutopayDialog view={autopay} onOpenChange={(next) => !next && setAutopay(null)} />
      <AddPolicySheet open={state.sheet === "new"} onOpenChange={(next) => void setState({ sheet: next ? "new" : null })} />
      <PaySheet
        open={Boolean(paying)}
        onOpenChange={(next) => !next && setPaying(null)}
        title={paying ? `Pay premium · ${paying.policy.insurer}` : "Pay premium"}
        description="The premium leaves the account now and the policy's next due date moves on."
        amount={paying?.policy.premium ?? 0}
        amountLabel="Premium"
        amountHint={paying ? `${paying.policy.type} premium, ${frequencyWord[paying.policy.frequency]}` : undefined}
        defaultAccountId={paying?.policy.accountId}
        formId="pay-premium"
        details={
          paying && (
            <>
              <PayDetail label="Policy">
                <span className="font-mono">{paying.policy.policyNumber}</span>
              </PayDetail>
              <PayDetail label="Due">
                {formatDate(paying.policy.nextDue, "medium")} · <span className={paying.dueIn < 0 ? "text-negative-text" : "text-muted-foreground"}>{formatDate(paying.policy.nextDue, "relative", { past: "overdue", within: 400 })}</span>
              </PayDetail>
            </>
          )
        }
        submitLabel={(amount) => `Pay ${money(amount)}`}
        onSubmit={(values) => {
          if (!paying) return
          const undo = dataActions.payPremium(entityId, paying.policy.id, values.accountId)
          toast(`${paying.policy.insurer} premium paid`, { description: `${money(values.amount)} from ${accountName(values.accountId)}`, action: { label: "Undo", onClick: undo } })
        }}
      />
    </div>
  )
}

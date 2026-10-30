"use client"

import { ArrowLeftRight, Snowflake, Sun } from "lucide-react"
import * as React from "react"

import { ChartCard } from "@/components/charts/chart-card"
import { TimeSeriesArea, type ChartRow } from "@/components/charts/cartesian"
import { CopyButton } from "@/components/kit/copy-button"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TransactionAmount } from "@/features/transactions/transaction-parts"
import { chartSlots } from "@/lib/colors"
import { categoryById } from "@/lib/data/categories"
import { formatDate, formatIban, formatTimeAgo, maskAccount } from "@/lib/format"
import { useAccountHistory } from "@/lib/queries/accounts"
import { useTransactions } from "@/lib/queries/cash"
import type { Account, Institution } from "@/types/finance"

const kindLabel: Record<Account["kind"], string> = { checking: "Checking", savings: "Savings", payroll: "Payroll", reserve: "Reserve", wallet: "Digital wallet" }

/**
 * The account detail sheet (§12.7): balance and chips, the balance over 90 days, the newest transactions, and the
 * account's details with copy buttons (number, IBAN, SWIFT), plus Transfer and Freeze.
 */
export function AccountSheet({
  account,
  institution,
  onOpenChange,
  onTransfer,
  onToggleFreeze,
}: {
  account: Account | null
  institution?: Institution
  onOpenChange: (open: boolean) => void
  onTransfer: (account: Account) => void
  onToggleFreeze: (account: Account) => void
}) {
  return (
    <Sheet open={Boolean(account)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="account-sheet">
        {account && <AccountDetail key={account.id} account={account} institution={institution} onTransfer={onTransfer} onToggleFreeze={onToggleFreeze} />}
      </SheetContent>
    </Sheet>
  )
}

function AccountDetail({ account, institution, onTransfer, onToggleFreeze }: { account: Account; institution?: Institution; onTransfer: (account: Account) => void; onToggleFreeze: (account: Account) => void }) {
  const history = useAccountHistory(account.id, 90)
  const rows = useTransactions({ range: "all", accountId: account.id })
  const points = (history.data ?? []).map((point) => ({ label: formatDate(point.date, "short"), balance: point.balance })) as ChartRow[]
  const first = history.data?.[0]?.balance ?? 0
  const change = account.balance - first
  const bank = account.group === "bank"
  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <EntityLogo name={account.institution} size="md" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate text-h2">{account.name}</SheetTitle>
            <SheetDescription className="truncate">
              {account.institution} · {kindLabel[account.kind]}
            </SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Money value={account.balance} size="display" />
          <span className="flex flex-wrap items-center gap-1.5 pb-1.5">
            {account.primary && <StatusBadge status="primary" />}
            <StatusBadge status={account.status} />
            {institution?.status === "needs-reauth" && <StatusBadge status="needs-reauth" />}
          </span>
        </div>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <ChartCard
          title="Balance, 90 days"
          description={
            history.data?.length ? (
              <>
                <Money value={change} sign compact tone={change < 0 ? "negative" : "positive"} /> since {formatDate(history.data[0].date, "short")}
              </>
            ) : undefined
          }
          loading={history.isPending}
          error={history.error}
          onRetry={() => void history.refetch()}
          empty={history.data && history.data.length < 2}
          emptyTitle="No balance history yet"
          skeleton="line"
          height={160}
          png={false}
          table={{ columns: [{ key: "label", label: "Day", kind: "text" }, { key: "balance", label: "Balance", kind: "money" }], rows: points.map((point) => ({ label: point.label, balance: Number(point.balance) })) }}
        >
          <TimeSeriesArea data={points} series={{ key: "balance", label: "Balance", color: chartSlots[0] }} label={`${account.name} balance, 90 days`} />
        </ChartCard>

        <section aria-labelledby="account-recent" className="flex flex-col gap-1">
          <h3 id="account-recent" className="text-body-strong">
            Recent transactions
          </h3>
          {rows.isPending ? (
            <SkeletonLines lines={5} className="pt-2" />
          ) : !rows.data?.length ? (
            <p className="py-2 text-small text-muted-foreground">Nothing booked on this account yet.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {rows.data.slice(0, 6).map((row) => (
                <li key={row.id} className="flex items-center gap-3 py-2 text-small">
                  <span className="w-14 shrink-0 text-caption text-muted-foreground tabular-nums">{formatDate(row.date, "short")}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{row.merchant}</span>
                    <span className="truncate text-caption text-muted-foreground">{categoryById(row.categoryId).name}</span>
                  </span>
                  <TransactionAmount row={row} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="account-details" className="flex flex-col gap-2">
          <h3 id="account-details" className="text-body-strong">
            Account details
          </h3>
          <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 rounded-lg border bg-card p-4 text-small">
            <dt className="text-muted-foreground">{bank ? "Account no." : "Sign-in"}</dt>
            <dd className="flex min-w-0 items-center justify-between gap-2">
              <span className="truncate font-mono text-caption">{bank ? maskAccount(account.number) : account.number}</span>
              <CopyButton value={account.number} label={bank ? "Copy account number" : "Copy sign-in e-mail"} />
            </dd>
            {account.iban && (
              <>
                <dt className="text-muted-foreground">IBAN</dt>
                <dd className="flex min-w-0 items-center justify-between gap-2">
                  <span className="truncate font-mono text-caption">{formatIban(account.iban)}</span>
                  <CopyButton value={account.iban} label="Copy IBAN" />
                </dd>
              </>
            )}
            {bank && account.swift && (
              <>
                <dt className="text-muted-foreground">SWIFT / BIC</dt>
                <dd className="flex min-w-0 items-center justify-between gap-2">
                  <span className="font-mono text-caption">{account.swift}</span>
                  <CopyButton value={account.swift} label="Copy SWIFT code" />
                </dd>
              </>
            )}
            <dt className="text-muted-foreground">Currency</dt>
            <dd>{account.currency}</dd>
            <dt className="text-muted-foreground">Opened</dt>
            <dd>{formatDate(account.openedOn, "medium")}</dd>
            <dt className="text-muted-foreground">Last sync</dt>
            <dd>{formatTimeAgo(account.syncedAt)}</dd>
          </dl>
        </section>
      </div>
      <div className="flex items-center justify-end gap-2 border-t bg-popover px-5 py-4">
        <Button variant="secondary" onClick={() => onToggleFreeze(account)}>
          {account.status === "frozen" ? <Sun strokeWidth={1.75} /> : <Snowflake strokeWidth={1.75} />}
          {account.status === "frozen" ? "Unfreeze" : "Freeze"}
        </Button>
        <Button onClick={() => onTransfer(account)} disabled={account.status === "frozen"}>
          <ArrowLeftRight strokeWidth={1.75} />
          Transfer
        </Button>
      </div>
    </>
  )
}

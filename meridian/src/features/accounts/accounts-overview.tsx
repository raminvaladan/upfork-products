"use client"

import { ArrowLeftRight, Building2, Ellipsis, Landmark, Plus, TrendingUpDown, WalletCards } from "lucide-react"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { SplitBar } from "@/components/charts/part-to-whole"
import { Sparkline } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { EntityLogo } from "@/components/kit/entity-logo"
import { ExportMenu } from "@/components/kit/export-menu"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, Skeleton } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { AccountSheet } from "@/features/accounts/account-sheet"
import { AddAccountDialog } from "@/features/accounts/add-account-dialog"
import { TransferSheet } from "@/features/accounts/transfer-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { chartSlots } from "@/lib/colors"
import { categoryById } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { addMonths, endOfMonth, startOfMonth, workspaceDay } from "@/lib/data/dates"
import { dataActions } from "@/lib/data/store"
import { csvFileName, downloadCsv } from "@/lib/csv"
import { formatNumber, formatTimeAgo, maskAccount, maskEmail } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { useAccountHistory, useAccountsOverview } from "@/lib/queries/accounts"
import { fetchFromBook, useComparisonLabel } from "@/lib/queries/client"
import { cn } from "@/lib/utils"
import type { Account, Institution } from "@/types/finance"

type Filter = "all" | "bank" | "wallet"

const pageParsers = { sheet: parseAsStringLiteral(["new"] as const) }

/** Accounts (§12.7): every bank account and wallet of the entity, their balances, institutions and movements. */
export function AccountsOverview() {
  const { entityId, period, range } = useWorkspace()
  const [state, setState] = useQueryStates(pageParsers)
  const versus = useComparisonLabel()
  const query = useAccountsOverview()
  const [filter, setFilter] = React.useState<Filter>("all")
  const [open, setOpen] = React.useState<Account | null>(null)
  const [transfer, setTransfer] = React.useState<{ from: string | null } | null>(null)
  const adding = state.sheet === "new"
  const setAdding = (next: boolean) => void setState({ sheet: next ? "new" : null })
  const data = query.data
  const institutions = React.useMemo(() => new Map((data?.institutions ?? []).map((institution) => [institution.id, institution])), [data])
  // the sheet shows the account as it is now (a freeze or a transfer changes it while open)
  const shown = open ? (data?.accounts.find((account) => account.id === open.id) ?? open) : null

  function toggleFreeze(account: Account) {
    const next = account.status === "frozen" ? "active" : "frozen"
    dataActions.setAccountStatus(entityId, account.id, next)
    toast(next === "frozen" ? `${account.name} is frozen` : `${account.name} is active again`, {
      description: next === "frozen" ? "No payments can leave it until you unfreeze it." : undefined,
      action: { label: "Undo", onClick: () => dataActions.setAccountStatus(entityId, account.id, account.status) },
    })
  }

  function setPrimary(account: Account) {
    const undo = dataActions.setPrimaryAccount(entityId, account.id)
    toast(`${account.name} is the primary account`, { action: { label: "Undo", onClick: undo } })
  }

  async function statement(account: Account) {
    const from = addMonths(startOfMonth(workspaceDay(today())), -1)
    const month = { from, to: endOfMonth(from) }
    const rows = await fetchFromBook(entityId, (book) => book.transactions.filter((row) => row.accountId === account.id && row.date >= month.from && row.date <= month.to))
    const label = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${from}T00:00:00Z`))
    downloadCsv(
      csvFileName(`${account.name} statement ${from.slice(0, 7)}`, month.to),
      ["Date", "Counterparty", "Description", "Category", "Amount", "Status"],
      rows.map((row) => [row.date, row.merchant, row.description, categoryById(row.categoryId).name, row.amount, row.status]),
    )
    toast(`${label} statement downloaded`, { description: `${account.name} · ${formatNumber(rows.length)} ${rows.length === 1 ? "transaction" : "transactions"}` })
  }

  const accounts = (data?.accounts ?? []).filter((account) => filter === "all" || account.group === filter)
  const counts = { all: data?.accounts.length ?? 0, bank: data?.summary.bankCount ?? 0, wallet: data?.summary.walletCount ?? 0 }
  const change = data?.change

  const csv = () =>
    data && {
      title: "Accounts",
      header: ["Account", "Institution", "Type", "Number", "Currency", "Balance", "Status", "Primary"],
      rows: data.accounts.map((account) => [account.name, account.institution, account.group === "bank" ? "Bank account" : "Digital wallet", account.group === "bank" ? maskAccount(account.number) : maskEmail(account.number), account.currency, account.balance, account.status, account.primary ? "Yes" : ""]),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Accounts"
        description="Bank accounts and digital wallets."
        meta={<UpdatedMeta />}
        actions={
          <>
            <Button variant="secondary" onClick={() => setTransfer({ from: null })} className="max-sm:hidden">
              <ArrowLeftRight strokeWidth={1.75} />
              Transfer
            </Button>
            <ExportMenu csv={() => csv() ?? null} more={[{ label: "Transfer", icon: ArrowLeftRight, onSelect: () => setTransfer({ from: null }) }]} />
            <Button onClick={() => setAdding(true)}>
              <Plus strokeWidth={1.75} />
              Add account
            </Button>
          </>
        }
        className="mb-1"
      />

      <KpiStrip>
        <StatCard
          variant="hero"
          label="Total balance"
          icon={Landmark}
          loading={query.isPending}
          value={data && <Money value={data.summary.total} compact size="display" />}
          delta={data && <Delta value={data.summary.total - data.history[0].balance} format="money" intent={intentOf("assets")} suffix="in 30 days" />}
          footnote={
            data && (
              <>
                Liquid <Money value={data.summary.liquid} compact /> · {data.accounts.filter((account) => account.status === "frozen").length} frozen
              </>
            )
          }
        />
        <StatCard label="Bank accounts" icon={Building2} loading={query.isPending} value={data && formatNumber(data.summary.bankCount)} footnote={data && `At ${new Set(data.accounts.filter((account) => account.group === "bank").map((account) => account.institution)).size} banks`} />
        <StatCard label="Digital wallets" icon={WalletCards} loading={query.isPending} value={data && formatNumber(data.summary.walletCount)} footnote={data && data.accounts.filter((account) => account.group === "wallet").map((account) => account.institution).join(" · ")} />
        <StatCard
          label={`Net change · ${periodPhrase(period, range)}`}
          icon={TrendingUpDown}
          loading={query.isPending}
          value={change && <Money value={change.current} compact sign size="kpi" tone={change.current < 0 ? "negative" : "positive"} />}
          delta={change && <Delta value={change.delta} format="money" intent={intentOf("assets")} suffix={versus} />}
        />
      </KpiStrip>

      <SectionCard title="Balance by institution" description="Where the money is held, largest first">
        {query.error ? (
          <ErrorState onRetry={() => void query.refetch()} className="py-0" />
        ) : query.isPending || !data ? (
          <div className="flex flex-col gap-3" aria-hidden>
            <Skeleton className="h-3 w-full rounded-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <SplitBar
            size="lg"
            label="Balance by institution"
            parts={data.byInstitution.slice(0, 5).map((entry, index) => ({ key: entry.name, label: entry.name, value: entry.balance, color: chartSlots[index] }))}
          />
        )}
      </SectionCard>

      <section aria-labelledby="accounts-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="accounts-heading" className="text-h2">
            {filter === "all" ? "All accounts" : filter === "bank" ? "Bank accounts" : "Digital wallets"}
          </h2>
          <SegmentedControl
            size="sm"
            ariaLabel="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: <>All <span className="text-muted-foreground tabular-nums">{counts.all}</span></> },
              { value: "bank", label: <>Bank accounts <span className="text-muted-foreground tabular-nums">{counts.bank}</span></> },
              { value: "wallet", label: <>Digital wallets <span className="text-muted-foreground tabular-nums">{counts.wallet}</span></> },
            ]}
          />
        </div>
        {query.error ? null : query.isPending ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5" aria-hidden>
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-52 rounded-xl" />
            ))}
          </div>
        ) : !accounts.length ? (
          <div className="rounded-xl border bg-card">
            <EmptyState title="No accounts here yet" action={<Button variant="secondary" size="sm" onClick={() => setAdding(true)}>Add account</Button>} />
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
            {accounts.map((account) => (
              <li key={account.id}>
                <AccountCard
                  account={account}
                  institution={institutions.get(account.institutionId)}
                  onOpen={() => setOpen(account)}
                  onTransfer={() => setTransfer({ from: account.id })}
                  onStatement={() => void statement(account)}
                  onToggleFreeze={() => toggleFreeze(account)}
                  onPrimary={() => setPrimary(account)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <AccountSheet
        account={shown}
        institution={shown ? institutions.get(shown.institutionId) : undefined}
        onOpenChange={(next) => !next && setOpen(null)}
        onTransfer={(account) => {
          setOpen(null)
          setTransfer({ from: account.id })
        }}
        onToggleFreeze={toggleFreeze}
      />
      <TransferSheet open={Boolean(transfer)} onOpenChange={(next) => !next && setTransfer(null)} fromId={transfer?.from} />
      <AddAccountDialog open={adding} onOpenChange={setAdding} />
    </div>
  )
}

function AccountCard({
  account,
  institution,
  onOpen,
  onTransfer,
  onStatement,
  onToggleFreeze,
  onPrimary,
}: {
  account: Account
  institution?: Institution
  onOpen: () => void
  onTransfer: () => void
  onStatement: () => void
  onToggleFreeze: () => void
  onPrimary: () => void
}) {
  const history = useAccountHistory(account.id, 30)
  const values = (history.data ?? []).map((point) => point.balance)
  const frozen = account.status === "frozen"
  const reauth = institution?.status === "needs-reauth"
  return (
    <article
      className={cn(
        "group/account relative flex h-full flex-col gap-4 rounded-xl border bg-card p-card shadow-xs inset-shadow-highlight transition-[translate,box-shadow] duration-(--dur-fast) hover:-translate-y-px hover:shadow-sm motion-reduce:hover:translate-y-0",
        "has-[[data-open-account]:focus-visible]:ring-2 has-[[data-open-account]:focus-visible]:ring-ring",
      )}
    >
      {/* the whole card opens the account; the menu sits above this button */}
      <button type="button" data-open-account onClick={onOpen} className="absolute inset-0 rounded-xl outline-none" aria-label={`Open ${account.name}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <EntityLogo name={account.institution} size="md" />
          <div className="flex min-w-0 flex-col">
            <h3 className="truncate text-body-strong">{account.name}</h3>
            <span className="truncate text-small text-muted-foreground">{account.institution}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {account.primary && <StatusBadge status="primary" className="h-5" />}
          <StatusBadge status={account.status} className="h-5" />
        </div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <Money value={account.balance} size="kpi" className={cn("text-kpi", frozen && "text-muted-foreground")} />
        <div className="h-10 w-32 shrink-0">
          {history.isPending ? <Skeleton className="size-full" /> : values.length > 1 && <Sparkline values={values} color={frozen ? "var(--chart-other)" : chartSlots[0]} label={`${account.name}, 30-day balance`} className="size-full" />}
        </div>
      </div>
      <div className="mt-auto flex items-center gap-2 border-t pt-3 text-caption text-muted-foreground">
        <span className="font-mono">{account.group === "bank" ? maskAccount(account.number) : maskEmail(account.number)}</span>
        <span aria-hidden>·</span>
        {reauth ? <StatusBadge status="needs-reauth" className="h-5" /> : <span className="truncate">Synced {formatTimeAgo(account.syncedAt)}</span>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="relative z-1 -my-1 ml-auto" aria-label={`Actions for ${account.name}`}>
              <Ellipsis strokeWidth={1.75} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onTransfer} disabled={frozen}>
              Transfer
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onStatement}>Statements</DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpen}>Details</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onToggleFreeze}>{frozen ? "Unfreeze" : "Freeze"}</DropdownMenuItem>
            <DropdownMenuItem onSelect={onPrimary} disabled={account.primary || frozen}>
              Set as primary
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  )
}

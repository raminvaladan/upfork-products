"use client"

import type { ColumnFiltersState } from "@tanstack/react-table"
import { ArrowDownLeft, ArrowUpRight, CalendarClock, Plus, Scale, Upload } from "lucide-react"
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"

import { Delta } from "@/components/kit/delta"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { ownsKeys } from "@/components/shell/shell-provider"
import { Button } from "@/components/ui/button"
import { AddTransactionSheet } from "@/features/transactions/add-transaction-sheet"
import { ImportSheet } from "@/features/transactions/import-sheet"
import { SplitSheet } from "@/features/transactions/split-sheet"
import { TransactionSheet, useAccountName } from "@/features/transactions/transaction-parts"
import { TransactionsTable, type TransactionsView } from "@/features/transactions/transactions-table"
import { inRange } from "@/lib/data/dates"
import { intentOf } from "@/lib/intent"
import { formatNumber } from "@/lib/format"
import { useCashTotals, useTransaction, useTransactions } from "@/lib/queries/cash"
import { useComparisonLabel, usePeriodRange } from "@/lib/queries/client"
import { useUpcomingPayments } from "@/lib/queries/spending"
import type { Transaction } from "@/types/finance"

const views = ["income", "expenses", "pending", "flagged"] as const

/**
 * The page's own URL state: the saved view, the categories picked in the Category facet and the add sheet. Finance and
 * Cash flow link here with `?group=income|expense` and `?category=<id>`; the palette's "New transaction" with
 * `?sheet=new`.
 */
const pageParsers = {
  view: parseAsStringLiteral(views),
  group: parseAsStringLiteral(["income", "expense"] as const),
  category: parseAsArrayOf(parseAsString),
  account: parseAsArrayOf(parseAsString),
  sheet: parseAsStringLiteral(["new"] as const),
  /** A row to open in its detail sheet (the command palette's transaction results). */
  tx: parseAsString,
}

/** The facets that live in the URL: Category (`?category=`) and Account (`?account=`, Cards' "View transactions"). */
const urlFacets = ["category", "account"] as const
const urlFilters = (state: { category: string[] | null; account: string[] | null }): ColumnFiltersState =>
  urlFacets.flatMap((id) => (state[id]?.length ? [{ id, value: state[id] }] : []))

/** Transactions (§12.4): every movement across the entity's accounts in the global period. */
export function TransactionsOverview() {
  const [state, setState] = useQueryStates(pageParsers)
  const range = usePeriodRange()
  const versus = useComparisonLabel()
  const accountName = useAccountName()
  const cash = useCashTotals()
  const upcoming = useUpcomingPayments(7)
  const period = useTransactions()
  const pending = useTransactions({ range: "all", status: "pending" })
  const flagged = useTransactions({ range: "all", flagged: true })

  const view: TransactionsView = state.view ?? (state.group === "income" ? "income" : state.group === "expense" ? "expenses" : "all")
  const setView = (next: TransactionsView) => void setState({ view: next === "all" ? null : next, group: null })

  // the Category and Account facets mirror ?category= and ?account= (links from Finance, Cash flow and Cards preselect
  // them); the other facets stay local
  const [filters, setFilters] = React.useState<ColumnFiltersState>(() => urlFilters(state))
  const urlKey = `${state.category?.join(",") ?? ""}|${state.account?.join(",") ?? ""}`
  const [lastKey, setLastKey] = React.useState(urlKey)
  if (urlKey !== lastKey) {
    setLastKey(urlKey)
    setFilters((current) => [...current.filter((filter) => !urlFacets.includes(filter.id as (typeof urlFacets)[number])), ...urlFilters(state)])
  }
  function changeFilters(next: ColumnFiltersState) {
    setFilters(next)
    const pick = (id: string) => {
      const value = next.find((filter) => filter.id === id)?.value as string[] | undefined
      return value?.length ? value : null
    }
    const category = pick("category")
    const account = pick("account")
    setLastKey(`${category?.join(",") ?? ""}|${account?.join(",") ?? ""}`)
    void setState({ category, account })
  }

  const [open, setOpen] = React.useState<Transaction | null>(null)
  // ?tx=<id> (a palette result) opens that row's sheet once it has loaded, from any date
  const linked = useTransaction(state.tx)
  const [shownTx, setShownTx] = React.useState<string | null>(null)
  if (state.tx && linked.data && state.tx !== shownTx) {
    setShownTx(state.tx)
    setOpen(linked.data)
  } else if (!state.tx && shownTx) {
    // the param is gone (the sheet closed): the same result can open it again
    setShownTx(null)
  }
  const closeSheet = () => {
    setOpen(null)
    if (state.tx) void setState({ tx: null })
  }
  const [splitting, setSplitting] = React.useState<Transaction | null>(null)
  const [importing, setImporting] = React.useState(false)
  const [highlight, setHighlight] = React.useState<string | null>(null)
  const adding = state.sheet === "new"
  const setAdding = React.useCallback((next: boolean) => void setState({ sheet: next ? "new" : null }), [setState])

  // N adds a transaction (§12.4); the shell's "G then N" takes the key first and prevents it
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (event.key.toLowerCase() !== "n" || ownsKeys(event.target) || document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      setAdding(true)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [setAdding])

  // the period's rows, plus the open items (pending, flagged) from any date for their two views
  const rows = React.useMemo(() => {
    if (!period.data) return undefined
    const extra = new Map<string, Transaction>()
    for (const row of [...(pending.data ?? []), ...(flagged.data ?? [])]) if (!inRange(row.date, range)) extra.set(row.id, row)
    return extra.size ? [...period.data, ...extra.values()] : period.data
  }, [period.data, pending.data, flagged.data, range])

  // the new row's 1 s highlight starts when the refetched rows hold it (the query answers after its latency, seconds on
  // a busy machine), not when the sheet closes; a row that never arrives (outside the period) lets go after 15 s
  const arrivedRow = Boolean(highlight && rows?.some((row) => row.id === highlight))
  React.useEffect(() => {
    if (!highlight) return
    const timer = window.setTimeout(() => setHighlight(null), arrivedRow ? 1200 : 15_000)
    return () => window.clearTimeout(timer)
  }, [highlight, arrivedRow])

  function arrived(row: Transaction) {
    setHighlight(row.id)
    const visible = view === "all" || (view === "income" && row.group === "income") || (view === "expenses" && row.group === "expense")
    if (!visible) setView("all")
  }

  const totals = cash.data
  const net = totals?.current.net ?? 0

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Transactions"
        description="Every movement across your accounts."
        meta={<UpdatedMeta />}
        actions={
          <>
            <Button variant="secondary" onClick={() => setImporting(true)} className="max-sm:size-9 max-sm:px-0">
              <Upload strokeWidth={1.75} />
              <span className="max-sm:sr-only">Import CSV</span>
            </Button>
            <Button onClick={() => setAdding(true)} aria-keyshortcuts="n" title="Add transaction (N)">
              <Plus strokeWidth={1.75} />
              Add transaction
              <kbd aria-hidden className="-mr-1 ml-0.5 hidden h-5 min-w-5 items-center justify-center rounded-[5px] bg-primary-foreground/15 px-1 font-sans text-caption text-primary-foreground lg:inline-flex">
                N
              </kbd>
            </Button>
          </>
        }
        className="mb-1"
      />

      <KpiStrip>
        <StatCard
          label="Money in"
          icon={ArrowDownLeft}
          onClick={() => setView(view === "income" ? "all" : "income")}
          pressed={view === "income"}
          loading={cash.isPending}
          value={totals && <Money value={totals.current.income} compact size="kpi" />}
          delta={totals && totals.change.income != null && <Delta value={totals.change.income} intent={intentOf("income")} suffix={versus} />}
        />
        <StatCard
          label="Money out"
          icon={ArrowUpRight}
          onClick={() => setView(view === "expenses" ? "all" : "expenses")}
          pressed={view === "expenses"}
          loading={cash.isPending}
          value={totals && <Money value={totals.current.expense} compact size="kpi" />}
          delta={totals && totals.change.expense != null && <Delta value={totals.change.expense} intent={intentOf("expenses")} suffix={versus} />}
        />
        <StatCard
          className="surface-hero"
          label="Net"
          icon={Scale}
          loading={cash.isPending}
          value={totals && <Money value={net} compact sign size="kpi" tone={net < 0 ? "negative" : "positive"} />}
          delta={totals && <Delta value={net - totals.previous.net} format="money" intent={intentOf("profit")} suffix={versus} />}
        />
        <StatCard
          label="Upcoming · next 7 days"
          icon={CalendarClock}
          loading={upcoming.isPending}
          value={upcoming.data && <Money value={upcoming.data.total} compact size="kpi" />}
          footnote={
            upcoming.data &&
            (upcoming.data.count ? (
              <StatusBadge status="scheduled" label={`${formatNumber(upcoming.data.count)} scheduled`} className="h-5" />
            ) : (
              "Nothing due"
            ))
          }
        />
      </KpiStrip>

      <TransactionsTable
        rows={rows}
        range={range}
        loading={period.isPending}
        error={period.error}
        onRetry={() => void period.refetch()}
        view={view}
        onViewChange={setView}
        columnFilters={filters}
        onColumnFiltersChange={changeFilters}
        highlightRowId={highlight}
        onOpen={setOpen}
        onSplit={setSplitting}
      />

      <AddTransactionSheet open={adding} onOpenChange={setAdding} onAdded={arrived} />
      <ImportSheet open={importing} onOpenChange={setImporting} onImported={(added) => added[0] && setHighlight(added[0].id)} />
      <SplitSheet row={splitting} onOpenChange={(next) => !next && setSplitting(null)} />
      <TransactionSheet row={open} onOpenChange={(next) => !next && closeSheet()} accountName={accountName} />
    </div>
  )
}

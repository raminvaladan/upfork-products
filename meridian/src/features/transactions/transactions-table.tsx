"use client"

import type { ColumnDef, ColumnFiltersState } from "@tanstack/react-table"
import { Download, Flag, Tags, Trash2 } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { DataTable, type Facet, type RowGroups } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { PeriodPicker } from "@/components/shell/period-picker"
import { TransactionAmount, useAccountNames } from "@/features/transactions/transaction-parts"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories, categoryById } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { addDays, inRange, workspaceDay, type DayRange } from "@/lib/data/dates"
import { sumBy } from "@/lib/data/seed"
import { dataActions } from "@/lib/data/store"
import { csvFileName, downloadCsv } from "@/lib/csv"
import { formatDate, formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { CategoryId, PaymentMethod, Transaction, TransactionGroup } from "@/types/finance"

export const groupLabel: Record<TransactionGroup, string> = { income: "Income", expense: "Expense", transfer: "Transfer" }
const groupChip: Record<TransactionGroup, string> = {
  income: "bg-positive-soft text-positive-text",
  expense: "bg-muted text-muted-foreground",
  transfer: "bg-info-soft text-info-text",
}
const methods: PaymentMethod[] = ["Bank transfer", "Card", "Auto pay", "Wallet", "Cash"]

export type TransactionsView = "all" | "income" | "expenses" | "pending" | "flagged"

export function GroupChip({ group }: { group: TransactionGroup }) {
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-caption whitespace-nowrap", groupChip[group])}>{groupLabel[group]}</span>
}

/** "Today", "Yesterday", "Mon, Oct 26" (with the year when it isn't this year's). */
export function dayLabel(day: string) {
  const now = workspaceDay(today())
  if (day === now) return "Today"
  if (day === addDays(now, -1)) return "Yesterday"
  const date = new Date(`${day}T00:00:00Z`)
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", ...(day.slice(0, 4) !== now.slice(0, 4) ? { year: "numeric" } : {}), timeZone: "UTC" }).format(date)
}

function DayHeader({ day, rows }: { day: string; rows: Transaction[] }) {
  const counted = rows.filter((row) => row.status !== "failed")
  const net = sumBy(counted, (row) => row.amount)
  return (
    <span className="flex items-center justify-between gap-3">
      <span>
        {dayLabel(day)}
        <span className="ml-2 font-medium tracking-normal normal-case">
          · {formatNumber(rows.length)} {rows.length === 1 ? "transaction" : "transactions"}
        </span>
      </span>
      <span className="tracking-normal normal-case">
        <span className="font-medium">Net </span>
        <Money value={net} sign tone={net > 0 ? "positive" : "default"} className="font-semibold" />
      </span>
    </span>
  )
}

/** Bulk "Categorize" (§11.6): one category for the selected rows of its kind (income stays income). */
function CategorizeMenu({ rows, onDone }: { rows: Transaction[]; onDone: () => void }) {
  const { entityId } = useWorkspace()
  const [open, setOpen] = React.useState(false)
  const groups = new Set(rows.map((row) => row.group))
  const options = categories.filter((category) => groups.has(category.group))

  function apply(categoryId: CategoryId) {
    const category = categoryById(categoryId)
    const matching = rows.filter((row) => row.group === category.group)
    const before = matching.map((row) => [row.id, row.categoryId] as const)
    dataActions.updateTransactions(entityId, matching.map((row) => row.id), { categoryId })
    const skipped = rows.length - matching.length
    setOpen(false)
    onDone()
    toast(`${matching.length} ${matching.length === 1 ? "transaction" : "transactions"} moved to ${category.name}`, {
      description: skipped ? `${skipped} ${skipped === 1 ? "row" : "rows"} of another kind kept ${skipped === 1 ? "its" : "their"} category.` : undefined,
      action: {
        label: "Undo",
        onClick: () => {
          for (const [id, previous] of before) dataActions.updateTransactions(entityId, [id], { categoryId: previous })
        },
      },
    })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">
          <Tags strokeWidth={1.75} />
          Categorize
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="center" sideOffset={10} className="w-64 p-0">
        <Command>
          <CommandInput placeholder="Move to category" />
          <CommandList>
            <CommandEmpty>Nothing matches.</CommandEmpty>
            {(["income", "expense", "transfer"] as const)
              .filter((group) => groups.has(group))
              .map((group) => (
                <CommandGroup key={group} heading={groupLabel[group]}>
                  {options
                    .filter((category) => category.group === group)
                    .map((category) => (
                      <CommandItem key={category.id} value={category.name} onSelect={() => apply(category.id)}>
                        <category.icon aria-hidden strokeWidth={1.75} />
                        {category.name}
                      </CommandItem>
                    ))}
                </CommandGroup>
              ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/**
 * The Transactions table (§12.4, fixes D17 and D28): saved views, search over counterparty, account, note, category
 * and tags, facets Group · Category · Status · Account · Method, the date range (the global period), rows grouped by
 * day under sticky day headers with the day's net, bulk Categorize · Flag · Export · Delete, row menus and a click that
 * opens the detail sheet. Pending and flagged rows are open items: those two views show them whatever the period.
 */
export function TransactionsTable({
  rows,
  range,
  loading,
  error,
  onRetry,
  view,
  onViewChange,
  columnFilters,
  onColumnFiltersChange,
  highlightRowId,
  onOpen,
  onSplit,
}: {
  rows: Transaction[] | undefined
  range: DayRange
  loading: boolean
  error: unknown
  onRetry: () => void
  view: TransactionsView
  onViewChange: (view: TransactionsView) => void
  columnFilters: ColumnFiltersState
  onColumnFiltersChange: (filters: ColumnFiltersState) => void
  highlightRowId: string | null
  onOpen: (row: Transaction) => void
  onSplit: (row: Transaction) => void
}) {
  const { entityId } = useWorkspace()
  const mobile = useIsMobile()
  const names = useAccountNames()
  const [confirm, setConfirm] = React.useState<{ ids: string[]; clear: () => void } | null>(null)
  const accountName = React.useCallback(
    (id: string) => {
      const entry = names.get(id)
      return entry ? `${entry.name}${entry.masked ? ` ${entry.masked}` : ""}` : "—"
    },
    [names],
  )

  const columns = React.useMemo<ColumnDef<Transaction, unknown>[]>(
    () => [
      {
        id: "date",
        accessorFn: (row) => `${row.date} ${row.time}`,
        header: ({ column }) => <ColumnHeader column={column} title="Date" />,
        cell: ({ row }) => (
          <span className="flex flex-col whitespace-nowrap tabular-nums">
            <span>{formatDate(row.original.date, "short")}</span>
            <span className="text-caption text-muted-foreground">{row.original.time}</span>
          </span>
        ),
        meta: { label: "Date", csv: (row) => row.date },
      },
      {
        id: "merchant",
        accessorKey: "merchant",
        header: ({ column }) => <ColumnHeader column={column} title="Merchant" />,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <EntityLogo name={row.original.merchant} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1.5">
                <span className="max-w-52 truncate text-body-strong">{row.original.merchant}</span>
                {row.original.flagged && <Flag aria-label="Flagged" strokeWidth={1.75} className="size-3.5 shrink-0 text-warning-text" />}
              </span>
              <span className="max-w-60 truncate text-caption text-muted-foreground">{row.original.description}</span>
            </span>
          </span>
        ),
        meta: { label: "Merchant", csv: (row) => `${row.merchant} — ${row.description}` },
        enableHiding: false,
      },
      {
        id: "group",
        accessorKey: "group",
        header: ({ column }) => <ColumnHeader column={column} title="Group" />,
        cell: ({ row }) => <GroupChip group={row.original.group} />,
        meta: { label: "Group", csv: (row) => groupLabel[row.group] },
      },
      {
        id: "category",
        accessorKey: "categoryId",
        header: ({ column }) => <ColumnHeader column={column} title="Category" />,
        cell: ({ row }) => {
          const category = categoryById(row.original.categoryId)
          return (
            <span className="flex items-center gap-2 whitespace-nowrap">
              <category.icon aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />
              <span className="max-w-40 truncate">{category.name}</span>
            </span>
          )
        },
        sortingFn: (a, b) => categoryById(a.original.categoryId).name.localeCompare(categoryById(b.original.categoryId).name),
        meta: { label: "Category", csv: (row) => categoryById(row.categoryId).name },
      },
      {
        id: "account",
        accessorKey: "accountId",
        header: ({ column }) => <ColumnHeader column={column} title="Account" />,
        cell: ({ row }) => {
          const entry = names.get(row.original.accountId)
          return (
            <span className="whitespace-nowrap">
              {entry?.name ?? "—"}
              {entry?.masked && <span className="ml-1.5 font-mono text-caption text-muted-foreground">{entry.masked}</span>}
            </span>
          )
        },
        sortingFn: (a, b) => accountName(a.original.accountId).localeCompare(accountName(b.original.accountId)),
        meta: { label: "Account", csv: (row) => accountName(row.accountId) },
      },
      {
        id: "method",
        accessorKey: "method",
        header: ({ column }) => <ColumnHeader column={column} title="Method" />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.method}</span>,
        meta: { label: "Method" },
      },
      {
        id: "amount",
        accessorKey: "amount",
        header: ({ column }) => <ColumnHeader column={column} title="Amount" />,
        cell: ({ row }) => <TransactionAmount row={row.original} />,
        meta: { label: "Amount", align: "right" },
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { label: "Status" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <DropdownMenu>
            <RowActionsTrigger label={`Actions for ${row.original.merchant}, ${formatDate(row.original.date, "short")}`} />
            <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onOpen(row.original)}>View details</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onOpen(row.original)}>Edit</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onSplit(row.original)} disabled={row.original.status === "failed"}>
                Split
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  dataActions.updateTransactions(entityId, [row.original.id], { flagged: !row.original.flagged })
                  toast(row.original.flagged ? "Flag removed" : "Flagged for review")
                }}
              >
                {row.original.flagged ? "Remove flag" : "Flag"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm({ ids: [row.original.id], clear: () => undefined })}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [names, accountName, entityId, onOpen, onSplit],
  )

  const present = React.useMemo(() => {
    const ids = new Set((rows ?? []).map((row) => row.categoryId))
    return categories.filter((category) => ids.has(category.id)).sort((a, b) => a.name.localeCompare(b.name))
  }, [rows])
  const accountOptions = React.useMemo(() => {
    const ids = new Set((rows ?? []).map((row) => row.accountId))
    return [...names.entries()].filter(([id]) => ids.has(id)).map(([value, entry]) => ({ value, label: `${entry.name}${entry.masked ? ` ${entry.masked}` : ""}` }))
  }, [rows, names])

  const facets: Facet[] = [
    { columnId: "group", title: "Group", options: (["income", "expense", "transfer"] as const).map((value) => ({ value, label: groupLabel[value] })) },
    { columnId: "category", title: "Category", options: present.map((category) => ({ value: category.id, label: category.name, icon: category.icon })) },
    { columnId: "status", title: "Status", options: [{ value: "completed", label: "Completed" }, { value: "pending", label: "Pending" }, { value: "failed", label: "Failed" }] },
    { columnId: "account", title: "Account", options: accountOptions },
    { columnId: "method", title: "Method", options: methods.map((value) => ({ value, label: value })) },
  ]

  const inPeriod = React.useCallback((row: Transaction) => inRange(row.date, range), [range])
  const groups: RowGroups<Transaction> = { columnId: "date", key: (row) => row.date, header: (day, dayRows) => <DayHeader day={day} rows={dayRows} /> }

  function exportRows(selected: Transaction[]) {
    downloadCsv(
      csvFileName("Transactions selected", workspaceDay(today())),
      ["Date", "Time", "Merchant", "Description", "Group", "Category", "Account", "Method", "Amount", "Status"],
      selected.map((row) => [row.date, row.time, row.merchant, row.description, groupLabel[row.group], categoryById(row.categoryId).name, accountName(row.accountId), row.method, row.amount, row.status]),
    )
    toast(`Exported ${formatNumber(selected.length)} ${selected.length === 1 ? "row" : "rows"}`, { description: "Selected transactions as CSV" })
  }

  return (
    <>
      <DataTable
        title="Transactions"
        data={rows}
        loading={loading}
        error={error}
        onRetry={onRetry}
        columns={columns}
        getRowId={(row) => row.id}
        views={[
          { id: "all", label: "All", filter: inPeriod },
          { id: "income", label: "Income", filter: (row) => inPeriod(row) && row.group === "income" },
          { id: "expenses", label: "Expenses", filter: (row) => inPeriod(row) && row.group === "expense" },
          { id: "pending", label: "Pending", filter: (row) => row.status === "pending" },
          { id: "flagged", label: "Flagged", filter: (row) => Boolean(row.flagged) },
        ]}
        view={view}
        onViewChange={(next) => onViewChange(next as TransactionsView)}
        facets={facets}
        columnFilters={columnFilters}
        onColumnFiltersChange={onColumnFiltersChange}
        searchPlaceholder="Search merchant, account, note"
        searchText={(row) => `${row.merchant} ${row.description} ${accountName(row.accountId)} ${row.note ?? ""} ${categoryById(row.categoryId).name} ${(row.tags ?? []).join(" ")}`}
        initialSorting={[{ id: "date", desc: true }]}
        initialHidden={["method"]}
        groups={groups}
        highlightRowId={highlightRowId}
        onRowClick={onOpen}
        viewsAside={<PeriodPicker showRange compact={mobile} />}
        bulkActions={(selected, clear) => (
          <>
            <CategorizeMenu rows={selected} onDone={clear} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const ids = selected.map((row) => row.id)
                dataActions.updateTransactions(entityId, ids, { flagged: true })
                clear()
                toast(`${ids.length} flagged for review`, { action: { label: "Undo", onClick: () => dataActions.updateTransactions(entityId, ids, { flagged: false }) } })
              }}
            >
              <Flag strokeWidth={1.75} />
              Flag
            </Button>
            <Button variant="ghost" size="sm" onClick={() => exportRows(selected)}>
              <Download strokeWidth={1.75} />
              Export
            </Button>
            <Button variant="ghost" size="sm" className="text-negative-text hover:text-negative-text" onClick={() => setConfirm({ ids: selected.map((row) => row.id), clear })}>
              <Trash2 strokeWidth={1.75} />
              Delete
            </Button>
          </>
        )}
        renderCard={(row) => (
          <span className={cn("flex items-center gap-3", row.status === "failed" && "opacity-80")}>
            <EntityLogo name={row.merchant} size="md" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-body-strong">{row.merchant}</span>
                <TransactionAmount row={row} />
              </span>
              <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                <span className="truncate">
                  {categoryById(row.categoryId).name} · {names.get(row.accountId)?.name ?? "—"}
                </span>
                <StatusBadge status={row.status} className="h-5" />
              </span>
            </span>
          </span>
        )}
        emptyTitle="No transactions match these filters"
      />
      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(next) => !next && setConfirm(null)}
        title={`Delete ${confirm?.ids.length === 1 ? "this transaction" : `${confirm?.ids.length} transactions`}?`}
        description="They'll be removed from this entity's ledger and its balances. You can undo right after."
        confirmLabel="Delete"
        onConfirm={() => {
          if (!confirm) return
          const undo = dataActions.removeTransactions(entityId, confirm.ids)
          confirm.clear()
          setConfirm(null)
          toast(`${confirm.ids.length === 1 ? "Transaction" : `${confirm.ids.length} transactions`} deleted`, { action: { label: "Undo", onClick: undo } })
        }}
      />
    </>
  )
}

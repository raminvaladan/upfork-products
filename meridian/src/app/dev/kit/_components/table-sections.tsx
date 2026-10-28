"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { Download, Flag, ShieldCheck, ShieldOff, Tags, Trash2, UserPlus } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { DataTable, type Facet } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { EntityLogo } from "@/components/kit/entity-logo"
import { IconChip } from "@/components/kit/icon-chip"
import { Money } from "@/components/kit/money"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories, categoryById } from "@/lib/data/categories"
import { entityById } from "@/lib/data/entities"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatTimeAgo, maskAccount } from "@/lib/format"
import { useAccounts, useCards } from "@/lib/queries/accounts"
import { useTransactions } from "@/lib/queries/cash"
import { useTeam } from "@/lib/queries/invoicing"
import type { Status } from "@/lib/status"
import { cn } from "@/lib/utils"
import type { TeamMember, Transaction, TransactionGroup } from "@/types/finance"

import { KitSection } from "./kit-showcase"

const groupChip: Record<TransactionGroup, string> = {
  income: "bg-positive-soft text-positive-text",
  expense: "bg-muted text-muted-foreground",
  transfer: "bg-info-soft text-info-text",
}
const groupLabel: Record<TransactionGroup, string> = { income: "Income", expense: "Expense", transfer: "Transfer" }

/** "Business Checking •• 1234" / "Corporate card •••• 4418". */
function useAccountNames() {
  const accounts = useAccounts()
  const cards = useCards()
  return React.useMemo(() => {
    const names = new Map<string, { name: string; masked: string }>()
    for (const account of accounts.data?.accounts ?? []) {
      names.set(account.id, { name: account.name, masked: account.group === "bank" ? maskAccount(account.number) : "" })
    }
    for (const card of cards.data?.cards ?? []) names.set(card.id, { name: card.nickname, masked: `•••• ${card.last4}` })
    return names
  }, [accounts.data, cards.data])
}

function Amount({ row }: { row: Transaction }) {
  // §7.2: inflows positive with "+", ordinary outflows foreground with "−" (an expense is not a loss).
  return <Money value={row.amount} sign tone={row.amount > 0 ? "positive" : "default"} className={cn(row.status === "failed" && "text-muted-foreground line-through")} />
}

function TransactionSheet({ row, onOpenChange, accountName }: { row: Transaction | null; onOpenChange: (open: boolean) => void; accountName: (id: string) => string }) {
  const category = row ? categoryById(row.categoryId) : null
  return (
    <Sheet open={Boolean(row)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-md">
        {row && category && (
          <>
            <SheetHeader className="gap-3 border-b p-5">
              <div className="flex items-center gap-3">
                <EntityLogo name={row.merchant} size="md" />
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate text-h2">{row.merchant}</SheetTitle>
                  <SheetDescription>{row.description}</SheetDescription>
                </div>
              </div>
              <div className="flex items-end justify-between gap-3">
                <Money value={row.amount} sign size="display" tone={row.amount > 0 ? "positive" : "default"} />
                <StatusBadge status={row.status} />
              </div>
            </SheetHeader>
            <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 p-5 text-small">
              <dt className="text-muted-foreground">Date</dt>
              <dd>
                {formatDate(row.date, "medium")} · {row.time}
              </dd>
              <dt className="text-muted-foreground">Category</dt>
              <dd className="flex items-center gap-2">
                <IconChip icon={category.icon} size="sm" />
                {category.name}
                <span className="text-muted-foreground">· {category.kind}</span>
              </dd>
              <dt className="text-muted-foreground">Account</dt>
              <dd>{accountName(row.accountId)}</dd>
              <dt className="text-muted-foreground">Method</dt>
              <dd>{row.method}</dd>
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="font-mono text-caption text-muted-foreground">{row.id}</dd>
              {row.note && (
                <>
                  <dt className="text-muted-foreground">Note</dt>
                  <dd className="text-pretty">{row.note}</dd>
                </>
              )}
              {row.flagged && (
                <>
                  <dt className="text-muted-foreground">Review</dt>
                  <dd>
                    <StatusBadge status="needs-review" label="Flagged" />
                  </dd>
                </>
              )}
            </dl>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function TransactionsTable() {
  const { entityId } = useWorkspace()
  // The whole ledger, newest first; the kit shows the latest 240 rows (about three months).
  const query = useTransactions({ range: "all" })
  const names = useAccountNames()
  const [open, setOpen] = React.useState<Transaction | null>(null)
  const [confirm, setConfirm] = React.useState<{ ids: string[]; clear: () => void } | null>(null)
  const accountName = React.useCallback((id: string) => {
    const entry = names.get(id)
    return entry ? `${entry.name}${entry.masked ? ` ${entry.masked}` : ""}` : "—"
  }, [names])
  const rows = React.useMemo(() => (query.data ?? []).slice(0, 240), [query.data])

  const columns = React.useMemo<ColumnDef<Transaction, unknown>[]>(
    () => [
      {
        id: "date",
        accessorFn: (row) => `${row.date} ${row.time}`,
        header: ({ column }) => <ColumnHeader column={column} title="Date" />,
        cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatDate(row.original.date, "medium")}</span>,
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
              <span className="max-w-56 truncate text-body-strong">{row.original.merchant}</span>
              <span className="max-w-56 truncate text-caption text-muted-foreground">{row.original.description}</span>
            </span>
          </span>
        ),
        meta: { label: "Merchant" },
        enableHiding: false,
      },
      {
        id: "group",
        accessorKey: "group",
        header: ({ column }) => <ColumnHeader column={column} title="Group" />,
        cell: ({ row }) => <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-caption", groupChip[row.original.group])}>{groupLabel[row.original.group]}</span>,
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
              <category.icon aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
              {category.name}
            </span>
          )
        },
        sortingFn: (a, b) => categoryById(a.original.categoryId).name.localeCompare(categoryById(b.original.categoryId).name),
        meta: { label: "Category", csv: (row) => categoryById(row.categoryId).name },
      },
      {
        id: "account",
        accessorFn: (row) => accountName(row.accountId),
        header: ({ column }) => <ColumnHeader column={column} title="Account" />,
        cell: ({ row }) => {
          const entry = names.get(row.original.accountId)
          return (
            <span className="whitespace-nowrap">
              {entry?.name}
              {entry?.masked && <span className="ml-1.5 font-mono text-caption text-muted-foreground">{entry.masked}</span>}
            </span>
          )
        },
        meta: { label: "Account" },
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
        cell: ({ row }) => <Amount row={row.original} />,
        meta: { label: "Amount", align: "right" },
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <StatusBadge status={row.original.status as Status} />,
        meta: { label: "Status" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <DropdownMenu>
            <RowActionsTrigger label={`Actions for ${row.original.merchant}`} />
            <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
              <DropdownMenuItem onSelect={() => setOpen(row.original)}>View details</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast("Editing opens the transaction sheet in phase 5")}>Edit</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => dataActions.updateTransactions(entityId, [row.original.id], { flagged: !row.original.flagged })}>
                {row.original.flagged ? "Remove flag" : "Flag for review"}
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
    [names, accountName, entityId],
  )

  const facets: Facet[] = [
    { columnId: "group", title: "Group", options: (["income", "expense", "transfer"] as const).map((value) => ({ value, label: groupLabel[value] })) },
    { columnId: "category", title: "Category", options: categories.map((category) => ({ value: category.id, label: category.name, icon: category.icon })) },
    { columnId: "status", title: "Status", options: [{ value: "completed", label: "Completed" }, { value: "pending", label: "Pending" }, { value: "failed", label: "Failed" }] },
    { columnId: "method", title: "Method", options: ["Bank transfer", "Card", "Auto pay", "Wallet", "Cash"].map((value) => ({ value, label: value })) },
  ]

  return (
    <>
      <DataTable
        title="Transactions"
        data={rows}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        columns={columns}
        getRowId={(row) => row.id}
        views={[
          { id: "all", label: "All" },
          { id: "income", label: "Income", filter: (row) => row.group === "income" },
          { id: "expenses", label: "Expenses", filter: (row) => row.group === "expense" },
          { id: "pending", label: "Pending", filter: (row) => row.status === "pending" },
          { id: "flagged", label: "Flagged", filter: (row) => Boolean(row.flagged) },
        ]}
        facets={facets}
        searchPlaceholder="Search merchant, account, note"
        searchText={(row) => `${row.merchant} ${row.description} ${accountName(row.accountId)} ${row.note ?? ""} ${categoryById(row.categoryId).name}`}
        initialSorting={[{ id: "date", desc: true }]}
        initialHidden={["method"]}
        onRowClick={setOpen}
        bulkActions={(selected, clear) => (
          <>
            <Button variant="ghost" size="sm" onClick={() => toast(`${selected.length} transactions ready to categorise`)}>
              <Tags strokeWidth={1.75} />
              Categorize
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { dataActions.updateTransactions(entityId, selected.map((row) => row.id), { flagged: true }); clear() }}>
              <Flag strokeWidth={1.75} />
              Flag
            </Button>
            <Button variant="ghost" size="sm" onClick={() => toast(`${selected.length} rows exported`)}>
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
          <span className="flex items-center gap-3">
            <EntityLogo name={row.merchant} size="md" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-body-strong">{row.merchant}</span>
                <Amount row={row} />
              </span>
              <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                <span className="truncate">
                  {formatDate(row.date, "short")} · {categoryById(row.categoryId).name}
                </span>
                <StatusBadge status={row.status} className="h-5" />
              </span>
            </span>
          </span>
        )}
        emptyTitle="No transactions match these filters"
      />
      <TransactionSheet row={open} onOpenChange={(next) => !next && setOpen(null)} accountName={accountName} />
      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(next) => !next && setConfirm(null)}
        title={`Delete ${confirm?.ids.length === 1 ? "this transaction" : `${confirm?.ids.length} transactions`}?`}
        description="They'll be removed from this entity's ledger. You can undo right after."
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

const roleIcon = { Owner: ShieldCheck, Admin: ShieldCheck, Approver: ShieldCheck, Analyst: ShieldOff, Viewer: ShieldOff } as const
const memberStatus: Record<TeamMember["status"], { status: Status; label: string }> = {
  active: { status: "active", label: "Active" },
  invited: { status: "pending", label: "Invited" },
  suspended: { status: "stopped", label: "Suspended" },
}

function TeamTable() {
  const query = useTeam()
  const columns = React.useMemo<ColumnDef<TeamMember, unknown>[]>(
    () => [
      {
        id: "member",
        accessorKey: "name",
        header: ({ column }) => <ColumnHeader column={column} title="Member" />,
        cell: ({ row }) => (
          <span className="flex items-center gap-2.5">
            <EntityLogo name={row.original.name} size="sm" />
            <span className="flex flex-col">
              <span className="text-body-strong">{row.original.name}</span>
              <span className="text-caption text-muted-foreground">{row.original.email}</span>
            </span>
          </span>
        ),
        meta: { label: "Member", csv: (row) => `${row.name} <${row.email}>` },
        enableHiding: false,
      },
      {
        id: "role",
        accessorKey: "role",
        header: ({ column }) => <ColumnHeader column={column} title="Role" />,
        cell: ({ row }) => {
          const Icon = roleIcon[row.original.role]
          return (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Icon aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
              {row.original.role}
            </span>
          )
        },
        meta: { label: "Role" },
      },
      {
        id: "entity",
        accessorKey: "entityId",
        header: ({ column }) => <ColumnHeader column={column} title="Entity" />,
        cell: ({ row }) => <span className="whitespace-nowrap">{entityById(row.original.entityId).shortName}</span>,
        meta: { label: "Entity", csv: (row) => entityById(row.entityId).shortName },
      },
      {
        id: "limit",
        accessorFn: (row) => (row.approvalLimit === "unlimited" ? Infinity : (row.approvalLimit ?? -1)),
        header: ({ column }) => <ColumnHeader column={column} title="Approval limit" />,
        cell: ({ row }) =>
          row.original.approvalLimit === "unlimited" ? "Unlimited" : row.original.approvalLimit === null ? <span className="text-muted-foreground">—</span> : <Money value={row.original.approvalLimit} showCents={false} />,
        meta: { label: "Approval limit", align: "right", csv: (row) => (row.approvalLimit === "unlimited" ? "Unlimited" : (row.approvalLimit ?? "")) },
      },
      {
        id: "twoFactor",
        accessorFn: (row) => (row.twoFactor ? "on" : "off"),
        header: ({ column }) => <ColumnHeader column={column} title="2FA" />,
        cell: ({ row }) => (row.original.twoFactor ? <StatusBadge status="active" label="On" /> : <StatusBadge status="inactive" label="Off" />),
        meta: { label: "2FA" },
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <StatusBadge {...memberStatus[row.original.status]} />,
        meta: { label: "Status" },
      },
      {
        id: "lastActive",
        accessorFn: (row) => row.lastActiveAt ?? "",
        header: ({ column }) => <ColumnHeader column={column} title="Last active" />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.lastActiveAt ? formatTimeAgo(row.original.lastActiveAt) : "Never"}</span>,
        meta: { label: "Last active" },
      },
    ],
    [],
  )
  return (
    <DataTable
      title="Team & access"
      data={query.data}
      loading={query.isPending}
      columns={columns}
      getRowId={(row) => row.id}
      facets={[
        { columnId: "role", title: "Role", options: ["Owner", "Admin", "Approver", "Analyst", "Viewer"].map((value) => ({ value, label: value })) },
        { columnId: "entity", title: "Entity", options: ["holdings", "europe", "capital"].map((value) => ({ value, label: entityById(value as "holdings").shortName })) },
        { columnId: "status", title: "Status", options: [{ value: "active", label: "Active" }, { value: "invited", label: "Invited" }, { value: "suspended", label: "Suspended" }] },
      ]}
      searchPlaceholder="Search name or e-mail"
      initialPageSize={5}
      pageSizes={[5, 10, 25]}
      exportable={false}
      toolbarActions={
        <Button variant="secondary" size="sm" className="h-8" onClick={() => toast("Invitations open in phase 4")}>
          <UserPlus strokeWidth={1.75} />
          Invite member
        </Button>
      }
    />
  )
}

export function TableSections() {
  return (
    <KitSection id="tables" title="Tables" description="DataTable (§11.6): saved views, debounced search, faceted filters with counts, multi-sort (shift), column visibility, density, pagination, selection with the floating bulk bar, clickable rows, sticky header and first column, CSV export (also from the palette's “Export current table”), cards on phones.">
      <TransactionsTable />
      <TeamTable />
      <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
        <DataTable title="Loading" data={undefined} loading columns={[{ id: "a", header: "Name", meta: { label: "Name" } }, { id: "b", header: "Amount", meta: { label: "Amount", align: "right" } }]} getRowId={() => ""} exportable={false} />
        <DataTable title="Empty" data={[] as { id: string }[]} columns={[{ id: "a", header: "Name", meta: { label: "Name" } }, { id: "b", header: "Amount", meta: { label: "Amount", align: "right" } }]} getRowId={(row) => row.id} exportable={false} emptyTitle="No invoices yet" emptyDescription="Create one and it shows here." />
      </div>
    </KitSection>
  )
}

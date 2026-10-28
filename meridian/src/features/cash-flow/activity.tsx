"use client"

import type { ColumnDef } from "@tanstack/react-table"
import * as React from "react"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { EntityLogo } from "@/components/kit/entity-logo"
import { ListRow } from "@/components/kit/list-row"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { TransactionAmount, TransactionSheet, useAccountName } from "@/features/transactions/transaction-parts"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { categoryById } from "@/lib/data/categories"
import { dataActions } from "@/lib/data/store"
import { formatDate } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useTransactions } from "@/lib/queries/cash"
import type { Status } from "@/lib/status"
import type { Transaction } from "@/types/finance"

/**
 * §12.2 row 4: the latest money in and out (inflows in positive-text, ordinary outflows in foreground with "−", §7.2),
 * and every cash movement of the period as a table. Rows open the transaction.
 */

/** Rows shown in Recent activity: as many as sit beside the table's eight (the brief's five left a third of the card empty). */
const RECENT_ROWS = 8

export function RecentActivity({ className, onOpen }: { className?: string; onOpen: (row: Transaction) => void }) {
  const href = useWorkspaceHref()
  const { period, range } = useWorkspace()
  const query = useTransactions()
  const accountName = useAccountName()
  const rows = (query.data ?? []).filter((row) => row.group !== "transfer" && row.status !== "failed").slice(0, RECENT_ROWS)
  return (
    <SectionCard
      title="Recent activity"
      description={`Latest money in and out, ${periodPhrase(period, range)}`}
      className={className}
      footer={<CardFooterLink href={href("/transactions")}>View all transactions</CardFooterLink>}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={10} />
      ) : !rows.length ? (
        <EmptyState compact title="No money moved in this period" />
      ) : (
        <div className="flex flex-col gap-1">
          {rows.map((row) => (
            <ListRow
              key={row.id}
              onClick={() => onOpen(row)}
              logoName={row.merchant}
              title={row.merchant}
              subtitle={`${row.description} · ${accountName(row.accountId).replace(/ [•]+ \d+$/, "")}`}
              value={<TransactionAmount row={row} />}
              secondary={formatDate(row.date, "relative", { within: 6 })}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

export function CashMovements({ className, onOpen }: { className?: string; onOpen: (row: Transaction) => void }) {
  const { entityId, period, range } = useWorkspace()
  const query = useTransactions()
  const accountName = useAccountName()
  const present = React.useMemo(() => [...new Set((query.data ?? []).map((row) => row.categoryId))].map(categoryById).sort((a, b) => a.name.localeCompare(b.name)), [query.data])

  const columns = React.useMemo<ColumnDef<Transaction, unknown>[]>(
    () => [
      {
        id: "counterparty",
        accessorKey: "merchant",
        header: ({ column }) => <ColumnHeader column={column} title="Counterparty" />,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <EntityLogo name={row.original.merchant} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="max-w-44 truncate text-body-strong">{row.original.merchant}</span>
              <span className="max-w-44 truncate text-caption text-muted-foreground">{accountName(row.original.accountId)}</span>
            </span>
          </span>
        ),
        meta: { label: "Counterparty" },
        enableHiding: false,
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
              <span className="max-w-32 truncate">{category.name}</span>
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
        cell: ({ getValue }) => <span className="whitespace-nowrap">{String(getValue())}</span>,
        meta: { label: "Account" },
      },
      {
        id: "date",
        accessorFn: (row) => `${row.date} ${row.time}`,
        header: ({ column }) => <ColumnHeader column={column} title="Date" />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground tabular-nums">{formatDate(row.original.date, "short")}</span>,
        meta: { label: "Date", csv: (row) => row.date },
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
              <DropdownMenuItem onSelect={() => onOpen(row.original)}>View details</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => dataActions.updateTransactions(entityId, [row.original.id], { flagged: !row.original.flagged })}>
                {row.original.flagged ? "Remove flag" : "Flag for review"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [accountName, entityId, onOpen],
  )

  return (
    <SectionCard title="Cash movements" description={`Every movement, ${periodPhrase(period, range)}`} className={className}>
      <DataTable
        title="Cash movements"
        data={query.data}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        columns={columns}
        getRowId={(row) => row.id}
        facets={[
          { columnId: "category", title: "Category", options: present.map((category) => ({ value: category.id, label: category.name, icon: category.icon })) },
          { columnId: "status", title: "Status", options: [{ value: "completed", label: "Completed" }, { value: "pending", label: "Pending" }, { value: "failed", label: "Failed" }] },
        ]}
        searchPlaceholder="Search counterparty or account"
        searchText={(row) => `${row.merchant} ${row.description} ${accountName(row.accountId)} ${categoryById(row.categoryId).name}`}
        initialSorting={[{ id: "date", desc: true }]}
        initialHidden={["account", "date"]}
        initialPageSize={8}
        pageSizes={[8, 25, 50]}
        onRowClick={onOpen}
        renderCard={(row) => (
          <span className="flex items-center gap-3">
            <EntityLogo name={row.merchant} size="md" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-body-strong">{row.merchant}</span>
                <TransactionAmount row={row} />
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
        emptyTitle="No movements match these filters"
      />
    </SectionCard>
  )
}

/** Recent activity and the table share one detail sheet. */
export function CashActivity() {
  const [open, setOpen] = React.useState<Transaction | null>(null)
  const accountName = useAccountName()
  return (
    <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
      <RecentActivity onOpen={setOpen} className="xl:col-span-4" />
      <CashMovements onOpen={setOpen} className="xl:col-span-8" />
      <TransactionSheet row={open} onOpenChange={(next) => !next && setOpen(null)} accountName={accountName} />
    </div>
  )
}

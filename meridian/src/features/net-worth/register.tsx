"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import type { RegisterRow } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatTimeAgo } from "@/lib/format"
import { useNetWorthRegister } from "@/lib/queries/obligations"
import { cn } from "@/lib/utils"

/**
 * §12.3 row 4, "Assets & liabilities register": every line net worth adds up — accounts, investment books, loans,
 * cards with a balance and items added by hand. Assets in positive-text with "+", liabilities in foreground with "−"
 * (§7.2). A row opens its page; a hand-added item can be removed (with Undo).
 */

export type RegisterView = "all" | "assets" | "liabilities"

/** Asset = primary-soft, liability = neutral outline (§12.3): a kind, not a status, so no status icon. */
function TypeChip({ type, className }: { type: RegisterRow["type"]; className?: string }) {
  return type === "asset" ? (
    <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full bg-primary-soft px-2.5 text-caption text-primary-soft-foreground", className)}>Asset</span>
  ) : (
    <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full border px-2.5 text-caption text-muted-foreground", className)}>Liability</span>
  )
}

export function NetWorthRegister({ view, onViewChange, className }: { view: RegisterView; onViewChange: (view: RegisterView) => void; className?: string }) {
  const router = useRouter()
  const href = useWorkspaceHref()
  const { entityId } = useWorkspace()
  const query = useNetWorthRegister()

  const remove = React.useCallback(
    (row: RegisterRow) => {
      const undo = dataActions.removeManualItem(entityId, row.id)
      toast(`${row.name} removed`, { action: { label: "Undo", onClick: undo } })
    },
    [entityId],
  )

  const columns = React.useMemo<ColumnDef<RegisterRow, unknown>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: ({ column }) => <ColumnHeader column={column} title="Name" />,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <EntityLogo name={row.original.name} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="max-w-60 truncate text-body-strong">{row.original.name}</span>
              <span className="max-w-60 truncate text-caption text-muted-foreground">{row.original.institution}</span>
            </span>
          </span>
        ),
        meta: { label: "Name", csv: (row) => `${row.name} (${row.institution})` },
        enableHiding: false,
      },
      {
        id: "category",
        accessorKey: "category",
        header: ({ column }) => <ColumnHeader column={column} title="Category" />,
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.category}</span>,
        meta: { label: "Category" },
      },
      {
        id: "type",
        accessorKey: "type",
        header: ({ column }) => <ColumnHeader column={column} title="Type" />,
        cell: ({ row }) => <TypeChip type={row.original.type} />,
        meta: { label: "Type", csv: (row) => (row.type === "asset" ? "Asset" : "Liability") },
      },
      {
        id: "amount",
        accessorFn: (row) => (row.type === "asset" ? row.amount : -row.amount),
        header: ({ column }) => <ColumnHeader column={column} title="Amount" />,
        cell: ({ row }) => <Money value={row.original.type === "asset" ? row.original.amount : -row.original.amount} sign tone={row.original.type === "asset" ? "positive" : "default"} />,
        meta: { label: "Amount", align: "right" },
      },
      {
        id: "updated",
        accessorKey: "updatedAt",
        header: ({ column }) => <ColumnHeader column={column} title="Last updated" />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatTimeAgo(row.original.updatedAt)}</span>,
        meta: { label: "Last updated" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const manual = row.original.id.startsWith("man-")
          return (
            <DropdownMenu>
              <RowActionsTrigger label={`Actions for ${row.original.name}`} />
              <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                <DropdownMenuItem onSelect={() => router.push(href(row.original.href))}>{manual ? "Added by hand" : "Open"}</DropdownMenuItem>
                {manual && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => remove(row.original)}>
                      Remove
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [href, remove, router],
  )

  return (
    <SectionCard id="register" title="Assets & liabilities register" description="Every line net worth is made of" className={cn("scroll-mt-20", className)}>
      <DataTable
        title="Assets & liabilities"
        data={query.data}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        columns={columns}
        getRowId={(row) => row.id}
        views={[
          { id: "all", label: "All" },
          { id: "assets", label: "Assets", filter: (row) => row.type === "asset" },
          { id: "liabilities", label: "Liabilities", filter: (row) => row.type === "liability" },
        ]}
        view={view}
        onViewChange={(next) => onViewChange(next as RegisterView)}
        facets={[{ columnId: "category", title: "Category", options: ["Bank", "Wallet", "Investment", "Loan", "Card", "Other"].map((value) => ({ value, label: value })) }]}
        searchPlaceholder="Search name or institution"
        searchText={(row) => `${row.name} ${row.institution} ${row.category}`}
        initialPageSize={10}
        pageSizes={[10, 25, 50]}
        onRowClick={(row) => (row.id.startsWith("man-") ? undefined : router.push(href(row.href)))}
        renderCard={(row) => (
          <span className="flex items-center gap-3">
            <EntityLogo name={row.name} size="md" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-body-strong">{row.name}</span>
                <Money value={row.type === "asset" ? row.amount : -row.amount} sign tone={row.type === "asset" ? "positive" : "default"} />
              </span>
              <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                <span className="truncate">
                  {row.institution} · {row.category}
                </span>
                <TypeChip type={row.type} className="h-5" />
              </span>
            </span>
          </span>
        )}
        emptyTitle="Nothing matches these filters"
      />
    </SectionCard>
  )
}

"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { BellRing, Plus } from "lucide-react"
import * as React from "react"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { Delta } from "@/components/kit/delta"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import type { BookPosition } from "@/features/investments/holding-sheet"
import { LiveFlash, useLiveBook } from "@/features/investments/live"
import { countryNames } from "@/lib/data/selectors"
import type { HoldingBook } from "@/lib/data/store"
import { formatDate, formatPercent, formatPrice, formatQuantity } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { cn } from "@/lib/utils"

/**
 * The holdings table of Equities, Crypto and Mutual funds (§12.9): logo, name and ticker; sortable figures right
 * aligned; Weight (share of the book with a 40px meter) [new]; the day's return as a soft pill; total return as signed
 * text; a row menu instead of a lone pencil; the row opens the holding's sheet. Figures follow the live quotes.
 */

export type RowAction = "edit" | "buy" | "sell" | "alert" | "remove" | "sip" | "pause-sip"

const identity = <T,>(positions: T[]) => positions

function TotalReturn({ position }: { position: BookPosition }) {
  const tone = position.pnl < 0 ? "text-negative-text" : "text-positive-text"
  return (
    <span className="flex flex-col items-end leading-tight">
      <Money value={position.pnl} sign className={tone} />
      <span className={cn("text-caption tabular-nums", tone)}>{formatPercent(position.pnlShare, { sign: true, decimals: 2 })}</span>
    </span>
  )
}

function Weight({ share }: { share: number }) {
  return (
    <span className="inline-flex items-center justify-end gap-2">
      <span className="tabular-nums">{formatPercent(share, { decimals: share < 10 ? 1 : 0 })}</span>
      <Meter value={share} max={Math.max(share, 25)} tone="primary" size="sm" className="w-10" ariaLabel={`Weight ${formatPercent(share)}`} />
    </span>
  )
}

// The name and the row menu don't move with the price: memoised on primitives (and the holding, whose identity a tick
// keeps), they skip the re-render each tick gives the rest of the row — about a third of the table's work per tick.
const NameCell = React.memo(function NameCell({ name, symbol, country, alert, funds }: { name: string; symbol: string; country?: string; alert?: { direction: string; price: number }; funds: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <EntityLogo name={name} size="sm" />
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="max-w-52 truncate text-body-strong" title={name}>
            {name}
          </span>
          {alert && <BellRing aria-label={`Alert when the price goes ${alert.direction} ${formatPrice(alert.price)}`} strokeWidth={1.75} className="size-3.5 shrink-0 text-muted-foreground" />}
        </span>
        <span className={cn("max-w-52 truncate text-caption text-muted-foreground", !funds && "font-mono")}>{funds ? symbol : `${symbol}${country && country !== "US" ? ` · ${country}` : ""}`}</span>
      </span>
    </span>
  )
})

type ActionTarget = { id: string; name: string; holding: BookPosition["holding"] }

const ActionsCell = React.memo(function ActionsCell({ target, funds, onAction }: { target: ActionTarget; funds: boolean; onAction: (action: RowAction, id: string) => void }) {
  const plan = "sip" in target.holding ? target.holding.sip : null
  const act = (action: RowAction) => () => onAction(action, target.id)
  return (
    <DropdownMenu>
      <RowActionsTrigger label={`Actions for ${target.name}`} />
      <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
        {funds ? (
          <>
            <DropdownMenuItem onSelect={act("sip")}>{plan ? "Edit SIP" : "Start SIP"}</DropdownMenuItem>
            {plan && <DropdownMenuItem onSelect={act("pause-sip")}>{plan.paused ? "Resume SIP" : "Pause SIP"}</DropdownMenuItem>}
            <DropdownMenuItem onSelect={act("buy")}>Invest more</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={act("sell")}>Redeem</DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem onSelect={act("edit")}>Edit</DropdownMenuItem>
            <DropdownMenuItem onSelect={act("buy")}>Buy more</DropdownMenuItem>
            <DropdownMenuItem onSelect={act("sell")}>Sell</DropdownMenuItem>
            <DropdownMenuItem onSelect={act("alert")}>Set alert</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={act("remove")}>
              Remove
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}, (before, after) => before.target.id === after.target.id && before.target.name === after.target.name && before.target.holding === after.target.holding && before.funds === after.funds && before.onAction === after.onAction)

export function HoldingsTable({
  book,
  positions,
  loading,
  error,
  onRetry,
  live = true,
  onOpen,
  onAction,
  onAdd,
  highlightId,
  className,
}: {
  book: HoldingBook
  /** The snapshot positions; the table reprices them with the live quotes. */
  positions: BookPosition[] | undefined
  loading: boolean
  error?: unknown
  onRetry?: () => void
  live?: boolean
  onOpen: (position: BookPosition) => void
  onAction: (action: RowAction, position: BookPosition) => void
  onAdd: () => void
  highlightId?: string | null
  className?: string
}) {
  const rows = useLiveBook(book, positions, identity, live)
  const funds = book === "funds"
  const crypto = book === "crypto"
  // the row menu acts on the row as it is now (live prices), found by id, through one stable callback
  const latest = React.useRef({ rows, onAction })
  React.useEffect(() => {
    latest.current = { rows, onAction }
  })
  const actOn = React.useCallback((action: RowAction, id: string) => {
    const position = latest.current.rows?.find((row) => row.id === id)
    if (position) latest.current.onAction(action, position)
  }, [])

  const columns = React.useMemo<ColumnDef<BookPosition, unknown>[]>(() => {
    const name: ColumnDef<BookPosition, unknown> = {
      id: "name",
      accessorKey: "name",
      header: ({ column }) => <ColumnHeader column={column} title={funds ? "Fund" : "Name"} />,
      cell: ({ row }) => {
        const holding = row.original.holding
        return (
          <NameCell
            name={row.original.name}
            symbol={row.original.symbol}
            country={"country" in holding ? holding.country : undefined}
            alert={"alert" in holding ? holding.alert : undefined}
            funds={funds}
          />
        )
      },
      meta: { label: funds ? "Fund" : "Name", csv: (row) => `${row.name} (${row.symbol})` },
      enableHiding: false,
    }
    const money = (id: string, title: string, get: (row: BookPosition) => number, options: { live?: boolean; price?: boolean } = {}): ColumnDef<BookPosition, unknown> => ({
      id,
      accessorFn: get,
      header: ({ column }) => <ColumnHeader column={column} title={title} />,
      cell: ({ row }) => {
        const figure = <Money value={get(row.original)} precision={options.price ? "auto" : undefined} />
        return options.live && live ? <LiveFlash id={row.original.id}>{figure}</LiveFlash> : figure
      },
      meta: { label: title, align: "right", csv: get },
    })
    const purchased: ColumnDef<BookPosition, unknown> = {
      id: "purchased",
      accessorKey: "purchasedOn",
      header: ({ column }) => <ColumnHeader column={column} title="Purchase date" />,
      cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(row.original.purchasedOn, "medium")}</span>,
      meta: { label: "Purchase date" },
    }
    const quantity: ColumnDef<BookPosition, unknown> = {
      id: "quantity",
      accessorKey: "quantity",
      header: ({ column }) => <ColumnHeader column={column} title={crypto ? "Quantity" : "Qty"} />,
      cell: ({ row }) => <span className="tabular-nums">{formatQuantity(row.original.quantity)}</span>,
      meta: { label: "Quantity", align: "right" },
    }
    const weight: ColumnDef<BookPosition, unknown> = {
      id: "weight",
      accessorKey: "weight",
      header: ({ column }) => <ColumnHeader column={column} title="Weight" />,
      cell: ({ row }) => <Weight share={row.original.weight} />,
      meta: { label: "Weight", align: "right", csv: (row) => Number(row.weight.toFixed(2)) },
    }
    const day: ColumnDef<BookPosition, unknown> = {
      id: "day",
      accessorKey: "dayShare",
      header: ({ column }) => <ColumnHeader column={column} title={crypto ? "24h return" : funds ? "1D change" : "1D return"} />,
      cell: ({ row }) => <Delta value={row.original.dayShare} intent={intentOf("pnl")} decimals={2} />,
      meta: { label: crypto ? "24h return" : "1D return", align: "right", csv: (row) => Number(row.dayShare.toFixed(2)) },
    }
    const total: ColumnDef<BookPosition, unknown> = {
      id: "total",
      accessorKey: "pnl",
      header: ({ column }) => <ColumnHeader column={column} title="Total return" />,
      cell: ({ row }) => <TotalReturn position={row.original} />,
      meta: { label: "Total return", align: "right", csv: (row) => row.pnl },
    }
    const sip: ColumnDef<BookPosition, unknown> = {
      id: "sip",
      accessorFn: (row) => ("sip" in row.holding && row.holding.sip ? row.holding.sip.amount : 0),
      header: ({ column }) => <ColumnHeader column={column} title="Recurring" />,
      cell: ({ row }) => {
        const plan = "sip" in row.original.holding ? row.original.holding.sip : null
        if (!plan) return <span className="text-muted-foreground">—</span>
        return (
          <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-caption whitespace-nowrap", plan.paused ? "border text-muted-foreground" : "bg-primary-soft text-primary-soft-foreground")}>
            <Money value={plan.amount} showCents={false} />/mo{plan.paused && " · paused"}
          </span>
        )
      },
      meta: { label: "Recurring", align: "right" },
    }
    const actions: ColumnDef<BookPosition, unknown> = {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <ActionsCell target={row.original} funds={funds} onAction={actOn} />,
      enableSorting: false,
      enableHiding: false,
      meta: { className: "w-12 text-right" },
    }
    if (funds) {
      return [
        name,
        money("invested", "Invested", (row) => row.invested),
        sip,
        day,
        money("avg", "Avg. NAV", (row) => row.avgPrice, { price: true }),
        money("nav", "Current NAV", (row) => row.price, { price: true }),
        weight,
        money("value", "Current value", (row) => row.value),
        total,
        actions,
      ]
    }
    return [
      name,
      money("avg", crypto ? "Avg. price" : "Avg. buy price", (row) => row.avgPrice, { price: true }),
      quantity,
      money("invested", "Invested", (row) => row.invested),
      purchased,
      money("value", "Current value", (row) => row.value, { live: true }),
      weight,
      day,
      total,
      actions,
    ]
  }, [crypto, funds, live, actOn])

  const facet =
    book === "equities"
      ? { columnId: "group", title: "Sector", options: ["Technology", "Telecommunication", "ETF", "Healthcare", "Other"].map((value) => ({ value, label: value })) }
      : book === "crypto"
        ? { columnId: "group", title: "Category", options: ["Blue chip", "Alt coins", "DeFi", "Meme coins"].map((value) => ({ value, label: value })) }
        : { columnId: "group", title: "Category", options: ["Equity", "Hybrid", "Index", "International", "Debt"].map((value) => ({ value, label: value })) }
  const groupColumn = React.useMemo<ColumnDef<BookPosition, unknown>>(
    () => ({
      id: "group",
      accessorFn: (row) => ("sector" in row.holding && !("amc" in row.holding) ? row.holding.sector : "category" in row.holding ? row.holding.category : ""),
      header: ({ column }) => <ColumnHeader column={column} title={facet.title} />,
      cell: ({ row }) => {
        const holding = row.original.holding
        return <span className="whitespace-nowrap">{"amc" in holding ? holding.category : "sector" in holding ? holding.sector : holding.category}</span>
      },
      meta: { label: facet.title },
    }),
    [facet.title],
  )
  const allColumns = React.useMemo(() => [...columns.slice(0, -1), groupColumn, columns.at(-1)!], [columns, groupColumn])
  const country = (row: BookPosition) => ("country" in row.holding ? (countryNames[row.holding.country] ?? row.holding.country) : "")

  return (
    <SectionCard
      title="Holdings"
      description={`${rows?.length ?? 0} ${funds ? "funds" : crypto ? "coins" : "holdings"} · prices ${live ? "live, delayed 15 min" : "at the last NAV"}`}
      className={className}
      data-slot="holdings"
    >
      <DataTable
        title={funds ? "Fund holdings" : crypto ? "Crypto holdings" : "Equity holdings"}
        data={rows}
        loading={loading}
        error={error}
        onRetry={onRetry}
        columns={allColumns}
        getRowId={(row) => row.id}
        searchPlaceholder={funds ? "Search fund, fund house" : "Search name, symbol"}
        searchText={(row) => `${row.name} ${row.symbol} ${country(row)}`}
        facets={[facet]}
        // funds: the brief's columns fit 1440 without Current value (in the Columns menu)
        initialHidden={funds ? ["group", "value"] : ["group"]}
        initialSorting={[{ id: "value", desc: true }]}
        onRowClick={onOpen}
        highlightRowId={highlightId}
        toolbarActions={
          <Button size="sm" variant="secondary" onClick={onAdd}>
            <Plus strokeWidth={1.75} />
            {funds ? "Add new fund" : "Add investment"}
          </Button>
        }
        emptyTitle="No holdings match"
      />
    </SectionCard>
  )
}

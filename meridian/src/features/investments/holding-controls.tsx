"use client"

import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { AlertDialog } from "@/features/investments/alert-dialog"
import { HoldingSheet, type BookPosition, type HoldingAction } from "@/features/investments/holding-sheet"
import type { RowAction } from "@/features/investments/holdings-table"
import { SipSheet } from "@/features/investments/sip-sheet"
import { TradeSheet, type TradeMode } from "@/features/investments/trade-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import type { CryptoPosition, EquityPosition, FundPosition } from "@/lib/data/selectors"
import { dataActions, type HoldingBook } from "@/lib/data/store"
import { formatDate } from "@/lib/format"

const pageParsers = { sheet: parseAsStringLiteral(["new", "sip"] as const) }

type Preset = { symbol: string; name: string; price: number }

/**
 * The overlays of an Equities, Crypto or Mutual funds page and the state that opens them: the add sheet (also from
 * `?sheet=new`, the palette's "Add investment"), Buy more / Sell / Edit, the holding detail sheet, the price alert, the
 * remove confirmation and — for funds — the SIP sheet (`?sheet=sip`, "Start SIP"). One place, so the three pages behave
 * the same.
 */
export function useHoldingControls(book: HoldingBook, positions: BookPosition[] | undefined, options: { live?: boolean } = {}) {
  const { live = true } = options
  const { entityId } = useWorkspace()
  const [state, setState] = useQueryStates(pageParsers)
  const [detail, setDetail] = React.useState<string | null>(null)
  const [trade, setTrade] = React.useState<{ mode: TradeMode; position: BookPosition | null; preset?: Preset | null } | null>(null)
  const [alertFor, setAlertFor] = React.useState<BookPosition | null | undefined>(undefined)
  const [removing, setRemoving] = React.useState<BookPosition | null>(null)
  const [sipFor, setSipFor] = React.useState<FundPosition | null>(null)
  const [highlight, setHighlight] = React.useState<string | null>(null)

  const adding = state.sheet === "new"
  const sipOpen = state.sheet === "sip" || sipFor !== null
  const shownTrade = adding ? { mode: "new" as const, position: null, preset: null } : trade

  const closeTrade = () => {
    setTrade(null)
    if (adding) void setState({ sheet: null })
  }

  function onRowAction(action: RowAction | HoldingAction, position: BookPosition) {
    setDetail(null)
    if (action === "edit" || action === "buy" || action === "sell") setTrade({ mode: action, position })
    else if (action === "alert") setAlertFor(position)
    else if (action === "remove") setRemoving(position)
    else if (action === "sip") setSipFor(position as FundPosition)
    else if (action === "pause-sip") {
      const fund = position as FundPosition
      const plan = fund.holding.sip
      if (!plan) return
      const undo = dataActions.setSip(entityId, fund.id, { ...plan, paused: !plan.paused })
      toast(plan.paused ? `SIP on ${fund.name} resumed` : `SIP on ${fund.name} paused`, {
        description: plan.paused ? `Next instalment ${formatDate(plan.nextDate, "medium")}` : "No instalments until you resume it.",
        action: { label: "Undo", onClick: undo },
      })
    }
  }

  function remove() {
    if (!removing) return
    const undo = dataActions.removeHolding(entityId, book, removing.id)
    toast(`${removing.name} removed`, { description: "No money moved. Sell it to book the proceeds.", action: { label: "Undo", onClick: undo } })
    setRemoving(null)
  }

  const overlays = (
    <>
      <TradeSheet
        book={book}
        mode={shownTrade?.mode ?? "new"}
        open={Boolean(shownTrade)}
        onOpenChange={(open) => !open && closeTrade()}
        positions={positions ?? []}
        position={shownTrade?.position}
        preset={shownTrade?.preset}
        onDone={setHighlight}
      />
      <HoldingSheet book={book} id={detail} positions={positions} live={live} onOpenChange={(open) => !open && setDetail(null)} onAction={onRowAction} />
      {book !== "funds" && (
        <AlertDialog
          book={book}
          open={alertFor !== undefined}
          onOpenChange={(open) => !open && setAlertFor(undefined)}
          positions={(positions ?? []) as (EquityPosition | CryptoPosition)[]}
          position={alertFor as EquityPosition | CryptoPosition | null | undefined}
        />
      )}
      {book === "funds" && (
        <SipSheet
          open={sipOpen}
          onOpenChange={(open) => {
            if (open) return
            setSipFor(null)
            if (state.sheet === "sip") void setState({ sheet: null })
          }}
          funds={(positions ?? []) as FundPosition[]}
          fund={sipFor}
        />
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name ?? "holding"}?`}
        description="It stops being tracked here and in net worth. No money moves: to book the proceeds, sell it instead."
        confirmLabel="Remove"
        onConfirm={remove}
      />
    </>
  )

  return {
    overlays,
    highlight,
    openDetail: (position: BookPosition) => setDetail(position.id),
    openAdd: () => void setState({ sheet: "new" }),
    openSip: () => void setState({ sheet: "sip" }),
    openAlert: () => setAlertFor(null),
    buyWatched: (preset: Preset) => setTrade({ mode: "new", position: null, preset }),
    onRowAction,
  }
}

"use client"

import * as React from "react"

import { useFeedStatus, useFeedTicks, useLiveQuote, useLiveQuotes } from "@/hooks/use-live-quotes"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { fnoBook, fnoView, repricePositions, type FnoView, type Position } from "@/lib/data/selectors"
import { dataActions, type HoldingBook } from "@/lib/data/store"
import type { QuoteItem } from "@/lib/live-quotes"
import { cn } from "@/lib/utils"

/**
 * The investment pages' live layer (§12.9, fixes D19). Each section calls `useLiveBook` with the book's snapshot
 * positions and the function that builds its figures: the positions are repriced with the live quotes and the figures
 * rebuilt by the same function the data layer uses — so the KPI strip, the chart header, the lists and the table show
 * one set of numbers, and a tick re-renders those sections only.
 */

/** Quotes for a book's positions; each new price is kept in the data book too (Net worth reads it). */
function useQuoteItems(book: HoldingBook | "fno", rows: { id: string; symbol: string; price: number }[] | undefined, live: boolean) {
  const { entityId } = useWorkspace()
  return React.useMemo<QuoteItem[] | undefined>(
    () => (live ? rows?.map((row) => ({ id: row.id, symbol: row.symbol, price: row.price, onPrice: (price: number) => dataActions.setQuote(entityId, book, row.id, price) })) : undefined),
    [book, rows, live, entityId],
  )
}

/** A book's figures at live prices (`live: false` for books priced once a day: funds at NAV). */
export function useLiveBook<P extends Position, B>(book: HoldingBook, positions: P[] | undefined, derive: (positions: P[]) => B, live = true): B | undefined {
  const items = useQuoteItems(book, positions, live)
  const prices = useLiveQuotes(items)
  return React.useMemo(() => (positions ? derive(repricePositions(positions, prices)) : undefined), [positions, prices, derive])
}

/** The F&O book at live last traded prices. */
export function useLiveFno(views: FnoView[] | undefined) {
  const rows = React.useMemo(() => views?.map((view) => ({ id: view.id, symbol: view.position.contract, price: view.ltp })), [views])
  const items = useQuoteItems("fno", rows, true)
  const prices = useLiveQuotes(items)
  return React.useMemo(() => {
    if (!views) return undefined
    const day = workspaceDay(today())
    return fnoBook(views.map((view) => (prices.has(view.id) && prices.get(view.id) !== view.ltp ? fnoView(view.position, day, prices.get(view.id)) : view)))
  }, [views, prices])
}

/**
 * The header's live indicator (§12.9): "● Live · prices delayed 15 min" with a pulsing dot, "Paused" while the tab
 * is hidden. Being on screen is what keeps the quotes ticking.
 */
export function LiveIndicator({ detail = "prices delayed 15 min" }: { detail?: string }) {
  const status = useFeedStatus()
  const ticks = useFeedTicks()
  return (
    <span data-slot="live-indicator" data-state={status} data-ticks={ticks} className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden className={cn("live-pulse size-2 rounded-full", status === "paused" ? "bg-muted-foreground" : "bg-positive")} />
      <span className="font-medium text-foreground">{status === "paused" ? "Paused" : "Live"}</span>
      <span>· {detail}</span>
    </span>
  )
}

/**
 * A live figure that flashes for 600ms when its quote moves — a soft wash in the direction's colour, fading out (no
 * blink, nothing under reduced motion). Only changes after the cell mounted flash.
 */
export function LiveFlash({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) {
  const quote = useLiveQuote(id)
  const ticks = useFeedTicks()
  const [since] = React.useState(ticks)
  const moved = quote && quote.tick > since ? (quote.price >= quote.prevPrice ? "up" : "down") : null
  return (
    <span
      key={moved ? quote!.tick : "still"}
      data-flash={moved ?? undefined}
      className={cn("-mx-1 inline-block rounded-sm px-1", moved === "up" && "live-flash-up", moved === "down" && "live-flash-down", className)}
    >
      {children}
    </span>
  )
}

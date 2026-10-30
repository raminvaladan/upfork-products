"use client"

import * as React from "react"

import { dataActions } from "@/lib/data/store"
import { QuoteFeed, type FeedStatus, type Quote, type QuoteItem } from "@/lib/live-quotes"

/**
 * `useLiveQuotes` (§13): the investment pages' quotes, ticking every 3 s while a page shows them and pausing while the
 * tab is hidden (lib/live-quotes.ts). Each tick re-renders only the components that read a quote — the KPI strip, a
 * chart card, a list, a table — never the page around them. The latest quote is written back into the data book, so
 * Net worth and every later read value the holdings at the price last shown.
 *
 * Tests and screenshots freeze the quotes: `window.__meridianFreezeQuotes = true` before the page loads (Playwright's
 * addInitScript) stops the timer, and `window.__meridianQuotes.tick()` moves them one step on demand.
 */

declare global {
  interface Window {
    __meridianFreezeQuotes?: boolean
    __meridianQuotes?: QuoteFeed
  }
}

let feed: QuoteFeed | null = null

function getFeed(): QuoteFeed {
  if (feed) return feed
  const frozen = window.__meridianFreezeQuotes === true
  feed = new QuoteFeed(
    {
      now: () => Date.now(),
      hidden: () => document.visibilityState === "hidden",
      every: (ms, run) => {
        const id = window.setInterval(run, ms)
        return () => window.clearInterval(id)
      },
    },
    frozen,
  )
  const current = feed
  document.addEventListener("visibilitychange", () => current.visibilityChanged())
  // leaving the investment pages after prices moved: refresh what was computed from the old ones
  current.onIdle(() => dataActions.quotesSettled())
  if (frozen) window.__meridianQuotes = current
  return current
}

const browser = typeof window !== "undefined"
const subscribe = (listener: () => void) => getFeed().subscribe(listener)
const getVersion = () => getFeed().version
const getStatus = () => getFeed().status
const getTicks = () => getFeed().ticks

/** Re-renders on every tick and when the feed pauses or resumes; 0 on the server. */
export function useQuoteVersion() {
  return React.useSyncExternalStore(subscribe, getVersion, () => 0)
}

/** How many times the quotes have moved this session. */
export function useFeedTicks() {
  return React.useSyncExternalStore(subscribe, getTicks, () => 0)
}

/** "live", "paused" (tab hidden) or "frozen" (tests). */
export function useFeedStatus(): FeedStatus {
  return React.useSyncExternalStore(subscribe, getStatus, () => "live" as const)
}

/**
 * Registers quotes (at their snapshot price, unless the feed already has them) and returns the live price of each,
 * id → price, recomputed on every tick. Pass a memoised list: a new list registers again.
 */
export function useLiveQuotes(items: readonly QuoteItem[] | undefined): ReadonlyMap<string, number> {
  React.useEffect(() => {
    if (items?.length) getFeed().register(items)
  }, [items])
  const version = useQuoteVersion()
  return React.useMemo(() => readPrices(items, version), [items, version])
}

/** The feed's prices for these quotes as of a tick (`tick` is what makes a new tick read them again). */
function readPrices(items: readonly QuoteItem[] | undefined, tick: number) {
  const prices = new Map<string, number>()
  if (!browser || !items || tick < 0) return prices
  for (const item of items) {
    const quote = getFeed().quote(item.id)
    if (quote) prices.set(item.id, quote.price)
  }
  return prices
}

/** One quote, for a cell that flashes when it changes; undefined until the feed has it (or on the server). */
export function useLiveQuote(id: string): Quote | undefined {
  const get = React.useCallback(() => getFeed().quote(id), [id])
  return React.useSyncExternalStore(subscribe, get, () => undefined)
}

/** The feed's current price for a quote, read once (CSV exports, sheets opened from a row). */
export function livePrice(id: string, fallback: number) {
  return browser ? getFeed().price(id, fallback) : fallback
}

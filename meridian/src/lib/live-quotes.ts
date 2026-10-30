import { hashSeed, mulberry32 } from "@/lib/data/seed"

/**
 * Live quotes (§12.9, §13): a seeded random walk that moves the quotes of the investment pages every 3 seconds while
 * someone watches them, and pauses while the tab is hidden. Framework-free so it can be unit-tested with a fake clock;
 * hooks/use-live-quotes.ts connects it to React and to the data book.
 *
 * Each tick, a symbol trades with a 60% chance and moves by up to ±0.4%; the same symbol moves the same way in every
 * entity (a market quote, not a book's). A quote never leaves a ±3% band around its opening price, so a demo left open
 * all afternoon still shows a believable day.
 */

export const TICK_MS = 3000
/** The largest move in one tick, as a share (0.4%). */
export const MAX_STEP = 0.004
/** How far a quote may wander from its opening price, as a share (3%). */
export const BAND = 0.03
/** The chance that a symbol trades in a given tick. */
export const TRADE_CHANCE = 0.6

/** One tick's move for a symbol: 0 when it doesn't trade, else a share in [−MAX_STEP, +MAX_STEP]. Seeded. */
export function walkStep(symbol: string, tick: number): number {
  const next = mulberry32(hashSeed("quote", symbol, tick))
  if (next() >= TRADE_CHANCE) return 0
  return (next() * 2 - 1) * MAX_STEP
}

/** The price after a step: a step that would leave the band is reflected, and the result is clamped to it. */
export function nextPrice(anchor: number, price: number, step: number): number {
  const inBand = (value: number) => Math.abs(value / anchor - 1) <= BAND
  let next = price * (1 + step)
  if (!inBand(next)) next = price * (1 - step)
  if (!inBand(next)) next = Math.min(anchor * (1 + BAND), Math.max(anchor * (1 - BAND), next))
  return next
}

export type Quote = {
  price: number
  /** The price before the last change (the flash compares the two). */
  prevPrice: number
  /** When the price last changed (ms since the epoch); 0 until it has. */
  changedAt: number
  /** The feed tick of that change (0 until it has). */
  tick: number
}

export type QuoteItem = {
  /** The position's id (a holding, an F&O position, a watchlist symbol). */
  id: string
  /** The market symbol the walk is seeded by. */
  symbol: string
  /** The opening (snapshot) price. */
  price: number
  /** Called with each new price (the data book keeps the latest quote). */
  onPrice?: (price: number) => void
}

export type FeedStatus = "live" | "paused" | "frozen"

/** What the feed needs from its surroundings: a clock, the tab's visibility and a repeating timer. */
export type FeedEnv = {
  now: () => number
  hidden: () => boolean
  every: (ms: number, run: () => void) => () => void
}

type Entry = { symbol: string; anchor: number; quote: Quote; onPrice?: (price: number) => void }

export class QuoteFeed {
  private entries = new Map<string, Entry>()
  private listeners = new Set<() => void>()
  private idleListeners = new Set<() => void>()
  private stop: (() => void) | null = null
  private ticksSinceIdle = 0
  /** Ticks since the feed was created (the walk's seed index). */
  ticks = 0
  /** Bumped on every tick and status change; React reads it as the store's snapshot. */
  version = 0
  status: FeedStatus

  constructor(
    private env: FeedEnv,
    /** Tests and screenshots: no automatic ticks (`tick()` still works). */
    private frozen = false,
  ) {
    this.status = frozen ? "frozen" : env.hidden() ? "paused" : "live"
  }

  /** Adds quotes at their opening price; a quote already in the feed keeps its live price (and its band). */
  register(items: readonly QuoteItem[]) {
    for (const item of items) {
      const entry = this.entries.get(item.id)
      if (entry) {
        entry.onPrice = item.onPrice
        continue
      }
      this.entries.set(item.id, { symbol: item.symbol, anchor: item.price, quote: { price: item.price, prevPrice: item.price, changedAt: 0, tick: 0 }, onPrice: item.onPrice })
    }
  }

  /** The live quote, or undefined for a quote the feed doesn't have. The object changes only when its price does. */
  quote(id: string): Quote | undefined {
    return this.entries.get(id)?.quote
  }

  price(id: string, fallback: number) {
    return this.entries.get(id)?.quote.price ?? fallback
  }

  /** Moves every quote one step and tells the listeners. */
  tick() {
    this.ticks += 1
    this.ticksSinceIdle += 1
    const now = this.env.now()
    for (const entry of this.entries.values()) {
      const step = walkStep(entry.symbol, this.ticks)
      if (step === 0) continue
      const price = nextPrice(entry.anchor, entry.quote.price, step)
      entry.quote = { price, prevPrice: entry.quote.price, changedAt: now, tick: this.ticks }
      entry.onPrice?.(price)
    }
    this.version += 1
    this.emit()
  }

  /** React's useSyncExternalStore subscribe: the timer runs while anyone listens and the tab is visible. */
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    this.update()
    return () => {
      this.listeners.delete(listener)
      this.update()
    }
  }

  getVersion = () => this.version
  getStatus = () => this.status
  getTicks = () => this.ticks

  /** Called when the last listener leaves after at least one tick (the book's cached figures can refresh). */
  onIdle(listener: () => void) {
    this.idleListeners.add(listener)
    return () => void this.idleListeners.delete(listener)
  }

  /** The tab was hidden or shown again (wired to `visibilitychange` in the browser). */
  visibilityChanged() {
    this.update()
  }

  private update() {
    const status: FeedStatus = this.frozen ? "frozen" : this.env.hidden() ? "paused" : "live"
    const run = status === "live" && this.listeners.size > 0
    if (run && !this.stop) this.stop = this.env.every(TICK_MS, () => this.tick())
    if (!run && this.stop) {
      this.stop()
      this.stop = null
    }
    if (status !== this.status) {
      this.status = status
      this.version += 1
      this.emit()
    }
    if (this.listeners.size === 0 && this.ticksSinceIdle > 0) {
      this.ticksSinceIdle = 0
      this.idleListeners.forEach((listener) => listener())
    }
  }

  private emit() {
    this.listeners.forEach((listener) => listener())
  }
}

import { expect, test } from "@playwright/test"

import { addDays } from "../../src/lib/data/dates"
import {
  bondSummary,
  cryptoBook,
  cryptoPositions,
  cryptoSummary,
  equityBook,
  equityPath,
  equityPositions,
  equitySummary,
  fnoBook,
  fnoView,
  fundSummary,
  netWorth,
  periodGain,
  repricePositions,
  summarise,
} from "../../src/lib/data/selectors"
import { money, sumBy, sumMoney } from "../../src/lib/data/seed"
import { dataActions } from "../../src/lib/data/store"
import { buildEntityData, getEntityData } from "../../src/lib/data/workspace"
import { BAND, MAX_STEP, QuoteFeed, TICK_MS, TRADE_CHANCE, nextPrice, walkStep, type FeedEnv } from "../../src/lib/live-quotes"

// Phase 6 (§12.9–§12.14, §13): the live-quote walk is seeded, bounded and pauses with the tab; every investment figure
// is quantity × price, so the KPIs, the chart's last point, the table and net worth agree at any price (D19).

const REFERENCE = new Date("2026-10-28T16:00:00Z")
const holdings = buildEntityData("holdings", REFERENCE)

/** A fake clock, tab and timer: `fire()` runs the scheduled tick as the 3-second interval would. */
function fakeEnv() {
  const timers = new Set<() => void>()
  const state = { hidden: false, now: 0 }
  const env: FeedEnv = {
    now: () => state.now,
    hidden: () => state.hidden,
    every: (ms, run) => {
      expect(ms).toBe(TICK_MS)
      timers.add(run)
      return () => void timers.delete(run)
    },
  }
  return { env, state, timers, fire: () => timers.forEach((run) => run()) }
}

test("the walk is seeded: the same symbol and tick always give the same step, within ±0.4%", () => {
  const steps = Array.from({ length: 5_000 }, (_, tick) => walkStep("BSLT", tick))
  expect(steps).toEqual(Array.from({ length: 5_000 }, (_, tick) => walkStep("BSLT", tick)))
  expect(Math.max(...steps.map(Math.abs))).toBeLessThanOrEqual(MAX_STEP)
  // about 60% of ticks trade; the rest leave the price alone
  const traded = steps.filter((step) => step !== 0).length / steps.length
  expect(Math.abs(traded - TRADE_CHANCE)).toBeLessThan(0.03)
  expect(walkStep("BSLT", 7)).not.toBe(walkStep("PRSM", 7))
})

test("the walk is bounded: a quote never leaves ±3% of its opening price, however long it runs", () => {
  for (const symbol of ["PYLP", "PUPC", "CORE50 25200 CE", "GOLD FUT"]) {
    const anchor = symbol === "PUPC" ? 0.0000182 : 141.2
    let price = anchor
    let widestStep = 0
    let widestDrift = 0
    for (let tick = 1; tick <= 20_000; tick++) {
      const next = nextPrice(anchor, price, walkStep(symbol, tick))
      widestStep = Math.max(widestStep, Math.abs(next / price - 1))
      price = next
      widestDrift = Math.max(widestDrift, Math.abs(price / anchor - 1))
    }
    expect(widestStep).toBeLessThanOrEqual(MAX_STEP + 1e-12)
    expect(widestDrift).toBeLessThanOrEqual(BAND + 1e-12)
    // and it does use the band rather than sitting still
    expect(widestDrift).toBeGreaterThan(BAND / 2)
  }
})

test("the feed ticks only while someone watches and the tab is visible, and pauses while it is hidden", () => {
  const { env, state, timers, fire } = fakeEnv()
  const feed = new QuoteFeed(env)
  const seen: number[] = []
  feed.register([{ id: "eq-1", symbol: "PYLP", price: 68.4, onPrice: (price) => seen.push(price) }])
  expect(timers.size).toBe(0) // nobody listens yet
  let idle = 0
  feed.onIdle(() => (idle += 1))
  const unsubscribe = feed.subscribe(() => undefined)
  expect([timers.size, feed.status]).toEqual([1, "live"])
  for (let tick = 0; tick < 10; tick++) {
    state.now += TICK_MS
    fire()
  }
  expect(feed.ticks).toBe(10)
  const quote = feed.quote("eq-1")!
  expect(quote.changedAt).toBeGreaterThan(0)
  expect(seen.at(-1)).toBe(quote.price) // the book is told every new price

  // hidden: the timer stops and the status says so; visible again: it resumes
  state.hidden = true
  feed.visibilityChanged()
  expect([timers.size, feed.status]).toEqual([0, "paused"])
  fire()
  expect(feed.ticks).toBe(10)
  state.hidden = false
  feed.visibilityChanged()
  expect([timers.size, feed.status]).toEqual([1, "live"])

  // the last listener leaves after prices moved: the timer stops and the cached figures refresh once
  unsubscribe()
  expect([timers.size, idle]).toEqual([0, 1])
})

test("a frozen feed never ticks by itself; tick() still moves it (tests and screenshots)", () => {
  const { env, timers } = fakeEnv()
  const feed = new QuoteFeed(env, true)
  feed.register([{ id: "cr-1", symbol: "BSLT", price: 68_240 }])
  feed.subscribe(() => undefined)
  expect([timers.size, feed.status]).toEqual([0, "frozen"])
  let moved = 0
  for (let tick = 0; tick < 20 && !moved; tick++) {
    feed.tick()
    if (feed.quote("cr-1")!.price !== 68_240) moved = feed.ticks
  }
  expect(moved).toBeGreaterThan(0)
})

test("a quote registered again keeps its live price; the same symbol moves by the same share in every entity", () => {
  const { env } = fakeEnv()
  const feed = new QuoteFeed(env, true)
  feed.register([
    { id: "eq-holdings-pylp", symbol: "PYLP", price: 68.4 },
    { id: "eq-europe-pylp", symbol: "PYLP", price: 68.1 },
  ])
  for (let tick = 0; tick < 25; tick++) feed.tick()
  const live = feed.quote("eq-holdings-pylp")!.price
  feed.register([{ id: "eq-holdings-pylp", symbol: "PYLP", price: 68.4 }])
  expect(feed.quote("eq-holdings-pylp")!.price).toBe(live)
  expect(feed.quote("eq-europe-pylp")!.price / 68.1).toBeCloseTo(live / 68.4, 10)
})

test("D19: the KPIs are the positions' sums at any price, and the chart ends on them", () => {
  const base = equitySummary(holdings)
  // the brief's Holdings figures on the reference day
  expect(Math.abs(base.invested - 106_650)).toBeLessThan(5)
  expect(Math.abs(base.value - 119_610)).toBeLessThan(5)
  expect(Math.abs(base.dayPnl + 1_090)).toBeLessThan(5)
  // reprice every position 1–3% up or down: the figures still add up
  const prices = new Map(base.positions.map((item, index) => [item.id, item.price * (1 + ((index % 5) - 2) / 100)]))
  const live = equityBook(repricePositions(equityPositions(holdings), prices))
  expect(live.value).toBe(sumMoney(live.positions.map((item) => money(item.quantity * prices.get(item.id)!))))
  expect(live.invested).toBe(base.invested)
  expect(live.dayPnl).toBe(sumMoney(live.positions.map((item) => money(item.quantity * (item.price - item.prevPrice)))))
  expect(live.pnl).toBe(money(live.value - live.invested))
  // (sumBy works in cents, so the weights are added as plain numbers)
  expect(Math.abs(live.positions.reduce((sum, item) => sum + item.weight, 0) - 100)).toBeLessThan(1e-6)
  expect(sumMoney(live.sectors.map((entry) => entry.value))).toBe(live.value)
  expect(sumMoney(live.geography.map((entry) => entry.value))).toBe(live.value)
  // the performance path ends on the snapshot's value and invested amount
  const path = equityPath(holdings)
  expect(path.value.at(-1)).toBe(base.value)
  expect(path.invested.at(-1)).toBe(base.invested)
  // yesterday's point is yesterday's close: the last step of the chart is the day's P&L
  expect(money(path.value.at(-1)! - path.value.at(-2)!)).toBeCloseTo(base.dayPnl, 0)
  // no change in price and no money in: no gain
  expect(periodGain(path, { from: holdings.today, to: holdings.today }, { value: path.value.at(-1)!, invested: path.invested.at(-1)! })!.amount).toBeCloseTo(base.dayPnl, 0)
})

test("crypto and funds: book totals, sub-cent precision (D18) and the funds' XIRR from their buys", () => {
  const crypto = cryptoSummary(holdings)
  const live = cryptoBook(repricePositions(cryptoPositions(holdings), new Map([[crypto.positions[0].id, crypto.positions[0].price * 1.02]])))
  expect(live.value).toBe(sumMoney(live.positions.map((item) => item.value)))
  expect(live.value).toBeGreaterThan(crypto.value)
  expect(holdings.crypto.find((coin) => coin.symbol === "PUPC")!.avgPrice).toBe(0.0000121)
  const funds = fundSummary(holdings)
  expect(summarise(funds.positions)).toMatchObject({ invested: funds.invested, value: funds.value })
  expect(funds.xirr).toBeGreaterThan(0)
  expect(funds.sips.map((fund) => fund.holding.sip!.nextDate)).toEqual(funds.sips.map((fund) => fund.holding.sip!.nextDate).sort())
})

test("F&O: P&L follows the direction; the KPIs add up at live prices", () => {
  const views = holdings.fno.map((position) => fnoView(position, holdings.today))
  const long = views.find((view) => view.position.direction === "long" && view.position.instrument === "option")!
  const short = views.find((view) => view.position.direction === "short" && view.position.instrument === "option")!
  const up = (view: (typeof views)[number]) => fnoView(view.position, holdings.today, view.ltp * 1.01)
  expect(up(long).pnl).toBeGreaterThan(long.pnl)
  expect(up(short).pnl).toBeLessThan(short.pnl)
  const book = fnoBook(views.map(up))
  expect(book.pnl).toBe(sumMoney(book.positions.map((view) => view.pnl)))
  expect(book.open).toBe(17)
  expect([...book.calls, ...book.puts].every((view) => view.position.instrument === "option")).toBe(true)
  expect(book.expiring.map((view) => view.position.expiry)).toEqual(book.expiring.map((view) => view.position.expiry).sort())
})

test("bonds: ratings run AAA → AA → A → BBB → BB and add up to 100% (D22)", () => {
  const bonds = bondSummary(holdings)
  expect(bonds.ratingScale.map((entry) => entry.rating)).toEqual(["AAA", "AA", "A", "BBB", "BB"])
  expect(bonds.ratingScale.find((entry) => entry.rating === "A")!.count).toBe(0)
  expect(Math.abs(sumBy(bonds.byRating, (entry) => entry.share) - 100)).toBeLessThan(0.1)
  expect(Math.abs(sumBy(bonds.weights, (entry) => entry.share) - 100)).toBeLessThan(0.1)
  expect(sumMoney(bonds.ladder.map((rung) => rung.amount))).toBe(sumMoney(holdings.bonds.map((bond) => bond.face)))
  expect(bonds.payouts.map((payout) => payout.date)).toEqual(bonds.payouts.map((payout) => payout.date).sort())
})

test("buying and selling pays from and into an account: cash, the book and net worth move together", () => {
  const data = getEntityData("europe")
  const checking = data.accounts.find((account) => account.kind === "checking")!
  const before = { cash: checking.balance, worth: netWorth(data).value, value: equitySummary(data).value, rows: data.transactions.length }
  const target = data.equities[0]
  const price = target.price

  const buy = dataActions.trade("europe", { book: "equities", holdingId: target.id, side: "buy", quantity: 10, price, date: data.today, accountId: checking.id })
  const cost = money(10 * price)
  expect(checking.balance).toBe(sumMoney([before.cash, -cost]))
  expect(equitySummary(data).value).toBe(sumMoney([before.value, cost]))
  // bought at the market price, net worth doesn't move (cash became shares)
  expect(netWorth(data).value).toBeCloseTo(before.worth, 1)
  const row = data.transactions.at(-1)!
  expect([row.categoryId, row.holdingId, row.amount]).toEqual(["investment", target.id, -cost])
  buy.undo()
  expect([checking.balance, data.transactions.length, equitySummary(data).value]).toEqual([before.cash, before.rows, before.value])

  // a new holding, then sold to zero: it leaves the book and the money comes back
  const opened = dataActions.trade("europe", { book: "crypto", create: { book: "crypto", name: "Kestrel Coin", symbol: "KSTR", category: "Alt coins" }, side: "buy", quantity: 4, price: 12.5, date: data.today, accountId: checking.id })
  expect(data.crypto.some((coin) => coin.id === opened.id)).toBe(true)
  const sold = dataActions.trade("europe", { book: "crypto", holdingId: opened.id!, side: "sell", quantity: 4, price: 13, date: data.today, accountId: checking.id })
  expect(sold.soldOut).toBe(true)
  expect(data.crypto.some((coin) => coin.id === opened.id)).toBe(false)
  expect(checking.balance).toBe(sumMoney([before.cash, -50, 52]))
  sold.undo()
  opened.undo()
  expect(checking.balance).toBe(before.cash)

  // a bond and an F&O position pay their cost from the account too
  const bond = dataActions.addBond(
    "europe",
    { name: "Test Note 2028", issuer: "Treasury", type: "Government bond", rating: "AAA", face: 1000, invested: 990, coupon: 4, yield: 4.4, payout: "Half-yearly", maturity: addDays(data.today, 700), nextPayout: addDays(data.today, 180), purchasedOn: data.today },
    checking.id,
  )
  expect(checking.balance).toBe(sumMoney([before.cash, -990]))
  bond.undo()
  const position = data.fno[0]
  const view = fnoView(position, data.today)
  const undoSquare = dataActions.squareOff("europe", position.id, checking.id, { invested: view.invested, pnl: view.pnl })
  expect(checking.balance).toBe(sumMoney([before.cash, money(view.invested + view.pnl)]))
  undoSquare()
  expect([checking.balance, data.transactions.length]).toEqual([before.cash, before.rows])
})

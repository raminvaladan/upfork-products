import { couponsPerYear } from "@/lib/data/build/investments"
import { addDays, addMonths, diffDays, inRange, lastMonths, parts, type DayRange, type ISODay } from "@/lib/data/dates"
import { counts } from "@/lib/data/selectors/cash"
import { createRng, money, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { BondHolding, BondRating, CryptoHolding, EquityHolding, FnoPosition, FundHolding, Trade, Transaction } from "@/types/finance"

/**
 * Investment selectors (§12.9–§12.14). One position shape for every book, so KPIs, charts and tables compute the same
 * numbers (fixes D19): invested, value, P&L, day P&L and weight all come from quantity × price. Live quotes
 * (hooks/use-live-quotes.ts) reprice the same positions with `repricePositions`, and every book view is rebuilt from
 * the repriced positions by the same function the snapshot uses (`equityBook`, `cryptoBook`, `fundBook`, `fnoBook`).
 */

export type Position = {
  id: string
  name: string
  symbol: string
  quantity: number
  avgPrice: number
  price: number
  prevPrice: number
  invested: number
  value: number
  pnl: number
  pnlShare: number
  dayPnl: number
  dayShare: number
  /** Share of the book's value, filled in by `withWeights`. */
  weight: number
  purchasedOn: ISODay
}

function position(id: string, name: string, symbol: string, quantity: number, avgPrice: number, price: number, prevPrice: number, purchasedOn: ISODay): Position {
  const invested = money(quantity * avgPrice)
  const value = money(quantity * price)
  const dayPnl = money(quantity * (price - prevPrice))
  return {
    id,
    name,
    symbol,
    quantity,
    avgPrice,
    price,
    prevPrice,
    invested,
    value,
    pnl: money(value - invested),
    pnlShare: share(value - invested, invested),
    dayPnl,
    dayShare: share(price - prevPrice, prevPrice),
    weight: 0,
    purchasedOn,
  }
}

function withWeights<T extends Position>(positions: T[]): T[] {
  const total = sumBy(positions, (item) => item.value)
  return positions.map((item) => ({ ...item, weight: share(item.value, total) }))
}

/** Live prices by position id; positions missing from the map keep their snapshot price. */
export type PriceMap = ReadonlyMap<string, number>

/** The same positions at other prices (live quotes): value, P&L, day P&L and weights recomputed from quantity × price. */
export function repricePositions<T extends Position>(positions: T[], prices: PriceMap | null | undefined): T[] {
  if (!prices || prices.size === 0) return positions
  let moved = false
  const repriced = positions.map((item) => {
    const price = prices.get(item.id)
    if (price === undefined || price === item.price) return item
    moved = true
    return { ...item, ...position(item.id, item.name, item.symbol, item.quantity, item.avgPrice, price, item.prevPrice, item.purchasedOn) }
  })
  return moved ? withWeights(repriced) : positions
}

export type BookSummary = { invested: number; value: number; pnl: number; pnlShare: number; dayPnl: number; dayShare: number }

/** The KPI strip (§12.9): invested, current value, day's and overall P&L — sums of the positions, nothing typed. */
export function summarise(positions: Position[]): BookSummary {
  const invested = sumBy(positions, (item) => item.invested)
  const value = sumBy(positions, (item) => item.value)
  const dayPnl = sumBy(positions, (item) => item.dayPnl)
  return { invested, value, pnl: money(value - invested), pnlShare: share(value - invested, invested), dayPnl, dayShare: share(dayPnl, value - dayPnl) }
}

/** Best and worst positions by total return (§12.10 Top gainers / losers). */
export function movers<T extends Position>(positions: T[], count = 6) {
  const sorted = [...positions].sort((a, b) => b.pnlShare - a.pnlShare)
  return { gainers: sorted.filter((item) => item.pnlShare > 0).slice(0, count), losers: sorted.filter((item) => item.pnlShare < 0).reverse().slice(0, count) }
}

/** Value per group, largest first, "Other" last (§8.1). */
export function distribution<T extends Position>(positions: T[], groupOf: (item: T) => string) {
  const total = sumBy(positions, (item) => item.value)
  const groups = new Map<string, { value: number; count: number }>()
  for (const item of positions) {
    const key = groupOf(item)
    const entry = groups.get(key) ?? { value: 0, count: 0 }
    entry.value = money(entry.value + item.value)
    entry.count += 1
    groups.set(key, entry)
  }
  return [...groups.entries()]
    .map(([name, entry]) => ({ name, ...entry, share: share(entry.value, total) }))
    .sort((a, b) => (a.name === "Other" ? 1 : b.name === "Other" ? -1 : b.value - a.value))
}

/** A holding's buys and sells, oldest first: the opening buy unless trades were booked on it. */
export function tradesOf(holding: { quantity: number; avgPrice: number; purchasedOn: ISODay; trades?: Trade[] }): Trade[] {
  return holding.trades ?? [{ date: holding.purchasedOn, quantity: holding.quantity, price: holding.avgPrice }]
}

// ---------------------------------------------------------------------------------------------------------------

export type EquityPosition = Position & { holding: EquityHolding }

export function equityPositions(data: EntityData): EquityPosition[] {
  return withWeights(
    data.equities.map((holding) => ({
      ...position(holding.id, holding.name, holding.ticker, holding.quantity, holding.avgPrice, holding.price, holding.prevClose, holding.purchasedOn),
      holding,
    })),
  )
}

export const countryNames: Record<string, string> = { US: "United States", IN: "India", KR: "South Korea", CA: "Canada" }

/** Everything on the Equities page that follows the prices (the KPIs, movers, sectors, geography). */
export function equityBook(positions: EquityPosition[]) {
  return {
    ...summarise(positions),
    positions,
    ...movers(positions),
    sectors: distribution(positions, (item) => item.holding.sector),
    geography: distribution(positions, (item) => (countryNames[item.holding.country] ? item.holding.country : "Other")),
  }
}

/** Dividends received (§12.10): the last 12 months by payer (top 3 + Other), the TTM total and the next expected one. */
function dividendSummary(data: EntityData) {
  const all = data.transactions.filter((row) => row.categoryId === "dividends" && counts(row))
  const months = lastMonths(data.today, 12)
  const from = months[0]
  const rows = all.filter((row) => inRange(row.date, { from: addDays(data.today, -364), to: data.today }))
  const ttm = sumBy(rows, (row) => row.amount)
  const inChart = all.filter((row) => row.date >= from && row.date <= data.today)
  const byPayer = new Map<string, number>()
  for (const row of inChart) byPayer.set(row.merchant, money((byPayer.get(row.merchant) ?? 0) + row.amount))
  const top = [...byPayer.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name)
  const payers = [...top.map((name) => ({ key: name, name })), ...(byPayer.size > top.length ? [{ key: "other", name: "Other" }] : [])]
  const keyOf = (row: Transaction) => (top.includes(row.merchant) ? row.merchant : "other")
  const chart = months.map((month) => {
    const point: Record<string, number | string> = { key: month.slice(0, 7), label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`)) }
    for (const payer of payers) point[payer.key] = 0
    for (const row of inChart.filter((candidate) => candidate.date.slice(0, 7) === month.slice(0, 7))) point[keyOf(row)] = money(Number(point[keyOf(row)]) + row.amount)
    return point
  })
  // the next one per payer: its last payment plus its usual gap
  const next = [...new Set(all.map((row) => row.holdingId).filter(Boolean))]
    .map((holdingId) => {
      const paid = all.filter((row) => row.holdingId === holdingId).sort((a, b) => a.date.localeCompare(b.date))
      if (paid.length < 2) return null
      const gaps = paid.slice(1).map((row, index) => diffDays(row.date, paid[index].date)).sort((a, b) => a - b)
      const gap = gaps[Math.floor(gaps.length / 2)]
      const last = paid.at(-1)!
      return { name: last.merchant, date: addDays(last.date, gap), amount: last.amount }
    })
    .filter((entry): entry is { name: string; date: ISODay; amount: number } => Boolean(entry) && entry!.date > data.today)
    .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  return { ttm, rows, chart, payers, next }
}

export function equitySummary(data: EntityData) {
  const positions = equityPositions(data)
  const book = equityBook(positions)
  const dividends = dividendSummary(data)
  return { ...book, dividends: { ...dividends, yield: share(dividends.ttm, book.value) } }
}

export type CryptoPosition = Position & { holding: CryptoHolding }

export function cryptoPositions(data: EntityData): CryptoPosition[] {
  return withWeights(
    data.crypto.map((holding) => ({
      ...position(holding.id, holding.name, holding.symbol, holding.quantity, holding.avgPrice, holding.price, holding.prevClose, holding.purchasedOn),
      holding,
    })),
  )
}

export function cryptoBook(positions: CryptoPosition[]) {
  const ranked = [...positions].sort((a, b) => b.value - a.value)
  return {
    ...summarise(positions),
    positions,
    ...movers(positions),
    categories: distribution(positions, (item) => item.holding.category),
    // Top four coins, the rest as Other (§12.12 coin distribution).
    coins: distribution(positions, (item) => (ranked.indexOf(item) < 4 ? item.name : "Other")),
  }
}

export const cryptoSummary = (data: EntityData) => cryptoBook(cryptoPositions(data))

export type FundPosition = Position & { holding: FundHolding }

export function fundPositions(data: EntityData): FundPosition[] {
  return withWeights(
    data.funds.map((holding) => ({
      ...position(holding.id, holding.name, holding.amc, holding.units, holding.avgNav, holding.nav, holding.prevNav, holding.purchasedOn),
      holding,
    })),
  )
}

/**
 * Annualised return of the fund book (XIRR) from each buy or redemption as a cash flow and today's value as one in,
 * solved by Newton's method.
 */
function xirr(flows: { date: ISODay; amount: number }[], today: ISODay) {
  const years = (date: ISODay) => diffDays(date, today) / 365
  let rate = 0.1
  for (let step = 0; step < 50; step++) {
    let value = 0
    let derivative = 0
    for (const flow of flows) {
      const t = years(flow.date)
      value += flow.amount * (1 + rate) ** -t
      derivative += -t * flow.amount * (1 + rate) ** (-t - 1)
    }
    if (Math.abs(derivative) < 1e-9) break
    const next = rate - value / derivative
    if (Math.abs(next - rate) < 1e-7) return next * 100
    rate = next
  }
  return rate * 100
}

export function fundBook(positions: FundPosition[]) {
  return {
    ...summarise(positions),
    positions,
    ...movers(positions),
    sectors: distribution(positions, (item) => item.holding.sector),
    categories: distribution(positions, (item) => (item.holding.category === "Debt" ? "Other" : item.holding.category)),
  }
}

export function fundSummary(data: EntityData) {
  const positions = fundPositions(data)
  const book = fundBook(positions)
  const flows = [
    ...positions.flatMap((item) => tradesOf({ quantity: item.quantity, avgPrice: item.avgPrice, purchasedOn: item.purchasedOn, trades: item.holding.trades }).map((trade) => ({ date: trade.date, amount: -trade.quantity * trade.price }))),
    { date: data.today, amount: book.value },
  ]
  const sips = positions
    .filter((item) => item.holding.sip && !item.holding.sip.paused)
    .sort((a, b) => a.holding.sip!.nextDate.localeCompare(b.holding.sip!.nextDate))
  const monthEnd = `${data.today.slice(0, 7)}-31`
  return {
    ...book,
    xirr: xirr(flows, data.today),
    sips,
    pausedSips: positions.filter((item) => item.holding.sip?.paused).length,
    sipMonthly: sumBy(sips, (item) => item.holding.sip!.amount),
    sipThisMonth: sumBy(sips.filter((item) => item.holding.sip!.nextDate <= monthEnd), (item) => item.holding.sip!.amount),
    sipNext30: sumBy(sips.filter((item) => diffDays(item.holding.sip!.nextDate, data.today) <= 30), (item) => item.holding.sip!.amount),
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Performance: one daily path per book, built from each holding's own price path, so the portfolio line, the invested
// step line, the period gain and a holding's 1Y price chart all come from the same numbers.

export type PathHolding = { id: string; trades: Trade[]; price: number; prevPrice: number }

export type BookPath = {
  /** Every calendar day from the first purchase (at most `years` back) to today. */
  dates: ISODay[]
  /** Σ quantity held × that day's close; today's point is the snapshot value (live quotes replace it on screen). */
  value: number[]
  /** Money put in so far at average cost (buys add their cost, sells take out the cost of what they sold). */
  invested: number[]
  /** Each holding's closes on `dates` (NaN before it was bought). */
  prices: Record<string, number[]>
}

/**
 * A seeded daily path per holding — a Brownian bridge in log price from its first buy to yesterday's close, then
 * today's price — so every holding starts at what it was bought for and ends where its quote is.
 */
export function bookPath(seed: string, holdings: PathHolding[], today: ISODay, volatility: number, years = 5): BookPath {
  const floor = addDays(today, -Math.round(years * 365))
  const firstTrade = (holding: PathHolding) => (holding.trades[0]?.date ?? today) < floor ? floor : (holding.trades[0]?.date ?? today)
  const start = holdings.reduce((soonest, holding) => (firstTrade(holding) < soonest ? firstTrade(holding) : soonest), today)
  const length = diffDays(today, start) + 1
  const dates = Array.from({ length }, (_, index) => addDays(start, index))
  const value = new Array<number>(length).fill(0)
  const invested = new Array<number>(length).fill(0)
  const prices: Record<string, number[]> = {}

  for (const holding of holdings) {
    const closes = new Array<number>(length).fill(Number.NaN)
    const first = diffDays(firstTrade(holding), start)
    const last = length - 2 // yesterday
    closes[length - 1] = holding.price
    if (first <= last) {
      const rng = createRng("path", seed, holding.id)
      const walk = [0]
      // uniform steps with the given daily standard deviation
      for (let index = first + 1; index <= last; index++) walk.push(walk.at(-1)! + (rng.next() * 2 - 1) * volatility * Math.sqrt(3))
      const from = Math.log(holding.trades[0]?.price || holding.prevPrice)
      const to = Math.log(holding.prevPrice)
      const end = walk.at(-1)!
      for (let index = first; index <= last; index++) {
        const s = last === first ? 1 : (index - first) / (last - first)
        closes[index] = Math.exp(from + s * (to - from) + walk[index - first] - s * end)
      }
    }
    prices[holding.id] = closes

    // quantity and cost day by day (average cost: a sell takes out the cost of the units it sold)
    const trades = [...holding.trades].sort((a, b) => a.date.localeCompare(b.date))
    let quantity = 0
    let cost = 0
    let next = 0
    for (let index = 0; index < length; index++) {
      while (next < trades.length && trades[next].date <= dates[index]) {
        const trade = trades[next++]
        if (trade.quantity >= 0) cost += trade.quantity * trade.price
        else cost -= quantity > 0 ? (cost / quantity) * -trade.quantity : 0
        quantity += trade.quantity
      }
      if (quantity > 0 && Number.isFinite(closes[index])) value[index] += quantity * closes[index]
      invested[index] += cost
    }
  }
  return { dates, value: value.map(money), invested: invested.map(money), prices }
}

const pathHolding = (item: Position & { holding: { trades?: Trade[] } }): PathHolding => ({
  id: item.id,
  trades: tradesOf({ quantity: item.quantity, avgPrice: item.avgPrice, purchasedOn: item.purchasedOn, trades: item.holding.trades }),
  price: item.price,
  prevPrice: item.prevPrice,
})

/** The daily paths of a book (§12.10 / §12.12 / §12.13 performance charts and the holding detail sheets). */
export function equityPath(data: EntityData) {
  return bookPath(`equities-${data.entityId}`, equityPositions(data).map(pathHolding), data.today, 0.014)
}
export function cryptoPath(data: EntityData) {
  return bookPath(`crypto-${data.entityId}`, cryptoPositions(data).map(pathHolding), data.today, 0.026)
}
export function fundPath(data: EntityData) {
  return bookPath(`funds-${data.entityId}`, fundPositions(data).map(pathHolding), data.today, 0.007)
}

/**
 * Today so far (the 1D range): a seeded path from yesterday's close to the current value. `points` steps; the last
 * one is the current value (live on screen).
 */
export function intradayPath(seed: string, from: number, to: number, points: number, volatility = 0.0012) {
  const rng = createRng("intraday", seed)
  const walk = [0]
  for (let index = 1; index < points; index++) walk.push(walk.at(-1)! + (rng.next() * 2 - 1) * volatility * Math.sqrt(3))
  const end = walk.at(-1)!
  return walk.map((step, index) => {
    const s = index / (points - 1)
    return money(from + s * (to - from) + from * (step - s * end))
  })
}

/** Two invented benchmark indices for the Equities comparison (§12.10, portfolio vs benchmarks). */
export const benchmarks = [
  { key: "ns500", name: "Northstar 500", drift: 0.00042, volatility: 0.009 },
  { key: "nstech", name: "Northstar Tech 100", drift: 0.00058, volatility: 0.013 },
] as const

/** A benchmark's daily level on `dates`, seeded and the same for every entity. */
export function benchmarkLevels(key: string, dates: ISODay[], drift: number, volatility: number) {
  const rng = createRng("benchmark", key, dates[0] ?? "")
  const levels = [1000]
  for (let index = 1; index < dates.length; index++) levels.push(levels[index - 1] * (1 + drift + (rng.next() * 2 - 1) * volatility * Math.sqrt(3)))
  return levels
}

/**
 * The gain over a period, net of money put in or taken out: (value at the end − value the day before it began) −
 * (invested at the end − invested before), over the starting value plus half the net flow (Modified Dietz). The end of
 * a period that reaches today uses `live` (the current value and invested amount). Null before the first purchase.
 */
export function periodGain(path: BookPath, range: DayRange, live: { value: number; invested: number }) {
  const last = path.dates.length - 1
  const indexOn = (day: ISODay) => Math.min(last, diffDays(day, path.dates[0]))
  const before = indexOn(addDays(range.from, -1))
  if (before < 0 || range.from > path.dates[last]) return null
  const end = range.to >= path.dates[last] ? null : indexOn(range.to)
  const endValue = end === null ? live.value : path.value[end]
  const endInvested = end === null ? live.invested : path.invested[end]
  const flow = endInvested - path.invested[before]
  const amount = money(endValue - path.value[before] - flow)
  const base = path.value[before] + flow / 2
  return { amount, percent: share(amount, base) }
}

// ---------------------------------------------------------------------------------------------------------------

export const ratingOrder: BondRating[] = ["AAA", "AA", "A", "BBB", "BB"]
export const investmentGrade = (rating: BondRating) => rating !== "BB"

export function couponAmount(bond: BondHolding) {
  const perYear = couponsPerYear[bond.payout]
  return perYear === 0 ? 0 : money((bond.face * bond.coupon) / 100 / perYear)
}

/** Coupon dates already paid since the bond was bought: back from the next payout, one period at a time. */
export function pastCoupons(bond: BondHolding, today: ISODay): ISODay[] {
  const perYear = couponsPerYear[bond.payout]
  if (perYear === 0) return []
  const dates: ISODay[] = []
  for (let date = addMonths(bond.nextPayout, -12 / perYear); date >= bond.purchasedOn; date = addMonths(date, -12 / perYear)) {
    if (date <= today) dates.push(date)
  }
  return dates.reverse()
}

export function bondSummary(data: EntityData) {
  const bonds = data.bonds
  const invested = sumBy(bonds, (bond) => bond.invested)
  const value = sumBy(bonds, (bond) => bond.value)
  const years = (bond: BondHolding) => diffDays(bond.maturity, data.today) / 365.25
  const scale = ratingOrder.map((rating) => {
    const group = bonds.filter((bond) => bond.rating === rating)
    const amount = sumBy(group, (bond) => bond.invested)
    return { rating, count: group.length, amount, share: share(amount, invested) }
  })
  const payouts = bonds
    .map((bond) => ({
      bond,
      date: bond.nextPayout,
      amount: bond.payout === "At maturity" || bond.nextPayout === bond.maturity ? bond.face + couponAmount(bond) : couponAmount(bond),
      redemption: bond.payout === "At maturity" || bond.nextPayout === bond.maturity,
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount)
  const ladder = new Map<number, { amount: number; names: string[] }>()
  for (const bond of bonds) {
    const year = parts(bond.maturity).year
    const entry = ladder.get(year) ?? { amount: 0, names: [] }
    entry.amount = money(entry.amount + bond.face)
    entry.names.push(bond.name)
    ladder.set(year, entry)
  }
  const ladderYears = [...ladder.keys()]
  const firstYear = Math.min(parts(data.today).year, ...ladderYears)
  const lastYear = Math.max(...ladderYears, firstYear)
  // the four largest by money in, the rest as Other (§12.14 investment weight)
  const ranked = [...bonds].sort((a, b) => b.invested - a.invested)
  const weights = [
    ...ranked.slice(0, 4).map((bond) => ({ key: bond.id, name: bond.name, amount: bond.invested, share: share(bond.invested, invested) })),
    ...(ranked.length > 4 ? [{ key: "other", name: "Other", amount: sumBy(ranked.slice(4), (bond) => bond.invested), share: share(sumBy(ranked.slice(4), (bond) => bond.invested), invested) }] : []),
  ]
  return {
    invested,
    value,
    pnl: money(value - invested),
    count: bonds.length,
    avgMaturity: invested ? sumBy(bonds, (bond) => bond.invested * years(bond)) / invested : 0,
    weightedYield: invested ? sumBy(bonds, (bond) => bond.invested * bond.yield) / invested : 0,
    /** Ratings held, best first (the split bar). */
    byRating: scale.filter((entry) => entry.count > 0),
    /** The whole scale AAA → BB, held or not (the legend, D22). */
    ratingScale: scale,
    investmentGradeShare: share(sumBy(bonds.filter((bond) => investmentGrade(bond.rating)), (bond) => bond.invested), invested),
    byType: distributionOf(bonds, (bond) => (["Inflation-linked", "Zero-coupon"].includes(bond.type) ? "Other" : bond.type), invested),
    weights,
    payouts,
    ladder: Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index).map((year) => ({ year, amount: ladder.get(year)?.amount ?? 0, names: ladder.get(year)?.names ?? [] })),
  }
}

/** Coupons paid into the book within a period (up to today): the Bonds page's period figure. */
export function bondIncome(data: EntityData, range: DayRange) {
  const to = range.to < data.today ? range.to : data.today
  const paid = data.bonds.flatMap((bond) => pastCoupons(bond, data.today).filter((date) => date >= range.from && date <= to).map((date) => ({ bond, date, amount: couponAmount(bond) })))
  return { amount: sumBy(paid, (entry) => entry.amount), count: paid.length, paid }
}

function distributionOf(bonds: BondHolding[], groupOf: (bond: BondHolding) => string, total: number) {
  const groups = new Map<string, number>()
  for (const bond of bonds) groups.set(groupOf(bond), money((groups.get(groupOf(bond)) ?? 0) + bond.invested))
  return [...groups.entries()]
    .map(([name, amount]) => ({ name, amount, share: share(amount, total) }))
    .sort((a, b) => (a.name === "Other" ? 1 : b.name === "Other" ? -1 : b.amount - a.amount))
}

// ---------------------------------------------------------------------------------------------------------------

export type FnoView = ReturnType<typeof fnoView>

/** One position's figures at a last traded price (the live LTP on screen, the snapshot otherwise). */
export function fnoView(position: FnoPosition, today: ISODay, ltp = position.ltp) {
  const quantity = position.lots * position.lotSize
  const sign = position.direction === "long" ? 1 : -1
  // Options cost their premium; futures tie up margin (12% of the contract value).
  const invested = money(position.instrument === "option" ? quantity * position.avgPrice : quantity * position.avgPrice * 0.12)
  const pnl = money(sign * quantity * (ltp - position.avgPrice))
  const dayPnl = money(sign * quantity * (ltp - position.prevClose))
  return { id: position.id, position, ltp, quantity, invested, pnl, pnlShare: share(pnl, invested), dayPnl, dayShare: share(sign * (ltp - position.prevClose), position.prevClose), expiresIn: diffDays(position.expiry, today) }
}

/** Everything on the F&O page that follows the prices: KPIs and the position lists. */
export function fnoBook(views: FnoView[]) {
  const byInvested = (a: FnoView, b: FnoView) => b.invested - a.invested
  const nextExpiry = views.reduce<ISODay | null>((soonest, entry) => (!soonest || entry.position.expiry < soonest ? entry.position.expiry : soonest), null)
  return {
    positions: views,
    open: views.length,
    invested: sumBy(views, (entry) => entry.invested),
    dayPnl: sumBy(views, (entry) => entry.dayPnl),
    pnl: sumBy(views, (entry) => entry.pnl),
    nextExpiry,
    calls: views.filter((entry) => entry.position.optionType === "CE").sort(byInvested),
    puts: views.filter((entry) => entry.position.optionType === "PE").sort(byInvested),
    futures: views.filter((entry) => entry.position.instrument === "future"),
    commodities: views.filter((entry) => entry.position.segment === "Commodity").sort(byInvested),
    expiring: [...views].sort((a, b) => a.position.expiry.localeCompare(b.position.expiry) || b.invested - a.invested),
  }
}

export function fnoSummary(data: EntityData) {
  return fnoBook(data.fno.map((position) => fnoView(position, data.today)))
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * A value path of `points` steps ending at `end` (watchlist sparklines): a seeded walk with a gentle drift, so the
 * same symbol always draws the same line.
 */
export function valuePath(seed: string, end: number, points: number, options: { drift?: number; volatility?: number } = {}) {
  const { drift = 0.002, volatility = 0.012 } = options
  const rng = createRng("path", seed)
  const values = [end]
  for (let index = 1; index < points; index++) {
    const step = drift + (rng.next() * 2 - 1) * volatility
    values.push(values[index - 1] / (1 + step))
  }
  return values.reverse().map((value) => (end < 1 ? value : money(value)))
}

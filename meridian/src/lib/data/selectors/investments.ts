import { couponsPerYear } from "@/lib/data/build/investments"
import { addDays, diffDays, inRange, parts, type ISODay } from "@/lib/data/dates"
import { counts } from "@/lib/data/selectors/cash"
import { createRng, money, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { BondHolding, BondRating, CryptoHolding, EquityHolding, FnoPosition, FundHolding } from "@/types/finance"

/**
 * Investment selectors (§12.9–§12.14). One position shape for every book, so KPIs, charts and tables compute the same
 * numbers (fixes D19): invested, value, P&L, day P&L and weight all come from quantity × price.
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

export type BookSummary = { invested: number; value: number; pnl: number; pnlShare: number; dayPnl: number; dayShare: number }

function summarise(positions: Position[]): BookSummary {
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

const countryNames: Record<string, string> = { US: "United States", IN: "India", KR: "South Korea", CA: "Canada" }

export function equitySummary(data: EntityData) {
  const positions = equityPositions(data)
  const dividends = data.transactions.filter((row) => row.categoryId === "dividends" && counts(row) && inRange(row.date, { from: addDays(data.today, -364), to: data.today }))
  const ttm = sumBy(dividends, (row) => row.amount)
  const summary = summarise(positions)
  return {
    ...summary,
    positions,
    ...movers(positions),
    sectors: distribution(positions, (item) => item.holding.sector),
    geography: distribution(positions, (item) => countryNames[item.holding.country] ?? "Other"),
    dividends: { ttm, yield: share(ttm, summary.value), rows: dividends },
  }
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

export function cryptoSummary(data: EntityData) {
  const positions = cryptoPositions(data)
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
 * Annualised return of the fund book (XIRR) from each holding's purchase as one cash flow out and today's value as
 * one in, solved by Newton's method.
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

export function fundSummary(data: EntityData) {
  const positions = fundPositions(data)
  const summary = summarise(positions)
  const flows = [...positions.map((item) => ({ date: item.purchasedOn, amount: -item.invested })), { date: data.today, amount: summary.value }]
  const sips = positions.filter((item) => item.holding.sip).sort((a, b) => a.holding.sip!.nextDate.localeCompare(b.holding.sip!.nextDate))
  const monthEnd = `${data.today.slice(0, 7)}-31`
  return {
    ...summary,
    xirr: xirr(flows, data.today),
    positions,
    ...movers(positions),
    sectors: distribution(positions, (item) => item.holding.sector),
    categories: distribution(positions, (item) => (item.holding.category === "Debt" ? "Other" : item.holding.category)),
    sips,
    sipThisMonth: sumBy(sips.filter((item) => item.holding.sip!.nextDate <= monthEnd), (item) => item.holding.sip!.amount),
    sipNext30: sumBy(sips.filter((item) => diffDays(item.holding.sip!.nextDate, data.today) <= 30), (item) => item.holding.sip!.amount),
  }
}

// ---------------------------------------------------------------------------------------------------------------

export const ratingOrder: BondRating[] = ["AAA", "AA", "A", "BBB", "BB"]
export const investmentGrade = (rating: BondRating) => rating !== "BB"

export function couponAmount(bond: BondHolding) {
  const perYear = couponsPerYear[bond.payout]
  return perYear === 0 ? 0 : money((bond.face * bond.coupon) / 100 / perYear)
}

export function bondSummary(data: EntityData) {
  const bonds = data.bonds
  const invested = sumBy(bonds, (bond) => bond.invested)
  const value = sumBy(bonds, (bond) => bond.value)
  const years = (bond: BondHolding) => diffDays(bond.maturity, data.today) / 365.25
  const byRating = ratingOrder
    .map((rating) => {
      const group = bonds.filter((bond) => bond.rating === rating)
      const amount = sumBy(group, (bond) => bond.invested)
      return { rating, count: group.length, amount, share: share(amount, invested) }
    })
    .filter((entry) => entry.count > 0)
  const payouts = bonds
    .map((bond) => ({
      bond,
      date: bond.nextPayout,
      amount: bond.payout === "At maturity" || bond.nextPayout === bond.maturity ? bond.face + couponAmount(bond) : couponAmount(bond),
      redemption: bond.payout === "At maturity" || bond.nextPayout === bond.maturity,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
  const ladder = new Map<number, { amount: number; names: string[] }>()
  for (const bond of bonds) {
    const year = parts(bond.maturity).year
    const entry = ladder.get(year) ?? { amount: 0, names: [] }
    entry.amount = money(entry.amount + bond.face)
    entry.names.push(bond.name)
    ladder.set(year, entry)
  }
  return {
    invested,
    value,
    count: bonds.length,
    avgMaturity: sumBy(bonds, (bond) => bond.invested * years(bond)) / invested,
    weightedYield: sumBy(bonds, (bond) => bond.invested * bond.yield) / invested,
    byRating,
    investmentGradeShare: share(sumBy(bonds.filter((bond) => investmentGrade(bond.rating)), (bond) => bond.invested), invested),
    byType: distributionOf(bonds, (bond) => (["Inflation-linked", "Zero-coupon"].includes(bond.type) ? "Other" : bond.type), invested),
    payouts,
    ladder: [...ladder.entries()].sort((a, b) => a[0] - b[0]).map(([year, entry]) => ({ year, ...entry })),
  }
}

function distributionOf(bonds: BondHolding[], groupOf: (bond: BondHolding) => string, total: number) {
  const groups = new Map<string, number>()
  for (const bond of bonds) groups.set(groupOf(bond), money((groups.get(groupOf(bond)) ?? 0) + bond.invested))
  return [...groups.entries()]
    .map(([name, amount]) => ({ name, amount, share: share(amount, total) }))
    .sort((a, b) => (a.name === "Other" ? 1 : b.name === "Other" ? -1 : b.amount - a.amount))
}

// ---------------------------------------------------------------------------------------------------------------

export function fnoView(position: FnoPosition, today: ISODay) {
  const quantity = position.lots * position.lotSize
  const sign = position.direction === "long" ? 1 : -1
  // Options cost their premium; futures tie up margin (12% of the contract value).
  const invested = money(position.instrument === "option" ? quantity * position.avgPrice : quantity * position.avgPrice * 0.12)
  const pnl = money(sign * quantity * (position.ltp - position.avgPrice))
  const dayPnl = money(sign * quantity * (position.ltp - position.prevClose))
  return { position, quantity, invested, pnl, pnlShare: share(pnl, invested), dayPnl, dayShare: share(sign * (position.ltp - position.prevClose), position.prevClose), expiresIn: diffDays(position.expiry, today) }
}

export function fnoSummary(data: EntityData) {
  const positions = data.fno.map((position) => fnoView(position, data.today))
  const nextExpiry = positions.reduce<ISODay | null>((soonest, entry) => (!soonest || entry.position.expiry < soonest ? entry.position.expiry : soonest), null)
  return {
    positions,
    open: positions.length,
    invested: sumBy(positions, (entry) => entry.invested),
    dayPnl: sumBy(positions, (entry) => entry.dayPnl),
    pnl: sumBy(positions, (entry) => entry.pnl),
    nextExpiry,
    calls: positions.filter((entry) => entry.position.optionType === "CE"),
    puts: positions.filter((entry) => entry.position.optionType === "PE"),
    futures: positions.filter((entry) => entry.position.instrument === "future"),
  }
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * A value path of `points` steps ending at `end` (for performance charts until live quotes land in phase 6): a seeded
 * walk with a gentle drift, so the same book always draws the same line.
 */
export function valuePath(seed: string, end: number, points: number, options: { drift?: number; volatility?: number } = {}) {
  const { drift = 0.002, volatility = 0.012 } = options
  const rng = createRng("path", seed)
  const values = [end]
  for (let index = 1; index < points; index++) {
    const step = drift + (rng.next() * 2 - 1) * volatility
    values.push(values[index - 1] / (1 + step))
  }
  return values.reverse().map((value) => money(value))
}

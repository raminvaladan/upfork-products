import { addDays, addMonths, diffDays, endOfMonth, lastMonths, type ISODay } from "@/lib/data/dates"
import { bondSummary, cryptoSummary, equitySummary, fundSummary } from "@/lib/data/selectors/investments"
import { loansSummary } from "@/lib/data/selectors/obligations"
import { accountsSummary, creditUtilization } from "@/lib/data/selectors/spending"
import { change, createRng, money, share, sumBy, sumMoney } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { ManualItem } from "@/types/finance"

/**
 * Net worth (§12.3) = assets − liabilities, with every part taken from its own page's records: accounts, the four
 * investment books, loans, credit cards, and anything added by hand. Assets keep the brief's five slices in fixed slot
 * order; hand-added assets join their class, or a neutral "Other assets" slice.
 */

export type AssetKey = "funds" | "bonds" | "cash" | "equities" | "crypto" | "other"
export type AssetSlice = { key: AssetKey; name: string; value: number }

export const assetClassNames: Record<AssetKey, string> = {
  funds: "Mutual funds",
  bonds: "Bonds",
  cash: "Business cash & bank",
  equities: "Equities",
  crypto: "Crypto",
  other: "Other assets",
}

const manualOf = (data: EntityData, kind: ManualItem["kind"]) => data.manual.filter((item) => item.kind === kind)

export function netWorth(data: EntityData) {
  const accounts = accountsSummary(data)
  const manualAssets = manualOf(data, "asset")
  const added = (key: AssetKey) => sumBy(manualAssets.filter((item) => item.category === key), (item) => item.amount)
  const assets: AssetSlice[] = [
    { key: "funds", name: assetClassNames.funds, value: sumMoney([fundSummary(data).value, added("funds")]) },
    { key: "bonds", name: assetClassNames.bonds, value: sumMoney([bondSummary(data).value, added("bonds")]) },
    { key: "cash", name: assetClassNames.cash, value: sumMoney([accounts.total, added("cash")]) },
    { key: "equities", name: assetClassNames.equities, value: sumMoney([equitySummary(data).value, added("equities")]) },
    { key: "crypto", name: assetClassNames.crypto, value: sumMoney([cryptoSummary(data).value, added("crypto")]) },
  ]
  if (added("other") > 0) assets.push({ key: "other", name: assetClassNames.other, value: added("other") })
  const loans = loansSummary(data)
  const cards = creditUtilization(data)
  const totalAssets = sumBy(assets, (slice) => slice.value)
  const manualLiabilities = manualOf(data, "liability")
  const liabilities = [
    ...loans.open.map((entry) => ({ id: entry.loan.id, name: entry.loan.type as string, lender: entry.loan.lender, amount: entry.outstanding, paidShare: entry.paidShare, monthly: entry.loan.emi, href: "/emis" })),
    { id: "cards", name: "Credit cards", lender: `${cards.cards.length} cards`, amount: cards.used, paidShare: share(cards.limit - cards.used, cards.limit), monthly: 0, href: "/cards" },
    ...manualLiabilities.map((item) => ({ id: item.id, name: item.name, lender: item.institution, amount: item.amount, paidShare: 0, monthly: item.monthly ?? 0, href: "/dashboard/net-worth" })),
  ]
  const totalLiabilities = sumBy(liabilities, (item) => item.amount)
  const value = money(totalAssets - totalLiabilities)
  return {
    value,
    totalAssets,
    totalLiabilities,
    liquid: accounts.liquid,
    liquidShare: share(accounts.liquid, value),
    debtToAssets: share(totalLiabilities, totalAssets),
    assets: assets.map((slice) => ({ ...slice, share: share(slice.value, totalAssets) })),
    liabilities: liabilities.sort((a, b) => b.amount - a.amount),
    monthlyDebtPayments: sumMoney([loans.monthlyEmi, ...manualLiabilities.map((item) => item.monthly ?? 0)]),
    debtFree: loans.debtFree,
    debtPaidShare: loans.paidShare,
    /** The open loan that finishes first: the next payoff milestone. */
    nextPayoff: [...loans.open].filter((entry) => entry.payoffDate).sort((a, b) => a.payoffDate!.localeCompare(b.payoffDate!))[0] ?? null,
  }
}

// ---------------------------------------------------------------------------------------------------------------
// History: one weekly path for every span, so 12W, 6M, 1Y, All and the monthly growth bars always agree.

const HISTORY_WEEKS = 105
/** The last 12 weeks climb faster than the two years before (the brief's +$81.1K in 12 weeks). */
const RECENT_WEEKS = 12

/**
 * Net worth at the end of each week for the last two years, oldest first, ending today on today's figure (a seeded
 * path back from it). Items added by hand count from today only, so they never rewrite the past.
 */
export function netWorthHistory(data: EntityData): { date: ISODay; value: number }[] {
  const { value } = netWorth(data)
  const addedToday = sumBy(manualOf(data, "asset"), (item) => item.amount) - sumBy(manualOf(data, "liability"), (item) => item.amount)
  const rng = createRng("net-worth", data.entityId)
  const values = [value - addedToday]
  for (let week = 1; week < HISTORY_WEEKS; week++) {
    const recent = week < RECENT_WEEKS
    const step = (recent ? 0.0068 : 0.0012) + (rng.next() * 2 - 1) * (recent ? 0.011 : 0.017)
    values.push(values[week - 1] / (1 + step))
  }
  values[0] = value
  return values
    .map((point, index) => ({ date: addDays(data.today, -7 * index), value: money(point) }))
    .reverse()
}

export type NetWorthSpan = "12w" | "6m" | "1y" | "all"
export type NetWorthPoint = { key: string; label: string; date: ISODay; value: number }

const shortDay = (day: ISODay) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))
const monthYear = (day: ISODay) => {
  const date = new Date(`${day}T00:00:00Z`)
  const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date)
  return `${month} ’${String(date.getUTCFullYear()).slice(2)}`
}

/** The value on a day: the last weekly point on or before it. */
function valueOn(history: { date: ISODay; value: number }[], day: ISODay) {
  for (let index = history.length - 1; index >= 0; index--) if (history[index].date <= day) return history[index].value
  return history[0].value
}

/**
 * The hero chart's points: 12W = W1 → W12 (complete, fixes D9); 6M and 1Y = weekly; All = month ends, then today.
 */
export function netWorthSeries(data: EntityData, span: NetWorthSpan): NetWorthPoint[] {
  const history = netWorthHistory(data)
  if (span === "12w") return history.slice(-12).map((point, index) => ({ key: `W${index + 1}`, label: `W${index + 1}`, ...point }))
  if (span === "6m" || span === "1y") {
    return history.slice(span === "6m" ? -26 : -52).map((point) => ({ key: point.date, label: shortDay(point.date), ...point }))
  }
  const first = history[0].date
  const months = lastMonths(data.today, 25).filter((month) => endOfMonth(month) >= first && endOfMonth(month) < data.today)
  return [
    ...months.map((month) => ({ key: month, label: monthYear(month), date: endOfMonth(month), value: valueOn(history, endOfMonth(month)) })),
    { key: data.today, label: "Today", date: data.today, value: history.at(-1)!.value },
  ]
}

/** 12 complete weeks, W1 → W12 (the kit and the unit test). */
export const netWorthWeeks = (data: EntityData) => netWorthSeries(data, "12w")

/** Change over a span: first point → today, in money and percent. */
export function netWorthChange(points: NetWorthPoint[]) {
  const first = points[0]?.value ?? 0
  const last = points.at(-1)?.value ?? 0
  return { amount: money(last - first), percent: change(last, first) }
}

/** Today vs the same day last month (the hero's delta). */
export function netWorthVsLastMonth(data: EntityData) {
  const history = netWorthHistory(data)
  const before = valueOn(history, addMonths(data.today, -1))
  const now = history.at(-1)!.value
  return { previous: before, change: change(now, before) }
}

/** Month-over-month growth in percent for the last 12 months (§12.3 diverging bars), from the same path. */
export function netWorthGrowth(data: EntityData, months = 12) {
  const history = netWorthHistory(data)
  // month ends of the last `months + 1` complete months, then today for the month in progress
  const ends = [...lastMonths(data.today, months + 1).slice(0, -1).map((month) => endOfMonth(month)), data.today]
  const values = ends.map((day) => valueOn(history, day))
  return ends.slice(1).map((day, index) => ({
    key: day.slice(0, 7),
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`)),
    value: change(values[index + 1], values[index]) ?? 0,
    /** The month in progress (to date). */
    partial: day === data.today && diffDays(endOfMonth(day), day) > 0,
  }))
}

// ---------------------------------------------------------------------------------------------------------------

export type RegisterRow = {
  id: string
  name: string
  institution: string
  category: "Bank" | "Wallet" | "Investment" | "Loan" | "Card" | "Other"
  type: "asset" | "liability"
  /** Positive; the type gives the sign. */
  amount: number
  /** ISO date-time of the last update (sync, quote or instalment). */
  updatedAt: string
  href: string
}

/**
 * §12.3 "Assets & liabilities register": every line net worth is made of — each account, each investment book, each
 * open loan, each credit card with a balance, and the hand-added items. Its totals are the page's totals.
 */
export function netWorthRegister(data: EntityData): RegisterRow[] {
  const now = data.now.toISOString()
  const books: RegisterRow[] = [
    { id: "book-funds", name: "Mutual fund portfolio", institution: `${data.funds.length} funds`, category: "Investment", type: "asset", amount: fundSummary(data).value, updatedAt: now, href: "/investments/mutual-funds" },
    { id: "book-bonds", name: "Bonds & T-Bills", institution: `${data.bonds.length} securities`, category: "Investment", type: "asset", amount: bondSummary(data).value, updatedAt: now, href: "/investments/bonds-and-treasury-bills" },
    { id: "book-equities", name: "Equity portfolio", institution: `${data.equities.length} holdings`, category: "Investment", type: "asset", amount: equitySummary(data).value, updatedAt: now, href: "/investments/equities" },
    { id: "book-crypto", name: "Crypto portfolio", institution: `${data.crypto.length} coins`, category: "Investment", type: "asset", amount: cryptoSummary(data).value, updatedAt: now, href: "/investments/crypto" },
  ]
  const accounts: RegisterRow[] = data.accounts.map((account) => ({
    id: account.id,
    name: account.name,
    institution: account.institution,
    category: account.group === "wallet" ? "Wallet" : "Bank",
    type: "asset",
    amount: account.balance,
    updatedAt: account.syncedAt,
    href: "/accounts",
  }))
  const loans: RegisterRow[] = loansSummary(data).open.map((entry) => ({
    id: entry.loan.id,
    name: entry.loan.type,
    institution: entry.loan.lender,
    category: "Loan",
    type: "liability",
    amount: entry.outstanding,
    // the last instalment paid: a month before the next one
    updatedAt: `${addMonths(entry.loan.nextDue, -1)}T09:00:00.000Z`,
    href: "/emis",
  }))
  const cards: RegisterRow[] = creditUtilization(data)
    .cards.filter((card) => card.used > 0)
    .map((card) => ({ id: card.id, name: card.label.replace(/ •••• \d+$/, ""), institution: card.label.match(/•••• \d+$/)?.[0] ?? "", category: "Card", type: "liability", amount: card.used, updatedAt: now, href: "/cards" }))
  const manual: RegisterRow[] = data.manual.map((item) => ({
    id: item.id,
    name: item.name,
    institution: item.institution,
    category: item.kind === "liability" ? (item.category === "card" ? "Card" : item.category === "loan" ? "Loan" : "Other") : item.category === "cash" ? "Bank" : item.category === "other" ? "Other" : "Investment",
    type: item.kind,
    amount: item.amount,
    updatedAt: `${item.addedOn}T12:00:00.000Z`,
    href: "/dashboard/net-worth",
  }))
  return [...books, ...accounts, ...loans, ...cards, ...manual].sort((a, b) => (a.type === b.type ? b.amount - a.amount : a.type === "asset" ? -1 : 1))
}

/** §12.3 "Top holdings": the investment books and the largest accounts, largest first (fixes D10). */
export function topHoldings(data: EntityData, count = 5) {
  return netWorthRegister(data)
    .filter((row) => row.type === "asset" && row.category !== "Other")
    .slice()
    .sort((a, b) => b.amount - a.amount)
    .slice(0, count)
}

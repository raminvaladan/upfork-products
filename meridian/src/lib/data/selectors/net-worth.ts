import { addDays, lastMonths } from "@/lib/data/dates"
import { bondSummary, cryptoSummary, equitySummary, fundSummary, valuePath } from "@/lib/data/selectors/investments"
import { loansSummary } from "@/lib/data/selectors/obligations"
import { accountsSummary, creditUtilization } from "@/lib/data/selectors/spending"
import { change, money, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"

/**
 * Net worth (§12.3) = assets − liabilities, with every part taken from its own page's records: accounts, the four
 * investment books, loans and credit cards. Assets keep the brief's five slices in fixed slot order.
 */

export type AssetSlice = { key: "funds" | "bonds" | "cash" | "equities" | "crypto"; name: string; value: number }

export function netWorth(data: EntityData) {
  const accounts = accountsSummary(data)
  const assets: AssetSlice[] = [
    { key: "funds", name: "Mutual funds", value: fundSummary(data).value },
    { key: "bonds", name: "Bonds", value: bondSummary(data).value },
    { key: "cash", name: "Business cash & bank", value: accounts.total },
    { key: "equities", name: "Equities", value: equitySummary(data).value },
    { key: "crypto", name: "Crypto", value: cryptoSummary(data).value },
  ]
  const loans = loansSummary(data)
  const cards = creditUtilization(data)
  const totalAssets = sumBy(assets, (slice) => slice.value)
  const liabilities = [
    ...loans.open.map((entry) => ({ id: entry.loan.id, name: entry.loan.type, lender: entry.loan.lender, amount: entry.outstanding, paidShare: entry.paidShare, monthly: entry.loan.emi })),
    { id: "cards", name: "Credit cards", lender: `${cards.cards.length} cards`, amount: cards.used, paidShare: share(cards.limit - cards.used, cards.limit), monthly: 0 },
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
    monthlyDebtPayments: loans.monthlyEmi,
    debtFree: loans.debtFree,
    debtPaidShare: loans.paidShare,
  }
}

/**
 * Net worth at the end of each of the last 12 weeks, W1 → W12 (complete, fixes D9): a seeded path that ends at
 * today's figure.
 */
export function netWorthWeeks(data: EntityData, weeks = 12) {
  const end = netWorth(data).value
  const values = valuePath(`net-worth-${data.entityId}`, end, weeks, { drift: 0.009, volatility: 0.012 })
  return values.map((value, index) => ({ key: `W${index + 1}`, label: `W${index + 1}`, date: addDays(data.today, -7 * (weeks - 1 - index)), value }))
}

/** Month-over-month growth in percent for the last 12 months (§12.3 diverging bars). */
export function netWorthGrowth(data: EntityData, months = 12) {
  const end = netWorth(data).value
  const values = valuePath(`net-worth-months-${data.entityId}`, end, months + 1, { drift: 0.006, volatility: 0.03 })
  return lastMonths(data.today, months).map((month, index) => ({
    key: month.slice(0, 7),
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`)),
    value: change(values[index + 1], values[index]) ?? 0,
  }))
}

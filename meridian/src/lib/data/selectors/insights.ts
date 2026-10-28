import { addDays, addMonths, diffDays, endOfMonth, inRange, lastMonths, previousRange, type DayRange } from "@/lib/data/dates"
import { formatDate } from "@/lib/format"
import { cashTotals, categoryTotals, lastMonth, monthlyBurn, thisMonth } from "@/lib/data/selectors/cash"
import { accountsSummary, teamSpendByCategory, upcomingBills } from "@/lib/data/selectors/spending"
import { change, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Insight } from "@/types/finance"

/**
 * Insight cards (§11.7, §12.1, §12.5) and the processing widgets, computed from the records so each sentence always
 * matches the page around it. Each insight carries the question its "Why?" link asks Ask Meridian.
 */

const monthName = (day: string) => new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

const percent = (value: number) => `${Math.abs(value).toFixed(1)}%`

/** Months of runway: liquid cash over the average monthly expenses of the last six months. */
export function runway(data: EntityData) {
  const burn = monthlyBurn(data)
  const liquid = accountsSummary(data).liquid
  return { months: burn > 0 ? liquid / burn : null, burn, liquid }
}

export function insights(data: EntityData): Insight[] {
  const result: Insight[] = []
  const current = thisMonth(data)
  const previous = lastMonth(data)
  const now = cashTotals(data, current)
  const before = cashTotals(data, previous)
  const expenseChange = change(now.expense, before.expense)

  if (expenseChange !== null) {
    const nowByCategory = new Map(categoryTotals(data, current, "expense").map((entry) => [entry.id, entry.amount]))
    const lead = categoryTotals(data, previous, "expense")
      .map((entry) => ({ name: entry.name, drop: entry.amount - (nowByCategory.get(entry.id) ?? 0) }))
      .sort((a, b) => (expenseChange < 0 ? b.drop - a.drop : a.drop - b.drop))[0]
    result.push({
      id: "expenses-change",
      page: "finance",
      spans: [
        { text: `Expenses ${expenseChange < 0 ? "fell" : "rose"} ` },
        { text: percent(expenseChange), strong: true },
        { text: ` vs ${monthName(previous.from)}${lead ? `, led by ${lead.name}` : ""}.` },
      ],
      prompt: `Why did expenses ${expenseChange < 0 ? "fall" : "rise"} in ${monthName(current.from)}?`,
    })
  }

  const bill = upcomingBills(data, 30).bills[0]
  if (bill) {
    const days = diffDays(bill.nextDue, data.today)
    result.push({
      id: "next-bill",
      page: "finance",
      spans: [
        { money: bill.amount, strong: true },
        { text: ` ${bill.name.toLowerCase()} is due ${days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}.` },
      ],
      prompt: "What bills are due in the next 30 days?",
    })
  }

  const { months } = runway(data)
  if (months !== null) {
    result.push({
      id: "runway",
      page: "finance",
      spans: [{ text: "Cash runway is " }, { text: `${months.toFixed(1)} months`, strong: true }, { text: " at the current burn." }],
      prompt: "Summarise my cash runway",
    })
  }

  const incomeChange = change(now.income, before.income)
  if (incomeChange !== null) {
    result.push({
      id: "income-change",
      page: "cash-flow",
      spans: [
        { text: `Income is ${incomeChange >= 0 ? "up" : "down"} ` },
        { text: percent(incomeChange), strong: true },
        { text: ` on ${monthName(previous.from)}, net ` },
        { money: now.net, strong: true },
        { text: " so far this month." },
      ],
      prompt: "Summarise my cash runway",
    })
  }

  // Team spend: the category furthest above its six-month average (month-to-date, scaled to the full month).
  const history = lastMonths(data.today, 7).slice(0, 6)
  const elapsed = diffDays(data.today, current.from) + 1
  const length = diffDays(endOfMonth(data.today), current.from) + 1
  const thisMonthSpend = teamSpendByCategory(data, current)
  const comparisons = thisMonthSpend
    .map((entry) => {
      const average = sumBy(history, (month) => teamSpendByCategory(data, { from: month, to: endOfMonth(month) }).find((item) => item.categoryId === entry.categoryId)?.amount ?? 0) / history.length
      return { ...entry, average, vsAverage: change((entry.amount / elapsed) * length, average) }
    })
    .filter((entry) => entry.vsAverage !== null)
    .sort((a, b) => b.vsAverage! - a.vsAverage!)
  const above = comparisons[0]
  if (above && above.vsAverage! > 0) {
    result.push({
      id: "category-above-average",
      page: "monthly-analytics",
      spans: [{ text: `${above.name} is on course to end ` }, { text: percent(above.vsAverage!), strong: true }, { text: " above its 6-month average." }],
      prompt: `Why is ${above.name.toLowerCase()} spending up this month?`,
    })
  }
  const top = thisMonthSpend[0]
  if (top) {
    result.push({
      id: "top-category",
      page: "monthly-analytics",
      spans: [{ text: `${top.name} leads this month at ` }, { money: top.amount, strong: true }, { text: `, ${Math.round(top.share)}% of team spend.` }],
      prompt: "Where does team spending go?",
    })
  }
  return result
}

/** §12.1 payment widgets: this month's payments per channel vs last month, processed count and volume. */
export function processingSummary(data: EntityData) {
  const current = thisMonth(data)
  const previous = previousRange(current)
  const sum = (range: DayRange, key: "card" | "bank" | "wallet" | "volume") => sumBy(data.processing.filter((day) => inRange(day.date, range)), (day) => day[key])
  const channels = (["card", "bank", "wallet"] as const).map((key) => ({ key, count: sum(current, key), previous: sum(previous, key) }))
  const total = sumBy(channels, (channel) => channel.count)
  const fourMonths: DayRange = { from: addDays(addMonths(data.today, -4), 1), to: data.today }
  const beforeThat = previousRange(fourMonths)
  const processed = (range: DayRange) => sum(range, "card") + sum(range, "bank") + sum(range, "wallet")
  return {
    channels: channels.map((channel) => ({ ...channel, share: share(channel.count, total), change: change(channel.count, channel.previous) })),
    total,
    totalChange: change(total, sumBy(channels, (channel) => channel.previous)),
    volume: sum(current, "volume"),
    volumeChange: change(sum(current, "volume"), sum(previous, "volume")),
    /** Daily volume this month, for the sparkline. */
    volumeDays: data.processing.filter((day) => inRange(day.date, current)).map((day) => ({ date: day.date, value: day.volume })),
    processed: processed(fourMonths),
    processedChange: change(processed(fourMonths), processed(beforeThat)),
    counterparties: [...data.counterparties]
      .sort((a, b) => b.count - a.count)
      .map((item) => ({ ...item, change: change(item.count, item.previousCount) })),
    since: formatDate(fourMonths.from, "medium"),
  }
}

import { addDays, addMonths, comparisonLabel, diffDays, endOfMonth, inRange, lastMonths, previousRange, type DayRange } from "@/lib/data/dates"
import { formatNumber, formatPercent } from "@/lib/format"
import { cashTotals, categoryTotals, monthlyBurn, thisMonth } from "@/lib/data/selectors/cash"
import { accountsSummary, teamSpendByCategory, upcomingBills } from "@/lib/data/selectors/spending"
import { change, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Insight, ProcessingDay } from "@/types/finance"

/**
 * Insight cards (§11.7, §12.1, §12.5) and the processing widgets, computed from the records so each sentence always
 * matches the page around it. Each insight carries the question its "Why?" link asks Ask Meridian.
 */

const monthName = (day: string) => new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

const percent = (value: number) => formatPercent(Math.abs(value))

/** Months of runway: liquid cash over the average monthly expenses of the last six months. */
export function runway(data: EntityData) {
  const burn = monthlyBurn(data)
  const liquid = accountsSummary(data).liquid
  return { months: burn > 0 ? liquid / burn : null, burn, liquid }
}

export function insights(data: EntityData): Insight[] {
  const result: Insight[] = []
  const current = thisMonth(data)
  // the same days of last month (Oct 1–28 vs Sep 1–28), so the comparison is fair from the 1st
  const previous = previousRange(current)
  const versus = comparisonLabel(current)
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
        { text: ` ${versus}${lead ? `, led by ${lead.name}` : ""}.` },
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
      spans: [{ text: "Cash runway is " }, { text: `${formatNumber(months, { decimals: 1 })} months`, strong: true }, { text: " at current spend." }],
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
        { text: ` ${versus}, net ` },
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
      spans: [{ text: `${top.name} leads this month at ` }, { money: top.amount, strong: true }, { text: `, ${formatPercent(top.share)} of team spend.` }],
      prompt: "Where does team spending go?",
    })
  }
  return result
}

/**
 * §12.1 payment widgets: payments per channel and volume over a range (this month by default) vs the same days before
 * it, and the count processed in the last 4 months. A comparison reaching back past the 300 days of processing data is
 * left out (null), not shown against zero.
 */
export function processingSummary(data: EntityData, range: DayRange = thisMonth(data)) {
  const current = range
  const previous = previousRange(current)
  const sum = (span: DayRange, key: "card" | "bank" | "wallet" | "volume") => sumBy(data.processing.filter((day) => inRange(day.date, span)), (day) => day[key])
  const covered = (span: DayRange) => (data.processing[0]?.date ?? data.today) <= span.from
  const versus = (now: number, before: number) => (covered(previous) ? change(now, before) : null)
  const channels = (["card", "bank", "wallet"] as const).map((key) => ({ key, count: sum(current, key), previous: sum(previous, key) }))
  const total = sumBy(channels, (channel) => channel.count)
  const fourMonths: DayRange = { from: addDays(addMonths(data.today, -4), 1), to: data.today }
  const beforeThat = previousRange(fourMonths)
  const processed = (span: DayRange) => sum(span, "card") + sum(span, "bank") + sum(span, "wallet")
  const days = data.processing.filter((day) => inRange(day.date, current))
  const carried = (span: DayRange) => counterpartyCounts(data, span)
  const nowCounts = carried(current)
  const beforeCounts = carried(previous)
  const busiest = days.reduce<ProcessingDay | null>((top, day) => (!top || day.card + day.bank + day.wallet > top.card + top.bank + top.wallet ? day : top), null)
  return {
    range: current,
    channels: channels.map((channel) => ({ ...channel, share: share(channel.count, total), change: versus(channel.count, channel.previous) })),
    total,
    totalChange: versus(total, sumBy(channels, (channel) => channel.previous)),
    volume: sum(current, "volume"),
    volumeChange: versus(sum(current, "volume"), sum(previous, "volume")),
    /** Average ticket: volume over payments. */
    averageTicket: total ? sum(current, "volume") / total : 0,
    /** The day with the most payments in the range. */
    busiest: busiest && { date: busiest.date, count: busiest.card + busiest.bank + busiest.wallet },
    /** Daily volume over the range, for the sparkline. */
    volumeDays: days.map((day) => ({ date: day.date, value: day.volume })),
    /** Payments per day over the range (Payment channels' day strip). */
    paymentDays: days.map((day) => ({ date: day.date, value: day.card + day.bank + day.wallet })),
    processed: processed(fourMonths),
    processedChange: covered(beforeThat) ? change(processed(fourMonths), processed(beforeThat)) : null,
    /** The payments of the range split by counterparty (they add up to `total`), most first. */
    counterparties: data.counterparties
      .map((item) => {
        const count = nowCounts.get(item.id) ?? 0
        const previousCount = beforeCounts.get(item.id) ?? 0
        return { ...item, count, previousCount, change: versus(count, previousCount) }
      })
      .sort((a, b) => b.count - a.count),
    since: fourMonths.from,
  }
}

/**
 * Payments per counterparty over a range, split from the processing days: each counterparty carries its share of one
 * channel on each day (moving by its drift), and the channel's last counterparty takes the rest, so the counts add up
 * to the channel's payments exactly.
 */
function counterpartyCounts(data: EntityData, range: DayRange) {
  const counts = new Map<string, number>()
  for (const day of data.processing) {
    if (!inRange(day.date, range)) continue
    const monthsAgo = diffDays(data.today, day.date) / 30
    for (const channel of ["card", "bank", "wallet"] as const) {
      const carriers = data.counterparties.filter((item) => item.channel === channel)
      let left = day[channel]
      carriers.forEach((item, index) => {
        const last = index === carriers.length - 1
        const taken = last ? left : Math.min(left, Math.round(day[channel] * Math.max(0, Math.min(1, item.share - item.drift * monthsAgo))))
        left -= taken
        counts.set(item.id, (counts.get(item.id) ?? 0) + taken)
      })
    }
  }
  return counts
}

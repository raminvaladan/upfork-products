import { addMonths, comparisonLabel, diffDays, endOfMonth, previousRange, startOfMonth } from "@/lib/data/dates"
import {
  cashTotals,
  categoryTotals,
  insights,
  invoicesSummary,
  loanStatus,
  netWorth,
  runway,
  teamSpendByCategory,
  thisMonth,
  upcomingBills,
} from "@/lib/data/selectors"
import { change } from "@/lib/data/seed"
import { getEntityData, type EntityData } from "@/lib/data/workspace"
import { formatDate, formatNumber, formatPercent } from "@/lib/format"
import type { Currency, EntityId } from "@/types/entity"

/**
 * Ask Meridian's answers (§10.6), mocked: each prompt has an answer computed from the selected entity's book with the
 * same selectors the pages use, so the figures always reconcile with them. Amounts are `money` spans, so privacy mode
 * hides them like any <Money>, and they are in the entity's own currency.
 */

export type AssistantSpan = { text: string; strong?: boolean } | { money: number; strong?: boolean }

/** A table cell: text, an amount, or a name with a second line (an invoice number under its client). */
export type AssistantCell = string | { money: number } | { text: string; sub: string }

export type AssistantBlock =
  | { type: "paragraph"; spans: AssistantSpan[] }
  | { type: "table"; caption: string; columns: string[]; numeric: number[]; rows: AssistantCell[][] }
  | { type: "links"; links: { label: string; href: string }[] }

export type AssistantAnswer = {
  id: string
  prompt: string
  blocks: AssistantBlock[]
  /** Shown as a suggestion chip; the others answer an InsightCard's "Why?". */
  suggested: boolean
}

const monthName = (day: string) => new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))
const pct = (value: number | null, sign = true) => (value === null ? "—" : formatPercent(value, { sign }))

function expensesAnswer(data: EntityData): AssistantAnswer {
  const current = thisMonth(data)
  // the same days of last month, like every "vs last month" on the pages
  const previous = previousRange(current)
  const versus = comparisonLabel(current).replace(/^vs /, "")
  const now = cashTotals(data, current)
  const before = cashTotals(data, previous)
  const delta = change(now.expense, before.expense) ?? 0
  const previousByCategory = new Map(categoryTotals(data, previous, "expense").map((entry) => [entry.id, entry.amount]))
  const changes = categoryTotals(data, current, "expense")
    .map((entry) => ({ entry, before: previousByCategory.get(entry.id) ?? 0 }))
    .map(({ entry, before: amount }) => ({ name: entry.name, amount: entry.amount, change: change(entry.amount, amount) }))
  const rose = changes.filter((item) => (item.change ?? 0) > 0).sort((a, b) => (b.change ?? 0) - (a.change ?? 0)).slice(0, 3)
  const fell = categoryTotals(data, previous, "expense")
    .map((entry) => ({ name: entry.name, drop: entry.amount - (changes.find((item) => item.name === entry.name)?.amount ?? 0) }))
    .sort((a, b) => b.drop - a.drop)[0]
  return {
    id: "expenses-month",
    prompt: `Why did expenses ${delta < 0 ? "fall" : "rise"} in ${monthName(current.from)}?`,
    suggested: true,
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: `${delta < 0 ? "They fell overall" : "They rose overall"}: ${monthName(current.from)}'s expenses so far are ` },
          { money: now.expense, strong: true },
          { text: ", " },
          { text: `${formatPercent(Math.abs(delta))} ${delta < 0 ? "lower" : "higher"}`, strong: true },
          { text: ` than over ${versus} (` },
          { money: before.expense },
          { text: fell && delta < 0 ? `). ${fell.name} fell the most.` : ")." },
          { text: rose.length ? (delta < 0 ? " A few categories still rose:" : " These rose the most:") : "" },
        ],
      },
      ...(rose.length
        ? [
            {
              type: "table" as const,
              caption: `Categories that rose, ${monthName(current.from)} so far ${comparisonLabel(current)}`,
              columns: ["Category", monthName(current.from), "Change"],
              numeric: [1, 2],
              rows: rose.map((item) => [item.name, { money: item.amount }, pct(item.change)]),
            },
          ]
        : []),
      {
        type: "links",
        links: [
          { label: "Open cash flow", href: "/dashboard/cash-flow" },
          { label: "View transactions", href: "/transactions" },
        ],
      },
    ],
  }
}

function runwayAnswer(data: EntityData): AssistantAnswer {
  const { months, burn, liquid } = runway(data)
  const worth = netWorth(data)
  return {
    id: "cash-runway",
    prompt: "Summarise my cash runway",
    suggested: true,
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: "At current spend you have " },
          { text: months === null ? "no burn to measure" : `${formatNumber(months, { decimals: 1 })} months`, strong: true },
          { text: ` of runway. Liquid cash is ${formatPercent(worth.liquidShare, { decimals: 0 })} of net worth, ${worth.liquidShare >= 20 ? "above" : "below"} the 20% policy minimum.` },
        ],
      },
      {
        type: "table",
        caption: "Runway inputs",
        columns: ["Measure", "Value"],
        numeric: [1],
        rows: [
          ["Liquid cash (accounts not frozen)", { money: liquid }],
          ["Average monthly expenses (6 months)", { money: burn }],
          ["Runway", months === null ? "—" : `${formatNumber(months, { decimals: 1 })} months`],
        ],
      },
      {
        type: "links",
        links: [
          { label: "Open cash flow", href: "/dashboard/cash-flow" },
          { label: "Open net worth", href: "/dashboard/net-worth" },
        ],
      },
    ],
  }
}

function loansAnswer(data: EntityData): AssistantAnswer {
  const open = data.loans.map((loan) => loanStatus(loan, data.today)).filter((entry) => entry.status !== "closed")
  const byRate = [...open].sort((a, b) => b.loan.rate - a.loan.rate)
  const [first, second] = byRate
  const cheapest = byRate.at(-1)
  return {
    id: "loan-prepayment",
    prompt: "Which loans should I prepay first?",
    suggested: true,
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: "Prepay by interest rate, highest first: the " },
          { text: first ? first.loan.type.toLowerCase() : "—", strong: true },
          { text: " then the " },
          { text: second ? second.loan.type.toLowerCase() : "—", strong: true },
          { text: `. Each extra dollar there saves the most interest; the ${cheapest?.loan.type.toLowerCase() ?? "cheapest loan"} is your cheapest debt.` },
        ],
      },
      {
        type: "table",
        caption: "Loans by interest rate",
        columns: ["Loan", "Rate", "Paid off"],
        numeric: [1, 2],
        rows: byRate.map((entry) => [{ text: entry.loan.type, sub: entry.loan.lender }, formatPercent(entry.loan.rate, { decimals: 2 }), formatPercent(entry.paidShare, { decimals: 0 })]),
      },
      { type: "links", links: [{ label: "Open the prepayment simulator", href: "/emis" }] },
    ],
  }
}

function invoicesAnswer(data: EntityData): AssistantAnswer {
  const summary = invoicesSummary(data)
  const clients = new Map(data.clients.map((client) => [client.id, client.name]))
  const risky = summary.atRisk.slice(0, 3)
  const overdue = risky.filter((view) => view.state === "overdue").length
  const total = risky.reduce((sum, view) => sum + view.balance, 0)
  return {
    id: "invoices-at-risk",
    prompt: "Show invoices at risk",
    suggested: true,
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: `${summary.overdueCount} invoices are overdue. The ${risky.length} most at risk are worth ` },
          { money: total, strong: true },
          { text: `: ${overdue} overdue the longest${risky.length > overdue ? ` and ${risky.length - overdue} due within a week` : ""}.` },
        ],
      },
      {
        type: "table",
        caption: "Invoices at risk",
        columns: ["Client", "Balance", "Due"],
        numeric: [1],
        rows: risky.map((view) => [
          { text: clients.get(view.invoice.clientId) ?? "Client", sub: `#${view.invoice.number}` },
          { money: view.balance },
          formatDate(view.invoice.dueOn, "relative", { past: "overdue", now: new Date(`${data.today}T12:00:00Z`) }),
        ]),
      },
      {
        type: "links",
        links: [
          { label: "Open invoices", href: "/invoices/list" },
          ...(risky[0] ? [{ label: `Open invoice #${risky[0].invoice.number}`, href: `/invoices/view/${risky[0].invoice.number}` }] : []),
        ],
      },
    ],
  }
}

function billsAnswer(data: EntityData): AssistantAnswer {
  const { bills, total } = upcomingBills(data, 30)
  return {
    id: "bills-30-days",
    prompt: "What bills are due in the next 30 days?",
    suggested: false,
    blocks: [
      { type: "paragraph", spans: [{ text: `${bills.length} bills come due in the next 30 days, ` }, { money: total, strong: true }, { text: " in all." }] },
      {
        type: "table",
        caption: "Bills, soonest first",
        columns: ["Bill", "Amount", "Due"],
        numeric: [1],
        rows: bills.map((bill) => [{ text: bill.name, sub: bill.payee }, { money: bill.amount }, `${formatDate(bill.nextDue, "short")} · in ${diffDays(bill.nextDue, data.today)} days`]),
      },
      { type: "links", links: [{ label: "Open cash flow", href: "/dashboard/cash-flow" }] },
    ],
  }
}

function teamSpendAnswers(data: EntityData): AssistantAnswer[] {
  const current = thisMonth(data)
  const spend = teamSpendByCategory(data, current)
  const months = [1, 2, 3, 4, 5, 6].map((back) => startOfMonth(addMonths(data.today, -back)))
  const average = (categoryId: string) =>
    months.reduce((sum, month) => sum + (teamSpendByCategory(data, { from: month, to: endOfMonth(month) }).find((entry) => entry.categoryId === categoryId)?.amount ?? 0), 0) / months.length
  const answers: AssistantAnswer[] = spend.map((entry) => ({
    id: `team-${entry.categoryId}`,
    prompt: `Why is ${entry.name.toLowerCase()} spending up this month?`,
    suggested: false,
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: `${entry.name} is at ` },
          { money: entry.amount, strong: true },
          { text: ` so far this month across ${entry.count} purchases, against a 6-month average of ` },
          { money: average(entry.categoryId) },
          { text: " a month." },
        ],
      },
      { type: "links", links: [{ label: "Open monthly analytics", href: "/money-management/monthly-analytics" }, { label: "Open budget", href: "/money-management/budget" }] },
    ],
  }))
  answers.push({
    id: "team-where",
    prompt: "Where does team spending go?",
    suggested: false,
    blocks: [
      { type: "paragraph", spans: [{ text: "Team spend this month, by category:" }] },
      {
        type: "table",
        caption: "Team spend by category",
        columns: ["Category", "Spent", "Share"],
        numeric: [1, 2],
        rows: spend.map((entry) => [entry.name, { money: entry.amount }, formatPercent(entry.share, { decimals: 0 })]),
      },
      { type: "links", links: [{ label: "Open monthly analytics", href: "/money-management/monthly-analytics" }] },
    ],
  })
  return answers
}

export type AssistantBook = { currency: Currency; answers: AssistantAnswer[] }

/** Every prepared answer for an entity: the four suggestions, then the ones behind its insight cards. */
export function buildAssistantAnswers(entityId: EntityId, now?: Date): AssistantBook {
  const data = getEntityData(entityId, now)
  const answers = [expensesAnswer(data), runwayAnswer(data), loansAnswer(data), invoicesAnswer(data), billsAnswer(data), ...teamSpendAnswers(data)]
  // Every insight's "Why?" must land on an answer: anything unmatched falls back to the closest page summary.
  for (const insight of insights(data)) {
    if (!answers.some((answer) => answer.prompt === insight.prompt)) {
      answers.push({ ...runwayAnswer(data), id: `insight-${insight.id}`, prompt: insight.prompt, suggested: false })
    }
  }
  return { currency: data.currency, answers }
}

/** What a question outside the prepared set gets in the demo. */
export const assistantFallback: AssistantBlock[] = [
  {
    type: "paragraph",
    spans: [
      {
        text: "In this demo workspace I answer from prepared snapshots of your data. Try one of the suggested questions, or connect a model to answer anything.",
      },
    ],
  },
]

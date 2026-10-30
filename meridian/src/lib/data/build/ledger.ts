import type { BuildContext } from "@/lib/data/build/context"
import { olderInvoiceNumbers } from "@/lib/data/build/invoicing"
import { premiumMonths } from "@/lib/data/build/obligations"
import { budgetCategoryIds, categoryById } from "@/lib/data/categories"
import {
  addDays,
  addMonths,
  dayInMonth,
  daysInMonth,
  diffDays,
  lastMonths,
  parts,
  type ISODay,
} from "@/lib/data/dates"
import { money, splitMoney, sumBy, toCents, type Rng } from "@/lib/data/seed"
import type {
  Account,
  Bill,
  BudgetCategoryId,
  Card,
  CategoryId,
  Client,
  EquityHolding,
  Goal,
  Invoice,
  Loan,
  PaymentMethod,
  Policy,
  Subscription,
  Transaction,
  TransactionStatus,
} from "@/types/finance"

/**
 * The ledger (§13 `transactions`): 25 months of every movement, generated from the other records so it agrees with
 * them — bills, payroll, loan instalments, premiums, subscriptions, invoice payments, dividends, goal contributions —
 * plus seeded day-to-day activity. Each month's income and expenses are steered to a target with one balancing row
 * (a consulting payment, a vendor purchase), so the totals the pages compute land on the brief's figures for
 * Holdings on 28 Oct: income $34,600 and expenses $26,180 this month, $30,838 and $28,581 in September (+12.2%,
 * −8.4%); team spend $1,023.64 this month split as §12.6 lists it, $1,016.53 last month (+0.7%).
 */

export type LedgerInputs = {
  accounts: Account[]
  cards: Card[]
  loans: Loan[]
  policies: Policy[]
  invoices: Invoice[]
  clients: Client[]
  subscriptions: Subscription[]
  bills: Bill[]
  goals: Goal[]
  equities: EquityHolding[]
}

const MONTHS = 25

/** Team spend this month by category (§12.6), at day 28 of the month. */
const teamSpendThisMonth: Record<BudgetCategoryId, number> = {
  food: 260.6,
  shopping: 238.84,
  bills: 260.29,
  entertainment: 81.94,
  transport: 109.27,
  miscellaneous: 72.7,
}

/** Team spend in the five months before this one, newest first (§12.5 spend trend). */
const teamSpendHistory = [1016.53, 941.3, 1080.75, 1012.4, 960.12]

/** The busiest day of the month (§12.5 "Highest spend day"): three weeks ago, six purchases, $151.41. */
const busiestDay: [BudgetCategoryId, string, number][] = [
  ["food", "Juniper Café", 18.4],
  ["shopping", "Paperline Supplies", 64.25],
  ["transport", "Cityride", 23.1],
  ["food", "Northside Deli", 12.85],
  ["bills", "Telvio Mobile", 26.36],
  ["miscellaneous", "Keycut & Co", 6.45],
]

const teamMerchants: Record<BudgetCategoryId, string[]> = {
  food: ["Juniper Café", "Saffron Kitchen", "Northside Deli", "Harvest Bowl", "Ostra Grill", "Copper Kettle"],
  bills: ["Telvio Mobile", "Signalpoint Data", "Parcel & Post"],
  shopping: ["Paperline Supplies", "Deskhaus", "Marketfield", "Brightwick Hardware"],
  transport: ["Metroline Transit", "Cityride", "Fuelstop", "Parkwise"],
  entertainment: ["Lanternhouse Cinema", "Gamebox Arcade", "Riverside Bowling"],
  miscellaneous: ["Petwell Supplies", "Keycut & Co", "Bloom & Stem", "Swiftwash Laundry"],
}

/** Typical size of one purchase per category (before the month is scaled to its target). */
const teamTicket: Record<BudgetCategoryId, [number, number]> = {
  food: [9, 34],
  bills: [12, 48],
  shopping: [14, 72],
  transport: [4, 26],
  entertainment: [8, 30],
  miscellaneous: [5, 24],
}

const teamWeights: Record<BudgetCategoryId, number> = {
  food: 0.255,
  shopping: 0.233,
  bills: 0.254,
  entertainment: 0.08,
  transport: 0.107,
  miscellaneous: 0.071,
}

const vendors: Record<string, string[]> = {
  holdings: ["Halvorsen Supply", "Tillbrook Components", "Northline Office", "Kettering Print"],
  europe: ["Orbisoft Systems", "Halvorsen Supply", "Kettering Print"],
  capital: ["Tillbrook Components", "Northline Office", "Halvorsen Supply"],
}

type Draft = Omit<Transaction, "id" | "entityId" | "currency" | "group">

const time = (rng: Rng, from = 8, to = 19) => {
  const minutes = rng.int(from * 60, to * 60)
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
}

export function buildLedger(ctx: BuildContext, inputs: LedgerInputs): Transaction[] {
  const { today } = ctx
  const months = lastMonths(today, MONTHS)
  const windowStart = months[0]
  const realized = (day: ISODay) => day >= windowStart && day <= today
  const acc = (key: string) => ctx.id("acc", key)
  const card = (key: string) => ctx.id("card", key)
  const drafts: Draft[] = []
  const add = (draft: Draft) => {
    if (realized(draft.date)) drafts.push(draft)
  }
  const transfer = (date: ISODay, at: string, from: string, to: string, amount: number, merchant: string, description: string, categoryId: CategoryId) => {
    add({ date, time: at, merchant, description, categoryId, amount: -amount, accountId: from, method: "Bank transfer", status: "completed" })
    add({ date, time: at, merchant, description, categoryId, amount, accountId: to, method: "Bank transfer", status: "completed" })
  }
  const monthName = (day: ISODay) => new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

  // --- Schedules from the other records ------------------------------------------------------------------------

  for (const month of months) {
    const k = MONTHS - 1 - months.indexOf(month)
    const rng = ctx.rng("bills", month)
    for (const bill of inputs.bills) {
      const date = dayInMonth(month, bill.dayOfMonth)
      if (bill.id.endsWith("payroll")) {
        const amount = ctx.amount(k <= 1 ? 6400 : k <= 8 ? 6000 : 5600)
        // Funded from the operating account the day before, then paid out of the payroll account.
        transfer(addDays(date, -1), "16:30", acc("checking"), acc("payroll"), amount, "Payroll Account", `Payroll funding · ${monthName(date)}`, "internal-transfer")
        add({ date, time: "07:00", merchant: "Team payroll", description: `${monthName(date)} payroll`, categoryId: "payroll", amount: -amount, accountId: bill.accountId, method: "Bank transfer", status: "completed", billId: bill.id })
        continue
      }
      let amount = bill.amount
      if (bill.id.endsWith("electricity") && k > 0) {
        const { month: index } = parts(month)
        const season = 1 + 0.22 * Math.cos(((index - 6) / 12) * 2 * Math.PI)
        amount = money(bill.amount * season * rng.between(0.92, 1.06))
      }
      if (bill.id.endsWith("software") && k > 2) amount = ctx.amount(56)
      add({
        date,
        time: "06:15",
        merchant: bill.payee,
        description: bill.name,
        categoryId: bill.categoryId,
        amount: -amount,
        accountId: bill.accountId,
        method: bill.autopay ? "Auto pay" : "Bank transfer",
        status: "completed",
        billId: bill.id,
      })
    }
  }

  for (const loan of inputs.loans) {
    for (let i = 1; i <= loan.paidMonths; i++) {
      const date = addMonths(loan.nextDue, -i)
      if (date < windowStart) break
      add({ date, time: "05:30", merchant: loan.lender, description: `${loan.type} instalment ${loan.paidMonths - i + 1} of ${loan.termMonths}`, categoryId: "loan-repayments", amount: -loan.emi, accountId: loan.accountId, method: loan.autopay ? "Auto pay" : "Bank transfer", status: "completed", loanId: loan.id })
    }
  }

  for (const policy of inputs.policies) {
    const step = premiumMonths[policy.frequency]
    for (let i = 1; ; i++) {
      const date = addMonths(policy.nextDue, -i * step)
      if (date < windowStart || date < policy.startedOn) break
      add({ date, time: "05:45", merchant: policy.insurer, description: `${policy.type} premium · ${policy.policyNumber}`, categoryId: "insurance", amount: -policy.premium, accountId: policy.accountId, method: policy.autopay ? "Auto pay" : "Bank transfer", status: "completed", policyId: policy.id })
    }
  }

  const clientName = new Map(inputs.clients.map((client) => [client.id, client.name]))
  for (const invoice of inputs.invoices) {
    for (const payment of invoice.payments) {
      add({ date: payment.date, time: "11:20", merchant: clientName.get(invoice.clientId) ?? "Client", description: `Client invoice #${invoice.number}`, categoryId: invoice.categoryId, amount: payment.amount, accountId: payment.method === "Wallet" ? acc("wallet-1") : acc("checking"), method: payment.method, status: "completed", invoiceId: invoice.id })
    }
  }

  // Dividends: the Halcyon ETF paid $164.90 yesterday (the notification centre's), two others pay quarterly.
  const dividendPlan: [ticker: string, daysAgo: number, amount: number][] = [
    ["HLTM", 1, 164.9], ["HLTM", 183, 98.4], ["HLTM", 366, 91.2], ["HLTM", 548, 86.5],
    ["CBSY", 20, 21.2], ["CBSY", 111, 21.2], ["CBSY", 202, 21.2], ["CBSY", 293, 21.2], ["CBSY", 384, 19.8], ["CBSY", 475, 19.8], ["CBSY", 566, 19.8], ["CBSY", 657, 19.8],
    ["QTRH", 45, 16.1], ["QTRH", 136, 16.1], ["QTRH", 227, 16.1], ["QTRH", 318, 16.2], ["QTRH", 409, 15.4], ["QTRH", 500, 15.4], ["QTRH", 591, 15.4], ["QTRH", 682, 15.4],
  ]
  for (const [ticker, daysAgo, amount] of dividendPlan) {
    const holding = inputs.equities.find((equity) => equity.ticker === ticker)
    if (!holding) continue
    add({ date: ctx.day(-daysAgo), time: "10:05", merchant: holding.name, description: `Dividend · ${ticker}`, categoryId: "dividends", amount: ctx.amount(amount), accountId: acc("checking"), method: "Bank transfer", status: "completed", holdingId: holding.id })
  }

  for (const goal of inputs.goals) {
    for (const contribution of goal.contributions) {
      transfer(contribution.date, "12:00", acc("checking"), goal.accountId, contribution.amount, goal.name, `${goal.name} contribution`, "savings-goal")
    }
  }

  // --- Team spend (budgeted categories) ------------------------------------------------------------------------

  const teamRows = buildTeamSpend(ctx, months, inputs.subscriptions)
  for (const row of teamRows) add(row)

  // --- Day-to-day business activity, steered to each month's targets ------------------------------------------

  // A cloud bill tried on the frozen card failed and was paid from the operating account the next day.
  const failedDay = ctx.day(-16)
  add({ date: failedDay, time: "03:30", merchant: "Nimbusline Cloud", description: "Cloud infrastructure · card declined", categoryId: "cloud-hosting", amount: -ctx.amount(412.8), accountId: card("0005"), method: "Card", status: "failed", note: "The card is frozen; paid again from the operating account the next day." })
  add({ date: addDays(failedDay, 1), time: "09:10", merchant: "Nimbusline Cloud", description: "Cloud infrastructure · retry", categoryId: "cloud-hosting", amount: -ctx.amount(412.8), accountId: acc("checking"), method: "Bank transfer", status: "completed" })


  const olderInvoices = olderInvoiceNumbers(ctx, 80)
  let olderIndex = 0
  const firstListedPayment = inputs.invoices.flatMap((invoice) => invoice.payments.map((payment) => payment.date)).sort()[0] ?? today
  const lastDay = parts(today).day
  const fraction = Math.min(1, lastDay / 28)

  months.forEach((month, index) => {
    const k = MONTHS - 1 - index
    const rng = ctx.rng("business", month)
    const length = daysInMonth(parts(month).year, parts(month).month)
    const maxDay = k === 0 ? lastDay : length
    const on = (day: number) => dayInMonth(month, Math.min(day, maxDay))

    // Card statements are paid from the operating account on the 20th: last month's spend on each card.
    if (k < MONTHS - 1 && maxDay >= 20) {
      const previous = addMonths(month, -1)
      for (const payee of inputs.cards.filter((candidate) => candidate.type === "credit")) {
        const spent = sumBy(
          drafts.filter((row) => row.accountId === payee.id && row.date >= previous && row.date < month && row.amount < 0 && row.status !== "failed"),
          (row) => -row.amount,
        )
        if (spent > 0) transfer(on(20), "09:00", acc("checking"), payee.id, spent, payee.nickname, `${payee.nickname} statement · •••• ${payee.last4}`, "card-payment")
      }
    }

    // income: customer subscriptions settle weekly through Quillpay
    for (const day of [7, 14, 21, 28]) {
      if (day > maxDay) continue
      add({ date: on(day), time: "06:40", merchant: "Quillpay", description: "Subscription payout", categoryId: "enterprise-subscriptions", amount: ctx.amount(rng.between(1900, 2700)), accountId: acc("wallet-1"), method: "Wallet", status: "completed" })
    }
    if (maxDay >= 15) add({ date: on(15), time: "13:10", merchant: "Ledgerline Partners", description: "Partner referral fees", categoryId: "partner-referrals", amount: ctx.amount(rng.between(280, 720)), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    if (maxDay >= 25) {
      add({ date: on(25), time: "04:00", merchant: inputs.accounts.find((a) => a.id === acc("savings"))!.institution, description: "Savings interest", categoryId: "treasury-interest", amount: ctx.amount(rng.between(430, 470)), accountId: acc("savings"), method: "Bank transfer", status: "completed" })
      add({ date: on(25), time: "04:00", merchant: inputs.accounts.find((a) => a.id === acc("reserve"))!.institution, description: "Reserve interest", categoryId: "treasury-interest", amount: ctx.amount(rng.between(220, 240)), accountId: acc("reserve"), method: "Bank transfer", status: "completed" })
    }
    if (rng.chance(0.35)) {
      add({ date: on(rng.int(3, 26)), time: time(rng), merchant: rng.pick(vendors[ctx.entityId]), description: "Supplier refund", categoryId: "refunds", amount: ctx.amount(rng.between(60, 320)), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    }
    // Client payments from before the invoice list (the list's own payments are booked above).
    if (on(28) < firstListedPayment) {
      const count = rng.int(3, 4)
      for (let i = 0; i < count; i++) {
        const older = olderInvoices[olderIndex++ % olderInvoices.length]
        add({ date: on(rng.int(2, 27)), time: "11:20", merchant: older.client, description: `Client invoice #${older.number}`, categoryId: rng.pick(["advisory-services", "implementation-fees", "consulting-projects", "enterprise-subscriptions"] as const), amount: ctx.amount(rng.between(1500, 4200)), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
      }
    }

    // expenses
    add({ date: on(2), time: "03:30", merchant: rng.pick(["Nimbusline Cloud", "Stackwise Hosting"]), description: "Cloud infrastructure", categoryId: "cloud-hosting", amount: -ctx.amount(rng.between(2350, 2950)), accountId: acc("checking"), method: "Auto pay", status: "completed" })
    if (maxDay >= 12) add({ date: on(12), time: time(rng), merchant: rng.pick(["Ashgrove Accounting", "Merriweather Legal", "Clearpath Advisors"]), description: "Professional fees", categoryId: "professional-services", amount: -ctx.amount(rng.between(1500, 2500)), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    const campaigns = rng.int(1, 2)
    for (let i = 0; i < campaigns; i++) {
      const day = rng.int(4, 24)
      if (day <= maxDay) add({ date: on(day), time: time(rng), merchant: rng.pick(["Brightside Ads", "Loudhouse Media", "Eventful Expo"]), description: "Campaign spend", categoryId: "marketing", amount: -ctx.amount(rng.between(900, 1500)), accountId: card("3355"), method: "Card", status: "completed" })
    }
    add({ date: on(1), time: "02:00", merchant: inputs.accounts.find((a) => a.id === acc("checking"))!.institution, description: "Account fees", categoryId: "taxes-fees", amount: -ctx.amount(25), accountId: acc("checking"), method: "Auto pay", status: "completed" })
    if ([0, 3, 5, 8].includes(parts(month).month) && maxDay >= 15) {
      add({ date: on(15), time: "10:00", merchant: "Revenue Office", description: "Estimated tax payment", categoryId: "taxes-fees", amount: -ctx.amount(rng.between(1900, 2300)), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    }
    const purchases = rng.int(2, 3)
    for (let i = 0; i < purchases; i++) {
      const day = rng.int(3, 22)
      if (day <= maxDay) add({ date: on(day), time: time(rng), merchant: rng.pick(vendors[ctx.entityId]), description: "Supplies order", categoryId: "vendor-purchases", amount: -ctx.amount(rng.between(450, 1100)), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    }

    // Balancing rows: one consulting payment and one vendor purchase make the month land on its targets.
    const [incomeTarget, expenseTarget] = monthTargets(k, ctx, fraction)
    const inMonth = drafts.filter((row) => row.date >= month && row.date <= on(31) && row.status !== "failed")
    const income = sumBy(inMonth.filter((row) => categoryById(row.categoryId).group === "income"), (row) => row.amount)
    const expense = -sumBy(inMonth.filter((row) => categoryById(row.categoryId).group === "expense"), (row) => row.amount)
    const client = inputs.clients[rng.int(0, inputs.clients.length - 1)]
    // Never let a balancing row turn into its opposite: early in a month the fixed bills alone pass the pro-rated
    // target, and older months' targets are only a trend. (On the reference day both rows sit far above the floor.)
    const floor = ctx.amount(rng.between(450, 1200))
    const incomeGap = Math.max(incomeTarget - income, floor)
    const expenseGap = Math.max(expenseTarget - expense, floor)
    add({ date: on(Math.min(18, maxDay)), time: "15:45", merchant: client.name, description: "Project milestone", categoryId: "consulting-projects", amount: money(incomeGap), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    add({ date: on(Math.min(19, maxDay)), time: "10:30", merchant: rng.pick(vendors[ctx.entityId]), description: "Wholesale order", categoryId: "vendor-purchases", amount: -money(expenseGap), accountId: acc("checking"), method: "Bank transfer", status: "completed" })

    // Surplus moves to the brokerage account (it funds the investments), so the operating balance stays steady.
    if (k > 0) {
      const checkingNet = sumBy(
        drafts.filter((row) => row.accountId === acc("checking") && row.date >= month && row.date <= on(31)),
        (row) => row.amount,
      )
      const sweep = Math.floor((checkingNet - ctx.amount(800)) / ctx.amount(500)) * ctx.amount(500)
      if (sweep > 0) add({ date: on(28), time: "17:00", merchant: "Brokerage account", description: "Transfer to investments", categoryId: "investment", amount: -money(sweep), accountId: acc("checking"), method: "Bank transfer", status: "completed" })
    }
  })

  // --- Statuses: flags, and today's card purchases still pending -------------------------------------------

  const sorted = [...drafts].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  const transactions: Transaction[] = sorted.map((row, index) => ({
    ...row,
    id: ctx.id("txn", String(index + 1).padStart(5, "0")),
    entityId: ctx.entityId,
    currency: ctx.currency,
    group: categoryById(row.categoryId).group,
  }))

  // The three newest card purchases haven't settled yet (the sidebar's "3 pending").
  transactions
    .filter((row) => row.group === "expense" && categoryById(row.categoryId).budget && row.accountId.startsWith("card-"))
    .slice(-3)
    .forEach((row) => (row.status = "pending" satisfies TransactionStatus))

  // Two rows somebody flagged for review.
  const flagCandidates = transactions.filter((row) => row.date >= ctx.day(-27) && row.status === "completed")
  const vendorFlag = flagCandidates.find((row) => row.categoryId === "vendor-purchases")
  if (vendorFlag) Object.assign(vendorFlag, { flagged: true, note: "Looks like a duplicate of an earlier order — checking with the supplier." })
  const travelFlag = flagCandidates.find((row) => row.categoryId === "transport")
  if (travelFlag) Object.assign(travelFlag, { flagged: true, note: "No receipt attached yet." })

  return transactions
}

/** Income and expense targets of the month `k` months ago (excluding transfers), scaled to the entity. */
function monthTargets(k: number, ctx: BuildContext, fraction: number): [number, number] {
  const s = ctx.profile.scale
  if (k === 0) return [money(34_600 * s * fraction), money(26_180 * s * fraction)]
  if (k === 1) return [money(30_838 * s), money(28_581 * s)]
  const rng = ctx.rng("targets", k)
  const income = 32_600 * (1 - 0.006 * (k - 2)) * rng.between(0.93, 1.07)
  const expense = 26_300 * (1 - 0.004 * (k - 2)) * rng.between(0.94, 1.06)
  return [money(income * s), money(expense * s)]
}

/**
 * Team spend, day by day: subscriptions on their renewal days, the month's busiest day, and one to three purchases
 * on most other days. The free purchases of each category are scaled so the category lands on its target.
 */
function buildTeamSpend(ctx: BuildContext, months: ISODay[], subscriptions: Subscription[]): Draft[] {
  const { today } = ctx
  const rows: Draft[] = []
  const lastDay = parts(today).day
  const fraction = Math.min(1, lastDay / 28)

  months.forEach((month, index) => {
    const k = months.length - 1 - index
    const rng = ctx.rng("team", month)
    const length = daysInMonth(parts(month).year, parts(month).month)
    const maxDay = k === 0 ? lastDay : length
    const fixed: Draft[] = []
    const free: Draft[] = []

    for (const subscription of subscriptions) {
      const date = dayInMonth(month, subscription.renewalDay)
      // Renewals already past this month, and every earlier month's.
      if (date > today || diffDays(subscription.nextRenewal, date) <= 0) continue
      fixed.push({ date, time: "04:20", merchant: subscription.name, description: `${subscription.name} · monthly`, categoryId: subscription.categoryId, amount: -subscription.amount, accountId: subscription.accountId, method: "Card", status: "completed", subscriptionId: subscription.id })
    }

    const busiest = k === 0 && diffDays(today, month) >= 21 ? addDays(today, -21) : null
    if (busiest) {
      busiestDay.forEach(([categoryId, merchant, amount], position) => {
        fixed.push({ date: busiest, time: `${String(9 + position * 2).padStart(2, "0")}:${String(10 + position * 7).padStart(2, "0")}`, merchant, description: categoryById(categoryId).name, categoryId, amount: -ctx.amount(amount), accountId: ctx.id("card", "4418"), method: "Card", status: "completed" })
      })
    }

    // Spend on most days; no run of more than two quiet days this month (§12.5 longest streak), and spend today.
    let quiet = 0
    for (let day = 1; day <= maxDay; day++) {
      const date = dayInMonth(month, day)
      if (date === busiest) {
        quiet = 0
        continue
      }
      const spend = date === today || quiet >= 2 || rng.chance(k === 0 ? 0.62 : 0.7)
      if (!spend) {
        quiet += 1
        continue
      }
      quiet = 0
      const count = rng.chance(0.25) ? 3 : rng.chance(0.45) ? 2 : 1
      for (let i = 0; i < count; i++) {
        const categoryId = pickWeighted(rng)
        const [low, high] = teamTicket[categoryId]
        const accountId =
          categoryId === "transport" ? ctx.id("card", "8410") : rng.chance(0.12) ? ctx.id("card", "1234") : ctx.id("card", "4418")
        const method: PaymentMethod = rng.chance(0.06) ? "Cash" : rng.chance(0.06) ? "Wallet" : "Card"
        free.push({
          date,
          time: time(rng),
          merchant: rng.pick(teamMerchants[categoryId]),
          description: categoryById(categoryId).name,
          categoryId,
          amount: -ctx.amount(rng.between(low, high)),
          accountId: method === "Wallet" ? ctx.id("acc", "wallet-2") : method === "Cash" ? ctx.id("acc", "checking") : accountId,
          method,
          status: "completed",
        })
      }
    }

    // Each category's target, then its free purchases scaled to fill what the fixed rows leave.
    const total = k === 0 ? null : k <= teamSpendHistory.length ? teamSpendHistory[k - 1] : rng.between(880, 1100)
    for (const categoryId of budgetCategoryIds) {
      const target =
        total === null
          ? ctx.amount(teamSpendThisMonth[categoryId] * fraction)
          : ctx.amount(total * teamWeights[categoryId])
      const own = free.filter((row) => row.categoryId === categoryId)
      const fixedSum = -sumBy(fixed.filter((row) => row.categoryId === categoryId), (row) => row.amount)
      const room = money(target - fixedSum)
      if (room <= 0) {
        own.forEach((row) => free.splice(free.indexOf(row), 1))
        continue
      }
      if (own.length === 0) {
        const day = dayInMonth(month, rng.int(1, maxDay))
        const row: Draft = { date: day, time: time(rng), merchant: rng.pick(teamMerchants[categoryId]), description: categoryById(categoryId).name, categoryId, amount: -room, accountId: ctx.id("card", "4418"), method: "Card", status: "completed" }
        free.push(row)
        continue
      }
      const shares = splitMoney(room, own.map((row) => -row.amount))
      own.forEach((row, position) => (row.amount = -shares[position]))
    }
    // k ≥ 1 month totals are the history's exactly: fix the rounding on the biggest purchase.
    if (total !== null) {
      const all = [...fixed, ...free]
      const gap = toCents(ctx.amount(total)) + toCents(sumBy(all, (row) => row.amount))
      if (gap !== 0 && free.length) {
        const biggest = free.reduce((a, b) => (a.amount < b.amount ? a : b))
        biggest.amount = money(biggest.amount - gap / 100)
      }
    }
    rows.push(...fixed, ...free)
  })
  return rows
}

function pickWeighted(rng: Rng): BudgetCategoryId {
  let roll = rng.next()
  for (const categoryId of budgetCategoryIds) {
    roll -= teamWeights[categoryId]
    if (roll <= 0) return categoryId
  }
  return "food"
}

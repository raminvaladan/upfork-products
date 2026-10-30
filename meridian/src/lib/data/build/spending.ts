import type { BuildContext } from "@/lib/data/build/context"
import { budgetCategoryIds } from "@/lib/data/categories"
import { addMonths, dayInMonth, lastMonths, monthKey, parts, startOfMonth, type ISODay } from "@/lib/data/dates"
import type { Bill, Budget, BudgetCategoryId, CategoryId, Goal, Subscription } from "@/types/finance"

/**
 * Budgets, subscriptions, operating bills and savings goals (§12.2, §12.5, §12.6). Bills and subscriptions are
 * schedules: the ledger books their past occurrences and the "upcoming" lists show the next one, so both agree.
 */

/** §12.6: $1,990 a month across six categories. */
const budgetLimits: Record<BudgetCategoryId, number> = {
  food: 650,
  shopping: 400,
  bills: 450,
  entertainment: 120,
  transport: 220,
  miscellaneous: 150,
}

/** Limits of the five months before this one, as a share of today's (the team's budget grew in late summer). */
const historyShares = [0.62, 0.62, 0.53, 0.75, 1]

export function buildBudgets(ctx: BuildContext): Budget[] {
  const months = lastMonths(ctx.today, 6).slice(0, -1)
  return budgetCategoryIds.map((categoryId) => {
    const limit = ctx.amount(budgetLimits[categoryId])
    return {
      entityId: ctx.entityId,
      categoryId,
      limit,
      history: months.map((month, index) => ({ month: monthKey(month), limit: ctx.amount(budgetLimits[categoryId] * historyShares[index]) })),
    }
  })
}

type SubscriptionSeed = [key: string, name: string, category: BudgetCategoryId, amount: number, renewsIn: number, business: boolean]

/** $96.45 a month across six services; the next renewal is two days away. */
const subscriptionSeeds: SubscriptionSeed[] = [
  ["vaultbox", "Vaultbox Storage", "bills", 2.99, 2, true],
  ["streamline", "Streamline Video", "entertainment", 15.49, 5, false],
  ["fitwell", "Fitwell Gym", "miscellaneous", 45, 8, false],
  ["tunebox", "Tunebox Music", "entertainment", 10.99, 13, false],
  ["chatterly", "Chatterly Pro", "entertainment", 9.99, 18, true],
  ["stashbox", "Stashbox Files", "bills", 11.99, 24, true],
]

export function buildSubscriptions(ctx: BuildContext): Subscription[] {
  return subscriptionSeeds.map(([key, name, categoryId, amount, renewsIn, businessUse]) => {
    const nextRenewal = ctx.day(renewsIn)
    return {
      id: ctx.id("sub", key),
      entityId: ctx.entityId,
      name,
      categoryId,
      amount: ctx.amount(amount),
      cadence: "Monthly",
      renewalDay: parts(nextRenewal).day,
      nextRenewal,
      accountId: ctx.id("card", "4418"),
      businessUse,
    }
  })
}

type BillSeed = [key: string, name: string, payee: string, category: CategoryId, amount: number, dayOfMonth: number, account: string, autopay: boolean]

/** §12.2 "Upcoming bills": $8,692 due in the next 30 days. */
const billSeeds: BillSeed[] = [
  ["rent", "Office rent", "Harborline Properties", "office-rent", 1850, 1, "checking", false],
  ["electricity", "Electricity", "Brightgrid Energy", "utilities", 164, 1, "checking", true],
  ["internet", "Internet & utilities", "Fibrelink", "utilities", 210, 3, "checking", true],
  ["software", "Software subscriptions", "Stackwise", "software", 68, 6, "checking", true],
  ["payroll", "Payroll", "Team payroll", "payroll", 6400, 9, "payroll", false],
]

/** The first date on `dayOfMonth` strictly after `today`. */
export function nextMonthly(today: ISODay, dayOfMonth: number): ISODay {
  const thisMonth = dayInMonth(startOfMonth(today), dayOfMonth)
  return thisMonth > today ? thisMonth : dayInMonth(addMonths(startOfMonth(today), 1), dayOfMonth)
}

export function buildBills(ctx: BuildContext): Bill[] {
  return billSeeds.map(([key, name, payee, categoryId, amount, dayOfMonth, account, autopay]) => ({
    id: ctx.id("bill", key),
    entityId: ctx.entityId,
    name,
    payee,
    categoryId,
    amount: ctx.amount(amount),
    dayOfMonth,
    nextDue: nextMonthly(ctx.today, dayOfMonth),
    accountId: ctx.id("acc", account),
    autopay,
    needsApproval: key === "payroll" ? { requestedBy: ctx.entityId === "europe" ? "Mateo Brandt" : "Ines Calloway" } : undefined,
  }))
}

/** Emergency fund: $6,800 of $10,000, $1,200 of it this month. */
const goalContributions: [daysAgo: number, amount: number][] = [
  [300, 600], [270, 500], [240, 600], [210, 900], [180, 700], [150, 800], [120, 500], [90, 600], [60, 400], [5, 1200],
]

export function buildGoals(ctx: BuildContext): Goal[] {
  return [
    {
      id: ctx.id("goal", "emergency"),
      entityId: ctx.entityId,
      name: "Emergency fund",
      target: ctx.amount(10_000),
      accountId: ctx.id("acc", "savings"),
      contributions: goalContributions.map(([daysAgo, amount]) => ({ date: ctx.day(-daysAgo), amount: ctx.amount(amount) })),
    },
  ]
}

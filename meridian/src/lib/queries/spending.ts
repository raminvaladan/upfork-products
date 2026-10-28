"use client"

import { useMutation } from "@tanstack/react-query"

import { useWorkspace } from "@/hooks/use-workspace"
import type { DayRange } from "@/lib/data/dates"
import type { ISODay } from "@/lib/data/dates"
import {
  budgetBills,
  budgetHistory,
  budgetStatus,
  dailySpend,
  goalProgress,
  monthlyAnalytics,
  recentExpenses,
  spendStreaks,
  spendTrend,
  subscriptionsSummary,
  teamSpendByCategory,
  thisMonth,
  upcomingBills,
  upcomingPayments,
} from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { useEntityQuery } from "@/lib/queries/client"
import type { BudgetCategoryId } from "@/types/finance"

/** Team spend, budgets, subscriptions, bills and goals (§12.2, §12.5, §12.6). Monthly views default to this month. */

export function useTeamSpend(range?: DayRange) {
  return useEntityQuery("team-spend", [range ?? "this-month"], (data) => {
    const resolved = range ?? thisMonth(data)
    return {
      range: resolved,
      byCategory: teamSpendByCategory(data, resolved),
      trend: spendTrend(data, 6),
      daily: dailySpend(data, 180),
      streaks: spendStreaks(data),
      recent: recentExpenses(data, 5),
    }
  })
}

/** A month's budget (this month by default; `month` is any day in it), its 6-month history and the bills left in it. */
export function useBudgets(month?: ISODay) {
  return useEntityQuery("budgets", [month ?? "this-month"], (data) => ({
    ...budgetStatus(data, month),
    history: budgetHistory(data, 6, month),
    bills: budgetBills(data, month),
  }))
}

/** §12.5 for one month (this month by default; `month` is any day in it). */
export function useMonthlyAnalytics(month?: ISODay) {
  return useEntityQuery("monthly-analytics", [month ?? "this-month"], (data) => monthlyAnalytics(data, month))
}

/** Bills, subscriptions, instalments, premiums and card statements due in the next `days` days (§12.4 "Upcoming"). */
export function useUpcomingPayments(days = 7) {
  return useEntityQuery("upcoming-payments", [days], (data) => upcomingPayments(data, days))
}

export function useSetBudgetLimit() {
  const { entityId } = useWorkspace()
  return useMutation({
    mutationFn: async ({ categoryId, limit }: { categoryId: BudgetCategoryId; limit: number }) =>
      dataActions.setBudgetLimit(entityId, categoryId, limit),
  })
}

export function useSubscriptions() {
  return useEntityQuery("subscriptions", [], subscriptionsSummary)
}

export function useUpcomingBills(days = 30) {
  return useEntityQuery("bills", [days], (data) => upcomingBills(data, days))
}

export function useGoals() {
  return useEntityQuery("goals", [], (data) => data.goals.map((goal) => ({ goal, ...goalProgress(data, goal) })))
}

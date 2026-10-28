"use client"

import { useMutation } from "@tanstack/react-query"

import { useWorkspace } from "@/hooks/use-workspace"
import type { DayRange } from "@/lib/data/dates"
import {
  accountsChange,
  accountsSummary,
  balanceByInstitution,
  balanceHistory,
  cardSpend,
  cardsDue,
  cardsSummary,
  creditUtilization,
  totalBalanceHistory,
} from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { useEntityQuery, usePeriodRange } from "@/lib/queries/client"
import type { Card } from "@/types/finance"

/** Accounts, institutions and cards (§12.7, §12.8, §12.22 Connected accounts). */

export function useAccounts() {
  return useEntityQuery("accounts", [], (data) => ({
    accounts: data.accounts,
    institutions: data.institutions,
    summary: accountsSummary(data),
    byInstitution: balanceByInstitution(data),
  }))
}

/** The Accounts page (§12.7): the accounts, the 30-day total balance and the change over the period (global by default). */
export function useAccountsOverview(range?: DayRange) {
  const period = usePeriodRange()
  const resolved = range ?? period
  return useEntityQuery("accounts-overview", [resolved], (data) => ({
    accounts: data.accounts,
    institutions: data.institutions,
    summary: accountsSummary(data),
    byInstitution: balanceByInstitution(data),
    history: totalBalanceHistory(data, 30),
    change: accountsChange(data, resolved),
  }))
}

/** End-of-day balances, oldest first (30-day sparklines, the 90-day detail chart). */
export function useAccountHistory(accountId: string | null, days = 30) {
  return useEntityQuery(
    "account-history",
    [accountId, days],
    (data) => (accountId ? balanceHistory(data, accountId, days) : []),
    { enabled: Boolean(accountId) },
  )
}

export function useCards() {
  return useEntityQuery("cards", [], (data) => ({
    cards: data.cards,
    summary: cardsSummary(data),
    utilization: creditUtilization(data),
    due: cardsDue(data),
    monthSpend: cardSpend(data),
  }))
}

export function useSetCardStatus() {
  const { entityId } = useWorkspace()
  return useMutation({
    mutationFn: async ({ cardId, status }: { cardId: string; status: Card["status"] }) =>
      dataActions.setCardStatus(entityId, cardId, status),
  })
}

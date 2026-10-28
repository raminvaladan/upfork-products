"use client"

import { useMutation } from "@tanstack/react-query"

import { useWorkspace } from "@/hooks/use-workspace"
import {
  accountsSummary,
  balanceByInstitution,
  balanceHistory,
  cardsDue,
  cardsSummary,
  creditUtilization,
} from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { useEntityQuery } from "@/lib/queries/client"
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
  }))
}

export function useSetCardStatus() {
  const { entityId } = useWorkspace()
  return useMutation({
    mutationFn: async ({ cardId, status }: { cardId: string; status: Card["status"] }) =>
      dataActions.setCardStatus(entityId, cardId, status),
  })
}

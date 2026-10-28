"use client"

import * as React from "react"

import { EntityLogo } from "@/components/kit/entity-logo"
import { IconChip } from "@/components/kit/icon-chip"
import { Money } from "@/components/kit/money"
import { StatusBadge } from "@/components/kit/status-badge"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { categoryById } from "@/lib/data/categories"
import { formatDate, maskAccount } from "@/lib/format"
import { useAccounts, useCards } from "@/lib/queries/accounts"
import { cn } from "@/lib/utils"
import type { Transaction } from "@/types/finance"

/**
 * Transaction pieces shared by every page that lists ledger rows (Cash flow, Transactions, the kit): account names,
 * the signed amount, and the detail sheet a row opens.
 */

/** "Business Checking •• 1234" / "Corporate card •••• 4418". */
export function useAccountNames() {
  const accounts = useAccounts()
  const cards = useCards()
  return React.useMemo(() => {
    const names = new Map<string, { name: string; masked: string }>()
    for (const account of accounts.data?.accounts ?? []) {
      names.set(account.id, { name: account.name, masked: account.group === "bank" ? maskAccount(account.number) : "" })
    }
    for (const card of cards.data?.cards ?? []) names.set(card.id, { name: card.nickname, masked: `•••• ${card.last4}` })
    return names
  }, [accounts.data, cards.data])
}

export function TransactionAmount({ row }: { row: Transaction }) {
  // §7.2: inflows positive with "+", ordinary outflows foreground with "−" (an expense is not a loss).
  return <Money value={row.amount} sign tone={row.amount > 0 ? "positive" : "default"} className={cn(row.status === "failed" && "text-muted-foreground line-through")} />
}

export function TransactionSheet({ row, onOpenChange, accountName }: { row: Transaction | null; onOpenChange: (open: boolean) => void; accountName: (id: string) => string }) {
  const category = row ? categoryById(row.categoryId) : null
  return (
    <Sheet open={Boolean(row)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-md">
        {row && category && (
          <>
            <SheetHeader className="gap-3 border-b p-5">
              <div className="flex items-center gap-3">
                <EntityLogo name={row.merchant} size="md" />
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate text-h2">{row.merchant}</SheetTitle>
                  <SheetDescription>{row.description}</SheetDescription>
                </div>
              </div>
              <div className="flex items-end justify-between gap-3">
                <Money value={row.amount} sign size="display" tone={row.amount > 0 ? "positive" : "default"} />
                <StatusBadge status={row.status} />
              </div>
            </SheetHeader>
            <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 p-5 text-small">
              <dt className="text-muted-foreground">Date</dt>
              <dd>
                {formatDate(row.date, "medium")} · {row.time}
              </dd>
              <dt className="text-muted-foreground">Category</dt>
              <dd className="flex items-center gap-2">
                <IconChip icon={category.icon} size="sm" />
                {category.name}
                <span className="text-muted-foreground">· {category.kind}</span>
              </dd>
              <dt className="text-muted-foreground">Account</dt>
              <dd>{accountName(row.accountId)}</dd>
              <dt className="text-muted-foreground">Method</dt>
              <dd>{row.method}</dd>
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="font-mono text-caption text-muted-foreground">{row.id}</dd>
              {row.note && (
                <>
                  <dt className="text-muted-foreground">Note</dt>
                  <dd className="text-pretty">{row.note}</dd>
                </>
              )}
              {row.flagged && (
                <>
                  <dt className="text-muted-foreground">Review</dt>
                  <dd>
                    <StatusBadge status="needs-review" label="Flagged" />
                  </dd>
                </>
              )}
            </dl>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

/** "Business Checking •• 1234" for an account or card id. */
export function useAccountName() {
  const names = useAccountNames()
  return React.useCallback(
    (id: string) => {
      const entry = names.get(id)
      return entry ? `${entry.name}${entry.masked ? ` ${entry.masked}` : ""}` : "—"
    },
    [names],
  )
}

"use client"

import * as React from "react"

import { categoryById } from "@/lib/data/categories"
import { getEntityData } from "@/lib/data/workspace"
import type { EntityId } from "@/types/entity"
import type { BudgetCategoryId, Card, Transaction } from "@/types/finance"

/**
 * Mutations on the in-memory book (§13): "add transaction", "freeze card" and the like change the records in place,
 * then bump a version that the query layer and the shell's derived badges listen to. Nothing is persisted — a reload
 * brings the demo back, which is what a template should do. Swap these for API calls when wiring a real backend.
 */

let version = 0
const listeners = new Set<() => void>()

function changed() {
  version += 1
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Re-renders when any mutation lands (for values derived outside TanStack Query, like the sidebar badges). */
export function useDataVersion() {
  return React.useSyncExternalStore(subscribe, () => version, () => 0)
}

export function onDataChange(listener: () => void) {
  return subscribe(listener)
}

export type NewTransaction = Pick<Transaction, "date" | "merchant" | "categoryId" | "amount" | "accountId" | "method"> &
  Partial<Pick<Transaction, "description" | "note" | "tags" | "time" | "status">>

let added = 0

export const dataActions = {
  /** Books a new transaction (signed amount) and returns it. */
  addTransaction(entityId: EntityId, input: NewTransaction): Transaction {
    const data = getEntityData(entityId)
    added += 1
    const row: Transaction = {
      id: `txn-${entityId}-new-${added}`,
      entityId,
      currency: data.currency,
      time: input.time ?? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()),
      description: input.description ?? categoryById(input.categoryId).name,
      status: input.status ?? "completed",
      group: categoryById(input.categoryId).group,
      ...input,
    }
    data.transactions.push(row)
    data.transactions.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    changed()
    return row
  },

  /** Removes transactions; returns a function that puts them back (the toast's Undo). */
  removeTransactions(entityId: EntityId, ids: readonly string[]) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    const removed = data.transactions.filter((row) => wanted.has(row.id))
    for (const row of removed) data.transactions.splice(data.transactions.indexOf(row), 1)
    changed()
    return () => {
      data.transactions.push(...removed)
      data.transactions.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      changed()
    }
  },

  updateTransactions(entityId: EntityId, ids: readonly string[], patch: Partial<Pick<Transaction, "categoryId" | "flagged" | "note" | "tags" | "status">>) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    for (const row of data.transactions) {
      if (!wanted.has(row.id)) continue
      Object.assign(row, patch)
      if (patch.categoryId) row.group = categoryById(patch.categoryId).group
    }
    changed()
  },

  setCardStatus(entityId: EntityId, cardId: string, status: Card["status"]) {
    const card = getEntityData(entityId).cards.find((candidate) => candidate.id === cardId)
    if (card) card.status = status
    changed()
  },

  setBudgetLimit(entityId: EntityId, categoryId: BudgetCategoryId, limit: number) {
    const budget = getEntityData(entityId).budgets.find((candidate) => candidate.categoryId === categoryId)
    if (budget) budget.limit = limit
    changed()
  },
}

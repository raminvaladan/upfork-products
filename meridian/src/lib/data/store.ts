"use client"

import * as React from "react"

import { categoryById } from "@/lib/data/categories"
import { addMonths, dayInMonth } from "@/lib/data/dates"
import { getEntityData, getTeam } from "@/lib/data/workspace"
import type { EntityId } from "@/types/entity"
import type { BudgetCategoryId, Card, ManualItem, TeamMember, Transaction } from "@/types/finance"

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
const nextId = (prefix: string) => `${prefix}-new-${++added}`

export const dataActions = {
  /** Books a new transaction (signed amount) and returns it. */
  addTransaction(entityId: EntityId, input: NewTransaction): Transaction {
    const data = getEntityData(entityId)
    const row: Transaction = {
      id: nextId(`txn-${entityId}`),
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

  /**
   * Pays a bill now: books the payment from its account and moves the bill to next month's due date. Returns a
   * function that undoes both.
   */
  payBill(entityId: EntityId, billId: string) {
    const data = getEntityData(entityId)
    const bill = data.bills.find((candidate) => candidate.id === billId)
    if (!bill) return () => undefined
    const due = bill.nextDue
    const row = dataActions.addTransaction(entityId, {
      date: data.today,
      merchant: bill.payee,
      description: bill.name,
      categoryId: bill.categoryId,
      amount: -bill.amount,
      accountId: bill.accountId,
      method: "Bank transfer",
    })
    bill.nextDue = dayInMonth(addMonths(due, 1), bill.dayOfMonth)
    changed()
    return () => {
      bill.nextDue = due
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** Schedules a bill to pay itself on its due date (or stops that). */
  setBillAutopay(entityId: EntityId, billId: string, autopay: boolean) {
    const bill = getEntityData(entityId).bills.find((candidate) => candidate.id === billId)
    if (bill) bill.autopay = autopay
    changed()
  },

  /** Adds money to a savings goal (§12.2 "Add funds"). Returns an undo. */
  addGoalContribution(entityId: EntityId, goalId: string, amount: number) {
    const data = getEntityData(entityId)
    const goal = data.goals.find((candidate) => candidate.id === goalId)
    if (!goal) return () => undefined
    const entry = { date: data.today, amount }
    goal.contributions.push(entry)
    changed()
    return () => {
      goal.contributions.splice(goal.contributions.indexOf(entry), 1)
      changed()
    }
  },

  setGoalTarget(entityId: EntityId, goalId: string, target: number) {
    const goal = getEntityData(entityId).goals.find((candidate) => candidate.id === goalId)
    if (goal) goal.target = target
    changed()
  },

  /** An asset or liability added by hand on the Net worth page. Returns an undo. */
  addManualItem(entityId: EntityId, input: Omit<ManualItem, "id" | "entityId" | "addedOn">) {
    const data = getEntityData(entityId)
    const item: ManualItem = { ...input, id: nextId(`man-${entityId}`), entityId, addedOn: data.today }
    data.manual.push(item)
    changed()
    return {
      item,
      undo: () => {
        data.manual.splice(data.manual.indexOf(item), 1)
        changed()
      },
    }
  },

  /** Removes a hand-added asset or liability. Returns an undo. */
  removeManualItem(entityId: EntityId, id: string) {
    const data = getEntityData(entityId)
    const index = data.manual.findIndex((item) => item.id === id)
    if (index < 0) return () => undefined
    const [item] = data.manual.splice(index, 1)
    changed()
    return () => {
      data.manual.splice(index, 0, item)
      changed()
    }
  },

  /** Changes members of the workspace team (role, 2FA reset, suspend / reactivate). */
  updateMembers(ids: readonly string[], patch: Partial<Pick<TeamMember, "role" | "twoFactor" | "status" | "approvalLimit">>) {
    const wanted = new Set(ids)
    for (const member of getTeam()) if (wanted.has(member.id)) Object.assign(member, patch)
    changed()
  },

  /** Invites a member to the workspace team (§12.1 "Invite member"); they show as Invited until they sign in. */
  inviteMember(input: Pick<TeamMember, "name" | "email" | "role" | "entityId">) {
    const team = getTeam()
    const member: TeamMember = {
      ...input,
      id: nextId("member"),
      // limits are set once they accept
      approvalLimit: input.role === "Owner" ? "unlimited" : null,
      twoFactor: false,
      status: "invited",
      lastActiveAt: null,
    }
    team.unshift(member)
    changed()
    return member
  },
}

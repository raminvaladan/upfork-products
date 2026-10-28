"use client"

import * as React from "react"

import { categoryById } from "@/lib/data/categories"
import { addMonths, dayInMonth, type ISODay } from "@/lib/data/dates"
import { getEntityData, getTeam } from "@/lib/data/workspace"
import type { EntityId } from "@/types/entity"
import type { Account, BudgetCategoryId, Card, CategoryId, ManualItem, PaymentMethod, TeamMember, Transaction } from "@/types/finance"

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
  Partial<Pick<Transaction, "description" | "note" | "tags" | "time" | "status" | "receipt">>

let added = 0
const nextId = (prefix: string) => `${prefix}-new-${++added}`

const cents = (value: number) => Math.round(value * 100) / 100

/**
 * Keeps today's balances true to the ledger when a row is booked or taken back (`direction` −1): an account moves by
 * the amount, a credit card's balance owed by its opposite, a debit card's linked account by the amount. Failed rows
 * never moved money. Balance histories are derived backwards from today's balance, so they stay consistent too.
 */
function moveBalances(entityId: EntityId, row: Transaction, direction: 1 | -1) {
  if (row.status === "failed") return
  const data = getEntityData(entityId)
  const delta = row.amount * direction
  const account = data.accounts.find((candidate) => candidate.id === row.accountId)
  if (account) {
    account.balance = cents(account.balance + delta)
    return
  }
  const card = data.cards.find((candidate) => candidate.id === row.accountId)
  if (!card) return
  if (card.type === "credit") {
    card.balance = cents((card.balance ?? 0) - delta)
    return
  }
  const linked = data.accounts.find((candidate) => candidate.id === card.linkedAccountId)
  if (linked) linked.balance = cents(linked.balance + delta)
}

const sortLedger = (rows: Transaction[]) => rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

export type NewAccount = Pick<Account, "name" | "institution" | "kind" | "currency"> & { primary: boolean }
export type NewCard = Pick<Card, "nickname" | "type" | "network" | "tier" | "last4" | "expiry" | "linkedAccountId"> & { limit?: number }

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
    sortLedger(data.transactions)
    moveBalances(entityId, row, 1)
    changed()
    return row
  },

  /** Removes transactions; returns a function that puts them back (the toast's Undo). */
  removeTransactions(entityId: EntityId, ids: readonly string[]) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    const removed = data.transactions.filter((row) => wanted.has(row.id))
    for (const row of removed) {
      data.transactions.splice(data.transactions.indexOf(row), 1)
      moveBalances(entityId, row, -1)
    }
    changed()
    return () => {
      data.transactions.push(...removed)
      sortLedger(data.transactions)
      for (const row of removed) moveBalances(entityId, row, 1)
      changed()
    }
  },

  updateTransactions(entityId: EntityId, ids: readonly string[], patch: Partial<Pick<Transaction, "categoryId" | "flagged" | "note" | "tags" | "status" | "receipt">>) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    for (const row of data.transactions) {
      if (!wanted.has(row.id)) continue
      // a row that turns failed takes its money back out of the balances (and puts it in again when it recovers)
      const before = row.status
      if (patch.status === "failed" && before !== "failed") moveBalances(entityId, row, -1)
      Object.assign(row, patch)
      if (before === "failed" && row.status !== "failed") moveBalances(entityId, row, 1)
      if (patch.categoryId) row.group = categoryById(patch.categoryId).group
    }
    changed()
  },

  /**
   * Splits a row into parts with their own categories (§12.4 row action "Split"); the parts keep its date,
   * counterparty, account and sign and add up to it, so no balance moves. Returns an undo.
   */
  splitTransaction(entityId: EntityId, id: string, parts: { categoryId: CategoryId; amount: number }[]) {
    const data = getEntityData(entityId)
    const index = data.transactions.findIndex((row) => row.id === id)
    if (index < 0) return () => undefined
    const original = data.transactions[index]
    const sign = original.amount < 0 ? -1 : 1
    const rows: Transaction[] = parts.map((part, partIndex) => ({
      ...original,
      id: nextId(`${original.id}-split`),
      categoryId: part.categoryId,
      group: categoryById(part.categoryId).group,
      amount: sign * Math.abs(part.amount),
      description: `${original.description} · part ${partIndex + 1} of ${parts.length}`,
    }))
    data.transactions.splice(index, 1, ...rows)
    changed()
    return () => {
      data.transactions.splice(data.transactions.indexOf(rows[0]), rows.length, original)
      changed()
    }
  },

  /** Moves money between two of the entity's accounts: a transfer out and a transfer in. Returns an undo. */
  transfer(entityId: EntityId, input: { fromId: string; toId: string; amount: number; date: ISODay; note?: string }) {
    const data = getEntityData(entityId)
    const from = data.accounts.find((account) => account.id === input.fromId)
    const to = data.accounts.find((account) => account.id === input.toId)
    if (!from || !to) return () => undefined
    const method: PaymentMethod = from.group === "wallet" || to.group === "wallet" ? "Wallet" : "Bank transfer"
    const out = dataActions.addTransaction(entityId, { date: input.date, merchant: to.name, description: `Transfer to ${to.name}`, categoryId: "internal-transfer", amount: -input.amount, accountId: from.id, method, note: input.note })
    const into = dataActions.addTransaction(entityId, { date: input.date, merchant: from.name, description: `Transfer from ${from.name}`, categoryId: "internal-transfer", amount: input.amount, accountId: to.id, method, note: input.note })
    return () => void dataActions.removeTransactions(entityId, [out.id, into.id])
  },

  setAccountStatus(entityId: EntityId, accountId: string, status: Account["status"]) {
    const account = getEntityData(entityId).accounts.find((candidate) => candidate.id === accountId)
    if (account) account.status = status
    changed()
  },

  /** Makes one account the primary (gold "Primary" chip). Returns an undo. */
  setPrimaryAccount(entityId: EntityId, accountId: string) {
    const accounts = getEntityData(entityId).accounts
    const before = accounts.find((account) => account.primary)?.id
    for (const account of accounts) account.primary = account.id === accountId
    changed()
    return () => {
      for (const account of accounts) account.primary = account.id === before
      changed()
    }
  },

  /**
   * Connects an account (§12.7 "Add account"): its institution (added if new), a zero balance until the first sync,
   * and a number shaped like the others (16 digits for banks, a sign-in e-mail for wallets). Returns an undo.
   */
  addAccount(entityId: EntityId, input: NewAccount) {
    const data = getEntityData(entityId)
    const group = input.kind === "wallet" ? "wallet" : "bank"
    let institution = data.institutions.find((candidate) => candidate.name === input.institution)
    const newInstitution = !institution
    if (!institution) {
      institution = { id: nextId(`inst-${entityId}`), entityId, name: input.institution, kind: group, status: "connected", lastSyncedAt: new Date().toISOString(), autoSync: true }
      data.institutions.push(institution)
    }
    const serial = String(added * 7919 + data.accounts.length * 104_729).padStart(8, "0").slice(-8)
    const domain = data.accounts.find((candidate) => candidate.group === "wallet")?.number.split("@")[1] ?? "example.com"
    const local = input.name.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^[.]+|[.]+$/g, "") || "wallet"
    const account: Account = {
      id: nextId(`acc-${entityId}`),
      entityId,
      name: input.name,
      institutionId: institution.id,
      institution: institution.name,
      kind: input.kind,
      group,
      number: group === "wallet" ? `${local}@${domain}` : `40112200${serial}`,
      currency: input.currency,
      balance: 0,
      status: "active",
      primary: false,
      openedOn: data.today,
      syncedAt: new Date().toISOString(),
    }
    data.accounts.push(account)
    const undoPrimary = input.primary ? dataActions.setPrimaryAccount(entityId, account.id) : null
    changed()
    return {
      account,
      undo: () => {
        undoPrimary?.()
        data.accounts.splice(data.accounts.indexOf(account), 1)
        if (newInstitution) data.institutions.splice(data.institutions.indexOf(institution), 1)
        changed()
      },
    }
  },

  /** A credit card's limit (§12.8 "Set limit"). Returns an undo. */
  setCardLimit(entityId: EntityId, cardId: string, limit: number) {
    const card = getEntityData(entityId).cards.find((candidate) => candidate.id === cardId)
    const before = card?.limit
    if (card) card.limit = limit
    changed()
    return () => {
      if (card) card.limit = before
      changed()
    }
  },

  /** Makes one card the default (gold "Default" chip). Returns an undo. */
  setDefaultCard(entityId: EntityId, cardId: string) {
    const cards = getEntityData(entityId).cards
    const before = cards.find((card) => card.isDefault)?.id
    for (const card of cards) card.isDefault = card.id === cardId
    changed()
    return () => {
      for (const card of cards) card.isDefault = card.id === before
      changed()
    }
  },

  /** Issues a card (§12.8 "Add card"): a credit card starts with nothing owed and no statement. Returns an undo. */
  addCard(entityId: EntityId, input: NewCard) {
    const data = getEntityData(entityId)
    const credit = input.type === "credit"
    const card: Card = {
      ...input,
      id: nextId(`card-${entityId}`),
      entityId,
      holder: data.cards[0]?.holder ?? "CARD HOLDER",
      status: "active",
      isDefault: false,
      currency: data.currency,
      balance: credit ? 0 : undefined,
      limit: credit ? input.limit : undefined,
      statementBalance: credit ? 0 : undefined,
      minimumDue: credit ? 0 : undefined,
    }
    data.cards.push(card)
    changed()
    return {
      card,
      undo: () => {
        data.cards.splice(data.cards.indexOf(card), 1)
        changed()
      },
    }
  },

  /** A subscription's row menu (§12.5): "Mark as business" and the renewal reminder. */
  updateSubscription(entityId: EntityId, id: string, patch: { businessUse?: boolean; reminder?: boolean }) {
    const subscription = getEntityData(entityId).subscriptions.find((candidate) => candidate.id === id)
    if (subscription) Object.assign(subscription, patch)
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

  /** This month's limits for several categories at once (§12.6 "Edit budgets"). Returns an undo. */
  setBudgetLimits(entityId: EntityId, limits: Partial<Record<BudgetCategoryId, number>>) {
    const budgets = getEntityData(entityId).budgets
    const before = budgets.map((budget) => [budget, budget.limit] as const)
    for (const budget of budgets) {
      const next = limits[budget.categoryId]
      if (next !== undefined) budget.limit = next
    }
    changed()
    return () => {
      for (const [budget, limit] of before) budget.limit = limit
      changed()
    }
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

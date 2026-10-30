"use client"

import * as React from "react"

import { watchlists } from "@/lib/data/build/investments"
import { premiumMonths } from "@/lib/data/build/obligations"
import { categoryById } from "@/lib/data/categories"
import { addMonths, dayInMonth, type ISODay } from "@/lib/data/dates"
import { principalFor } from "@/lib/data/finance-math"
import { tradesOf } from "@/lib/data/selectors/investments"
import { advanceRun, intervalOf } from "@/lib/data/selectors/invoicing"
import { createRng, money } from "@/lib/data/seed"
import { getEntityData, getTeam } from "@/lib/data/workspace"
import { formatQuantity } from "@/lib/format"
import type { EntityId } from "@/types/entity"
import type {
  Account,
  BondHolding,
  BudgetCategoryId,
  Card,
  CategoryId,
  Client,
  CryptoHolding,
  EquityHolding,
  FnoPosition,
  FundHolding,
  Invoice,
  Loan,
  ManualItem,
  PaymentMethod,
  Policy,
  PriceAlert,
  RecurringInvoice,
  Reminder,
  ReminderRuleConfig,
  TeamMember,
  Transaction,
} from "@/types/finance"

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
  Partial<Pick<Transaction, "description" | "note" | "tags" | "time" | "status" | "receipt" | "holdingId" | "invoiceId" | "loanId" | "policyId">>

let added = 0
const nextId = (prefix: string) => `${prefix}-new-${++added}`

const cents = (value: number) => Math.round(value * 100) / 100

/** "14:05" now, for events booked today. */
const nowTime = () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date())

/** What an invoice form gives (§12.19); the number, currency, payments and history are the store's. */
export type InvoiceInput = Pick<Invoice, "clientId" | "categoryId" | "issuedOn" | "dueOn" | "items" | "discount" | "tax" | "sent" | "salesperson" | "note"> &
  Partial<Pick<Invoice, "billTo">>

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

/** The three books traded by quantity × price (§12.10, §12.12, §12.13). */
export type HoldingBook = "equities" | "crypto" | "funds"
type AnyHolding = EquityHolding | CryptoHolding | FundHolding

/** A new holding's own fields (the trade gives its quantity, price and date). */
export type NewHolding =
  | ({ book: "equities" } & Pick<EquityHolding, "name" | "ticker" | "sector" | "country">)
  | ({ book: "crypto" } & Pick<CryptoHolding, "name" | "symbol" | "category">)
  | ({ book: "funds" } & Pick<FundHolding, "name" | "amc" | "category" | "sector">)

export type TradeInput = {
  book: HoldingBook
  /** An existing holding, or `create` for a new one. */
  holdingId?: string
  create?: NewHolding
  side: "buy" | "sell"
  quantity: number
  price: number
  date: ISODay
  /** The account the money comes from (buy) or goes to (sell). */
  accountId: string
}

/** Quantity, average cost and symbol of a holding, whatever its book calls them (funds: units, avgNav, amc). */
function holdingFields(holding: AnyHolding) {
  if ("units" in holding) {
    return {
      quantity: holding.units,
      avg: holding.avgNav,
      symbol: "units",
      set(quantity: number, avg: number) {
        holding.units = quantity
        holding.avgNav = avg
      },
    }
  }
  return {
    quantity: holding.quantity,
    avg: holding.avgPrice,
    symbol: "ticker" in holding ? holding.ticker : holding.symbol,
    set(quantity: number, avg: number) {
      holding.quantity = quantity
      holding.avgPrice = avg
    },
  }
}

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

function newHolding(entityId: EntityId, input: NewHolding, price: number, date: ISODay): AnyHolding {
  const prefix = input.book === "equities" ? "eq" : input.book === "crypto" ? "cr" : "mf"
  const id = nextId(`${prefix}-${entityId}-${slug(input.name)}`)
  if (input.book === "funds") {
    const { name, amc, category, sector } = input
    return { id, entityId, name, amc, category, sector, units: 0, avgNav: price, nav: price, prevNav: price, sip: null, purchasedOn: date, trades: [] }
  }
  if (input.book === "crypto") {
    const { name, symbol, category } = input
    return { id, entityId, name, symbol, category, quantity: 0, avgPrice: price, price, prevClose: price, purchasedOn: date, trades: [] }
  }
  const { name, ticker, sector, country } = input
  return { id, entityId, name, ticker, sector, country, quantity: 0, avgPrice: price, price, prevClose: price, purchasedOn: date, trades: [] }
}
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

  // -------------------------------------------------------------------------------------------------------------
  // Investments (§12.9–§12.14). Buying pays from an account and selling pays into one, through addTransaction
  // (category "investment", a transfer), so cash, Accounts and Net worth move together: the cash leaves the account
  // and arrives in the book at the same price.

  /** The latest live quote (hooks/use-live-quotes.ts): kept in the book without a refresh, so later reads value it. */
  setQuote(entityId: EntityId, book: HoldingBook | "fno", id: string, price: number) {
    const data = getEntityData(entityId)
    if (book === "fno") {
      const position = data.fno.find((candidate) => candidate.id === id)
      if (position) position.ltp = price
      return
    }
    const holding = (data[book] as AnyHolding[]).find((candidate) => candidate.id === id)
    if (!holding) return
    if ("nav" in holding) holding.nav = price
    else holding.price = price
  },

  /**
   * Follows a symbol on a watchlist ("+ Add symbol"). The demo has no market feed to ask, so its quote is seeded from the
   * symbol (the same price every time) and moves with the live quotes from there. Returns an undo.
   */
  addWatch(kind: keyof typeof watchlists, input: { symbol: string; name: string }) {
    const rng = createRng("watch", input.symbol)
    const item = { ...input, kind: kind === "equity" ? ("equity" as const) : kind === "crypto" ? ("crypto" as const) : ("fund" as const), price: money(rng.between(kind === "fund" ? 8 : 4, kind === "fund" ? 180 : 420)), day: Math.round(rng.between(-2.5, 2.5) * 100) / 100 }
    watchlists[kind].push(item)
    changed()
    return () => {
      watchlists[kind].splice(watchlists[kind].indexOf(item), 1)
      changed()
    }
  },

  /** The investment pages closed after their quotes moved: cached figures elsewhere (Net worth) refresh. */
  quotesSettled() {
    changed()
  },

  /**
   * Buys or sells a holding (or opens a new one) at a price on a day, and books the payment. Average cost: a buy
   * re-averages, a sell keeps the average, and a holding sold to zero leaves the book. Returns the holding's id and an
   * undo for both legs.
   */
  trade(entityId: EntityId, input: TradeInput) {
    const data = getEntityData(entityId)
    const list = data[input.book] as AnyHolding[]
    let holding = input.holdingId ? list.find((candidate) => candidate.id === input.holdingId) : undefined
    const created = !holding && input.create ? newHolding(entityId, input.create, input.price, input.date) : null
    if (created) {
      list.push(created)
      holding = created
    }
    if (!holding) return { id: null, soldOut: false, undo: () => undefined }
    const target = holding
    const before = { ...target, trades: target.trades ? [...target.trades] : undefined }
    const fields = holdingFields(target)
    const trades = created ? [] : [...tradesOf({ quantity: fields.quantity, avgPrice: fields.avg, purchasedOn: target.purchasedOn, trades: target.trades })]
    const signed = input.side === "buy" ? input.quantity : -Math.min(input.quantity, fields.quantity)
    trades.push({ date: input.date, quantity: signed, price: input.price })
    target.trades = trades
    const quantity = Math.max(0, fields.quantity + signed)
    const avg = input.side === "buy" && quantity > 0 ? (fields.quantity * fields.avg + signed * input.price) / quantity : fields.avg
    fields.set(quantity, avg)
    const soldOut = quantity === 0
    const index = list.indexOf(target)
    if (soldOut) list.splice(index, 1)
    const amount = cents(Math.abs(signed) * input.price)
    const row = dataActions.addTransaction(entityId, {
      date: input.date,
      merchant: target.name,
      description: `${input.side === "buy" ? "Buy" : "Sell"} · ${formatQuantity(Math.abs(signed))} ${fields.symbol}`,
      categoryId: "investment",
      amount: input.side === "buy" ? -amount : amount,
      accountId: input.accountId,
      method: "Bank transfer",
      holdingId: target.id,
    })
    return {
      id: target.id,
      soldOut,
      undo: () => {
        if (created) list.splice(list.indexOf(created), 1)
        else if (soldOut) list.splice(index, 0, Object.assign(target, before))
        else Object.assign(target, before)
        dataActions.removeTransactions(entityId, [row.id])
      },
    }
  },

  /** Corrects a holding's quantity, average cost and purchase date (no money moves). Returns an undo. */
  editHolding(entityId: EntityId, book: HoldingBook, id: string, patch: { quantity: number; avgPrice: number; purchasedOn: ISODay }) {
    const holding = (getEntityData(entityId)[book] as AnyHolding[]).find((candidate) => candidate.id === id)
    if (!holding) return () => undefined
    const before = { ...holding }
    holdingFields(holding).set(patch.quantity, patch.avgPrice)
    holding.purchasedOn = patch.purchasedOn
    holding.trades = undefined
    changed()
    return () => {
      Object.assign(holding, before)
      changed()
    }
  },

  /** Stops tracking a holding (no money moves; Sell books one). Returns an undo. */
  removeHolding(entityId: EntityId, book: HoldingBook, id: string) {
    const list = getEntityData(entityId)[book] as AnyHolding[]
    const index = list.findIndex((candidate) => candidate.id === id)
    if (index < 0) return () => undefined
    const [holding] = list.splice(index, 1)
    changed()
    return () => {
      list.splice(index, 0, holding)
      changed()
    }
  },

  /** A price alert on a holding, or none. Returns an undo. */
  setAlert(entityId: EntityId, book: "equities" | "crypto", id: string, alert: PriceAlert | undefined) {
    const holding = (getEntityData(entityId)[book] as (EquityHolding | CryptoHolding)[]).find((candidate) => candidate.id === id)
    if (!holding) return () => undefined
    const before = holding.alert
    holding.alert = alert
    changed()
    return () => {
      holding.alert = before
      changed()
    }
  },

  /** A fund's monthly SIP: start or change it, pause or resume it, or stop it (null). Returns an undo. */
  setSip(entityId: EntityId, id: string, sip: FundHolding["sip"]) {
    const fund = getEntityData(entityId).funds.find((candidate) => candidate.id === id)
    if (!fund) return () => undefined
    const before = fund.sip
    fund.sip = sip
    changed()
    return () => {
      fund.sip = before
      changed()
    }
  },

  /** Buys a bond or bill (§12.14 "Add investment") and books the payment. Returns an undo. */
  addBond(entityId: EntityId, input: Omit<BondHolding, "id" | "entityId" | "value" | "units">, accountId: string) {
    const data = getEntityData(entityId)
    const bond: BondHolding = { ...input, id: nextId(`bd-${entityId}-${slug(input.name)}`), entityId, value: input.invested, units: Math.max(1, Math.round(input.face / 1000)) }
    data.bonds.push(bond)
    const row = dataActions.addTransaction(entityId, { date: input.purchasedOn, merchant: input.issuer, description: `Buy · ${input.name}`, categoryId: "investment", amount: -input.invested, accountId, method: "Bank transfer", holdingId: bond.id })
    return {
      bond,
      undo: () => {
        data.bonds.splice(data.bonds.indexOf(bond), 1)
        dataActions.removeTransactions(entityId, [row.id])
      },
    }
  },

  /** Sells a bond at its market value into an account. Returns an undo. */
  sellBond(entityId: EntityId, id: string, accountId: string) {
    const data = getEntityData(entityId)
    const index = data.bonds.findIndex((candidate) => candidate.id === id)
    if (index < 0) return () => undefined
    const [bond] = data.bonds.splice(index, 1)
    const row = dataActions.addTransaction(entityId, { date: data.today, merchant: bond.issuer, description: `Sell · ${bond.name}`, categoryId: "investment", amount: bond.value, accountId, method: "Bank transfer", holdingId: bond.id })
    return () => {
      data.bonds.splice(index, 0, bond)
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** Opens an F&O position (§12.11 "Add position"): the premium (options) or margin (futures) leaves the account. */
  addPosition(entityId: EntityId, input: Omit<FnoPosition, "id" | "entityId" | "ltp" | "prevClose">, accountId: string) {
    const data = getEntityData(entityId)
    const position: FnoPosition = { ...input, id: nextId(`fno-${entityId}`), entityId, ltp: input.avgPrice, prevClose: input.avgPrice }
    data.fno.push(position)
    const quantity = input.lots * input.lotSize
    const cost = cents(input.instrument === "option" ? quantity * input.avgPrice : quantity * input.avgPrice * 0.12)
    const row = dataActions.addTransaction(entityId, { date: input.openedOn, merchant: input.underlying, description: `${input.direction === "long" ? "Buy" : "Sell"} · ${input.contract} × ${input.lots}`, categoryId: "investment", amount: -cost, accountId, method: "Bank transfer", holdingId: position.id })
    return {
      position,
      undo: () => {
        data.fno.splice(data.fno.indexOf(position), 1)
        dataActions.removeTransactions(entityId, [row.id])
      },
    }
  },

  /** Squares off a position at its last price: the premium or margin comes back with the P&L. Returns an undo. */
  squareOff(entityId: EntityId, id: string, accountId: string, settle: { invested: number; pnl: number }) {
    const data = getEntityData(entityId)
    const index = data.fno.findIndex((candidate) => candidate.id === id)
    if (index < 0) return () => undefined
    const [position] = data.fno.splice(index, 1)
    const row = dataActions.addTransaction(entityId, { date: data.today, merchant: position.underlying, description: `Square off · ${position.contract}`, categoryId: "investment", amount: cents(settle.invested + settle.pnl), accountId, method: "Bank transfer", holdingId: position.id })
    return () => {
      data.fno.splice(index, 0, position)
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** Corrects a position's lots and average price (no money moves). Returns an undo. */
  editPosition(entityId: EntityId, id: string, patch: { lots: number; avgPrice: number }) {
    const position = getEntityData(entityId).fno.find((candidate) => candidate.id === id)
    if (!position) return () => undefined
    const before = { lots: position.lots, avgPrice: position.avgPrice }
    Object.assign(position, patch)
    changed()
    return () => {
      Object.assign(position, before)
      changed()
    }
  },

  /** Rolls a position into the next month's contract (same strike and lots). Returns an undo. */
  rollOver(entityId: EntityId, id: string) {
    const position = getEntityData(entityId).fno.find((candidate) => candidate.id === id)
    if (!position) return () => undefined
    const before = position.expiry
    position.expiry = addMonths(position.expiry, 1)
    changed()
    return () => {
      position.expiry = before
      changed()
    }
  },

  /** A stop-loss price on a position, or none. Returns an undo. */
  setStopLoss(entityId: EntityId, id: string, price: number | undefined) {
    const position = getEntityData(entityId).fno.find((candidate) => candidate.id === id)
    if (!position) return () => undefined
    const before = position.stopLoss
    position.stopLoss = price
    changed()
    return () => {
      position.stopLoss = before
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

  // -------------------------------------------------------------------------------------------------------------
  // Settings (§12.22)

  /** Turns an institution's automatic sync on or off (Settings → Connected accounts). Returns an undo. */
  setInstitutionAutoSync(entityId: EntityId, institutionId: string, autoSync: boolean) {
    const institution = getEntityData(entityId).institutions.find((candidate) => candidate.id === institutionId)
    if (!institution) return () => undefined
    const before = institution.autoSync
    institution.autoSync = autoSync
    changed()
    return () => {
      institution.autoSync = before
      changed()
    }
  },

  /** Re-authenticates an institution: connected again and synced now, its accounts too. */
  reconnectInstitution(entityId: EntityId, institutionId: string) {
    const data = getEntityData(entityId)
    const institution = data.institutions.find((candidate) => candidate.id === institutionId)
    if (!institution) return
    const now = new Date().toISOString()
    institution.status = "connected"
    institution.lastSyncedAt = now
    for (const account of data.accounts) if (account.institutionId === institutionId) account.syncedAt = now
    changed()
  },

  /**
   * Clears the entity's transaction history (Settings → Privacy & data, type-to-confirm): the rows go, the balances stay
   * as they are today. Returns an undo.
   */
  clearTransactionHistory(entityId: EntityId) {
    const data = getEntityData(entityId)
    const removed = data.transactions.splice(0, data.transactions.length)
    changed()
    return () => {
      data.transactions.push(...removed)
      sortLedger(data.transactions)
      changed()
    }
  },

  // -------------------------------------------------------------------------------------------------------------
  // Obligations (§12.15, §12.16): paying moves money through the ledger, so balances, Accounts, Transactions and
  // Net worth follow.

  /** Pays a policy's premium now from `accountId` and moves its due date one period on. Returns an undo. */
  payPremium(entityId: EntityId, policyId: string, accountId: string) {
    const data = getEntityData(entityId)
    const policy = data.policies.find((candidate) => candidate.id === policyId)
    if (!policy) return () => undefined
    const due = policy.nextDue
    const row = dataActions.addTransaction(entityId, {
      date: data.today,
      merchant: policy.insurer,
      description: `${policy.type} premium · ${policy.policyNumber}`,
      categoryId: "insurance",
      amount: -policy.premium,
      accountId,
      method: "Bank transfer",
      policyId: policy.id,
    })
    policy.nextDue = addMonths(due, premiumMonths[policy.frequency])
    changed()
    return () => {
      policy.nextDue = due
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** Autopay for a premium (§12.15 "Set autopay"): the funding account and the day of the month. Returns an undo. */
  setPolicyAutopay(entityId: EntityId, policyId: string, input: { autopay: boolean; accountId?: string; day?: number }) {
    const policy = getEntityData(entityId).policies.find((candidate) => candidate.id === policyId)
    if (!policy) return () => undefined
    const before = { autopay: policy.autopay, accountId: policy.accountId, autopayDay: policy.autopayDay }
    policy.autopay = input.autopay
    if (input.accountId) policy.accountId = input.accountId
    if (input.day) policy.autopayDay = input.day
    changed()
    return () => {
      Object.assign(policy, before)
      changed()
    }
  },

  /** A new policy (§12.15 "Add policy"); its first premium falls on `nextDue`. */
  addPolicy(entityId: EntityId, input: Pick<Policy, "type" | "insurer" | "policyNumber" | "premium" | "frequency" | "coverage" | "nextDue" | "autopay" | "accountId" | "beneficiaries">) {
    const data = getEntityData(entityId)
    const policy: Policy = { ...input, id: nextId(`pol-${entityId}`), entityId, startedOn: data.today, lapsed: false }
    data.policies.push(policy)
    changed()
    return policy
  },

  /** Pays a loan's next instalment now: one more month paid, the due date a month on. Returns an undo. */
  payEmi(entityId: EntityId, loanId: string, accountId: string) {
    const data = getEntityData(entityId)
    const loan = data.loans.find((candidate) => candidate.id === loanId)
    if (!loan || loan.paidMonths >= loan.termMonths) return () => undefined
    const due = loan.nextDue
    const row = dataActions.addTransaction(entityId, {
      date: data.today,
      merchant: loan.lender,
      description: `${loan.type} instalment ${loan.paidMonths + 1} of ${loan.termMonths}`,
      categoryId: "loan-repayments",
      amount: -loan.emi,
      accountId,
      method: "Bank transfer",
      loanId: loan.id,
    })
    loan.paidMonths += 1
    loan.nextDue = addMonths(due, 1)
    changed()
    return () => {
      loan.paidMonths -= 1
      loan.nextDue = due
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** Pays extra principal now (§12.16 prepayment): the balance falls and the payoff comes earlier. Returns an undo. */
  prepayLoan(entityId: EntityId, loanId: string, amount: number, accountId: string) {
    const data = getEntityData(entityId)
    const loan = data.loans.find((candidate) => candidate.id === loanId)
    if (!loan || amount <= 0) return () => undefined
    const row = dataActions.addTransaction(entityId, {
      date: data.today,
      merchant: loan.lender,
      description: `${loan.type} prepayment`,
      categoryId: "loan-repayments",
      amount: -amount,
      accountId,
      method: "Bank transfer",
      loanId: loan.id,
    })
    const entry = { date: data.today, amount, afterMonth: loan.paidMonths }
    loan.prepayments = [...(loan.prepayments ?? []), entry]
    changed()
    return () => {
      loan.prepayments = (loan.prepayments ?? []).filter((candidate) => candidate !== entry)
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** A new loan (§12.16 "Add loan"): the principal is rebuilt from the instalment so the schedule is exact. */
  addLoan(entityId: EntityId, input: Pick<Loan, "type" | "lender" | "rate" | "termMonths" | "emi" | "nextDue" | "accountId" | "autopay">) {
    const data = getEntityData(entityId)
    const loan: Loan = { ...input, id: nextId(`loan-${entityId}`), entityId, paidMonths: 0, principal: principalFor(input.emi, input.rate, input.termMonths) }
    data.loans.push(loan)
    changed()
    return loan
  },

  // -------------------------------------------------------------------------------------------------------------
  // Invoicing (§12.17–§12.21)

  addClient(entityId: EntityId, input: Pick<Client, "name" | "contact" | "role" | "email" | "phone" | "address" | "country">) {
    const data = getEntityData(entityId)
    const client: Client = { ...input, id: nextId(`cli-${entityId}`), entityId }
    data.clients.push(client)
    changed()
    return client
  },

  /** A new invoice, numbered after the newest (§12.19): a draft, or sent at once. */
  addInvoice(entityId: EntityId, input: InvoiceInput) {
    const data = getEntityData(entityId)
    const number = Math.max(...data.invoices.map((invoice) => invoice.number)) + 1
    const stamp = nowTime()
    const invoice: Invoice = {
      ...input,
      id: nextId(`inv-${entityId}`),
      number,
      entityId,
      currency: data.currency,
      payments: [],
      events: [{ type: "created", date: data.today, time: stamp }, ...(input.sent ? [{ type: "sent" as const, date: data.today, time: stamp }] : [])],
    }
    data.invoices.push(invoice)
    changed()
    return invoice
  },

  /** Saves an edited invoice's fields (the number, payments and history stay). */
  updateInvoice(entityId: EntityId, invoiceId: string, patch: Partial<InvoiceInput>) {
    const data = getEntityData(entityId)
    const invoice = data.invoices.find((candidate) => candidate.id === invoiceId)
    if (!invoice) return
    const wasSent = invoice.sent
    Object.assign(invoice, patch)
    if (patch.sent && !wasSent) invoice.events.push({ type: "sent", date: data.today, time: nowTime() })
    changed()
  },

  /** Sends an invoice (§12.18 "Send invoice"): a draft becomes sent; a sent one gets another "sent" event. */
  sendInvoice(entityId: EntityId, invoiceId: string) {
    const data = getEntityData(entityId)
    const invoice = data.invoices.find((candidate) => candidate.id === invoiceId)
    if (!invoice) return () => undefined
    const before = invoice.sent
    const event = { type: "sent" as const, date: data.today, time: nowTime() }
    invoice.sent = true
    invoice.events.push(event)
    changed()
    return () => {
      invoice.sent = before
      invoice.events.splice(invoice.events.indexOf(event), 1)
      changed()
    }
  },

  /**
   * Records a client payment (§12.18 "Record payment", "Mark as paid"): the payment on the invoice, a "paid" event and
   * the income in the ledger, into `accountId`. Returns an undo.
   */
  recordInvoicePayment(entityId: EntityId, invoiceId: string, input: { amount: number; date: ISODay; method: PaymentMethod; accountId: string }) {
    const data = getEntityData(entityId)
    const invoice = data.invoices.find((candidate) => candidate.id === invoiceId)
    if (!invoice || input.amount <= 0) return () => undefined
    const client = data.clients.find((candidate) => candidate.id === invoice.clientId)
    const payment = { date: input.date, amount: input.amount, method: input.method }
    const event = { type: "paid" as const, date: input.date, time: nowTime() }
    const row = dataActions.addTransaction(entityId, {
      date: input.date,
      merchant: client?.name ?? "Client",
      description: `Client invoice #${invoice.number}`,
      categoryId: invoice.categoryId,
      amount: input.amount,
      accountId: input.accountId,
      method: input.method,
      invoiceId: invoice.id,
    })
    invoice.payments.push(payment)
    invoice.events.push(event)
    changed()
    return () => {
      invoice.payments.splice(invoice.payments.indexOf(payment), 1)
      invoice.events.splice(invoice.events.indexOf(event), 1)
      dataActions.removeTransactions(entityId, [row.id])
    }
  },

  /** Voids an invoice: it stays on the list (numbers never repeat) and nobody owes it. Returns an undo. */
  voidInvoice(entityId: EntityId, invoiceId: string) {
    const invoice = getEntityData(entityId).invoices.find((candidate) => candidate.id === invoiceId)
    if (!invoice) return () => undefined
    invoice.voided = true
    changed()
    return () => {
      invoice.voided = false
      changed()
    }
  },

  /** Deletes invoices with their reminders. Payments already booked stay in the ledger. Returns an undo. */
  deleteInvoices(entityId: EntityId, ids: readonly string[]) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    const invoices = data.invoices.filter((invoice) => wanted.has(invoice.id))
    const reminders = data.reminders.filter((reminder) => wanted.has(reminder.invoiceId))
    data.invoices = data.invoices.filter((invoice) => !wanted.has(invoice.id))
    data.reminders = data.reminders.filter((reminder) => !wanted.has(reminder.invoiceId))
    changed()
    return () => {
      data.invoices.push(...invoices)
      data.reminders.push(...reminders)
      changed()
    }
  },

  /** A new recurring schedule (§12.20); its first run is `nextRun`. */
  addRecurring(entityId: EntityId, input: Omit<RecurringInvoice, "id" | "entityId" | "status" | "runs" | "startedOn">) {
    const data = getEntityData(entityId)
    const suffix = entityId === "holdings" ? "" : `-${entityId.slice(0, 2).toUpperCase()}`
    const highest = Math.max(1000, ...data.recurring.map((schedule) => Number(schedule.id.match(/RINV-(\d+)/)?.[1] ?? 0)))
    const schedule: RecurringInvoice = { ...input, id: `RINV-${highest + 1}${suffix}`, entityId, status: "active", startedOn: data.today, runs: 0 }
    data.recurring.push(schedule)
    changed()
    return schedule
  },

  updateRecurring(entityId: EntityId, id: string, patch: Partial<Omit<RecurringInvoice, "id" | "entityId">>) {
    const schedule = getEntityData(entityId).recurring.find((candidate) => candidate.id === id)
    if (!schedule) return () => undefined
    const before = { ...schedule }
    Object.assign(schedule, patch)
    changed()
    return () => {
      Object.assign(schedule, before)
      changed()
    }
  },

  /** Pauses, resumes or stops a schedule. Stopping clears its next run. Returns an undo. */
  setRecurringStatus(entityId: EntityId, id: string, status: RecurringInvoice["status"]) {
    const data = getEntityData(entityId)
    const schedule = data.recurring.find((candidate) => candidate.id === id)
    if (!schedule) return () => undefined
    const before = { status: schedule.status, nextRun: schedule.nextRun }
    schedule.status = status
    if (status === "stopped") schedule.nextRun = null
    else if (!schedule.nextRun) schedule.nextRun = data.today
    changed()
    return () => {
      Object.assign(schedule, before)
      changed()
    }
  },

  /**
   * Runs a schedule now (§12.20 "Run now"): issues and sends its invoice (`invoiceFor` gives its lines) and moves the
   * next run past today. Returns the invoice and an undo.
   */
  runRecurring(entityId: EntityId, id: string, invoiceFor: (schedule: RecurringInvoice) => InvoiceInput) {
    const data = getEntityData(entityId)
    const schedule = data.recurring.find((candidate) => candidate.id === id)
    if (!schedule) return null
    const before = { nextRun: schedule.nextRun, runs: schedule.runs, status: schedule.status }
    const invoice = dataActions.addInvoice(entityId, invoiceFor(schedule))
    const interval = intervalOf(schedule)
    let next = schedule.nextRun ?? data.today
    while (next <= data.today) next = advanceRun(next, interval)
    schedule.runs = (schedule.runs ?? 0) + 1
    const ended = (schedule.end?.after !== undefined && schedule.runs >= schedule.end.after) || (schedule.end?.on !== undefined && next > schedule.end.on)
    schedule.nextRun = ended ? null : next
    if (ended) schedule.status = "stopped"
    changed()
    return {
      invoice,
      undo: () => {
        Object.assign(schedule, before)
        dataActions.deleteInvoices(entityId, [invoice.id])
      },
    }
  },

  deleteRecurring(entityId: EntityId, ids: readonly string[]) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    const removed = data.recurring.filter((schedule) => wanted.has(schedule.id))
    data.recurring = data.recurring.filter((schedule) => !wanted.has(schedule.id))
    changed()
    return () => {
      data.recurring.push(...removed)
      changed()
    }
  },

  /** Sends reminders now (§12.21 "Send now"): sent today, and each invoice's history says so. Returns an undo. */
  sendReminders(entityId: EntityId, ids: readonly string[]) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    const changes = data.reminders
      .filter((reminder) => wanted.has(reminder.id))
      .map((reminder) => {
        const before = { status: reminder.status, remindOn: reminder.remindOn }
        const invoice = data.invoices.find((candidate) => candidate.id === reminder.invoiceId)
        const event = { type: "reminder" as const, date: data.today, time: nowTime() }
        reminder.status = "sent"
        reminder.remindOn = data.today
        invoice?.events.push(event)
        return { reminder, before, invoice, event }
      })
    changed()
    return () => {
      for (const { reminder, before, invoice, event } of changes) {
        Object.assign(reminder, before)
        if (invoice) invoice.events.splice(invoice.events.indexOf(event), 1)
      }
      changed()
    }
  },

  addReminder(entityId: EntityId, input: Pick<Reminder, "invoiceId" | "remindOn" | "rule" | "channel">) {
    const data = getEntityData(entityId)
    const suffix = entityId === "holdings" ? "" : `-${entityId.slice(0, 2).toUpperCase()}`
    const highest = Math.max(1000, ...data.reminders.map((reminder) => Number(reminder.id.match(/REM-(\d+)/)?.[1] ?? 0)))
    const reminder: Reminder = { ...input, id: `REM-${highest + 1}${suffix}`, entityId, status: "scheduled" }
    data.reminders.push(reminder)
    changed()
    return reminder
  },

  /** Saves an edited reminder; a failed or sent one that is rescheduled goes back in the queue. */
  updateReminder(entityId: EntityId, id: string, patch: Partial<Pick<Reminder, "remindOn" | "rule" | "channel" | "invoiceId">>) {
    const reminder = getEntityData(entityId).reminders.find((candidate) => candidate.id === id)
    if (!reminder) return
    Object.assign(reminder, patch, { status: "scheduled" })
    changed()
  },

  deleteReminders(entityId: EntityId, ids: readonly string[]) {
    const data = getEntityData(entityId)
    const wanted = new Set(ids)
    const removed = data.reminders.filter((reminder) => wanted.has(reminder.id))
    data.reminders = data.reminders.filter((reminder) => !wanted.has(reminder.id))
    changed()
    return () => {
      data.reminders.push(...removed)
      changed()
    }
  },

  setReminderRules(entityId: EntityId, rules: ReminderRuleConfig[]) {
    const data = getEntityData(entityId)
    const before = data.reminderRules
    data.reminderRules = rules
    changed()
    return () => {
      data.reminderRules = before
      changed()
    }
  },
}

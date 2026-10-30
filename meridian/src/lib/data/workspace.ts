import { buildAccounts, buildCards, buildInstitutions } from "@/lib/data/build/banking"
import { createContext } from "@/lib/data/build/context"
import { buildBonds, buildCrypto, buildEquities, buildFno, buildFunds } from "@/lib/data/build/investments"
import { buildClients, buildInvoices, buildRecurring, buildReminderRules, buildReminders } from "@/lib/data/build/invoicing"
import { buildLedger } from "@/lib/data/build/ledger"
import { buildLoans, buildPolicies } from "@/lib/data/build/obligations"
import { buildBills, buildBudgets, buildGoals, buildSubscriptions } from "@/lib/data/build/spending"
import { buildApprovals, buildCounterparties, buildProcessing, buildTeam, type ApprovalRequest } from "@/lib/data/build/team"
import { today as clockToday } from "@/lib/data/clock"
import { workspaceDay, type ISODay } from "@/lib/data/dates"
import type { Currency, EntityId } from "@/types/entity"
import { entityIds } from "@/types/entity"
import type {
  Account,
  Bill,
  BondHolding,
  Budget,
  Card,
  Client,
  CounterpartyVolume,
  CryptoHolding,
  EquityHolding,
  FnoPosition,
  FundHolding,
  Goal,
  Institution,
  Invoice,
  Loan,
  ManualItem,
  Policy,
  ProcessingDay,
  RecurringInvoice,
  Reminder,
  ReminderRuleConfig,
  Subscription,
  TeamMember,
  Transaction,
} from "@/types/finance"

export type { ApprovalRequest }

/**
 * One entity's book (§13): every collection, built deterministically from the seed and the app clock's day. This is
 * the single source of truth — selectors derive every KPI from it, queries serve it, mutations change it.
 */
export type EntityData = {
  entityId: EntityId
  currency: Currency
  /** The workspace day it was built for. */
  today: ISODay
  /** The clock instant it was built at (for "synced 18 min ago"). */
  now: Date
  institutions: Institution[]
  accounts: Account[]
  cards: Card[]
  transactions: Transaction[]
  budgets: Budget[]
  subscriptions: Subscription[]
  bills: Bill[]
  goals: Goal[]
  loans: Loan[]
  policies: Policy[]
  equities: EquityHolding[]
  crypto: CryptoHolding[]
  funds: FundHolding[]
  bonds: BondHolding[]
  fno: FnoPosition[]
  clients: Client[]
  invoices: Invoice[]
  recurring: RecurringInvoice[]
  reminders: Reminder[]
  reminderRules: ReminderRuleConfig[]
  processing: ProcessingDay[]
  counterparties: CounterpartyVolume[]
  approvals: ApprovalRequest[]
  /** Assets and liabilities added by hand (none in the seed). */
  manual: ManualItem[]
}

export function buildEntityData(entityId: EntityId, now: Date = clockToday()): EntityData {
  const today = workspaceDay(now)
  const ctx = createContext(entityId, today, now)
  const accounts = buildAccounts(ctx)
  const cards = buildCards(ctx)
  const loans = buildLoans(ctx)
  const policies = buildPolicies(ctx)
  const clients = buildClients(ctx)
  const invoices = buildInvoices(ctx)
  const subscriptions = buildSubscriptions(ctx)
  const bills = buildBills(ctx)
  const goals = buildGoals(ctx)
  const equities = buildEquities(ctx)
  const payroll = bills.find((bill) => bill.categoryId === "payroll")!
  // The ledger is the one costly collection (≈2,000 rows): built on first read, so views that only need records
  // (another entity's approvals in the notification centre) never pay for it.
  let ledger: Transaction[] | null = null
  return {
    entityId,
    currency: ctx.currency,
    today,
    now,
    institutions: buildInstitutions(ctx),
    accounts,
    cards,
    get transactions() {
      ledger ??= buildLedger(ctx, { accounts, cards, loans, policies, invoices, clients, subscriptions, bills, goals, equities })
      return ledger
    },
    budgets: buildBudgets(ctx),
    subscriptions,
    bills,
    goals,
    loans,
    policies,
    equities,
    crypto: buildCrypto(ctx),
    funds: buildFunds(ctx),
    bonds: buildBonds(ctx),
    fno: buildFno(ctx),
    clients,
    invoices,
    recurring: buildRecurring(ctx),
    reminders: buildReminders(ctx),
    reminderRules: buildReminderRules(ctx),
    processing: buildProcessing(ctx),
    counterparties: buildCounterparties(ctx),
    approvals: buildApprovals(ctx, { amount: payroll.amount, nextDue: payroll.nextDue, requestedBy: payroll.needsApproval!.requestedBy }),
    manual: [],
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The in-memory store: one book per entity, built on first use for the clock's day. Mutations change it in place
// and bump `version`, which the query layer uses to refetch.

const books = new Map<string, EntityData>()
let teamCache: { day: ISODay; members: TeamMember[] } | null = null

/** The entity's book for the app clock's day (built once, then kept: mutations live here). */
export function getEntityData(entityId: EntityId, now: Date = clockToday()): EntityData {
  const key = `${entityId}|${workspaceDay(now)}`
  let book = books.get(key)
  if (!book) {
    book = buildEntityData(entityId, now)
    books.set(key, book)
  }
  return book
}

/** Every entity's book (cross-entity views: notifications, approvals, the team). */
export function getAllEntityData(now: Date = clockToday()) {
  return entityIds.map((entityId) => getEntityData(entityId, now))
}

/** The workspace team, shared by all entities. */
export function getTeam(now: Date = clockToday()): TeamMember[] {
  const day = workspaceDay(now)
  if (!teamCache || teamCache.day !== day) teamCache = { day, members: buildTeam(now) }
  return teamCache.members
}

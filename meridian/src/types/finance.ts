import type { ISODay } from "@/lib/data/dates"
import type { Currency, EntityId } from "@/types/entity"

/**
 * The §13 domain model. Records hold facts (balances, amounts, dates, rates); every KPI is derived from them in
 * lib/data/selectors.ts, never stored. Dates are calendar days (ISO), generated relative to the app clock.
 */

export type { ISODay }

// ---------------------------------------------------------------------------------------------------------------
// Institutions, accounts, cards

export type InstitutionKind = "bank" | "wallet"

export type Institution = {
  id: string
  entityId: EntityId
  name: string
  kind: InstitutionKind
  status: "connected" | "needs-reauth"
  /** ISO date-time of the last successful sync. */
  lastSyncedAt: string
  autoSync: boolean
}

export type AccountKind = "checking" | "savings" | "payroll" | "reserve" | "wallet"
export type AccountGroup = "bank" | "wallet"

export type Account = {
  id: string
  entityId: EntityId
  name: string
  institutionId: string
  institution: string
  kind: AccountKind
  group: AccountGroup
  /** Bank accounts: the account number (shown masked); wallets: the sign-in e-mail. */
  number: string
  iban?: string
  swift?: string
  currency: Currency
  /** Today's balance; the history is derived backwards from the ledger. */
  balance: number
  status: "active" | "frozen"
  primary: boolean
  openedOn: ISODay
  syncedAt: string
}

export type CardNetwork = "Arcus" | "Corda" | "Lumio" | "Tessera"
/** §12.8 card art themes. */
export type CardTier = "sapphire" | "graphite" | "aurum" | "pearl"

export type Card = {
  id: string
  entityId: EntityId
  nickname: string
  type: "credit" | "debit"
  network: CardNetwork
  tier: CardTier
  last4: string
  holder: string
  /** "MM/YY" */
  expiry: string
  status: "active" | "frozen"
  isDefault: boolean
  currency: Currency
  /** Credit: what is owed today, the limit and the last statement. */
  balance?: number
  limit?: number
  statementBalance?: number
  minimumDue?: number
  statementDue?: ISODay
  /** Debit: the account it draws on. Credit: the account that pays the statement. */
  linkedAccountId: string
}

// ---------------------------------------------------------------------------------------------------------------
// Ledger

export type TransactionGroup = "income" | "expense" | "transfer"

/** The cash-flow role of a category (§12.2 "category under name"). */
export type CategoryKind =
  | "Sales"
  | "Services"
  | "Interest & other"
  | "Fixed cost"
  | "Variable cost"
  | "Financing"
  | "Team spend"
  | "Transfer"

/** Finance overview's three revenue streams (§12.1 Yearly report). */
export type RevenueStream = "products" | "services" | "interest"

export type CategoryId =
  // income
  | "enterprise-subscriptions"
  | "implementation-fees"
  | "advisory-services"
  | "consulting-projects"
  | "treasury-interest"
  | "partner-referrals"
  | "dividends"
  | "refunds"
  // business expenses
  | "payroll"
  | "office-rent"
  | "utilities"
  | "software"
  | "insurance"
  | "loan-repayments"
  | "vendor-purchases"
  | "professional-services"
  | "cloud-hosting"
  | "marketing"
  | "taxes-fees"
  // team spend (budgeted, §12.5–§12.6)
  | "food"
  | "bills"
  | "shopping"
  | "transport"
  | "entertainment"
  | "miscellaneous"
  // transfers
  | "internal-transfer"
  | "card-payment"
  | "savings-goal"
  | "investment"

export type BudgetCategoryId = "food" | "bills" | "shopping" | "transport" | "entertainment" | "miscellaneous"

export type PaymentMethod = "Bank transfer" | "Wallet" | "Auto pay" | "Card" | "Cash"

export type TransactionStatus = "completed" | "pending" | "failed"

export type Transaction = {
  id: string
  entityId: EntityId
  date: ISODay
  /** "HH:MM", orders the day's rows. */
  time: string
  /** Counterparty: merchant, client, employee group, lender. */
  merchant: string
  /** What it was, e.g. "Client invoice #5098", "October payroll". */
  description: string
  categoryId: CategoryId
  group: TransactionGroup
  /** Signed: + money in, − money out. */
  amount: number
  currency: Currency
  /** An account id (acc-…) or a card id (card-…). */
  accountId: string
  method: PaymentMethod
  status: TransactionStatus
  flagged?: boolean
  note?: string
  tags?: string[]
  /** A receipt attached in the detail or add sheet (§12.4): the file's name, size and type; kept in memory only. */
  receipt?: { name: string; size: number; type: string }
  invoiceId?: string
  loanId?: string
  policyId?: string
  subscriptionId?: string
  billId?: string
  holdingId?: string
}

// ---------------------------------------------------------------------------------------------------------------
// Spending, budgets, subscriptions, bills, goals

export type Budget = {
  entityId: EntityId
  categoryId: BudgetCategoryId
  /** This month's limit. */
  limit: number
  /** Limits of earlier months, oldest first, keyed by month ("2026-05"). */
  history: { month: string; limit: number }[]
}

export type Subscription = {
  id: string
  entityId: EntityId
  name: string
  categoryId: BudgetCategoryId
  amount: number
  cadence: "Monthly" | "Yearly"
  /** Day of the month it renews on. */
  renewalDay: number
  nextRenewal: ISODay
  accountId: string
  businessUse: boolean
  /** A reminder before each renewal (§12.5 "Cancel reminder" turns it off); on unless set to false. */
  reminder?: boolean
}

export type Bill = {
  id: string
  entityId: EntityId
  name: string
  payee: string
  categoryId: CategoryId
  amount: number
  /** Monthly, on this day of the month. */
  dayOfMonth: number
  nextDue: ISODay
  accountId: string
  autopay: boolean
  /** Payroll batches wait for an approver (§10.4). */
  needsApproval?: { requestedBy: string }
}

export type Goal = {
  id: string
  entityId: EntityId
  name: string
  target: number
  accountId: string
  /** Oldest first; `saved` is their sum. */
  contributions: { date: ISODay; amount: number }[]
}

// ---------------------------------------------------------------------------------------------------------------
// Obligations

export type LoanType = "Home loan" | "Vehicle loan" | "Personal loan" | "Education loan" | "Credit card EMI"

export type Loan = {
  id: string
  entityId: EntityId
  type: LoanType
  lender: string
  /** Original amount, derived from the instalment so the schedule is exact. */
  principal: number
  /** APR in percent. */
  rate: number
  termMonths: number
  /** Instalments already paid. */
  paidMonths: number
  emi: number
  /** The next unpaid instalment (in the past when overdue). */
  nextDue: ISODay
  accountId: string
  autopay: boolean
  /** Extra principal paid on top of the instalments (§12.16 prepayments), oldest first; `afterMonth` = instalments paid by then. */
  prepayments?: { date: ISODay; amount: number; afterMonth: number }[]
}

export type PolicyType = "Health" | "Life" | "Vehicle" | "Home" | "Travel"
export type PremiumFrequency = "monthly" | "quarterly" | "yearly"

export type Policy = {
  id: string
  entityId: EntityId
  type: PolicyType
  insurer: string
  policyNumber: string
  premium: number
  frequency: PremiumFrequency
  coverage: number
  nextDue: ISODay
  startedOn: ISODay
  autopay: boolean
  lapsed: boolean
  beneficiaries: string[]
  accountId: string
  /** Day of the month autopay takes the premium (§12.15 "Set autopay"); the due date's day when not set. */
  autopayDay?: number
}

// ---------------------------------------------------------------------------------------------------------------
// Investments

/**
 * A buy (quantity > 0) or sell (< 0) of a holding at a price. A holding without `trades` was opened with one buy of
 * its whole quantity at its average price on `purchasedOn`; the first trade booked on it writes that buy down first.
 */
export type Trade = { date: ISODay; quantity: number; price: number }

/** "Tell me when the price crosses …" (§12.9 row action "Set alert"). */
export type PriceAlert = { direction: "above" | "below"; price: number; createdOn: ISODay }

export type EquitySector = "Technology" | "Telecommunication" | "ETF" | "Healthcare" | "Other"

export type EquityHolding = {
  id: string
  entityId: EntityId
  name: string
  ticker: string
  sector: EquitySector
  /** ISO 3166 alpha-2. */
  country: string
  quantity: number
  avgPrice: number
  price: number
  prevClose: number
  purchasedOn: ISODay
  trades?: Trade[]
  alert?: PriceAlert
}

export type CryptoCategory = "Blue chip" | "Alt coins" | "DeFi" | "Meme coins"

export type CryptoHolding = {
  id: string
  entityId: EntityId
  name: string
  symbol: string
  category: CryptoCategory
  quantity: number
  avgPrice: number
  price: number
  /** 24 hours ago. */
  prevClose: number
  purchasedOn: ISODay
  trades?: Trade[]
  alert?: PriceAlert
}

export type FundCategory = "Equity" | "Hybrid" | "Index" | "International" | "Debt"
export type FundSector = "Technology" | "Financial services" | "FMCG" | "Corporate debt" | "Other"

export type FundHolding = {
  id: string
  entityId: EntityId
  name: string
  amc: string
  category: FundCategory
  sector: FundSector
  units: number
  avgNav: number
  nav: number
  prevNav: number
  /** Monthly SIP amount, or null; a paused SIP keeps its amount and date. */
  sip: { amount: number; nextDate: ISODay; paused?: boolean } | null
  purchasedOn: ISODay
  /** Units bought (> 0) or redeemed (< 0) at a NAV. */
  trades?: Trade[]
}

export type BondType = "Treasury bill" | "Government bond" | "Municipal bond" | "Corporate bond" | "Inflation-linked" | "Zero-coupon"
export type BondRating = "AAA" | "AA" | "A" | "BBB" | "BB"
export type PayoutType = "Half-yearly" | "Quarterly" | "Yearly" | "At maturity"

export type BondHolding = {
  id: string
  entityId: EntityId
  name: string
  issuer: string
  type: BondType
  rating: BondRating
  /** Face value held. */
  face: number
  invested: number
  /** Today's market value. */
  value: number
  /** Annual coupon in percent (0 for bills and zero-coupon). */
  coupon: number
  /** Yield to maturity in percent; implied for discount instruments. */
  yield: number
  payout: PayoutType
  units: number
  maturity: ISODay
  /** Next coupon or redemption. */
  nextPayout: ISODay
  purchasedOn: ISODay
}

export type FnoSegment = "Index" | "Stock" | "Commodity" | "Currency"

export type FnoPosition = {
  id: string
  entityId: EntityId
  contract: string
  underlying: string
  segment: FnoSegment
  instrument: "option" | "future"
  optionType?: "CE" | "PE"
  strike?: number
  direction: "long" | "short"
  lots: number
  lotSize: number
  avgPrice: number
  ltp: number
  prevClose: number
  expiry: ISODay
  /** When the position was opened. */
  openedOn: ISODay
  /** Square off automatically at this price (§12.11 "Set stop-loss"). */
  stopLoss?: number
}

/** A market quote (watchlists, sparklines): base price, previous close and an intraday path ending at the price. */
export type Quote = {
  symbol: string
  name: string
  price: number
  prevClose: number
  intraday: number[]
}

export type WatchItem = { symbol: string; name: string; kind: "equity" | "crypto" | "fund" }

/** Open-interest change by instrument (F&O market data). */
export type OiChange = { instrument: string; contract: string; change: number }

// ---------------------------------------------------------------------------------------------------------------
// Invoicing

export type Client = {
  id: string
  entityId: EntityId
  name: string
  contact: string
  role: string
  email: string
  phone: string
  address: string
  country: string
}

export type InvoiceItem = { name: string; description: string; hours: number; rate: number }
export type InvoicePayment = { date: ISODay; amount: number; method: PaymentMethod }
export type InvoiceEvent = { type: "created" | "sent" | "viewed" | "reminder" | "paid"; date: ISODay; time: string }

export type Invoice = {
  id: string
  /** Shown as "#5099". */
  number: number
  entityId: EntityId
  clientId: string
  /** Which revenue category the work belongs to (its payments land there in the ledger). */
  categoryId: CategoryId
  issuedOn: ISODay
  dueOn: ISODay
  items: InvoiceItem[]
  /** Percent. */
  discount: number
  /** Percent. */
  tax: number
  currency: Currency
  sent: boolean
  payments: InvoicePayment[]
  events: InvoiceEvent[]
  salesperson: string
  note: string
  /** Voided invoices stay on the list (numbers never repeat) but are owed by no one. */
  voided?: boolean
  /** Payment details printed on the invoice (§12.18 "Bill to"); the entity's primary account when not set. */
  billTo?: { bank: string; country: string; iban: string; swift: string }
}

export type RecurringFrequency = "Weekly" | "Every 10 days" | "Monthly" | "Quarterly" | "Yearly" | "Custom"

export type RecurringInvoice = {
  id: string
  entityId: EntityId
  clientId: string
  frequency: RecurringFrequency
  amount: number
  status: "active" | "paused" | "stopped"
  startedOn: ISODay
  /** Null when stopped. */
  nextRun: ISODay | null
  /** Off: each run waits for "Run now" (and shows as an overdue run once its date passes, D27). */
  autoSend: boolean
  /** A "Custom" frequency's interval (every N days / weeks / months). */
  interval?: { count: number; unit: "day" | "week" | "month" }
  /** When the schedule ends: after N runs or on a date; never when not set. */
  end?: { after?: number; on?: ISODay }
  /** Payment terms of the invoices it issues, in days. */
  terms?: number
  /** The invoice whose line items each run copies; otherwise one line for the amount. */
  templateNumber?: number
  /** Invoices issued so far (counts towards `end.after`). */
  runs?: number
}

export type ReminderRule = "3 days before" | "7 days before" | "On due date" | "3 days after (overdue)" | "Custom date"

export type Reminder = {
  id: string
  entityId: EntityId
  invoiceId: string
  remindOn: ISODay
  rule: ReminderRule
  channel: "email" | "sms"
  status: "scheduled" | "sent" | "failed"
}

/** A reminder rule (§12.21 "Reminder rules"): when, how and with which template reminders are scheduled. */
export type ReminderRuleConfig = {
  id: string
  /** Days relative to the due date: negative before, 0 on, positive after. */
  offset: number
  channel: Reminder["channel"]
  template: "friendly" | "firm" | "final"
  enabled: boolean
}

// ---------------------------------------------------------------------------------------------------------------
// Team, processing, insights

export type TeamRole = "Owner" | "Admin" | "Approver" | "Analyst" | "Viewer"

export type TeamMember = {
  id: string
  name: string
  email: string
  role: TeamRole
  entityId: EntityId
  /** null = no approval rights, "unlimited" = any amount. */
  approvalLimit: number | "unlimited" | null
  twoFactor: boolean
  status: "active" | "invited" | "suspended"
  /** ISO date-time. */
  lastActiveAt: string | null
}

/**
 * An asset or liability added by hand on the Net worth page (§12.3 "Add asset" / "Add liability"): a property, a
 * private loan — anything no account or book holds. It counts in net worth from the day it was added.
 */
export type ManualItem = {
  id: string
  entityId: EntityId
  kind: "asset" | "liability"
  name: string
  institution: string
  /** Assets: the allocation class it joins ("other" folds into the donut's neutral slice); liabilities: loan or card. */
  category: "funds" | "bonds" | "cash" | "equities" | "crypto" | "other" | "loan" | "card"
  amount: number
  /** Liabilities: the monthly payment, if any. */
  monthly?: number
  addedOn: ISODay
}

/** Payments the workspace processes for its customers, per day and channel (§12.1 payment widgets). */
export type ProcessingDay = { date: ISODay; card: number; bank: number; wallet: number; volume: number }

/**
 * A counterparty that carries part of one payment channel. Its counts are not stored: they are split from the
 * processing days (lib/data/selectors/insights.ts), so the counterparties add up to the payments processed.
 */
export type CounterpartyVolume = {
  id: string
  name: string
  category: string
  channel: "card" | "bank" | "wallet"
  /** Share of the channel today, 0–1; the channel's last counterparty takes what the others leave. */
  share: number
  /** How the share moves per 30 days (+ gaining, − losing). */
  drift: number
}

export type InsightSpan = { text: string; strong?: boolean } | { money: number; strong?: boolean; currency?: Currency }

export type Insight = {
  id: string
  /** The page it belongs on. */
  page: "finance" | "cash-flow" | "monthly-analytics"
  spans: InsightSpan[]
  /** The question "Why?" asks Ask Meridian. */
  prompt: string
}

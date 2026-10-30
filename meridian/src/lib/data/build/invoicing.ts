import type { BuildContext } from "@/lib/data/build/context"
import { createRng, money } from "@/lib/data/seed"
import type {
  CategoryId,
  Client,
  Invoice,
  InvoiceEvent,
  InvoiceItem,
  PaymentMethod,
  RecurringFrequency,
  RecurringInvoice,
  Reminder,
  ReminderRule,
  ReminderRuleConfig,
} from "@/types/finance"

/**
 * Clients, invoices, recurring schedules and reminders (§12.17–§12.21). Every client and person is invented; e-mail
 * domains are reserved `.example` names and phone numbers use the 555-01xx range kept for fiction. Line totals are
 * hours × rate, tax is a labelled percentage (D26) and a balance is total − payments (D25: overpaid → credit).
 */

type ClientSeed = [name: string, contact: string, role: string, city: string]

const clientSeeds: ClientSeed[] = [
  ["Kestrel Robotics", "Dana Whitcombe", "Head of Operations", "6975 Cedar Bend, Sacramento, CA 95814"],
  ["Lumen Atelier", "Ravi Anand", "Creative Director", "18 Mercer Row, Portland, OR 97205"],
  ["Brightwater Clinics", "Ellen Marsh", "Practice Manager", "402 Harbour Way, Tampa, FL 33602"],
  ["Fernhill Studio", "Jonas Albrecht", "Founder", "77 Linden Court, Austin, TX 78701"],
  ["Tallow & Finch", "Maya Okonkwo", "Finance Lead", "9 Quay Street, Boston, MA 02110"],
  ["Cindervale Foods", "Pietro Lanza", "Procurement Manager", "1200 Mill Road, Columbus, OH 43215"],
  ["Halden Freight", "Sigrid Holm", "Controller", "55 Dockside Ave, Seattle, WA 98101"],
  ["Osprey Logistics", "Tariq Bello", "Logistics Director", "310 Gateway Blvd, Denver, CO 80202"],
  ["Arbor & Vale", "Clara Benoit", "Managing Partner", "26 Elm Terrace, Raleigh, NC 27601"],
  ["Pellucid Labs", "Henrik Sato", "CTO", "8 Foundry Lane, San Jose, CA 95113"],
  ["Marisol Dental", "Lucia Ortega", "Office Manager", "140 Plaza Real, Phoenix, AZ 85004"],
  ["Greyline Security", "Marcus Fenwick", "VP Finance", "61 Bastion Street, Chicago, IL 60602"],
  ["Solano Vineyards", "Inez Carvalho", "Owner", "2 Ridge Road, Napa, CA 94559"],
  ["Copperleaf Media", "Abe Kowalski", "Producer", "415 Reel Street, Atlanta, GA 30303"],
  ["Ironbark Construction", "Gwen Talbot", "Project Controller", "99 Girder Way, Dallas, TX 75201"],
  ["Zephyrine Drones", "Kofi Mensah", "Operations Lead", "12 Hangar Drive, Reno, NV 89501"],
  ["Bluebell Learning", "Rosa Lindgren", "Programme Director", "73 Campus Loop, Madison, WI 53703"],
  ["Cobble Lane Bakery", "Teddy Hughes", "Owner", "5 Cobble Lane, Burlington, VT 05401"],
  ["Thornbury Legal", "Alina Petrova", "Practice Director", "300 Court Square, Richmond, VA 23219"],
  ["Wavecrest Hotels", "Noel Ferreira", "Group Controller", "1 Seafront Parade, San Diego, CA 92101"],
  ["Redfern Optics", "Hana Kobayashi", "Purchasing Manager", "47 Lens Street, Rochester, NY 14604"],
  ["Saltmarsh Brewing", "Callum Reid", "Co-founder", "88 Wharf Road, Charleston, SC 29401"],
  ["Juniper Analytics", "Priya Desai", "Head of Data", "640 Signal Ave, Minneapolis, MN 55401"],
  ["Amberly Hospitality", "Olivia Brandt", "Finance Manager", "21 Amber Court, Nashville, TN 37201"],
  ["Starling Textiles", "Yusuf Demir", "Sourcing Lead", "17 Loom Street, Providence, RI 02903"],
]

const slug = (name: string) => name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "")

export function buildClients(ctx: BuildContext): Client[] {
  return clientSeeds.map(([name, contact, role, address], index) => {
    const first = contact.split(" ")[0].toLowerCase()
    return {
      id: ctx.id("cli", slug(name)),
      entityId: ctx.entityId,
      name,
      contact,
      role,
      email: `${first}@${slug(name)}.example`,
      phone: `+1 (555) 01${String(10 + index).padStart(2, "0")}-${String(4100 + index * 37).slice(-4)}`,
      address,
      country: "United States",
    }
  })
}

type PaymentPlan = "none" | "full" | [amount: number, daysAgo: number] | "over"

type InvoiceSeed = {
  /** Offset from the entity's newest number (0 = #5099 for Holdings). */
  offset: number
  client: string
  category: CategoryId
  issuedAgo: number
  /** Due relative to today (negative = past due). */
  dueIn: number
  items: [name: string, description: string, hours: number, rate: number][]
  tax: number
  discount?: number
  /** Full payments land this many days ago. */
  paidAgo?: number
  plan: PaymentPlan
  sent: boolean
  viewedAgo?: number[]
}

const invoiceSeeds: InvoiceSeed[] = [
  {
    offset: 0, client: "Kestrel Robotics", category: "consulting-projects", issuedAgo: 30, dueIn: 3, tax: 15, plan: "none", sent: true, viewedAgo: [26, 0],
    items: [
      ["Discovery workshop", "Process mapping with the operations team", 8, 150],
      ["Automation build", "Warehouse picking workflow, phase 1", 12, 120],
      ["QA & handover", "Acceptance testing and runbook", 4, 120],
    ],
  },
  { offset: 1, client: "Lumen Atelier", category: "advisory-services", issuedAgo: 34, dueIn: -4, tax: 15, plan: "full", paidAgo: 6, sent: true, viewedAgo: [31], items: [["Treasury advisory", "Quarterly cash-position review", 16, 150]] },
  { offset: 2, client: "Brightwater Clinics", category: "implementation-fees", issuedAgo: 42, dueIn: -12, tax: 8, plan: "none", sent: true, viewedAgo: [40], items: [["Billing system rollout", "Configuration across four clinics", 30, 150]] },
  { offset: 3, client: "Fernhill Studio", category: "advisory-services", issuedAgo: 2, dueIn: 28, tax: 15, plan: "none", sent: false, items: [["Budget planning", "FY2027 planning sessions", 12, 150]] },
  { offset: 4, client: "Tallow & Finch", category: "enterprise-subscriptions", issuedAgo: 1, dueIn: 29, tax: 15, plan: "none", sent: false, items: [["Platform licence", "Annual seat licence, 10 seats", 10, 250]] },
  { offset: 5, client: "Cindervale Foods", category: "implementation-fees", issuedAgo: 40, dueIn: -10, tax: 15, plan: [1500, 8], sent: true, viewedAgo: [38], items: [["Integration work", "ERP connector and data mapping", 30, 120]] },
  { offset: 6, client: "Osprey Logistics", category: "consulting-projects", issuedAgo: 24, dueIn: 6, tax: 0, plan: "none", sent: true, viewedAgo: [20], items: [["Route analytics", "Fleet utilisation study", 12, 120], ["Reporting pack", "Monthly dashboard templates", 4, 125]] },
  { offset: 7, client: "Halden Freight", category: "enterprise-subscriptions", issuedAgo: 45, dueIn: -15, tax: 15, plan: "none", sent: true, viewedAgo: [44], items: [["Platform licence", "Quarterly licence, 8 seats", 8, 275]] },
  { offset: 8, client: "Marisol Dental", category: "advisory-services", issuedAgo: 50, dueIn: -20, tax: 15, plan: "full", paidAgo: 18, sent: true, items: [["Cash-flow review", "Practice cash-flow forecast", 9, 150]] },
  { offset: 9, client: "Pellucid Labs", category: "implementation-fees", issuedAgo: 52, dueIn: -22, tax: 15, plan: "none", sent: true, viewedAgo: [50], items: [["Data platform setup", "Warehouse, pipelines and access", 40, 130]] },
  { offset: 10, client: "Arbor & Vale", category: "consulting-projects", issuedAgo: 55, dueIn: -25, tax: 15, plan: "over", paidAgo: 27, sent: true, items: [["Partner reporting", "Fee-share reporting model", 16, 125]] },
  { offset: 11, client: "Greyline Security", category: "enterprise-subscriptions", issuedAgo: 58, dueIn: -28, tax: 15, plan: [2000, 20], sent: true, viewedAgo: [55], items: [["Platform licence", "Half-year licence, 12 seats", 12, 325]] },
  { offset: 12, client: "Solano Vineyards", category: "advisory-services", issuedAgo: 60, dueIn: -30, tax: 15, plan: "full", paidAgo: 33, sent: true, items: [["Harvest finance plan", "Working-capital plan", 10, 160]] },
  { offset: 13, client: "Copperleaf Media", category: "consulting-projects", issuedAgo: 63, dueIn: -33, tax: 15, plan: "none", sent: true, viewedAgo: [60], items: [["Production budgeting", "Budget model for two series", 20, 140]] },
  { offset: 14, client: "Ironbark Construction", category: "implementation-fees", issuedAgo: 66, dueIn: -36, tax: 15, plan: "none", sent: true, viewedAgo: [64], items: [["Job-costing rollout", "Cost codes and site reporting", 40, 160]] },
  { offset: 15, client: "Zephyrine Drones", category: "consulting-projects", issuedAgo: 70, dueIn: -40, tax: 15, plan: "full", paidAgo: 41, sent: true, items: [["Unit economics", "Per-flight cost model", 18, 150]] },
  { offset: 16, client: "Bluebell Learning", category: "enterprise-subscriptions", issuedAgo: 75, dueIn: -45, tax: 15, plan: "full", paidAgo: 40, sent: true, items: [["Platform licence", "Annual licence, 8 seats", 8, 237.5]] },
  { offset: 17, client: "Cobble Lane Bakery", category: "advisory-services", issuedAgo: 80, dueIn: -50, tax: 15, plan: "full", paidAgo: 48, sent: true, items: [["Bookkeeping setup", "Chart of accounts and bank feeds", 6, 150]] },
  { offset: 18, client: "Thornbury Legal", category: "consulting-projects", issuedAgo: 85, dueIn: -55, tax: 15, plan: "full", paidAgo: 53, sent: true, items: [["Matter profitability", "Fee and time analysis", 22, 150]] },
  { offset: 19, client: "Wavecrest Hotels", category: "implementation-fees", issuedAgo: 95, dueIn: -65, tax: 15, plan: "none", sent: true, viewedAgo: [90], items: [["Property rollout", "Three hotels on the new ledger", 32, 150]] },
  { offset: 20, client: "Redfern Optics", category: "enterprise-subscriptions", issuedAgo: 95, dueIn: -65, tax: 15, plan: "full", paidAgo: 60, sent: true, items: [["Platform licence", "Annual licence, 10 seats", 10, 260]] },
  { offset: 21, client: "Saltmarsh Brewing", category: "advisory-services", issuedAgo: 100, dueIn: -70, tax: 15, plan: "full", paidAgo: 72, sent: true, items: [["Tax planning", "Excise and sales-tax review", 8, 150]] },
  { offset: 22, client: "Juniper Analytics", category: "consulting-projects", issuedAgo: 20, dueIn: 10, tax: 15, plan: "none", sent: true, viewedAgo: [18], items: [["Forecasting model", "Revenue forecast and scenarios", 25, 140]] },
  { offset: 23, client: "Amberly Hospitality", category: "implementation-fees", issuedAgo: 16, dueIn: 14, tax: 15, plan: [1000, 5], sent: true, viewedAgo: [15], items: [["Payroll integration", "Rota and payroll export", 20, 145]] },
  { offset: 24, client: "Starling Textiles", category: "enterprise-subscriptions", issuedAgo: 12, dueIn: 18, tax: 15, plan: "none", sent: true, viewedAgo: [11], items: [["Platform licence", "Quarterly licence, 7 seats", 7, 300]] },
]

const salespeople = ["Hollis Grant", "Ines Calloway", "Soren Adler"]

/** Total of an invoice: items, then discount, then tax — the same maths the selectors use. */
export function invoiceTotal(items: InvoiceItem[], discount: number, tax: number) {
  const subtotal = money(items.reduce((sum, item) => sum + item.hours * item.rate, 0))
  const discounted = money(subtotal * (1 - discount / 100))
  return money(discounted + money((discounted * tax) / 100))
}

export function buildInvoices(ctx: BuildContext): Invoice[] {
  const rng = ctx.rng("invoices")
  const methods: PaymentMethod[] = ["Bank transfer", "Bank transfer", "Wallet"]
  return invoiceSeeds.map((seed) => {
    const number = ctx.profile.lastInvoice - seed.offset
    const items: InvoiceItem[] = seed.items.map(([name, description, hours, rate]) => ({
      name,
      description,
      hours,
      rate: ctx.profile.scale === 1 ? rate : Math.max(10, Math.round(rate * ctx.profile.scale)),
    }))
    const discount = seed.discount ?? 0
    const total = invoiceTotal(items, discount, seed.tax)
    const method = rng.pick(methods)
    const payments =
      seed.plan === "full"
        ? [{ date: ctx.day(-seed.paidAgo!), amount: total, method }]
        : seed.plan === "over"
          ? [{ date: ctx.day(-seed.paidAgo!), amount: money(total + ctx.amount(78)), method }]
          : Array.isArray(seed.plan)
            ? [{ date: ctx.day(-seed.plan[1]), amount: ctx.amount(seed.plan[0]), method }]
            : []
    const events: InvoiceEvent[] = [{ type: "created", date: ctx.day(-seed.issuedAgo), time: "09:12" }]
    if (seed.sent) events.push({ type: "sent", date: ctx.day(-seed.issuedAgo), time: "09:40" })
    for (const daysAgo of seed.viewedAgo ?? []) {
      events.push({ type: "viewed", date: ctx.day(-daysAgo), time: daysAgo === 0 ? viewedTimeToday(ctx) : "14:05" })
    }
    for (const payment of payments) events.push({ type: "paid", date: payment.date, time: "11:20" })
    events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

    return {
      id: ctx.id("inv", number),
      number,
      entityId: ctx.entityId,
      clientId: ctx.id("cli", slug(seed.client)),
      categoryId: seed.category,
      issuedOn: ctx.day(-seed.issuedAgo),
      dueOn: ctx.day(seed.dueIn),
      items,
      discount,
      tax: seed.tax,
      currency: ctx.currency,
      sent: seed.sent,
      payments,
      events,
      salesperson: salespeople[seed.offset % salespeople.length],
      note: "Thanks for your business.",
    }
  })
}

/** "Viewed today" happens a few hours before the clock (the notification centre says so). */
function viewedTimeToday(ctx: BuildContext) {
  const viewed = new Date(ctx.now.getTime() - 290 * 60_000)
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/New_York" }).format(viewed)
}

type RecurringSeed = [client: string, frequency: RecurringFrequency, amount: number, status: RecurringInvoice["status"], nextIn: number | null, startedAgo: number, autoSend: boolean]

/**
 * Every next run is relative to today (D27). Brightwater's quarterly run waits for someone to press "Run now" (auto-send
 * off) and its date passed two days ago: the one "Overdue run" of the list.
 */
const recurringSeeds: RecurringSeed[] = [
  ["Kestrel Robotics", "Monthly", 2511.6, "active", 4, 400, true],
  ["Lumen Atelier", "Weekly", 1667.5, "active", 2, 210, true],
  ["Brightwater Clinics", "Quarterly", 3928.32, "active", -2, 520, false],
  ["Osprey Logistics", "Yearly", 3082, "paused", 61, 700, false],
  ["Halden Freight", "Every 10 days", 1766.4, "stopped", null, 160, false],
  ["Juniper Analytics", "Monthly", 3277.5, "active", 9, 90, true],
]

export function buildRecurring(ctx: BuildContext): RecurringInvoice[] {
  return recurringSeeds.map(([client, frequency, amount, status, nextIn, startedAgo, autoSend], index) => ({
    id: `RINV-${1001 + index}${ctx.entityId === "holdings" ? "" : `-${ctx.entityId.slice(0, 2).toUpperCase()}`}`,
    entityId: ctx.entityId,
    clientId: ctx.id("cli", slug(client)),
    frequency,
    amount: ctx.amount(amount),
    status,
    startedOn: ctx.day(-startedAgo),
    nextRun: nextIn === null ? null : ctx.day(nextIn),
    autoSend,
    terms: 30,
  }))
}

/** The reminder rules (§12.21): a friendly note a week and three days before, a firm one on the day, an SMS after. */
export function buildReminderRules(ctx: BuildContext): ReminderRuleConfig[] {
  const rules: [offset: number, channel: ReminderRuleConfig["channel"], template: ReminderRuleConfig["template"], enabled: boolean][] = [
    [-7, "email", "friendly", true],
    [-3, "email", "friendly", true],
    [0, "email", "firm", true],
    [3, "sms", "final", false],
  ]
  return rules.map(([offset, channel, template, enabled], index) => ({ id: `${ctx.entityId}-rule-${index + 1}`, offset, channel, template, enabled }))
}

type ReminderSeed = [offset: number, rule: ReminderRule, remindIn: number, channel: Reminder["channel"], status: Reminder["status"]]

/** Two reminders go out today (the sidebar's "2 today"). */
const reminderSeeds: ReminderSeed[] = [
  [0, "3 days before", 0, "email", "scheduled"],
  [6, "7 days before", -1, "email", "sent"],
  [2, "3 days after (overdue)", -9, "email", "sent"],
  [22, "On due date", 10, "email", "scheduled"],
  [9, "Custom date", 0, "sms", "scheduled"],
  [13, "3 days after (overdue)", -30, "sms", "failed"],
  [24, "3 days before", 15, "email", "scheduled"],
]

export function buildReminders(ctx: BuildContext): Reminder[] {
  return reminderSeeds.map(([offset, rule, remindIn, channel, status], index) => ({
    id: `REM-${1001 + index}${ctx.entityId === "holdings" ? "" : `-${ctx.entityId.slice(0, 2).toUpperCase()}`}`,
    entityId: ctx.entityId,
    invoiceId: ctx.id("inv", ctx.profile.lastInvoice - offset),
    remindOn: ctx.day(remindIn),
    rule,
    channel,
    status,
  }))
}

/** Older client payments that pre-date the invoice list, for the ledger's history (numbers below the list's). */
export function olderInvoiceNumbers(ctx: BuildContext, count: number) {
  const rng = createRng(ctx.entityId, "older-invoices")
  const firstListed = ctx.profile.lastInvoice - invoiceSeeds.length + 1
  return Array.from({ length: count }, (_, index) => ({
    number: firstListed - 1 - index,
    client: clientSeeds[rng.int(0, clientSeeds.length - 1)][0],
  }))
}

import type { BuildContext } from "@/lib/data/build/context"
import { addDays, diffDays, type ISODay } from "@/lib/data/dates"
import { money } from "@/lib/data/seed"
import { siteConfig } from "@/lib/site-config"
import type { Currency, EntityId } from "@/types/entity"
import type { CounterpartyVolume, ProcessingDay, TeamMember, TeamRole } from "@/types/finance"

/**
 * The workspace team (§12.1 "Team & access", shared by all entities), the payment-processing statistics the finance
 * overview's payment widgets show, and approval requests (§10.4). Everyone here is invented.
 */

type MemberSeed = [name: string, role: TeamRole, entity: EntityId, limit: number | "unlimited" | null, twoFactor: boolean, status: TeamMember["status"], activeMinutesAgo: number | null]

const memberSeeds: MemberSeed[] = [
  ["Hollis Grant", "Owner", "holdings", "unlimited", true, "active", 35],
  ["Avery Lund", "Admin", "holdings", "unlimited", true, "active", 0],
  ["Ines Calloway", "Approver", "holdings", 50_000, true, "active", 12],
  ["Mateo Brandt", "Approver", "europe", 25_000, true, "active", 38],
  ["Soren Adler", "Admin", "capital", "unlimited", true, "active", 140],
  ["Nadia Okafor", "Approver", "capital", 50_000, true, "active", 260],
  ["Theo Lindqvist", "Analyst", "europe", null, true, "active", 75],
  ["Camille Duret", "Approver", "europe", 10_000, false, "active", 1440 + 120],
  ["Rafael Moreno", "Analyst", "holdings", null, true, "active", 22],
  ["Yuki Tanabe", "Analyst", "capital", null, true, "active", 300],
  ["Leah Whitfield", "Viewer", "holdings", null, false, "active", 2 * 1440],
  ["Omar Haddad", "Analyst", "holdings", null, true, "active", 55],
  ["Greta Holm", "Viewer", "europe", null, false, "invited", null],
  ["Felix Hartmann", "Admin", "europe", "unlimited", true, "active", 410],
  ["Amara Nwosu", "Analyst", "holdings", null, true, "active", 3 * 1440],
  ["Jonah Pierce", "Viewer", "capital", null, false, "suspended", 41 * 1440],
  ["Elif Kaya", "Approver", "holdings", 15_000, true, "active", 95],
  ["Marcus Bell", "Viewer", "holdings", null, true, "active", 6 * 1440],
  ["Saanvi Kapoor", "Analyst", "capital", null, true, "active", 180],
  ["Lucas Ferreira", "Analyst", "europe", null, false, "invited", null],
  ["Hannah Voss", "Viewer", "europe", null, true, "active", 9 * 1440],
  ["Tomasz Nowak", "Analyst", "holdings", null, true, "active", 1440 + 300],
  ["Bea Castillo", "Viewer", "capital", null, false, "invited", null],
  ["Owen Mercer", "Viewer", "holdings", null, false, "suspended", 63 * 1440],
  ["Zara Quinn", "Analyst", "capital", null, true, "active", 520],
]

export function buildTeam(now: Date): TeamMember[] {
  return memberSeeds.map(([name, role, entityId, approvalLimit, twoFactor, status, minutes]) => {
    const [first, last] = name.toLowerCase().split(" ")
    return {
      id: `mem-${first}-${last}`,
      name,
      email: `${first}.${last}@${siteConfig.emailDomain}`,
      role,
      entityId,
      approvalLimit,
      twoFactor,
      status,
      lastActiveAt: minutes === null ? null : new Date(now.getTime() - minutes * 60_000).toISOString(),
    }
  })
}

/**
 * Payments processed per day and channel over the last 300 days: about 820 a day this month (11.97K card · 7.14K bank
 * transfer · 3.91K wallet over 28 days) and $175K of volume, growing a few percent a month.
 */
export function buildProcessing(ctx: BuildContext): ProcessingDay[] {
  const rng = ctx.rng("processing")
  const days: ProcessingDay[] = []
  const start = addDays(ctx.today, -299)
  for (let offset = 0; offset < 300; offset++) {
    const date = addDays(start, offset)
    const monthsAgo = Math.max(0, -diffDays(date, ctx.today) / 30.4)
    const trend = (1 - 0.045 * monthsAgo) * (monthsAgo < 1 ? 0.94 : 1)
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    const weekly = weekday === 0 || weekday === 6 ? 0.72 : 1.08
    const base = ctx.profile.scale * trend * weekly
    days.push({
      date,
      card: Math.round(427 * base * rng.between(0.9, 1.1)),
      bank: Math.round(255 * base * rng.between(0.9, 1.1)),
      wallet: Math.round(140 * base * rng.between(0.88, 1.12)),
      volume: money(6250 * base * rng.between(0.88, 1.12)),
    })
  }
  return days
}

// Who carries each channel's payments: a share of the channel today and its drift per 30 days. The channel's last
// counterparty takes the rest, so every payment has exactly one counterparty.
const counterpartySeeds: [name: string, category: string, channel: CounterpartyVolume["channel"], share: number, drift: number][] = [
  ["Clearwater Payments", "Card acquirer", "card", 0.78, 0.035],
  ["Tollgate Billing", "Billing platform", "card", 0, 0],
  ["Ledgerline Bank", "Bank transfers", "bank", 0, 0],
  ["Quillpay", "Digital wallet", "wallet", 0.58, -0.07],
  ["Cartwise", "Digital wallet", "wallet", 0, 0],
]

export function buildCounterparties(ctx: BuildContext): CounterpartyVolume[] {
  return counterpartySeeds.map(([name, category, channel, share, drift]) => ({
    id: ctx.id("cp", name.toLowerCase().replace(/[^a-z]+/g, "-")),
    name,
    category,
    channel,
    share,
    drift,
  }))
}

export type ApprovalRequest = {
  id: string
  entityId: EntityId
  title: string
  payee: string
  amount: number
  currency: Currency
  requestedBy: string
  dueOn: ISODay
  /** Minutes before the clock it was requested. */
  requestedMinutesAgo: number
}

/** Pending approvals: each entity's next payroll batch, and Europe's vendor payment to Orbisoft Systems. */
export function buildApprovals(ctx: BuildContext, payroll: { amount: number; nextDue: ISODay; requestedBy: string }): ApprovalRequest[] {
  const requests: ApprovalRequest[] = [
    {
      id: ctx.id("apr", "payroll"),
      entityId: ctx.entityId,
      title: "Payroll batch",
      payee: "Team payroll",
      amount: payroll.amount,
      currency: ctx.currency,
      requestedBy: payroll.requestedBy,
      dueOn: payroll.nextDue,
      requestedMinutesAgo: ctx.entityId === "holdings" ? 12 : 95,
    },
  ]
  if (ctx.entityId === "europe") {
    requests.push({
      id: ctx.id("apr", "orbisoft"),
      entityId: ctx.entityId,
      title: "Vendor payment",
      payee: "Orbisoft Systems",
      amount: 2480,
      currency: ctx.currency,
      requestedBy: "Mateo Brandt",
      dueOn: addDays(ctx.today, 4),
      requestedMinutesAgo: 38,
    })
  }
  return requests
}

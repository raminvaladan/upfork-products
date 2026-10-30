import type { BuildContext } from "@/lib/data/build/context"
import { makeIban } from "@/lib/data/finance-math"
import { siteConfig } from "@/lib/site-config"
import type { EntityId } from "@/types/entity"
import type { Account, AccountKind, Card, Institution } from "@/types/finance"

/**
 * Institutions, accounts and cards (§12.7, §12.8, §12.22 Connected accounts). All institutions are invented. Holdings'
 * accounts reproduce the brief's balances (total $286.99K; liquid, i.e. not frozen, $210.5K).
 */

type InstitutionSeed = { key: string; name: string; kind: Institution["kind"]; swift?: string; syncedMinutesAgo: number; needsReauth?: boolean }

type AccountSeed = {
  role: "checking" | "savings" | "payroll" | "reserve" | "wallet-1" | "wallet-2"
  name: string
  institution: string
  number: string
  balance: number
  frozen?: boolean
  primary?: boolean
  openedDaysAgo: number
}

const mail = (local: string) => `${local}@${siteConfig.emailDomain}`

const institutionSeeds: Record<EntityId, InstitutionSeed[]> = {
  holdings: [
    { key: "larkspur", name: "Larkspur Bank", kind: "bank", swift: "LRKSUS33", syncedMinutesAgo: 18 },
    { key: "corvane", name: "Corvane Bank", kind: "bank", swift: "CRVNUS44", syncedMinutesAgo: 120 },
    { key: "northgate", name: "Northgate Bank", kind: "bank", swift: "NGTBUS3N", syncedMinutesAgo: 6 * 1440, needsReauth: true },
    { key: "quillpay", name: "Quillpay", kind: "wallet", syncedMinutesAgo: 24 },
    { key: "cartwise", name: "Cartwise", kind: "wallet", syncedMinutesAgo: 41 },
  ],
  europe: [
    { key: "altmark", name: "Altmark Bank", kind: "bank", swift: "ALTMDEFF", syncedMinutesAgo: 22 },
    { key: "brenner", name: "Brenner Bank", kind: "bank", swift: "BRNNDEMM", syncedMinutesAgo: 95 },
    { key: "quillpay", name: "Quillpay", kind: "wallet", syncedMinutesAgo: 30 },
    { key: "cartwise", name: "Cartwise", kind: "wallet", syncedMinutesAgo: 52 },
  ],
  capital: [
    { key: "larkspur", name: "Larkspur Bank", kind: "bank", swift: "LRKSUS33", syncedMinutesAgo: 14 },
    { key: "corvane", name: "Corvane Bank", kind: "bank", swift: "CRVNUS44", syncedMinutesAgo: 75 },
    { key: "northgate", name: "Northgate Bank", kind: "bank", swift: "NGTBUS3N", syncedMinutesAgo: 210 },
    { key: "quillpay", name: "Quillpay", kind: "wallet", syncedMinutesAgo: 33 },
    { key: "cartwise", name: "Cartwise", kind: "wallet", syncedMinutesAgo: 48 },
  ],
}

const accountSeeds: Record<EntityId, AccountSeed[]> = {
  holdings: [
    { role: "checking", name: "Business Checking", institution: "larkspur", number: "4011220012341234", balance: 48250.75, primary: true, openedDaysAgo: 2140 },
    { role: "savings", name: "Business Savings", institution: "larkspur", number: "4011220098765678", balance: 132400, openedDaysAgo: 2140 },
    { role: "payroll", name: "Payroll Account", institution: "corvane", number: "7720310045009012", balance: 21875.4, openedDaysAgo: 1610 },
    { role: "reserve", name: "Reserve Fund", institution: "northgate", number: "5530118800124471", balance: 76500, frozen: true, openedDaysAgo: 980 },
    { role: "wallet-1", name: "Quillpay Business", institution: "quillpay", number: mail("finance"), balance: 6840.2, openedDaysAgo: 870 },
    { role: "wallet-2", name: "Cartwise Pay", institution: "cartwise", number: mail("payments"), balance: 1120.5, openedDaysAgo: 520 },
  ],
  europe: [
    { role: "checking", name: "Operating Account", institution: "altmark", number: "3704004405322207", balance: 20265.3, primary: true, openedDaysAgo: 1460 },
    { role: "savings", name: "Euro Reserve Savings", institution: "altmark", number: "3704004405326631", balance: 55610, openedDaysAgo: 1460 },
    { role: "payroll", name: "Payroll Account", institution: "brenner", number: "7002051540104180", balance: 9187.65, openedDaysAgo: 1100 },
    { role: "reserve", name: "Treasury Deposit", institution: "brenner", number: "7002051540107752", balance: 32130, openedDaysAgo: 700 },
    { role: "wallet-1", name: "Quillpay Europe", institution: "quillpay", number: mail("finance.eu"), balance: 2872.9, openedDaysAgo: 640 },
    { role: "wallet-2", name: "Cartwise Pay", institution: "cartwise", number: mail("payments.eu"), balance: 470.6, openedDaysAgo: 300 },
  ],
  capital: [
    { role: "checking", name: "Capital Operating", institution: "larkspur", number: "4011220055013391", balance: 30880.48, primary: true, openedDaysAgo: 1200 },
    { role: "savings", name: "Capital Savings", institution: "larkspur", number: "4011220055018824", balance: 84736, openedDaysAgo: 1200 },
    { role: "payroll", name: "Payroll Account", institution: "corvane", number: "7720310077106650", balance: 14000.26, openedDaysAgo: 990 },
    { role: "reserve", name: "Liquidity Reserve", institution: "northgate", number: "5530118800771196", balance: 48960, openedDaysAgo: 610 },
    { role: "wallet-1", name: "Quillpay Capital", institution: "quillpay", number: mail("capital"), balance: 4377.73, openedDaysAgo: 450 },
    { role: "wallet-2", name: "Cartwise Pay", institution: "cartwise", number: mail("ap.capital"), balance: 717.12, openedDaysAgo: 260 },
  ],
}

const kindOf: Record<AccountSeed["role"], AccountKind> = {
  checking: "checking",
  savings: "savings",
  payroll: "payroll",
  reserve: "reserve",
  "wallet-1": "wallet",
  "wallet-2": "wallet",
}

export function buildInstitutions(ctx: BuildContext): Institution[] {
  return institutionSeeds[ctx.entityId].map((seed) => ({
    id: ctx.id("inst", seed.key),
    entityId: ctx.entityId,
    name: seed.name,
    kind: seed.kind,
    status: seed.needsReauth ? "needs-reauth" : "connected",
    lastSyncedAt: ctx.ago(seed.syncedMinutesAgo),
    autoSync: !seed.needsReauth,
  }))
}

export function buildAccounts(ctx: BuildContext): Account[] {
  const institutions = institutionSeeds[ctx.entityId]
  return accountSeeds[ctx.entityId].map((seed) => {
    const institution = institutions.find((candidate) => candidate.key === seed.institution)!
    const bank = institution.kind === "bank"
    // German BBANs are 18 digits (bank code + account); the others use the UK shape (4 bank letters + 14 digits).
    const country = ctx.entityId === "europe" ? "DE" : "GB"
    const bban =
      country === "DE"
        ? `${seed.number.slice(0, 8)}${seed.number.slice(-10)}`
        : `${institution.swift?.slice(0, 4)}${seed.number.slice(-14)}`
    return {
      id: ctx.id("acc", seed.role),
      entityId: ctx.entityId,
      name: seed.name,
      institutionId: ctx.id("inst", institution.key),
      institution: institution.name,
      kind: kindOf[seed.role],
      group: bank ? "bank" : "wallet",
      number: seed.number,
      iban: bank ? makeIban(country, bban) : undefined,
      swift: institution.swift,
      currency: ctx.currency,
      balance: seed.balance,
      status: seed.frozen ? "frozen" : "active",
      primary: Boolean(seed.primary),
      openedOn: ctx.day(-seed.openedDaysAgo),
      syncedAt: ctx.ago(institution.syncedMinutesAgo),
    }
  })
}

type CardSeed = Omit<Card, "id" | "entityId" | "currency" | "holder" | "statementDue" | "linkedAccountId"> & {
  key: string
  statementDueIn?: number
  linked: AccountSeed["role"]
}

/**
 * Holdings' six cards (§12.8): four credit (utilisation $11.27K of $48K), two debit, two due within a week. The
 * corporate card •••• 4418 is the one the notification centre names.
 */
const cardSeeds: CardSeed[] = [
  { key: "4418", nickname: "Corporate card", type: "credit", network: "Arcus", tier: "sapphire", last4: "4418", expiry: "08/28", status: "active", isDefault: true, balance: 4212.6, limit: 15000, statementBalance: 2318.4, minimumDue: 69.55, statementDueIn: 5, linked: "checking" },
  { key: "8410", nickname: "Travel card", type: "credit", network: "Corda", tier: "graphite", last4: "8410", expiry: "03/27", status: "active", isDefault: false, balance: 3105.75, limit: 12000, statementBalance: 1284.1, minimumDue: 38.52, statementDueIn: 6, linked: "checking" },
  { key: "0005", nickname: "Reserve card", type: "credit", network: "Lumio", tier: "aurum", last4: "0005", expiry: "11/26", status: "frozen", isDefault: false, balance: 1450, limit: 10000, statementBalance: 0, minimumDue: 0, statementDueIn: 19, linked: "checking" },
  { key: "1234", nickname: "Operations debit", type: "debit", network: "Arcus", tier: "pearl", last4: "5521", expiry: "06/29", status: "active", isDefault: false, linked: "checking" },
  { key: "9012", nickname: "Payroll debit", type: "debit", network: "Tessera", tier: "graphite", last4: "9012", expiry: "01/28", status: "active", isDefault: false, linked: "payroll" },
  { key: "3355", nickname: "Marketing card", type: "credit", network: "Corda", tier: "sapphire", last4: "3355", expiry: "05/27", status: "active", isDefault: false, balance: 2501.65, limit: 11000, statementBalance: 812.3, minimumDue: 24.37, statementDueIn: 22, linked: "checking" },
]

const cardLast4: Record<EntityId, Record<string, string>> = {
  holdings: {},
  europe: { "4418": "7731", "8410": "2264", "0005": "5108", "1234": "2207", "9012": "4180", "3355": "6019" },
  capital: { "4418": "3391", "8410": "8825", "0005": "1460", "1234": "3302", "9012": "6650", "3355": "0447" },
}

export function buildCards(ctx: BuildContext): Card[] {
  const holder = "AVERY LUND"
  return cardSeeds.map(({ key, statementDueIn, linked, ...seed }) => {
    const credit = seed.type === "credit"
    return {
      ...seed,
      id: ctx.id("card", key),
      entityId: ctx.entityId,
      currency: ctx.currency,
      holder,
      last4: cardLast4[ctx.entityId][key] ?? seed.last4,
      balance: credit ? ctx.amount(seed.balance!) : undefined,
      limit: credit ? ctx.amount(seed.limit!) : undefined,
      statementBalance: credit ? ctx.amount(seed.statementBalance!) : undefined,
      minimumDue: credit ? ctx.amount(seed.minimumDue!) : undefined,
      statementDue: credit && statementDueIn !== undefined ? ctx.day(statementDueIn) : undefined,
      linkedAccountId: ctx.id("acc", linked),
    }
  })
}

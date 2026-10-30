import type { BuildContext } from "@/lib/data/build/context"
import { principalFor } from "@/lib/data/finance-math"
import type { Loan, LoanType, Policy, PolicyType, PremiumFrequency } from "@/types/finance"

/**
 * Loans & EMIs (§12.16) and insurance policies (§12.15). Lenders and insurers are invented. A loan's principal is
 * derived from its instalment, rate and term, so balances, payoff shares and interest all come from one schedule.
 */

type LoanSeed = { key: string; type: LoanType; lender: string; rate: number; term: number; paid: number; emi: number; dueIn: number; autopay: boolean }

const loanSeeds: LoanSeed[] = [
  { key: "home", type: "Home loan", lender: "Cedarview Home Lending", rate: 6.75, term: 240, paid: 36, emi: 2450, dueIn: 6, autopay: true },
  // The overdue instalment the notification centre and the alert banner talk about (4 days).
  { key: "vehicle", type: "Vehicle loan", lender: "Northgate Auto Finance", rate: 5.9, term: 60, paid: 42, emi: 610, dueIn: -4, autopay: false },
  { key: "personal", type: "Personal loan", lender: "Kindred Lending", rate: 11.5, term: 36, paid: 8, emi: 480, dueIn: 29, autopay: true },
  // 6 instalments of $390 left: about $2.3K, not "$0 left" (D23).
  { key: "education", type: "Education loan", lender: "Scholar Mutual", rate: 4.5, term: 180, paid: 174, emi: 390, dueIn: 15, autopay: true },
  { key: "card-emi", type: "Credit card EMI", lender: "Arcus Card Instalments", rate: 14.99, term: 24, paid: 5, emi: 275, dueIn: 3, autopay: false },
  // Closed: the 42nd and last instalment was paid about three months ago (`nextDue` is the date it would fall next).
  { key: "vehicle-2", type: "Vehicle loan", lender: "Tamarind Motor Finance", rate: 4.9, term: 42, paid: 42, emi: 500, dueIn: -62, autopay: false },
]

export function buildLoans(ctx: BuildContext): Loan[] {
  return loanSeeds.map((seed) => {
    const emi = ctx.amount(seed.emi)
    return {
      id: ctx.id("loan", seed.key),
      entityId: ctx.entityId,
      type: seed.type,
      lender: seed.lender,
      principal: principalFor(emi, seed.rate, seed.term),
      rate: seed.rate,
      termMonths: seed.term,
      paidMonths: seed.paid,
      emi,
      nextDue: ctx.day(seed.dueIn),
      accountId: ctx.id("acc", "checking"),
      autopay: seed.autopay,
    }
  })
}

type PolicySeed = {
  key: string
  type: PolicyType
  insurer: string
  number: string
  premium: number
  frequency: PremiumFrequency
  coverage: number
  dueIn: number
  startedDaysAgo: number
  autopay: boolean
  lapsed?: boolean
  beneficiaries: string[]
}

/** Annual premium of the five live policies: $6.32K; coverage $1.99M; 3 of 5 on autopay. */
const policySeeds: PolicySeed[] = [
  { key: "health", type: "Health", insurer: "Lindenwell Health", number: "HLT-88234-A", premium: 420, frequency: "quarterly", coverage: 500_000, dueIn: 5, startedDaysAgo: 1220, autopay: true, beneficiaries: ["Avery Lund", "Dependants"] },
  { key: "life", type: "Life", insurer: "Stonebridge Life", number: "LIF-40921-C", premium: 1850, frequency: "yearly", coverage: 1_000_000, dueIn: 42, startedDaysAgo: 1785, autopay: true, beneficiaries: ["Jordan Lund", "Mira Lund"] },
  { key: "vehicle", type: "Vehicle", insurer: "Roadstar Mutual", number: "VEH-11287-B", premium: 145, frequency: "monthly", coverage: 50_000, dueIn: -3, startedDaysAgo: 640, autopay: false, beneficiaries: [] },
  { key: "home", type: "Home", insurer: "Hearthstone Insurance", number: "HOM-73456-D", premium: 980, frequency: "yearly", coverage: 400_000, dueIn: 120, startedDaysAgo: 975, autopay: true, beneficiaries: [] },
  { key: "travel", type: "Travel", insurer: "Wayfarer Cover", number: "TRV-90112-E", premium: 65, frequency: "yearly", coverage: 40_000, dueIn: 210, startedDaysAgo: 155, autopay: false, beneficiaries: [] },
  { key: "health-2", type: "Health", insurer: "Cypress Care", number: "HLT-55019-F", premium: 210, frequency: "monthly", coverage: 250_000, dueIn: -58, startedDaysAgo: 830, autopay: false, lapsed: true, beneficiaries: ["Avery Lund"] },
]

export function buildPolicies(ctx: BuildContext): Policy[] {
  return policySeeds.map((seed) => ({
    id: ctx.id("pol", seed.key),
    entityId: ctx.entityId,
    type: seed.type,
    insurer: seed.insurer,
    policyNumber: seed.number,
    premium: ctx.amount(seed.premium),
    frequency: seed.frequency,
    coverage: ctx.amount(seed.coverage),
    nextDue: ctx.day(seed.dueIn),
    startedOn: ctx.day(-seed.startedDaysAgo),
    autopay: seed.autopay,
    lapsed: Boolean(seed.lapsed),
    beneficiaries: seed.beneficiaries,
    accountId: ctx.id("acc", "checking"),
  }))
}

/** Months between premiums. */
export const premiumMonths: Record<PremiumFrequency, number> = { monthly: 1, quarterly: 3, yearly: 12 }

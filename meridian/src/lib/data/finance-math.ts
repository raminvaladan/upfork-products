import { money } from "@/lib/data/seed"

/**
 * Loan and identifier maths shared by the fixtures and the selectors, so a loan's schedule, balance and interest
 * always agree with each other (fixes D23: "97% paid · $0 left").
 */

const monthlyRate = (apr: number) => apr / 100 / 12

/** The amount an instalment of `emi` repays over `months` at `apr` (present value of an annuity). */
export function principalFor(emi: number, apr: number, months: number) {
  const r = monthlyRate(apr)
  if (r === 0) return money(emi * months)
  return money((emi * (1 - (1 + r) ** -months)) / r)
}

/** The instalment that repays `principal` over `months` at `apr` (the Add loan sheet's EMI). */
export function emiFor(principal: number, apr: number, months: number) {
  const r = monthlyRate(apr)
  if (months <= 0) return 0
  if (r === 0) return money(principal / months)
  return money((principal * r) / (1 - (1 + r) ** -months))
}

/** Balance still owed after `paid` instalments. */
export function outstandingAfter(principal: number, apr: number, emi: number, paid: number) {
  const r = monthlyRate(apr)
  if (r === 0) return Math.max(0, money(principal - emi * paid))
  const grown = principal * (1 + r) ** paid
  const repaid = (emi * ((1 + r) ** paid - 1)) / r
  return Math.max(0, money(grown - repaid))
}

/** Interest paid over the whole term (all instalments minus the principal). */
export function totalInterest(principal: number, emi: number, months: number) {
  return Math.max(0, money(emi * months - principal))
}

/** Interest still to pay: the remaining instalments minus the balance they repay. */
export function remainingInterest(outstanding: number, emi: number, remainingMonths: number) {
  return Math.max(0, money(emi * remainingMonths - outstanding))
}

/**
 * Months to clear `outstanding` paying `emi + extra` a month (prepayment simulator, §12.16). Returns the months and the
 * interest paid on the way.
 */
export function payoffSchedule(outstanding: number, apr: number, payment: number) {
  const r = monthlyRate(apr)
  let balance = outstanding
  let months = 0
  let interest = 0
  // a residue of a few cents (instalments are rounded to cents) is settled with the last payment, not a month more
  while (balance > 0.05 && months < 1200) {
    const charge = balance * r
    if (payment <= charge) return { months: Infinity, interest: Infinity }
    interest += charge
    balance = balance + charge - payment
    months += 1
  }
  return { months, interest: money(interest) }
}

/** The balance at the end of each month while paying `payment` (the simulator's before / after lines). */
export function balancePath(outstanding: number, apr: number, payment: number) {
  const r = monthlyRate(apr)
  const path = [outstanding]
  let balance = outstanding
  while (balance > 0.05 && path.length < 1201) {
    if (payment <= balance * r) break
    balance = Math.max(0, balance * (1 + r) - payment)
    path.push(money(balance))
  }
  if (path.at(-1)! <= 0.05) path[path.length - 1] = 0
  return path
}

// ---------------------------------------------------------------------------------------------------------------
// IBAN (ISO 13616): mod-97 check digits, so the demo's IBANs validate like real ones.

function mod97(digits: string) {
  let remainder = 0
  for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97
  return remainder
}

const lettersToDigits = (text: string) =>
  [...text.toUpperCase()].map((char) => (/[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char)).join("")

/** Builds an IBAN with valid check digits from a country code and a BBAN ("LRKS40112200123412"). */
export function makeIban(country: string, bban: string) {
  const check = 98 - mod97(lettersToDigits(`${bban}${country}00`))
  return `${country}${String(check).padStart(2, "0")}${bban}`
}

export function isValidIban(iban: string) {
  const compact = iban.replace(/\s+/g, "").toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(compact)) return false
  return mod97(lettersToDigits(`${compact.slice(4)}${compact.slice(0, 4)}`)) === 1
}

/** SWIFT/BIC: 4 bank letters, 2 country letters, 2 location characters, optional 3-character branch. */
export const isValidSwift = (swift: string) => /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(swift.toUpperCase())

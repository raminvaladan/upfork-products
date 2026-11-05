import { toLatinDigits } from "@/lib/digits"

/**
 * A payment card as a form sees it: brand from the first digits, Luhn, groups, expiry, and where the security code is printed. No imports with weight and nothing stored: the number lives in the form's state and this file only reads it (DECISIONS P5a).
 */

export type CardBrand = "visa" | "mastercard" | "amex" | "discover" | "unionpay" | "jcb" | "unknown"

type BrandInfo = { name: string; match: RegExp; lengths: readonly number[]; groups: readonly number[]; cvc: 3 | 4; cvcSide: "front" | "back" }

const BRANDS: Record<Exclude<CardBrand, "unknown">, BrandInfo> = {
  amex: { name: "American Express", match: /^3[47]/, lengths: [15], groups: [4, 6, 5], cvc: 4, cvcSide: "front" },
  visa: { name: "Visa", match: /^4/, lengths: [13, 16, 19], groups: [4, 4, 4, 4, 3], cvc: 3, cvcSide: "back" },
  mastercard: { name: "Mastercard", match: /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/, lengths: [16], groups: [4, 4, 4, 4], cvc: 3, cvcSide: "back" },
  discover: { name: "Discover", match: /^(6011|65|64[4-9])/, lengths: [16, 19], groups: [4, 4, 4, 4, 3], cvc: 3, cvcSide: "back" },
  jcb: { name: "JCB", match: /^35(2[89]|[3-8])/, lengths: [16, 19], groups: [4, 4, 4, 4, 3], cvc: 3, cvcSide: "back" },
  unionpay: { name: "UnionPay", match: /^62/, lengths: [16, 17, 18, 19], groups: [4, 4, 4, 4, 3], cvc: 3, cvcSide: "back" },
}

const UNKNOWN: BrandInfo = { name: "", match: /^$/, lengths: [13, 14, 15, 16, 17, 18, 19], groups: [4, 4, 4, 4, 3], cvc: 3, cvcSide: "back" }

/** Only digits, whichever keyboard typed them. */
export const cardDigits = (text: string) => toLatinDigits(text).replace(/\D/g, "")

export function cardBrand(digits: string): CardBrand {
  for (const [brand, info] of Object.entries(BRANDS)) if (info.match.test(digits)) return brand as CardBrand
  return "unknown"
}

export const brandInfo = (brand: CardBrand): BrandInfo => (brand === "unknown" ? UNKNOWN : BRANDS[brand])

/** The check every real card number passes. It doesn't say a card exists, only that a digit wasn't mistyped. */
export function luhn(digits: string) {
  if (!/^\d+$/.test(digits)) return false
  let sum = 0
  let double = false
  for (let index = digits.length - 1; index >= 0; index--) {
    let digit = Number(digits[index])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

/** Longest a brand's number can be, for cutting what's typed. */
export const maxCardLength = (brand: CardBrand) => Math.max(...brandInfo(brand).lengths)

/** Digits in the brand's groups: 4242 4242 4242 4242, 3782 822463 10005. */
export function groupCardNumber(digits: string, brand: CardBrand = cardBrand(digits)) {
  const parts: string[] = []
  let at = 0
  for (const size of brandInfo(brand).groups) {
    if (at >= digits.length) break
    parts.push(digits.slice(at, at + size))
    at += size
  }
  return parts.join(" ")
}

/** What the preview shows for a number being typed: the digits so far, then dots for what's still to come, in the brand's groups. */
export function previewCardNumber(digits: string, brand: CardBrand = cardBrand(digits)) {
  const length = Math.max(...brandInfo(brand).lengths.filter((size) => size <= 16), brand === "amex" ? 15 : 16)
  const filled = digits.slice(0, Math.max(length, digits.length)).padEnd(length, "•")
  const parts: string[] = []
  let at = 0
  for (const size of brandInfo(brand).groups) {
    if (at >= filled.length) break
    parts.push(filled.slice(at, at + size))
    at += size
  }
  return parts.join(" ")
}

/** Reads MM/YY as typed, in any digits, and with or without the slash. */
export function readExpiry(text: string) {
  const digits = cardDigits(text)
  if (digits.length < 3) return null
  const month = Number(digits.slice(0, 2))
  const year = 2000 + Number(digits.slice(2, 4))
  return digits.length === 4 && month >= 1 && month <= 12 ? { month, year } : null
}

/** MM/YY as it's typed: the slash arrives by itself, and a lone 2 to 9 is a month with no leading zero. */
export function formatExpiry(text: string) {
  let digits = cardDigits(text).slice(0, 4)
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

/** Good through its printed month: a card marked 11/26 still works on the last day of November 2026. `today` is the demo's day. */
export function expiryProblem(text: string, today: string): "invalid" | "expired" | null {
  const expiry = readExpiry(text)
  if (!expiry) return "invalid"
  return `${expiry.year}-${String(expiry.month).padStart(2, "0")}` < today.slice(0, 7) ? "expired" : null
}

export type CardFields = { number: string; name: string; expiry: string; cvc: string }
export type CardField = keyof CardFields
export type CardProblem = "empty" | "short" | "luhn" | "latin" | "invalid" | "expired" | "cvc"

const LATIN_NAME = /^[\p{Script=Latin}\s'’.-]+$/u

/** Each field's first problem, in the form's order. */
export function cardProblems(card: CardFields, today: string): Partial<Record<CardField, CardProblem>> {
  const digits = cardDigits(card.number)
  const brand = cardBrand(digits)
  const info = brandInfo(brand)
  const problems: Partial<Record<CardField, CardProblem>> = {}
  if (!digits) problems.number = "empty"
  else if (!info.lengths.includes(digits.length)) problems.number = "short"
  else if (!luhn(digits)) problems.number = "luhn"
  if (!card.name.trim()) problems.name = "empty"
  else if (!LATIN_NAME.test(card.name.trim())) problems.name = "latin"
  const expiry = expiryProblem(card.expiry, today)
  if (!card.expiry.trim()) problems.expiry = "empty"
  else if (expiry) problems.expiry = expiry
  const cvc = cardDigits(card.cvc)
  if (!cvc) problems.cvc = "empty"
  else if (cvc.length !== info.cvc) problems.cvc = "cvc"
  return problems
}

/** Documented on the form, so the whole journey can be walked with no real card and a failure can be seen without a switch. All pass Luhn. */
export const DEMO_CARDS = {
  pays: "4242 4242 4242 4242",
  declines: "4000 0000 0000 0002",
  noFunds: "4000 0000 0000 9995",
} as const

export type DeclineReason = "declined" | "funds"

/** What the bank says to a number, in this demo. Null means it pays. */
export function cardVerdict(digits: string): DeclineReason | null {
  if (digits === cardDigits(DEMO_CARDS.declines)) return "declined"
  if (digits === cardDigits(DEMO_CARDS.noFunds)) return "funds"
  return null
}

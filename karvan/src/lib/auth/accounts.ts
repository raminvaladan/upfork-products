import { collectionOf, readOverlay, updateOverlay } from "@/lib/api/overlay-store"
import { fromBase64Url, HASH_ITERATIONS, pbkdf2, randomBytes, sameBytes, toBase64Url } from "@/lib/auth/hash"
import { normalizePassword } from "@/lib/auth/strength"
import { toLatinDigits } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import { DANIEL_ID, SARA_ID } from "@/lib/mock/ids"
import type { DisplayCurrency } from "@/lib/schemas/common"
import type { Customer } from "@/lib/schemas/people"
import { nowInstant } from "@/lib/clock"

/**
 * Accounts, in this browser, beside the book (DECISIONS P5b.2). The two demo accounts are the book's own traveler and operations lead,
 * and accept the password their chip fills in, which is printed on the page: a demo's sign-in has to be public. An account made here
 * is a row in the overlay's `accounts` collection, which the book ignores and "Reset demo data" clears with everything else: an e-mail,
 * the customer it belongs to, and PBKDF2's salt and hash. **The password itself is never stored**, anywhere.
 */

export type AccountRole = "traveler" | "admin"
export type Account = { id: string; email: string; customer: string; salt: string; hash: string; iterations: number; createdAt: string; verifiedAt: string | null; twoFactor: boolean }
export type DemoAccount = { role: AccountRole; email: string; password: string; account: string; twoFactor: boolean }

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { role: "traveler", email: "sara.ahmadi@example.com", password: "travel-demo-2026", account: SARA_ID, twoFactor: false },
  // Staff sign in with a second step, as any console holding customers' data should.
  { role: "admin", email: "daniel@karvan.example", password: "staff-demo-2026", account: DANIEL_ID, twoFactor: true },
]

/** One spelling for an address: Persian digits read as digits, no spaces, lower case. */
export const normalizeEmail = (text: string) => toLatinDigits(text).trim().toLowerCase()

const accountsOf = () => Object.values(readOverlay().collections.accounts?.created ?? {}) as unknown as Account[]
export const demoAccount = (email: string) => DEMO_ACCOUNTS.find((item) => item.email === normalizeEmail(email)) ?? null
export const registeredAccount = (email: string) => accountsOf().find((item) => item.email === normalizeEmail(email)) ?? null
export const accountById = (id: string) => accountsOf().find((item) => item.id === id) ?? null
/** For a session's id: a registered account by its customer, or a demo person. */
export const accountByCustomer = (customer: string) => accountsOf().find((item) => item.customer === customer) ?? null

/** Who an address belongs to, if anyone: what sign-in, a magic link and "forgot password" all ask first. */
export function whoIs(email: string): { role: AccountRole; account: string; customer: string; twoFactor: boolean; verified: boolean } | null {
  const demo = demoAccount(email)
  if (demo) return { role: demo.role, account: demo.account, customer: demo.account, twoFactor: demo.twoFactor, verified: true }
  const mine = registeredAccount(email)
  return mine ? { role: "traveler", account: mine.id, customer: mine.customer, twoFactor: mine.twoFactor, verified: mine.verifiedAt !== null } : null
}

/** The same answer from a token's account id: a demo person's id, or a registered account's. */
export function whoIsAccount(id: string) {
  const demo = DEMO_ACCOUNTS.find((item) => item.account === id)
  const email = demo?.email ?? accountById(id)?.email
  return email ? { email, ...(whoIs(email) as NonNullable<ReturnType<typeof whoIs>>) } : null
}

async function hashOf(password: string, salt: Uint8Array, iterations = HASH_ITERATIONS) {
  return pbkdf2(normalizePassword(password), salt, iterations)
}

/** True when the password is this address's. The same answer, and the same work, whether the address is known or not. */
export async function passwordMatches(email: string, password: string): Promise<boolean> {
  const demo = demoAccount(email)
  const mine = demo ? null : registeredAccount(email)
  const salt = mine ? fromBase64Url(mine.salt) : randomBytes(16)
  const hash = await hashOf(password, salt, mine?.iterations)
  if (demo) return normalizePassword(password) === demo.password
  return mine ? sameBytes(hash, fromBase64Url(mine.hash)) : false
}

// ---- Customers, read and written through the overlay alone, so no page has to load the book to sign someone in ---------------

const customersCreated = () => (readOverlay().collections.customers?.created ?? {}) as unknown as Record<string, Customer>

/** Merges a change into a customer: the created row if the visitor made it, a patch over the seed's if not. */
export function patchCustomer(id: string, patch: Partial<Customer>) {
  updateOverlay((draft) => {
    const collection = collectionOf(draft, "customers")
    const created = collection.created[id] as unknown as Customer | undefined
    if (created) collection.created[id] = { ...created, ...patch } as unknown as Record<string, unknown> & { id: string }
    else collection.patched[id] = { ...collection.patched[id], ...(patch as object) }
  })
}

/** Bookings this browser made for a customer: what a guest's checkout left, and what signing up claims. */
export const bookingsOf = (customer: string) => Object.values(readOverlay().collections.bookings?.created ?? {}).filter((row) => row.customerId === customer).length

const freshId = (prefix: string) => `${prefix}${toBase64Url(randomBytes(6)).toLowerCase().replace(/[^a-z0-9]/g, "")}`

export type Registration = { name: string; email: string; password: string; country: string; marketing: boolean; locale: Locale; currency: DisplayCurrency }

/**
 * A new account. A guest who booked at checkout with this address already has a customer row (`createCheckoutBooking` wrote it):
 * the account takes that row, so their bookings are theirs from the first sign-in (`claimed` counts them).
 */
export async function register(input: Registration): Promise<{ ok: true; account: Account; claimed: number } | { ok: false; reason: "taken" }> {
  const email = normalizeEmail(input.email)
  if (whoIs(email)) return { ok: false, reason: "taken" }
  const salt = randomBytes(16)
  const hash = await hashOf(input.password, salt)
  const guest = Object.values(customersCreated()).find((row) => row.id.startsWith("cus-v") && normalizeEmail(row.email) === email && !accountByCustomer(row.id))
  const now = nowInstant()
  const name = input.name.trim().replace(/\s+/g, " ")
  const customerId = guest?.id ?? freshId("cus-v")
  const account: Account = { id: freshId("acc-"), email, customer: customerId, salt: toBase64Url(salt), hash: toBase64Url(hash), iterations: HASH_ITERATIONS, createdAt: now, verifiedAt: null, twoFactor: false }
  updateOverlay((draft) => {
    collectionOf(draft, "accounts").created[account.id] = account as unknown as Record<string, unknown> & { id: string }
    const customers = collectionOf(draft, "customers")
    const tags: Customer["tags"] = input.marketing ? ["newsletter"] : []
    if (guest) {
      const row = customers.created[guest.id] as unknown as Customer
      customers.created[guest.id] = { ...row, name: { en: name, fa: name }, countryCode: input.country || row.countryCode, tags: [...new Set([...row.tags, ...tags])] } as unknown as Record<string, unknown> & { id: string }
    } else {
      const row: Customer = {
        id: customerId,
        name: { en: name, fa: name },
        email,
        phone: "",
        countryCode: input.country,
        city: { en: "", fa: "" },
        locale: input.locale,
        currency: input.currency,
        avatarSeed: customerId,
        tags,
        preferences: { styles: [], note: null },
        referredBy: null,
        source: "direct",
        createdAt: now,
        deactivated: false,
      }
      customers.created[customerId] = row as unknown as Record<string, unknown> & { id: string }
    }
  })
  return { ok: true, account, claimed: guest ? bookingsOf(guest.id) : 0 }
}

function patchAccount(id: string, patch: Partial<Account>) {
  updateOverlay((draft) => {
    const collection = collectionOf(draft, "accounts")
    const row = collection.created[id]
    if (row) collection.created[id] = { ...row, ...patch } as Record<string, unknown> & { id: string }
  })
}

export const markVerified = (id: string) => patchAccount(id, { verifiedAt: nowInstant() })

/** A reset link's new password: a new salt too. The demo accounts' passwords are fixed, so the page says so instead. */
export async function setPassword(id: string, password: string) {
  const salt = randomBytes(16)
  const hash = await hashOf(password, salt)
  patchAccount(id, { salt: toBase64Url(salt), hash: toBase64Url(hash), iterations: HASH_ITERATIONS })
}

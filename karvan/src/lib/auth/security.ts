import { collectionOf, readOverlay, updateOverlay } from "@/lib/api/overlay-store"
import { digest, randomBytes } from "@/lib/auth/hash"
import { matchTotp } from "@/lib/auth/totp"
import { nowInstant, nowMs } from "@/lib/clock"

/**
 * A traveler's sign-in security in this browser (P6b), beside the accounts and like them read without the book (DECISIONS P5b.2,
 * P6b.10): the two-step secret and its recovery codes, which seeded devices were signed out, and this browser's own sign-ins. One row
 * per customer in the overlay's `security` collection, and one per sign-in in `signIns`; "Reset demo data" clears both. A recovery
 * code is kept only as a fingerprint, so the list shown at setup can't be read back.
 */

export type SecurityRow = {
  id: string
  totp: { secret: string; since: string; lastStep: number | null } | null
  recovery: { hash: string; used: string | null }[]
  signedOut: string[]
}
export type SignInRow = { id: string; customerId: string; at: string }

const rows = () => (readOverlay().collections.security?.created ?? {}) as unknown as Record<string, SecurityRow>
export const securityOf = (customer: string): SecurityRow => rows()[customer] ?? { id: customer, totp: null, recovery: [], signedOut: [] }
export const hasTwoStep = (customer: string) => securityOf(customer).totp !== null

function write(customer: string, change: (row: SecurityRow) => SecurityRow) {
  updateOverlay((draft) => {
    const collection = collectionOf(draft, "security")
    const current = (collection.created[customer] as unknown as SecurityRow | undefined) ?? { id: customer, totp: null, recovery: [], signedOut: [] }
    collection.created[customer] = change(current) as unknown as Record<string, unknown> & { id: string }
  })
}

const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
/** Ten codes of eight characters, without the letters people misread (0 and O, 1 and I). */
export function newRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => {
    const bytes = randomBytes(8)
    const text = Array.from(bytes, (byte) => RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length]).join("")
    return `${text.slice(0, 4)}-${text.slice(4)}`
  })
}
export const cleanRecovery = (raw: string) =>
  raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^(.{4})(.{4})$/, "$1-$2")
const recoveryKey = (customer: string, code: string) => digest(`recovery:${customer}:${cleanRecovery(code)}`)

/** On, once the first code from the app matched the secret: setup proves the app has it before anything changes. */
export function enableTwoStep(customer: string, secret: string, codes: readonly string[], step: number) {
  write(customer, (row) => ({ ...row, totp: { secret, since: nowInstant(), lastStep: step }, recovery: codes.map((code) => ({ hash: recoveryKey(customer, code), used: null })) }))
}
export const disableTwoStep = (customer: string) => write(customer, (row) => ({ ...row, totp: null, recovery: [] }))

/** A code from the app for this customer's secret, once per step: the same six digits can't sign in twice. */
export function spendTotp(customer: string, code: string): boolean {
  const row = securityOf(customer)
  if (!row.totp) return false
  const step = matchTotp(row.totp.secret, code, nowMs(), row.totp.lastStep)
  if (step === null) return false
  write(customer, (current) => (current.totp ? { ...current, totp: { ...current.totp, lastStep: step } } : current))
  return true
}

/** One of this customer's own recovery codes, once. "unknown" when this customer has none of their own (the demo admin's are P5b's). */
export function spendOwnRecovery(customer: string, raw: string): "ok" | "used" | "wrong" | "unknown" {
  const row = securityOf(customer)
  if (!row.totp || row.recovery.length === 0) return "unknown"
  const key = recoveryKey(customer, raw)
  const found = row.recovery.find((item) => item.hash === key)
  if (!found) return "wrong"
  if (found.used) return "used"
  write(customer, (current) => ({ ...current, recovery: current.recovery.map((item) => (item.hash === key ? { ...item, used: nowInstant() } : item)) }))
  return "ok"
}
export const recoveryLeft = (customer: string) => securityOf(customer).recovery.filter((item) => !item.used).length

/** "Sign out of other devices": the seeded ones are examples, so this marks them and the page says so (DECISIONS P6b.11). */
export const signOutDevices = (customer: string, ids: readonly string[]) => write(customer, (row) => ({ ...row, signedOut: [...new Set([...row.signedOut, ...ids])] }))

/** Every sign-in in this browser, for the security page's history. */
export function recordSignIn(customer: string) {
  const at = nowInstant()
  updateOverlay((draft) => {
    const id = `sin-${nowMs().toString(36)}`
    collectionOf(draft, "signIns").created[id] = { id, customerId: customer, at } as unknown as Record<string, unknown> & { id: string }
  })
}
export const signInsOf = (customer: string) =>
  (Object.values(readOverlay().collections.signIns?.created ?? {}) as unknown as SignInRow[]).filter((row) => row.customerId === customer).sort((a, b) => b.at.localeCompare(a.at))

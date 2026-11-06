import { digest, randomBytes, toBase64Url } from "@/lib/auth/hash"
import { safeSession, safeStorage } from "@/lib/safe-storage"
import { nowMs } from "@/lib/clock"

/**
 * What a real site would e-mail: a sign-in link, a reset link, a verification code, a two-factor code. Each is single-use and expires.
 * This browser keeps only each one's fingerprint (`karvan-auth-tokens`), so a link works in another tab, like one opened from an
 * e-mail, and the raw value is never stored where it could be read back except in this tab's demo inbox, which stands in for the
 * mailbox. Ends are on whole seconds, so a timer reading them never shows a second that wasn't promised (LESSONS P5a.27).
 */

export type TokenPurpose = "magic" | "magic-code" | "reset" | "verify" | "two-factor" | "recovery"
type TokenRow = { purpose: TokenPurpose; account: string; until: number; used?: number; tries?: number }

const TOKENS_KEY = "karvan-auth-tokens"
const COOLDOWN_KEY = "karvan-auth-cooldown"
const TRUSTED_KEY = "karvan-trusted-device"
const FLOW_KEY = "karvan-auth-flow"

export const MINUTES: Record<Exclude<TokenPurpose, "recovery">, number> = { magic: 15, "magic-code": 15, reset: 30, verify: 15, "two-factor": 5 }
export const RESEND_SECONDS = 60
export const TRUST_DAYS = 30
export const MAX_TRIES = 5

/** The end on the whole second at or before it, as P5a.27 found: a ceiling reads "1:01" for the first second of a minute. */
const wholeSecond = (ms: number) => Math.floor(ms / 1000) * 1000

function readJson<T>(store: typeof safeStorage, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

/** Rows a day past their end are dropped, so the key stays small. */
function readTokens(): Record<string, TokenRow> {
  const rows = readJson<Record<string, TokenRow>>(safeStorage, TOKENS_KEY, {})
  const now = nowMs()
  return Object.fromEntries(Object.entries(rows).filter(([, row]) => row.until + 86_400_000 > now))
}
const writeTokens = (rows: Record<string, TokenRow>) => safeStorage.setItem(TOKENS_KEY, JSON.stringify(rows))

/** A code's fingerprint names its account, so two people's codes can't collide; a link's is unique by itself. */
const keyOf = (purpose: TokenPurpose, raw: string, account?: string) => digest(`${purpose}:${account ?? ""}:${raw}`)
const isCode = (purpose: TokenPurpose) => purpose === "verify" || purpose === "two-factor" || purpose === "recovery" || purpose === "magic-code"

/** Six digits from the crypto source, without the bias a plain modulo would add. */
export function sixDigits() {
  for (;;) {
    const [value] = crypto.getRandomValues(new Uint32Array(1)) as unknown as number[]
    if ((value as number) < 4_294_000_000) return String((value as number) % 1_000_000).padStart(6, "0")
  }
}

/** Issues one and retires the earlier ones of the same kind for the same account: only the latest link or code works. */
export function issueToken(purpose: Exclude<TokenPurpose, "recovery">, account: string): { value: string; until: number } {
  const rows = readTokens()
  for (const row of Object.values(rows)) if (row.purpose === purpose && row.account === account && !row.used) row.used = -1
  const value = isCode(purpose) ? sixDigits() : toBase64Url(randomBytes(24))
  const until = wholeSecond(nowMs() + MINUTES[purpose] * 60_000)
  rows[keyOf(purpose, value, isCode(purpose) ? account : undefined)] = { purpose, account, until }
  writeTokens(rows)
  return { value, until }
}

export type TokenVerdict = { ok: true; account: string } | { ok: false; reason: "unknown" | "used" | "expired" | "replaced" | "tries" }

/** What a link would say if it were used now, without spending it: the reset page asks before it shows its form. */
export function peekToken(purpose: TokenPurpose, raw: string, account?: string): TokenVerdict {
  const row = readTokens()[keyOf(purpose, raw.trim(), isCode(purpose) ? account : undefined)]
  if (!row || row.purpose !== purpose) return { ok: false, reason: "unknown" }
  if (row.used === -1) return { ok: false, reason: "replaced" }
  if (row.used) return { ok: false, reason: "used" }
  if (row.until <= nowMs()) return { ok: false, reason: "expired" }
  return { ok: true, account: row.account }
}

/** Checks and spends one. A wrong code counts against the latest live one, and five wrong tries spend it. */
export function consumeToken(purpose: TokenPurpose, raw: string, account?: string): TokenVerdict {
  const rows = readTokens()
  const key = keyOf(purpose, raw.trim(), isCode(purpose) ? account : undefined)
  const row = rows[key]
  const now = nowMs()
  if (!row || row.purpose !== purpose) {
    const live = Object.values(rows).find((item) => item.purpose === purpose && item.account === account && !item.used && item.until > now)
    if (live && purpose !== "recovery") {
      live.tries = (live.tries ?? 0) + 1
      if (live.tries >= MAX_TRIES) live.used = now
      writeTokens(rows)
      return { ok: false, reason: live.used ? "tries" : "unknown" }
    }
    return { ok: false, reason: "unknown" }
  }
  if (row.used === -1) return { ok: false, reason: "replaced" }
  if (row.used) return { ok: false, reason: "used" }
  if (row.until <= now) return { ok: false, reason: "expired" }
  row.used = now
  writeTokens(rows)
  return { ok: true, account: row.account }
}

/** The demo admin's recovery codes. A real site shows its own once, at two-factor setup; the demo prints the next unused one. */
export const DEMO_RECOVERY = ["7KQ2-M9XD", "P4TW-8HNA", "Z3RC-6VLE", "B8MJ-2QYF", "H5NS-9KWT", "D2XG-4PRU"] as const
export function nextRecoveryCode(account: string) {
  const rows = readTokens()
  return DEMO_RECOVERY.find((code) => !rows[keyOf("recovery", code, account)]?.used) ?? null
}
export function spendRecoveryCode(account: string, raw: string): TokenVerdict {
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^(.{4})(.{4})$/, "$1-$2")
  if (!DEMO_RECOVERY.includes(code as (typeof DEMO_RECOVERY)[number])) return { ok: false, reason: "unknown" }
  const rows = readTokens()
  const key = keyOf("recovery", code, account)
  if (rows[key]?.used) return { ok: false, reason: "used" }
  rows[key] = { purpose: "recovery", account, until: nowMs() + 365 * 86_400_000, used: nowMs() }
  writeTokens(rows)
  return { ok: true, account }
}

// ---- Resend cooldown: one stored end per kind, read by every tab and every reload ------------------------------------------

export function cooldownEnd(purpose: string): number | null {
  const ends = readJson<Record<string, number>>(safeStorage, COOLDOWN_KEY, {})
  const end = ends[purpose]
  return typeof end === "number" && end > nowMs() ? end : null
}
export function startCooldown(purpose: string) {
  const ends = readJson<Record<string, number>>(safeStorage, COOLDOWN_KEY, {})
  const now = nowMs()
  const live = Object.fromEntries(Object.entries(ends).filter(([, end]) => end > now))
  // Only the first press starts it: a second tab pressing in the same minute reads the same end.
  if (!live[purpose]) live[purpose] = wholeSecond(now + RESEND_SECONDS * 1000)
  safeStorage.setItem(COOLDOWN_KEY, JSON.stringify(live))
  return live[purpose] as number
}

// ---- "Trust this device" -----------------------------------------------------------------------------------------------------

export function isTrusted(account: string) {
  const trusted = readJson<Record<string, number>>(safeStorage, TRUSTED_KEY, {})
  return (trusted[account] ?? 0) > nowMs()
}
export function trustDevice(account: string) {
  const trusted = readJson<Record<string, number>>(safeStorage, TRUSTED_KEY, {})
  trusted[account] = nowMs() + TRUST_DAYS * 86_400_000
  safeStorage.setItem(TRUSTED_KEY, JSON.stringify(trusted))
}

// ---- This tab's flow: the address being worked on, a sign-in waiting for its code, and the demo's inbox -----------------------

export type Pending = { role: "traveler" | "admin"; account: string; remember: boolean; next: string | null }
export type InboxItem = { kind: "magic" | "reset" | "verify" | "two-factor"; value: string; until: number; known: boolean; code?: string }
/** What the register form keeps while someone reads the terms: never the password, never the ticks they owe. */
export type RegisterDraft = { name: string; email: string; country: string; marketing: boolean }
/** Onboarding's choices until the last step saves them, so a reload on step 3 keeps steps 1 and 2. */
export type OnboardingDraft = { styles: string[]; budget: string | null; pace: string | null; city: string | null; currency: string | null; locale: string | null }
export type Flow = { email?: string; pending?: Pending; inbox?: Partial<Record<InboxItem["kind"], InboxItem>>; claimed?: number; draft?: RegisterDraft; onboarding?: OnboardingDraft }

export const readFlow = (): Flow => readJson<Flow>(safeSession, FLOW_KEY, {})
export function updateFlow(change: (flow: Flow) => Flow) {
  const next = change(readFlow())
  safeSession.setItem(FLOW_KEY, JSON.stringify(next))
  window.dispatchEvent(new Event("auth:flow"))
  return next
}
export const clearFlow = () => {
  safeSession.removeItem(FLOW_KEY)
  window.dispatchEvent(new Event("auth:flow"))
}

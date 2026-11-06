import { z } from "zod/mini"

import { acceptable, normalizePassword, passwordStrength } from "@/lib/auth/strength"
import { isEmail, readTyped } from "@/lib/digits"

/**
 * The sign-in pages' rules, in zod, one schema per form. A problem is a code (`auth.errors.<code>`) that says what to do, never
 * "invalid". Every typed value is read through `readTyped` first, so Persian or Arabic digits are digits and ي/ك are ی/ک wherever
 * they're typed: an e-mail typed on a Persian keyboard is still the same e-mail.
 *
 * `zod/mini`, not `zod`: the same rules and messages, a fraction of the script, because these pages are the only zod in the browser
 * (LESSONS P5b.13).
 */

export { readTyped }

const typed = (clean: (value: string) => string) => z.pipe(z.string(), z.transform((value: string) => clean(readTyped(value))))

const email = z.pipe(
  typed((value) => value.trim()),
  z.string().check(z.minLength(1, "emailRequired"), z.refine(isEmail, "emailShape")),
)
const name = z.pipe(
  typed((value) => value.trim().replace(/\s+/g, " ")),
  z.string().check(z.minLength(1, "nameRequired"), z.minLength(2, "nameShort"), z.maxLength(80, "nameLong")),
)

export const signInSchema = z.object({
  email,
  password: z.string().check(z.minLength(1, "passwordRequired")),
  remember: z.boolean(),
})

/**
 * A new password's problem, or null. Its own function, not a zod refinement: a refinement runs only once every other field is valid, so a weak
 * password beside an empty country would go unmentioned until the country was fixed.
 */
export function newPasswordProblem(password: string, about: { name?: string; email?: string } = {}): string | null {
  if (!password) return "passwordRequired"
  const strength = passwordStrength(password, about)
  if (!strength.long) return "passwordShort"
  if (strength.personal) return "passwordPersonal"
  return acceptable(strength) ? null : "passwordWeak"
}

export const registerSchema = z.object({
  name,
  email,
  password: z.string().check(z.minLength(1, "passwordRequired")),
  country: z.string().check(z.minLength(2, "countryRequired")),
  marketing: z.boolean(),
  terms: z.literal(true, "termsRequired"),
})

export const emailSchema = z.object({ email })

/** The reset form's problems, both fields at once. */
export function resetProblems(password: string, confirm: string, about: { email?: string } = {}): Problems {
  const problems: Problems = {}
  const weak = newPasswordProblem(password, about)
  if (weak) problems.password = weak
  if (!confirm) problems.confirm = "confirmRequired"
  else if (!weak && normalizePassword(confirm) !== normalizePassword(password)) problems.confirm = "confirmDifferent"
  return problems
}

export type Problems = Partial<Record<string, string>>

type Issues = { issues: readonly { path: readonly PropertyKey[]; message: string }[] }

/** zod's issues as one code per field, the first one found, in the form's own order. */
export function problemsOf(error: Issues, order: readonly string[]): Problems {
  const problems: Problems = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form")
    problems[field] ??= issue.message
  }
  return Object.fromEntries(order.filter((field) => problems[field]).map((field) => [field, problems[field]]))
}

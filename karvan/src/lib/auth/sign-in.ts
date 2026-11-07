"use client"

import { passwordMatches, whoIs } from "@/lib/auth/accounts"
import { landingFor } from "@/lib/auth/guard"
import { safeNext } from "@/lib/auth/next"
import { recordSignIn } from "@/lib/auth/security"
import { issueToken, isTrusted, readFlow, updateFlow, type Pending } from "@/lib/auth/tokens"
import { useRoleStore } from "@/stores/shell"

/**
 * Signing in, in the order a real site does it: the password, then a confirmed address, then the second step if the account has one and
 * this device isn't trusted, and only then a session. Each step that waits keeps `pending` in this tab's flow, never a password.
 */

export type SignInStep = { step: "signed-in"; to: string } | { step: "verify" } | { step: "two-factor" } | { step: "mismatch" }

export function finishSignIn(pending: Pending): string {
  useRoleStore.getState().signIn({ role: pending.role, account: pending.account, remember: pending.remember })
  // The security page's history of this browser's own sign-ins (P6b).
  if (pending.role === "traveler") recordSignIn(pending.account)
  updateFlow((flow) => ({ ...flow, pending: undefined, inbox: undefined }))
  // `next` was checked when the step began; it's checked again here, the one place a sign-in leaves from (LESSONS P5b.14).
  return safeNext(pending.next) ?? landingFor(pending.role)
}

/** Sends the second step's code to the demo inbox and remembers who's waiting for it. */
export function startTwoFactor(pending: Pending) {
  const { value, until } = issueToken("two-factor", pending.account)
  updateFlow((flow) => ({ ...flow, pending, inbox: { ...flow.inbox, "two-factor": { kind: "two-factor", value, until, known: true } } }))
}

/** A fresh verification code for the address this tab is working on. */
export function sendVerifyCode(email: string, account: string) {
  const { value, until } = issueToken("verify", account)
  updateFlow((flow) => ({ ...flow, email, inbox: { ...flow.inbox, verify: { kind: "verify", value, until, known: true } } }))
}

/** After the password or a magic link: the steps still owed, or the session. */
export function continueSignIn(pending: Pending, email: string): SignInStep {
  const who = whoIs(email)
  if (!who) return { step: "mismatch" }
  if (!who.verified) {
    updateFlow((flow) => ({ ...flow, email, pending }))
    sendVerifyCode(email, who.account)
    return { step: "verify" }
  }
  if (who.twoFactor && !isTrusted(who.customer)) {
    updateFlow((flow) => ({ ...flow, email }))
    startTwoFactor(pending)
    return { step: "two-factor" }
  }
  return { step: "signed-in", to: finishSignIn(pending) }
}

export async function signInWithPassword(input: { email: string; password: string; remember: boolean; next: string | null }): Promise<SignInStep> {
  const matches = await passwordMatches(input.email, input.password)
  const who = whoIs(input.email)
  if (!matches || !who) return { step: "mismatch" }
  return continueSignIn({ role: who.role, account: who.customer, remember: input.remember, next: input.next }, input.email)
}

export const pendingSignIn = () => readFlow().pending ?? null

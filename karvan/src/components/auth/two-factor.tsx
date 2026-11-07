"use client"

import { ShieldCheck } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { DemoInbox } from "@/components/auth/demo-inbox"
import { AuthField, CheckRow, FormAlert, useFlow } from "@/components/auth/kit"
import { OtpField } from "@/components/auth/otp-field"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { hasTwoStep, securityOf, spendOwnRecovery, spendTotp } from "@/lib/auth/security"
import { finishSignIn, startTwoFactor } from "@/lib/auth/sign-in"
import { stepOf, totpAt, TOTP_STEP_SECONDS } from "@/lib/auth/totp"
import { useSecondNow } from "@/lib/clock-react"
import { consumeToken, nextRecoveryCode, spendRecoveryCode, TRUST_DAYS, trustDevice } from "@/lib/auth/tokens"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useLocale } from "next-intl"
import { useRouter } from "@/lib/i18n/navigation"

/**
 * §8.16's second step: six boxes that take a pasted code with its spaces or in Persian digits and send it by themselves once, a wrong
 * code that empties the boxes and says so, a recovery code instead, and "trust this device" for thirty days (`karvan-trusted-device`).
 * The session starts only here, after the code.
 */
/** For a traveler with an authenticator app (P6b): what the app shows now, in the demo's inbox, so a visitor without the app can go on. */
function AppCodeInbox({ account }: { account: string }) {
  const t = useTranslations("auth.twoFactor")
  const locale = useLocale() as Locale
  const now = useSecondNow()
  const secret = securityOf(account).totp?.secret
  if (!secret || now === null) return null
  const step = stepOf(now)
  return (
    <DemoInbox
      item={{ kind: "two-factor", value: totpAt(secret, step), until: (step + 1) * TOTP_STEP_SECONDS * 1000, known: true }}
      extra={
        <p className="text-[0.8125rem]" data-demo-app-code="">
          {t("demoApp", { seconds: formatNumber(locale, TOTP_STEP_SECONDS) })}
        </p>
      }
    />
  )
}

export function TwoFactor() {
  const t = useTranslations("auth.twoFactor")
  const locale = useLocale() as Locale
  const router = useRouter()
  const flow = useFlow()
  const [code, setCode] = useState("")
  const [recovery, setRecovery] = useState("")
  const [useRecovery, setUseRecovery] = useState(false)
  const [trust, setTrust] = useState(false)
  const [problem, setProblem] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)
  const done = useRef(false)
  // Signing in clears this tab's waiting sign-in before the next page arrives: without this the page would flash its "nothing waiting" state.
  const [leaving, setLeaving] = useState(false)

  if (flow === null) return <div className="min-h-80" aria-busy="true" />
  if (leaving)
    return (
      <p role="status" className="flex min-h-80 items-start gap-2 text-sm text-muted-foreground" data-auth-leaving="">
        {t("leaving")}
      </p>
    )
  const pending = flow.pending
  if (!pending) {
    return (
      <div className="flex flex-col gap-4" data-two-factor-empty="">
        <FormAlert>{t("none")}</FormAlert>
        <IntentLink href="/login" className={buttonVariants({ className: "h-11 self-start" })}>
          {t("signIn")}
        </IntentLink>
      </div>
    )
  }

  const succeed = () => {
    done.current = true
    setLeaving(true)
    if (trust) trustDevice(pending.account)
    toast.success(t("done"))
    router.replace(finishSignIn(pending) as never)
  }

  const submitCode = (value: string) => {
    if (done.current || busy) return
    setBusy(true)
    // An authenticator app's code when the traveler set one up in My Karvan (P6b), the demo inbox's code otherwise.
    const own = hasTwoStep(pending.account)
    const verdict = own ? (spendTotp(pending.account, value) ? ({ ok: true } as const) : ({ ok: false, reason: "unknown" } as const)) : consumeToken("two-factor", value, pending.account)
    if (verdict.ok) return succeed()
    setBusy(false)
    setCode("")
    setProblem(verdict.reason === "expired" ? "codeExpired" : verdict.reason === "tries" ? "codeTries" : "codeWrong")
    requestAnimationFrame(() => document.getElementById("two-factor-code")?.focus())
  }

  const recoveryCode = nextRecoveryCode(pending.account)

  return (
    <div className="flex flex-col gap-6" data-two-factor="">
      <form
        noValidate
        data-auth-form="two-factor"
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (useRecovery) {
            const own = spendOwnRecovery(pending.account, recovery)
            if (own === "ok") return succeed()
            if (own !== "unknown") {
              setProblem(own === "used" ? "recoveryUsed" : "recoveryWrong")
              document.getElementById("two-factor-recovery")?.focus()
              return
            }
            const verdict = spendRecoveryCode(pending.account, recovery)
            if (verdict.ok) return succeed()
            setProblem(verdict.reason === "used" ? "recoveryUsed" : "recoveryWrong")
            document.getElementById("two-factor-recovery")?.focus()
            return
          }
          if (code.length < 6) {
            setProblem("codeShort")
            document.getElementById("two-factor-code")?.focus()
            return
          }
          submitCode(code)
        }}
      >
        {useRecovery ? (
          <AuthField id="two-factor-recovery" label={t("recoveryLabel")} value={recovery} onValue={(value) => { setRecovery(value); setProblem(undefined) }} problem={problem} ltr autoComplete="off" placeholder="XXXX-XXXX" hint={t("recoveryHint")} />
        ) : (
          <OtpField
            id="two-factor-code"
            label={t("code")}
            value={code}
            onValue={(value) => {
              setCode(value)
              if (problem) setProblem(undefined)
            }}
            onComplete={submitCode}
            problem={problem}
            disabled={busy}
          />
        )}
        <CheckRow id="two-factor-trust" checked={trust} onChange={setTrust} hint={t("trustHint", { days: formatNumber(locale, TRUST_DAYS) })}>
          {t("trust", { days: formatNumber(locale, TRUST_DAYS) })}
        </CheckRow>
        <Button type="submit" className="h-11 w-full" loading={busy} data-two-factor-submit="">
          <ShieldCheck aria-hidden="true" />
          {t("submit")}
        </Button>
        <button
          type="button"
          className="min-h-11 text-sm text-primary-text underline-offset-4 hover:underline"
          data-use-recovery={useRecovery ? "back" : ""}
          onClick={() => {
            setUseRecovery(!useRecovery)
            setProblem(undefined)
            requestAnimationFrame(() => document.getElementById(useRecovery ? "two-factor-code" : "two-factor-recovery")?.focus())
          }}
        >
          {useRecovery ? t("useCode") : t("useRecovery")}
        </button>
      </form>
      {hasTwoStep(pending.account) ? (
        <AppCodeInbox account={pending.account} />
      ) : flow.inbox?.["two-factor"] ? (
        <DemoInbox
          item={flow.inbox["two-factor"]}
          extra={
            recoveryCode ? (
              <p className="text-[0.8125rem]" data-demo-recovery="">
                {t.rich("demoRecovery", {
                  code: () => (
                    <code dir="ltr" className="font-mono font-semibold">
                      {recoveryCode}
                    </code>
                  ),
                })}
              </p>
            ) : null
          }
        />
      ) : null}
      {problem === "codeExpired" || problem === "codeTries" ? (
        <Button
          type="button"
          variant="outline"
          className="h-11 self-start"
          onClick={() => {
            startTwoFactor(pending)
            setProblem(undefined)
            setCode("")
          }}
        >
          {t("newCode")}
        </Button>
      ) : null}
    </div>
  )
}

"use client"

import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { DemoInbox } from "@/components/auth/demo-inbox"
import { AuthField, FormAlert, PasswordField, ResendButton, focusFirst, settle, useFlow } from "@/components/auth/kit"
import { StrengthMeter } from "@/components/auth/strength-meter"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { DEMO_ACCOUNTS, setPassword, whoIs, whoIsAccount } from "@/lib/auth/accounts"
import { emailSchema, problemsOf, resetProblems, type Problems } from "@/lib/auth/forms"
import { consumeToken, issueToken, peekToken, updateFlow, type TokenVerdict } from "@/lib/auth/tokens"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"

function sendReset(email: string) {
  const who = whoIs(email)
  if (!who) return updateFlow((flow) => ({ ...flow, email, inbox: { ...flow.inbox, reset: { kind: "reset", value: "", until: 0, known: false } } }))
  const { value, until } = issueToken("reset", who.account)
  const base = document.documentElement.lang.startsWith("fa") ? "/fa/reset-password" : "/reset-password"
  updateFlow((flow) => ({ ...flow, email, inbox: { ...flow.inbox, reset: { kind: "reset", value: `${base}?token=${encodeURIComponent(value)}`, until, known: true } } }))
}

/** §8.16's "Forgot password": an address, and the same answer whether or not an account uses it, so the page can't be asked who's a customer. */
export function ForgotPassword() {
  const t = useTranslations("auth.forgot")
  const flow = useFlow()
  const [email, setEmail] = useState("")
  const [problem, setProblem] = useState<string | undefined>()
  const [pending, setPending] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address this tab was working on, once it can be read
    if (flow?.email && !email) setEmail(flow.email)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first time the flow is known
  }, [flow === null])

  const sent = flow?.inbox?.reset
  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        className="auth-form"
        data-auth-form="forgot"
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending) return
          const parsed = emailSchema.safeParse({ email })
          if (!parsed.success) {
            const found = problemsOf(parsed.error, ["email"])
            setProblem(found.email)
            focusFirst(found, { email: "forgot-email" })
            return
          }
          setPending(true)
          await settle()
          sendReset(parsed.data.email)
          setPending(false)
          toast.success(t("sentToast"))
        }}
      >
        <AuthField id="forgot-email" label={t("email")} type="email" autoComplete="email" inputMode="email" ltr value={email} onValue={(value) => { setEmail(value); setProblem(undefined) }} problem={problem} placeholder={t("emailPlaceholder")} />
        <Button type="submit" className="h-11 w-full" loading={pending} data-send-reset="">
          {sent ? t("sendAnother") : t("send")}
        </Button>
      </form>
      {sent ? (
        <>
          <FormAlert tone="done">
            {t.rich("sent", {
              email: () => (
                <bdi dir="ltr" className="font-medium">
                  {flow?.email}
                </bdi>
              ),
            })}
          </FormAlert>
          <DemoInbox item={sent} />
          <ResendButton purpose={`reset:${flow?.email ?? ""}`} label={t("resend")} wait={(time) => t("wait", { time })} onResend={() => flow?.email && sendReset(flow.email)} />
        </>
      ) : null}
      <p className="text-center text-sm text-muted-foreground">
        <IntentLink href="/login" className="font-medium text-primary-text underline-offset-4 hover:underline">
          {t("back")}
        </IntentLink>
      </p>
    </div>
  )
}

type LinkState = { ok: true; account: string } | Exclude<TokenVerdict, { ok: true }> | null

/**
 * §8.16's "Reset password", opened from the reset link: the link is checked before the form shows, and spent only when the new password
 * is saved. The demo's two shared accounts keep their passwords, and the page says why instead of pretending to change them.
 */
export function ResetPassword() {
  const t = useTranslations("auth.reset")
  const locale = useLocale() as Locale
  const router = useRouter()
  const [link, setLink] = useState<LinkState>(null)
  const [token, setToken] = useState("")
  const [password, setPasswordValue] = useState("")
  const [problems, setProblems] = useState<Problems>({})
  const [pending, setPending] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("token") ?? ""
    /* eslint-disable react-hooks/set-state-in-effect -- the link can be read only once mounted */
    setToken(raw)
    setLink(raw ? peekToken("reset", raw) : { ok: false, reason: "unknown" })
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  if (link === null) return <div className="min-h-80" aria-busy="true" />
  if (!link.ok)
    return (
      <div className="flex flex-col gap-4" data-reset-failed={link.reason}>
        <FormAlert>{t(`failed.${link.reason}`)}</FormAlert>
        <IntentLink href="/forgot-password" className={buttonVariants({ className: "h-11 self-start" })}>
          {t("again")}
        </IntentLink>
      </div>
    )

  const who = whoIsAccount(link.account)
  const shared = DEMO_ACCOUNTS.find((item) => item.account === link.account)
  if (shared)
    return (
      <div className="flex flex-col gap-4" data-reset-shared={shared.role}>
        <FormAlert tone="done">{t("shared", { password: shared.password })}</FormAlert>
        <IntentLink href="/login" className={buttonVariants({ className: "h-11 self-start" })}>
          {t("signIn")}
        </IntentLink>
      </div>
    )

  return (
    <form
      ref={form}
      noValidate
      className="auth-form"
      data-auth-form="reset"
      onSubmit={async (event) => {
        event.preventDefault()
        if (pending) return
        const typed = (form.current?.elements.namedItem("password") as HTMLInputElement | null)?.value ?? ""
        const confirm = (form.current?.elements.namedItem("confirm") as HTMLInputElement | null)?.value ?? ""
        const found = resetProblems(typed, confirm, { email: who?.email })
        if (Object.keys(found).length > 0) {
          setProblems(found)
          focusFirst(found, { password: "reset-password", confirm: "reset-confirm" })
          return
        }
        setProblems({})
        setPending(true)
        const verdict = consumeToken("reset", token)
        if (!verdict.ok) {
          setPending(false)
          setLink(verdict)
          return
        }
        await Promise.all([setPassword(verdict.account, typed), settle()])
        updateFlow((flow) => ({ ...flow, email: who?.email, inbox: undefined }))
        window.history.replaceState(window.history.state, "", window.location.pathname)
        toast.success(t("done"))
        router.push("/login")
      }}
    >
      {who ? (
        <p className="text-sm text-muted-foreground">
          {t.rich("for", {
            email: () => (
              <bdi dir="ltr" className="font-medium text-foreground">
                {who.email}
              </bdi>
            ),
          })}
        </p>
      ) : null}
      <div>
        <PasswordField id="reset-password" name="password" label={t("password")} autoComplete="new-password" problem={problems.password} onValue={setPasswordValue} describedBy="reset-strength" />
        <StrengthMeter id="reset-strength" value={password} name="" email={who?.email ?? ""} locale={locale} />
      </div>
      <PasswordField id="reset-confirm" name="confirm" label={t("confirm")} autoComplete="new-password" problem={problems.confirm} />
      <Button type="submit" className="h-11 w-full" loading={pending} data-save-password="">
        {t("submit")}
      </Button>
    </form>
  )
}

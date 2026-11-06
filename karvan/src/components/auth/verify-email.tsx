"use client"

import { MailCheck } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { DemoInbox } from "@/components/auth/demo-inbox"
import { FormAlert, ResendButton, useFlow } from "@/components/auth/kit"
import { OtpField } from "@/components/auth/otp-field"
import { IntentLink } from "@/components/site/intent-link"
import { buttonVariants } from "@/components/ui/button"
import { markVerified, whoIs } from "@/lib/auth/accounts"
import { finishSignIn, sendVerifyCode } from "@/lib/auth/sign-in"
import { consumeToken } from "@/lib/auth/tokens"
import { useRouter } from "@/lib/i18n/navigation"

/** The providers' own inboxes, as plain links: nothing here opens an app or reads a mailbox. */
const MAIL_APPS = [
  { id: "gmail", href: "https://mail.google.com/mail/u/0/#inbox" },
  { id: "outlook", href: "https://outlook.live.com/mail/0/inbox" },
  { id: "yahoo", href: "https://mail.yahoo.com/" },
  { id: "proton", href: "https://mail.proton.me/u/0/inbox" },
] as const

/**
 * §8.16's "Verify email": six boxes for the code, which arrives in the demo's inbox, a resend whose wait survives a reload and a second
 * tab, and links to the big mail services' inboxes. The address comes from this tab, never from the link.
 */
export function VerifyEmail() {
  const t = useTranslations("auth.verify")
  const router = useRouter()
  const flow = useFlow()
  const [code, setCode] = useState("")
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
  const email = flow.email
  const who = email ? whoIs(email) : null
  if (!email || !who) {
    return (
      <div className="flex flex-col gap-4" data-verify-empty="">
        <FormAlert>{t("none")}</FormAlert>
        <div className="flex flex-wrap gap-2">
          <IntentLink href="/register" className={buttonVariants({ className: "h-11" })}>
            {t("register")}
          </IntentLink>
          <IntentLink href="/login" className={buttonVariants({ variant: "outline", className: "h-11" })}>
            {t("signIn")}
          </IntentLink>
        </div>
      </div>
    )
  }

  const submit = (value: string) => {
    if (done.current || busy) return
    setBusy(true)
    const verdict = consumeToken("verify", value, who.account)
    if (!verdict.ok) {
      setBusy(false)
      setCode("")
      setProblem(verdict.reason === "expired" ? "codeExpired" : verdict.reason === "tries" ? "codeTries" : "codeWrong")
      requestAnimationFrame(() => document.getElementById("verify-code")?.focus())
      return
    }
    done.current = true
    setLeaving(true)
    if (who.account.startsWith("acc-")) markVerified(who.account)
    const claimed = flow.claimed ?? 0
    toast.success(claimed > 0 ? t("doneClaimed", { count: claimed }) : t("done"))
    const to = flow.pending ? finishSignIn(flow.pending) : "/login"
    router.replace(to as never)
  }

  return (
    <div className="flex flex-col gap-6" data-verify="">
      <p className="flex items-start gap-2.5 text-sm leading-relaxed">
        <MailCheck aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-primary-text" />
        <span>
          {t.rich("sent", {
            email: () => (
              <bdi dir="ltr" className="font-medium" data-verify-email="">
                {email}
              </bdi>
            ),
          })}
        </span>
      </p>
      <form
        noValidate
        data-auth-form="verify"
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (code.length < 6) {
            setProblem("codeShort")
            document.getElementById("verify-code")?.focus()
            return
          }
          submit(code)
        }}
      >
        <OtpField
          id="verify-code"
          label={t("code")}
          value={code}
          onValue={(value) => {
            setCode(value)
            if (problem) setProblem(undefined)
          }}
          onComplete={submit}
          problem={problem}
          disabled={busy}
        />
        <p className="checkout-hint -mt-2">{t("auto")}</p>
      </form>
      {flow.inbox?.verify ? <DemoInbox item={flow.inbox.verify} /> : null}
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{t("noCode")}</p>
        <ResendButton
          purpose={`verify:${who.account}`}
          label={t("resend")}
          wait={(time) => t("wait", { time })}
          onResend={() => {
            sendVerifyCode(email, who.account)
            setCode("")
            setProblem(undefined)
            toast.success(t("resent"))
          }}
        />
      </div>
      <nav aria-label={t("appsLabel")} className="flex flex-col gap-2">
        <p className="text-sm font-medium">{t("apps")}</p>
        <ul className="flex flex-wrap gap-2">
          {MAIL_APPS.map((app) => (
            <li key={app.id}>
              <a href={app.href} target="_blank" rel="noopener noreferrer" className="auth-chip" data-mail-app={app.id}>
                {t(`app.${app.id}`)}
                <span className="sr-only">{t("newTab")}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

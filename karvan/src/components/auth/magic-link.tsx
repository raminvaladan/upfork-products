"use client"

import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { DemoInbox } from "@/components/auth/demo-inbox"
import { AuthField, FormAlert, ResendButton, focusFirst, settle, useFlow, useNext } from "@/components/auth/kit"
import { OtpField } from "@/components/auth/otp-field"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { whoIs, whoIsAccount } from "@/lib/auth/accounts"
import { emailSchema, problemsOf } from "@/lib/auth/forms"
import { safeNext } from "@/lib/auth/next"
import { continueSignIn } from "@/lib/auth/sign-in"
import { consumeToken, issueToken, updateFlow, type TokenVerdict } from "@/lib/auth/tokens"
import { useRouter } from "@/lib/i18n/navigation"

type Arrival = { state: "checking" } | { state: "failed"; reason: Exclude<TokenVerdict, { ok: true }>["reason"] } | null

/** Sends the link and its code to the demo inbox. For an address nobody uses, the inbox says a real site would send nothing. */
function sendLink(email: string, next: string | null) {
  const who = whoIs(email)
  if (!who) {
    updateFlow((flow) => ({ ...flow, email, inbox: { ...flow.inbox, magic: { kind: "magic", value: "", until: 0, known: false } } }))
    return
  }
  const link = issueToken("magic", who.account)
  const code = issueToken("magic-code", who.account)
  const url = `${window.location.pathname}?token=${encodeURIComponent(link.value)}${next ? `&next=${encodeURIComponent(next)}` : ""}`
  updateFlow((flow) => ({ ...flow, email, inbox: { ...flow.inbox, magic: { kind: "magic", value: url, until: link.until, known: true, code: code.value } } }))
}

/**
 * §8.16's "Magic link / OTP": an address, then a link and a code in the demo inbox, either of which signs in once and expires in fifteen
 * minutes. Opened with `?token=`, it spends the token at once and takes it out of the address, so it isn't left in history; a used,
 * expired or replaced link each gets its own sentence and a way to send another.
 */
export function MagicLink() {
  const t = useTranslations("auth.magic")
  const router = useRouter()
  const flow = useFlow()
  const next = useNext()
  const [email, setEmail] = useState("")
  const [problem, setProblem] = useState<string | undefined>()
  const [codeProblem, setCodeProblem] = useState<string | undefined>()
  const [code, setCode] = useState("")
  const [pending, setPending] = useState(false)
  const [arrival, setArrival] = useState<Arrival>(null)
  const done = useRef(false)

  // `next` is read from the address here: on arrival this runs from the first effect, before `useNext` has its client value.
  const signIn = (account: string) => {
    const who = whoIsAccount(account)
    if (!who) return setArrival({ state: "failed", reason: "unknown" })
    done.current = true
    const step = continueSignIn({ role: who.role, account: who.customer, remember: true, next: safeNext(new URLSearchParams(window.location.search).get("next")) }, who.email)
    if (step.step === "two-factor") return router.push("/two-factor")
    if (step.step === "verify") return router.push("/verify-email")
    if (step.step === "signed-in") {
      toast.success(t("welcome"))
      router.replace(step.to as never)
    }
  }

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token")
    if (!token || done.current) return
    // Out of the address and out of history before anything else, whatever the answer.
    const rest = new URLSearchParams(window.location.search)
    rest.delete("token")
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${rest.size ? `?${rest}` : ""}`)
    const verdict = consumeToken("magic", token)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the link's answer is known only once the page can read it
    if (!verdict.ok) setArrival({ state: "failed", reason: verdict.reason })
    else {
      setArrival({ state: "checking" })
      signIn(verdict.account)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address this tab was working on, once it can be read
    if (flow?.email && !email) setEmail(flow.email)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first time the flow is known
  }, [flow === null])

  if (arrival?.state === "checking") return <p className="text-sm text-muted-foreground" role="status">{t("checking")}</p>
  if (arrival?.state === "failed")
    return (
      <div className="flex flex-col gap-4" data-magic-failed={arrival.reason}>
        <FormAlert>{t(`failed.${arrival.reason}`)}</FormAlert>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-11" onClick={() => setArrival(null)}>
            {t("again")}
          </Button>
          <IntentLink href="/login" className={buttonVariants({ variant: "outline", className: "h-11" })}>
            {t("password")}
          </IntentLink>
        </div>
      </div>
    )

  const sent = flow?.inbox?.magic
  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        className="auth-form"
        data-auth-form="magic"
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending) return
          const parsed = emailSchema.safeParse({ email })
          if (!parsed.success) {
            const found = problemsOf(parsed.error, ["email"])
            setProblem(found.email)
            focusFirst(found, { email: "magic-email" })
            return
          }
          setPending(true)
          await settle()
          sendLink(parsed.data.email, next)
          setPending(false)
          toast.success(t("sentToast"))
        }}
      >
        <AuthField id="magic-email" label={t("email")} type="email" autoComplete="email" inputMode="email" ltr value={email} onValue={(value) => { setEmail(value); setProblem(undefined) }} problem={problem} placeholder={t("emailPlaceholder")} />
        <Button type="submit" className="h-11 w-full" loading={pending} data-send-magic="">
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
          <DemoInbox item={sent} extra={sent.code ? <p className="text-[0.8125rem]">{t.rich("demoCode", { code: () => <code dir="ltr" className="font-mono text-base font-semibold" data-inbox-magic-code="">{sent.code}</code> })}</p> : null} />
          {sent.known ? (
            <form noValidate data-auth-form="magic-code" onSubmit={(event) => event.preventDefault()}>
              <OtpField
                id="magic-code"
                label={t("code")}
                value={code}
                onValue={(value) => {
                  setCode(value)
                  setCodeProblem(undefined)
                }}
                onComplete={(value) => {
                  const who = flow?.email ? whoIs(flow.email) : null
                  const verdict = who ? consumeToken("magic-code", value, who.account) : ({ ok: false, reason: "unknown" } as const)
                  if (verdict.ok) return signIn(verdict.account)
                  setCode("")
                  setCodeProblem(verdict.reason === "expired" ? "codeExpired" : verdict.reason === "tries" ? "codeTries" : "codeWrong")
                }}
                problem={codeProblem}
              />
            </form>
          ) : null}
          <ResendButton purpose={`magic:${flow?.email ?? ""}`} label={t("resend")} wait={(time) => t("wait", { time })} onResend={() => flow?.email && sendLink(flow.email, next)} />
        </>
      ) : null}
      <p className="text-center text-sm text-muted-foreground">
        <IntentLink href="/login" className="font-medium text-primary-text underline-offset-4 hover:underline">
          {t("password")}
        </IntentLink>
      </p>
    </div>
  )
}

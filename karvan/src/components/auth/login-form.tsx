"use client"

import { KeyRound, Mail } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { AuthField, CheckRow, FormAlert, PasswordField, focusFirst, settle, useNext } from "@/components/auth/kit"
import { SocialSignIn } from "@/components/auth/social"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { DEMO_ACCOUNTS } from "@/lib/auth/accounts"
import { problemsOf, signInSchema, type Problems } from "@/lib/auth/forms"
import { loginHref } from "@/lib/auth/next"
import { signInWithPassword } from "@/lib/auth/sign-in"
import { readFlow, updateFlow } from "@/lib/auth/tokens"
import { useRouter } from "@/lib/i18n/navigation"
import { useRoleStore } from "@/stores/shell"

const IDS = { email: "login-email", password: "login-password" }

/** §8.16's sign-in: e-mail and password, show and hide, keep me signed in, a link by e-mail, three providers, and the demo's two people. */
export function LoginForm() {
  const t = useTranslations("auth.login")
  const router = useRouter()
  const next = useNext()
  const role = useRoleStore((state) => state.role)
  const signOut = useRoleStore((state) => state.signOut)
  const [email, setEmail] = useState("")
  const [remember, setRemember] = useState(true)
  const [problems, setProblems] = useState<Problems>({})
  const [failed, setFailed] = useState(false)
  const [pending, setPending] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const submit = useRef<HTMLButtonElement>(null)

  const passwordInput = () => form.current?.elements.namedItem("password") as HTMLInputElement | null

  // The address this tab was working on (after a reset, say), once it can be read: never from the link.
  useEffect(() => {
    const known = readFlow().email
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this tab's flow exists only once mounted
    if (known) setEmail(known)
  }, [])

  if (role !== "guest") {
    return (
      <div className="flex flex-col gap-4" data-signed-in-already={role}>
        <FormAlert tone="done">{t(role === "admin" ? "alreadyAdmin" : "alreadyTraveler")}</FormAlert>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-11" onClick={() => router.replace((next ?? "/") as never)}>
            {t("continue")}
          </Button>
          <Button type="button" variant="outline" className="h-11" onClick={() => signOut()} data-use-another="">
            {t("another")}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="auth-chips" role="group" aria-label={t("demoLabel")} data-demo-chips="">
        <span className="text-[0.8125rem] font-medium">{t("demoTry")}</span>
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.role}
            type="button"
            className="auth-chip"
            data-demo-chip={account.role}
            onClick={() => {
              setEmail(account.email)
              const input = passwordInput()
              if (input) input.value = account.password
              setProblems({})
              setFailed(false)
              submit.current?.focus()
            }}
          >
            <KeyRound aria-hidden="true" className="size-3.5" />
            {t(`demo.${account.role}`)}
          </button>
        ))}
        <p className="w-full text-xs leading-relaxed text-muted-foreground">{t("demoHint")}</p>
      </div>

      <form
        ref={form}
        noValidate
        className="auth-form"
        data-auth-form="login"
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending) return
          const password = passwordInput()?.value ?? ""
          const parsed = signInSchema.safeParse({ email, password, remember })
          setFailed(false)
          if (!parsed.success) {
            const found = problemsOf(parsed.error, ["email", "password"])
            setProblems(found)
            focusFirst(found, { email: IDS.email, password: IDS.password })
            return
          }
          setProblems({})
          setPending(true)
          const [step] = await Promise.all([signInWithPassword({ email: parsed.data.email, password, remember, next }), settle()])
          if (step.step === "mismatch") {
            setPending(false)
            setFailed(true)
            const input = passwordInput()
            if (input) {
              input.value = ""
              input.focus()
            }
            return
          }
          if (step.step === "verify") return router.push("/verify-email")
          if (step.step === "two-factor") return router.push("/two-factor")
          toast.success(t("welcome"))
          router.replace(step.to as never)
        }}
      >
        <AuthField id={IDS.email} label={t("email")} type="email" autoComplete="username" inputMode="email" ltr value={email} onValue={setEmail} problem={problems.email} placeholder={t("emailPlaceholder")} />
        <PasswordField
          id={IDS.password}
          name="password"
          label={t("password")}
          autoComplete="current-password"
          problem={problems.password}
          action={
            <IntentLink
              href="/forgot-password"
              className="text-[0.8125rem] text-primary-text underline-offset-4 hover:underline"
              onClick={() => {
                // The address goes with them in this tab, never in the link.
                if (email.trim()) updateFlow((flow) => ({ ...flow, email: email.trim() }))
              }}
            >
              {t("forgot")}
            </IntentLink>
          }
        />
        <CheckRow id="login-remember" checked={remember} onChange={setRemember} hint={t("rememberHint")}>
          {t("remember")}
        </CheckRow>
        {failed ? (
          <FormAlert>
            {t.rich("mismatch", {
              reset: (chunk) => (
                <IntentLink href="/forgot-password" className="underline underline-offset-4" onClick={() => updateFlow((flow) => ({ ...flow, email: email.trim() }))}>
                  {chunk}
                </IntentLink>
              ),
            })}
          </FormAlert>
        ) : null}
        <Button ref={submit} type="submit" className="h-11 w-full" loading={pending} data-sign-in="">
          {t("submit")}
        </Button>
        <IntentLink href="/magic-link" className="inline-flex min-h-11 items-center justify-center gap-2 text-sm text-primary-text underline-offset-4 hover:underline" onClick={() => email.trim() && updateFlow((flow) => ({ ...flow, email: email.trim() }))} data-magic-link-link="">
          <Mail aria-hidden="true" className="size-4" />
          {t("magic")}
        </IntentLink>
      </form>

      <p className="auth-divider">{t("or")}</p>
      <SocialSignIn mode="in" next={next} />

      <p className="text-center text-sm text-muted-foreground">
        {t.rich("new", {
          link: (chunk) => (
            <IntentLink href={loginHref(next, "/register") as never} className="font-medium text-primary-text underline-offset-4 hover:underline">
              {chunk}
            </IntentLink>
          ),
        })}
      </p>
    </div>
  )
}

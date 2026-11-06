"use client"

import { ExternalLink } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { AuthField, CheckRow, FormAlert, PasswordField, focusFirst, settle, useNext } from "@/components/auth/kit"
import { SocialSignIn } from "@/components/auth/social"
import { StrengthMeter } from "@/components/auth/strength-meter"
import { CountryPicker } from "@/components/site/checkout/country-picker"
import { IntentLink } from "@/components/site/intent-link"
import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { register } from "@/lib/auth/accounts"
import { newPasswordProblem, problemsOf, readTyped, registerSchema, type Problems } from "@/lib/auth/forms"
import { loginHref } from "@/lib/auth/next"
import { sendVerifyCode } from "@/lib/auth/sign-in"
import { readFlow, updateFlow, type RegisterDraft } from "@/lib/auth/tokens"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"

const IDS = { name: "register-name", email: "register-email", password: "register-password", country: "register-country", terms: "register-terms-field" }
const ORDER = ["name", "email", "password", "country", "terms"] as const
const EMPTY: RegisterDraft = { name: "", email: "", country: "", marketing: false }

/**
 * §8.16's sign-up: name, e-mail, a password with an honest meter and rules about guessing, country, a newsletter box and the terms, both
 * unticked. What's typed (never the password) stays in this tab while someone reads the terms, which open in a new tab anyway. A guest
 * who booked with this address gets their bookings with the account (`register`).
 */
export function RegisterForm() {
  const t = useTranslations("auth.register")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const router = useRouter()
  const next = useNext()
  const [draft, setDraft] = useState<RegisterDraft>(EMPTY)
  const [password, setPassword] = useState("")
  const [terms, setTerms] = useState(false)
  const [problems, setProblems] = useState<Problems>({})
  const [taken, setTaken] = useState(false)
  const [pending, setPending] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  // What this tab had typed, after hydration, so the server's empty form and the first client render agree.
  useEffect(() => {
    const saved = readFlow().draft
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a stored draft can only be read once mounted
    if (saved) setDraft(saved)
  }, [])

  const change = (patch: Partial<RegisterDraft>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    updateFlow((flow) => ({ ...flow, draft: next }))
    setTaken(false)
    if (Object.keys(problems).length > 0) setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))))
  }

  return (
    <div className="flex flex-col gap-6">
      <SocialSignIn mode="up" next={next} />
      <p className="auth-divider">{t("or")}</p>
      <form
        ref={form}
        noValidate
        className="auth-form"
        data-auth-form="register"
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending) return
          const typed = (form.current?.elements.namedItem("password") as HTMLInputElement | null)?.value ?? ""
          const parsed = registerSchema.safeParse({ ...draft, password: typed, terms })
          // Every field's problem at once, the password's strength included, in the form's order.
          const found = parsed.success ? {} : problemsOf(parsed.error, ORDER)
          const weak = newPasswordProblem(typed, { name: readTyped(draft.name), email: readTyped(draft.email) })
          if (weak) found.password = weak
          const ordered = Object.fromEntries(ORDER.filter((field) => found[field]).map((field) => [field, found[field]]))
          if (!parsed.success || weak) {
            setProblems(ordered)
            focusFirst(ordered, IDS)
            return
          }
          setProblems({})
          setPending(true)
          const [result] = await Promise.all([register({ name: parsed.data.name, email: parsed.data.email, password: typed, country: parsed.data.country, marketing: parsed.data.marketing, locale, currency }), settle()])
          if (!result.ok) {
            setPending(false)
            setTaken(true)
            focusFirst({ email: "taken" }, IDS)
            return
          }
          updateFlow((flow) => ({ ...flow, draft: undefined, email: result.account.email, claimed: result.claimed, pending: { role: "traveler", account: result.account.customer, remember: true, next: next ?? "/onboarding" } }))
          sendVerifyCode(result.account.email, result.account.id)
          toast.success(t("created"))
          router.push("/verify-email")
        }}
      >
        <AuthField id={IDS.name} label={t("name")} autoComplete="name" value={draft.name} onValue={(name) => change({ name })} problem={problems.name} placeholder={t("namePlaceholder")} />
        <div>
          <AuthField id={IDS.email} label={t("email")} type="email" autoComplete="email" inputMode="email" ltr value={draft.email} onValue={(email) => change({ email })} problem={problems.email} placeholder={t("emailPlaceholder")} />
          {taken ? (
            <div className="mt-2">
              <FormAlert>
                {t.rich("taken", {
                  signIn: (chunk) => (
                    <IntentLink href={loginHref(next)} className="underline underline-offset-4">
                      {chunk}
                    </IntentLink>
                  ),
                  reset: (chunk) => (
                    <IntentLink href="/forgot-password" className="underline underline-offset-4" onClick={() => updateFlow((flow) => ({ ...flow, email: draft.email.trim() }))}>
                      {chunk}
                    </IntentLink>
                  ),
                })}
              </FormAlert>
            </div>
          ) : null}
        </div>
        <div>
          <PasswordField id={IDS.password} name="password" label={t("password")} autoComplete="new-password" problem={problems.password} onValue={setPassword} describedBy="register-strength" />
          <StrengthMeter id="register-strength" value={password} name={draft.name} email={draft.email} locale={locale} />
        </div>
        <div id={`${IDS.country}-field`}>
          <CountryPicker id={IDS.country} label={t("country")} value={draft.country || null} onValue={(country) => change({ country })} placeholder={t("countryPlaceholder")} problem={problems.country ? { code: problems.country } : undefined} errorScope="auth.errors" />
        </div>
        <CheckRow id="register-marketing" checked={draft.marketing} onChange={(marketing) => change({ marketing })} hint={t("marketingHint")}>
          {t("marketing")}
        </CheckRow>
        <CheckRow id="register-terms" checked={terms} onChange={(value) => { setTerms(value); setProblems((current) => ({ ...current, terms: undefined })) }} problem={problems.terms}>
          {t.rich("terms", {
            terms: (chunk) => (
              <a href={locale === "fa" ? "/fa/legal/terms" : "/legal/terms"} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-primary-text underline underline-offset-4">
                {chunk}
                <ExternalLink aria-hidden="true" className="size-3.5" />
                <span className="sr-only">{t("newTab")}</span>
              </a>
            ),
            privacy: (chunk) => (
              <a href={locale === "fa" ? "/fa/legal/privacy" : "/legal/privacy"} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-primary-text underline underline-offset-4">
                {chunk}
                <ExternalLink aria-hidden="true" className="size-3.5" />
                <span className="sr-only">{t("newTab")}</span>
              </a>
            ),
          })}
        </CheckRow>
        <Button type="submit" className="h-11 w-full" loading={pending} data-register="">
          {t("submit")}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t.rich("have", {
          link: (chunk) => (
            <IntentLink href={loginHref(next)} className="font-medium text-primary-text underline-offset-4 hover:underline">
              {chunk}
            </IntentLink>
          ),
        })}
      </p>
    </div>
  )
}

"use client"

import { CircleCheck, Laptop, LogOut, Monitor, ShieldCheck, ShieldOff, Smartphone, Tablet } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"

import { PasswordField } from "@/components/auth/kit"
import { StrengthMeter } from "@/components/auth/strength-meter"
import { AccountGate, Bone } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { SEEDED_DEVICES, SEEDED_SIGN_INS, SIGN_IN_DAYS } from "@/lib/account/programme"
import type { AccountRows } from "@/lib/account/rows"
import { overlayVersion, subscribeOverlay } from "@/lib/api/overlay-store"
import { accountByCustomer, demoAccount, passwordMatches, setAccountTwoFactor, setPassword } from "@/lib/auth/accounts"
import { newPasswordProblem } from "@/lib/auth/forms"
import { disableTwoStep, recoveryLeft, securityOf, signInsOf, signOutDevices } from "@/lib/auth/security"
import { useNow } from "@/lib/clock-react"
import { formatInstant, formatNumber, formatTimeAgo } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import type { Customer } from "@/lib/schemas/people"

const TwoStepSetup = lazy(() => import("./two-step-setup"))

/** This browser, named the way a person would: the browser and the system, read from the user agent. */
function thisBrowser() {
  const agent = typeof navigator === "undefined" ? "" : navigator.userAgent
  const browser = /Edg\//.test(agent) ? "Edge" : /Firefox\//.test(agent) ? "Firefox" : /Chrome\//.test(agent) ? "Chrome" : /Safari\//.test(agent) ? "Safari" : "Browser"
  const system = /Windows/.test(agent) ? "Windows" : /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iOS" : /Mac OS/.test(agent) ? "macOS" : /Linux/.test(agent) ? "Linux" : ""
  const kind = /iPhone|Android.+Mobile/.test(agent) ? "phone" : /iPad|Tablet/.test(agent) ? "tablet" : "laptop"
  return { browser, system, kind }
}

/** Overlay-backed reads (`security.ts`) re-read whenever the overlay moves, the same way the account rows do. */
const useOverlayTick = () => useSyncExternalStore(subscribeOverlay, overlayVersion, () => -1)

function PasswordCard({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.security.password")
  const locale = useLocale() as Locale
  const [next, setNext] = useState("")
  const [problems, setProblems] = useState<{ current?: string; next?: string }>({})
  const [busy, setBusy] = useState(false)
  const shared = demoAccount(customer.email) !== null
  const account = accountByCustomer(customer.id)
  return (
    <section className="account-card grid content-start gap-3" aria-labelledby="password-title" data-password-card={shared ? "demo" : "own"}>
      <h2 id="password-title" className="type-h4">
        {t("title")}
      </h2>
      {shared || !account ? (
        <>
          <p className="max-w-prose text-[0.875rem] text-muted-foreground">{t("shared")}</p>
          <IntentLink href={"/register" as never} className={buttonVariants({ variant: "outline", className: "h-10 justify-self-start" })}>
            {t("makeOwn")}
          </IntentLink>
        </>
      ) : (
        <form
          className="grid max-w-md gap-3"
          noValidate
          onSubmit={async (event) => {
            event.preventDefault()
            const form = event.currentTarget
            const current = (form.elements.namedItem("current") as HTMLInputElement).value
            const fresh = (form.elements.namedItem("new") as HTMLInputElement).value
            const nextProblem = newPasswordProblem(fresh, { name: customer.name.en, email: customer.email }) ?? (fresh === current ? "passwordSame" : undefined)
            if (!current) return setProblems({ current: "passwordRequired" })
            setBusy(true)
            try {
              if (!(await passwordMatches(customer.email, current))) return setProblems({ current: "passwordNotCurrent" })
              if (nextProblem) return setProblems({ next: nextProblem })
              await setPassword(account.id, fresh)
              form.reset()
              setNext("")
              setProblems({})
              toast.success(t("changed"))
            } finally {
              setBusy(false)
            }
          }}
          data-password-form=""
        >
          <PasswordField id="password-current" name="current" label={t("current")} autoComplete="current-password" problem={problems.current} />
          <PasswordField id="password-new" name="new" label={t("new")} autoComplete="new-password" problem={problems.next} onValue={setNext} describedBy="password-meter" />
          <StrengthMeter id="password-meter" value={next} name={customer.name.en} email={customer.email} locale={locale} />
          <Button type="submit" className="h-11 justify-self-start" disabled={busy} aria-busy={busy || undefined} data-password-save="">
            {t("save")}
          </Button>
        </form>
      )}
    </section>
  )
}

function TwoStepCard({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.security.twoStep")
  const locale = useLocale() as Locale
  useOverlayTick()
  const security = securityOf(customer.id)
  const account = accountByCustomer(customer.id)
  const [setting, setSetting] = useState(false)
  const [turningOff, setTurningOff] = useState(false)
  const [problem, setProblem] = useState<string | undefined>()
  const on = security.totp !== null
  return (
    <section className="account-card grid content-start gap-3" aria-labelledby="two-step-title" data-two-step={on ? "on" : "off"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="two-step-title" className="type-h4 flex items-center gap-2">
            {on ? <ShieldCheck aria-hidden="true" className="size-5 text-success-text" /> : <ShieldOff aria-hidden="true" className="size-5 text-muted-foreground" />}
            {t("title")}
          </h2>
          <p className="mt-1 max-w-prose text-[0.875rem] text-muted-foreground">{on ? t("onLead", { date: formatInstant(locale, (security.totp as { since: string }).since, { dateStyle: "medium" }), left: formatNumber(locale, recoveryLeft(customer.id)) }) : t("offLead")}</p>
        </div>
        <span className={on ? "account-chip bg-success-soft text-success-text" : "account-chip bg-muted text-muted-foreground"} data-two-step-state="">
          {on ? t("on") : t("off")}
        </span>
      </div>
      {setting ? (
        <Suspense fallback={<Bone className="h-64 w-full" />}>
          <TwoStepSetup customerId={customer.id} accountId={account?.id ?? null} email={customer.email} onDone={() => setSetting(false)} onCancel={() => setSetting(false)} />
        </Suspense>
      ) : on && turningOff ? (
        <form
          className="grid max-w-md gap-3"
          noValidate
          onSubmit={async (event) => {
            event.preventDefault()
            const typed = (event.currentTarget.elements.namedItem("confirm") as HTMLInputElement).value
            if (!typed) return setProblem("passwordRequired")
            if (!(await passwordMatches(customer.email, typed))) return setProblem("passwordNotCurrent")
            disableTwoStep(customer.id)
            if (account) setAccountTwoFactor(account.id, false)
            setTurningOff(false)
            setProblem(undefined)
            toast.success(t("turnedOff"))
          }}
          data-two-step-off-form=""
        >
          <p className="text-[0.875rem]">{t("offAsk")}</p>
          <PasswordField id="two-step-password" name="confirm" label={t("password")} autoComplete="current-password" problem={problem} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="destructive" className="h-11" data-two-step-off-confirm="">
              {t("turnOff")}
            </Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => setTurningOff(false)}>
              {t("keep")}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {on ? (
            <Button type="button" variant="outline" className="h-11" onClick={() => setTurningOff(true)} data-two-step-off="">
              {t("turnOff")}
            </Button>
          ) : (
            <Button type="button" className="h-11" onClick={() => setSetting(true)} onPointerEnter={() => void import("./two-step-setup")} data-two-step-on="">
              <ShieldCheck aria-hidden="true" className="size-4" />
              {t("turnOn")}
            </Button>
          )}
        </div>
      )}
    </section>
  )
}

function Devices({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.security.devices")
  const locale = useLocale() as Locale
  const now = useNow()
  useOverlayTick()
  const out = new Set(securityOf(customer.id).signedOut)
  const here = thisBrowser()
  const icons = { phone: Smartphone, tablet: Tablet, laptop: Laptop }
  const others = SEEDED_DEVICES.filter((device) => !out.has(device.id))
  return (
    <section className="account-card grid content-start gap-3" aria-labelledby="devices-title" data-devices={others.length + 1}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="devices-title" className="type-h4">
            {t("title")}
          </h2>
          <p className="mt-0.5 max-w-prose text-[0.8125rem] text-muted-foreground">{t("lead")}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-10"
          disabled={others.length === 0}
          onClick={() => {
            signOutDevices(customer.id, SEEDED_DEVICES.map((device) => device.id))
            toast.success(t("signedOutAll", { count: others.length }))
          }}
          data-sign-out-others=""
        >
          <LogOut aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          {t("signOutOthers")}
        </Button>
      </div>
      <ul className="grid grid-cols-1">
        <li className="device-row" data-device="this">
          <Monitor aria-hidden="true" className="size-5 text-primary-text" />
          <span className="min-w-0 flex-1">
            <span className="block text-[0.875rem] font-medium">
              {here.browser}
              {here.system ? ` · ${here.system}` : ""}
            </span>
            <span className="block text-xs text-muted-foreground">{t("thisOne")}</span>
          </span>
          <span className="account-chip bg-success-soft text-success-text">{t("now")}</span>
        </li>
        {SEEDED_DEVICES.map((device) => {
          const Icon = icons[device.kind]
          const signedOut = out.has(device.id)
          const at = now === null ? null : now - (device.daysAgo * 24 + device.hoursAgo) * 3_600_000
          return (
            <li key={device.id} className="device-row" data-device={device.id} data-signed-out={signedOut ? "" : undefined}>
              <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.875rem] font-medium">
                  {device.name} · {device.browser}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {device.city[locale]}
                  {at !== null ? `${separator(locale)}${formatTimeAgo(locale, new Date(at).toISOString(), now as number)}` : ""}
                </span>
              </span>
              {signedOut ? <span className="account-chip bg-muted text-muted-foreground">{t("signedOut")}</span> : <span className="text-xs text-muted-foreground">{t("example")}</span>}
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-muted-foreground">{t("demo")}</p>
    </section>
  )
}

function History({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.security.history")
  const locale = useLocale() as Locale
  const now = useNow()
  useOverlayTick()
  if (now === null) return <Bone className="h-64 w-full" />
  const here = thisBrowser()
  const mine = signInsOf(customer.id)
    .filter((row) => now - new Date(row.at).getTime() < SIGN_IN_DAYS * 86_400_000)
    .map((row) => ({ id: row.id, at: row.at, where: `${here.browser}${here.system ? ` · ${here.system}` : ""}`, place: t("thisBrowser"), ok: true, method: null as string | null }))
  const day = (daysAgo: number, hour: number) => {
    const date = new Date(now - daysAgo * 86_400_000)
    date.setHours(hour, 12, 0, 0)
    return date.toISOString()
  }
  const seeded = SEEDED_SIGN_INS.map((row) => {
    const device = SEEDED_DEVICES.find((item) => item.id === row.device) as (typeof SEEDED_DEVICES)[number]
    return { id: row.id, at: day(row.daysAgo, row.hour), where: `${device.name} · ${device.browser}`, place: device.city[locale], ok: row.ok, method: row.method }
  })
  const list = [...mine, ...seeded].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <section className="account-card grid content-start gap-3" aria-labelledby="history-title" data-sign-ins={list.length}>
      <div>
        <h2 id="history-title" className="type-h4">
          {t("title")}
        </h2>
        <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{t("lead", { days: formatNumber(locale, SIGN_IN_DAYS) })}</p>
      </div>
      <ul className="grid grid-cols-1">
        {list.map((row) => (
          <li key={row.id} className="device-row" data-sign-in={row.ok ? "ok" : "failed"}>
            {row.ok ? <CircleCheck aria-hidden="true" className="size-4 text-success-text" /> : <ShieldOff aria-hidden="true" className="size-4 text-destructive-text" />}
            <span className="min-w-0 flex-1">
              <span className="block text-[0.875rem]">
                {row.ok ? t("ok") : t("failed")}
                {row.method ? `${separator(locale)}${t(`methods.${row.method as "password" | "magic" | "google"}`)}` : ""}
              </span>
              <span className="block text-xs text-muted-foreground">
                {row.where}
                {separator(locale)}
                {row.place}
              </span>
            </span>
            <time className="shrink-0 text-xs text-muted-foreground" dateTime={row.at}>
              {formatInstant(locale, row.at, { dateStyle: "medium", timeStyle: "short" })}
            </time>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Security({ rows }: { rows: AccountRows }) {
  const customer = rows.customer
  if (!customer) return <Bone className="h-96 w-full" />
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" data-settings-page="security">
      <PasswordCard customer={customer} />
      <TwoStepCard customer={customer} />
      <Devices customer={customer} />
      <History customer={customer} />
    </div>
  )
}

/** §9.11's Security (row 40): the password, two-step sign-in, devices and sign-ins. */
export function SecurityPage() {
  return (
    <AccountGate
      skeleton={
        <div className="grid gap-4 xl:grid-cols-2">
          <Bone className="h-64 w-full" />
          <Bone className="h-64 w-full" />
        </div>
      }
    >
      {(rows) => <Security rows={rows} />}
    </AccountGate>
  )
}

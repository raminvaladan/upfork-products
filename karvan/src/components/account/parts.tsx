"use client"

import { RotateCcw, ShieldCheck } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, type ReactNode } from "react"

import { Illustration, type IllustrationName } from "@/components/media/illustrations"
import { IntentLink } from "@/components/site/intent-link"
import { useCurrency } from "@/components/site/use-money"
import { Button, buttonVariants } from "@/components/ui/button"
import { useAccount } from "@/lib/account/use-account"
import type { AccountRows } from "@/lib/account/rows"
import { exactMoney } from "@/lib/currency"
import { setCalendarChoice, type Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useRoleStore } from "@/stores/shell"

/** Money on an account page: in the visitor's display currency, to the cent where it has cents, through the one rounding the site uses (DECISIONS P5a.6). */
export function useAccountMoney() {
  const locale = useLocale() as Locale
  const currency = useCurrency()
  return { currency, money: (cents: number) => exactMoney(locale, cents, currency) }
}

/** A page's head inside the shell: a title, a line, and its own actions at the far end. */
export function AccountPageHead({ title, lead, actions, eyebrow }: { title: ReactNode; lead?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="account-page-head">
      <div className="min-w-0">
        {eyebrow ? <p className="type-overline text-primary-text">{eyebrow}</p> : null}
        <h1 className="type-h2 mt-1">{title}</h1>
        {lead ? <p className="mt-1.5 max-w-prose text-[0.9375rem] text-muted-foreground">{lead}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

/** An illustrated state that says what's true and offers the next step: never an empty box. */
export function EmptyState({ illustration, title, body, actions, className, name, heading = "h2" }: { illustration: IllustrationName; title: string; body: ReactNode; actions?: ReactNode; className?: string; name?: string; heading?: "h1" | "h2" }) {
  const Heading = heading
  return (
    <div className={cn("account-empty", className)} data-empty={name}>
      <Illustration name={illustration} className="account-empty-picture max-w-56" />
      <Heading className="type-h3">{title}</Heading>
      <p className="max-w-md text-[0.9375rem] text-muted-foreground">{body}</p>
      {actions ? <div className="mt-1 flex flex-wrap justify-center gap-2">{actions}</div> : null}
    </div>
  )
}

/** An admin passes the guard (DECISIONS P5b.8) and sees this on every account page, never a customer's rows (P6a.2). */
function StaffNotice() {
  const t = useTranslations("account.staff")
  const setRole = useRoleStore((state) => state.setRole)
  return (
    <div className="account-empty" data-account-state="staff">
      <span className="grid grid-cols-1 size-14 place-items-center rounded-full bg-lapis-soft text-lapis-text" aria-hidden="true">
        <ShieldCheck className="size-7" />
      </span>
      <h1 className="type-h2">{t("title")}</h1>
      <p className="max-w-lg text-[0.9375rem] text-muted-foreground">{t("body")}</p>
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        <IntentLink href={"/admin" as never} className={buttonVariants({ className: "h-11" })}>
          {t("console")}
        </IntentLink>
        <Button type="button" variant="outline" className="h-11" onClick={() => setRole("traveler")} data-view-as-traveler="">
          {t("asTraveler")}
        </Button>
      </div>
    </div>
  )
}

function LoadFailed({ retry }: { retry: () => void }) {
  const t = useTranslations("account.failed")
  return (
    <div className="account-empty" role="alert" data-account-state="failed">
      <Illustration name="compass" className="account-empty-picture max-w-56" />
      <h1 className="type-h3">{t("title")}</h1>
      <p className="max-w-md text-[0.9375rem] text-muted-foreground">{t("body")}</p>
      <Button type="button" className="h-11" onClick={retry}>
        <RotateCcw aria-hidden="true" className="size-4" />
        {t("retry")}
      </Button>
    </div>
  )
}

/**
 * Every account page's door to the traveler's rows: a skeleton the page's own shape while the session and the rows are read (so nothing
 * moves when they arrive), the staff notice for an admin, a retry if the file can't be read, and the page itself once they're here.
 */
export function AccountGate({ skeleton, children }: { skeleton: ReactNode; children: (rows: AccountRows, customerId: string) => ReactNode }) {
  const state = useAccount()
  const calendar = state.kind === "ready" ? (state.rows.customer?.preferences.calendar ?? null) : null
  // The traveler's calendar (P6b's preferences) for every date on an account page, drawn after this point; the site's own pages keep the
  // language's calendar, so it goes back when the page does (DECISIONS P6b.8).
  setCalendarChoice(calendar)
  useEffect(() => () => setCalendarChoice(null), [])
  if (state.kind === "staff") return <StaffNotice />
  if (state.kind === "failed") return <LoadFailed retry={state.retry} />
  if (state.kind !== "ready") return <div aria-busy="true">{skeleton}</div>
  return <>{children(state.rows, state.customerId)}</>
}

/** A grey block in a skeleton, the size of what will replace it. */
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("account-bone", className)} />
}

/** A small line chart of how a number grew. Decorative: the number beside it says it, and the words say how. Mirrors in RTL like any chart's x-axis (§13). */
export function Sparkline({ values, className }: { values: readonly number[]; className?: string }) {
  if (values.length < 2) return <svg viewBox="0 0 100 32" className={cn("account-spark", className)} aria-hidden="true" />
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const points = values.map((value, index) => [(index / (values.length - 1)) * 100, 28 - ((value - min) / span) * 24] as const)
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={cn("account-spark rtl:-scale-x-100", className)} aria-hidden="true">
      <polygon points={`0,32 ${line} 100,32`} className="account-spark-fill" />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

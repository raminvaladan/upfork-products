"use client"

import { Check, Tag, TicketPercent, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState, type FormEvent } from "react"

import { ArrowNext, ArrowPrev } from "@/components/icons/directional"
import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { exactMoney, exactPartsText, type MoneyOptions } from "@/lib/currency"
import { toLatinDigits } from "@/lib/digits"
import { formatDay, formatNumber } from "@/lib/format"
import { useRouter } from "@/lib/i18n/navigation"
import { separator, type Locale } from "@/lib/i18n/locales"
import { BALANCE_DUE_DAYS, couponProblem, INSTALLMENT_COUNT, INSTALLMENT_MIN_DAYS, paymentSchedule, planProblem, type PaymentPlan } from "@/lib/pricing"
import { METHODS, paymentProblems, type FieldProblem } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

import { CardForm, firstCardProblem } from "./card-form"
import { useCheckout } from "./checkout-context"
import { FieldError, focusField } from "./fields"
import { BankPanel, BillingFields, ChargeNote, MethodPicker, TermsCheck, UsdtPanel } from "./payment-parts"

const PLANS: PaymentPlan[] = ["deposit", "installments", "full"]

/** Deposit, three parts or all at once, as three equal cards. One that can't be had for this date stays on screen and says why: Booking conditions' rule isn't a surprise to hide. */
function PlanCards() {
  const t = useTranslations("checkout.payment")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { price, plan, update, departure, today, tour } = useCheckout()
  return (
    <fieldset data-plan-cards="">
      <legend className="type-h4">{t("planTitle")}</legend>
      <div className="checkout-plans mt-3">
        {PLANS.map((id) => {
          const problem = planProblem(id, today, departure.start)
          const schedule = paymentSchedule(price.totalCents, today, departure.start, id, tour.rules.depositPct)
          const shown = exactPartsText(locale, schedule.map((item) => item.amountCents), currency)
          const on = plan === id
          return (
            <label key={id} className={cn("checkout-plan", problem && "checkout-option-off")} data-checked={on ? "" : undefined} data-plan={id} data-plan-problem={problem ?? undefined} aria-disabled={problem ? "true" : undefined}>
              <span className="flex items-start gap-2.5">
                <input type="radio" name="payment-plan" className="checkout-radio" checked={on} disabled={Boolean(problem)} onChange={() => update((current) => ({ ...current, plan: id }))} data-plan-radio={id} />
                <span aria-hidden="true" className="checkout-radio-dot" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t(`plans.${id}.title`, { pct: formatNumber(locale, tour.rules.depositPct), count: formatNumber(locale, INSTALLMENT_COUNT) })}</span>
                  <span className="block text-xs text-muted-foreground">{t(`plans.${id}.note`, { days: formatNumber(locale, BALANCE_DUE_DAYS) })}</span>
                </span>
              </span>
              {problem ? (
                <span className="mt-2.5 block text-xs text-muted-foreground" data-plan-why="">
                  {t(`planWhy.${problem}`, { days: formatNumber(locale, BALANCE_DUE_DAYS), min: formatNumber(locale, INSTALLMENT_MIN_DAYS) })}
                </span>
              ) : (
                <ul className="mt-2.5 flex flex-col gap-1 text-[0.8125rem]" data-plan-schedule={id}>
                  {schedule.map((item, index) => (
                    <li key={`${item.kind}-${index}`} className="flex items-baseline justify-between gap-2" data-part={item.kind} data-cents={item.amountCents} data-due={item.dueDate}>
                      <span className="min-w-0 text-muted-foreground">{index === 0 ? t("today") : t("onDate", { date: formatDay(locale, item.dueDate) })}</span>
                      <span className="shrink-0 font-medium">{shown[index]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** One box for a coupon or a gift card, because nobody should have to know which one they hold. Each is checked against the book, on this click and no sooner. */
function CodeBox() {
  const t = useTranslations("checkout.codes")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { coupon, couponCode, couponIssue, setCoupon, draft, update, price, today, giftCents } = useCheckout()
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<FieldProblem | undefined>()
  const id = useId()
  const apply = async (event: FormEvent) => {
    event.preventDefault()
    const code = toLatinDigits(text).trim().toUpperCase()
    if (!code) return
    setBusy(true)
    setProblem(undefined)
    try {
      const { marketingApi } = await import("@/lib/api/operations")
      if (/^KARVAN-?/.test(code)) {
        const gift = await marketingApi.lookupGiftCard(code)
        if (!gift) setProblem({ code: "giftUnknown" })
        else if (gift.status === "expired") setProblem({ code: "giftExpired", values: { date: formatDay(locale, gift.expiresAt) } })
        else if (gift.status === "used") setProblem({ code: "giftUsed" })
        else {
          update((current) => ({ ...current, gift: { code: gift.code, balanceCents: gift.balanceCents } }))
          setText("")
        }
      } else {
        const known = await marketingApi.lookupCoupon(code)
        const why = known ? couponProblem(known, price.subtotalCents, today) : "unknown"
        if (known && (!why || why === "min_spend")) {
          setCoupon({ code: known.code, kind: known.kind, value: known.value, minSpendCents: known.minSpendCents, startsAt: known.startsAt, endsAt: known.endsAt, status: known.status }, known.code, null)
          setText("")
          if (why) setProblem({ code: "coupon_min_spend", values: { amount: exactMoney(locale, known.minSpendCents, currency) } })
        } else setProblem({ code: `coupon_${why}` })
      }
    } catch {
      setProblem({ code: "codeFailed" })
    } finally {
      setBusy(false)
    }
  }
  const staleLink = !coupon && couponCode && couponIssue
  return (
    <section aria-labelledby="codes-title" data-code-box="">
      <h3 id="codes-title" className="type-h4">
        {t("title")}
      </h3>
      <p className="checkout-hint mt-0.5">{t("both")}</p>
      {staleLink ? (
        <p className="checkout-note mt-2 text-sm" data-coupon-issue={couponIssue}>
          {t(`linkIssue.${couponIssue}`, { code: couponCode })}
        </p>
      ) : null}
      <form onSubmit={apply} className="mt-3 flex gap-2" noValidate>
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="sr-only">
            {t("label")}
          </label>
          <Input id={id} dir="ltr" value={text} onChange={(event) => setText(event.target.value)} placeholder={t("placeholder")} autoComplete="off" autoCapitalize="characters" className="checkout-ltr" aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} data-code-input="" />
        </div>
        <Button type="submit" variant="outline" className="h-(--control-h) shrink-0" loading={busy} data-code-apply="">
          {t("apply")}
        </Button>
      </form>
      <FieldError id={`${id}-error`} problem={problem} />
      {coupon ? (
        <p className="checkout-applied mt-2" data-applied-coupon={coupon.code}>
          <TicketPercent aria-hidden="true" className="size-4 shrink-0 text-success-text" />
          <span className="min-w-0 flex-1 text-sm">
            <span dir="ltr" className="font-mono font-medium">
              {coupon.code}
            </span>
            {separator(locale)}
            {price.discountCents > 0 ? t("couponSaves", { amount: exactMoney(locale, price.discountCents, currency) }) : t("couponBelow", { amount: exactMoney(locale, coupon.minSpendCents, currency) })}
          </span>
          <button type="button" className="checkout-remove" aria-label={t("remove", { code: coupon.code })} onClick={() => setCoupon(null, null, null)} data-remove-coupon="">
            <X aria-hidden="true" className="size-4" />
          </button>
        </p>
      ) : null}
      {draft.gift ? (
        <p className="checkout-applied mt-2" data-applied-gift={draft.gift.code}>
          <Tag aria-hidden="true" className="size-4 shrink-0 text-success-text" />
          <span className="min-w-0 flex-1 text-sm">
            <span dir="ltr" className="font-mono font-medium">
              {draft.gift.code}
            </span>
            {separator(locale)}
            {t("giftUses", { amount: exactMoney(locale, giftCents, currency), left: exactMoney(locale, Math.max(0, draft.gift.balanceCents - giftCents), currency) })}
          </span>
          <button type="button" className="checkout-remove" aria-label={t("remove", { code: draft.gift.code })} onClick={() => update((current) => ({ ...current, gift: null }))} data-remove-gift="">
            <X aria-hidden="true" className="size-4" />
          </button>
        </p>
      ) : null}
    </section>
  )
}

/**
 * §8.15's third step. What's paid when, how, who the bill goes to, and that the terms were read. It can't pretend to be anyone's bank: wallets get our own step, the transfer details are samples that fail their own checks, and the card goes nowhere.
 */
export function StepPayment({ embedded }: { embedded?: boolean }) {
  const t = useTranslations("checkout.payment")
  const locale = useLocale() as Locale
  const currency = useCurrency() as MoneyOptions["currency"]
  const router = useRouter()
  const { draft, update, go, price, payNowCents, card, setCard, today, giftCents } = useCheckout()
  const [attempted, setAttempted] = useState(false)
  const needsMethod = payNowCents > 0
  const problems = attempted ? paymentProblems({ method: draft.method, walletApproved: draft.walletApproved, terms: draft.terms, billing: draft.billing, needsMethod, card, today }) : {}
  const payNow = exactMoney(locale, price.dueTodayCents, currency)
  const [, rest = ""] = exactPartsText(locale, [giftCents, payNowCents], currency)
  const amount = giftCents > 0 ? rest : payNow
  const usdtAmount = `${exactMoney(locale, payNowCents, "USD")} USDT`.replace(/\$/g, "")
  const submit = () => {
    setAttempted(true)
    const found = paymentProblems({ method: draft.method, walletApproved: draft.walletApproved, terms: draft.terms, billing: draft.billing, needsMethod, card, today })
    if (found.method) return focusField("method-field")
    if (found.card) {
      const first = firstCardProblem(card, today)
      const box = document.querySelector<HTMLElement>(`[data-card-field="${first}"]`)
      box?.focus({ preventScroll: true })
      box?.scrollIntoView({ block: "center" })
      return
    }
    const billing = ["country", "city", "address"].find((field) => found[field])
    if (billing) return focusField(`billing-${billing}`)
    if (found.terms) return focusField("terms-field")
    go("review")
  }
  return (
    <div className={cn("flex flex-col gap-8", !embedded && "step-enter")} data-step-body="payment">
      <PlanCards />
      <CodeBox />
      <section aria-labelledby="method-title">
        <h3 id="method-title" className="type-h4">
          {t("methodTitle")}
        </h3>
        {needsMethod ? (
          <div className="mt-3 flex flex-col gap-3">
            <MethodPicker
              value={draft.method}
              onChange={(method) => update((current) => ({ ...current, method }))}
              allowed={METHODS}
              problem={problems.method}
              amount={amount}
              approved={draft.walletApproved}
              onApprove={(method) => update((current) => ({ ...current, walletApproved: method }))}
              onDecline={(method) => {
                update((current) => ({ ...current, walletApproved: null, returnQuery: window.location.search.replace(/^\?/, "") }))
                router.push(`/checkout/failed?reason=wallet&method=${method}` as never)
              }}
            />
            {draft.method === "card" ? <CardForm card={card} onChange={setCard} attempted={attempted} today={today} /> : null}
            {draft.method === "bank_transfer" ? <BankPanel amount={amount} /> : null}
            {draft.method === "usdt" ? <UsdtPanel amount={usdtAmount} /> : null}
          </div>
        ) : (
          <p className="checkout-note mt-3 flex items-start gap-2 text-sm" data-no-card-needed="">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-text" />
            {t("giftCovers")}
          </p>
        )}
      </section>
      <BillingFields billing={draft.billing} onChange={(patch) => update((current) => ({ ...current, billing: { ...current.billing, ...patch } }))} problems={problems} askName={false} title={t("billingTitle")} />
      <ChargeNote currency={currency} amount={amount} method={draft.method} locale={locale} usdtAmount={usdtAmount} />
      {embedded ? null : <TermsCheck checked={draft.terms} onChange={(terms) => update((current) => ({ ...current, terms }))} problem={problems.terms} locale={locale} />}
      {embedded ? null : (
        <div className="checkout-actions">
          <Button type="button" variant="outline" className="h-12 gap-2" onClick={() => go("extras")} data-step-back="">
            <ArrowPrev aria-hidden="true" className="size-4" />
            {t("back")}
          </Button>
          <Button type="button" className="h-12 gap-2 px-6" onClick={submit} onPointerEnter={() => void import("./step-review")} onFocus={() => void import("./step-review")} data-step-continue="">
            {t("continue")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}

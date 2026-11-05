"use client"

import { AlertCircle, Lock } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"

import { ArrowNext, ArrowPrev } from "@/components/icons/directional"
import { GiftTicket } from "@/components/site/editorial/gift-ticket"
import { Button } from "@/components/ui/button"
import { useToday } from "@/lib/clock-react"
import { amountText } from "@/lib/currency"
import { toLatinDigits } from "@/lib/digits"
import { useRouter } from "@/lib/i18n/navigation"
import { separator, type Locale } from "@/lib/i18n/locales"
import { brandInfo, cardBrand, cardDigits, cardVerdict, type CardFields } from "@/lib/site/card"
import { billingProblems, clearDraft, GIFT_STEPS, markArrival, newDraft, PAYS_NOW, readDraft, WALLETS, writeDraft, type CheckoutDraft, type FieldProblem, type MethodId } from "@/lib/site/checkout"
import { readGiftDraft, clearGiftDraft, type GiftDraft } from "@/lib/site/gift"

import { CardForm, firstCardProblem } from "./card-form"
import { CheckoutHeader } from "./checkout-header"
import { DEFAULT_COUNTRY, writeUrl } from "./checkout-context"
import { focusField } from "./fields"
import { BillingFields, ChargeNote, MethodPicker, TermsCheck } from "./payment-parts"
import { StepIndicator } from "./tour-checkout"

import "@/styles/cards.css"
import "@/styles/editorial.css"

const subscribeUrl = (listener: () => void) => {
  window.addEventListener("popstate", listener)
  window.addEventListener("checkout-url-changed", listener)
  return () => {
    window.removeEventListener("popstate", listener)
    window.removeEventListener("checkout-url-changed", listener)
  }
}

const EMPTY_CARD: CardFields = { number: "", name: "", expiry: "", cvc: "" }

function GiftFlow({ gift, today, lines }: { gift: GiftDraft; today: string; lines: Record<string, string> }) {
  const t = useTranslations("checkout.gift")
  const p = useTranslations("checkout.payment")
  const locale = useLocale() as Locale
  const router = useRouter()
  const search = useSyncExternalStore(subscribeUrl, () => window.location.search, () => "")
  const raw = new URLSearchParams(search).get("step")
  const step = raw === "review" ? "review" : "payment"
  const [draft, setDraftState] = useState<CheckoutDraft>(() => readDraft() ?? newDraft(null, DEFAULT_COUNTRY[locale], "gift=draft"))
  const update = (patch: Partial<CheckoutDraft>) => {
    const next = { ...draft, ...patch }
    setDraftState(next)
    writeDraft(next)
  }
  const [card, setCard] = useState<CardFields>(EMPTY_CARD)
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const firing = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const amount = amountText(locale, gift.amount, gift.currency)
  const digits = cardDigits(card.number)
  const brand = brandInfo(cardBrand(digits))
  const go = (next: (typeof GIFT_STEPS)[number]) => {
    writeUrl({ step: next }, "pushState")
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
    window.scrollTo({ top: 0 })
  }
  const billing = billingProblems(draft.billing, true)
  const problems: Record<string, FieldProblem> = attempted ? { ...billing } : {}
  if (attempted && !draft.method) problems.method = { code: "method" }
  else if (attempted && draft.method && WALLETS.includes(draft.method) && draft.walletApproved !== draft.method) problems.method = { code: "walletPending" }
  if (attempted && !draft.terms) problems.terms = { code: "terms" }

  const continueToReview = () => {
    setAttempted(true)
    if (!draft.method || (WALLETS.includes(draft.method) && draft.walletApproved !== draft.method)) return focusField("method-field")
    if (draft.method === "card" && firstCardProblem(card, today)) {
      const box = document.querySelector<HTMLElement>(`[data-card-field="${firstCardProblem(card, today)}"]`)
      box?.focus({ preventScroll: true })
      box?.scrollIntoView({ block: "center" })
      return
    }
    const first = ["name", "email", "country", "city", "address"].find((field) => billing[field])
    if (first) return focusField(`billing-${first}`)
    if (!draft.terms) return focusField("terms-field")
    go("review")
  }

  const confirm = async () => {
    if (firing.current) return
    firing.current = true
    setBusy(true)
    setFailed(false)
    const method = draft.method as MethodId
    if (method === "card") {
      const verdict = cardVerdict(digits)
      if (verdict) {
        update({ returnQuery: `gift=draft&step=payment` })
        router.push(`/checkout/failed?reason=${verdict}&gift=1` as never)
        return
      }
    }
    try {
      const { marketingApi } = await import("@/lib/api/operations")
      const card_ = await marketingApi.buyGiftCard({
        draftId: draft.id,
        design: gift.design,
        amount: gift.amount,
        currency: gift.currency,
        cents: gift.cents,
        to: gift.to,
        toEmail: gift.toEmail,
        from: gift.from,
        message: gift.message,
        deliverOn: gift.deliverOn,
        method: method === "apple_pay" || method === "google_pay" ? "wallet" : (method as "card" | "paypal"),
        reference: method === "card" ? `${brand.name || "Card"} •••• ${digits.slice(-4)}` : p(`methods.${method}`),
        customerId: null,
        billing: { name: draft.billing.name.trim(), email: toLatinDigits(draft.billing.email).trim(), address: draft.billing.address.trim(), city: draft.billing.city.trim(), postal: toLatinDigits(draft.billing.postal).trim(), country: draft.billing.country as string },
      })
      clearGiftDraft()
      clearDraft()
      markArrival(card_.code)
      router.replace(`/checkout/success/${card_.code}` as never)
    } catch {
      firing.current = false
      setBusy(false)
      setFailed(true)
    }
  }

  const ticket = <GiftTicket data={{ design: gift.design, line: lines[gift.design] ?? "", amount, to: gift.to, from: gift.from, message: gift.message, deliverOn: gift.deliverOn }} />

  return (
    <>
      <CheckoutHeader>
        <StepIndicator steps={GIFT_STEPS} current={step} onGo={(next) => go(next as (typeof GIFT_STEPS)[number])} maxReached={step === "review" ? 1 : 0} />
      </CheckoutHeader>
      <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-checkout-flow={step} data-gift-flow="" data-ready="">
        <div className={step === "review" ? "mx-auto max-w-3xl" : "checkout-columns"}>
          <div className="min-w-0">
            <h1 ref={heading} tabIndex={-1} className="type-h2 outline-hidden" data-step-heading={step}>
              {t(`headings.${step}`)}
            </h1>
            <p className="type-body-sm mt-1 max-w-[60ch] text-muted-foreground">{t(`leads.${step}`)}</p>
            <div className="step-enter mt-5 flex flex-col gap-8" data-step-body={step}>
              {step === "payment" ? (
                <>
                  <section aria-labelledby="method-title">
                    <h3 id="method-title" className="type-h4">
                      {p("methodTitle")}
                    </h3>
                    <div className="mt-3 flex flex-col gap-3">
                      <MethodPicker
                        value={draft.method}
                        onChange={(method) => update({ method })}
                        allowed={PAYS_NOW}
                        lockedNote={t("waitingMethods")}
                        problem={problems.method}
                        amount={amount}
                        approved={draft.walletApproved}
                        onApprove={(method) => update({ walletApproved: method })}
                        onDecline={(method) => {
                          update({ walletApproved: null, returnQuery: "gift=draft&step=payment" })
                          router.push(`/checkout/failed?reason=wallet&method=${method}&gift=1` as never)
                        }}
                      />
                      {draft.method === "card" ? <CardForm card={card} onChange={setCard} attempted={attempted} today={today} /> : null}
                    </div>
                  </section>
                  <BillingFields billing={draft.billing} onChange={(patch) => update({ billing: { ...draft.billing, ...patch } })} problems={problems} askName title={t("billingTitle")} />
                  <ChargeNote currency={gift.currency} amount={amount} method={draft.method} locale={locale} usdtAmount="" />
                  <TermsCheck checked={draft.terms} onChange={(terms) => update({ terms })} problem={problems.terms} locale={locale} />
                  <div className="checkout-actions">
                    <Button variant="outline" className="h-12 gap-2" nativeButton={false} render={<a href={`${locale === "fa" ? "/fa" : ""}/gift-cards`} />} data-step-back="">
                      <ArrowPrev aria-hidden="true" className="size-4" />
                      {t("backToCard")}
                    </Button>
                    <Button type="button" className="h-12 gap-2 px-6" onClick={continueToReview} data-step-continue="">
                      {p("continue")}
                      <ArrowNext aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  {ticket}
                  <dl className="checkout-card flex flex-col gap-2 p-4 text-sm" data-gift-review="">
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <dt className="text-muted-foreground">{t("to")}</dt>
                      <dd className="font-medium">
                        <bdi>{gift.to}</bdi>
                        {separator(locale)}
                        <span dir="ltr">{gift.toEmail}</span>
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <dt className="text-muted-foreground">{t("method")}</dt>
                      <dd className="font-medium" data-gift-method="">
                        {draft.method === "card" ? <span dir="ltr">{`${brand.name || "Card"} •••• ${digits.slice(-4)}`}</span> : draft.method ? p(`methods.${draft.method}`) : ""}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <dt className="text-muted-foreground">{t("total")}</dt>
                      <dd className="font-semibold" data-gift-total={gift.cents}>
                        {amount}
                      </dd>
                    </div>
                  </dl>
                  {failed ? (
                    <div role="alert" className="checkout-alert" data-confirm-failure="network">
                      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      <p className="text-sm">{t("failed")}</p>
                    </div>
                  ) : null}
                  <div className="checkout-actions">
                    <Button type="button" variant="outline" className="h-12 gap-2" onClick={() => go("payment")} data-step-back="">
                      <ArrowPrev aria-hidden="true" className="size-4" />
                      {t("backToPayment")}
                    </Button>
                    <Button type="button" className="h-12 gap-2 px-6" onClick={confirm} loading={busy} data-confirm="">
                      <Lock aria-hidden="true" className="size-4" />
                      {t("confirm", { amount })}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
          {step === "payment" ? (
            <aside className="checkout-side max-lg:order-first" aria-label={t("yourCard")}>
              <div className="checkout-side-inner flex flex-col gap-3">
                {ticket}
                <p className="checkout-note text-sm">{t("noHold")}</p>
              </div>
            </aside>
          ) : null}
        </div>
      </main>
    </>
  )
}

/**
 * `/checkout?gift=draft`: no travelers, no extras, no hold. What's on the card is in this tab's session, and a link holds nothing, so someone arriving without one is sent back to compose it, with a sentence. `GiftTicket` is the only card there is. It's sold only by the methods that pay at once, because it's sent as soon as it's paid.
 */
export function GiftCheckout({ lines }: { lines: Record<string, string> }) {
  const t = useTranslations("checkout.gift")
  const router = useRouter()
  const [gift] = useState(() => readGiftDraft())
  const today = useToday()
  useEffect(() => {
    if (gift) return
    toast.info(t("noDraft"))
    router.replace("/gift-cards")
  }, [gift, router, t])
  if (!gift) {
    return (
      <>
        <CheckoutHeader />
        <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden">
          <p className="type-body text-muted-foreground" data-gift-none="">
            {t("noDraft")}
          </p>
        </main>
      </>
    )
  }
  return <GiftFlow gift={gift} today={today} lines={lines} />
}

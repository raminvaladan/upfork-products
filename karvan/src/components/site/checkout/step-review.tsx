"use client"

import { AlertCircle, ChevronDown, Lock, Pencil } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState, type ReactNode } from "react"

import { ArrowPrev } from "@/components/icons/directional"
import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { exactMoney, exactPartsText } from "@/lib/currency"
import { toLatinDigits } from "@/lib/digits"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import { useRouter } from "@/lib/i18n/navigation"
import { separator, type Locale } from "@/lib/i18n/locales"
import { singleRoomsFor } from "@/lib/pricing"
import { brandInfo, cardBrand, cardDigits, cardVerdict } from "@/lib/site/card"
import { cleanPassport, clearDraft, clearHold, firstIncomplete, loadCurrentCustomer, markArrival, markDone, paymentProblems, type MethodId } from "@/lib/site/checkout"
import { countryName } from "@/lib/site/countries"

import { useRoleStore } from "@/stores/shell"

import { useCheckout } from "./checkout-context"
import { phoneForRecord } from "./phone-field"

const StepExtras = dynamic(() => import("./step-extras").then((module) => module.StepExtras), { ssr: false, loading: () => <Skeleton className="h-96 rounded-card" /> })
const StepPayment = dynamic(() => import("./step-payment").then((module) => module.StepPayment), { ssr: false, loading: () => <Skeleton className="h-96 rounded-card" /> })
const StepTravelers = dynamic(() => import("./step-travelers").then((module) => module.StepTravelers), { ssr: false, loading: () => <Skeleton className="h-96 rounded-card" /> })


/** A part of the booking, read at a glance, opening in place: what you'd change is the form you already filled in, so a change costs no step and loses nothing. */
function ReviewPart({ title, name, children, editor }: { title: string; name: string; children: ReactNode; editor: ReactNode }) {
  const t = useTranslations("checkout.review")
  const [open, setOpen] = useState(false)
  return (
    <section className="checkout-card p-4 sm:p-5" aria-labelledby={`review-${name}`} data-review-part={name} data-open={open ? "" : undefined}>
      <div className="flex items-center justify-between gap-3">
        <h3 id={`review-${name}`} className="type-h4">
          {title}
        </h3>
        <button type="button" className="checkout-chip shrink-0" aria-expanded={open} aria-controls={`review-${name}-editor`} aria-label={t(open ? "closeEditing" : "edit", { part: title })} onClick={() => setOpen((value) => !value)} data-review-edit={name}>
          {open ? <ChevronDown aria-hidden="true" className="size-3.5 rotate-180" /> : <Pencil aria-hidden="true" className="size-3.5" />}
          {open ? t("done") : t("editShort")}
        </button>
      </div>
      {open ? null : <div className="mt-3">{children}</div>}
      <div id={`review-${name}-editor`} hidden={!open} className="mt-4">
        {open ? editor : null}
      </div>
    </section>
  )
}

const methodRecord = (method: MethodId) => (method === "apple_pay" || method === "google_pay" ? "wallet" : method)

/**
 * The last step: everything on one page, editable where it stands, and one button. A confirm is once, by design: this button can't fire twice, the book finds the draft if it's asked again, and the first that succeeds clears everything personal from the tab.
 */
export function StepReview() {
  const t = useTranslations("checkout.review")
  const p = useTranslations("checkout.payment")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const router = useRouter()
  const { draft, update, go, tour, departure, price, card, party, extras, extraIds, couponCode, coupon, plan, giftCents, payNowCents, holdExpired, today, finish } = useCheckout()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<"sold_out" | "invalid" | "network" | "incomplete" | null>(null)
  const firing = useRef(false)
  const parts = exactPartsText(locale, price.schedule.map((item) => item.amountCents), currency)
  const chosen = extras.filter((extra) => extraIds.includes(extra.id))
  const cardDigitsNow = cardDigits(card.number)
  const brand = brandInfo(cardBrand(cardDigitsNow))
  const methodName = draft.method ? p(`methods.${draft.method}`) : ""
  const payLabel = payNowCents === 0 ? t("confirmGift") : draft.method === "bank_transfer" || draft.method === "usdt" ? t("confirmPending") : t("confirmPay", { amount: exactMoney(locale, payNowCents, currency) })

  const confirm = async () => {
    if (firing.current || holdExpired) return
    firing.current = true
    setBusy(true)
    setFailure(null)
    const method: MethodId | null = payNowCents === 0 ? null : draft.method
    // Everything here can be edited in place, so everything is checked again here.
    const trip = { startDate: departure.start, endDate: departure.end, ageMin: tour.ageMin, today }
    const open = firstIncomplete(draft, trip) || Object.keys(paymentProblems({ method: draft.method, walletApproved: draft.walletApproved, terms: draft.terms, billing: draft.billing, needsMethod: payNowCents > 0, card, today })).length > 0
    if (open) {
      firing.current = false
      setBusy(false)
      setFailure("incomplete")
      return
    }
    try {
      if (method === "card") {
        const verdict = cardVerdict(cardDigitsNow)
        if (verdict) {
          update((current) => ({ ...current, returnQuery: window.location.search.replace(/^\?/, "") }))
          router.push(`/checkout/failed?reason=${verdict}` as never)
          return
        }
      }
      const { bookingsApi } = await import("@/lib/api/bookings")
      const lead = draft.travelers[0]
      const search = window.location.search.replace(/^\?/, "")
      const me = await loadCurrentCustomer(useRoleStore.getState().role)
      const booking = await bookingsApi.checkout({
        draftId: draft.id,
        customerId: me?.id ?? null,
        contact: { email: toLatinDigits(draft.contact.email).trim(), phone: phoneForRecord(draft.contact.phone, draft.contact.phoneCountry), country: draft.contact.phoneCountry, locale },
        travelers: draft.travelers.map((person) => ({
          savedId: person.savedId,
          kind: person.kind,
          givenName: person.givenName.trim(),
          familyName: person.familyName.trim(),
          gender: person.gender ?? "female",
          dateOfBirth: person.dateOfBirth as string,
          nationality: person.nationality as string,
          passportNumber: cleanPassport(person.passportNumber),
          passportExpiry: person.passportExpiry as string,
          dietary: person.dietary as never,
          accessibility: person.accessibility,
          save: person.save,
        })),
        departureId: departure.id,
        adults: party.adults,
        children: party.children,
        infants: party.infants,
        singleRooms: tour.nights > 0 ? singleRoomsFor(party.adults, party.rooms) : 0,
        extraIds,
        couponCode: coupon?.code ?? null,
        giftCardCode: draft.gift?.code ?? null,
        plan,
        method: method ? methodRecord(method) : "gift_card",
        reference: method === "card" ? `${brand.name || t("cardFallback")} •••• ${cardDigitsNow.slice(-4)}` : method === "paypal" || method === "apple_pay" || method === "google_pay" ? p(`methods.${method}`) : null,
        currency,
        billing: { name: lead ? `${lead.givenName} ${lead.familyName}`.trim() : "", address: draft.billing.address.trim(), city: draft.billing.city.trim(), postal: toLatinDigits(draft.billing.postal).trim(), country: draft.billing.country as string },
      })
      finish()
      markDone({ query: search, ref: booking.id })
      clearDraft()
      clearHold(departure.id)
      markArrival(booking.id)
      router.replace(`/checkout/success/${booking.id}` as never)
    } catch (error) {
      firing.current = false
      setBusy(false)
      const code = (error as { code?: string }).code
      setFailure(code === "sold_out" ? "sold_out" : code === "invalid" ? "invalid" : "network")
    }
  }

  const travelers = draft.travelers
  return (
    <div className="step-enter flex flex-col gap-3" data-step-body="review">
      <ReviewPart title={t("travelersTitle")} name="travelers" editor={<StepTravelers embedded />}>
        <ul className="flex flex-col gap-1.5 text-sm" data-review-travelers="">
          {travelers.map((person, index) => (
            <li key={person.key} className="flex flex-wrap items-baseline justify-between gap-x-3" data-review-traveler={person.kind}>
              <span dir="ltr" className="font-medium" data-review-name="">
                {`${person.givenName} ${person.familyName}`.trim()}
              </span>
              <span className="text-xs text-muted-foreground">
                {[index === 0 ? t("lead") : null, t(`kinds.${person.kind}`), person.dateOfBirth ? formatDay(locale, person.dateOfBirth) : null, person.nationality ? countryName(locale, person.nationality) : null].filter(Boolean).join(separator(locale))}
              </span>
            </li>
          ))}
        </ul>
        <p className="checkout-hint mt-2">
          <span dir="ltr">{draft.contact.email}</span>
          {separator(locale)}
          <span dir="ltr">{draft.contact.phone}</span>
        </p>
      </ReviewPart>

      <ReviewPart title={t("extrasTitle")} name="extras" editor={<StepExtras embedded />}>
        {chosen.length > 0 ? (
          <ul className="flex flex-col gap-1 text-sm" data-review-extras="">
            {chosen.map((extra) => (
              <li key={extra.id}>{extra.name}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground" data-review-no-extras="">
            {t("noExtras")}
          </p>
        )}
        {couponCode && coupon ? (
          <p className="checkout-hint mt-2">
            {t("couponLine")} <span dir="ltr" className="font-mono">{couponCode}</span>
          </p>
        ) : null}
      </ReviewPart>

      <ReviewPart title={t("paymentTitle")} name="payment" editor={<StepPayment embedded />}>
        <dl className="flex flex-col gap-1.5 text-sm">
          <div className="flex flex-wrap justify-between gap-x-3" data-review-method={draft.method ?? "gift"}>
            <dt className="text-muted-foreground">{t("method")}</dt>
            <dd className="font-medium">{payNowCents === 0 ? t("giftOnly") : draft.method === "card" ? <span dir="ltr">{`${brand.name || t("cardFallback")} •••• ${cardDigitsNow.slice(-4)}`}</span> : methodName}</dd>
          </div>
          {price.schedule.map((item, index) => (
            <div key={`${item.kind}-${index}`} className="flex flex-wrap justify-between gap-x-3" data-review-part-row={item.kind} data-cents={item.amountCents}>
              <dt className="text-muted-foreground">{index === 0 ? t("today") : t("onDate", { date: formatDay(locale, item.dueDate) })}</dt>
              <dd className="font-medium">{parts[index]}</dd>
            </div>
          ))}
          {giftCents > 0 ? (
            <div className="flex flex-wrap justify-between gap-x-3" data-review-gift={giftCents}>
              <dt className="text-muted-foreground">{t("giftPays", { code: draft.gift?.code ?? "" })}</dt>
              <dd className="font-medium">{exactMoney(locale, giftCents, currency)}</dd>
            </div>
          ) : null}
        </dl>
        <p className="checkout-hint mt-2" data-review-trip="">
          {[tour.title, formatDayRange(locale, departure.start, departure.end), `${formatNumber(locale, party.adults + party.children + party.infants)} ${t("seats")}`].join(separator(locale))}
        </p>
      </ReviewPart>

      {failure ? (
        <div role="alert" className="checkout-alert" data-confirm-failure={failure}>
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="text-sm font-medium">{t(`failure.${failure}.title`)}</p>
            <p className="mt-0.5 text-sm">{t(`failure.${failure}.body`)}</p>
          </div>
        </div>
      ) : null}

      <div className="checkout-actions">
        <Button type="button" variant="outline" className="h-12 gap-2" onClick={() => go("payment")} data-step-back="">
          <ArrowPrev aria-hidden="true" className="size-4" />
          {t("back")}
        </Button>
        <Button type="button" className="h-12 gap-2 px-6" onClick={confirm} loading={busy} disabled={holdExpired} data-confirm="">
          <Lock aria-hidden="true" className="size-4" />
          {payLabel}
        </Button>
      </div>
      <p className="checkout-hint text-end" data-confirm-note="">
        {t("demoNote")}
      </p>
    </div>
  )
}

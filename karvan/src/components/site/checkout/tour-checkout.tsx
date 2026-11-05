"use client"

import { Check, CircleCheckBig, RotateCcw, TriangleAlert } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { ArrowNext } from "@/components/icons/directional"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import type { ISODate } from "@/lib/clock"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { HOLD_MINUTES } from "@/lib/pricing"
import { CHECKOUT_STEPS, firstIncomplete, type CheckoutOffer, type CheckoutStep } from "@/lib/site/checkout"
import { useKeyboardOpen } from "@/lib/site/use-keyboard-open"

import { CheckoutHeader } from "./checkout-header"
import { CheckoutProvider, useCheckout, writeUrl } from "./checkout-context"
import { CheckoutProblemView } from "./checkout-problem"
import { StepSkeleton } from "./checkout-skeleton"
import { HoldClock, OrderSummary, SummaryBarContent } from "./order-summary"

const StepTravelers = dynamic(() => import("./step-travelers").then((module) => module.StepTravelers), { ssr: false, loading: () => <StepSkeleton /> })
const StepExtras = dynamic(() => import("./step-extras").then((module) => module.StepExtras), { ssr: false, loading: () => <StepSkeleton /> })
const StepPayment = dynamic(() => import("./step-payment").then((module) => module.StepPayment), { ssr: false, loading: () => <StepSkeleton /> })
const StepReview = dynamic(() => import("./step-review").then((module) => module.StepReview), { ssr: false, loading: () => <StepSkeleton /> })
const SummarySheet = dynamic(() => import("./summary-sheet").then((module) => module.SummarySheet), { ssr: false })

const noSubscribe = () => () => undefined
const findSlot = () => document.getElementById("dock-page-bar")
const noSlot = () => null

/** The four steps, along the top. A step already passed is a button back; one ahead isn't anything yet. On a phone it's a sentence and a line, which is all a thumb has room for. */
export function StepIndicator({ steps, current, onGo, maxReached }: { steps: readonly CheckoutStep[]; current: CheckoutStep; onGo: (step: CheckoutStep) => void; maxReached: number }) {
  const t = useTranslations("checkoutShell.steps")
  const locale = useLocale() as Locale
  const at = steps.indexOf(current)
  return (
    <nav aria-label={t("label")} data-step-indicator={current}>
      <ol className="checkout-stepper">
        {steps.map((step, index) => {
          const state = index < at ? "done" : index === at ? "now" : "later"
          const reachable = index <= maxReached && index !== at
          const inner = (
            <>
              <span className="checkout-step-dot" aria-hidden="true">
                {state === "done" ? <Check className="size-3" /> : formatNumber(locale, index + 1)}
              </span>
              <span className="checkout-step-name">{t(step)}</span>
            </>
          )
          return (
            <li key={step} data-state={state} data-step={step}>
              {reachable ? (
                <button type="button" className="checkout-step" onClick={() => onGo(step)} data-step-link={step}>
                  {inner}
                </button>
              ) : (
                <span className="checkout-step" aria-current={state === "now" ? "step" : undefined}>
                  {inner}
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <p className="checkout-stepper-short" aria-hidden="true">
        {t("short", { at: formatNumber(locale, at + 1), of: formatNumber(locale, steps.length), name: t(current) })}
      </p>
      <span className="checkout-stepper-line" aria-hidden="true">
        <span style={{ transform: `scaleX(${(at + 1) / steps.length})` }} />
      </span>
    </nav>
  )
}

/** Time's up: the seats have gone back. It says so where it can't be missed, looks at the book again, and if they're still there offers another fifteen minutes. Nothing typed is lost. If the date can't be had any more, the server's answer has already replaced this page. */
function HoldEnded() {
  const t = useTranslations("checkout.hold")
  const locale = useLocale() as Locale
  const { holdExpired, rechecking, holdAgain, departure } = useCheckout()
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (holdExpired && !rechecking) button.current?.focus({ preventScroll: true })
  }, [holdExpired, rechecking])
  if (!holdExpired) return null
  return (
    <div className="hold-ended-mark">
      <div role="alert" className="hold-ended" data-hold-ended={rechecking ? "checking" : "ready"}>
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning-text" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t("endedTitle", { minutes: formatNumber(locale, HOLD_MINUTES) })}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{rechecking ? t("checking") : t("stillThere", { count: departure.seats })}</p>
        </div>
        <Button ref={button} type="button" className="h-11 shrink-0 gap-2" disabled={rechecking} onClick={holdAgain} data-hold-again="">
          <RotateCcw aria-hidden="true" className="size-4" />
          {t("again", { minutes: formatNumber(locale, HOLD_MINUTES) })}
        </Button>
      </div>
    </div>
  )
}

function AlreadyBooked({ reference }: { reference: string }) {
  const t = useTranslations("checkout.done")
  const { forgetDone, tour } = useCheckout()
  return (
    <div className="checkout-problem" data-already-booked={reference}>
      <span className="grid size-16 place-items-center rounded-full bg-primary-soft text-primary-text" aria-hidden="true">
        <CircleCheckBig className="size-7" />
      </span>
      <div className="min-w-0">
        <h1 className="type-h2">{t("title")}</h1>
        <p className="type-body mt-2 max-w-[56ch] text-muted-foreground">{t("body", { title: tour.title })}</p>
        <p dir="ltr" className="mt-3 w-fit font-mono text-lg font-semibold" data-done-ref="">
          {reference}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button className="h-11 gap-2" nativeButton={false} render={<IntentLink href={`/checkout/success/${reference}` as never} />} data-done-see="">
            {t("see")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </Button>
          <Button variant="outline" className="h-11" onClick={forgetDone} data-done-again="">
            {t("again")}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** The phone's bar, in the dock, and hidden while a keyboard is up: it would sit on what's being typed. */
function PhoneSummary() {
  const slot = useSyncExternalStore(noSubscribe, findSlot, noSlot)
  const keyboard = useKeyboardOpen()
  const [open, setOpen] = useState(false)
  const [wanted, setWanted] = useState(false)
  const bar = useRef<HTMLElement | null>(null)
  return (
    <>
      {slot && !keyboard
        ? createPortal(
            <div className="lg:hidden">
              <SummaryBarContent
                open={open}
                onOpen={(button) => {
                  bar.current = button
                  setWanted(true)
                  setOpen(true)
                }}
              />
            </div>,
            slot,
          )
        : null}
      {wanted ? <SummarySheet open={open} onOpenChange={setOpen} returnFocus={bar} /> : null}
    </>
  )
}

function Flow() {
  const t = useTranslations("checkout")
  const locale = useLocale() as Locale
  const { step, go, ready, draft, departure, tour, today, offer, storageBlocked, done, seatsGone, party, update, card } = useCheckout()
  const heading = useRef<HTMLHeadingElement>(null)
  const [notice, setNotice] = useState<string | null>(offer.stepWasUnknown ? "unknownStep" : null)
  const [maxReached, setMaxReached] = useState(CHECKOUT_STEPS.indexOf(step))
  const at = CHECKOUT_STEPS.indexOf(step)
  if (at > maxReached) setMaxReached(at)

  // A link to a later step with an earlier one unfinished goes to the first unfinished, and says why. Checked on arriving at a step, not on every keystroke.
  useEffect(() => {
    if (!ready) return
    const trip = { startDate: departure.start, endDate: departure.end, ageMin: tour.ageMin, today }
    if (step !== "travelers" && firstIncomplete(draft, trip)) {
      writeUrl({ step: "travelers" })
      queueMicrotask(() => setNotice("finishTravelers"))
      return
    }
    if (step === "review") {
      const needsCard = draft.method === "card"
      const noMethod = !draft.method && !draft.gift
      // A card's details are never kept, so after a reload the card has to be typed again: say that, plainly.
      if (noMethod || !draft.terms || (needsCard && !card.number)) {
        writeUrl({ step: "payment" })
        queueMicrotask(() => setNotice(needsCard && draft.terms ? "cardNotKept" : "finishPayment"))
      }
    }
    // Only on arriving at a step: editing inside the review mustn't send anyone away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, ready])

  // A new step: the heading gets focus, and the top of the step comes into view.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }, [step])

  // Personal data is kept out of the address; the address itself is kept for the way back from a failed payment.
  useEffect(() => {
    if (!ready) return
    update((current) => (current.returnQuery === window.location.search.replace(/^\?/, "") ? current : { ...current, returnQuery: window.location.search.replace(/^\?/, "") }))
  }, [step, party, ready, update])

  if (done) {
    return (
      <>
        <CheckoutHeader />
        <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden">
          <AlreadyBooked reference={done.ref} />
        </main>
      </>
    )
  }
  if (seatsGone) {
    return (
      <>
        <CheckoutHeader />
        <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden">
          <CheckoutProblemView problem={departure.seats === 0 ? { kind: "sold_out", tour, departure, dates: offer.otherDates, party } : { kind: "seats", tour, departure, seats: departure.seats, dates: offer.otherDates, party }} />
        </main>
      </>
    )
  }
  return (
    <>
      <CheckoutHeader>
        <StepIndicator steps={CHECKOUT_STEPS} current={step} onGo={go} maxReached={maxReached} />
      </CheckoutHeader>
      <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-checkout-flow={step} data-ready={ready ? "" : undefined}>
        <HoldEnded />
        <div className="checkout-columns">
          <div className="min-w-0">
            <h1 ref={heading} tabIndex={-1} className="type-h2 outline-hidden" data-step-heading={step}>
              {t(`headings.${step}`)}
            </h1>
            <p className="type-body-sm mt-1 max-w-[60ch] text-muted-foreground">{t(`leads.${step}`, { age: formatNumber(locale, tour.ageMin) })}</p>
            {notice ? (
              <p role="status" className="checkout-note mt-3 text-sm" data-step-notice={notice}>
                {t(`notices.${notice}` as "notices.unknownStep")}
              </p>
            ) : null}
            {storageBlocked ? (
              <p role="status" className="checkout-note mt-3 text-sm" data-storage-blocked="">
                {t("notices.storageBlocked")}
              </p>
            ) : null}
            <div className="mt-5">
              {!ready ? <StepSkeleton /> : step === "travelers" ? <StepTravelers /> : step === "extras" ? <StepExtras /> : step === "payment" ? <StepPayment /> : <StepReview />}
            </div>
          </div>
          <aside className="checkout-side max-lg:hidden" aria-label={t("summary.title")}>
            <div className="checkout-side-inner">
              <HoldClock />
              <div className="checkout-card mt-3 p-4">
                <OrderSummary priorityPhoto />
              </div>
            </div>
          </aside>
        </div>
      </main>
      <PhoneSummary />
    </>
  )
}

/** `/checkout` for a tour: the provider and the four steps. */
export function TourCheckout({ offer, search, seedDay }: { offer: CheckoutOffer; search: string; seedDay: ISODate }) {
  return (
    <CheckoutProvider key={`${offer.tour.id}-${offer.departure.id}`} offer={offer} search={search} seedDay={seedDay}>
      <Flow />
    </CheckoutProvider>
  )
}

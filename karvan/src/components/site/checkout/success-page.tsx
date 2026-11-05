"use client"

import { Check, Circle, Copy, Share2, UserPlus } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { TourCard } from "@/components/site/cards/tour-card"
import { Countdown } from "@/components/site/deals/countdown"
import { IntentLink } from "@/components/site/intent-link"
import { Rail } from "@/components/site/rail"
import { Button } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import { dayOfInstant } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { copyText } from "@/lib/copy-text"
import { exactMoney } from "@/lib/currency"
import { formatDay, formatDayRange } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { BookingDocTour } from "@/lib/site/booking-docs"
import { bankHoldUntil, nextSteps, readLocalBooking, usdtWindowEnd, type SuccessData } from "@/lib/site/checkout-success"
import { isSignedInRole, takeArrival } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"
import { useRoleStore } from "@/stores/shell"

import { CheckoutHeader } from "./checkout-header"
import { CalendarButton, DocumentButton } from "./document-buttons"

const BookingQr = dynamic(() => import("./booking-qr").then((module) => module.BookingQr), { ssr: false, loading: () => <span className="block size-28 rounded-control bg-muted" /> })
const BankPanel = dynamic(() => import("./transfer-panels").then((module) => module.BankPanel), { ssr: false })
const UsdtPanel = dynamic(() => import("./transfer-panels").then((module) => module.UsdtPanel), { ssr: false })

const noSubscribe = () => () => undefined

/**
 * The celebration, once. Only on arriving from a real confirmation, which is a flag in memory that a reload or a shared link doesn't have. Its pieces fall behind the boarding pass: the canvas sits under the pass in the page's own stacking, so the reference is never covered. Nothing fires under reduced motion, and the library loads only here.
 */
function Celebration({ reference }: { reference: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!takeArrival(reference) || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let cancelled = false
    void Promise.all([import("canvas-confetti"), import("@/lib/colors")]).then(([{ default: confetti }, { tokenToHex }]) => {
      if (cancelled || !canvas.current) return
      const fire = confetti.create(canvas.current, { resize: true, useWorker: false, disableForReducedMotion: true })
      const colors = ["--primary", "--accent", "--highlight", "--lapis"].map((token) => tokenToHex(token))
      const burst = (x: number, angle: number) => fire({ particleCount: 42, spread: 58, startVelocity: 34, gravity: 0.9, ticks: 150, scalar: 0.85, angle, origin: { x, y: 0.22 }, colors })
      void burst(0.08, 60)
      void burst(0.92, 120)
    })
    return () => {
      cancelled = true
    }
  }, [reference])
  return <canvas ref={canvas} aria-hidden="true" className="checkout-confetti" data-confetti="" />
}

function ShareButton({ reference, title, place, trackUrl }: { reference: string; title: string; place: string; trackUrl: string }) {
  const t = useTranslations("checkoutSuccess.share")
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  return (
    <button
      type="button"
      className="checkout-doc-button"
      data-share={state}
      onClick={async () => {
        const text = t("text", { title, place })
        try {
          if (typeof navigator.share === "function") {
            await navigator.share({ title, text, url: trackUrl })
            return
          }
        } catch (error) {
          // Closing the share sheet isn't a failure, and nothing should copy behind someone's back.
          if ((error as Error).name === "AbortError") return
        }
        setState((await copyText(`${text} ${trackUrl}`)) ? "copied" : "failed")
        window.setTimeout(() => setState("idle"), 2400)
      }}
    >
      {state === "copied" ? <Check aria-hidden="true" className="size-4" /> : <Share2 aria-hidden="true" className="size-4" />}
      <span aria-live="polite">{state === "copied" ? t("copied") : state === "failed" ? t("failed") : t("label")}</span>
      <span className="sr-only">{reference}</span>
    </button>
  )
}

export function CopyReference({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="checkout-remove"
      aria-label={label}
      onClick={async () => {
        if (await copyText(value)) {
          setDone(true)
          window.setTimeout(() => setDone(false), 2000)
        }
      }}
      data-copy-ref=""
    >
      {done ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
    </button>
  )
}

function BoardingPass({ data, tour }: { data: SuccessData; tour: BookingDocTour }) {
  const t = useTranslations("checkoutSuccess.pass")
  const locale = useLocale() as Locale
  const { booking } = data
  const prefix = locale === "fa" ? "/fa" : ""
  const qrValue = `${typeof window === "undefined" ? siteConfig.url : window.location.origin}${prefix}/track-booking?ref=${booking.id}`
  const row = (label: string, value: React.ReactNode, name: string) => (
    <div className="min-w-0">
      <dt className="text-[0.6875rem] tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="text-sm font-medium wrap-break-word" data-pass={name}>
        {value}
      </dd>
    </div>
  )
  const seats = [booking.adults ? t("adults", { count: booking.adults }) : null, booking.children ? t("children", { count: booking.children }) : null, booking.infants ? t("infants", { count: booking.infants }) : null].filter(Boolean).join(locale === "fa" ? "، " : ", ")
  return (
    <section className="ticket-coupon boarding-pass" data-boarding-pass={booking.id} data-status="idle" aria-label={t("label")}>
      <div className="ticket-coupon-main boarding-pass-main">
        <div className="boarding-pass-photo">
          <KarvanImage id={tour.photoId} alt="" sizes="(min-width: 960px) 16rem, 100vw" ratio="fill" />
        </div>
        <div className="relative min-w-0 flex-1">
          <p className="type-overline text-primary-text">{tour.place}</p>
          <h2 className="type-h4 mt-1" data-pass="title">
            {tour.title}
          </h2>
          <p className="boarding-pass-route" data-pass="route">
            <span className="truncate">{tour.startCity}</span>
            <span aria-hidden="true" className="boarding-pass-line" />
            <span className="truncate">{tour.endCity}</span>
          </p>
          <dl className="boarding-pass-facts mt-3 grid gap-3">
            {row(t("dates"), formatDayRange(locale, booking.startDate, booking.endDate), "dates")}
            {row(t("travelers"), seats, "travelers")}
            {row(t("lead"), <bdi>{data.leadName}</bdi>, "lead")}
            {row(t("total"), exactMoney(locale, booking.totalCents, booking.currency), "total")}
          </dl>
        </div>
      </div>
      <div className="ticket-coupon-stub boarding-pass-stub">
        <span className="boarding-pass-qr" data-pass-qr={qrValue}>
          <BookingQr value={qrValue} label={t("qr")} />
        </span>
        <span className="text-[0.6875rem] tracking-wide uppercase">{t("ref")}</span>
        <span dir="ltr" className="font-mono text-base font-semibold" data-success-ref="">
          {booking.id}
        </span>
      </div>
    </section>
  )
}

function Checklist({ data }: { data: SuccessData }) {
  const t = useTranslations("checkoutSuccess.steps")
  const locale = useLocale() as Locale
  const today = useToday()
  const steps = nextSteps(data, today)
  const { booking, payments } = data
  const paid = payments.find((payment) => payment.status === "succeeded" && payment.method !== "gift_card") ?? payments.find((payment) => payment.status === "succeeded")
  const waiting = payments.find((payment) => payment.status === "pending")
  const money = (cents: number) => exactMoney(locale, cents, booking.currency)
  return (
    <ol className="checkout-checklist" data-next-steps={steps.map((step) => step.id).join()}>
      {steps.map((step) => (
        <li key={step.id} data-step-id={step.id} data-state={step.state}>
          <span className="checkout-check-dot" aria-hidden="true">
            {step.state === "done" ? <Check className="size-3.5" /> : <Circle className="size-2" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {t(`${step.id}.title`, {
                amount: money(step.cents),
                date: step.on ? formatDay(locale, step.on) : "",
                method: waiting?.method === "usdt" ? "usdt" : "bank",
              })}
            </p>
            <p className="text-[0.8125rem] text-muted-foreground">
              {t(`${step.id}.body`, {
                amount: money(step.cents),
                date: step.on ? formatDay(locale, step.on) : "",
                by: paid?.reference ?? "",
                method: waiting?.method === "usdt" ? "usdt" : "bank",
                start: formatDay(locale, booking.startDate),
              })}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function WaitingPanel({ data }: { data: SuccessData }) {
  const t = useTranslations("checkoutSuccess.waiting")
  const locale = useLocale() as Locale
  const waiting = data.payments.find((payment) => payment.status === "pending")
  if (!waiting) return null
  const amount = exactMoney(locale, waiting.amountCents, data.booking.currency)
  if (waiting.method === "usdt") {
    const usdt = `${exactMoney(locale, waiting.amountCents, "USD")} USDT`.replace(/\$/g, "")
    return (
      <section className="checkout-card p-4 sm:p-5" aria-labelledby="waiting-title" data-waiting="usdt">
        <h2 id="waiting-title" className="type-h4">
          {t("usdtTitle")}
        </h2>
        <div className="mt-3">
          <UsdtPanel amount={usdt} booked>
            <div className="mt-3" data-usdt-window={usdtWindowEnd(waiting.createdAt)}>
              <Countdown to={usdtWindowEnd(waiting.createdAt)} label={t("usdtTimer")} units={["minutes", "seconds"]} ended={<p className="text-sm">{t("usdtEnded")}</p>} />
            </div>
          </UsdtPanel>
        </div>
      </section>
    )
  }
  return (
    <section className="checkout-card p-4 sm:p-5" aria-labelledby="waiting-title" data-waiting="bank">
      <h2 id="waiting-title" className="type-h4">
        {t("bankTitle", { date: formatDay(locale, bankHoldUntil(dayOfInstant(waiting.createdAt))) })}
      </h2>
      <div className="mt-3">
        <BankPanel amount={amount} reference={data.booking.id} />
      </div>
    </section>
  )
}

/** Picked for a reason, and it says the reason: more of the place someone just chose, or what people who took this tour also went on to book. */
function UpsellRail({ tour }: { tour: BookingDocTour }) {
  const t = useTranslations("checkoutSuccess.rail")
  if (tour.rail.length === 0) return null
  return (
    <section className="mt-10" aria-labelledby="rail-title" data-upsell={tour.railReason}>
      <h2 id="rail-title" className="type-h3">
        {tour.railReason === "place" ? t("place", { place: tour.railPlace }) : t("also")}
      </h2>
      <p className="type-body-sm mt-1 text-muted-foreground">{t("lead")}</p>
      <Rail label={t("label")} className="mt-3">
        {tour.rail.map((card) => (
          <li key={card.id} className="rail-item w-[17.5rem]">
            <TourCard tour={card} sizes="18rem" />
          </li>
        ))}
      </Rail>
    </section>
  )
}

function SuccessBody({ data, tour }: { data: SuccessData; tour: BookingDocTour }) {
  const t = useTranslations("checkoutSuccess")
  const locale = useLocale() as Locale
  const { booking, leadName } = data
  const role = useRoleStore((state) => state.role)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const waiting = data.payments.some((payment) => payment.status === "pending")
  const first = leadName.split(" ")[0] ?? ""
  const titleKey = waiting ? "waiting" : booking.status === "fully_paid" ? "paid" : booking.status === "deposit_paid" ? "deposit" : "other"
  const trackUrl = `${typeof window === "undefined" ? siteConfig.url : window.location.origin}${locale === "fa" ? "/fa" : ""}/track-booking?ref=${booking.id}`
  const voucherReady = booking.status === "deposit_paid" || booking.status === "fully_paid" || booking.status === "completed"
  // A link to a trip that's over or cancelled: the steps ahead aren't true of it, and tracking has the rest.
  const closed = booking.status === "cancelled" || booking.status === "completed"
  return (
    <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-success-page={booking.status} data-success-kind={titleKey} data-ready="">
      {waiting ? null : <Celebration reference={booking.id} />}
      <div className="relative z-10">
        <h1 ref={heading} tabIndex={-1} className="type-h1 outline-hidden" data-success-title={titleKey}>
          {t(`titles.${titleKey}`, { name: first, place: tour.place })}
        </h1>
        <p className="type-body mt-2 max-w-[62ch] text-muted-foreground">{t(`leads.${titleKey}`, { title: tour.title })}</p>
        <div className="mt-6">
          <BoardingPass data={data} tour={tour} />
        </div>
        <div className="checkout-success-grid mt-8">
          <div className="flex min-w-0 flex-col gap-6">
            <WaitingPanel data={data} />
            {closed ? null : (
              <section aria-labelledby="next-title">
                <h2 id="next-title" className="type-h3">
                  {t("nextTitle")}
                </h2>
                <Checklist data={data} />
              </section>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <section className="checkout-card p-4" aria-labelledby="keep-title" data-success-documents="">
              <h2 id="keep-title" className="type-h4">
                {t("keepTitle")}
              </h2>
              <div className="mt-3 flex flex-col items-stretch gap-2 [&>span]:w-full [&_button]:w-full">
                <CalendarButton reference={booking.id} title={tour.title} description={t("calendarBody", { ref: booking.id })} location={tour.startCity} start={booking.startDate} end={booking.endDate} label={t("calendar")} />
                {voucherReady ? <DocumentButton reference={booking.id} kind="voucher" label={t("voucher")} making={t("making")} failed={t("docFailed")} /> : null}
                {voucherReady ? <DocumentButton reference={booking.id} kind="ticket" label={t("ticket")} making={t("making")} failed={t("docFailed")} /> : null}
                <DocumentButton reference={booking.id} kind="invoice" label={t("invoice")} making={t("making")} failed={t("docFailed")} />
                <ShareButton reference={booking.id} title={tour.title} place={tour.place} trackUrl={trackUrl} />
              </div>
              {voucherReady ? null : <p className="checkout-hint mt-2.5">{t("voucherLater")}</p>}
              <IntentLink href={`/track-booking?ref=${booking.id}` as never} className="mt-3 flex items-center gap-1.5 text-sm font-medium text-primary-text" data-success-track="">
                {t("track")}
                <ArrowNext aria-hidden="true" className="size-4" />
              </IntentLink>
            </section>
            {isSignedInRole(role) ? (
              <IntentLink href={`/account/trips/${booking.id}` as never} className="checkout-card flex items-center justify-between gap-2 p-4 text-sm font-medium" data-success-trips="">
                {t("seeInTrips")}
                <ArrowNext aria-hidden="true" className="size-4 text-primary-text" />
              </IntentLink>
            ) : (
              <section className="checkout-card p-4" aria-labelledby="account-title" data-create-account="">
                <h2 id="account-title" className="flex items-center gap-2 text-sm font-semibold">
                  <UserPlus aria-hidden="true" className="size-4 text-primary-text" />
                  {t("accountTitle")}
                </h2>
                <p className="mt-1 text-[0.8125rem] text-muted-foreground">{t("accountBody")}</p>
                <Button variant="outline" className="mt-3 h-11 w-full" nativeButton={false} render={<IntentLink href="/register" />} data-create-account-link="">
                  {t("accountAction")}
                </Button>
              </section>
            )}
          </div>
        </div>
        <UpsellRail tour={tour} />
      </div>
    </main>
  )
}

function NotHere({ reference }: { reference: string }) {
  const t = useTranslations("checkoutSuccess.notHere")
  return (
    <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-success-missing={reference}>
      <div className="checkout-problem-plain">
        <h1 className="type-h2">{t("title")}</h1>
        <p className="type-body mt-2 max-w-[60ch] text-muted-foreground">{t("body")}</p>
        <p dir="ltr" className="mt-3 w-fit font-mono text-base font-semibold">
          {reference}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button className="h-11" nativeButton={false} render={<IntentLink href={`/track-booking?ref=${reference}` as never} />} data-not-here-track="">
            {t("track")}
          </Button>
          <Button variant="outline" className="h-11" nativeButton={false} render={<IntentLink href="/help" />}>
            {t("help")}
          </Button>
        </div>
      </div>
    </main>
  )
}

/**
 * `/checkout/success/<ref>`. A seeded booking arrives from the server, with the page. One made in this browser is read from this browser's own overlay, with its tour from a file and no book. Anywhere else it isn't found, and the page says so and points at tracking, which needs a name too. No passport number can reach this page: the book never holds one.
 */
export function SuccessPage({ reference, seeded }: { reference: string; seeded: SuccessData | null }) {
  const local = useSyncExternalStore(
    noSubscribe,
    () => JSON.stringify(readLocalBooking(reference)),
    () => "null",
  )
  const found = seeded ?? (JSON.parse(local) as Omit<SuccessData, "tour"> | null)
  const [fetched, setFetched] = useState<BookingDocTour | null>(null)
  const tourId = found?.booking.tourId
  const locale = useLocale()
  useEffect(() => {
    if (seeded || !tourId) return
    let cancelled = false
    void fetch(`/api/checkout/${locale}/after/${tourId}`)
      .then((response) => (response.ok ? (response.json() as Promise<BookingDocTour>) : null))
      .then((tour) => {
        if (!cancelled) setFetched(tour)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [seeded, tourId, locale])
  const tour = seeded?.tour ?? fetched
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  )
  const t = useTranslations("checkoutSuccess")
  return (
    <>
      <CheckoutHeader />
      {found && tour ? (
        <SuccessBody data={{ ...found, tour }} tour={tour} />
      ) : !hydrated || found ? (
        <main id="main-content" tabIndex={-1} className={cn("checkout-main outline-hidden")} data-success-loading="">
          <p className="sr-only" role="status">
            {t("loading")}
          </p>
          <div className="h-[36rem] animate-pulse rounded-card bg-muted motion-reduce:animate-none" />
        </main>
      ) : (
        <NotHere reference={reference} />
      )}
    </>
  )
}


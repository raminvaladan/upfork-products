"use client"

import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"

import { KarvanImage } from "@/components/media/karvan-image"
import { siteConfig } from "@/config/site"
import { exactMoney } from "@/lib/currency"
import { formatDayRange } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { BookingDocTour } from "@/lib/site/booking-docs"
import type { SuccessData } from "@/lib/site/checkout-success"


/** The QR comes on its own, after the page: the success page always drew it this way. */
const BookingQr = dynamic(() => import("./booking-qr").then((module) => module.BookingQr), { ssr: false, loading: () => <span className="block size-28 rounded-control bg-muted" /> })

/* Its own file since P6a: My Karvan's trip page draws it, and importing it from the success page brought that whole page along (LESSONS P6a.3). */

/** The boarding pass: the success page's, and the header of a trip's page in My Karvan (P6a), so both say the same thing the same way. */
export function BoardingPass({ data, tour }: { data: Pick<SuccessData, "booking" | "leadName">; tour: Pick<BookingDocTour, "photoId" | "place" | "title" | "startCity" | "endCity"> }) {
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

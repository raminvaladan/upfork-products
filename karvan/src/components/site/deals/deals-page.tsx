"use client"

import { useLocale, useTranslations } from "next-intl"
import { useCallback, useMemo, useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { TicketCoupon } from "@/components/site/cards/ticket-coupon"
import { TourCard } from "@/components/site/cards/tour-card"
import { DealEnds } from "@/components/site/home/deal-ends"
import { IntentLink } from "@/components/site/intent-link"
import { PillTabs } from "@/components/site/pill-tabs"
import { useToday } from "@/lib/clock-react"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { closesAt, dealCard, dealsFor, DEAL_KINDS, firstToClose, savingPct, type DealKind, type DealTour } from "@/lib/site/deals"
import type { TicketCouponData } from "@/components/site/cards/ticket-coupon"

import { Countdown } from "./countdown"
import { DealAlerts } from "./deal-alerts"

const PAGE = 12
const COUPONS_FIRST = 4
const COUPON_TONES = ["primary", "accent", "lapis", "highlight"] as const
const PHOTO: Record<DealKind | "all", string> = { all: "deal-3", "last-minute": "deal-1", "early-bird": "deal-5", seasonal: "deal-6", flash: "deal-7", honeymoon: "deal-2", weekend: "deal-4" }

type Choice = DealKind | "all"

/** Not a navigation: the URL is written for sharing, and this page holds its own state because Next doesn't keep `useSearchParams` in step with `replaceState` (UpFork L-ZPDX). */
function writeUrl(kind: Choice) {
  const url = new URL(window.location.href)
  if (kind === "all") url.searchParams.delete("kind")
  else url.searchParams.set("kind", kind)
  window.history.replaceState(null, "", url)
}

/**
 * /deals (§8.6). Six kinds over one list: the brief's Last minute, Early bird, Seasonal and Flash, and the home tiles' For two and Weekend (DECISIONS P4c). A kind with nothing in it today (Flash can be empty: a departure has to be on sale and leave within a week) says so and shows every deal instead, so
 * no link here can land on an empty page. Everything is the book's: the saving, the date, and a countdown that ends when that departure stops taking bookings.
 */
export function DealsPage({ tours, coupons, initial, alts }: { tours: DealTour[]; coupons: TicketCouponData[]; initial: Choice; alts: Record<string, string> }) {
  const t = useTranslations("deals.ui")
  const locale = useLocale() as Locale
  const today = useToday()
  const [kind, setKindState] = useState<Choice>(initial)
  const [shown, setShown] = useState(PAGE)
  const [allCoupons, setAllCoupons] = useState(false)
  const setKind = useCallback((next: Choice) => {
    setKindState(next)
    setShown(PAGE)
    writeUrl(next)
  }, [])

  const views = useMemo(() => dealsFor(tours, kind === "all" ? null : kind, today), [tours, kind, today])
  const fallback = useMemo(() => (views.length === 0 ? dealsFor(tours, null, today) : []), [views.length, tours, today])
  const list = views.length > 0 ? views : fallback
  const first = firstToClose(list)
  const best = list.reduce((most, view) => Math.max(most, savingPct(view.sale)), 0)
  const counts = useMemo(() => Object.fromEntries(DEAL_KINDS.map((item) => [item, dealsFor(tours, item, today).length])) as Record<DealKind, number>, [tours, today])
  const tabs = [{ id: "all" as Choice, label: t("kinds.all.name") }, ...DEAL_KINDS.map((item) => ({ id: item as Choice, label: `${t(`kinds.${item}.name`)} ${formatNumber(locale, counts[item])}` }))]
  const couponList = allCoupons ? coupons : coupons.slice(0, COUPONS_FIRST)
  const copy = kind === "all" ? "all" : kind

  return (
    <>
      <section className="deals-stage" aria-labelledby="deals-kind">
        <div className="container-marketing">
          <PillTabs tabs={tabs} value={kind} onChange={setKind} label={t("kindsLabel")} idPrefix="deal-kind" className="w-full max-w-full" />
        </div>
        <div className="container-marketing mt-5">
          <div id="deal-kind-panel" role="tabpanel" aria-labelledby={`deal-kind-${kind}`} className="deals-banner" data-deal-banner={kind}>
            <KarvanImage key={PHOTO[kind]} id={PHOTO[kind]} alt={alts[PHOTO[kind]] ?? ""} sizes="(min-width: 1520px) 1460px, 100vw" ratio="fill" priority className="absolute! inset-0 -z-1" />
            <span aria-hidden="true" className="deals-banner-scrim" />
            <div className="deals-banner-words">
              <p className="type-overline" data-banner-word="">
                {best > 0 ? t("upTo", { value: formatNumber(locale, best) }) : t("overline")}
              </p>
              <h2 id="deals-kind" className="type-display-lg" data-banner-word="">
                {t(`kinds.${copy}.title`)}
              </h2>
              <p className="type-body max-w-[46ch]" data-banner-word="" data-deal-rule="">
                {views.length > 0 ? t(`kinds.${copy}.rule`) : t("emptyKind", { kind: t(`kinds.${copy}.name`) })}
              </p>
            </div>
            {first ? (
              <div className="deals-banner-clock">
                <p className="text-sm" data-banner-word="">
                  {t("closesFirst", { title: first.tour.title })}
                </p>
                <Countdown
                  key={first.sale.id}
                  to={closesAt(first.sale.start)}
                  label={t("countdownLabel", { title: first.tour.title, date: formatDay(locale, first.sale.start, "long") })}
                  ended={
                    <>
                      <span className="font-medium">{t("endedTitle")}</span>
                      <IntentLink href={`/tours/${first.tour.slug}`} className="underline underline-offset-4">
                        {t("endedLink")}
                      </IntentLink>
                    </>
                  }
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="container-marketing mt-10" aria-labelledby="deals-grid-title">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 id="deals-grid-title" className="type-h2" data-deal-count={views.length}>
            {views.length > 0 ? t("gridTitle", { count: views.length }) : t("gridAll", { count: list.length })}
          </h2>
          <IntentLink href="/tours?deals=1" className="link-arrow">
            {t("allOnTours")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </IntentLink>
        </div>
        {list.length > 0 ? (
          <ul className="deals-grid" data-deals-grid="">
            {list.slice(0, shown).map((view) => (
              <li key={view.tour.id} className="min-w-0" data-deal-tour={view.tour.slug} data-deal-sale={view.sale.id}>
                <TourCard tour={dealCard(view)} sizes="(min-width: 1280px) 24vw, (min-width: 768px) 31vw, (min-width: 640px) 46vw, 92vw" mediaFoot={<DealEnds on={view.sale.start} today={today} countdown className="deals-ends glass" />} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-card bg-muted p-6 text-sm" data-deals-none="">
            {t("noneAtAll")}
          </p>
        )}
        {list.length > shown ? (
          <button type="button" className="filter-chip mx-auto mt-6 flex" onClick={() => setShown((value) => value + PAGE)} data-deals-more="">
            {t("more", { count: list.length - shown })}
          </button>
        ) : null}
      </section>

      {coupons.length > 0 ? <section className="section-y container-marketing" aria-labelledby="deals-wallet">
        <div className="flex max-w-3xl flex-col gap-2">
          <p className="type-overline text-primary-text">{t("wallet.overline")}</p>
          <h2 id="deals-wallet" className="type-display-lg">
            {t("wallet.title")}
          </h2>
          <p className="type-body text-muted-foreground">{t("wallet.body")}</p>
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6" data-coupon-wallet="">
          {couponList.map((coupon, index) => (
            <li key={coupon.code} className="min-w-0">
              <TicketCoupon coupon={coupon} tone={COUPON_TONES[index % COUPON_TONES.length]} />
            </li>
          ))}
        </ul>
        {coupons.length > COUPONS_FIRST && !allCoupons ? (
          <button type="button" className="filter-chip mx-auto mt-6 flex" onClick={() => setAllCoupons(true)} data-coupons-more="">
            {t("wallet.more", { count: coupons.length - COUPONS_FIRST })}
          </button>
        ) : null}
      </section> : null}

      <section className="container-marketing pb-16" aria-labelledby="deals-alerts">
        <DealAlerts />
      </section>
    </>
  )
}

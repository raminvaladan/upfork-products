"use client"

import { useLocale, useTranslations } from "next-intl"

import { addDays } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { refundTiers } from "@/lib/pricing"
import { cn } from "@/lib/utils"

import { useBookingQuote } from "./booking-store"

/** The cancellation tiers as a line you travel along, ending at the departure (§8.3). With a date chosen, each stretch says the real calendar days; without one, the days before. The rule is `refundTiers`, the same one a refund is worked out with. */
export function CancellationTimeline({ freeCancellation }: { freeCancellation: boolean }) {
  const t = useTranslations("tour.policies")
  const locale = useLocale() as Locale
  const { departure } = useBookingQuote()
  const tiers = refundTiers(freeCancellation)
  return (
    <div data-cancel-timeline="">
      <ol
        className="cancel-line"
        style={{
          gridTemplateColumns: tiers.map((_, index) => (index === 0 ? "minmax(0, 1.4fr)" : "minmax(0, 1fr)")).join(" "),
        }}
      >
        {tiers.map((tier) => {
          const label =
            tier.toDays === null
              ? t("moreThan", { days: formatNumber(locale, tier.fromDays) })
              : tier.fromDays === 0
                ? t("underDays", { days: formatNumber(locale, tier.toDays + 1) })
                : t("betweenDays", { from: formatNumber(locale, tier.fromDays), to: formatNumber(locale, tier.toDays) })
          const until = departure ? addDays(departure.start, -tier.fromDays) : null
          return (
            <li
              key={tier.fromDays}
              className={cn(
                "cancel-tier",
                tier.refundPct === 100
                  ? "cancel-tier-full"
                  : tier.refundPct > 0
                    ? "cancel-tier-part"
                    : "cancel-tier-none",
              )}
              data-refund={tier.refundPct}
            >
              <span className="cancel-pct">
                {tier.refundPct === 0 ? t("noRefund") : t("refund", { pct: formatNumber(locale, tier.refundPct) })}
              </span>
              <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">{label}</span>
              {until && tier.fromDays > 0 ? (
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {t("untilDate", { date: formatDay(locale, until, "dayMonth") })}
                </span>
              ) : null}
            </li>
          )
        })}
        <li aria-hidden="true" className="cancel-end">
          {t("departure")}
        </li>
      </ol>
    </div>
  )
}

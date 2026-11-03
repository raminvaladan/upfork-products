"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { ClimateChart } from "@/components/charts/climate-chart"
import { IntentLink } from "@/components/site/intent-link"
import { addDays } from "@/lib/clock"
import { bestMonthName, formatNumber, monthOrder } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { toursHref } from "@/lib/site/tour-links"
import type { Climate } from "@/lib/site/tour-page"
import { intlTag } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/** The next run of days the visitor calls by this month's name, in their own calendar: a real Mehr, 23 Sep to 22 Oct, not October. The tours link filters on days, so it stays true in either calendar. */
function nextRange(locale: Locale, month: number, day: string) {
  const name = new Intl.DateTimeFormat(intlTag(locale), { month: "long", timeZone: "UTC" })
  const wanted = bestMonthName(locale, month)
  const label = locale === "fa" ? wanted : name.format(Date.UTC(2026, month - 1, 15))
  let from: string | null = null
  for (let offset = 0; offset < 400; offset++) {
    const current = addDays(day, offset)
    const same = name.format(Date.parse(`${current}T00:00:00Z`)) === label
    if (same && !from) from = current
    if (!same && from) return { from, to: addDays(current, -1) }
  }
  return null
}

const CROWD_KEYS = ["crowdQuiet", "crowdMiddle", "crowdBusy"] as const

/**
 * Best time to visit: the same chart as a tour page, with a month you can choose. The book's climate is stored by Gregorian month and a Jalali month straddles two, so in Persian each chip stands for the Gregorian month it covers most of, which is
 * exactly what `ClimateChart` labels its columns with: «مهر» is October's numbers on the chip and in the column, and the sentence under them says so.
 */
export function BestTime({ name, slug, climate, bestMonths, crowd, day }: { name: string; slug: string; climate: Climate; bestMonths: number[]; crowd: number[]; day: string }) {
  const t = useTranslations("destinations.ui.when")
  const locale = useLocale() as Locale
  const [month, setMonth] = useState(() => (bestMonths.includes(Number(day.slice(5, 7))) ? Number(day.slice(5, 7)) : (bestMonths[0] ?? 1)))
  const index = month - 1
  const best = bestMonths.includes(month)
  const level = crowd[index] as 0 | 1 | 2
  const range = nextRange(locale, month, day)
  const label = bestMonthName(locale, month)
  return (
    <div className="dest-when" data-best-time="">
      <div className="min-w-0">
        <div role="group" aria-label={t("pick")} className="dest-months">
          {monthOrder(locale).map((item) => (
            <button key={item} type="button" aria-pressed={item === month} onClick={() => setMonth(item)} data-month={item} data-best={bestMonths.includes(item) ? "" : undefined} className={cn("dest-month", bestMonths.includes(item) && "dest-month-best")}>
              {bestMonthName(locale, item)}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <ClimateChart
            climate={climate}
            locale={locale}
            bestMonths={bestMonths}
            crowd={crowd}
            selected={month}
            labels={{
              title: t("chartTitle", { name }),
              high: t("high"),
              low: t("low"),
              rain: t("rain"),
              best: t("best"),
              degrees: (value) => t("degrees", { value }),
              rainValue: (value) => t("rainValue", { value }),
              crowd: { title: t("crowd"), levels: [t("crowdQuiet"), t("crowdMiddle"), t("crowdBusy")] },
            }}
          />
        </div>
      </div>
      <aside className="dest-month-card" data-month-card={month} aria-live="polite">
        <p className="type-h3">{label}</p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <dt className="text-xs text-muted-foreground">{t("high")}</dt>
            <dd className="text-lg font-semibold" data-month-high="">{t("degrees", { value: formatNumber(locale, climate.high[index] as number) })}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("low")}</dt>
            <dd className="text-lg font-semibold">{t("degrees", { value: formatNumber(locale, climate.low[index] as number) })}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("rain")}</dt>
            <dd className="text-lg font-semibold" data-month-rain="">{t("rainValue", { value: formatNumber(locale, climate.rainMm[index] as number) })}</dd>
          </div>
        </dl>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="dest-crowd-chip" data-level={level} data-crowd-chip="">
            {t(CROWD_KEYS[level])}
          </span>
          {best ? <span className="text-primary-text">{t("isBest", { month: label })}</span> : null}
        </p>
        {range ? (
          <IntentLink href={toursHref({ dest: slug, from: range.from, to: range.to, dates: "month" })} className="link-arrow mt-2" data-month-tours="">
            {t("toursIn", { month: label })}
            <ArrowNext aria-hidden="true" className="size-4" />
          </IntentLink>
        ) : null}
        {locale === "fa" ? <p className="mt-2 text-xs text-muted-foreground">{t("jalaliNote", { month: label, gregorian: new Intl.DateTimeFormat("fa-IR-u-ca-gregory", { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, month - 1, 15)) })}</p> : null}
        <p className="mt-2 text-xs text-muted-foreground">{t("crowdNote")}</p>
      </aside>
    </div>
  )
}

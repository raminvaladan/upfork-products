"use client"

import { Timer } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { diffDays, toUtcMs } from "@/lib/clock"
import { useNow, useToday } from "@/lib/clock-react"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

/** When an offer ends. On the large tile a live clock to the minute, once the page knows the time; before that, and on the others, the number of days. Istanbul's midnight, like every date in the book. */
export function DealEnds({ on, today, countdown, className }: { on: string; today: string; countdown?: boolean; className?: string }) {
  const locale = useLocale() as Locale
  const t = useTranslations("cards.deal")
  const day = useToday()
  const now = useNow()
  const days = Math.max(0, diffDays(day ?? today, on))
  let label = days === 0 ? t("endsToday") : t("endsIn", { count: days })
  // The book's day and the clock can disagree for a moment at midnight. Past the end, it says so: no "0 days" and no negative clock.
  const over = now !== null && toUtcMs(on) - 3 * 3_600_000 - now <= 0
  if (over) label = t("ended")
  else if (countdown && now !== null) {
    // Istanbul is UTC+3 all year.
    const left = Math.max(0, toUtcMs(on) - 3 * 3_600_000 - now)
    const hours = Math.floor(left / 3_600_000) % 24
    const minutes = Math.floor(left / 60_000) % 60
    const wholeDays = Math.floor(left / 86_400_000)
    label = t("countdown", { days: wholeDays, hours: formatNumber(locale, hours, { minimumIntegerDigits: 2 }), minutes: formatNumber(locale, minutes, { minimumIntegerDigits: 2 }) })
  }
  return (
    <span className={className}>
      <Timer aria-hidden="true" className="size-3.5 shrink-0" />
      <span suppressHydrationWarning>{label}</span>
    </span>
  )
}

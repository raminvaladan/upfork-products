"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { useSecondNow } from "@/lib/clock-react"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const SECOND = 1000

/** Two Persian digits around a fixed centre line. Anything else, a Latin pair or a three-digit day count, is one run of text. */
function Digits({ text, pair }: { text: string; pair: boolean }) {
  const digits = Array.from(text)
  if (!pair || digits.length !== 2) return <span className="countdown-digits">{text}</span>
  return (
    <span className="countdown-digits">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="countdown-pair">
        <span>{digits[0]}</span>
        <span>{digits[1]}</span>
      </span>
    </span>
  )
}

/**
 * A countdown to a real moment in the book. On the server, and during hydration, the digits are dashes, so there is no hydration error however late the page is served. Each unit is a box of a fixed width and the words under it never change, so a tick moves nothing but the digits, and there's no roll or
 * fade: reduced motion gets exactly what everyone gets. A Persian pair puts each digit in half the box, against the middle: `tabular-nums` reads as letterspaced, and proportional digits centred together jump 3 px on every tick (docs/LESSONS.md, P4c.4). At zero it says something, in `ended`, and the boxes stay so nothing collapses.
 */
export function Countdown({ to, label, ended, className, units: shown }: { to: string | null; label: string; ended: ReactNode; className?: string; units?: readonly ("days" | "hours" | "minutes" | "seconds")[] }) {
  const t = useTranslations("deals.ui.countdown")
  const locale = useLocale() as Locale
  const now = useSecondNow()
  // No moment yet (one worked out on the visitor's clock after waking): dashes, as during hydration.
  const target = to === null ? null : Date.parse(to)
  const left = now === null || target === null ? null : Math.max(0, target - now)
  const over = left === 0
  const seconds = left === null ? null : Math.floor(left / SECOND)
  const units = [
    { id: "days", value: seconds === null ? null : Math.floor(seconds / 86_400), name: t("days") },
    { id: "hours", value: seconds === null ? null : Math.floor(seconds / 3600) % 24, name: t("hours") },
    { id: "minutes", value: seconds === null ? null : Math.floor(seconds / 60) % 60, name: t("minutes") },
    { id: "seconds", value: seconds === null ? null : seconds % 60, name: t("seconds") },
  ]
  return (
    <div className={cn("countdown", className)} data-countdown="" data-over={over ? "" : undefined} role="timer" aria-label={label}>
      <div className="countdown-units" aria-hidden={over ? "true" : undefined}>
        {units.filter((unit) => !shown || shown.includes(unit.id as "days")).map((unit) => (
          <div key={unit.id} className="countdown-unit" data-unit={unit.id}>
            <Digits text={unit.value === null ? "––" : formatNumber(locale, unit.value, { minimumIntegerDigits: 2, useGrouping: false })} pair={locale === "fa"} />
            <span className="countdown-name">{unit.name}</span>
          </div>
        ))}
      </div>
      {over ? (
        <div className="countdown-ended" role="status" data-countdown-ended="">
          {ended}
        </div>
      ) : null}
    </div>
  )
}

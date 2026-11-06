"use client"

import { Check, Circle } from "lucide-react"
import { useTranslations } from "next-intl"

import { MIN_LENGTH, passwordStrength } from "@/lib/auth/strength"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const LEVELS = ["veryWeak", "weak", "fair", "good", "strong"] as const

/**
 * The meter and its rules, from one estimate (`passwordStrength`): four bars, a word for the level, why it's weak when it is, and three
 * rules that are about guessing, not about character classes, so a capital, a digit and a "!" on a known word can't tick them all.
 * The bars change colour, never width, and the words sit in boxes that don't move: typing moves nothing on the page.
 */
export function StrengthMeter({ id, value, name, email, locale }: { id: string; value: string; name: string; email: string; locale: Locale }) {
  const t = useTranslations("auth.strength")
  const strength = passwordStrength(value, { name, email })
  const empty = value.length === 0
  const level = LEVELS[strength.score]
  const rules = [
    { id: "length", met: strength.long, label: t("rules.length", { count: formatNumber(locale, MIN_LENGTH) }) },
    { id: "guess", met: !empty && strength.score >= 2 && !strength.personal, label: t("rules.guess") },
    { id: "personal", met: !empty && !strength.personal, label: t("rules.personal") },
  ]
  const warning = !empty && strength.score < 3 && strength.warning ? t(`warnings.${strength.warning}`) : null
  return (
    <div id={id} className="auth-strength" data-strength={empty ? "empty" : strength.score}>
      <div className="flex items-center gap-3">
        <div className="auth-strength-bars" aria-hidden="true">
          {[1, 2, 3, 4].map((bar) => (
            <span key={bar} data-on={!empty && strength.score >= bar ? "" : undefined} />
          ))}
        </div>
        {/* Read when it changes, once typing pauses: the level is the news, not every keystroke. */}
        <p className="auth-strength-word" aria-live="polite">
          {empty ? t("empty") : t(`levels.${level}`)}
        </p>
      </div>
      <p className="auth-strength-why" data-strength-warning={strength.warning ?? undefined}>
        {warning ?? (empty ? t("hint") : strength.score >= 3 ? t("good") : t("better"))}
      </p>
      <ul className="auth-rules" aria-label={t("rulesLabel")}>
        {rules.map((rule) => (
          <li key={rule.id} data-met={rule.met ? "" : undefined} data-rule={rule.id}>
            {rule.met ? <Check aria-hidden="true" className="size-3.5" /> : <Circle aria-hidden="true" className="size-3" />}
            <span>{rule.label}</span>
            <span className="sr-only">{rule.met ? t("met") : t("notMet")}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const strengthClass = (score: number) => cn("auth-strength", `score-${score}`)

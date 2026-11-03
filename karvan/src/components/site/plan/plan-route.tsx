"use client"

import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { firstInvalid, PLAN_STEPS, type PlanAnswers } from "@/lib/site/plan-trip"

/**
 * The progress line, in the route language of the tour page: a line that draws as you go and a stop for each step. Every stop is a real button, in `plan-page`'s `goTo`: back straight away, forward as far as the answers allow. The line is one `scaleX`, from whichever side the page reads from, so a step's change draws it and nothing lays out again.
 */
export function PlanRoute({ step, answers, onGo }: { step: number; answers: PlanAnswers; onGo: (target: number) => void }) {
  const t = useTranslations("plan.ui")
  const locale = useLocale() as Locale
  const valid = firstInvalid(answers) ?? PLAN_STEPS.length
  const progress = step / (PLAN_STEPS.length - 1)
  return (
    <nav aria-label={t("routeLabel")} className="plan-route" data-plan-route={step}>
      <div className="plan-route-track" aria-hidden="true">
        <span className="plan-route-line" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <ol className="plan-route-stops">
        {PLAN_STEPS.map((id, index) => {
          const done = index < step || (index < valid && index !== step && index < step)
          return (
            <li key={id} className="plan-route-stop">
              <button type="button" onClick={() => onGo(index)} aria-current={index === step ? "step" : undefined} data-stop={id} data-state={index === step ? "now" : done ? "done" : "later"} className="plan-route-button">
                <span aria-hidden="true" className="plan-route-dot">
                  {done ? <Check className="size-3" /> : formatNumber(locale, index + 1)}
                </span>
                <span className="plan-route-name">{t(`steps.${id}.short`)}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

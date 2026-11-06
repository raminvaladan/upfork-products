"use client"

import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { formatDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TrackStepView } from "@/lib/site/track"

/** The eight steps down the page, in the route language of the tour page: a line, and a stop at each step. A trip's page in My Karvan draws the same (P6a). Only for a booking that's going ahead: a cancellation has its own panel, because it would be a lie to show it stuck at step two. */
export function Timeline({ steps, waitingForMoney }: { steps: TrackStepView[]; waitingForMoney: boolean }) {
  const t = useTranslations("track.ui.steps")
  const locale = useLocale() as Locale
  return (
    <ol className="track-line" data-track-timeline="">
      {steps.map((step) => (
        <li key={step.id} className="track-step" data-step={step.id} data-state={step.state} aria-current={step.state === "now" ? "step" : undefined}>
          <span aria-hidden="true" className="track-step-dot">
            {step.state === "done" ? <Check className="size-3" /> : null}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {t(`${step.id}.title`)}
              <span className="sr-only">{` (${t(`state.${step.state}`)})`}</span>
            </p>
            <p className="text-xs text-muted-foreground">{step.id === "confirmed" && waitingForMoney ? t("confirmed.waitMoney") : t(`${step.id}.${step.state === "done" ? "done" : "wait"}`)}</p>
            {step.on ? <p className="text-xs text-muted-foreground">{step.expected ? t("expected", { date: formatDay(locale, step.on) }) : formatDay(locale, step.on)}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

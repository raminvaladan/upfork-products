"use client"

import { useLocale, useTranslations } from "next-intl"

import { useShellData } from "@/components/site/shell-context"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { RATES } from "@/lib/currency"
import { parseWhole } from "@/lib/digits"
import { formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { PLAN_STEPS, type PlanAnswers } from "@/lib/site/plan-trip"
import { cn } from "@/lib/utils"

/** What you've said so far, one row a step, each a way back to that question. It's the same card on a wide screen's column and in a phone's sheet. */
export function PlanSummary({ answers, step, onGo, onNavigate }: { answers: PlanAnswers; step: number; onGo: (target: number) => void; onNavigate?: () => void }) {
  const t = useTranslations("plan.ui")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const money = useMoney()
  const { destinations, styles } = useShellData()
  const list = (items: string[]) => items.join(locale === "fa" ? "، " : ", ")
  const adults = parseWhole(answers.adults) ?? 0
  const children = parseWhole(answers.children) ?? 0
  const infants = parseWhole(answers.infants) ?? 0
  const budget = parseWhole(answers.budget)
  const days = parseWhole(answers.days)
  const values: Record<(typeof PLAN_STEPS)[number], string | null> = {
    places: answers.unsure ? t("summary.unsure") : answers.places.length > 0 ? list(answers.places.map((slug) => destinations.find((place) => place.slug === slug)?.name ?? slug)) : null,
    when:
      answers.when === "exact" && answers.from && answers.to
        ? formatDayRange(locale, answers.from, answers.to)
        : answers.when === "month" && answers.monthLabel
          ? answers.monthLabel
          : answers.when === "flexible"
            ? t("summary.flexible")
            : days !== null && days > 0
              ? t("summary.days", { count: days })
              : null,
    party: adults > 0 ? t("summary.party", { adults, children, infants }) : null,
    style: [...answers.styles.map((slug) => styles.find((style) => style.slug === slug)?.name ?? slug), ...(answers.pace ? [t(`paces.${answers.pace}.name`)] : [])].join(" · ") || null,
    budget: answers.budgetUnsure ? t("summary.budgetUnsure") : budget ? `${money((budget * 100) / RATES[currency])}${answers.budgetBasis === "person" ? ` ${t("summary.perPerson")}` : ""}` : null,
    stay: answers.stay ? t(`stays.${answers.stay}.name`) : null,
    interests: answers.interests.length > 0 ? list(answers.interests.map((item) => t(`interests.${item as "food"}`))) : answers.notes.trim() ? t("summary.hasNotes") : null,
    contact: answers.name.trim() ? answers.name.trim() : null,
  }
  return (
    <div className="plan-summary" data-plan-summary="">
      <p className="type-h4">{t("summary.title")}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{t("summary.lead")}</p>
      <ol className="mt-3 flex flex-col">
        {PLAN_STEPS.map((id, index) => (
          <li key={id}>
            <button
              type="button"
              className={cn("plan-summary-row", index === step && "plan-summary-row-now")}
              aria-current={index === step ? "step" : undefined}
              data-summary-row={id}
              onClick={() => {
                onGo(index)
                onNavigate?.()
              }}
            >
              <span className="text-xs text-muted-foreground">{t(`steps.${id}.short`)}</span>
              <span className={cn("text-sm", values[id] ? "font-medium" : "text-muted-foreground")} data-summary-value={id}>
                {values[id] ?? t("summary.empty")}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">{t("summary.note", { count: formatNumber(locale, PLAN_STEPS.length) })}</p>
    </div>
  )
}

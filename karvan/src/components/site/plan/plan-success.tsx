"use client"

import { Check, Clock3 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef } from "react"

import { PersonAvatar } from "@/components/media/person-avatar"
import { IntentLink } from "@/components/site/intent-link"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/lib/i18n/locales"
import type { PlanAnswers, PlanSent } from "@/lib/site/plan-trip"
import { cn } from "@/lib/utils"

import { PlanSummary } from "./plan-summary"

/** The request has landed: a real row in the overlay, the one P7f's `/admin/leads` will read, and this page says its number. The response time is P2a.11's one working day, and nothing is promised beyond it. */
export function PlanSuccess({ sent, answers, onAgain }: { sent: PlanSent; answers: PlanAnswers; onAgain: () => void }) {
  const t = useTranslations("plan.ui.success")
  const locale = useLocale() as Locale
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const owner = sent.owner
  return (
    <div className="container-marketing plan-success" data-plan-success={sent.leadId}>
      <div className="min-w-0">
        <span aria-hidden="true" className="plan-success-mark">
          <Check className="size-6" />
        </span>
        <h2 ref={heading} tabIndex={-1} className="type-display-lg mt-4 outline-none">
          {t("title", { name: sent.name.split(" ")[0] ?? sent.name })}
        </h2>
        <p className="type-body-lg mt-2 max-w-[52ch] text-muted-foreground">{t("body", { email: sent.email })}</p>
        <dl className="plan-success-facts mt-5">
          <div>
            <dt className="text-xs text-muted-foreground">{t("number")}</dt>
            <dd dir="ltr" className="font-mono text-sm font-medium" data-lead-id="">
              {sent.leadId}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3.5" />
              {t("responseLabel")}
            </dt>
            <dd className="text-sm font-medium">{t("response")}</dd>
          </div>
        </dl>
        {owner ? (
          <div className="plan-designer mt-5" data-plan-designer="">
            <PersonAvatar seed={owner.seed} name={owner.name[locale]} size="lg" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("designer")}</p>
              <p className="font-medium">{owner.name[locale]}</p>
              <p className="text-sm text-muted-foreground">{owner.title[locale]}</p>
              <p className="text-xs text-muted-foreground">{owner.languages.map((code) => new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code).join(locale === "fa" ? "، " : ", ")}</p>
            </div>
          </div>
        ) : null}
        <p className="mt-4 text-xs text-muted-foreground">{t("demoNote")}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <IntentLink href="/tours" className={cn(buttonVariants(), "h-11")}>
            {t("browse")}
          </IntentLink>
          <button type="button" className={cn(buttonVariants({ variant: "outline" }), "h-11")} onClick={onAgain} data-plan-again="">
            {t("again")}
          </button>
        </div>
      </div>
      {sent.via === "wizard" ? (
        <aside className="plan-side min-w-0" aria-label={t("yourAnswers")}>
          <PlanSummary answers={answers} step={-1} onGo={() => undefined} />
        </aside>
      ) : null}
    </div>
  )
}

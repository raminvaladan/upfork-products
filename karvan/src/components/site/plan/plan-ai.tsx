"use client"

import { LoaderCircle, Sparkles } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useRef, useState } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useShellData } from "@/components/site/shell-context"
import { useMoney } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { isEmail, isPhone } from "@/lib/digits"
import { bestMonthName, formatDays, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { PlanDraft } from "@/lib/site/plan-draft"
import type { PlanAnswers } from "@/lib/site/plan-trip"

const EXAMPLES = ["japan", "honeymoon", "family"] as const

/**
 * The "Plan with AI" tab, on intent. There's no model behind it in this demo and it says so on the draft, in a sentence: the words are matched against real tours, the days are that tour's real days, and what couldn't be matched is named. No typing animation and no thinking dots, because those would be claiming something that isn't happening. The result can go in as a request, the same lead row as the wizard's.
 */
export function PlanAi({
  prompt,
  onPrompt,
  sending,
  failed,
  contact,
  onContact,
  onSend,
}: {
  prompt: string
  onPrompt: (value: string) => void
  sending: boolean
  failed: boolean
  contact: { name: string; email: string; phone: string }
  onContact: (patch: Partial<PlanAnswers>) => void
  onSend: (extra: { name: string; email: string; phone: string; draftTourSlug: string | null; destinationId: string | null; notes: string; request: string }) => void
}) {
  const t = useTranslations("plan.ui.ai")
  const locale = useLocale() as Locale
  const money = useMoney()
  const { styles } = useShellData()
  const [draft, setDraft] = useState<PlanDraft | null>(null)
  const [state, setState] = useState<"idle" | "busy" | "nothing" | "failed" | "short">("idle")
  const [errors, setErrors] = useState<{ name?: boolean; email?: boolean; phone?: boolean }>({})
  const nameBox = useRef<HTMLInputElement>(null)
  const emailBox = useRef<HTMLInputElement>(null)
  const phoneBox = useRef<HTMLInputElement>(null)
  const promptBox = useRef<HTMLTextAreaElement>(null)
  const id = useId()

  const make = async () => {
    if (prompt.trim().length < 3) {
      setState("short")
      promptBox.current?.focus()
      return
    }
    setState("busy")
    try {
      const { draftFromPrompt } = await import("@/lib/site/plan-draft")
      const result = await draftFromPrompt(prompt, locale)
      setDraft(result)
      setState(result ? "idle" : "nothing")
    } catch {
      setState("failed")
    }
  }

  const submit = () => {
    if (!draft) return
    const next = { name: contact.name.trim().length < 2, email: !isEmail(contact.email), phone: contact.phone.trim().length > 0 && !isPhone(contact.phone) }
    setErrors(next)
    if (next.name) return nameBox.current?.focus()
    if (next.email) return emailBox.current?.focus()
    if (next.phone) return phoneBox.current?.focus()
    onSend({ name: contact.name, email: contact.email, phone: contact.phone, draftTourSlug: draft.tour.slug, destinationId: draft.tour.destinationId, notes: prompt.trim(), request: t("request", { prompt: prompt.trim(), title: draft.tour.title }) })
  }

  const understood = draft
    ? [
        ...draft.understood.places,
        ...draft.understood.styles.map((slug) => styles.find((style) => style.slug === slug)?.name ?? slug),
        ...(draft.understood.monthWord ? [draft.understood.monthWord] : draft.understood.months.map((month) => bestMonthName(locale, month))),
        ...(draft.understood.minDays !== undefined || draft.understood.maxDays !== undefined ? [formatDays(locale, draft.understood.maxDays ?? (draft.understood.minDays as number))] : []),
        ...(draft.understood.budgetCents !== undefined ? [t("under", { price: money(draft.understood.budgetCents) })] : []),
      ]
    : []

  return (
    <div className="plan-ai" data-plan-ai="">
      <div className="plan-card">
        <h2 className="type-h3">{t("title")}</h2>
        <p className="type-body-sm mt-1 text-muted-foreground">{t("lead")}</p>
        <label htmlFor={`${id}-prompt`} className="mt-4 block text-sm font-medium">
          {t("promptLabel")}
        </label>
        <Textarea
          ref={promptBox}
          id={`${id}-prompt`}
          value={prompt}
          onChange={(event) => {
            onPrompt(event.target.value)
            if (state === "short") setState("idle")
          }}
          rows={4}
          placeholder={t("promptPlaceholder")}
          className="mt-1.5"
          aria-invalid={state === "short" || undefined}
          aria-describedby={state === "short" ? `${id}-short` : undefined}
          data-plan-prompt=""
        />
        {state === "short" ? (
          <p id={`${id}-short`} className="mt-1.5 text-sm text-destructive-text">
            {t("short")}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="filter-chip" onClick={() => onPrompt(t(`examples.${example}`))} data-plan-example={example}>
              {t(`examples.${example}`)}
            </button>
          ))}
        </div>
        <Button className="mt-4 h-11 gap-2" onClick={() => void make()} disabled={state === "busy"} data-plan-draft="">
          {state === "busy" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Sparkles aria-hidden="true" className="size-4" />}
          {t(state === "busy" ? "making" : "make")}
        </Button>
        <div aria-live="polite">
          {state === "nothing" ? (
            <p className="track-note mt-4" data-plan-draft-none="">
              {t("nothing")}
            </p>
          ) : null}
          {state === "failed" ? (
            <p className="track-note mt-4" role="alert" data-plan-draft-failed="">
              {t("failed")}
            </p>
          ) : null}
        </div>
      </div>

      {draft ? (
        <article className="plan-card plan-draft" data-plan-draft-result={draft.tour.slug}>
          <p className="plan-draft-tag">{t("tag")}</p>
          <p className="mt-2 text-xs text-muted-foreground" data-plan-draft-honest="">
            {t("honest")}
          </p>
          {understood.length > 0 ? (
            <p className="mt-3 text-sm">
              <span className="text-muted-foreground">{t("understood")}</span> {understood.join(locale === "fa" ? "، " : ", ")}
            </p>
          ) : null}
          {draft.missed.length > 0 ? <p className="mt-1 text-sm text-muted-foreground">{t("missed", { wishes: draft.missed.map((item) => t(`wishes.${item}`)).join(locale === "fa" ? "، " : ", ") })}</p> : null}
          <div className="mt-4 flex gap-3">
            <KarvanImage id={draft.tour.photoId} alt="" sizes="120px" ratio="1 / 1" className="size-20 shrink-0 rounded-control" />
            <div className="min-w-0">
              <h3 className="type-h4">
                <IntentLink href={`/tours/${draft.tour.slug}`} className="underline-offset-4 hover:underline">
                  {draft.tour.title}
                </IntentLink>
              </h3>
              <p className="text-sm text-muted-foreground">{`${draft.tour.place} · ${formatDays(locale, draft.tour.days)} · ${money(draft.tour.from)}`}</p>
            </div>
          </div>
          <ol className="plan-draft-days mt-4">
            {draft.plan.map((day) => (
              <li key={day.day} className="plan-draft-day">
                <span aria-hidden="true" className="dest-stop-number">
                  {formatNumber(locale, day.day)}
                </span>
                <span className="min-w-0 text-sm">
                  <span className="font-medium">{day.title}</span>
                  {day.place && day.place !== day.title ? <span className="block text-xs text-muted-foreground">{day.place}</span> : null}
                </span>
              </li>
            ))}
          </ol>
          {draft.also.length > 0 ? (
            <p className="mt-4 text-sm">
              <span className="text-muted-foreground">{t("also")}</span>{" "}
              {draft.also.map((tour, index) => (
                <span key={tour.slug}>
                  {index > 0 ? (locale === "fa" ? "، " : ", ") : ""}
                  <IntentLink href={`/tours/${tour.slug}`} className="font-medium text-primary-text underline-offset-4 hover:underline">
                    {tour.title}
                  </IntentLink>
                </span>
              ))}
            </p>
          ) : null}
          <div className="mt-5 border-t border-border pt-4">
            <p className="type-h5">{t("sendTitle")}</p>
            <p className="type-body-sm mt-0.5 text-muted-foreground">{t("sendBody")}</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-name`} className="text-sm font-medium">
                  {t("name")}
                </label>
                <Input ref={nameBox} id={`${id}-name`} value={contact.name} onChange={(event) => onContact({ name: event.target.value })} autoComplete="name" className="h-11" aria-invalid={errors.name || undefined} aria-describedby={errors.name ? `${id}-name-error` : undefined} />
                {errors.name ? (
                  <p id={`${id}-name-error`} className="text-sm text-destructive-text">
                    {t("nameError")}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-email`} className="text-sm font-medium">
                  {t("email")}
                </label>
                <Input ref={emailBox} id={`${id}-email`} value={contact.email} onChange={(event) => onContact({ email: event.target.value })} type="email" inputMode="email" autoComplete="email" dir="ltr" className="h-11 text-start" aria-invalid={errors.email || undefined} aria-describedby={errors.email ? `${id}-email-error` : undefined} />
                {errors.email ? (
                  <p id={`${id}-email-error`} className="text-sm text-destructive-text">
                    {t("emailError")}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor={`${id}-phone`} className="text-sm font-medium">
                  {t("phone")}
                </label>
                <Input ref={phoneBox} id={`${id}-phone`} value={contact.phone} onChange={(event) => onContact({ phone: event.target.value })} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="h-11 max-w-72 text-start" aria-invalid={errors.phone || undefined} aria-describedby={errors.phone ? `${id}-phone-error` : undefined} />
                {errors.phone ? (
                  <p id={`${id}-phone-error`} className="text-sm text-destructive-text">
                    {t("phoneError")}
                  </p>
                ) : null}
              </div>
            </div>
            <Button className="mt-4 h-11" onClick={submit} disabled={sending} data-plan-draft-send="">
              {t(sending ? "sending" : "send")}
            </Button>
            {failed ? (
              <p role="alert" className="mt-2 text-sm text-destructive-text">
                {t("sendFailed")}
              </p>
            ) : null}
          </div>
        </article>
      ) : null}
    </div>
  )
}

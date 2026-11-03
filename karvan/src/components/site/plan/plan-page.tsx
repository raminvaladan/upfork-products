"use client"

import { Sparkles, Route } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { PillTabs } from "@/components/site/pill-tabs"
import { useShellData } from "@/components/site/shell-context"
import { useCurrency } from "@/components/site/use-money"
import { Skeleton } from "@/components/ui/skeleton"
import { RATES } from "@/lib/currency"
import { parseWhole, normalizePhone, toLatinDigits } from "@/lib/digits"
import { monthOf } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { answersFromUrl, EMPTY_SAVED, firstInvalid, PLAN_STEPS, readPlan, stepProblems, writePlan, clearPlan, type PlanAnswers, type PlanErrors, type PlanSaved, type PlanSent } from "@/lib/site/plan-trip"
import { cityById } from "@/lib/site/visitor-cities"
import { useVisitorCity } from "@/lib/site/use-visitor-city"
import { cn } from "@/lib/utils"

import { PlanRoute } from "./plan-route"
import { PlanSteps } from "./plan-steps"
import { PlanSuccess } from "./plan-success"
import { PlanSummary } from "./plan-summary"

const PlanAi = dynamic(() => import("./plan-ai").then((module) => module.PlanAi), { ssr: false, loading: () => <Skeleton className="h-96 rounded-card" /> })
const SummarySheet = dynamic(() => import("./plan-summary-sheet").then((module) => module.PlanSummarySheet), { ssr: false })

const noSubscribe = () => () => undefined
const findSlot = () => document.getElementById("dock-page-bar")
const noSlot = () => null

const stepFromUrl = () => {
  const step = Number(new URLSearchParams(window.location.search).get("step"))
  return Number.isInteger(step) && step >= 1 && step <= PLAN_STEPS.length ? step - 1 : null
}

/** A keyboard on a phone doesn't resize the layout, only the visual viewport, so this is the one way to know it's up. A coarse pointer, so a resized desktop window doesn't count. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport || !matchMedia("(pointer: coarse)").matches) return
    const measure = () => setOpen(window.innerHeight - viewport.height > 140)
    viewport.addEventListener("resize", measure)
    return () => viewport.removeEventListener("resize", measure)
  }, [])
  return open
}

/** What a lead's `request` says, in one sentence a designer can read at a glance. The structured answers go beside it in `brief`. */
export function requestSentence(answers: PlanAnswers, names: { places: string; when: string; party: string }) {
  return [names.places, names.when, names.party, answers.notes.trim()].filter(Boolean).join(" · ")
}

/**
 * /plan-a-trip (§8.7). A long form stays calm when it's one question at a time and you can always see what you've said. So: one step in the card, its answers beside it, a route with a stop per step above. Back is the browser's: every step is its own history entry, and a reload lands where you were with every answer as typed, through `safeStorage`.
 * The Next button is in the page's flow right under the fields, not pinned: a pinned button goes behind a phone's keyboard, and one in the flow can be scrolled to with the field (the effect below does that).
 */
export function PlanPage() {
  const t = useTranslations("plan.ui")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const today = useToday()
  const { destinations, styles } = useShellData()
  const [visitorCity, setVisitorCity] = useVisitorCity()
  const [saved, setSaved] = useState<PlanSaved>(EMPTY_SAVED)
  const [ready, setReady] = useState(false)
  const [errors, setErrors] = useState<PlanErrors>({})
  const [sending, setSending] = useState(false)
  const [sendFailed, setSendFailed] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [sheetWanted, setSheetWanted] = useState(false)
  const slot = useSyncExternalStore(noSubscribe, findSlot, noSlot)
  const keyboard = useKeyboardOpen()
  const card = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLDivElement>(null)
  const barButton = useRef<HTMLButtonElement>(null)
  const { answers, step, tab, prompt, sent } = saved

  // ---- Restore, once, after hydration: the server's HTML is step one with nothing filled in, whatever this visitor has.
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    const stored = readPlan() ?? EMPTY_SAVED
    const query = new URLSearchParams(window.location.search)
    const fromUrl = answersFromUrl(
      query,
      (slug) => destinations.some((place) => place.slug === slug),
      (slug) => styles.some((style) => style.slug === slug),
    )
    const merged: PlanSaved = { ...stored, answers: { ...stored.answers, ...fromUrl, city: stored.answers.city ?? visitorCity } }
    const wanted = stepFromUrl() ?? (Object.keys(fromUrl).length > 0 ? 0 : stored.step)
    const stop = firstInvalid(merged.answers, wanted)
    merged.step = stop ?? wanted
    setSaved(merged)
    setReady(true)
  }, [destinations, styles, visitorCity])

  useEffect(() => {
    if (ready) writePlan(saved)
  }, [saved, ready])

  const update = useCallback((patch: Partial<PlanAnswers>) => {
    setSaved((current) => ({ ...current, answers: { ...current.answers, ...patch } }))
    setErrors((old) => {
      const copy = { ...old }
      for (const key of Object.keys(patch)) delete copy[key as keyof PlanErrors]
      return copy
    })
  }, [])

  // Back to the route's top if the last step scrolled past it: the line drawing to the next stop is the only thing that says you moved on.
  const focusStep = () =>
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      const route = card.current?.previousElementSibling
      if (route && route.getBoundingClientRect().top < 0) route.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
    })

  // ---- Back and Forward are the wizard's, and each step's URL says which it is.
  useEffect(() => {
    const onPop = () => {
      setSaved((current) => ({ ...current, step: stepFromUrl() ?? 0 }))
      focusStep()
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  })

  const show = useCallback((target: number) => {
    setSaved((current) => ({ ...current, step: target }))
    const url = new URL(window.location.href)
    url.search = `?step=${target + 1}`
    window.history.pushState(null, "", url)
    setErrors({})
    setSendFailed(false)
    focusStep()
  }, [])

  const showProblems = useCallback((index: number) => {
    const problems = stepProblems(PLAN_STEPS[index] as (typeof PLAN_STEPS)[number], saved.answers)
    setErrors(problems)
    const first = Object.keys(problems)[0]
    requestAnimationFrame(() => {
      const field = card.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)
      field?.focus({ preventScroll: true })
      field?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
    })
  }, [saved.answers])

  /** A stop on the route: any earlier one straight away; a later one as far as the answers allow, stopping to show what's missing. So no step is out of reach, and none can be skipped into a bad request. */
  const goTo = useCallback(
    (target: number) => {
      if (target === saved.step) return
      if (target < saved.step) return show(target)
      const stop = firstInvalid(saved.answers, target)
      if (stop === null) return show(target)
      if (stop !== saved.step) show(stop)
      requestAnimationFrame(() => showProblems(stop))
    },
    [saved.step, saved.answers, show, showProblems],
  )

  const send = async (via: PlanSent["via"], extra?: { name: string; email: string; phone: string; draftTourSlug: string | null; destinationId: string | null; notes: string; request?: string }) => {
    setSending(true)
    setSendFailed(false)
    try {
      const { leadsApi } = await import("@/lib/api/operations")
      const adults = parseWhole(answers.adults) ?? 1
      const children = parseWhole(answers.children) ?? 0
      const infants = parseWhole(answers.infants) ?? 0
      const days = parseWhole(answers.days)
      const budget = answers.budgetUnsure ? null : parseWhole(answers.budget)
      const basis = answers.budgetBasis === "person" ? adults + children : 1
      const placeSlugs = answers.places
      const placeNames = placeSlugs.map((slug) => destinations.find((place) => place.slug === slug)?.name ?? slug).join(locale === "fa" ? "، " : ", ")
      const name = (extra?.name ?? answers.name).trim()
      const email = toLatinDigits(extra?.email ?? answers.email).trim()
      const phone = normalizePhone(extra?.phone ?? answers.phone)
      const city = cityById(answers.city)
      const firstPlace = placeSlugs[0] ? `dst-${placeSlugs[0]}` : (extra?.destinationId ?? "")
      const { lead, owner } = await leadsApi.create({
        name,
        email,
        phone,
        countryCode: city?.country ?? (locale === "fa" ? "ir" : "us"),
        destinationId: firstPlace,
        valueCents: budget === null ? 0 : Math.round((budget * basis * 100) / RATES[currency]),
        travelers: via === "draft" ? Math.max(1, adults) : adults + children + infants,
        preferredMonth: monthOf(answers.from ?? today),
        request: extra?.request ?? requestSentence(answers, { places: placeNames || t("summary.anywhere"), when: answers.monthLabel ?? (answers.from ? `${answers.from} – ${answers.to}` : t("summary.anytime")), party: t("summary.partyShort", { adults, children, infants }) }),
        brief: {
          destinations: placeSlugs,
          when: answers.when ?? "flexible",
          from: answers.from,
          to: answers.to,
          days,
          adults,
          children,
          infants,
          styles: answers.styles,
          pace: answers.pace,
          budget,
          budgetCurrency: currency,
          stay: answers.stay,
          interests: answers.interests,
          notes: extra?.notes ?? answers.notes,
          contactBy: answers.contactBy,
          city: answers.city,
          locale,
          via,
          draftTourSlug: extra?.draftTourSlug ?? null,
        },
      })
      setSaved((current) => ({ ...current, sent: { leadId: lead.id, name, email, owner, via } }))
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    } catch {
      setSendFailed(true)
    } finally {
      setSending(false)
    }
  }

  const onNext = () => {
    const problems = stepProblems(PLAN_STEPS[step] as (typeof PLAN_STEPS)[number], answers)
    if (Object.keys(problems).length > 0) return showProblems(step)
    if (step === PLAN_STEPS.length - 1) {
      const stop = firstInvalid(answers)
      if (stop !== null) {
        show(stop)
        requestAnimationFrame(() => showProblems(stop))
        return
      }
      void send("wizard")
      return
    }
    show(step + 1)
  }

  // ---- A field and the button after it both stay in sight above a phone's keyboard, once it has finished arriving.
  useEffect(() => {
    if (!keyboard) return
    const viewport = window.visualViewport
    if (!viewport) return
    const settle = () => {
      const field = document.activeElement as HTMLElement | null
      const button = next.current
      if (!field || !button || !card.current?.contains(field)) return
      const top = field.getBoundingClientRect().top
      const bottom = button.getBoundingClientRect().bottom
      const room = viewport.height - 12
      // Both fit: bring the button's bottom up to the keyboard. They don't: the field is what you're typing in.
      const delta = bottom - top < room - 80 ? bottom - room : top - 96
      if (Math.abs(delta) > 2) window.scrollBy({ top: delta, behavior: "auto" })
    }
    const timer = window.setTimeout(settle, 120)
    document.addEventListener("focusin", settle)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("focusin", settle)
    }
  }, [keyboard, step])

  const startOver = () => {
    clearPlan()
    setSaved({ ...EMPTY_SAVED, answers: { ...EMPTY_SAVED.answers, city: visitorCity } })
    const url = new URL(window.location.href)
    url.search = ""
    window.history.replaceState(null, "", url)
    setErrors({})
  }

  if (sent) return <PlanSuccess sent={sent} answers={answers} onAgain={startOver} />

  const stepName = t(`steps.${PLAN_STEPS[step] as "places"}.short`)

  return (
    <div className="plan-page" data-plan="" data-ready={ready ? "" : undefined}>
      <div className="container-marketing">
        <PillTabs
          tabs={[
            {
              id: "steps" as const,
              label: (
                <span className="flex items-center gap-1.5">
                  <Route aria-hidden="true" className="size-4" />
                  {t("tabSteps")}
                </span>
              ),
            },
            {
              id: "ai" as const,
              label: (
                <span className="flex items-center gap-1.5">
                  <Sparkles aria-hidden="true" className="size-4" />
                  {t("tabAi")}
                </span>
              ),
            },
          ]}
          value={tab}
          onChange={(id) => setSaved((current) => ({ ...current, tab: id }))}
          label={t("tabsLabel")}
          idPrefix="plan-tab"
        />
      </div>
      <div id="plan-tab-panel" role="tabpanel" aria-labelledby={`plan-tab-${tab}`}>
        {tab === "ai" ? (
          <div className="container-marketing mt-6">
            <PlanAi prompt={prompt} onPrompt={(value) => setSaved((current) => ({ ...current, prompt: value }))} sending={sending} failed={sendFailed} contact={{ name: answers.name, email: answers.email, phone: answers.phone }} onContact={update} onSend={(extra) => void send("draft", extra)} />
          </div>
        ) : (
          <div className="container-marketing plan-columns mt-6">
            <div className="min-w-0">
              <PlanRoute step={step} answers={answers} onGo={goTo} />
              <div ref={card} className="plan-card" data-step={PLAN_STEPS[step]}>
                <PlanSteps key={step} step={step} answers={answers} errors={errors} update={update} heading={heading} visitorCity={visitorCity} setVisitorCity={setVisitorCity} />
                <div ref={next} className="plan-actions">
                  <button type="button" className={cn("plan-back", step === 0 && "invisible")} disabled={step === 0} onClick={() => goTo(step - 1)} data-plan-back="">
                    {t("back")}
                  </button>
                  <p className="text-xs text-muted-foreground max-sm:hidden" aria-hidden="true">
                    {t("autosaved")}
                  </p>
                  <button type="button" className="plan-next" onClick={onNext} disabled={sending} data-plan-next="">
                    {step === PLAN_STEPS.length - 1 ? t(sending ? "sending" : "send") : t("next")}
                  </button>
                </div>
                {sendFailed ? (
                  <p role="alert" className="mt-3 text-sm text-destructive-text" data-plan-failed="">
                    {t("sendFailed")}
                  </p>
                ) : null}
              </div>
            </div>
            <aside className="plan-side max-lg:hidden" aria-label={t("summary.title")}>
              <PlanSummary answers={answers} step={step} onGo={goTo} />
            </aside>
          </div>
        )}
      </div>
      {slot && tab === "steps" && !keyboard
        ? createPortal(
            <div className="plan-bar lg:hidden" data-plan-bar="">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t("barStep", { number: formatNumber(locale, step + 1), total: formatNumber(locale, PLAN_STEPS.length), name: stepName })}</p>
                <p className="truncate text-xs text-muted-foreground">{t("barHint")}</p>
              </div>
              <button
                ref={barButton}
                type="button"
                className="filter-chip shrink-0"
                data-plan-summary-open=""
                onClick={() => {
                  setSheetWanted(true)
                  setSheet(true)
                }}
              >
                {t("summary.open")}
              </button>
            </div>,
            slot,
          )
        : null}
      {sheetWanted ? <SummarySheet open={sheet} onOpenChange={setSheet} returnFocus={barButton} answers={answers} step={step} onGo={goTo} /> : null}
    </div>
  )
}

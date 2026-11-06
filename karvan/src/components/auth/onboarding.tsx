"use client"

import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { TravelIcon } from "@/components/icons/travel"
import { useFlow } from "@/components/auth/kit"
import { STYLE_ICONS } from "@/components/site/style-icons"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { BUDGET_RANGE, BUDGETS, PACES, savePreferences, type Budget, type Pace } from "@/lib/auth/preferences"
import { updateFlow, type OnboardingDraft } from "@/lib/auth/tokens"
import { CURRENCIES, formatMoney } from "@/lib/currency"
import { formatNumber } from "@/lib/format"
import { LOCALES, localeInfo, type Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import type { DisplayCurrency, TravelStyle } from "@/lib/schemas/common"
import { useVisitorCity } from "@/lib/site/use-visitor-city"
import { VISITOR_CITIES } from "@/lib/site/visitor-cities"
import { useCurrencyStore, useRoleStore } from "@/stores/shell"

const STEPS = 3
const EMPTY: OnboardingDraft = { styles: [], budget: null, pace: null, city: null, currency: null, locale: null }
const stepOf = () => Math.min(STEPS, Math.max(1, Number(new URLSearchParams(window.location.search).get("step")) || 1))

type Style = { slug: TravelStyle; name: string; tours: number }

/**
 * §8.16's onboarding, three steps: what you travel for, budget and pace, where you fly from with your currency and language. The step is
 * in the address (Back and Forward walk it, a reload stays), the choices wait in this tab, and only the last step saves, to the
 * customer's record through the overlay. Every step can be skipped. Then the home shows tours picked by what was chosen.
 */
export function Onboarding({ styles }: { styles: Style[] }) {
  const t = useTranslations("auth.onboarding")
  const locale = useLocale() as Locale
  const router = useRouter()
  const flow = useFlow()
  const currencyNow = useCurrency()
  const setCurrency = useCurrencyStore((state) => state.setCurrency)
  const account = useRoleStore((state) => state.account)
  const [, setVisitorCity] = useVisitorCity()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const draft = flow?.onboarding ?? EMPTY

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address's step, once it can be read
    setStep(stepOf())
    const onPop = () => setStep(stepOf())
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  const change = (patch: Partial<OnboardingDraft>) => updateFlow((current) => ({ ...current, onboarding: { ...(current.onboarding ?? EMPTY), ...patch } }))
  const go = (to: number) => {
    const url = new URL(window.location.href)
    url.searchParams.set("step", String(to))
    window.history.pushState(window.history.state, "", url)
    setStep(to)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }

  const finish = async () => {
    if (saving) return
    setSaving(true)
    const chosenLocale = (draft.locale as Locale | null) ?? locale
    if (account) {
      await savePreferences(account, {
        styles: draft.styles as TravelStyle[],
        budget: (draft.budget as Budget | null) ?? undefined,
        pace: (draft.pace as Pace | null) ?? undefined,
        homeCity: draft.city ?? undefined,
        currency: (draft.currency as DisplayCurrency | null) ?? undefined,
        locale: draft.locale ? chosenLocale : undefined,
      })
    }
    if (draft.currency) setCurrency(draft.currency as DisplayCurrency)
    if (draft.city) setVisitorCity(draft.city)
    updateFlow((current) => ({ ...current, onboarding: undefined }))
    toast.success(t("saved"))
    router.replace("/", { locale: chosenLocale })
  }

  const skipAll = () => {
    updateFlow((current) => ({ ...current, onboarding: undefined }))
    toast(t("skipped"))
    router.replace("/")
  }

  const money = (cents: number) => formatMoney(locale, cents, { currency: (draft.currency as DisplayCurrency | null) ?? currencyNow, compact: true })
  const budgetLabel = (id: Budget) => {
    const [from, to] = BUDGET_RANGE[id]
    if (from === 0) return t("budget.under", { amount: money(to) })
    if (to === Infinity) return t("budget.over", { amount: money(from) })
    return t("budget.between", { from: money(from), to: money(to) })
  }

  return (
    <div className="flex flex-col" data-onboarding={step}>
      <div className="onboard-steps" role="progressbar" aria-label={t("progress")} aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step} aria-valuetext={t("stepOf", { step: formatNumber(locale, step), count: formatNumber(locale, STEPS) })}>
        {[1, 2, 3].map((index) => (
          <span key={index} data-done={index <= step ? "" : undefined} />
        ))}
      </div>
      <p className="text-xs font-semibold tracking-wide text-accent-text uppercase">{t("stepOf", { step: formatNumber(locale, step), count: formatNumber(locale, STEPS) })}</p>
      <div key={step} className="onboard-step mt-2" data-onboarding-step={step}>
        <h1 ref={heading} tabIndex={-1} className="type-h2 outline-none" data-auth-title="">
          {t(`steps.${step as 1}.title`)}
        </h1>
        <p className="type-body-md mt-2 mb-6 text-muted-foreground">{t(`steps.${step as 1}.lead`)}</p>

        {step === 1 ? (
          <div className="onboard-options" role="group" aria-label={t("steps.1.title")}>
            {styles.map((style) => {
              const on = draft.styles.includes(style.slug)
              return (
                <button key={style.slug} type="button" aria-pressed={on} className="onboard-option" data-interest={style.slug} onClick={() => change({ styles: on ? draft.styles.filter((item) => item !== style.slug) : [...draft.styles, style.slug] })}>
                  <TravelIcon name={STYLE_ICONS[style.slug]} aria-hidden="true" className="size-5 shrink-0" />
                  <span className="min-w-0">
                    {style.name}
                    <small>{t("tours", { count: style.tours, shown: formatNumber(locale, style.tours) })}</small>
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-6">
            <fieldset>
              <legend className="checkout-label">{t("budget.label")}</legend>
              <div role="radiogroup" aria-label={t("budget.label")} className="onboard-options">
                {BUDGETS.map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={draft.budget === id} className="onboard-option" data-budget={id} onClick={() => change({ budget: id })}>
                    <span dir="auto">{budgetLabel(id)}</span>
                  </button>
                ))}
              </div>
              <p className="checkout-hint">{t("budget.hint")}</p>
            </fieldset>
            <fieldset>
              <legend className="checkout-label">{t("pace.label")}</legend>
              <div role="radiogroup" aria-label={t("pace.label")} className="onboard-options onboard-wide">
                {PACES.map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={draft.pace === id} className="onboard-option" data-pace={id} onClick={() => change({ pace: id })}>
                    <span>
                      {t(`pace.${id}.name`)}
                      <small>{t(`pace.${id}.body`)}</small>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-6">
            <div>
              <p className="checkout-label" id="onboard-city-label">
                {t("city.label")}
              </p>
              <MiniSelect
                value={draft.city}
                options={VISITOR_CITIES.map((city) => ({ id: city.id, label: `${city[locale]} (${city.airport})` }))}
                onChange={(city) => change({ city })}
                label={t("city.label")}
                placeholder={t("city.placeholder")}
                align="start"
                className="w-full"
              />
              <p className="checkout-hint">{t("city.hint")}</p>
            </div>
            <fieldset>
              <legend className="checkout-label">{t("currency")}</legend>
              <div role="radiogroup" aria-label={t("currency")} className="onboard-options">
                {CURRENCIES.map((code) => (
                  <button key={code} type="button" role="radio" aria-checked={(draft.currency ?? currencyNow) === code} className="onboard-option" data-currency={code} onClick={() => change({ currency: code })}>
                    <span>
                      <span dir="ltr">{code}</span>
                      <small>{t(`currencies.${code}`)}</small>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="checkout-label">{t("language")}</legend>
              <div role="radiogroup" aria-label={t("language")} className="onboard-options">
                {LOCALES.map((code) => (
                  <button key={code} type="button" role="radio" aria-checked={(draft.locale ?? locale) === code} className="onboard-option" data-language={code} onClick={() => change({ locale: code })} lang={localeInfo(code).htmlLang}>
                    {localeInfo(code).label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {step > 1 ? (
          <Button type="button" variant="outline" className="h-11" onClick={() => go(step - 1)} data-onboarding-back="">
            {t("back")}
          </Button>
        ) : null}
        <Button type="button" className="h-11 flex-1" loading={saving} onClick={() => (step < STEPS ? go(step + 1) : void finish())} data-onboarding-next="">
          {step < STEPS ? t("next") : t("finish")}
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap justify-between gap-2">
        <button type="button" className="min-h-11 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => (step < STEPS ? go(step + 1) : void finish())} data-onboarding-skip-step="">
          {t("skipStep")}
        </button>
        <button type="button" className="min-h-11 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={skipAll} data-onboarding-skip="">
          {t("skipAll")}
        </button>
      </div>
    </div>
  )
}

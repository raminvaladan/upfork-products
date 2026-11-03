"use client"

import { Minus, Plus, Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useId, useMemo, useState, type ReactNode, type RefObject } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { PillTabs } from "@/components/site/pill-tabs"
import { useShellData } from "@/components/site/shell-context"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToday } from "@/lib/clock-react"
import { normalizeName, parseWhole } from "@/lib/digits"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { RegionId } from "@/lib/schemas/common"
import { monthsAhead } from "@/lib/site/months-ahead"
import { NOTES_MAX, PLAN_CONTACT, PLAN_INTERESTS, PLAN_PACES, PLAN_STAYS, PLAN_STEPS, type PlanAnswers, type PlanErrors } from "@/lib/site/plan-trip"
import { cityOptions } from "@/lib/site/visitor-cities"
import { cn } from "@/lib/utils"

const PlanCalendar = dynamic(() => import("./plan-calendar").then((module) => module.PlanCalendar), { ssr: false, loading: () => <Skeleton className="mx-auto h-80 w-full max-w-sm rounded-card" /> })

function FieldError({ id, code }: { id: string; code?: string }) {
  const t = useTranslations("plan.ui.errors")
  if (!code) return null
  return (
    <p id={id} className="mt-1.5 text-sm text-destructive-text" data-field-error="">
      {t(code as "places")}
    </p>
  )
}

/** One choice of several, as a real radio: arrow keys, a name for a screen reader, and a checked state for free. */
function Options<Id extends string>({ name, legend, value, options, onChange, error, field }: { name: string; legend: string; value: Id | null; options: { id: Id; label: string; detail?: string }[]; onChange: (id: Id) => void; error?: string; field: string }) {
  const errorId = useId()
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="sr-only">{legend}</legend>
      <div className="plan-options">
        {options.map((option, index) => (
          <label key={option.id} className="plan-option" data-checked={value === option.id ? "" : undefined} data-invalid={error ? "" : undefined}>
            <input type="radio" name={name} checked={value === option.id} onChange={() => onChange(option.id)} className="plan-radio" data-field={index === 0 ? field : undefined} />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{option.label}</span>
              {option.detail ? <span className="block text-xs text-muted-foreground">{option.detail}</span> : null}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={errorId} code={error} />
    </fieldset>
  )
}

function Chips({ label, values, options, onToggle, error, field }: { label: string; values: readonly string[]; options: { id: string; label: string }[]; onToggle: (id: string) => void; error?: string; field?: string }) {
  const errorId = useId()
  return (
    <div>
      <div role="group" aria-label={label} aria-describedby={error ? errorId : undefined} className="flex flex-wrap gap-2">
        {options.map((option, index) => (
          <button key={option.id} type="button" aria-pressed={values.includes(option.id)} onClick={() => onToggle(option.id)} className="filter-chip" data-field={index === 0 ? field : undefined}>
            {option.label}
          </button>
        ))}
      </div>
      <FieldError id={errorId} code={error} />
    </div>
  )
}

/** A count: plus and minus for a thumb, and a field that takes what's typed, ۲ included, and reads it through `parseWhole`. */
function Count({ label, detail, value, min, onChange, error, field }: { label: string; detail: string; value: string; min: number; onChange: (next: string) => void; error?: string; field: string }) {
  const t = useTranslations("plan.ui.count")
  const locale = useLocale() as Locale
  const id = useId()
  const parsed = parseWhole(value)
  const shown = value
  const step = (by: number) => onChange(String(Math.max(min, (parsed ?? min) + by)))
  return (
    <div className="plan-count">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" className="stepper-button" aria-label={t("less", { what: label })} disabled={(parsed ?? min) <= min} onClick={() => step(-1)}>
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <Input id={id} value={shown} inputMode="numeric" onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className="h-11 w-16 text-center" data-field={field} autoComplete="off" />
        <button type="button" className="stepper-button" aria-label={t("more", { what: label })} onClick={() => step(1)}>
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="w-full">
        <FieldError id={`${id}-error`} code={error} />
      </div>
      <span className="sr-only" aria-live="polite">
        {parsed === null ? "" : formatNumber(locale, parsed)}
      </span>
    </div>
  )
}

function TextField({ label, error, field, hint, children }: { label: string; error?: string; field: string; hint?: string; children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string; "data-field": string }) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined, "data-field": field })}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-error`} code={error} />
    </div>
  )
}

export function PlanSteps({
  step,
  answers,
  errors,
  update,
  heading,
  visitorCity,
  setVisitorCity,
}: {
  step: number
  answers: PlanAnswers
  errors: PlanErrors
  update: (patch: Partial<PlanAnswers>) => void
  heading: RefObject<HTMLHeadingElement | null>
  visitorCity: string | null
  setVisitorCity: (id: string) => void
}) {
  const t = useTranslations("plan.ui")
  const locale = useLocale() as Locale
  const today = useToday()
  const money = useMoney()
  const currency = useCurrency()
  const { destinations, regions, styles } = useShellData()
  const id = PLAN_STEPS[step] as (typeof PLAN_STEPS)[number]
  const [region, setRegion] = useState<RegionId>((regions[0] as { id: RegionId }).id)
  const [query, setQuery] = useState("")
  const months = useMemo(() => monthsAhead(locale, today, 12), [locale, today])
  const toggle = (list: readonly string[], value: string) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value])
  const needle = normalizeName(query)
  const places = needle ? destinations.filter((place) => normalizeName(`${place.name} ${place.country} ${place.slug}`).includes(needle)) : destinations.filter((place) => place.region === region)
  const chosenFrom = answers.places.flatMap((slug) => destinations.find((place) => place.slug === slug)?.from ?? [])
  const cheapest = chosenFrom.length > 0 ? Math.min(...chosenFrom) : null

  return (
    <div className="plan-step" data-plan-step={id}>
      <p className="type-overline text-primary-text">{t("stepOf", { number: formatNumber(locale, step + 1), total: formatNumber(locale, PLAN_STEPS.length) })}</p>
      <h2 ref={heading} tabIndex={-1} className="type-h2 mt-1 outline-none" data-plan-heading="">
        {t(`steps.${id}.title`)}
      </h2>
      <p className="type-body-sm mt-1 text-muted-foreground">{t(`steps.${id}.lead`)}</p>
      <div className="mt-5 flex flex-col gap-5">
        {id === "places" ? (
          <>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("placesSearch")} placeholder={t("placesPlaceholder")} className="h-11 ps-9" type="search" />
            </div>
            {needle ? null : <PillTabs tabs={regions.map((item) => ({ id: item.id, label: item.name }))} value={region} onChange={setRegion} label={t("placesRegions")} idPrefix="plan-region" className="w-full max-w-full" />}
            <div id="plan-region-panel" role={needle ? undefined : "tabpanel"} aria-labelledby={needle ? undefined : `plan-region-${region}`}>
              {places.length > 0 ? (
                <ul className="plan-places">
                  {places.map((place, index) => (
                    <li key={place.slug}>
                      <button type="button" aria-pressed={answers.places.includes(place.slug)} onClick={() => update({ places: toggle(answers.places, place.slug), unsure: false })} className="plan-place" data-place={place.slug} data-field={index === 0 ? "places" : undefined}>
                        <KarvanImage id={`dest-${place.slug}-cover`} alt="" sizes="64px" ratio="1 / 1" className="size-12 shrink-0 rounded-control" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{place.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{place.country}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-card bg-muted p-4 text-sm">{t("placesNone")}</p>
              )}
            </div>
            <label className="plan-option" data-checked={answers.unsure ? "" : undefined}>
              <input type="checkbox" checked={answers.unsure} onChange={(event) => update({ unsure: event.target.checked, places: event.target.checked ? [] : answers.places })} className="plan-radio" data-unsure="" />
              <span className="text-sm font-medium">{t("placesUnsure")}</span>
            </label>
            <FieldError id="plan-places-error" code={errors.places} />
          </>
        ) : null}

        {id === "when" ? (
          <>
            <Options
              name="plan-when"
              field="when"
              legend={t("steps.when.title")}
              value={answers.when}
              error={errors.when}
              onChange={(when) => update({ when, from: when === "exact" ? answers.from : null, to: when === "exact" ? answers.to : null, monthLabel: when === "month" ? answers.monthLabel : null })}
              options={[
                { id: "exact", label: t("whenExact"), detail: t("whenExactDetail") },
                { id: "month", label: t("whenMonth"), detail: t("whenMonthDetail") },
                { id: "flexible", label: t("whenFlexible"), detail: t("whenFlexibleDetail") },
              ]}
            />
            {answers.when === "exact" ? (
              <div data-plan-calendar="">
                <PlanCalendar from={answers.from} to={answers.to} onChange={(from, to) => update({ from, to })} />
                <button type="button" className="sr-only" data-field="from" tabIndex={-1} aria-hidden="true" />
                <FieldError id="plan-from-error" code={errors.from} />
              </div>
            ) : null}
            {answers.when === "month" ? (
              <div>
                <div role="group" aria-label={t("whenMonth")} className="flex flex-wrap gap-2">
                  {months.map((month, index) => (
                    <button key={month.label} type="button" aria-pressed={answers.monthLabel === month.label} onClick={() => update({ monthLabel: month.label, from: month.from, to: month.to })} className="filter-chip" data-field={index === 0 ? "monthLabel" : undefined} data-month-chip={month.from}>
                      {month.label}
                    </button>
                  ))}
                </div>
                <FieldError id="plan-month-error" code={errors.monthLabel} />
              </div>
            ) : null}
            <TextField label={t("daysLabel")} field="days" error={errors.days} hint={t("daysHint")}>
              {(props) => <Input {...props} value={answers.days} onChange={(event) => update({ days: event.target.value })} inputMode="numeric" placeholder={t("daysPlaceholder")} className="h-11 max-w-40" autoComplete="off" />}
            </TextField>
          </>
        ) : null}

        {id === "party" ? (
          <div className="flex flex-col divide-y divide-border">
            <Count label={t("adults")} detail={t("adultsDetail")} value={answers.adults} min={1} field="adults" error={errors.adults} onChange={(adults) => update({ adults })} />
            <Count label={t("children")} detail={t("childrenDetail")} value={answers.children} min={0} field="children" error={errors.children} onChange={(children) => update({ children })} />
            <Count label={t("infants")} detail={t("infantsDetail")} value={answers.infants} min={0} field="infants" error={errors.infants} onChange={(infants) => update({ infants })} />
          </div>
        ) : null}

        {id === "style" ? (
          <>
            <div>
              <p className="mb-2 text-sm font-medium">{t("styleLabel")}</p>
              <Chips label={t("styleLabel")} values={answers.styles} options={styles.map((style) => ({ id: style.slug, label: style.name }))} onToggle={(value) => update({ styles: toggle(answers.styles, value) })} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{t("paceLabel")}</p>
              <Options name="plan-pace" field="pace" legend={t("paceLabel")} value={answers.pace} onChange={(pace) => update({ pace })} options={PLAN_PACES.map((pace) => ({ id: pace, label: t(`paces.${pace}.name`), detail: t(`paces.${pace}.detail`) }))} />
            </div>
          </>
        ) : null}

        {id === "budget" ? (
          <>
            {answers.budgetUnsure ? null : (
              <TextField label={t("budgetLabel", { currency: t(`currencies.${currency}`) })} field="budget" error={errors.budget} hint={cheapest !== null ? t("budgetHint", { price: money(cheapest) }) : t("budgetHintAny")}>
                {(props) => <Input {...props} value={answers.budget} onChange={(event) => update({ budget: event.target.value })} inputMode="numeric" placeholder={t("budgetPlaceholder")} className="h-11 max-w-64" autoComplete="off" />}
              </TextField>
            )}
            {answers.budgetUnsure ? null : <Options name="plan-basis" field="budgetBasis" legend={t("budgetBasis")} value={answers.budgetBasis} onChange={(budgetBasis) => update({ budgetBasis })} options={[{ id: "person", label: t("budgetPerson") }, { id: "total", label: t("budgetTotal") }]} />}
            <label className="plan-option" data-checked={answers.budgetUnsure ? "" : undefined}>
              <input type="checkbox" checked={answers.budgetUnsure} onChange={(event) => update({ budgetUnsure: event.target.checked })} className="plan-radio" data-budget-unsure="" />
              <span className="text-sm font-medium">{t("budgetUnsure")}</span>
            </label>
          </>
        ) : null}

        {id === "stay" ? <Options name="plan-stay" field="stay" legend={t("steps.stay.title")} value={answers.stay} error={errors.stay} onChange={(stay) => update({ stay })} options={PLAN_STAYS.map((stay) => ({ id: stay, label: t(`stays.${stay}.name`), detail: t(`stays.${stay}.detail`) }))} /> : null}

        {id === "interests" ? (
          <>
            <Chips label={t("steps.interests.title")} values={answers.interests} options={PLAN_INTERESTS.map((item) => ({ id: item, label: t(`interests.${item}`) }))} onToggle={(value) => update({ interests: toggle(answers.interests, value) })} />
            <TextField label={t("notesLabel")} field="notes" error={errors.notes} hint={t("notesHint", { left: formatNumber(locale, Math.max(0, NOTES_MAX - answers.notes.length)) })}>
              {(props) => <Textarea {...props} value={answers.notes} onChange={(event) => update({ notes: event.target.value })} rows={4} placeholder={t("notesPlaceholder")} />}
            </TextField>
          </>
        ) : null}

        {id === "contact" ? (
          <>
            <TextField label={t("nameLabel")} field="name" error={errors.name}>
              {(props) => <Input {...props} value={answers.name} onChange={(event) => update({ name: event.target.value })} autoComplete="name" placeholder={t("namePlaceholder")} className="h-11" />}
            </TextField>
            <TextField label={t("emailLabel")} field="email" error={errors.email}>
              {(props) => <Input {...props} value={answers.email} onChange={(event) => update({ email: event.target.value })} type="email" inputMode="email" autoComplete="email" dir="ltr" placeholder={t("emailPlaceholder")} className="h-11 text-start" />}
            </TextField>
            <TextField label={t("phoneLabel")} field="phone" error={errors.phone} hint={t("phoneHint")}>
              {(props) => <Input {...props} value={answers.phone} onChange={(event) => update({ phone: event.target.value })} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder={t("phonePlaceholder")} className="h-11 text-start" />}
            </TextField>
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-medium">{t("cityLabel")}</p>
              <MiniSelect
                value={answers.city ?? visitorCity}
                options={cityOptions(locale)}
                onChange={(city) => {
                  update({ city })
                  setVisitorCity(city)
                }}
                label={t("cityLabel")}
                placeholder={t("cityPlaceholder")}
                align="start"
                className="max-w-72"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{t("contactBy")}</p>
              <div role="group" aria-label={t("contactBy")} className="flex flex-wrap gap-2">
                {PLAN_CONTACT.map((way) => (
                  <button key={way} type="button" aria-pressed={answers.contactBy === way} onClick={() => update({ contactBy: way })} className="filter-chip">
                    {t(`contactWays.${way}`)}
                  </button>
                ))}
              </div>
            </div>
            <p className={cn("text-xs text-muted-foreground")}>{t("privacy")}</p>
          </>
        ) : null}
      </div>
    </div>
  )
}

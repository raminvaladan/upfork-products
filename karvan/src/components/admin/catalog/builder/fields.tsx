"use client"

import { AlertCircle, Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { Controller, useFormState, type FieldErrors, type FieldPath, type UseFormReturn } from "react-hook-form"

import { FieldLabel } from "@/components/site/checkout/fields"
import { Stepper } from "@/components/site/tours/stepper"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import type { BuilderValues } from "./values"

export type Form = UseFormReturn<BuilderValues>
export type Problem = { code: string; values?: Record<string, number> }

/** The resolver writes "code|{json}" (values.ts' problems); this reads it back. */
export function problemAt(errors: FieldErrors, path: string): Problem | undefined {
  const node = path.split(".").reduce<unknown>((at, key) => (at && typeof at === "object" ? (at as Record<string, unknown>)[key] : undefined), errors) as { message?: string } | undefined
  if (!node?.message) return undefined
  const [code, json] = node.message.split("|")
  return { code: code ?? "invalid", values: json ? (JSON.parse(json) as Record<string, number>) : undefined }
}

export function ErrorLine({ id, problem }: { id: string; problem: Problem | undefined }) {
  const t = useTranslations("adminBuilder.errors")
  const locale = useLocale() as Locale
  if (!problem) return null
  const values = Object.fromEntries(Object.entries(problem.values ?? {}).map(([key, value]) => [key, formatNumber(locale, value)]))
  return (
    <p id={id} className="checkout-error" data-field-error={problem.code}>
      <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <span>{t(problem.code as "required", values)}</span>
    </p>
  )
}

/** One field's problem, re-read when the form's errors change. */
export function useProblem(form: Form, path: string) {
  const { errors } = useFormState({ control: form.control, name: path as FieldPath<BuilderValues> })
  return problemAt(errors, path)
}

const fieldId = (path: string) => `tb-${path.replaceAll(".", "-")}`

/** A counter under a field: Persian digits in Persian, and a warning colour past the limit (meta titles and descriptions). */
export function Counter({ length, max, min }: { length: number; max: number; min?: number }) {
  const t = useTranslations("adminBuilder.seo")
  const locale = useLocale() as Locale
  const over = length > max
  const under = min !== undefined && length > 0 && length < min
  return (
    <span className={cn("tb-counter", (over || under) && "is-off")} data-counter={length} aria-live="polite">
      {t("counter", { count: formatNumber(locale, length), max: formatNumber(locale, max) })}
    </span>
  )
}

/**
 * A text in both languages, side by side: English left to right, Persian right to left, each with its own label and problem. The reader's
 * language comes first in reading order.
 */
export function PairField({ form, name, label, hint, multiline, rows = 3, placeholder, counter, optional }: { form: Form; name: string; label: string; hint?: ReactNode; multiline?: boolean; rows?: number; placeholder?: { en: string; fa: string }; counter?: { max: number; min?: number }; optional?: string }) {
  const t = useTranslations("adminBuilder")
  const locale = useLocale() as Locale
  const order: ("en" | "fa")[] = locale === "fa" ? ["fa", "en"] : ["en", "fa"]
  return (
    <fieldset className="tb-pair" data-pair={name}>
      <legend className="checkout-label">
        {label}
        {optional ? <span className="ms-1 font-normal text-muted-foreground">{optional}</span> : null}
      </legend>
      <div className="tb-pair-grid">
        {order.map((lang) => (
          <PairPart key={lang} form={form} path={`${name}.${lang}`} lang={lang} label={t(`lang.${lang}`)} multiline={multiline} rows={rows} placeholder={placeholder?.[lang]} counter={counter} />
        ))}
      </div>
      {hint ? <p className="checkout-hint">{hint}</p> : null}
    </fieldset>
  )
}

function PairPart({ form, path, lang, label, multiline, rows, placeholder, counter }: { form: Form; path: string; lang: "en" | "fa"; label: string; multiline?: boolean; rows: number; placeholder?: string; counter?: { max: number; min?: number } }) {
  const id = fieldId(path)
  const problem = useProblem(form, path)
  return (
    <Controller
      control={form.control}
      name={path as FieldPath<BuilderValues>}
      render={({ field }) => {
        const value = (field.value as string | undefined) ?? ""
        const shared = {
          id,
          value,
          name: field.name,
          onBlur: field.onBlur,
          dir: lang === "fa" ? "rtl" : "ltr",
          lang,
          placeholder,
          "aria-invalid": problem ? true : undefined,
          "aria-describedby": problem ? `${id}-error` : undefined,
        } as const
        return (
          <div className="min-w-0" data-lang-part={lang}>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={id} className="tb-lang-label">
                {label}
              </label>
              {counter ? <Counter length={value.trim().length} max={counter.max} min={counter.min} /> : null}
            </div>
            {multiline ? <Textarea {...shared} rows={rows} onChange={(event) => field.onChange(event.target.value)} /> : <Input {...shared} onChange={(event) => field.onChange(event.target.value)} />}
            <ErrorLine id={`${id}-error`} problem={problem} />
          </div>
        )
      }}
    />
  )
}

/** One text field (a slug, an amount, a share), with its problem. */
export function TextBox({ form, name, label, hint, ltr, inputMode, placeholder, suffix, className, onValue }: { form: Form; name: string; label: string; hint?: ReactNode; ltr?: boolean; inputMode?: "decimal" | "numeric" | "text" | "url"; placeholder?: string; suffix?: string; className?: string; onValue?: (value: string) => void }) {
  const id = fieldId(name)
  const problem = useProblem(form, name)
  return (
    <Controller
      control={form.control}
      name={name as FieldPath<BuilderValues>}
      render={({ field }) => (
        <div className={cn("min-w-0", className)}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {/* The box takes the input's direction: in Persian an LTR number kept its room at its own end while the suffix sat at the page's end, "60" over "USD". */}
          <div className={cn("tb-input-wrap", suffix && "has-suffix")} dir={ltr ? "ltr" : undefined}>
            <Input
              id={id}
              name={field.name}
              value={(field.value as string | undefined) ?? ""}
              onChange={(event) => {
                field.onChange(event.target.value)
                onValue?.(event.target.value)
              }}
              onBlur={field.onBlur}
              dir={ltr ? "ltr" : "auto"}
              inputMode={inputMode}
              placeholder={placeholder}
              aria-invalid={problem ? true : undefined}
              aria-describedby={[problem ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined}
              className={cn(ltr && "checkout-ltr")}
            />
            {suffix ? (
              <span className="tb-suffix" aria-hidden="true">
                {suffix}
              </span>
            ) : null}
          </div>
          {hint ? (
            <p id={`${id}-hint`} className="checkout-hint">
              {hint}
            </p>
          ) : null}
          <ErrorLine id={`${id}-error`} problem={problem} />
        </div>
      )}
    />
  )
}

/** Choices as chips that toggle (styles, languages, months, weekdays): a group of checkboxes, never a native select. */
export function ChipGroup<V extends string | number>({ form, name, label, options, max, hint, single }: { form: Form; name: string; label: string; options: readonly { value: V; label: string }[]; max?: number; hint?: ReactNode; single?: boolean }) {
  const id = fieldId(name)
  const problem = useProblem(form, name)
  return (
    <Controller
      control={form.control}
      name={name as FieldPath<BuilderValues>}
      render={({ field }) => {
        const chosen = (single ? [field.value] : ((field.value as V[] | undefined) ?? [])) as V[]
        return (
          <fieldset className="min-w-0" aria-describedby={problem ? `${id}-error` : undefined} data-chips={name}>
            <legend className="checkout-label">{label}</legend>
            <div className="tb-chips">
              {options.map((option) => {
                const on = chosen.includes(option.value)
                const full = !single && max !== undefined && !on && chosen.length >= max
                return (
                  <label key={String(option.value)} className={cn("tb-chip", on && "is-on", full && "is-full")} data-chip={String(option.value)}>
                    <input
                      type={single ? "radio" : "checkbox"}
                      name={id}
                      className="sr-only"
                      checked={on}
                      disabled={full}
                      onChange={() => {
                        if (single) field.onChange(option.value)
                        else field.onChange(on ? chosen.filter((item) => item !== option.value) : [...chosen, option.value])
                        field.onBlur()
                      }}
                    />
                    {on ? <Check aria-hidden="true" className="size-3.5" /> : null}
                    {option.label}
                  </label>
                )
              })}
            </div>
            {hint ? <p className="checkout-hint">{hint}</p> : null}
            <ErrorLine id={`${id}-error`} problem={problem} />
          </fieldset>
        )
      }}
    />
  )
}

/** A count with − and + (the site's stepper), for the group sizes and the age. */
export function CountField({ form, name, label, hint, min, max }: { form: Form; name: string; label: string; hint?: string; min: number; max: number }) {
  const t = useTranslations("adminBuilder")
  const problem = useProblem(form, name)
  return (
    <Controller
      control={form.control}
      name={name as FieldPath<BuilderValues>}
      render={({ field }) => (
        <div className="tb-count">
          <Stepper label={label} hint={hint} value={Number(field.value)} min={min} max={max} onChange={(value) => field.onChange(value)} name={name} lessLabel={t("less", { label })} moreLabel={t("more", { label })} />
          <ErrorLine id={`${fieldId(name)}-error`} problem={problem} />
        </div>
      )}
    />
  )
}

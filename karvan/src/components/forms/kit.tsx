"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { Controller, useForm, type Control, type DefaultValues, type FieldErrors, type FieldPath, type FieldValues, type UseFormReturn } from "react-hook-form"
import type { ReactNode } from "react"
import type * as z from "zod/mini"

import { CountryPicker } from "@/components/site/checkout/country-picker"
import { DateField } from "@/components/site/checkout/date-field"
import { FieldError, FieldLabel, TextField } from "@/components/site/checkout/fields"
import { PhoneField } from "@/components/site/checkout/phone-field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { ISODate } from "@/lib/clock"
import type { FieldProblem } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

/**
 * The console's form kit (P7a), on react-hook-form and zod/mini (the browser's zod, DECISIONS P5b.16). The fields are the site's own, not
 * copies: the checkout's TextField, PhoneField, CountryPicker and DateField (both calendars), with their problems worded under
 * `admin.form.errors`. A schema's messages are codes there ("required", "email", "min:3"). A check across fields goes beside the schema,
 * not in an object-level refine, which zod skips while any field fails (LESSONS P5b.5).
 */

export function useKitForm<T extends FieldValues>(schema: z.ZodMiniType<T>, defaultValues: DefaultValues<T>): UseFormReturn<T> {
  return useForm<T>({ resolver: zodResolver(schema as never) as never, defaultValues, mode: "onTouched" })
}

/** "min:3" becomes { code: "min", values: { count: 3 } }; anything else is its code. */
export function problemOf(errors: FieldErrors, name: string): FieldProblem | undefined {
  const error = name.split(".").reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), errors) as { message?: string } | undefined
  const message = error?.message
  if (!message) return undefined
  const [code, count] = message.split(":")
  return count ? { code: code ?? "invalid", values: { count: Number(count) } } : { code: code ?? "invalid" }
}

type FieldProps<T extends FieldValues> = { form: UseFormReturn<T>; name: FieldPath<T>; label: string; hint?: ReactNode; optional?: string; className?: string }

export function KitText<T extends FieldValues>({ form, name, label, hint, optional, className, ltr, placeholder, type, inputMode, autoComplete }: FieldProps<T> & { ltr?: boolean; placeholder?: string; type?: string; inputMode?: "text" | "email" | "tel" | "numeric" | "decimal" | "url"; autoComplete?: string }) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <TextField
          id={`kit-${name}`}
          label={label}
          value={(field.value as string | undefined) ?? ""}
          onValue={field.onChange}
          onBlur={field.onBlur}
          name={field.name}
          problem={problemOf(form.formState.errors, name)}
          hint={hint}
          optional={optional}
          ltr={ltr}
          dir={ltr ? "ltr" : "auto"}
          placeholder={placeholder}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          className={className}
          errorScope="admin.form.errors"
        />
      )}
    />
  )
}

/** A longer answer: an address or a note reads in its own direction (`dir="auto"`, P5a.19). */
export function KitTextarea<T extends FieldValues>({ form, name, label, hint, optional, className, placeholder, rows = 4 }: FieldProps<T> & { placeholder?: string; rows?: number }) {
  const id = `kit-${name}`
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => {
        const problem = problemOf(form.formState.errors, name)
        return (
          <div className={cn("min-w-0", className)}>
            <FieldLabel htmlFor={id} optional={optional}>
              {label}
            </FieldLabel>
            <Textarea id={id} dir="auto" rows={rows} value={(field.value as string | undefined) ?? ""} onChange={(event) => field.onChange(event.target.value)} onBlur={field.onBlur} name={field.name} placeholder={placeholder} aria-invalid={problem ? true : undefined} aria-describedby={[problem ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined} />
            {hint ? (
              <p id={`${id}-hint`} className="checkout-hint">
                {hint}
              </p>
            ) : null}
            <FieldError id={`${id}-error`} problem={problem} scope="admin.form.errors" />
          </div>
        )
      }}
    />
  )
}

export function KitPhone<T extends FieldValues>({ form, name, country, label, countryLabel, placeholder }: { form: UseFormReturn<T>; name: FieldPath<T>; country: FieldPath<T>; label: string; countryLabel: string; placeholder: string }) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <Controller
          control={form.control as Control<T>}
          name={country}
          render={({ field: countryField }) => (
            <PhoneField
              id={`kit-${name}`}
              label={label}
              countryLabel={countryLabel}
              value={(field.value as string | undefined) ?? ""}
              country={(countryField.value as string | undefined) ?? "tr"}
              onValue={field.onChange}
              onCountry={countryField.onChange}
              problem={problemOf(form.formState.errors, name)}
              placeholder={placeholder}
              errorScope="admin.form.errors"
            />
          )}
        />
      )}
    />
  )
}

export function KitCountry<T extends FieldValues>({ form, name, label, placeholder, optional }: FieldProps<T> & { placeholder: string }) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => <CountryPicker id={`kit-${name}`} label={label} value={(field.value as string | null | undefined) ?? null} onValue={field.onChange} placeholder={placeholder} problem={problemOf(form.formState.errors, name)} optional={optional} errorScope="admin.form.errors" />}
    />
  )
}

/** A day on the reader's calendar, Gregorian or Jalali, through the checkout's DateField (days as ISO strings, never toISOString: L-VHAN). */
export function KitDate<T extends FieldValues>({ form, name, label, placeholder, from, to, optional, defaultDay }: FieldProps<T> & { placeholder: string; from: ISODate; to: ISODate; defaultDay?: ISODate }) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => <DateField id={`kit-${name}`} label={label} value={(field.value as ISODate | null | undefined) ?? null} onValue={field.onChange} placeholder={placeholder} from={from} to={to} defaultDay={defaultDay ?? from} problem={problemOf(form.formState.errors, name)} optional={optional} errorScope="admin.form.errors" />}
    />
  )
}

/** A themed list, never a native <select> (BUILD-RULES). */
export function KitSelect<T extends FieldValues>({ form, name, label, options, placeholder, className }: FieldProps<T> & { options: readonly { value: string; label: string }[]; placeholder: string }) {
  const id = `kit-${name}`
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => {
        const problem = problemOf(form.formState.errors, name)
        return (
          <div className={cn("min-w-0", className)}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Select value={(field.value as string | undefined) ?? null} onValueChange={(value) => field.onChange(value)} items={Object.fromEntries(options.map((option) => [option.value, option.label]))}>
              <SelectTrigger id={id} className="w-full" aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} onBlur={field.onBlur}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError id={`${id}-error`} problem={problem} scope="admin.form.errors" />
          </div>
        )
      }}
    />
  )
}

export function KitSwitch<T extends FieldValues>({ form, name, label, hint }: FieldProps<T>) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <label className="kit-switch">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{label}</span>
            {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
          </span>
          <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
        </label>
      )}
    />
  )
}

/** The form's own alert: what to fix, in one sentence, and focus on the first field that needs it. */
export function FormAlert({ count }: { count: number }) {
  const t = useTranslations("admin.form")
  if (count === 0) return null
  return (
    <p role="alert" className="kit-alert" data-form-alert="error">
      {t("fix", { count })}
    </p>
  )
}

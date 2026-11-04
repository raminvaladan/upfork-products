"use client"

import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { partnersApi } from "@/lib/api/people"
import { isEmail, toLatinDigits } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"

type Errors = { company?: boolean; name?: boolean; email?: boolean; country?: boolean; send?: boolean }

/** Writes a real row through the overlay, in the shape P7f reads (`partnersApi.applications()`), and shows it. Nothing goes in the address. */
export function PartnerForm({ after }: { after: string }) {
  const t = useTranslations("partners.ui")
  const locale = useLocale() as Locale
  const id = useId()
  const [company, setCompany] = useState("")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [country, setCountry] = useState("")
  const [link, setLink] = useState("")
  const [message, setMessage] = useState("")
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  const submit = async () => {
    const next: Errors = { company: company.trim().length < 2, name: name.trim().length < 2, email: !isEmail(email), country: country.trim().length < 2 }
    setErrors(next)
    const first = (["company", "name", "email", "country"] as const).find((key) => next[key])
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    setSaving(true)
    try {
      const row = await partnersApi.apply({ kind: "agent", name: name.trim(), email: toLatinDigits(email).trim(), company: company.trim(), link: link.trim() || null, country: country.trim(), roleSlug: null, message: message.trim(), locale })
      setSaved(row.id)
    } catch {
      setErrors({ send: true })
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <div role="status" tabIndex={-1} ref={(node) => node?.focus()} className="contact-saved" data-partner-saved={saved}>
        <p className="flex items-start gap-2.5">
          <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-success-text" />
          <span className="type-h4">{t("savedTitle", { company })}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {t("savedRow")} <code dir="ltr">{saved}</code>
        </p>
        <p className="type-body-sm text-muted-foreground">{after}</p>
      </div>
    )
  }
  const aria = (key: keyof Errors) => ({ id: `${id}-${key}`, "aria-invalid": errors[key] || undefined, "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined })
  const error = (key: keyof Errors, text: string) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
        {text}
      </p>
    ) : null
  return (
    <form
      noValidate
      className="contact-form"
      data-partner-form=""
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <div>
        <label htmlFor={`${id}-company`} className="mb-1.5 block text-sm font-medium">
          {t("company")}
        </label>
        <Input {...aria("company")} value={company} autoComplete="organization" placeholder={t("companyPlaceholder")} onChange={(event) => setCompany(event.target.value)} />
        {error("company", t("errorCompany"))}
      </div>
      <div>
        <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium">
          {t("name")}
        </label>
        <Input {...aria("name")} value={name} autoComplete="name" placeholder={t("namePlaceholder")} onChange={(event) => setName(event.target.value)} />
        {error("name", t("errorName"))}
      </div>
      <div>
        <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium">
          {t("email")}
        </label>
        <Input {...aria("email")} type="email" dir="ltr" className="ltr-field" autoComplete="email" value={email} placeholder={t("emailPlaceholder")} onChange={(event) => setEmail(event.target.value)} />
        {error("email", t("errorEmail"))}
      </div>
      <div>
        <label htmlFor={`${id}-country`} className="mb-1.5 block text-sm font-medium">
          {t("country")}
        </label>
        <Input {...aria("country")} value={country} autoComplete="country-name" placeholder={t("countryPlaceholder")} onChange={(event) => setCountry(event.target.value)} />
        {error("country", t("errorCountry"))}
      </div>
      <div className="contact-form-wide">
        <label htmlFor={`${id}-link`} className="mb-1.5 block text-sm font-medium">
          {t("link")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
        </label>
        <Input id={`${id}-link`} dir="ltr" className="ltr-field" type="url" value={link} placeholder="https://example.com" onChange={(event) => setLink(event.target.value)} />
      </div>
      <div className="contact-form-wide">
        <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-medium">
          {t("message")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
        </label>
        <Textarea id={`${id}-message`} rows={4} value={message} placeholder={t("messagePlaceholder")} onChange={(event) => setMessage(event.target.value)} />
      </div>
      {errors.send ? (
        <p role="alert" className="contact-form-wide text-sm font-medium text-destructive">
          {t("errorSend")}
        </p>
      ) : null}
      <div className="contact-form-wide">
        <Button type="submit" className="h-11 px-6" disabled={saving} data-partner-send="">
          {t("send")}
        </Button>
      </div>
    </form>
  )
}

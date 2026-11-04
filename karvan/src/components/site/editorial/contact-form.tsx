"use client"

import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState } from "react"

import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { supportApi } from "@/lib/api/operations"
import { isEmail, isPhone, normalizePhone, toLatinDigits } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/site/contact"
import { normalizeRef } from "@/lib/site/track"

type Saved = { id: string; topic: ContactTopic; email: string; ref: string | null; linked: boolean }
type Errors = { name?: boolean; email?: boolean; phone?: boolean; ref?: boolean; message?: boolean; send?: boolean }

const REF = /^TRV-[A-Z0-9]{6}$/

/**
 * Writes a real row through the overlay, a ticket in the shape P7d's inbox reads, and shows it. A reference reads Persian digits and any case or spacing (track booking's own `normalizeRef`), and one that matches a booking links the ticket to it. Fields keep what was typed: only what's sent is normalised (LESSONS P4c.5). A person's details stay in the form and the row, and never in the address.
 */
export function ContactForm() {
  const t = useTranslations("contact.ui")
  const locale = useLocale() as Locale
  const id = useId()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [topic, setTopic] = useState<ContactTopic>("booking")
  const [ref, setRef] = useState("")
  const [message, setMessage] = useState("")
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<Saved | null>(null)

  const submit = async () => {
    const refValue = ref.trim() ? normalizeRef(ref) : null
    const next: Errors = {
      name: name.trim().length < 2,
      email: !isEmail(email),
      phone: phone.trim() !== "" && !isPhone(phone),
      ref: refValue !== null && !REF.test(refValue),
      message: message.trim().length < 10,
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) {
      const first = (["name", "email", "phone", "ref", "message"] as const).find((key) => next[key])
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    setSaving(true)
    try {
      const thread = await supportApi.createContact({
        name: name.trim(),
        email: toLatinDigits(email).trim(),
        phone: phone.trim() ? normalizePhone(phone) : null,
        topic,
        bookingRef: refValue,
        subject: message.trim().split("\n")[0]?.slice(0, 80) ?? t(`topics.${topic}`),
        body: message.trim(),
        language: locale,
      })
      setSaved({ id: thread.id, topic, email: toLatinDigits(email).trim(), ref: refValue, linked: Boolean(thread.bookingId) })
    } catch {
      setErrors({ send: true })
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <div role="status" className="contact-saved" data-contact-saved={saved.id} tabIndex={-1} ref={(node) => node?.focus()}>
        <p className="flex items-start gap-2.5">
          <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-success-text" />
          <span className="type-h4">{t("savedTitle")}</span>
        </p>
        <dl className="contact-saved-facts">
          <div>
            <dt>{t("savedRow")}</dt>
            <dd>
              <code dir="ltr">{saved.id}</code>
            </dd>
          </div>
          <div>
            <dt>{t("topic")}</dt>
            <dd>{t(`topics.${saved.topic}`)}</dd>
          </div>
          {saved.ref ? (
            <div>
              <dt>{t("ref")}</dt>
              <dd>
                <code dir="ltr">{saved.ref}</code> <span className="text-muted-foreground">{saved.linked ? t("savedLinked") : t("savedNotLinked")}</span>
              </dd>
            </div>
          ) : null}
        </dl>
        <p className="type-body-sm text-muted-foreground">{t("savedBody", { email: saved.email })}</p>
        <Button
          type="button"
          variant="outline"
          className="h-11 self-start"
          onClick={() => {
            setSaved(null)
            setMessage("")
            setRef("")
          }}
        >
          {t("savedAnother")}
        </Button>
      </div>
    )
  }

  const error = (key: keyof Errors, text: string) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
        {text}
      </p>
    ) : null
  const aria = (key: keyof Errors) => ({ id: `${id}-${key}`, "aria-invalid": errors[key] || undefined, "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined })

  return (
    <form
      noValidate
      className="contact-form"
      data-contact-form=""
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <div>
        <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium">
          {t("name")}
        </label>
        <Input {...aria("name")} autoComplete="name" value={name} placeholder={t("namePlaceholder")} onChange={(event) => setName(event.target.value)} />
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
        <label htmlFor={`${id}-phone`} className="mb-1.5 block text-sm font-medium">
          {t("phone")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
        </label>
        <Input {...aria("phone")} type="tel" dir="ltr" className="ltr-field" autoComplete="tel" value={phone} placeholder={t("phonePlaceholder")} onChange={(event) => setPhone(event.target.value)} />
        {error("phone", t("errorPhone"))}
      </div>
      <div>
        <span className="mb-1.5 block text-sm font-medium">{t("topic")}</span>
        <MiniSelect label={t("topic")} value={topic} className="w-full" align="start" options={CONTACT_TOPICS.map((item) => ({ id: item, label: t(`topics.${item}`) }))} onChange={setTopic} />
      </div>
      <div className="contact-form-wide">
        <label htmlFor={`${id}-ref`} className="mb-1.5 block text-sm font-medium">
          {t("ref")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
        </label>
        <Input {...aria("ref")} dir="ltr" className="ltr-field max-w-xs font-mono" autoComplete="off" value={ref} placeholder="TRV-ABC123" data-contact-ref="" onChange={(event) => setRef(event.target.value)} />
        {error("ref", t("errorRef"))}
      </div>
      <div className="contact-form-wide">
        <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-medium">
          {t("message")}
        </label>
        <Textarea {...aria("message")} rows={5} value={message} placeholder={t("messagePlaceholder")} onChange={(event) => setMessage(event.target.value)} />
        {error("message", t("errorMessage"))}
      </div>
      {errors.send ? (
        <p role="alert" className="contact-form-wide text-sm font-medium text-destructive">
          {t("errorSend")}
        </p>
      ) : null}
      <div className="contact-form-wide flex flex-wrap items-center gap-3">
        <Button type="submit" className="h-11 px-6" disabled={saving} data-contact-send="">
          {t("send")}
        </Button>
        <p className="text-[0.8125rem] text-muted-foreground">{t("privacy")}</p>
      </div>
    </form>
  )
}

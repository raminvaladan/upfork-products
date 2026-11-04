"use client"

import { Check, Globe2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useMemo, useState, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { siteConfig } from "@/config/site"
import { supportApi } from "@/lib/api/operations"
import { useToday } from "@/lib/clock-react"
import { isEmail, toLatinDigits } from "@/lib/digits"
import { formatDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { demoNow, slotsOn, timeIn, workingDays, type Slot } from "@/lib/site/contact"
import { cn } from "@/lib/utils"

const { zone } = siteConfig.company.hours

/**
 * A real time-slot picker: the working days ahead, and on each the half hours inside the footer's hours that haven't passed on the demo's clock. Each slot shows the operator's time and the visitor's own beside it. It mounts only after a click, so its "now" and the browser's zone can't reach the server's HTML and can't cause a hydration error.
 * Confirming writes a real ticket with the chosen moment on it (`callAt`), for P7d's inbox.
 */
export function VideoSlots({ open, onOpenChange, returnTo }: { open: boolean; onOpenChange: (open: boolean) => void; returnTo: RefObject<HTMLButtonElement | null> }) {
  const t = useTranslations("contact.ui")
  const locale = useLocale() as Locale
  const today = useToday()
  const id = useId()
  // Read when it opens: a slot that passes while the dialog is up is refused by nothing here, since a click on it would still be in the future by the lead time.
  const [now] = useState(demoNow)
  const days = useMemo(() => workingDays(today).filter((day) => slotsOn(day, now).length > 0), [today, now])
  const [day, setDay] = useState<string | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [errors, setErrors] = useState<{ slot?: boolean; name?: boolean; email?: boolean }>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<{ id: string; at: string } | null>(null)
  const chosenDay = day ?? days[0] ?? null
  const slots = chosenDay ? slotsOn(chosenDay, now) : []
  const visitorZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])
  const sameZone = useMemo(() => timeIn(locale, "2026-01-15T12:00:00.000Z", visitorZone) === timeIn(locale, "2026-01-15T12:00:00.000Z", zone), [locale, visitorZone])

  const submit = async () => {
    const next = { slot: !slot, name: name.trim().length < 2, email: !isEmail(email) }
    setErrors(next)
    if (next.slot || next.name || next.email || !slot) return
    setSaving(true)
    try {
      const thread = await supportApi.createContact({
        name: name.trim(),
        email: toLatinDigits(email).trim(),
        phone: null,
        topic: "general",
        bookingRef: null,
        subject: t("videoSubject", { date: formatDay(locale, slot.day), time: timeIn(locale, slot.at, zone) }),
        body: t("videoBodyText", { date: formatDay(locale, slot.day, "long"), time: timeIn(locale, slot.at, zone) }),
        language: locale,
        callAt: slot.at,
      })
      setSaved({ id: thread.id, at: slot.at })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl" finalFocus={returnTo} data-video-slots="" data-lenis-prevent="">
        <DialogHeader>
          <DialogTitle>{t("videoTitle")}</DialogTitle>
          <DialogDescription>{t("videoLead", { zone: t("zoneName") })}</DialogDescription>
        </DialogHeader>
        {saved ? (
          <div role="status" className="flex flex-col gap-3" data-video-saved={saved.id}>
            <p className="flex items-start gap-2">
              <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success-text" />
              <span>{t("videoSaved", { date: formatDay(locale, saved.at.slice(0, 10), "long"), time: timeIn(locale, saved.at, zone) })}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              {t("savedRow")} <code dir="ltr">{saved.id}</code>
            </p>
            <Button type="button" className="h-11" onClick={() => onOpenChange(false)}>
              {t("close")}
            </Button>
          </div>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <div role="group" aria-label={t("videoDay")} className="flex flex-wrap gap-2" data-slot-days="">
              {days.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={item === chosenDay}
                  className="filter-chip"
                  data-slot-day={item}
                  onClick={() => {
                    setDay(item)
                    setSlot(null)
                  }}
                >
                  {formatDay(locale, item, "weekday")}
                </button>
              ))}
            </div>
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Globe2 aria-hidden="true" className="size-3.5" />
                {sameZone ? t("videoZoneSame") : t("videoZones", { zone: visitorZone })}
              </p>
              <div role="group" aria-label={t("videoTime")} className="contact-slots" data-slot-times="" aria-describedby={errors.slot ? `${id}-slot` : undefined}>
                {slots.map((item) => (
                  <button key={item.at} type="button" aria-pressed={slot?.at === item.at} data-slot-time={item.at} className={cn("contact-slot")} onClick={() => setSlot(item)}>
                    <span dir="ltr" className="font-medium">
                      {timeIn(locale, item.at, zone)}
                    </span>
                    {sameZone ? null : (
                      <span dir="ltr" className="text-xs text-muted-foreground">
                        {timeIn(locale, item.at, visitorZone)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {errors.slot ? (
                <p id={`${id}-slot`} role="alert" className="mt-1 text-sm font-medium text-destructive">
                  {t("errorSlot")}
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium">
                  {t("name")}
                </label>
                <Input id={`${id}-name`} autoComplete="name" value={name} placeholder={t("namePlaceholder")} onChange={(event) => setName(event.target.value)} aria-invalid={errors.name || undefined} aria-describedby={errors.name ? `${id}-name-error` : undefined} />
                {errors.name ? (
                  <p id={`${id}-name-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
                    {t("errorName")}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium">
                  {t("email")}
                </label>
                <Input id={`${id}-email`} type="email" dir="ltr" autoComplete="email" value={email} placeholder={t("emailPlaceholder")} className="ltr-field" onChange={(event) => setEmail(event.target.value)} aria-invalid={errors.email || undefined} aria-describedby={errors.email ? `${id}-email-error` : undefined} />
                {errors.email ? (
                  <p id={`${id}-email-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
                    {t("errorEmail")}
                  </p>
                ) : null}
              </div>
            </div>
            <Button type="submit" className="h-11" disabled={saving} data-slot-confirm="">
              {slot ? t("videoConfirm", { time: timeIn(locale, slot.at, zone) }) : t("videoConfirmEmpty")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

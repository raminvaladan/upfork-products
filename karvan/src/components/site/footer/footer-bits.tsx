"use client"

import { Check, Palette } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useId, useRef, useState } from "react"

import { openPanel, preloadPanel, preloadPopovers, togglePopover } from "@/components/site/panels/open"
import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useConsentStore } from "@/stores/shell"

const INTERESTS = ["deals", "inspiration", "tours"] as const

/** §7.5's newsletter: an interest or two, an address, and the double opt-in the privacy note promises. It sends nothing: this is a demo. */
export function Newsletter() {
  const t = useTranslations("shell.newsletter")
  const [email, setEmail] = useState("")
  const [interests, setInterests] = useState<string[]>(["deals"])
  const [error, setError] = useState(false)
  const [sent, setSent] = useState(false)
  const id = useId()

  if (sent) {
    return (
      <p role="status" data-newsletter-sent="" className="flex items-start gap-2.5 rounded-base bg-night-card p-4 text-sm">
        <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-night-primary" />
        <span>{t("sent", { email })}</span>
      </p>
    )
  }
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
        setError(!valid)
        if (valid) setSent(true)
      }}
    >
      <div role="group" aria-label={t("interests")} className="flex flex-wrap gap-1.5">
        {INTERESTS.map((interest) => (
          <button
            key={interest}
            type="button"
            aria-pressed={interests.includes(interest)}
            onClick={() => setInterests(interests.includes(interest) ? interests.filter((item) => item !== interest) : [...interests, interest])}
            className="min-h-9 rounded-full border border-night-border px-3 text-[0.8125rem] transition-colors duration-150 hover:bg-night-card aria-pressed:border-night-primary aria-pressed:bg-night-card aria-pressed:text-night-primary"
          >
            {t(`interest.${interest}`)}
          </button>
        ))}
      </div>
      <div className="flex gap-2 max-sm:flex-col">
        <div className="min-w-0 flex-1">
          <Input
            type="email"
            autoComplete="email"
            dir="ltr"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setError(false)
            }}
            aria-label={t("email")}
            aria-invalid={error || undefined}
            aria-describedby={error ? `${id}-error` : `${id}-privacy`}
            placeholder={t("placeholder")}
            className="ltr-field border-night-border bg-night-card text-night-foreground placeholder:text-night-muted"
          />
        </div>
        <Button type="submit" variant="accent">
          {t("submit")}
        </Button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[0.8125rem] font-medium text-night-primary">
          {t("invalid")}
        </p>
      ) : null}
      <p id={`${id}-privacy`} className="text-xs text-night-muted">
        {t("privacy")}
      </p>
    </form>
  )
}

const LazyQr = dynamic(() => import("@/components/site/header/app-qr").then((module) => module.AppQr), { ssr: false })

/** The QR encoder isn't worth anyone's first load: it arrives when the footer comes near. The box holds its place until then. */
export function FooterQr({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: "400px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={box} className="size-24 shrink-0 rounded-control bg-night-foreground/10">
      {near ? <LazyQr label={label} size={96} /> : null}
    </div>
  )
}

/** Language and currency in the bottom bar: the same popover as the header's, hanging from this button. */
export function FooterControls() {
  const t = useTranslations("shell.footerControls")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const reopen = useConsentStore((state) => state.reopen)
  const control = "flex min-h-11 items-center gap-1.5 rounded-control px-2 text-[0.8125rem] transition-colors duration-150 hover:bg-night-card"
  return (
    <div className="flex flex-wrap items-center gap-0.5">
      <button
        type="button"
        aria-haspopup="dialog"
        data-footer-locale=""
        className={cn(control, "font-medium")}
        onPointerEnter={() => preloadPopovers(locale)}
        onClick={(event) => void togglePopover("locale", event.currentTarget, locale)}
      >
        {t("language")}
        <span dir="ltr" className="tabular-nums">
          · {currency}
        </span>
      </button>
      <button type="button" className={control} onPointerEnter={() => preloadPanel("customizer", locale)} onClick={() => void openPanel("customizer", locale)}>
        <Palette aria-hidden="true" className="size-4" />
        {t("appearance")}
      </button>
      <button type="button" className={control} data-cookie-settings="" onClick={reopen}>
        {t("cookies")}
      </button>
    </div>
  )
}

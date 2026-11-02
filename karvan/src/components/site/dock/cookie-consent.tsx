"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useConsentStore, type ConsentChoices } from "@/stores/shell"

const KINDS = ["preferences", "analytics", "marketing"] as const

/**
 * Granular, and off until someone says otherwise (§7.6). Refusing takes the same one click as accepting, and looks as easy. It floats in
 * the dock, so it never moves the page and can't cover anything the footer needs.
 */
export function CookieConsent() {
  const t = useTranslations("dock.consent")
  const decide = useConsentStore((state) => state.decide)
  const saved = useConsentStore()
  const [details, setDetails] = useState(false)
  const [choices, setChoices] = useState<ConsentChoices>({ preferences: saved.preferences, analytics: saved.analytics, marketing: saved.marketing })

  return (
    <section aria-label={t("label")} data-cookie-consent="" className="dock-slide mx-3 mb-3 rounded-card border bg-popover p-4 text-popover-foreground shadow-xl md:mx-0">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <p className="mt-1 text-[0.8125rem] leading-snug text-muted-foreground">
        {t("body")}{" "}
        <IntentLink href="/legal/cookies" className="font-medium text-primary-text underline underline-offset-2">
          {t("policy")}
        </IntentLink>
      </p>
      {details ? (
        <ul className="mt-3 flex flex-col gap-2.5 border-t pt-3">
          <li className="flex items-center justify-between gap-3 text-[0.8125rem]">
            <span className="font-medium">{t("necessary")}</span>
            <span className="text-xs text-muted-foreground">{t("alwaysOn")}</span>
          </li>
          {KINDS.map((kind) => (
            <li key={kind} className="flex items-center justify-between gap-3 text-[0.8125rem]">
              <label htmlFor={`consent-${kind}`} className="min-w-0 flex-1">
                <span className="block font-medium">{t(`${kind}.name`)}</span>
                <span className="block text-xs text-muted-foreground">{t(`${kind}.detail`)}</span>
              </label>
              <Switch id={`consent-${kind}`} checked={choices[kind]} onCheckedChange={(checked) => setChoices({ ...choices, [kind]: checked })} />
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button size="sm" variant="secondary" onClick={() => decide({ preferences: false, analytics: false, marketing: false })}>
          {t("necessaryOnly")}
        </Button>
        <Button size="sm" onClick={() => decide({ preferences: true, analytics: true, marketing: true })}>
          {t("acceptAll")}
        </Button>
        {details ? (
          <Button size="sm" variant="outline" className="col-span-2" onClick={() => decide(choices)}>
            {t("saveChoices")}
          </Button>
        ) : (
          <Button size="sm" variant="ghost" className="col-span-2" onClick={() => setDetails(true)}>
            {t("choose")}
          </Button>
        )}
      </div>
    </section>
  )
}

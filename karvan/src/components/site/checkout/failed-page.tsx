"use client"

import { Banknote, CircleAlert, CreditCard, Mail, Phone, RotateCcw } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useSyncExternalStore } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { readDraft } from "@/lib/site/checkout"

import { CheckoutHeader } from "./checkout-header"

const noSubscribe = () => () => undefined
const REASONS = ["declined", "funds", "wallet"] as const

/**
 * A payment that didn't go through: what happened, in one sentence; that nothing was charged and what's typed is still here; a retry, other ways to pay, and a person. Opened with no attempt behind it, it says that instead of accusing anyone's card. The way back comes from this tab's session, so nothing personal is in the address.
 */
export function FailedPage({ reason, method, gift }: { reason: string | null; method: string | null; gift: boolean }) {
  const t = useTranslations("checkoutFailed")
  const locale = useLocale() as Locale
  const back = useSyncExternalStore(
    noSubscribe,
    () => readDraft()?.returnQuery ?? null,
    () => null,
  )
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const known = REASONS.find((item) => item === reason) ?? null
  const wallet = method === "paypal" || method === "apple_pay" || method === "google_pay" ? t(`wallets.${method}`) : ""
  const returnTo = (() => {
    if (!back) return null
    const params = new URLSearchParams(back)
    params.set("step", "payment")
    return `/checkout?${params}`
  })()
  const company = siteConfig.company
  return (
    <>
      <CheckoutHeader />
      <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-failed-page={known ?? "none"} data-return={returnTo ?? ""}>
        <div className="checkout-problem-plain max-w-3xl">
          <span className="grid size-14 place-items-center rounded-full bg-muted text-destructive-text" aria-hidden="true">
            <CircleAlert className="size-7" />
          </span>
          <h1 ref={heading} tabIndex={-1} className="type-h2 mt-4 outline-hidden">
            {t(`reasons.${known ?? "none"}.title`, { wallet })}
          </h1>
          <p className="type-body mt-2 text-muted-foreground">{t(`reasons.${known ?? "none"}.body`, { wallet })}</p>
          {known ? (
            <p className="checkout-note mt-4 text-sm" data-nothing-charged="">
              {t(gift ? "nothingChargedGift" : returnTo ? "nothingCharged" : "nothingChargedPlain")}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            {returnTo ? (
              <Button className="h-11 gap-2" nativeButton={false} render={<IntentLink href={returnTo as never} />} data-failed-retry="">
                <RotateCcw aria-hidden="true" className="size-4" />
                {t("retry")}
              </Button>
            ) : (
              <Button className="h-11" nativeButton={false} render={<IntentLink href="/tours" />} data-failed-tours="">
                {t("seeTours")}
              </Button>
            )}
          </div>
          {returnTo ? (
            <section className="mt-7" aria-labelledby="failed-other" data-failed-alternatives="">
              <h2 id="failed-other" className="type-h4">
                {t("otherTitle")}
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <li>
                  <IntentLink href={returnTo as never} className="checkout-alt" data-failed-alt="card">
                    <CreditCard aria-hidden="true" className="size-5 text-primary-text" />
                    <span>
                      <span className="block text-sm font-medium">{t("altCard")}</span>
                      <span className="block text-xs text-muted-foreground">{t("altCardNote")}</span>
                    </span>
                  </IntentLink>
                </li>
                {gift ? null : (
                  <li>
                    <IntentLink href={returnTo as never} className="checkout-alt" data-failed-alt="bank">
                      <Banknote aria-hidden="true" className="size-5 text-primary-text" />
                      <span>
                        <span className="block text-sm font-medium">{t("altBank")}</span>
                        <span className="block text-xs text-muted-foreground">{t("altBankNote")}</span>
                      </span>
                    </IntentLink>
                  </li>
                )}
              </ul>
            </section>
          ) : null}
          <section className="checkout-card mt-7 p-4" aria-labelledby="failed-help" data-failed-contact="">
            <h2 id="failed-help" className="type-h4">
              {t("helpTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("helpBody", { days: company.replyWorkingDays })}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
              <a href={`mailto:${company.email}`} className="inline-flex items-center gap-1.5 text-primary-text" dir="ltr">
                <Mail aria-hidden="true" className="size-4" />
                {company.email}
              </a>
              <a href={`tel:${company.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-primary-text" dir="ltr">
                <Phone aria-hidden="true" className="size-4" />
                {company.phone}
              </a>
              <a href={`${locale === "fa" ? "/fa" : ""}/help`} target="_blank" rel="noreferrer" className="text-primary-text">
                {t("helpLink")}
              </a>
            </p>
          </section>
        </div>
      </main>
    </>
  )
}

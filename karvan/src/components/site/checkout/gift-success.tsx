"use client"

import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { GiftTicket } from "@/components/site/editorial/gift-ticket"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { amountText } from "@/lib/currency"
import { formatDay } from "@/lib/format"
import type { GiftDesignId } from "@/lib/content/types"
import type { Locale } from "@/lib/i18n/locales"
import { readLocalGift } from "@/lib/site/checkout-success"
import { takeArrival } from "@/lib/site/checkout"

import { CheckoutHeader } from "./checkout-header"
import { CopyReference } from "./success-page"

import "@/styles/editorial.css"

const noSubscribe = () => () => undefined

/** A gift card, paid for: the very card the preview promised, its code, and when it goes out. A reload shows it again. A shared link doesn't: a code is money. */
export function GiftSuccess({ code, lines }: { code: string; lines: Record<string, string> }) {
  const t = useTranslations("checkoutSuccess.gift")
  const locale = useLocale() as Locale
  const raw = useSyncExternalStore(
    noSubscribe,
    () => JSON.stringify(readLocalGift(code)),
    () => "null",
  )
  const card = JSON.parse(raw) as ReturnType<typeof readLocalGift>
  const heading = useRef<HTMLHeadingElement>(null)
  const [arrived] = useState(() => (typeof window === "undefined" ? false : takeArrival(code)))
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (!arrived) return
    void import("@/components/motion/confetti").then(({ fireConfetti }) => fireConfetti({ x: 0.12, y: 0.25, particleCount: 60 }))
  }, [arrived])
  if (!card?.purchase) {
    return (
      <>
        <CheckoutHeader />
        <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-success-missing={code}>
          <div className="checkout-problem-plain">
            <h1 className="type-h2">{t("missingTitle")}</h1>
            <p className="type-body mt-2 max-w-[60ch] text-muted-foreground">{t("missingBody")}</p>
            <Button className="mt-5 h-11" nativeButton={false} render={<IntentLink href="/gift-cards" />}>
              {t("missingAction")}
            </Button>
          </div>
        </main>
      </>
    )
  }
  const { purchase } = card
  const amount = amountText(locale, purchase.amount, purchase.currency)
  return (
    <>
      <CheckoutHeader />
      <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-gift-success={card.code} data-ready="">
        <h1 ref={heading} tabIndex={-1} className="type-h1 outline-hidden">
          {t("title")}
        </h1>
        <p className="type-body mt-2 max-w-[62ch] text-muted-foreground">{t("lead", { to: card.recipientName[locale], date: formatDay(locale, purchase.deliverOn) })}</p>
        <div className="mt-6 max-w-3xl">
          <GiftTicket data={{ design: purchase.design as GiftDesignId, line: lines[purchase.design] ?? "", amount, to: card.recipientName[locale], from: purchase.fromName, message: card.message?.[locale] ?? "", deliverOn: purchase.deliverOn }} />
        </div>
        <section className="checkout-card mt-6 max-w-3xl p-4 sm:p-5" aria-labelledby="gift-code-title">
          <h2 id="gift-code-title" className="type-h4">
            {t("codeTitle")}
          </h2>
          <p className="mt-2 flex items-center gap-2">
            <span dir="ltr" className="font-mono text-lg font-semibold" data-gift-code={card.code}>
              {card.code}
            </span>
            <CopyReference value={card.code} label={t("copy")} />
          </p>
          <p className="checkout-hint mt-1.5">{t("codeNote", { date: formatDay(locale, card.expiresAt) })}</p>
          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{t("paidBy")}</dt>
            <dd className="text-end font-medium" dir="ltr" data-gift-paid-by="">
              {purchase.reference}
            </dd>
            <dt className="text-muted-foreground">{t("to")}</dt>
            <dd className="text-end font-medium" dir="ltr">
              {card.recipientEmail}
            </dd>
          </dl>
        </section>
        <Button variant="outline" className="mt-6 h-11 gap-2" nativeButton={false} render={<IntentLink href="/tours" />}>
          {t("browse")}
          <ArrowNext aria-hidden="true" className="size-4" />
        </Button>
      </main>
    </>
  )
}

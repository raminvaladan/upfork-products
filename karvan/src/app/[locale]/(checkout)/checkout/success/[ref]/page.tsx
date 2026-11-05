import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { GiftSuccess } from "@/components/site/checkout/gift-success"
import { SuccessPage } from "@/components/site/checkout/success-page"
import { FailureGate } from "@/components/site/failure-gate"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"
import { getSeededSuccess } from "@/lib/site/checkout.server"
import { giftLines } from "@/lib/content/gift-lines"
import { isGiftRef } from "@/lib/site/checkout-success"

import "@/styles/cards.css"
import "@/styles/sections.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout/success/[ref]">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: "checkoutSuccess.meta" })
  return { title: t("title"), description: t("description"), robots: { index: false, follow: false } }
}

export default async function Page({ params }: PageProps<"/[locale]/checkout/success/[ref]">) {
  const { locale, ref } = await params
  setRequestLocale(locale as Locale)
  const t = await getTranslations("checkoutSuccess.failure")
  const labels = { title: t("title"), body: t("body"), retry: t("retry"), link: t("link") }
  if (isGiftRef(ref)) {
    return (
      <NextIntlClientProvider messages={await pickMessages(["common", "shell", "checkoutShell", "checkoutSuccess", "gift"])}>
        <FailureGate href="/help" labels={labels}>
          <GiftSuccess code={ref} lines={giftLines(locale as Locale)} />
        </FailureGate>
      </NextIntlClientProvider>
    )
  }
  const seeded = await getSeededSuccess(ref, locale as Locale)
  // Of the deals page's words, only the countdown's: this page shows one when USDT is on its way.
  const messages = await pickMessages(["common", "shell", "checkoutShell", "checkoutSuccess", "cards", "deals", "checkout"])
  const fewer = { ...messages, deals: { ui: { countdown: messages.deals.ui.countdown } } as typeof messages.deals, checkout: { transfer: messages.checkout.transfer } as typeof messages.checkout }
  return (
    <NextIntlClientProvider messages={fewer}>
      <FailureGate href="/help" labels={labels}>
        <SuccessPage reference={ref} seeded={seeded} />
      </FailureGate>
    </NextIntlClientProvider>
  )
}

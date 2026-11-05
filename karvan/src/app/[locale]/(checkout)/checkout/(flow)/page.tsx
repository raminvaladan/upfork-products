import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { CheckoutPage } from "@/components/site/checkout/checkout-page"
import { giftLines } from "@/lib/content/gift-lines"
import { demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"
import { getCheckoutState } from "@/lib/site/checkout.server"

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: "checkoutShell.meta" })
  return { title: t("title"), description: t("description"), robots: { index: false, follow: false } }
}

/** A step, a party and a date in the address, read again from the book on every request. Nobody can set a price with a link, and a bad link gets a designed answer (§8.15). */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const raw = await searchParams
  const query = new URLSearchParams(Object.entries(raw).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])))
  const state = await getCheckoutState(query, locale as Locale)
  const needsGift = state.kind === "gift"
  return (
    <NextIntlClientProvider messages={await pickMessages(needsGift ? ["common", "shell", "checkoutShell", "checkout", "gift"] : ["common", "shell", "checkoutShell", "checkout"])}>
      <CheckoutPage state={state} search={query.toString()} seedDay={demoToday()} giftLines={needsGift ? giftLines(locale as Locale) : null} />
    </NextIntlClientProvider>
  )
}

import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { FocusedDock } from "@/components/site/checkout/focused-dock"
import { RouteProgress, ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"

import "@/styles/forms.css"
import "@/styles/checkout.css"

/**
 * The checkout's own layout (§4.1, §8.15): none of the site's header, footer or mega menus, and only the parts of its shell a person paying can use. Each page brings its own header, because only the page knows its steps.
 */
export default async function CheckoutLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const t = await getTranslations("shell")
  return (
    <NextIntlClientProvider messages={await pickMessages(["common", "shell", "checkoutShell"])}>
      <a href="#main-content" className="skip-link">
        {t("skip")}
      </a>
      <ShellEffects />
      <RouteProgress />
      <div className="checkout-root" data-checkout-root="">
        {children}
      </div>
      <FocusedDock />
    </NextIntlClientProvider>
  )
}

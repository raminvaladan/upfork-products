import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { FocusedDock } from "@/components/site/checkout/focused-dock"
import { RouteProgress, ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"

import "@/styles/forms.css"
import "@/styles/auth.css"

/**
 * The sign-in pages' own layout (§8.16): no site header, footer or mega menus, the same focused dock as the checkout (the consent card and
 * the Demo Navigator's pill), and the split screen each page draws with `AuthShell`. Onboarding lives here too: it's the last step of
 * signing up. Strings: the shell's few, the sign-in pages', and the checkout's country list, whose picker the register form reuses.
 */
export default async function AuthLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const [t, picked, all] = await Promise.all([getTranslations("shell"), pickMessages(["common", "shell", "auth"]), getMessages()])
  return (
    <NextIntlClientProvider messages={{ ...picked, checkout: { country: all.checkout.country } }}>
      <a href="#main-content" className="skip-link">
        {t("skip")}
      </a>
      <ShellEffects />
      <RouteProgress />
      {children}
      <FocusedDock />
    </NextIntlClientProvider>
  )
}

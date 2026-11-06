import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { FocusedDock } from "@/components/site/checkout/focused-dock"
import { ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"

import "@/styles/forms.css"
import "@/styles/sections.css"
import "@/styles/system.css"

/**
 * The system pages that have an address (§8.17): `/500`'s preview, maintenance, coming soon, offline. No site header or footer: each is
 * what a visitor sees instead of the site. The focused dock keeps the consent card and the Demo Navigator's pill.
 */
export default async function StatusLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const [t, picked, all] = await Promise.all([getTranslations("shell"), pickMessages(["common", "shell", "system"]), getMessages()])
  // The countdown's unit names live with the deals' (P4c), where the component was born.
  return (
    <NextIntlClientProvider messages={{ ...picked, deals: { ui: { countdown: all.deals.ui.countdown } } }}>
      <a href="#main-content" className="skip-link">
        {t("skip")}
      </a>
      <ShellEffects />
      {children}
      <FocusedDock />
    </NextIntlClientProvider>
  )
}

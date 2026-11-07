import { NextIntlClientProvider } from "next-intl"
import { preload } from "react-dom"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { AccountShell, AccountTabs } from "@/components/account/shell"
import { RouteGuard } from "@/components/auth/route-guard"
import { FocusedDock } from "@/components/site/checkout/focused-dock"
import { PanelsHost } from "@/components/site/panels/panels-host"
import { ShellProvider } from "@/components/site/shell-context"
import { RouteProgress, ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { getShellData } from "@/lib/site/shell-data.server"

import "@/styles/forms.css"
import "@/styles/sections.css"
import "@/styles/account.css"
import "@/styles/account-mine.css"

/** The shell reads the book's numbers once a day, like the site's (DECISIONS P2a.1). */
export const revalidate = 86_400

/**
 * My Karvan's layout (§9): its own app shell, no marketing header or footer. `RouteGuard` is the door (P5b): a guest goes to sign in and
 * comes back to the same address. The site's popovers, palette and Demo Navigator work here as they do on the site, so they need the
 * shell's data; the phone's tab bar sits in the focused dock with the consent card and the demo pill, so nothing lands on anything.
 */
export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  // Every account page draws trips from the catalog: the browser starts it with the document (DECISIONS P6a.1).
  preload(`/api/account/${locale}/catalog`, { as: "fetch", crossOrigin: "anonymous" })
  const [t, data, all] = await Promise.all([getTranslations("shell"), getShellData(locale as Locale), getMessages()])
  // P6b's pages bring their own words (`PageMessages`), so the shell and P6a's pages don't carry them in every document.
  const { wishlist, payments, rewards, reviews, travelers, inbox, notifications, settings, ...shared } = all.account
  void [wishlist, payments, rewards, reviews, travelers, inbox, notifications, settings]
  const messages = {
    common: all.common,
    shell: all.shell,
    cards: all.cards,
    account: shared,
    auth: { guard: all.auth.guard },
    deals: { ui: { countdown: all.deals.ui.countdown } },
    track: { ui: { steps: all.track.ui.steps } },
  }
  return (
    <NextIntlClientProvider messages={messages}>
      <ShellProvider data={data}>
        <a href="#main-content" className="skip-link">
          {t("skip")}
        </a>
        <ShellEffects />
        <RouteProgress />
        <RouteGuard needs="traveler">
          <AccountShell>{children}</AccountShell>
        </RouteGuard>
        <PanelsHost />
        <FocusedDock tabs={<AccountTabs />} />
      </ShellProvider>
    </NextIntlClientProvider>
  )
}

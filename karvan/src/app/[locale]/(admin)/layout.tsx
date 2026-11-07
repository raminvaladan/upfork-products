import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { AdminShell, AdminTabs } from "@/components/admin/shell/admin-shell"
import { RouteGuard } from "@/components/auth/route-guard"
import { FocusedDock } from "@/components/site/checkout/focused-dock"
import { PanelsHost } from "@/components/site/panels/panels-host"
import { ShellProvider } from "@/components/site/shell-context"
import { RouteProgress, ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { getShellData } from "@/lib/site/shell-data.server"

import "@/styles/forms.css"
import "@/styles/admin.css"
import "@/styles/data-table.css"
import "@/styles/kit-forms.css"

/** The shell reads the book's numbers once a day, like the site's (DECISIONS P2a.1). */
export const revalidate = 86_400

/**
 * Karvan Ops' layout (§10): its own app shell, no marketing header or footer (§15). `RouteGuard needs="admin"` is the door (P5b): a guest
 * goes to sign in and comes back, a traveler gets the designed answer (DECISIONS P5b.8). ⌘K here is the console's palette over the book; the
 * Demo Navigator, the consent card and the phone's tab bar share the focused dock, so nothing floats on anything.
 */
export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const [t, data, all] = await Promise.all([getTranslations("shell"), getShellData(locale as Locale), getMessages()])
  // Only the console's own route names, not the site's 129.
  const routes = Object.fromEntries(Object.entries(all.routes as Record<string, string>).filter(([key]) => key.startsWith("admin")))
  // The form kit's country picker is the checkout's, with its three strings.
  const messages = { common: all.common, shell: all.shell, routes, admin: all.admin, auth: { guard: all.auth.guard }, checkout: { country: all.checkout.country } }
  return (
    <NextIntlClientProvider messages={messages}>
      <ShellProvider data={data}>
        <a href="#main-content" className="skip-link">
          {t("skip")}
        </a>
        <ShellEffects />
        <RouteProgress />
        <RouteGuard needs="admin">
          <AdminShell>{children}</AdminShell>
        </RouteGuard>
        <PanelsHost palette="consolePalette" />
        <FocusedDock tabs={<AdminTabs />} />
      </ShellProvider>
    </NextIntlClientProvider>
  )
}

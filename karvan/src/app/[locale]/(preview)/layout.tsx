import { NextIntlClientProvider } from "next-intl"
import { getMessages, setRequestLocale } from "next-intl/server"

import { RouteGuard } from "@/components/auth/route-guard"
import { PanelsHost } from "@/components/site/panels/panels-host"
import { ShellProvider } from "@/components/site/shell-context"
import { ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { getShellData } from "@/lib/site/shell-data.server"

import "@/styles/admin-catalog.css"

export const revalidate = 86_400

/**
 * The console's preview of a tour (P7c, DECISIONS P7c.6): staff only, never indexed, and drawn without the console's shell or the site's header,
 * so what's on screen is the tour page's own body with a bar that says it's a preview.
 */
export default async function PreviewLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const [data, all] = await Promise.all([getShellData(locale as Locale), getMessages()])
  const messages = { common: all.common, shell: all.shell, cards: all.cards, auth: { guard: all.auth.guard } }
  return (
    <NextIntlClientProvider messages={messages}>
      <ShellProvider data={data}>
        <ShellEffects />
        <RouteGuard needs="admin">{children}</RouteGuard>
        <PanelsHost />
      </ShellProvider>
    </NextIntlClientProvider>
  )
}

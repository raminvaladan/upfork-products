import { NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { SmoothScroll } from "@/components/motion/smooth-scroll"
import { Dock } from "@/components/site/dock/dock"
import { SiteFooter } from "@/components/site/footer/site-footer"
import { SiteHeader } from "@/components/site/header/site-header"
import { PanelsHost } from "@/components/site/panels/panels-host"
import { ShellProvider } from "@/components/site/shell-context"
import { OfflineBanner, RouteProgress, ShellEffects } from "@/components/site/shell-effects"
import type { Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"
import { getShellData } from "@/lib/site/shell-data.server"

/** The shell reads the book's numbers once a day, like every public page that shows them (DECISIONS P2a.1). */
export const revalidate = 86_400

/** The public site's shell (§7): header, footer, the floating dock, and everything on intent behind them. */
export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const data = await getShellData(locale as Locale)
  const t = await getTranslations("shell")
  return (
    <NextIntlClientProvider messages={await pickMessages(["common", "shell", "cards"])}>
      <ShellProvider data={data}>
        <a href="#main-content" className="skip-link">
          {t("skip")}
        </a>
        <ShellEffects />
        <RouteProgress />
        <SmoothScroll />
        <SiteHeader announcements={data.announcements} />
        <main id="main-content" tabIndex={-1} className="site-main outline-hidden">
          {children}
        </main>
        <SiteFooter data={data} />
        <OfflineBanner />
        <Dock />
        <PanelsHost />
      </ShellProvider>
    </NextIntlClientProvider>
  )
}

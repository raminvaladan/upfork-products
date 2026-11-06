import { Search } from "lucide-react"
import { NextIntlClientProvider } from "next-intl"
import { getLocale, getMessages, getTranslations } from "next-intl/server"

import { Logo } from "@/components/brand/logo"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { GuardedNotFound } from "@/components/system/guarded-not-found"
import { buttonVariants } from "@/components/ui/button"
import { photoAlt } from "@/lib/api/photos.server"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { getShellData } from "@/lib/site/shell-data.server"

import "@/styles/system.css"

/**
 * §8.17's 404, a real 404 status for any unknown address in both languages (`[...rest]` calls `notFound()`, and no `loading.tsx` sits
 * above it: UpFork L-PTR0). The dunes, a huge "404", a search that works without JavaScript (a plain GET to /tours), the five most
 * reviewed places, and the way home. An address under a private prefix that isn't built yet still takes a guest to sign in first.
 */
export default async function NotFound() {
  const locale = (await getLocale()) as Locale
  const [t, shell, messages] = await Promise.all([getTranslations("system.notFound"), getShellData(locale), getMessages()])
  const popular = shell.trending.map((slug) => shell.destinations.find((place) => place.slug === slug)).filter((place) => place !== undefined)
  return (
    <NextIntlClientProvider messages={{ common: messages.common, auth: { guard: messages.auth.guard } }}>
      <GuardedNotFound>
        <main id="main-content" tabIndex={-1} className="system-hero outline-none" data-system-page="404">
          <KarvanImage id="system-404" alt={photoAlt("system-404", locale)} sizes="100vw" ratio="fill" priority className="absolute! inset-0 photo-dim" />
          <span aria-hidden="true" className="system-hero-scrim" />
          <div className="system-hero-inner container-marketing">
            <IntentLink href="/" className="system-hero-logo" aria-label={t("home")}>
              <Logo variant="inverted" locale={locale} size={1.75} />
            </IntentLink>
            <div className="system-hero-body">
              <p className="system-code" aria-hidden="true">
                {formatNumber(locale, 404, { useGrouping: false })}
              </p>
              <h1 className="system-hero-title">{t("title")}</h1>
              <p className="system-hero-lead">{t("lead")}</p>
              <form action={locale === "fa" ? "/fa/tours" : "/tours"} method="get" role="search" className="system-search" data-not-found-search="">
                <label htmlFor="not-found-q" className="sr-only">
                  {t("searchLabel")}
                </label>
                <Search aria-hidden="true" className="system-search-icon size-4.5" />
                <input id="not-found-q" name="q" type="search" placeholder={t("searchPlaceholder")} autoComplete="off" enterKeyHint="search" className="system-search-input" />
                <button type="submit" className={buttonVariants({ variant: "accent", className: "h-11 shrink-0" })}>
                  {t("search")}
                </button>
              </form>
              <nav aria-label={t("popular")} className="flex flex-col gap-2.5">
                <p className="text-sm font-medium">{t("popular")}</p>
                <ul className="flex flex-wrap gap-2">
                  {popular.map((place) => (
                    <li key={place.slug}>
                      <IntentLink href={`/destinations/${place.slug}`} className="system-chip" data-popular={place.slug}>
                        {place.name}
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="flex flex-wrap gap-2">
                <IntentLink href="/" className={buttonVariants({ className: "h-11" })}>
                  {t("home")}
                </IntentLink>
                <IntentLink href="/help" className="system-ghost">
                  {t("help")}
                </IntentLink>
              </div>
            </div>
          </div>
        </main>
      </GuardedNotFound>
    </NextIntlClientProvider>
  )
}

import { MapPin } from "lucide-react"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"

import { ArrowPrev } from "@/components/icons/directional"
import { Logo } from "@/components/brand/logo"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { photoAlt } from "@/lib/api/photos.server"
import { AUTH_PAGES, authQuotes, type AuthPage } from "@/lib/auth/auth-data.server"
import type { Locale } from "@/lib/i18n/locales"

import { QuoteRotator } from "./quote-rotator"

/**
 * The sign-in pages' split screen (§8.16): a photograph on 55% of a wide screen, full-bleed, with the logo, where it was taken and travelers'
 * words; the form on the other 45%, on the page's own colour, so no photograph is ever behind its words in either theme. On a phone the
 * photograph is a short band above the form. The grid follows the page's direction, so Persian puts the photograph on the right.
 */
export async function AuthShell({ page, locale, children, wide }: { page: AuthPage; locale: Locale; children: ReactNode; wide?: boolean }) {
  const [t, quotes] = await Promise.all([getTranslations("auth.shell"), authQuotes(locale, page)])
  const photo = AUTH_PAGES[page]
  return (
    <div className="auth-root" data-auth-page={page}>
      <aside className="auth-photo" aria-label={t("photoLabel")}>
        <KarvanImage id={photo} alt={photoAlt(photo, locale)} sizes="(min-width: 1024px) 55vw, 100vw" ratio="fill" priority className="absolute! inset-0 photo-dim" />
        <span aria-hidden="true" className="auth-photo-top scrim-bottom" />
        <span aria-hidden="true" className="auth-photo-foot scrim-bottom" />
        <div className="auth-photo-content">
          <IntentLink href="/" className="auth-logo" aria-label={t("home")}>
            <Logo variant="inverted" locale={locale} size={1.75} />
          </IntentLink>
          <div className="auth-photo-foot-content">
            <QuoteRotator
              quotes={quotes}
              labels={{ region: t("quotes"), pause: t("pause"), play: t("play"), pick: quotes.map((_, index) => t("pick", { index: index + 1, count: quotes.length })) }}
            />
            <p className="auth-place" data-auth-place="">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{t(`places.${page}`)}</span>
            </p>
          </div>
        </div>
      </aside>
      <div className="auth-panel">
        <div className="auth-panel-top">
          <IntentLink href="/" className="auth-back" data-back-to-site="">
            <ArrowPrev aria-hidden="true" className="size-4" />
            {t("back")}
          </IntentLink>
        </div>
        <main id="main-content" tabIndex={-1} className={wide ? "auth-main auth-main-wide" : "auth-main"}>
          {children}
        </main>
        <p className="auth-demo-line">{t("demoLine")}</p>
      </div>
    </div>
  )
}

/** A page's title and the line under it, the same on every sign-in page. */
export function AuthHeading({ title, lead, overline }: { title: string; lead?: ReactNode; overline?: string }) {
  return (
    <header className="mb-6 flex flex-col gap-2">
      {overline ? <p className="text-xs font-semibold tracking-wide text-accent-text uppercase">{overline}</p> : null}
      <h1 className="type-h2" tabIndex={-1} data-auth-title="">
        {title}
      </h1>
      {lead ? <p className="type-body-md text-muted-foreground">{lead}</p> : null}
    </header>
  )
}

import { getLocale, getTranslations } from "next-intl/server"

import { Logo } from "@/components/brand/logo"
import { IntentLink } from "@/components/site/intent-link"
import type { Locale } from "@/lib/i18n/locales"

import { Announcement } from "./announcement"
import { HeaderCompactSearch } from "./header-compact-search"
import { HeaderFrame } from "./header-frame"
import { HeaderUtilities } from "./header-utilities"
import { MegaNav } from "./mega-nav"
import type { ShellData } from "@/lib/site/shell-data"

/**
 * The one header (§7.1). A server component holding small client islands: the bar's markup and its logo cost no JavaScript, and the
 * mega menus, popovers and palette behind its buttons load when reached for.
 *
 * A page says the header sits over a photograph by rendering `<HeaderOverPhoto />` (`header-tone.tsx`): an attribute in its own
 * HTML that CSS reads with `:has()`, so the very first paint is right with no script and no flash.
 */
export async function SiteHeader({ announcements }: { announcements: ShellData["announcements"] }) {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations("shell")
  const first = announcements[0]
  return (
    <>
      {first ? (
        <>
          {/* Hides a dismissed bar before the first paint. The id comes from our own book, so it's safe in a selector. */}
          <style>{`html[data-announce-dismissed="${first.id}"] .announcement{display:none}`}</style>
          <Announcement messages={announcements} />
        </>
      ) : null}
      <HeaderFrame>
        <div className="site-header__row container-marketing">
          <IntentLink href="/" aria-label={t("home")} className="site-header__logo flex h-11 shrink-0 items-center rounded-control">
            <Logo locale={locale} size={1.75} />
          </IntentLink>
          <MegaNav />
          <HeaderCompactSearch />
          <HeaderUtilities />
        </div>
      </HeaderFrame>
    </>
  )
}

import { CircleHelp, ShieldCheck } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { Logo } from "@/components/brand/logo"
import type { Locale } from "@/lib/i18n/locales"
import { Link } from "@/lib/i18n/navigation"

/**
 * The focused layout's top (§8.15): the logo, which goes home with nothing in the way, the steps when there are steps, the secure badge and help. No menu, no search, no announcement. Help opens in another tab, so reading it costs nothing here.
 */
export function CheckoutHeader({ children }: { children?: ReactNode }) {
  const t = useTranslations("checkoutShell")
  const locale = useLocale() as Locale
  return (
    <header className="checkout-header" data-checkout-header="">
      <div className="checkout-header-row">
        <Link href="/" prefetch={false} className="checkout-logo" aria-label={t("home")} data-checkout-home="">
          <Logo locale={locale} size={1.25} />
        </Link>
        <div className="checkout-steps-wide">{children}</div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <span className="checkout-secure" data-secure-badge="">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
            <span className="max-sm:sr-only">{t("secure")}</span>
          </span>
          <a href={`${locale === "fa" ? "/fa" : ""}/help`} target="_blank" rel="noreferrer" className="checkout-help" data-checkout-help="">
            <CircleHelp aria-hidden="true" className="size-4 shrink-0" />
            <span className="max-sm:sr-only">{t("help")}</span>
            <span className="sr-only">{t("newTab")}</span>
          </a>
        </div>
      </div>
      {children ? <div className="checkout-steps-narrow">{children}</div> : null}
    </header>
  )
}

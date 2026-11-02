import { useLocale, useTranslations } from "next-intl"

import { Logo } from "@/components/brand/logo"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/lib/i18n/locales"
import { Link } from "@/lib/i18n/navigation"

/** A plain 404 so unknown URLs answer correctly from the start. The full page with the dunes photo arrives in P5b. */
export default function NotFound() {
  const t = useTranslations("common")
  const locale = useLocale() as Locale
  return (
    <main className="girih grid min-h-dvh place-items-center p-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-5">
        <Logo locale={locale} size={2} />
        <h1 className="type-h1">{t("notFoundTitle")}</h1>
        <p className="type-body-md text-muted-foreground">{t("notFoundBody")}</p>
        <Link href="/" className={buttonVariants()}>
          {t("backHome")}
        </Link>
      </div>
    </main>
  )
}

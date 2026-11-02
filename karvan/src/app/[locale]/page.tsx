import { useLocale, useTranslations } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { use } from "react"

import { Logo } from "@/components/brand/logo"
import { ArrowNext } from "@/components/icons/directional"
import { buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { Link } from "@/lib/i18n/navigation"

/** The holding page until the real home arrives in P4a. */
export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params)
  setRequestLocale(locale as Locale)
  return <Holding />
}

function Holding() {
  const t = useTranslations("common")
  const locale = useLocale() as Locale
  return (
    <main className="band-night grain topo grid min-h-dvh place-items-center p-6 text-center">
      <div className="relative z-2 flex max-w-2xl flex-col items-center gap-6">
        <Logo variant="inverted" locale={locale} size={2.5} />
        <h1 className="type-display-lg">{siteConfig.tagline[locale]}</h1>
        <Link href="/design-system" className={buttonVariants({ variant: "accent", size: "lg" })}>
          {t("openDesignSystem")}
          <ArrowNext data-icon="inline-end" />
        </Link>
      </div>
    </main>
  )
}

import { useLocale, useTranslations } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { use } from "react"

import { Logo } from "@/components/brand/logo"
import { ArrowNext } from "@/components/icons/directional"
import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { IntentLink } from "@/components/site/intent-link"
import { buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"

/** The holding page until the real home arrives in P4a, wearing the shell. */
export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params)
  setRequestLocale(locale as Locale)
  return <Holding />
}

function Holding() {
  const t = useTranslations("common")
  const locale = useLocale() as Locale
  return (
    <div className="band-night grain topo grid min-h-[80dvh] place-items-center p-6 pt-24 text-center">
      <HeaderOverPhoto />
      <div className="relative z-2 flex max-w-2xl flex-col items-center gap-6">
        <Logo variant="inverted" locale={locale} size={2.5} />
        <h1 className="type-display-lg">{siteConfig.tagline[locale]}</h1>
        <IntentLink href="/design-system" className={buttonVariants({ variant: "accent", size: "lg" })}>
          {t("openDesignSystem")}
          <ArrowNext data-icon="inline-end" />
        </IntentLink>
      </div>
    </div>
  )
}

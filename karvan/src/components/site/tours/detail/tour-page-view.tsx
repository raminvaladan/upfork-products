import { getTranslations } from "next-intl/server"

import type { Locale } from "@/lib/i18n/locales"
import type { TourPageData } from "@/lib/site/tour-page"

import { TourPageContent, type TourRich, type TourWords } from "./tour-page-content"

/** /tours/[slug] on the server: the page's words from next-intl, the page itself from `TourPageContent` (shared with the console's preview, P7c). */
export async function TourPageView({ data, locale }: { data: TourPageData; locale: Locale }) {
  const t = await getTranslations("tour")
  const f = await getTranslations("tours.filters")
  return <TourPageContent data={data} locale={locale} t={t as unknown as TourRich} f={f as unknown as TourWords} />
}

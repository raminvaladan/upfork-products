import type { Metadata } from "next"
import { getMessages, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { TourPreviewPage } from "@/components/admin/catalog/preview-page"
import { LazyIntl } from "@/components/site/lazy"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/tours.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/preview/tours/[id]">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "toursPreview")
}

/** A tour id, or "new" for the builder's unsaved draft. */
const PREVIEW_ID = /^(new|tr-[a-z0-9-]+)$/

/** "Preview on site" (§10.7 step 8): the tour page's own components, drawn in this browser from the builder's draft (DECISIONS P7c.6). */
export default async function Page({ params }: PageProps<"/[locale]/admin/preview/tours/[id]">) {
  const { locale, id } = await params
  setRequestLocale(locale as Locale)
  const value = decodeURIComponent(id).toLowerCase()
  if (!PREVIEW_ID.test(value)) notFound()
  const messages = (await getMessages()) as unknown as Record<string, Record<string, unknown>>
  const tours = messages.tours as Record<string, unknown>
  const catalog = messages.adminCatalog as Record<string, unknown>
  return (
    <LazyIntl messages={{ tour: messages.tour, tours: { map: tours.map, filters: tours.filters }, adminCatalog: { preview: catalog.preview } } as never}>
      <TourPreviewPage id={value} />
    </LazyIntl>
  )
}

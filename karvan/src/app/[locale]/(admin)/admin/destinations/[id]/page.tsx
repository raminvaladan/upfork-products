import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { DestinationEditorPage } from "@/components/admin/catalog/destination-editor"
import { ConsoleMessages, DESTINATION_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"
import "@/styles/admin-catalog.css"
// The public destination page's climate chart draws with tours.css's rules: without it its bars and band were solid black.
import "@/styles/tours.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/destinations/[id]">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "destinationsDetail")
}

/** "dst-kyoto": a destination id. Anything else can't be one. */
const DEST_ID = /^dst-[a-z-]+$/

/** Row 55's editor: hero, gallery, facts, climate, visa notes and SEO. */
export default async function Page({ params }: PageProps<"/[locale]/admin/destinations/[id]">) {
  const { locale, id } = await params
  setRequestLocale(locale as Locale)
  const value = decodeURIComponent(id).toLowerCase()
  if (!DEST_ID.test(value)) notFound()
  return (
    <ConsoleMessages names={DESTINATION_WORDS}>
      <DestinationEditorPage id={value} />
    </ConsoleMessages>
  )
}

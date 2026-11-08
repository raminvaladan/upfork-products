import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { ManifestPage } from "@/components/admin/departures/manifest-page"
import { ConsoleMessages, DEPARTURE_WORDS } from "@/components/admin/page-messages"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/admin-ops.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/departures/[id]">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "departuresDetail")
}

/** "dep_07_20270305", "dep_03_sara": the book's departure ids (schemas/catalog.ts). Anything else can't be one. */
const DEPARTURE_ID = /^dep_\d{2}_(\d{8}|[a-z]+)$/

/** §10.5's manifest. A malformed id is a 404 from the server; a well-formed one the book doesn't hold gets the page's designed answer. */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/admin/departures/[id]">) {
  const { locale, id } = await params
  setRequestLocale(locale as Locale)
  const departure = decodeURIComponent(id).toLowerCase()
  if (!DEPARTURE_ID.test(departure)) notFound()
  const { tab } = await searchParams
  return (
    <ConsoleMessages names={DEPARTURE_WORDS}>
      <ManifestPage id={departure} initialTab={typeof tab === "string" ? tab : null} />
    </ConsoleMessages>
  )
}

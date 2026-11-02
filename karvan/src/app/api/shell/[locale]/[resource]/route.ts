import { notFound } from "next/navigation"

import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { LAZY_STRINGS, type LazyStrings } from "@/lib/site/lazy-strings"
import { getTourIndex } from "@/lib/site/shell-data.server"

/**
 * What the shell needs only when someone reaches for it: a panel's strings, and the small tour index behind the palette, the
 * wishlist and the compare tray. Static files, one per language, so a panel's first open costs a few KB and no server work,
 * and the page's document doesn't carry strings most visitors never read (DECISIONS P3.2).
 */
export const dynamic = "force-static"
export const dynamicParams = false
export const revalidate = 86_400

const STRINGS = Object.keys(LAZY_STRINGS) as LazyStrings[]

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => [...STRINGS, "index"].map((resource) => ({ locale, resource })))
}

export async function GET(_request: Request, { params }: RouteContext<"/api/shell/[locale]/[resource]">) {
  const { locale, resource } = await params
  if (!LOCALES.includes(locale as Locale)) notFound()
  if (resource === "index") return Response.json(await getTourIndex(locale as Locale))
  if (!STRINGS.includes(resource as LazyStrings)) notFound()
  const { default: messages } = (await import(`../../../../../../messages/${locale}.json`)) as { default: Record<string, unknown> }
  return Response.json(Object.fromEntries(LAZY_STRINGS[resource as LazyStrings].map((name) => [name, messages[name]])))
}

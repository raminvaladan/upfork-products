import { notFound } from "next/navigation"

import { tripCatalog } from "@/lib/account/slice.server"
import { LOCALES, type Locale } from "@/lib/i18n/locales"

/** The public facts the account pages draw trips with, one file per language (`lib/account/catalog.ts`). */
export const dynamic = "force-static"
export const dynamicParams = false
export const revalidate = 86_400

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function GET(_request: Request, { params }: RouteContext<"/api/account/[locale]/catalog">) {
  const { locale } = await params
  if (!LOCALES.includes(locale as Locale)) notFound()
  return Response.json(await tripCatalog(locale as Locale))
}

import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import type { Locale } from "@/lib/i18n/locales"

import { ErrorPreview } from "./preview"

export async function generateMetadata({ params }: PageProps<"/[locale]/500">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "system.meta" })
  return { title: t("error"), robots: { index: false, follow: false } }
}

/** `/500` keeps its name (DECISIONS B8, P5b.11): it's the number people search for, and the Demo Navigator's error switch links here. */
export default async function ErrorPreviewPage({ params }: PageProps<"/[locale]/500">) {
  setRequestLocale((await params).locale as Locale)
  return <ErrorPreview />
}

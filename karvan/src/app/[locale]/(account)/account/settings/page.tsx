import { setRequestLocale } from "next-intl/server"

import type { Locale } from "@/lib/i18n/locales"
import { redirect } from "@/lib/i18n/navigation"

/** `/account/settings` is its first part (PLAN P6b): the server sends it on, in the same language. */
export default async function Settings({ params }: PageProps<"/[locale]/account/settings">) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  redirect({ href: "/account/settings/profile" as never, locale: locale as Locale })
}

import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { AuthShell } from "@/components/auth/auth-shell"
import { Onboarding } from "@/components/auth/onboarding"
import { RouteGuard } from "@/components/auth/route-guard"
import { authMetadata } from "@/lib/auth/meta.server"
import type { Locale } from "@/lib/i18n/locales"
import type { TravelStyle } from "@/lib/schemas/common"
import { getShellData } from "@/lib/site/shell-data.server"

export async function generateMetadata({ params }: PageProps<"/[locale]/onboarding">): Promise<Metadata> {
  return authMetadata((await params).locale as Locale, "onboarding")
}

/** §8.16's onboarding, for a signed-in traveler only (`GUARDS`): the styles and their tour counts come from the book, on the server. */
export default async function OnboardingPage({ params }: PageProps<"/[locale]/onboarding">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const shell = await getShellData(locale)
  const styles = shell.styles.map((style) => ({ slug: style.slug as TravelStyle, name: style.name, tours: style.tours }))
  return (
    <AuthShell page="onboarding" locale={locale} wide>
      <RouteGuard needs="traveler">
        <Onboarding styles={styles} />
      </RouteGuard>
    </AuthShell>
  )
}

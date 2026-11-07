import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"

import { DashboardPage } from "@/components/admin/dashboard/dashboard-page"
import { adminMetadata } from "@/lib/admin/meta.server"
import type { Locale } from "@/lib/i18n/locales"

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">): Promise<Metadata> {
  return adminMetadata((await params).locale as Locale, "dashboard")
}

/** §10.3. Every number is computed from the book in the browser, with the visitor's changes applied (§15, DECISIONS B5). */
export default async function AdminDashboard({ params }: PageProps<"/[locale]/admin">) {
  setRequestLocale((await params).locale as Locale)
  return <DashboardPage />
}

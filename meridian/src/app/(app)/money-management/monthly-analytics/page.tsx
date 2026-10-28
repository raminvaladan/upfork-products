import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Monthly analytics" }

// Placeholder until phase 5 builds the page (§12).
export default function MonthlyAnalyticsPage() {
  return <PagePlaceholder href="/money-management/monthly-analytics" />
}

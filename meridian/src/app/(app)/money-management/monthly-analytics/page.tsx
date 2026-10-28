import type { Metadata } from "next"

import { MonthlyAnalyticsOverview } from "@/features/monthly-analytics/analytics-overview"

export const metadata: Metadata = { title: "Monthly analytics" }

export default function MonthlyAnalyticsPage() {
  return <MonthlyAnalyticsOverview />
}

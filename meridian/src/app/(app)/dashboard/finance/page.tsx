import type { Metadata } from "next"

import { FinanceOverview } from "@/features/finance/finance-overview"

export const metadata: Metadata = { title: "Finance overview" }

export default function FinanceOverviewPage() {
  return <FinanceOverview />
}

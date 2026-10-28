import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Finance overview" }

// Placeholder until phase 4 builds the page (§12).
export default function FinanceOverviewPage() {
  return <PagePlaceholder href="/dashboard/finance" />
}

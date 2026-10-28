import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Budget" }

// Placeholder until phase 5 builds the page (§12).
export default function BudgetPage() {
  return <PagePlaceholder href="/money-management/budget" />
}

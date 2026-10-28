import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Cash flow" }

// Placeholder until phase 4 builds the page (§12).
export default function CashFlowPage() {
  return <PagePlaceholder href="/dashboard/cash-flow" />
}

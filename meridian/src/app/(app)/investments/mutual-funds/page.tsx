import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Mutual funds" }

// Placeholder until phase 6 builds the page (§12).
export default function MutualFundsPage() {
  return <PagePlaceholder href="/investments/mutual-funds" />
}

import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Futures & options" }

// Placeholder until phase 6 builds the page (§12).
export default function FuturesOptionsPage() {
  return <PagePlaceholder href="/investments/fno" />
}

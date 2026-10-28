import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Bonds & T-Bills" }

// Placeholder until phase 6 builds the page (§12).
export default function BondsPage() {
  return <PagePlaceholder href="/investments/bonds-and-treasury-bills" />
}

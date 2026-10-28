import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Net worth" }

// Placeholder until phase 4 builds the page (§12).
export default function NetWorthPage() {
  return <PagePlaceholder href="/dashboard/net-worth" />
}

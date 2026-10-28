import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Accounts" }

// Placeholder until phase 5 builds the page (§12).
export default function AccountsPage() {
  return <PagePlaceholder href="/accounts" />
}

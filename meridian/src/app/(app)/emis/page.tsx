import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Loans & EMIs" }

// Placeholder until phase 7 builds the page (§12).
export default function LoansPage() {
  return <PagePlaceholder href="/emis" />
}

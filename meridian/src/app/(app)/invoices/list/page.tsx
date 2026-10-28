import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Invoices" }

// Placeholder until phase 7 builds the page (§12).
export default function InvoicesPage() {
  return <PagePlaceholder href="/invoices/list" />
}

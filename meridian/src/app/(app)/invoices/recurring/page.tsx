import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Recurring invoices" }

// Placeholder until phase 7 builds the page (§12).
export default function RecurringInvoicesPage() {
  return <PagePlaceholder href="/invoices/recurring" />
}

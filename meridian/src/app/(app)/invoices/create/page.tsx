import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "New invoice" }

// Placeholder until phase 7 builds the page (§12).
export default function CreateInvoicePage() {
  return <PagePlaceholder href="/invoices/create" />
}

import type { Metadata } from "next"

import { InvoicesOverview } from "@/features/invoices/invoices-overview"

export const metadata: Metadata = { title: "Invoices" }

export default function InvoicesPage() {
  return <InvoicesOverview />
}

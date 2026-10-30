import type { Metadata } from "next"

import { RecurringOverview } from "@/features/invoices/recurring-overview"

export const metadata: Metadata = { title: "Recurring invoices" }

export default function RecurringInvoicesPage() {
  return <RecurringOverview />
}

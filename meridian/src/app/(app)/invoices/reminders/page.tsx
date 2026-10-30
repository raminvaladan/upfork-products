import type { Metadata } from "next"

import { RemindersOverview } from "@/features/invoices/reminders-overview"

export const metadata: Metadata = { title: "Invoice reminders" }

export default function InvoiceRemindersPage() {
  return <RemindersOverview />
}

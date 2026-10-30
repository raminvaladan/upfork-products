import type { Metadata } from "next"

import { InvoiceForm } from "@/features/invoices/invoice-form"

export const metadata: Metadata = { title: "New invoice" }

export default function CreateInvoicePage() {
  return <InvoiceForm />
}

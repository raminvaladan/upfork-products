import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { InvoiceDetail } from "@/features/invoices/invoice-detail"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: `Invoice #${decodeURIComponent(id)}` }
}

/** Invoice detail (§12.18). The number belongs to the selected entity; anything that isn't a number is a 404. */
export default async function InvoiceDetailPage({ params }: Props) {
  const { id } = await params
  const number = Number(decodeURIComponent(id).replace(/^#/, ""))
  if (!Number.isInteger(number) || number <= 0) notFound()
  return <InvoiceDetail number={number} />
}

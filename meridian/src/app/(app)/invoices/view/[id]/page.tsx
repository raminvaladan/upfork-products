import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: `Invoice #${decodeURIComponent(id)}` }
}

// Placeholder until phase 7 builds the invoice detail (§12.18).
export default async function InvoiceDetailPage({ params }: Props) {
  const { id } = await params
  return (
    <PagePlaceholder
      title={`Invoice #${decodeURIComponent(id)}`}
      description="Line items, payments and the activity of one invoice."
    />
  )
}

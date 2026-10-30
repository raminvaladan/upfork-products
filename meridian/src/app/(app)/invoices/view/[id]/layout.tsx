import { notFound } from "next/navigation"

type Props = { children: React.ReactNode; params: Promise<{ id: string }> }

/** An id that isn't an invoice number is a 404 — checked outside the loading boundary, so the status is 404 (lesson 7.1). */
export default async function InvoiceLayout({ children, params }: Props) {
  const { id } = await params
  const number = Number(decodeURIComponent(id).replace(/^#/, ""))
  if (!Number.isInteger(number) || number <= 0) notFound()
  return children
}

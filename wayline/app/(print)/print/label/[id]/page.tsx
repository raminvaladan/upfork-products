import type { Metadata } from "next"
import { ShippingLabel } from "@/features/print/label"

export const metadata: Metadata = { title: "Shipping label" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ShippingLabel id={id} />
}

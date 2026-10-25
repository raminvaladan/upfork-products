import type { Metadata } from "next"
import { PoPrint } from "@/features/inventory/po-print"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Purchase order ${decodeURIComponent((await params).id).toUpperCase()}` }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PoPrint id={id} />
}

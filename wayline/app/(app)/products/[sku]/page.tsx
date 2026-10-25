import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ProductDetail } from "@/features/inventory/product-detail"

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }): Promise<Metadata> {
  return { title: decodeURIComponent((await params).sku).toUpperCase() }
}

export default async function Page({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <ProductDetail sku={sku} />
    </DataGate>
  )
}

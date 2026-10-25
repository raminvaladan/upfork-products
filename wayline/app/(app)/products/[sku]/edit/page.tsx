import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ProductForm } from "@/features/inventory/product-form"

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }): Promise<Metadata> {
  return { title: `Edit ${decodeURIComponent((await params).sku).toUpperCase()}` }
}

export default async function Page({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <ProductForm sku={sku} />
    </DataGate>
  )
}

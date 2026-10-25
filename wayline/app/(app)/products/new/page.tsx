import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ProductForm } from "@/features/inventory/product-form"

export const metadata: Metadata = { title: "New product" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <ProductForm />
    </DataGate>
  )
}

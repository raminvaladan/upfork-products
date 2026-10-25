import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ProductsView } from "@/features/inventory/products-view"

export const metadata: Metadata = { title: "Products" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" kpis={0} />}>
      <ProductsView />
    </DataGate>
  )
}

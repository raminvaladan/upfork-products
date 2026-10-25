import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { SuppliersView } from "@/features/network/suppliers-view"

export const metadata: Metadata = { title: "Suppliers" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <SuppliersView />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { WarehousesView } from "@/features/network/warehouses-view"

export const metadata: Metadata = { title: "Warehouses" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="dashboard" />}>
      <WarehousesView />
    </DataGate>
  )
}

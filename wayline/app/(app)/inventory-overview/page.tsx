import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { InventoryOverview } from "@/features/inventory/inventory-overview"

export const metadata: Metadata = { title: "Inventory overview" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton kpis={4} />}>
      <InventoryOverview />
    </DataGate>
  )
}

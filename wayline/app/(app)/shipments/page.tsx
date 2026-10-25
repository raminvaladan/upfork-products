import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ShipmentsView } from "@/features/shipments/shipments-view"

export const metadata: Metadata = { title: "Shipments" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton />}>
      <ShipmentsView />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { FleetView } from "@/features/fleet/fleet-view"

export const metadata: Metadata = { title: "Vehicles" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <FleetView />
    </DataGate>
  )
}

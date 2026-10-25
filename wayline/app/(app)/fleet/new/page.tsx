import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { VehicleForm } from "@/features/fleet/vehicle-form"

export const metadata: Metadata = { title: "Add vehicle" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <VehicleForm />
    </DataGate>
  )
}

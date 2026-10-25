import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { DriversView } from "@/features/drivers/drivers-view"

export const metadata: Metadata = { title: "Drivers" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <DriversView />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { AdjustmentsView } from "@/features/inventory/adjustments-view"

export const metadata: Metadata = { title: "Adjustments" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <AdjustmentsView />
    </DataGate>
  )
}

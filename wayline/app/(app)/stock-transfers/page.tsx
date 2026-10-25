import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { TransfersView } from "@/features/inventory/transfers-view"

export const metadata: Metadata = { title: "Transfers" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <TransfersView />
    </DataGate>
  )
}

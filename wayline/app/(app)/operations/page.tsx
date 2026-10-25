import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { OperationsView } from "@/features/operations/operations-view"

export const metadata: Metadata = { title: "Operations" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton />}>
      <OperationsView />
    </DataGate>
  )
}

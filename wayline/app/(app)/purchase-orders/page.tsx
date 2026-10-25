import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { PoListView } from "@/features/inventory/po-list"

export const metadata: Metadata = { title: "Purchase orders" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <PoListView />
    </DataGate>
  )
}

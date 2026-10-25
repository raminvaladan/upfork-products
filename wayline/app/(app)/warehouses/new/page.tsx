import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { WarehouseForm } from "@/features/network/warehouse-form"

export const metadata: Metadata = { title: "Add warehouse" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <WarehouseForm />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { AdjustmentForm } from "@/features/inventory/adjustment-form"

export const metadata: Metadata = { title: "New adjustment" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <AdjustmentForm />
    </DataGate>
  )
}

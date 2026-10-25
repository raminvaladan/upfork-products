import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { PoForm } from "@/features/inventory/po-form"

export const metadata: Metadata = { title: "New purchase order" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <PoForm />
    </DataGate>
  )
}

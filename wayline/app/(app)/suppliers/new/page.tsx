import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { SupplierForm } from "@/features/network/supplier-form"

export const metadata: Metadata = { title: "Add supplier" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <SupplierForm />
    </DataGate>
  )
}

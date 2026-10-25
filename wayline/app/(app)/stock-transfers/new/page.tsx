import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { TransferForm } from "@/features/inventory/transfer-form"

export const metadata: Metadata = { title: "New transfer" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <TransferForm />
    </DataGate>
  )
}

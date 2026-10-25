import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { DriverForm } from "@/features/drivers/driver-form"

export const metadata: Metadata = { title: "Add driver" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <DriverForm />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ExceptionsView } from "@/features/exceptions/exceptions-view"

export const metadata: Metadata = { title: "Exceptions" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton />}>
      <ExceptionsView />
    </DataGate>
  )
}

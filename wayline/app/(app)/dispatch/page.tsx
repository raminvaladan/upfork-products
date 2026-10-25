import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { DispatchBoard } from "@/features/dispatch/dispatch-board"

export const metadata: Metadata = { title: "Dispatch board" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" kpis={0} />}>
      <DispatchBoard />
    </DataGate>
  )
}

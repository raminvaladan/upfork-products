import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { RoutesView } from "@/features/routes/routes-view"

export const metadata: Metadata = { title: "Route planner" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <RoutesView />
    </DataGate>
  )
}

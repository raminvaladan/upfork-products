import type { Metadata } from "next"
import { Suspense } from "react"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { Planner } from "@/features/routes/planner"

export const metadata: Metadata = { title: "Plan a route" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <Suspense>
        <Planner />
      </Suspense>
    </DataGate>
  )
}

import type { Metadata } from "next"
import { Suspense } from "react"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { Planner } from "@/features/routes/planner"

export const metadata: Metadata = { title: "Edit route" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <Suspense>
        <Planner routeId={id} />
      </Suspense>
    </DataGate>
  )
}

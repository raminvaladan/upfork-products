import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { AdjustmentDetail } from "@/features/inventory/adjustment-detail"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: decodeURIComponent((await params).id).toUpperCase() }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <AdjustmentDetail id={id} />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { WarehouseForm } from "@/features/network/warehouse-form"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Edit ${decodeURIComponent((await params).id).toUpperCase()}` }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <WarehouseForm id={id} />
    </DataGate>
  )
}

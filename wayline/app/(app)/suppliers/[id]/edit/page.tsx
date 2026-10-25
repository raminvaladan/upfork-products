import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { SupplierForm } from "@/features/network/supplier-form"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Edit ${decodeURIComponent((await params).id).toUpperCase()}` }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <SupplierForm id={id} />
    </DataGate>
  )
}

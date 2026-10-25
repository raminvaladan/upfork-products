import type { Metadata } from "next"
import { Suspense } from "react"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { OrderForm } from "@/features/orders/order-form"

export const metadata: Metadata = { title: "Edit order" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <Suspense>
        <OrderForm id={id} />
      </Suspense>
    </DataGate>
  )
}

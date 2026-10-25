import type { Metadata } from "next"
import { Suspense } from "react"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { OrderForm } from "@/features/orders/order-form"

export const metadata: Metadata = { title: "New order" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <Suspense>
        <OrderForm />
      </Suspense>
    </DataGate>
  )
}

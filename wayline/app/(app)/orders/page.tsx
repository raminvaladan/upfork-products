import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { OrdersView } from "@/features/orders/orders-view"

export const metadata: Metadata = { title: "Orders" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <OrdersView />
    </DataGate>
  )
}

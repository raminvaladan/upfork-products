import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ClientsView } from "@/features/network/clients-view"

export const metadata: Metadata = { title: "Clients" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <ClientsView />
    </DataGate>
  )
}

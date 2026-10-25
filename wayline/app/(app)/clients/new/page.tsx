import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ClientForm } from "@/features/network/client-form"

export const metadata: Metadata = { title: "Add client" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="detail" />}>
      <ClientForm />
    </DataGate>
  )
}

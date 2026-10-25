import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { DriverApp } from "@/features/driver-app/driver-app"
import { DriverAppSkeleton } from "@/features/driver-app/driver-shell"

export const metadata: Metadata = { title: "Driver app" }

export default function Page() {
  return (
    <DataGate fallback={<DriverAppSkeleton />}>
      <DriverApp />
    </DataGate>
  )
}

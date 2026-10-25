import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { BillingSettings } from "@/features/settings/billing-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Billing · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={2} />}>
      <BillingSettings />
    </DataGate>
  )
}

import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { IntegrationsSettings } from "@/features/settings/integrations-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Integrations · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={2} />}>
      <IntegrationsSettings />
    </DataGate>
  )
}

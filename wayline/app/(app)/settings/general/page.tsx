import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { GeneralSettings } from "@/features/settings/general-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "General · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={3} />}>
      <GeneralSettings />
    </DataGate>
  )
}

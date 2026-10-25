import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { RolesSettings } from "@/features/settings/roles-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Roles · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={2} />}>
      <RolesSettings />
    </DataGate>
  )
}

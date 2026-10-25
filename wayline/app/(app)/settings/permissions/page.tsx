import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PermissionsSettings } from "@/features/settings/permissions-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Permissions · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={1} />}>
      <PermissionsSettings />
    </DataGate>
  )
}

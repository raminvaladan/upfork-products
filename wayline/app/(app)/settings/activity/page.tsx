import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { ActivitySettings } from "@/features/settings/activity-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Activity log · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={1} />}>
      <ActivitySettings />
    </DataGate>
  )
}

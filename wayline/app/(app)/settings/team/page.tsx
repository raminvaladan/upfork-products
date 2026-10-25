import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { TeamSettings } from "@/features/settings/team-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Team · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={2} />}>
      <TeamSettings />
    </DataGate>
  )
}

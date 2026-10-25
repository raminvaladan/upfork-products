import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { NotificationSettings } from "@/features/settings/notifications-view"
import { SettingsSkeleton } from "@/features/settings/shared"

export const metadata: Metadata = { title: "Notifications · Settings" }

export default function Page() {
  return (
    <DataGate fallback={<SettingsSkeleton cards={2} />}>
      <NotificationSettings />
    </DataGate>
  )
}

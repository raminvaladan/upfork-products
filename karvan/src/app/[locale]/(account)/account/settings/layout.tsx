import type { ReactNode } from "react"

import { PageMessages } from "@/components/account/page-messages"
import { SettingsNav } from "@/components/account/settings/settings-nav"

/** §9.11's settings: one head and its four parts' links over each part's page. */
export default async function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="account-page" data-settings="">
      <PageMessages names={["account.settings.nav"]}>
        <SettingsNav />
      </PageMessages>
      {children}
    </div>
  )
}

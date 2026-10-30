import type { Metadata } from "next"
import { cookies } from "next/headers"

import { AppShell } from "@/components/shell/app-shell"
import { NotFoundPage } from "@/components/system/not-found-page"
import { NAV_STATE_KEY, parseNavState } from "@/lib/nav-state"

export const metadata: Metadata = { title: "Page not found" }

/** Any unknown URL (and notFound() in a page) lands here, inside the shell's inset panel (§12.23). */
export default async function NotFound() {
  const jar = await cookies()
  return (
    <AppShell navCollapsed={parseNavState(jar.get(NAV_STATE_KEY)?.value)}>
      <NotFoundPage />
    </AppShell>
  )
}

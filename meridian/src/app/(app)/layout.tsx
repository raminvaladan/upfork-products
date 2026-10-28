import { cookies } from "next/headers"

import { AppShell } from "@/components/shell/app-shell"
import { NAV_STATE_KEY, parseNavState } from "@/lib/nav-state"

/** The app shell (§10) around every page in this group. Closed sidebar groups come from their cookie, so they paint closed. */
export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jar = await cookies()
  return <AppShell navCollapsed={parseNavState(jar.get(NAV_STATE_KEY)?.value)}>{children}</AppShell>
}

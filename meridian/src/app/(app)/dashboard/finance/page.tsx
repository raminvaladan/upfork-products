import type { Metadata } from "next"

import { siteConfig } from "@/lib/site-config"

export const metadata: Metadata = { title: "Finance overview" }

// Placeholder until the Finance overview is built (phase 4).
export default function FinanceOverviewPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-360 flex-col gap-1 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Finance overview</h1>
      <p className="text-sm text-muted-foreground">Company-wide performance in {siteConfig.name}.</p>
    </main>
  )
}

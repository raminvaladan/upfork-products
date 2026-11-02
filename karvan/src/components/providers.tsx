"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"

import { ThemeSync } from "@/components/theme/theme-sync"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { QueryProvider } from "@/lib/api/query-provider"
import { ClockProvider } from "@/lib/clock-react"
import type { ISODate } from "@/lib/clock"

/** What every page needs on the client. The book isn't here: it loads when a hook first asks (DECISIONS P2a.3). */
export function Providers({ dir, seedDay, children }: { dir: "ltr" | "rtl"; seedDay: ISODate; children: React.ReactNode }) {
  return (
    <ClockProvider seedDay={seedDay}>
      <QueryProvider>
        <DirectionProvider direction={dir}>
          <TooltipProvider>
            <ThemeSync />
            {children}
            <Toaster />
          </TooltipProvider>
        </DirectionProvider>
      </QueryProvider>
    </ClockProvider>
  )
}

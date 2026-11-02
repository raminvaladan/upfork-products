"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"

import { ThemeSync } from "@/components/theme/theme-sync"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

/** What every page needs on the client. Data (React Query) joins in P2a. */
export function Providers({ dir, children }: { dir: "ltr" | "rtl"; children: React.ReactNode }) {
  return (
    <DirectionProvider direction={dir}>
      <TooltipProvider>
        <ThemeSync />
        {children}
        <Toaster />
      </TooltipProvider>
    </DirectionProvider>
  )
}

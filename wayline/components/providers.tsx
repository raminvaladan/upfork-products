"use client"

import { NuqsAdapter } from "nuqs/adapters/next/app"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NuqsAdapter>
      <TooltipProvider delayDuration={250} skipDelayDuration={150}>
        {children}
        <Toaster position="bottom-right" closeButton />
      </TooltipProvider>
    </NuqsAdapter>
  )
}

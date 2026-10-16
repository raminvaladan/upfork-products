"use client"

import * as React from "react"
import { useLocale } from "next-intl"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useInitAppearance } from "@/hooks/use-appearance"
import { useIsMobile } from "@/hooks/use-mobile"
import { dirOf, type Locale } from "@/config/locales"
import type { Appearance } from "@/lib/appearance"
import { Direction } from "radix-ui"
import { MotionConfig } from "motion/react"

export function Providers({ appearance, hadCookie, children }: { appearance: Appearance; hadCookie: boolean; children: React.ReactNode }) {
  useInitAppearance(appearance, hadCookie)
  const locale = useLocale() as Locale
  const mobile = useIsMobile()
  return (
    <MotionConfig reducedMotion="user">
    <Direction.Provider dir={dirOf(locale)}>
      <TooltipProvider delayDuration={300}>
        {children}
        {/* Bottom centre on desktop (clear of the chat title), top on phones (clear of the composer). */}
        <Toaster position={mobile ? "top-center" : "bottom-center"} closeButton />
      </TooltipProvider>
    </Direction.Provider>
    </MotionConfig>
  )
}

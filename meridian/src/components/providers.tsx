"use client"

import { PrivacyProvider } from "@/components/theme/privacy-provider"
import { ThemeCustomizerProvider } from "@/components/theme/theme-customizer-provider"
import type { Appearance } from "@/lib/appearance"

/** Client-side context for the whole app. The root layout passes what it read from the cookies. */
export function Providers({
  appearance,
  privacy,
  children,
}: {
  appearance: Appearance
  privacy: boolean
  children: React.ReactNode
}) {
  return (
    <ThemeCustomizerProvider initial={appearance}>
      <PrivacyProvider initial={privacy}>{children}</PrivacyProvider>
    </ThemeCustomizerProvider>
  )
}

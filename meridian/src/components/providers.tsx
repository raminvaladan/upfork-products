"use client"

import { NuqsAdapter } from "nuqs/adapters/next/app"

import { FormatPreferencesProvider } from "@/components/format-preferences"
import { PrivacyProvider } from "@/components/theme/privacy-provider"
import { ThemeCustomizerProvider } from "@/components/theme/theme-customizer-provider"
import { Toaster } from "@/components/ui/sonner"
import { QueryProvider } from "@/lib/queries/client"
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
    <NuqsAdapter>
      <QueryProvider>
      <ThemeCustomizerProvider initial={appearance}>
        <PrivacyProvider initial={privacy}>
          <FormatPreferencesProvider>{children}</FormatPreferencesProvider>
          <Toaster
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast: "font-sans text-body shadow-md!",
                title: "text-body-strong",
                description: "text-small text-muted-foreground!",
                actionButton: "bg-primary! text-primary-foreground! rounded-md! font-medium!",
              },
            }}
          />
        </PrivacyProvider>
      </ThemeCustomizerProvider>
      </QueryProvider>
    </NuqsAdapter>
  )
}

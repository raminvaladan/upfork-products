import type { Metadata } from "next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import { cookies } from "next/headers"

import { Providers } from "@/components/providers"
import { APPEARANCE_KEY, PRIVACY_KEY, appearanceAttributes, parseAppearance, parsePrivacy } from "@/lib/appearance"
import { siteConfig } from "@/lib/site-config"
import { cn } from "@/lib/utils"

// The customizer's other fonts (§10.5), bundled: their files download only when a reader picks them.
import "@fontsource-variable/inter"
import "@fontsource-variable/ibm-plex-sans"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The customizer's choices arrive with the request, so the first paint already has the right theme, preset,
  // font, density and privacy state. "system" mode is resolved before paint by next-themes' inline script.
  const jar = await cookies()
  const appearance = parseAppearance(jar.get(APPEARANCE_KEY)?.value)
  const privacy = parsePrivacy(jar.get(PRIVACY_KEY)?.value)

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(GeistSans.variable, GeistMono.variable, appearance.mode === "dark" && "dark")}
      {...appearanceAttributes(appearance)}
      data-privacy={privacy ? "on" : "off"}
    >
      <body>
        <Providers appearance={appearance} privacy={privacy}>
          {children}
        </Providers>
      </body>
    </html>
  )
}

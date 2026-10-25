import type { Metadata, Viewport } from "next"
import { cookies } from "next/headers"
import Script from "next/script"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { FONT_PAIRINGS, THEME_COOKIE, htmlAttrs, parseUi } from "@/lib/theme"
import { Providers } from "@/components/providers"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: "Wayline — Logistics Command Center", template: "%s · Wayline" },
  description: "The calm, precise control room for a regional logistics network: live fleet, orders, routes and inventory in one coherent system.",
  applicationName: "Wayline",
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9fbf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0f0d" },
  ],
}

/** Resolves "system" before first paint so the page never flashes the wrong theme. */
const themeScript = `(function(){try{var e=document.documentElement,m=e.getAttribute('data-mode');var d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);e.classList.toggle('dark',d)}catch(_){}})()`

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const prefs = parseUi((await cookies()).get(THEME_COOKIE)?.value)
  const fontHref = FONT_PAIRINGS[prefs.fonts].href
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}${prefs.mode === "dark" ? " dark" : ""}`}
      {...htmlAttrs(prefs)}
    >
      <head>
        {/* Runs before hydration, so "system" resolves to light or dark without a flash. */}
        <Script id="wl-theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {fontHref ? <link rel="stylesheet" href={fontHref} data-fonts={prefs.fonts} /> : null}
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

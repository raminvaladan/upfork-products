import type { Metadata, Viewport } from "next"
import { cookies } from "next/headers"
import { NextIntlClientProvider } from "next-intl"
import { getLocale, getMessages } from "next-intl/server"
import "./globals.css"
import { Providers } from "@/components/shell/providers"
import { BRAND } from "@/config/brand"
import { dirOf, isLocale, type Locale } from "@/config/locales"
import { APPEARANCE_COOKIE, htmlAttributes, parseAppearance } from "@/lib/appearance"
import { fontVariables } from "./fonts"

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — AI chat`, template: `%s · ${BRAND.name}` },
  description: `${BRAND.name}: an AI chat app with projects, Canvas, deep research and image generation.`,
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0B10" },
  ],
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jar = await cookies()
  const raw = jar.get(APPEARANCE_COOKIE)?.value
  const appearance = parseAppearance(raw)
  const found = await getLocale()
  const locale: Locale = isLocale(found) ? found : "en"
  const messages = await getMessages()
  return (
    <html lang={locale} dir={dirOf(locale)} {...htmlAttributes(appearance)} className={fontVariables} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers appearance={appearance} hadCookie={!!raw}>
            {children}
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}

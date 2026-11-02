import type { Metadata, Viewport } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { Providers } from "@/components/providers"
import { siteConfig } from "@/config/site"
import { DEFAULT_PRESET, THEME_COLOR, themeBootScript } from "@/config/theme"
import { demoToday } from "@/lib/clock"
import { fontVariables } from "@/lib/fonts"
import { directionOf, localeInfo, type Locale } from "@/lib/i18n/locales"
import { pickMessages } from "@/lib/i18n/messages"
import { routing } from "@/lib/i18n/routing"

import "@/styles/globals.css"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params
  const lang = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale
  const name = siteConfig.name[lang]
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: `${name}: ${siteConfig.tagline[lang]}`, template: `%s · ${name}` },
    description: siteConfig.tagline[lang],
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "32x32" },
        { url: "/icons/icon.svg", type: "image/svg+xml" },
      ],
      apple: "/icons/apple-touch-icon.png",
    },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const lang = locale as Locale
  const dir = directionOf(lang)

  return (
    <html
      lang={localeInfo(lang).htmlLang}
      dir={dir}
      data-preset={DEFAULT_PRESET}
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        {/* Only the shared namespace here; each route group adds its own provider with its own strings. */}
        <NextIntlClientProvider messages={await pickMessages(["common"])}>
          <Providers dir={dir} seedDay={demoToday()}>
            {children}
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}

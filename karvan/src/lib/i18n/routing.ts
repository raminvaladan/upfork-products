import { defineRouting } from "next-intl/routing"

import { DEFAULT_LOCALE, LOCALES } from "../../config/routes"

/**
 * DECISIONS B16 and P1: English has no prefix (`/tours`), Persian lives under `/fa` (`/fa/tours`). The URL alone decides
 * the language: no Accept-Language redirect and no locale cookie, so a shared link means the same page for everyone and
 * pages stay static. `withLocale` and `splitLocale` in src/config/routes.ts implement the same rule for the registry.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
})

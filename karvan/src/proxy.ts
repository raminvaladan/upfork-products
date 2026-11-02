import createMiddleware from "next-intl/middleware"

import { routing } from "./lib/i18n/routing"

export default createMiddleware(routing)

export const config = {
  // Everything except API routes, Next's own files and anything with a file extension (icons, textures, sitemap.xml).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
}

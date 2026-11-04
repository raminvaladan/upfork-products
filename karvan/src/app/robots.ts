import type { MetadataRoute } from "next"

import { siteConfig } from "@/config/site"
import { ROUTES } from "@/config/routes"

/** The areas no search engine should crawl, read from the registry: whatever is `noindex` and has no dynamic part in its first segment. Pages inside a section with a `noindex` meta tag stay crawlable, so the tag can be seen. */
const CLOSED = ["/account", "/admin", "/checkout", "/fixtures", "/api", "/fa/account", "/fa/admin", "/fa/checkout", "/fa/fixtures"]

export default function robots(): MetadataRoute.Robots {
  // A planned or new section is listed here as soon as the registry has it as noindex behind a sign-in.
  const known = new Set(ROUTES.filter((route) => route.access !== "public").map((route) => `/${route.path.split("/")[1]}`))
  const closed = [...new Set([...CLOSED, ...known, ...[...known].map((path) => `/fa${path}`)])]
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: closed.sort() }],
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
    host: siteConfig.url,
  }
}

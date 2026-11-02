import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts")

// `pnpm test:fixtures` alone builds the pages named *.fixture.tsx, into its own folder. Without this variable they aren't pages at all,
// so the production build has no such routes (DECISIONS P2a.8).
const fixtures = process.env.KARVAN_FIXTURES === "1"

const nextConfig: NextConfig = {
  ...(fixtures ? { pageExtensions: ["fixture.tsx", "tsx", "ts"], distDir: ".next-fixtures" } : {}),
  reactCompiler: true,
  // The photographs are stored once, as WebP (docs/PHASES.md, P2b rules); next/image serves AVIF to browsers that take it, and the
  // result is cached for a month because the files never change under the same name.
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 60 * 60 * 24 * 30 },
  typedRoutes: true,
  devIndicators: false,
  // `next dev` 16.4 otherwise writes an AGENTS.md into the project root on every start.
  agentRules: false,
  // `pnpm dev -H 0.0.0.0` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
}

export default withNextIntl(nextConfig)

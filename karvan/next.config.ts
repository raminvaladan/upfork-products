import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts")

const nextConfig: NextConfig = {
  reactCompiler: true,
  typedRoutes: true,
  devIndicators: false,
  // `next dev` 16.4 otherwise writes an AGENTS.md into the project root on every start.
  agentRules: false,
  // `pnpm dev -H 0.0.0.0` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
}

export default withNextIntl(nextConfig)

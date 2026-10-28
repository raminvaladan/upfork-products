import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  devIndicators: false,
  // `next dev` 16.4 otherwise writes an AGENTS.md into the project root on every start (a file the template doesn't ship).
  agentRules: false,
  // `pnpm dev -H 0.0.0.0` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
}

export default nextConfig

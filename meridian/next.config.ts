import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  devIndicators: false,
  // `pnpm dev -H 0.0.0.0` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
}

export default nextConfig

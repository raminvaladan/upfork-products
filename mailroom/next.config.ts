import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // `pnpm dev -H 0.0.0.0` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  async headers() {
    return [
      {
        // Avatars are rewritten under the same names only when scripts/fetch-avatars.mjs runs again.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;

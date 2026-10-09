import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `pnpm dev:lan` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  async headers() {
    return [
      {
        // Demo pictures and the clip are rebuilt under the same names only by `pnpm media`.
        source: "/carousel/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;

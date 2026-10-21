import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `pnpm dev:lan` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  async headers() {
    return [
      {
        // Frames, posters and photos are rebuilt under the same names only when their scripts run again.
        source: "/maple/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
          // The frame engine fetch()es its atlases; a sandboxed preview (an opaque origin) needs this to read them.
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
    ];
  },
};

export default nextConfig;

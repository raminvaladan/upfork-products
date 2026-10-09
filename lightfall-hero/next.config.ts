import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run dev:lan` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  async headers() {
    return [
      {
        // The demo photos are rebuilt under the same names only when scripts/photos.mjs runs again.
        source: "/cards/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;

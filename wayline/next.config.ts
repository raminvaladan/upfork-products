import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  devIndicators: false,
  // Tailwind CSS v4 through its Turbopack loader (no PostCSS step).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  async redirects() {
    return [
      { source: "/", destination: "/live-map", permanent: false },
      // Common admin-template URL shapes → Wayline's own URLs.
      { source: "/live-map/:id", destination: "/live-map?v=:id", permanent: true },
      { source: "/operations-overview", destination: "/operations", permanent: true },
      { source: "/route-planner", destination: "/routes", permanent: true },
      { source: "/route-planner/create/:id", destination: "/routes/new", permanent: true },
      { source: "/fleet/create/:id((?:TRK|VAN|RFR|BIKE)-\\d+)", destination: "/fleet/:id/edit", permanent: true },
      { source: "/:entity(orders|fleet|drivers|products|purchase-orders|stock-transfers|stock-adjustments|warehouses|clients|suppliers)/create/:uuid", destination: "/:entity/new", permanent: true },
      // Legacy lowercase IDs (ord-2040) need no redirect: detail pages read IDs case-insensitively.
    ]
  },
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }] }]
  },
}

export default nextConfig
